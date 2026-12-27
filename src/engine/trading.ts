/**
 * On-device trading engine.
 *
 * Owns the full life of an order: validate against market rules, reserve cash or
 * margin, fill immediately when marketable, and mutate wallet / holdings /
 * positions / trades. Everything runs in one SQLite transaction so a failed
 * fill cannot leave half-written cash or holdings behind.
 */

import type { SQLiteDatabase } from 'expo-sqlite';

import {
  CIRCUIT_LIMIT_PERCENT,
  MARKET_CLOSE_MINUTES,
  MIS_MARGIN_PERCENT,
  SQUARE_OFF_MINUTES,
} from '../constants/trading';
import { isReplayMode } from '../db/app-state';
import {
  queueOrder,
  type NewOrder,
  type OrderSide,
  type OrderStatus,
  type OrderType,
  type ProductType,
} from '../db/orders';
import { addWalletTransaction, getCashPaise, setCashPaise } from '../db/wallet';
import { formatMoney } from '../utils/format';
import { estimateChargesPaise } from '../utils/charges';
import {
  getIstDateKey,
  getIstMinutes,
  isMisAllowed,
  isTradingSessionOpen,
} from '../utils/market-clock';

export interface PlaceOrderResult {
  orderId: number;
  status: Extract<OrderStatus, 'FILLED' | 'PENDING'>;
  fillPrice: number | null;
}

interface OrderRow {
  id: number;
  stockId: number;
  symbol: string;
  side: OrderSide;
  productType: ProductType;
  orderType: OrderType;
  quantity: number;
  filledQuantity: number;
  limitPrice: number | null;
  triggerPrice: number | null;
  status: OrderStatus;
  blockedAmount: number;
  price: number | null;
  expiresAt: number | null;
}

interface ValidatedOrder {
  price: number;
  blockedAmount: number;
  expiresAt: number | null;
  shouldExecute: boolean;
  fillPrice: number;
}

function fail(message: string): never {
  throw new Error(message);
}

/** Next 15:30 IST close as epoch ms, skipping weekends and seeded holidays. */
function nextMarketCloseEpochMs(db: SQLiteDatabase, date: Date): number {
  const offset = (date.getTimezoneOffset() + 330) * 60_000;
  const ist = new Date(date.getTime() + offset);
  const cursor = new Date(ist.getFullYear(), ist.getMonth(), ist.getDate());

  if (ist.getHours() * 60 + ist.getMinutes() >= MARKET_CLOSE_MINUTES) {
    cursor.setDate(cursor.getDate() + 1);
  }

  // IST 15:30 is 10:00 UTC. The cursor's local fields are already IST.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const weekday = cursor.getDay();
    const month = String(cursor.getMonth() + 1).padStart(2, '0');
    const day = String(cursor.getDate()).padStart(2, '0');
    const key = `${cursor.getFullYear()}-${month}-${day}`;
    const holiday = db.getFirstSync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM market_holidays WHERE date = ?',
      key,
    );

    if (weekday !== 0 && weekday !== 6 && holiday?.n !== 1) {
      return Date.UTC(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate(),
        10,
        0,
        0,
        0,
      );
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return Date.UTC(
    cursor.getFullYear(),
    cursor.getMonth(),
    cursor.getDate(),
    10,
    0,
    0,
    0,
  );
}

function getOrderRow(db: SQLiteDatabase, id: number): OrderRow | null {
  return db.getFirstSync<OrderRow>(
    `SELECT o.id                 AS id,
            o.stock_id           AS stockId,
            s.symbol             AS symbol,
            o.side               AS side,
            o.product_type       AS productType,
            o.order_type         AS orderType,
            o.quantity           AS quantity,
            o.filled_quantity    AS filledQuantity,
            o.limit_price        AS limitPrice,
            o.trigger_price      AS triggerPrice,
            o.status             AS status,
            o.blocked_amount     AS blockedAmount,
            q.price              AS price,
            o.expires_at         AS expiresAt
       FROM orders o
       JOIN stocks s        ON s.id = o.stock_id
       LEFT JOIN latest_quotes q ON q.stock_id = o.stock_id
      WHERE o.id = ?`,
    id,
  );
}

