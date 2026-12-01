/**
 * First-run seed, ported from backend/app/seed/seeder.py.
 *
 * Every statement is idempotent so it is safe to call on every launch: rows are
 * only inserted when missing, and existing user state (wallet, orders, quotes
 * that a price provider has already refreshed) is never overwritten.
 */

import { SEED_STOCKS } from '@/db/seed-data';
import { STARTING_CASH_PAISE } from '@/constants/trading';

type Db = {
  execSync(sql: string): void;
  runSync(source: string, ...params: unknown[]): unknown;
  getAllSync<T>(source: string, ...params: unknown[]): T[];
  getFirstSync<T>(source: string, ...params: unknown[]): T | null;
  withTransactionSync(task: () => void): void;
};

/**
 * NSE trading holidays for 2026, matching the desktop seeder.
 * Dates are YYYY-MM-DD and observed (not adjusted for weekends).
 */
const MARKET_HOLIDAYS: readonly (readonly [string, string])[] = [
  ['2026-01-26', 'Republic Day'],
  ['2026-03-03', 'Holi'],
  ['2026-03-27', 'Id-ul-Fitr'],
  ['2026-04-03', 'Good Friday'],
  ['2026-04-14', 'Dr. Ambedkar Jayanti'],
  ['2026-05-01', 'Maharashtra Day'],
  ['2026-08-15', 'Independence Day'],
  ['2026-10-02', 'Mahatma Gandhi Jayanti'],
  ['2026-10-20', 'Dussehra'],
  ['2026-11-08', 'Diwali Laxmi Pujan'],
  ['2026-12-25', 'Christmas'],
];

function seedStocks(db: Db): void {
  // 102 rows on first run only; every later launch matches the WHERE NOT EXISTS
  // guard on the first row and skips the rest of the work.
  for (const stock of SEED_STOCKS) {
    db.runSync(
      `INSERT INTO stocks
         (symbol, yf_symbol, exchange, company_name, sector, industry, description, is_active)
       SELECT ?, ?, ?, ?, ?, ?, ?, 1
       WHERE NOT EXISTS (SELECT 1 FROM stocks WHERE symbol = ?)`,
      stock.symbol,
      stock.yfSymbol,
      stock.exchange,
      stock.companyName,
      stock.sector,
      stock.industry,
      stock.description,
      stock.symbol,
    );
  }
}

/**
 * Deterministic 32-bit FNV-1a hash of a symbol.
 *
 * Used to give each stock its own stable seed quote so the list does not show
 * an identical +1.5% for all 102 rows. Same symbol always yields the same
 * numbers, on every launch and every device.
 */
function hashSymbol(symbol: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < symbol.length; i++) {
    hash ^= symbol.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Seeds an offline quote for any stock that does not have one yet.
 *
 * The desktop seeder writes a flat +1.5% move off the bundled base price as a
 * fallback for when yfinance is unavailable. On mobile there is no live feed
 * at all yet, so that flat value would make every row - and therefore the top
 * gainers and top losers lists - identical. Instead the day's move is derived
 * deterministically from the symbol in the range -2.5% to +2.5%.
 *
 * These remain synthetic placeholders: the replay price provider replaces them
 * with real candles in a later phase. Nothing here invents history, it only
 * gives the seed rows a plausible day change.
 */
function seedQuotes(db: Db): void {
  const missing = db.getAllSync<{ id: number; symbol: string }>(
    `SELECT s.id, s.symbol
       FROM stocks s
       LEFT JOIN latest_quotes q ON q.stock_id = s.id
      WHERE q.stock_id IS NULL`,
  );

  if (missing.length === 0) return;

  const baseBySymbol = new Map(SEED_STOCKS.map((s) => [s.symbol, s.basePricePaise]));
  const now = Date.now();

  for (const { id, symbol } of missing) {
    const base = baseBySymbol.get(symbol) ?? 250_000;
    const hash = hashSymbol(symbol);

    // -2.50% .. +2.50%, two decimals, stable per symbol.
    const changePct = ((hash % 5001) - 2500) / 1000;
    const change = Math.round((base * changePct) / 100);
    const prevClose = base - change;
    const open = prevClose + Math.trunc(change * 0.4);

    // Keep high/low outside the open..LTP range regardless of sign.
    const pad = Math.max(1, Math.round(Math.abs(change) / 5));
    const dayHigh = Math.max(open, base) + pad;
    const dayLow = Math.min(open, base) - pad;

    const volume = 400_000 + (hash % 3_000_000);

    db.runSync(
      `INSERT INTO latest_quotes
         (stock_id, price, prev_close, open, day_high, day_low, volume,
          day_change, day_change_pct, week52_high, week52_low,
          return_1m_pct, return_6m_pct, return_1y_pct, avg_volume_20d, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      base,
      prevClose,
      open,
      dayHigh,
      dayLow,
      volume,
      change,
      prevClose === 0 ? 0 : (change / prevClose) * 100,
      Math.round(base * 1.25),
      Math.round(base * 0.78),
      4.8,
      14.2,
      26.5,
      Math.round(volume * 0.83),
      now,
    );
  }
}

function seedHolidays(db: Db): void {
  for (const [date, description] of MARKET_HOLIDAYS) {
    db.runSync(
      `INSERT INTO market_holidays (date, description)
       SELECT ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM market_holidays WHERE date = ?)`,
      date,
      description,
      date,
    );
  }
}

function seedAppState(db: Db): void {
  db.runSync(
    `INSERT INTO app_state (key, value)
     SELECT 'replay_mode', 'true'
     WHERE NOT EXISTS (SELECT 1 FROM app_state WHERE key = 'replay_mode')`,
  );
  db.runSync(
    `INSERT INTO app_state (key, value)
     SELECT 'replay_started_at', ?
     WHERE NOT EXISTS (SELECT 1 FROM app_state WHERE key = 'replay_started_at')`,
    Date.now(),
  );
}

function seedWallet(db: Db): void {
  const now = Date.now();

  db.runSync(
    `INSERT INTO wallet (id, cash_paise, updated_at)
     SELECT 1, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM wallet WHERE id = 1)`,
    STARTING_CASH_PAISE,
    now,
  );

  // Only audit the starting balance that actually exists, so a partially
  // seeded or restored wallet does not get a bogus INITIAL transaction.
  const wallet = db.getFirstSync<{ cash_paise: number }>(
    'SELECT cash_paise FROM wallet WHERE id = 1',
  );
  const hasInitial = db.getFirstSync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM wallet_transactions WHERE type = 'INITIAL'",
  );
  if (wallet && (hasInitial?.n ?? 0) === 0) {
    db.runSync(
      `INSERT INTO wallet_transactions (type, amount, balance_after, note, created_at)
       VALUES ('INITIAL', ?, ?, 'Starting balance', ?)`,
      wallet.cash_paise,
      wallet.cash_paise,
      now,
    );
  }
}

/** Runs every seed step inside one transaction. Safe to call on every launch. */
export function seedDatabase(db: Db): void {
  db.withTransactionSync(() => {
    seedStocks(db);
    seedQuotes(db);
    seedHolidays(db);
    seedAppState(db);
    seedWallet(db);
  });
}
