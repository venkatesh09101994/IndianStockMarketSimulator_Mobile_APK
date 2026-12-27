/**
 * SQLite schema for the mobile port of IndianStockMarketSimulator.
 *
 * Ported from the desktop backend's SQLAlchemy models
 * (backend/app/models/*.py) with two deliberate differences:
 *
 *  1. No `users` table or `user_id` columns. The mobile app is local-only and
 *     single-user, so auth has no meaning here and every unique constraint
 *     that included `user_id` is now keyed on the natural columns instead.
 *  2. Timestamps are epoch milliseconds (INTEGER) rather than SQL DATETIME.
 *     That is what JavaScript produces natively and it compares/sorts correctly
 *     in SQLite without date-parsing round trips.
 *
 * All money is INTEGER paise. Never store rupees as a float.
 */

/** Bump when adding a migration to [MIGRATIONS]. */
export const SCHEMA_VERSION = 4;

/** The subset of `SQLiteDatabase` that migrations need. */
interface MigrateDb {
  execSync(sql: string): void;
  getFirstSync<T>(source: string, ...params: unknown[]): T | null;
}

type Migration = (db: MigrateDb) => void;

/**
 * Run in order; each runs only if `PRAGMA user_version` is still behind.
 * Add a new entry and bump SCHEMA_VERSION for every schema change.
 */