/** Price at which the ticket expects to fill, also used to reserve funds. */
function estimatedPrice(order: NewOrder, ltp: number): number {
  if (order.orderType === 'LIMIT' && order.limitPrice) return order.limitPrice;
  if (order.orderType === 'SL_M' && order.triggerPrice) return order.triggerPrice;
  return ltp;
}

function validateOrder(db: SQLiteDatabase, order: NewOrder): ValidatedOrder {
  if (!isTradingSessionOpen(db)) {
    fail('Market is closed. Orders are allowed only during 09:15 - 15:30 IST or in replay mode.');
  }
  if (order.productType === 'MIS' && !isMisAllowed(db)) {
    fail('Intraday (MIS) orders are not allowed after 15:15 IST.');
  }
  if (!Number.isInteger(order.quantity) || order.quantity <= 0) {
    fail('Enter a whole number of shares.');
  }

  const quote = db.getFirstSync<{
    price: number;
    dayHigh: number;
    dayLow: number;
  }>(
    `SELECT q.price, q.day_high AS dayHigh, q.day_low AS dayLow
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      WHERE s.id = ? AND s.is_active = 1`,
    order.stockId,
  );
  if (!quote || quote.price <= 0) {
    fail('No quote is available for this stock yet.');
  }
  const ltp = quote.price;

  if (order.orderType === 'LIMIT') {
    if (!order.limitPrice || order.limitPrice <= 0) {
      fail('Limit price is required for LIMIT orders.');
    }
    if (Math.abs(order.limitPrice - ltp) / ltp > CIRCUIT_LIMIT_PERCENT / 100) {
      fail(`Limit price must be within ${CIRCUIT_LIMIT_PERCENT}% of the current price.`);
    }
  }

  if (order.orderType === 'SL_M') {
    if (!order.triggerPrice || order.triggerPrice <= 0) {
      fail('Trigger price is required for SL-M orders.');
    }
    if (order.side === 'BUY' && order.triggerPrice <= ltp) {
      fail('Buy trigger must be above the current price.');
    }
    if (order.side === 'SELL' && order.triggerPrice >= ltp) {
      fail('Sell trigger must be below the current price.');
    }
  }

  if (order.productType === 'CNC' && order.side === 'SELL') {
    const available = db.getFirstSync<{ quantity: number }>(
      `SELECT COALESCE((SELECT quantity FROM holdings WHERE stock_id = ?), 0)
             - COALESCE((SELECT SUM(quantity - filled_quantity)
                           FROM orders
                          WHERE stock_id = ?
                            AND side = 'SELL'
                            AND product_type = 'CNC'
                            AND status = 'PENDING'), 0) AS quantity`,
      order.stockId,
      order.stockId,
    )?.quantity ?? 0;
    if (available < order.quantity) {
      fail(`Insufficient holdings: ${available} shares available, cannot sell ${order.quantity}.`);
    }
  }

  const price = estimatedPrice(order, ltp);
  const value = order.quantity * price;

  // MIS flips/reduces an existing position; only the newly opened leg needs
  // fresh margin and charges. Charging the whole ticket would reject valid
  // reduce/flip orders or over-block cash.
  let misOpeningQty = order.quantity;
  if (order.productType === 'MIS') {
    const tradeDate = getIstDateKey(new Date());
    const position = db.getFirstSync<{ netQuantity: number }>(
      'SELECT net_quantity AS netQuantity FROM positions WHERE stock_id = ? AND trade_date = ?',
      order.stockId,
      tradeDate,
    );
    const currentQty = position?.netQuantity ?? 0;
    const delta = order.side === 'BUY' ? order.quantity : -order.quantity;
    const opposing = currentQty !== 0 && Math.sign(currentQty) !== Math.sign(delta);
    const closingQty = opposing ? Math.min(Math.abs(currentQty), order.quantity) : 0;
    misOpeningQty = order.quantity - closingQty;
  }

  const chargeQty =
    order.productType === 'MIS' ? misOpeningQty : order.quantity;
  const charges = estimateChargesPaise(order.side, order.productType, chargeQty, price);
  const requiredFunds =
    order.productType === 'MIS'
      ? Math.round(((misOpeningQty * price) * MIS_MARGIN_PERCENT) / 100) + charges
      : order.side === 'BUY'
        ? value + charges
        : 0;

  if (getCashPaise(db) < requiredFunds) {
    fail(
      `Insufficient funds: need ${formatMoney(requiredFunds)}, ` +
        `have ${formatMoney(getCashPaise(db))}.`,
    );
  }

  const shouldExecute =
    order.orderType === 'MARKET' ||
    (order.orderType === 'LIMIT' &&
      ((order.side === 'BUY' && ltp <= (order.limitPrice ?? 0)) ||
        (order.side === 'SELL' && ltp >= (order.limitPrice ?? Infinity)))) ||
    (order.orderType === 'SL_M' &&
      ((order.side === 'BUY' && ltp >= (order.triggerPrice ?? Infinity)) ||
        (order.side === 'SELL' && ltp <= (order.triggerPrice ?? 0))));

  return {
    price,
    // Market orders fill on placement; only resting orders reserve funds.
    blockedAmount: order.orderType === 'MARKET' || shouldExecute ? 0 : requiredFunds,
    expiresAt: isReplayMode(db) ? null : nextMarketCloseEpochMs(db, new Date()),
    shouldExecute,
    fillPrice: ltp,
  };
}

