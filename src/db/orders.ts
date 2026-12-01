import type { SQLiteDatabase } from 'expo-sqlite';

export type OrderSide = 'BUY' | 'SELL';
export type ProductType = 'CNC' | 'MIS';
export type OrderType = 'MARKET' | 'LIMIT' | 'SL_M';
export type OrderStatus =
  | 'PENDING'
  | 'OPEN'
  | 'FILLED'
  | 'PARTIALLY_FILLED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'EXPIRED';

/** An order joined with its stock, as shown in the Orders screen. */
export interface Order {
  id: number;
  stockId: number;
  symbol: string;
  companyName: string;
  side: OrderSide;
  productType: ProductType;
  orderType: OrderType;
  quantity: number;
  filledQuantity: number;
  limitPrice: number | null;
  triggerPrice: number | null;
  placedPrice: number | null;
  status: OrderStatus;
  rejectReason: string | null;
  blockedAmount: number;
  createdAt: number;
  executedAt: number | null;
}

const ORDER_COLUMNS = `
  o.id               AS id,
  o.stock_id         AS stockId,
  s.symbol           AS symbol,
  s.company_name     AS companyName,
  o.side             AS side,
  o.product_type     AS productType,
  o.order_type       AS orderType,
  o.quantity         AS quantity,
  o.filled_quantity  AS filledQuantity,
  o.limit_price      AS limitPrice,
  o.trigger_price    AS triggerPrice,
  o.placed_price     AS placedPrice,
  o.status           AS status,
  o.reject_reason    AS rejectReason,
  o.blocked_amount   AS blockedAmount,
  o.created_at       AS createdAt,
  o.executed_at      AS executedAt
`;

/** Most recent orders first. */
export function listOrders(db: SQLiteDatabase, limit = 50): Order[] {
  return db.getAllSync<Order>(
    `SELECT ${ORDER_COLUMNS}
       FROM orders o
       JOIN stocks s ON s.id = o.stock_id
      ORDER BY o.id DESC
      LIMIT ?`,
    limit,
  );
}

export interface NewOrder {
  stockId: number;
  side: OrderSide;
  productType: ProductType;
  orderType: OrderType;
  quantity: number;
  limitPrice: number | null;
  triggerPrice: number | null;
  /** LTP at the moment the ticket was submitted; informational only. */
  placedPrice: number;
  placedDayHigh: number;
  placedDayLow: number;
  /** Cash or margin the ticket estimates will be blocked. */
  blockedAmount: number;
}

/**
 * Queues an order for the trading engine.
 *
 * Validation of market rules (market hours, margins, available cash, price
 * bounds) lives in the order engine phase; this layer only persists the
 * ticket so nothing is lost while the app is closed.
 */
export function queueOrder(db: SQLiteDatabase, order: NewOrder): number {
  const result = db.runSync(
    `INSERT INTO orders
       (stock_id, side, product_type, order_type, quantity,
        limit_price, trigger_price, placed_price, placed_day_high,
        placed_day_low, validity, status, blocked_amount, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DAY', 'PENDING', ?, ?)`,
    order.stockId,
    order.side,
    order.productType,
    order.orderType,
    order.quantity,
    order.limitPrice,
    order.triggerPrice,
    order.placedPrice,
    order.placedDayHigh,
    order.placedDayLow,
    order.blockedAmount,
    Date.now(),
  );
  return Number(result.lastInsertRowId);
}