const MIGRATIONS: Record<number, Migration> = {
  1: (db) => {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS stocks (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol          TEXT    NOT NULL UNIQUE,
        yf_symbol       TEXT    NOT NULL UNIQUE,
        exchange        TEXT    NOT NULL DEFAULT 'NSE',
        company_name    TEXT    NOT NULL,
        sector          TEXT,
        industry        TEXT,
        logo_url        TEXT,
        market_cap      INTEGER,
        pe_ratio        REAL,
        dividend_yield  REAL,
        description     TEXT,
        is_active       INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS idx_stocks_sector ON stocks(sector);

      CREATE TABLE IF NOT EXISTS latest_quotes (
        stock_id        INTEGER PRIMARY KEY REFERENCES stocks(id) ON DELETE CASCADE,
        price           INTEGER NOT NULL,
        prev_close      INTEGER NOT NULL,
        open            INTEGER NOT NULL,
        day_high        INTEGER NOT NULL,
        day_low         INTEGER NOT NULL,
        volume          INTEGER NOT NULL DEFAULT 0,
        day_change      INTEGER NOT NULL DEFAULT 0,
        day_change_pct  REAL    NOT NULL DEFAULT 0,
        week52_high     INTEGER,
        week52_low      INTEGER,
        return_1m_pct   REAL    NOT NULL DEFAULT 0,
        return_6m_pct   REAL    NOT NULL DEFAULT 0,
        return_1y_pct   REAL    NOT NULL DEFAULT 0,
        avg_volume_20d  INTEGER NOT NULL DEFAULT 0,
        updated_at      INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS price_history (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        stock_id  INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
        interval  TEXT    NOT NULL,
        ts        INTEGER NOT NULL,
        open      INTEGER NOT NULL,
        high      INTEGER NOT NULL,
        low       INTEGER NOT NULL,
        close     INTEGER NOT NULL,
        volume    INTEGER NOT NULL DEFAULT 0,
        UNIQUE (stock_id, interval, ts)
      );
      CREATE INDEX IF NOT EXISTS idx_price_history
        ON price_history(stock_id, interval, ts);

      CREATE TABLE IF NOT EXISTS wallet (
        id          INTEGER PRIMARY KEY CHECK (id = 1),
        cash_paise  INTEGER NOT NULL,
        updated_at  INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        type          TEXT    NOT NULL,
        amount        INTEGER NOT NULL,
        balance_after INTEGER NOT NULL,
        ref_order_id  INTEGER,
        ref_trade_id  INTEGER,
        note          TEXT,
        created_at    INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        stock_id         INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
        side             TEXT    NOT NULL,
        product_type     TEXT    NOT NULL,
        order_type       TEXT    NOT NULL,
        quantity         INTEGER NOT NULL,
        filled_quantity  INTEGER NOT NULL DEFAULT 0,
        limit_price      INTEGER,
        trigger_price    INTEGER,
        placed_price     INTEGER,
        placed_day_high  INTEGER,
        placed_day_low   INTEGER,
        validity         TEXT    NOT NULL DEFAULT 'DAY',
        status           TEXT    NOT NULL DEFAULT 'PENDING',
        reject_reason    TEXT,
        blocked_amount   INTEGER NOT NULL DEFAULT 0,
        created_at       INTEGER NOT NULL,
        executed_at      INTEGER,
        expires_at       INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_stock  ON orders(stock_id);

      CREATE TABLE IF NOT EXISTS trades (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id      INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
        stock_id      INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
        side          TEXT    NOT NULL,
        product_type  TEXT    NOT NULL,
        quantity      INTEGER NOT NULL,
        price         INTEGER NOT NULL,
        total_value   INTEGER NOT NULL,
        charges       INTEGER NOT NULL DEFAULT 0,
        realized_pnl  INTEGER,
        reason        TEXT    NOT NULL DEFAULT 'USER',
        executed_at   INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_trades_stock ON trades(stock_id);

      CREATE TABLE IF NOT EXISTS holdings (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        stock_id      INTEGER NOT NULL UNIQUE REFERENCES stocks(id) ON DELETE CASCADE,
        quantity      INTEGER NOT NULL,
        avg_buy_price INTEGER NOT NULL,
        updated_at    INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS positions (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        stock_id       INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
        trade_date     TEXT    NOT NULL,
        net_quantity   INTEGER NOT NULL DEFAULT 0,
        avg_price      INTEGER NOT NULL DEFAULT 0,
        margin_blocked INTEGER NOT NULL DEFAULT 0,
        realized_pnl   INTEGER NOT NULL DEFAULT 0,
        is_open        INTEGER NOT NULL DEFAULT 1,
        closed_at      INTEGER,
        UNIQUE (stock_id, trade_date)
      );
      CREATE INDEX IF NOT EXISTS idx_positions_open ON positions(is_open);

      CREATE TABLE IF NOT EXISTS watchlist_items (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        stock_id   INTEGER NOT NULL UNIQUE REFERENCES stocks(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS market_holidays (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        date        TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS app_state (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_decisions (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol           TEXT    NOT NULL,
        action           TEXT    NOT NULL,
        quantity         INTEGER NOT NULL DEFAULT 0,
        confidence       REAL    NOT NULL DEFAULT 0,
        reasoning        TEXT    NOT NULL DEFAULT '',
        model            TEXT    NOT NULL DEFAULT '',
        executed         INTEGER NOT NULL DEFAULT 0,
        dry_run          INTEGER NOT NULL DEFAULT 0,
        scheduled        INTEGER NOT NULL DEFAULT 0,
        guardrail_note   TEXT,
        debate_transcript TEXT,
        was_correct      INTEGER,
        outcome_pnl      INTEGER,
        order_id         INTEGER,
        created_at       INTEGER NOT NULL
      );
    `);
  },
  2: (db) => {
    // Existing installs were seeded with replay off. The mobile app has no live
    // feed yet, so enable the offline simulator clock unless it was changed.
    db.execSync(`
      INSERT INTO app_state (key, value) VALUES ('replay_mode', 'true')
        ON CONFLICT(key) DO UPDATE SET value = 'true'
        WHERE app_state.value = 'false';
    `);
  },
  3: (db) => {
    // Keep the exact cost basis for CNC holdings instead of only a rounded
    // per-share average, so realized P&L reconciles to the paise.
    db.execSync('ALTER TABLE holdings ADD COLUMN cost_total_paise INTEGER;');
    db.execSync(
      'UPDATE holdings SET cost_total_paise = quantity * avg_buy_price WHERE cost_total_paise IS NULL;',
    );
  },
  4: (db) => {
    // Auto square-off creates a trade without a user order.
    db.execSync(`
      CREATE TABLE trades_v4 (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id      INTEGER UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
        stock_id      INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
        side          TEXT    NOT NULL,
        product_type  TEXT    NOT NULL,
        quantity      INTEGER NOT NULL,
        price         INTEGER NOT NULL,
        total_value   INTEGER NOT NULL,
        charges       INTEGER NOT NULL DEFAULT 0,
        realized_pnl  INTEGER,
        reason        TEXT    NOT NULL DEFAULT 'USER',
        executed_at   INTEGER NOT NULL
      );
      INSERT INTO trades_v4
        (id, order_id, stock_id, side, product_type, quantity, price,
         total_value, charges, realized_pnl, reason, executed_at)
      SELECT id, order_id, stock_id, side, product_type, quantity, price,
             total_value, charges, realized_pnl, reason, executed_at
        FROM trades;
      DROP TABLE trades;
      ALTER TABLE trades_v4 RENAME TO trades;
      CREATE INDEX IF NOT EXISTS idx_trades_stock ON trades(stock_id);
    `);
  },
};

/** Applies every pending migration. Safe to call on every launch. */
export function migrate(db: MigrateDb): void {
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  let from = row?.user_version ?? 0;

  while (from < SCHEMA_VERSION) {
    from += 1;
    const migration = MIGRATIONS[from];
    if (!migration) {
      throw new Error(`Missing migration for schema version ${from}`);
    }
    migration(db);
    db.execSync(`PRAGMA user_version = ${from}`);
  }
}