function releaseBlock(db: SQLiteDatabase, order: OrderRow): void {
  // Read the live blocked amount so a stale snapshot cannot release the same
  // funds twice after executeOrderInternal already cleared the DB row.
  const current =
    db.getFirstSync<{ blockedAmount: number }>(
      'SELECT blocked_amount AS blockedAmount FROM orders WHERE id = ?',
      order.id,
    )?.blockedAmount ?? 0;
  if (current <= 0) {
    order.blockedAmount = 0;
    return;
  }

  const balance = getCashPaise(db) + current;
  setCashPaise(db, balance);
  addWalletTransaction(db, {
    type: 'ORDER_RELEASE',
    amount: current,
    balanceAfter: balance,
    refOrderId: order.id,
    note: `Released blocked funds for order #${order.id}`,
  });
  db.runSync('UPDATE orders SET blocked_amount = 0 WHERE id = ?', order.id);
  order.blockedAmount = 0;
}

function rejectOrder(db: SQLiteDatabase, order: OrderRow, reason: string): void {
  releaseBlock(db, order);
  db.runSync(
    `UPDATE orders SET status = 'REJECTED', reject_reason = ? WHERE id = ?`,
    reason,
    order.id,
  );
}

function executeLimitOrSl(db: SQLiteDatabase, order: OrderRow): boolean {
  const price = order.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return false;
  if (order.orderType === 'LIMIT') {
    return order.side === 'BUY'
      ? price <= (order.limitPrice ?? 0)
      : price >= (order.limitPrice ?? Infinity);
  }
  if (order.orderType === 'SL_M') {
    return order.side === 'BUY'
      ? price >= (order.triggerPrice ?? Infinity)
      : price <= (order.triggerPrice ?? 0);
  }
  return false;
}

/** Shared cash/ledger effects for closing an MIS leg (order fill or square-off). */
function applyMisClose(
  db: SQLiteDatabase,
  refOrderId: number | null,
  symbol: string,
  closingQty: number,
  releasedMargin: number,
  pnl: number,
  charges: number,
): void {
  let balance = getCashPaise(db) + releasedMargin;
  setCashPaise(db, balance);
  addWalletTransaction(db, {
    type: 'MARGIN_RELEASE',
    amount: releasedMargin,
    balanceAfter: balance,
    refOrderId,
    note: `Released margin for ${closingQty} ${symbol}`,
  });
  balance += pnl;
  setCashPaise(db, balance);
  addWalletTransaction(db, {
    type: 'PNL_INTRADAY',
    amount: pnl,
    balanceAfter: balance,
    refOrderId,
    note: `Intraday P&L for ${symbol}`,
  });
  balance -= charges;
  setCashPaise(db, balance);
  if (charges > 0) {
    addWalletTransaction(db, {
      type: 'FEE',
      amount: -charges,
      balanceAfter: balance,
      refOrderId,
      note: refOrderId ? `Charges for order #${refOrderId}` : `Square-off charges for ${symbol}`,
    });
  }
}

