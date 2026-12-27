/** Small assert-based self-check for the on-device trading engine. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { getAiStatus, setAiConfig } from '../src/ai/config.ts';
import { setAppState } from '../src/db/app-state.ts';
import { migrate } from '../src/db/schema.ts';
import { getCashPaise } from '../src/db/wallet.ts';
import { placeOrder, runTradingEngine, squareOffMisPositions } from '../src/engine/trading.ts';
import { refreshQuotes } from '../src/providers/price/index.ts';

class Db {
  constructor() {
    this.raw = new DatabaseSync(':memory:');
  }

  execSync(sql) {
    this.raw.exec(sql);
  }

  runSync(sql, ...params) {
    const result = this.raw.prepare(sql).run(...params);
    return { ...result, lastInsertRowId: result.lastInsertRowid };
  }

  getFirstSync(sql, ...params) {
    return this.raw.prepare(sql).get(...params) ?? null;
  }

  getAllSync(sql, ...params) {
    return this.raw.prepare(sql).all(...params);
  }

  withTransactionSync(task) {
    this.raw.exec('BEGIN IMMEDIATE');
    try {
      task();
      this.raw.exec('COMMIT');
    } catch (error) {
      this.raw.exec('ROLLBACK');
      throw error;
    }
  }
}

const db = new Db();
migrate(db);
db.execSync(`
  INSERT INTO stocks (id, symbol, yf_symbol, company_name, is_active)
  VALUES (1, 'TEST', 'TEST.NS', 'Test Co', 1);
  INSERT INTO latest_quotes
    (stock_id, price, prev_close, open, day_high, day_low, volume,
     day_change, day_change_pct, updated_at)
  VALUES (1, 10000, 9900, 9950, 10100, 9850, 1000, 100, 1, 0);
  INSERT INTO wallet (id, cash_paise, updated_at) VALUES (1, 10000000, 0);
`);

const order = (overrides = {}) => ({
  stockId: 1,
  side: 'BUY',
  productType: 'CNC',
  orderType: 'MARKET',
  quantity: 10,
  limitPrice: null,
  triggerPrice: null,
  placedPrice: 10000,
  placedDayHigh: 10100,
  placedDayLow: 9850,
  blockedAmount: 0,
  ...overrides,
});

const marketBuy = placeOrder(db, order());
assert.equal(marketBuy.status, 'FILLED');
assert.equal(marketBuy.fillPrice, 10000);
assert.equal(getCashPaise(db), 10_000_000 - 100_000 - 19);
const firstHolding = db.getFirstSync(
  'SELECT quantity, avg_buy_price AS avg FROM holdings WHERE stock_id = 1',
);
assert.equal(firstHolding.quantity, 10);
assert.equal(firstHolding.avg, 10002);

const marketSell = placeOrder(
  db,
  order({ side: 'SELL', quantity: 5, productType: 'CNC' }),
);
assert.equal(marketSell.status, 'FILLED');
assert.equal(getCashPaise(db), 9_899_981 + 50_000 - 51);
assert.equal(
  db.getFirstSync('SELECT realized_pnl AS pnl FROM trades WHERE order_id = ?', marketSell.orderId)
    ?.pnl,
  -61,
);

const limitBuy = placeOrder(
  db,
  order({ orderType: 'LIMIT', quantity: 2, limitPrice: 9000, blockedAmount: 18004 }),
);
assert.equal(limitBuy.status, 'PENDING');
assert.equal(getCashPaise(db), 9_949_930 - 18_004);

db.runSync('UPDATE latest_quotes SET price = 8900 WHERE stock_id = 1');
assert.equal(runTradingEngine(db), 1);
assert.equal(
  db.getFirstSync('SELECT status FROM orders WHERE id = ?', limitBuy.orderId)?.status,
  'FILLED',
);
assert.equal(getCashPaise(db), 9_931_926 + 18_004 - 17_800 - 4);

const misBuy = placeOrder(
  db,
  order({ productType: 'MIS', quantity: 10 }),
);
assert.equal(misBuy.status, 'FILLED');
const misPosition = db.getFirstSync(
  'SELECT net_quantity AS qty, margin_blocked AS margin FROM positions WHERE stock_id = 1',
);
assert.equal(misPosition.qty, 10);
assert.equal(misPosition.margin, 17800);

assert.throws(
  () => placeOrder(db, order({ side: 'SELL', quantity: 100 })),
  /Insufficient holdings/,
);

// Offline replay recomputes from the stored OHLC anchor and stays in range.
setAppState(db, 'replay_started_at', String(Date.now() - 30 * 60_000));
const refreshed = await refreshQuotes(db);
assert.equal(refreshed.provider, 'replay');
assert.equal(refreshed.updated, 1);
const replayed = db.getFirstSync(
  'SELECT price, day_high AS high, day_low AS low FROM latest_quotes WHERE stock_id = 1',
);
assert.ok(replayed.price >= replayed.low && replayed.price <= replayed.high);

// Missing AI config is a quiet status, not a thrown network error.
assert.equal(getAiStatus(db).configured, false);
setAiConfig(db, {
  baseUrl: 'http://localhost:11434/v1',
  apiKey: 'sk-test-key',
  model: 'llama3.1',
});
assert.equal(getAiStatus(db).configured, true);
assert.equal(getAiStatus(db).maskedKey, 'sk••••ey');

// MIS auto square-off runs only after 15:15 IST when replay is off.
function makeMisDb() {
  const fresh = new Db();
  migrate(fresh);
  fresh.execSync(`
    INSERT INTO stocks (id, symbol, yf_symbol, company_name, is_active)
    VALUES (1, 'TEST', 'TEST.NS', 'Test Co', 1);
    INSERT INTO latest_quotes
      (stock_id, price, prev_close, open, day_high, day_low, volume,
       day_change, day_change_pct, updated_at)
    VALUES (1, 110000, 100000, 100000, 110000, 100000, 1000, 10000, 10, 0);
    INSERT INTO wallet (id, cash_paise, updated_at) VALUES (1, 10000000, 0);
    INSERT INTO positions
      (stock_id, trade_date, net_quantity, avg_price, margin_blocked,
       realized_pnl, is_open, closed_at)
    VALUES (1, '2026-12-27', 10, 100000, 20000, 0, 1, NULL);
  `);
  setAppState(fresh, 'replay_mode', 'false');
  return fresh;
}

const squareOffTime = new Date('2026-12-27T09:50:00Z'); // 15:20 IST
const squareDb = makeMisDb();
assert.equal(squareOffMisPositions(squareDb, squareOffTime), 1);
const closedPosition = squareDb.getFirstSync(
  'SELECT net_quantity AS qty, is_open AS open, margin_blocked AS margin FROM positions WHERE stock_id = 1',
);
assert.equal(closedPosition.qty, 0);
assert.equal(closedPosition.open, 0);
assert.equal(closedPosition.margin, 0);
const squareTrade = squareDb.getFirstSync(
  "SELECT reason, quantity, price, charges, realized_pnl AS pnl FROM trades WHERE reason = 'SQUARE_OFF'",
);
assert.equal(squareTrade.reason, 'SQUARE_OFF');
assert.equal(squareTrade.quantity, 10);
assert.equal(squareTrade.price, 110000);
assert.equal(squareTrade.pnl, 100000 - squareTrade.charges);
assert.equal(getCashPaise(squareDb), 10000000 + 20000 + 100000 - squareTrade.charges);
assert.equal(squareOffMisPositions(squareDb, squareOffTime), 0);

const replaySquareDb = makeMisDb();
setAppState(replaySquareDb, 'replay_mode', 'true');
assert.equal(squareOffMisPositions(replaySquareDb, squareOffTime), 0);
assert.equal(
  replaySquareDb.getFirstSync('SELECT net_quantity AS qty FROM positions WHERE stock_id = 1')?.qty,
  10,
);

const earlySquareDb = makeMisDb();
assert.equal(
  squareOffMisPositions(earlySquareDb, new Date('2026-12-27T09:40:00Z')), // 15:10 IST
  0,
);

console.log('trading engine and provider checks passed');