/** Applies one fill to cash, holdings or MIS position, then records the trade. */
function executeOrderInternal(
  db: SQLiteDatabase,
  orderId: number,
  fillPrice: number,
  reason: 'USER' | 'LIMIT_HIT' | 'SL_HIT',
): void {
  const order = getOrderRow(db, orderId);
  if (!order) fail('Order not found.');
  if (order.status !== 'PENDING') fail(`Order #${order.id} is already ${order.status}.`);

  const fillQty = order.quantity - order.filledQuantity;
  if (fillQty <= 0) fail(`Order #${order.id} has no remaining quantity.`);
  if (fillPrice <= 0) fail('No valid price available to execute this order.');

  const now = Date.now();
  const tradeValue = fillQty * fillPrice;
  let charges = 0;
  let realizedPnl: number | null = null;

  releaseBlock(db, order);

  if (order.productType === 'CNC') {
    if (order.side === 'BUY') {
      charges = estimateChargesPaise('BUY', 'CNC', fillQty, fillPrice);
      let balance = getCashPaise(db);
      if (balance < tradeValue + charges) {
        fail('Insufficient funds to execute CNC BUY.');
      }

      balance -= tradeValue;
      setCashPaise(db, balance);
      addWalletTransaction(db, {
        type: 'BUY',
        amount: -tradeValue,
        balanceAfter: balance,
        refOrderId: order.id,
        note: `Bought ${fillQty} ${order.symbol} @ ${formatMoney(fillPrice)}`,
      });
      balance -= charges;
      setCashPaise(db, balance);
      if (charges > 0) {
        addWalletTransaction(db, {
          type: 'FEE',
          amount: -charges,
          balanceAfter: balance,
          refOrderId: order.id,
          note: `Charges for order #${order.id}`,
        });
      }

      // Charges are part of the cost basis so holdings P&L reconciles with cash.
      const holding = db.getFirstSync<{
        quantity: number;
        avgBuyPrice: number;
        costTotalPaise: number | null;
      }>(
        'SELECT quantity, avg_buy_price AS avgBuyPrice, cost_total_paise AS costTotalPaise FROM holdings WHERE stock_id = ?',
        order.stockId,
      );
      if (holding) {
        const newCostTotal =
          (holding.costTotalPaise ?? holding.quantity * holding.avgBuyPrice) +
          tradeValue +
          charges;
        const newQty = holding.quantity + fillQty;
        const newAvg = Math.round(newCostTotal / newQty);
        db.runSync(
          'UPDATE holdings SET quantity = ?, avg_buy_price = ?, cost_total_paise = ?, updated_at = ? WHERE stock_id = ?',
          newQty,
          newAvg,
          newCostTotal,
          now,
          order.stockId,
        );
      } else {
        const costTotal = tradeValue + charges;
        db.runSync(
          `INSERT INTO holdings (stock_id, quantity, avg_buy_price, cost_total_paise, updated_at)
           VALUES (?, ?, ?, ?, ?)`,
          order.stockId,
          fillQty,
          Math.round(costTotal / fillQty),
          costTotal,
          now,
        );
      }
    } else {
      const holding = db.getFirstSync<{
        id: number;
        quantity: number;
        avgBuyPrice: number;
        costTotalPaise: number | null;
      }>(
        'SELECT id, quantity, avg_buy_price AS avgBuyPrice, cost_total_paise AS costTotalPaise FROM holdings WHERE stock_id = ?',
        order.stockId,
      );
      if (!holding || holding.quantity < fillQty) {
        fail('Insufficient holdings to execute CNC SELL.');
      }

      const costTotal = holding.costTotalPaise ?? holding.quantity * holding.avgBuyPrice;
      const allocatedCost = Math.round((costTotal * fillQty) / holding.quantity);
      charges = estimateChargesPaise('SELL', 'CNC', fillQty, fillPrice);
      realizedPnl = tradeValue - allocatedCost - charges;
      let balance = getCashPaise(db) + tradeValue;
      setCashPaise(db, balance);
      addWalletTransaction(db, {
        type: 'SELL',
        amount: tradeValue,
        balanceAfter: balance,
        refOrderId: order.id,
        note: `Sold ${fillQty} ${order.symbol} @ ${formatMoney(fillPrice)}`,
      });
      balance -= charges;
      setCashPaise(db, balance);
      if (charges > 0) {
        addWalletTransaction(db, {
          type: 'FEE',
          amount: -charges,
          balanceAfter: balance,
          refOrderId: order.id,
          note: `Charges for order #${order.id}`,
        });
      }

      if (holding.quantity === fillQty) {
        db.runSync('DELETE FROM holdings WHERE id = ?', holding.id);
      } else {
        const remainingCost = costTotal - allocatedCost;
        const newQty = holding.quantity - fillQty;
        db.runSync(
          'UPDATE holdings SET quantity = ?, avg_buy_price = ?, cost_total_paise = ?, updated_at = ? WHERE id = ?',
          newQty,
          Math.round(remainingCost / newQty),
          remainingCost,
          now,
          holding.id,
        );
      }
    }
  } else {
    // MIS: close the opposite side first, then open any remaining quantity.
    const tradeDate = getIstDateKey(new Date(now));
    db.runSync(
      `INSERT INTO positions
         (stock_id, trade_date, net_quantity, avg_price, margin_blocked,
          realized_pnl, is_open, closed_at)
       SELECT ?, ?, 0, 0, 0, 0, 1, NULL
        WHERE NOT EXISTS (
          SELECT 1 FROM positions WHERE stock_id = ? AND trade_date = ?
        )`,
      order.stockId,
      tradeDate,
      order.stockId,
      tradeDate,
    );
    const position = db.getFirstSync<{
      id: number;
      netQuantity: number;
      avgPrice: number;
      marginBlocked: number;
      realizedPnl: number;
    }>(
      `SELECT id, net_quantity AS netQuantity, avg_price AS avgPrice,
              margin_blocked AS marginBlocked, realized_pnl AS realizedPnl
         FROM positions WHERE stock_id = ? AND trade_date = ?`,
      order.stockId,
      tradeDate,
    );
    if (!position) fail('Could not open an intraday position.');

    const delta = order.side === 'BUY' ? fillQty : -fillQty;
    const currentQty = position.netQuantity;
    const opposing = currentQty !== 0 && Math.sign(currentQty) !== Math.sign(delta);
    const closingQty = opposing ? Math.min(Math.abs(currentQty), Math.abs(delta)) : 0;
    const openingQty = Math.abs(delta) - closingQty;
    let marginBlocked = position.marginBlocked;
    let realized = position.realizedPnl;
    let avgPrice = position.avgPrice;

    // Preflight the whole MIS leg before any cash/position mutation. Closing
    // effects and opening margin must both be affordable; otherwise reject
    // without leaving a half-applied flip behind.
    let closingPnl = 0;
    let closingCharges = 0;
    let closingReleasedMargin = 0;
    if (closingQty > 0) {
      closingPnl =
        currentQty > 0
          ? (fillPrice - avgPrice) * closingQty
          : (avgPrice - fillPrice) * closingQty;
      const closingSide: OrderSide = currentQty > 0 ? 'SELL' : 'BUY';
      closingCharges = estimateChargesPaise(closingSide, 'MIS', closingQty, fillPrice);
      closingReleasedMargin = Math.round(
        marginBlocked * (closingQty / Math.abs(currentQty)),
      );
    }

    let openingRequiredMargin = 0;
    let openingCharges = 0;
    if (openingQty > 0) {
      openingRequiredMargin = Math.round(
        (openingQty * fillPrice * MIS_MARGIN_PERCENT) / 100,
      );
      openingCharges = estimateChargesPaise(order.side, 'MIS', openingQty, fillPrice);
    }

    let projectedCash = getCashPaise(db);
    if (closingQty > 0) {
      projectedCash += closingReleasedMargin + closingPnl - closingCharges;
    }
    if (projectedCash < openingRequiredMargin + openingCharges) {
      fail('Insufficient cash for intraday margin.');
    }

    if (closingQty > 0) {
      charges += closingCharges;
      realized += closingPnl - closingCharges;
      realizedPnl = closingPnl - closingCharges;

      applyMisClose(
        db,
        order.id,
        order.symbol,
        closingQty,
        closingReleasedMargin,
        closingPnl,
        closingCharges,
      );
      marginBlocked -= closingReleasedMargin;
    }

    if (openingQty > 0) {
      charges += openingCharges;
      let balance = getCashPaise(db);
      balance -= openingRequiredMargin;
      setCashPaise(db, balance);
      addWalletTransaction(db, {
        type: 'MARGIN_BLOCK',
        amount: -openingRequiredMargin,
        balanceAfter: balance,
        refOrderId: order.id,
        note: `Blocked margin for ${openingQty} ${order.symbol}`,
      });
      balance -= openingCharges;
      setCashPaise(db, balance);
      if (openingCharges > 0) {
        addWalletTransaction(db, {
          type: 'FEE',
          amount: -openingCharges,
          balanceAfter: balance,
          refOrderId: order.id,
          note: `Charges for order #${order.id}`,
        });
      }
      marginBlocked += openingRequiredMargin;

      avgPrice =
        closingQty > 0
          ? fillPrice
          : Math.round(
              (Math.abs(currentQty) * avgPrice + openingQty * fillPrice) /
                (Math.abs(currentQty) + openingQty),
            );
    }

    const netQuantity = currentQty + delta;
    db.runSync(
      `UPDATE positions
          SET net_quantity = ?, avg_price = ?, margin_blocked = ?,
              realized_pnl = ?, is_open = ?, closed_at = ?
        WHERE id = ?`,
      netQuantity,
      avgPrice,
      marginBlocked,
      realized,
      netQuantity === 0 ? 0 : 1,
      netQuantity === 0 ? now : null,
      position.id,
    );
  }

  db.runSync(
    `UPDATE orders
        SET status = 'FILLED', filled_quantity = quantity, executed_at = ?,
            reject_reason = NULL, blocked_amount = 0
      WHERE id = ?`,
    now,
    order.id,
  );
  db.runSync(
    `INSERT INTO trades
       (order_id, stock_id, side, product_type, quantity, price,
        total_value, charges, realized_pnl, reason, executed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    order.id,
    order.stockId,
    order.side,
    order.productType,
    fillQty,
    fillPrice,
    tradeValue,
    charges,
    realizedPnl,
    reason,
    now,
  );
}

/** Validates, queues and — when marketable — executes a ticket in one go. */
export function placeOrder(db: SQLiteDatabase, order: NewOrder): PlaceOrderResult {
  let result: PlaceOrderResult | null = null;

  db.withTransactionSync(() => {
    const check = validateOrder(db, order);
    const id = queueOrder(db, { ...order, blockedAmount: check.blockedAmount });
    db.runSync('UPDATE orders SET expires_at = ? WHERE id = ?', check.expiresAt, id);

    if (check.blockedAmount > 0) {
      const balance = getCashPaise(db) - check.blockedAmount;
      setCashPaise(db, balance);
      addWalletTransaction(db, {
        type: 'ORDER_BLOCK',
        amount: -check.blockedAmount,
        balanceAfter: balance,
        refOrderId: id,
        note: `Blocked funds for order #${id}`,
      });
    }

    if (check.shouldExecute) {
      executeOrderInternal(db, id, check.fillPrice, 'USER');
      result = { orderId: id, status: 'FILLED', fillPrice: check.fillPrice };
    } else {
      result = { orderId: id, status: 'PENDING', fillPrice: null };
    }
  });

  if (!result) fail('Order could not be placed.');
  return result;
}

function expirePendingInternal(db: SQLiteDatabase): number {
  const pending = db.getAllSync<OrderRow>(
    `SELECT o.id, o.stock_id AS stockId, s.symbol,
            o.side, o.product_type AS productType, o.order_type AS orderType,
            o.quantity, o.filled_quantity AS filledQuantity,
            o.limit_price AS limitPrice, o.trigger_price AS triggerPrice,
            o.status, o.blocked_amount AS blockedAmount,
            q.price, o.expires_at AS expiresAt
       FROM orders o
       JOIN stocks s ON s.id = o.stock_id
       LEFT JOIN latest_quotes q ON q.stock_id = o.stock_id
      WHERE o.status = 'PENDING'
        AND o.expires_at IS NOT NULL
        AND o.expires_at <= ?`,
    Date.now(),
  );

  for (const order of pending) {
    releaseBlock(db, order);
    db.runSync(
      `UPDATE orders
          SET status = 'EXPIRED', reject_reason = 'Order expired at market close'
        WHERE id = ?`,
      order.id,
    );
  }
  return pending.length;
}

/** Fills resting LIMIT / SL-M orders whose price condition is now met. */
function processPendingInternal(db: SQLiteDatabase): number {
  if (!isTradingSessionOpen(db)) return 0;

  const pending = db.getAllSync<OrderRow>(
    `SELECT o.id, o.stock_id AS stockId, s.symbol,
            o.side, o.product_type AS productType, o.order_type AS orderType,
            o.quantity, o.filled_quantity AS filledQuantity,
            o.limit_price AS limitPrice, o.trigger_price AS triggerPrice,
            o.status, o.blocked_amount AS blockedAmount,
            q.price, o.expires_at AS expiresAt
       FROM orders o
       JOIN stocks s ON s.id = o.stock_id
       LEFT JOIN latest_quotes q ON q.stock_id = o.stock_id
      WHERE o.status = 'PENDING'
        AND o.order_type IN ('LIMIT', 'SL_M')`,
  );

  let executed = 0;
  for (const order of pending) {
    if (!executeLimitOrSl(db, order)) continue;
    try {
      executeOrderInternal(
        db,
        order.id,
        order.price as number,
        order.orderType === 'LIMIT' ? 'LIMIT_HIT' : 'SL_HIT',
      );
      executed += 1;
    } catch (error) {
      rejectOrder(db, order, error instanceof Error ? error.message : 'Fill failed');
    }
  }
  return executed;
}

/**
 * Squares off open MIS positions at 15:15 IST in live mode, releasing margin
 * and realizing P&L. Replay mode keeps 24/7 trading without forced close.
 */
export function squareOffMisPositions(
  db: SQLiteDatabase,
  now: Date = new Date(),
): number {
  if (isReplayMode(db) || getIstMinutes(now) < SQUARE_OFF_MINUTES) return 0;

  const open = db.getAllSync<{
    id: number;
    stockId: number;
    symbol: string;
    netQuantity: number;
    avgPrice: number;
    marginBlocked: number;
    realizedPnl: number;
    price: number | null;
  }>(
    `SELECT p.id, p.stock_id AS stockId, s.symbol,
            p.net_quantity AS netQuantity, p.avg_price AS avgPrice,
            p.margin_blocked AS marginBlocked, p.realized_pnl AS realizedPnl,
            q.price
       FROM positions p
       JOIN stocks s        ON s.id = p.stock_id
       LEFT JOIN latest_quotes q ON q.stock_id = p.stock_id
      WHERE p.is_open = 1 AND p.net_quantity != 0`,
  );

  const timestamp = now.getTime();
  let closed = 0;
  for (const position of open) {
    const fillPrice = position.price;
    if (typeof fillPrice !== 'number' || !Number.isFinite(fillPrice) || fillPrice <= 0) {
      continue;
    }
    const qty = Math.abs(position.netQuantity);
    const pnl =
      position.netQuantity > 0
        ? (fillPrice - position.avgPrice) * qty
        : (position.avgPrice - fillPrice) * qty;
    const closingSide: OrderSide = position.netQuantity > 0 ? 'SELL' : 'BUY';
    const charges = estimateChargesPaise(closingSide, 'MIS', qty, fillPrice);
    const realizedPnl = pnl - charges;

    applyMisClose(
      db,
      null,
      position.symbol,
      qty,
      position.marginBlocked,
      pnl,
      charges,
    );
    db.runSync(
      `UPDATE positions
          SET net_quantity = 0, avg_price = 0, margin_blocked = 0,
              realized_pnl = ?, is_open = 0, closed_at = ?
        WHERE id = ?`,
      position.realizedPnl + realizedPnl,
      timestamp,
      position.id,
    );
    db.runSync(
      `INSERT INTO trades
         (order_id, stock_id, side, product_type, quantity, price,
          total_value, charges, realized_pnl, reason, executed_at)
       VALUES (NULL, ?, ?, 'MIS', ?, ?, ?, ?, ?, 'SQUARE_OFF', ?)`,
      position.stockId,
      closingSide,
      qty,
      fillPrice,
      qty * fillPrice,
      charges,
      realizedPnl,
      timestamp,
    );
    closed += 1;
  }
  return closed;
}

/** Called on launch and whenever the order book is opened. Returns fills + expiries. */
export function runTradingEngine(db: SQLiteDatabase): number {
  let handled = 0;
  db.withTransactionSync(() => {
    handled += squareOffMisPositions(db);
    handled += expirePendingInternal(db);
    handled += processPendingInternal(db);
  });
  return handled;
}
