import type { SQLiteDatabase } from 'expo-sqlite';

/** A stock joined with its current quote, ready for the UI. */
export interface StockWithQuote {
  id: number;
  symbol: string;
  companyName: string;
  sector: string | null;
  industry: string | null;
  description: string | null;
  exchange: string;
  /** LTP in paise. */
  price: number;
  prevClose: number;
  dayChange: number;
  dayChangePct: number;
  volume: number;
  week52High: number | null;
  week52Low: number | null;
}

/** Everything the stock detail screen shows, including the full quote row. */
export interface StockDetail extends StockWithQuote {
  open: number;
  dayHigh: number;
  dayLow: number;
  avgVolume20d: number;
  return1mPct: number;
  return6mPct: number;
  return1yPct: number;
  updatedAt: number;
}

export interface StockFilters {
  /** Free-text match on symbol or company name. */
  search?: string;
  /** Exact sector name, or null/undefined for all sectors. */
  sector?: string | null;
}

/** Escapes LIKE metacharacters so user input matches literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

const STOCK_COLUMNS = `
  s.id             AS id,
  s.symbol         AS symbol,
  s.company_name   AS companyName,
  s.sector         AS sector,
  s.industry       AS industry,
  s.description    AS description,
  s.exchange       AS exchange,
  q.price          AS price,
  q.prev_close     AS prevClose,
  q.day_change     AS dayChange,
  q.day_change_pct AS dayChangePct,
  q.volume         AS volume,
  q.week52_high    AS week52High,
  q.week52_low     AS week52Low
`;

/**
 * Lists active stocks with their latest quote.
 *
 * Quotes are joined rather than left out so the caller always has a price to
 * render; every seeded stock has one, and `seedQuotes` backfills any added later.
 */
export function listStocks(
  db: SQLiteDatabase,
  filters: StockFilters = {},
): StockWithQuote[] {
  const search = filters.search?.trim() ?? '';
  const sector = filters.sector ?? null;

  const params: (string | null)[] = [];
  let where = 'WHERE s.is_active = 1 AND q.stock_id IS NOT NULL';

  if (search) {
    const like = `%${escapeLike(search)}%`;
    where +=
      ` AND (s.symbol LIKE ? ESCAPE '\\'` +
      ` OR s.company_name LIKE ? ESCAPE '\\')`;
    params.push(like, like);
  }

  if (sector) {
    where += ' AND s.sector = ?';
    params.push(sector);
  }

  return db.getAllSync<StockWithQuote>(
    `SELECT ${STOCK_COLUMNS}
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      ${where}
      ORDER BY s.symbol ASC`,
    ...params,
  );
}

/** Distinct sectors, with counts, for the filter chip row. */
export function listSectors(
  db: SQLiteDatabase,
): { sector: string; count: number }[] {
  return db.getAllSync<{ sector: string; count: number }>(
    `SELECT sector, COUNT(*) AS count
       FROM stocks
      WHERE is_active = 1 AND sector IS NOT NULL
      GROUP BY sector
      ORDER BY sector ASC`,
  );
}

/** Single stock by symbol, or null if unknown. */
export function getStock(
  db: SQLiteDatabase,
  symbol: string,
): StockWithQuote | null {
  return db.getFirstSync<StockWithQuote>(
    `SELECT ${STOCK_COLUMNS}
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      WHERE s.symbol = ?`,
    symbol,
  );
}

export function getTopGainers(db: SQLiteDatabase, limit = 5): StockWithQuote[] {
  return db.getAllSync<StockWithQuote>(
    `SELECT ${STOCK_COLUMNS}
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      WHERE s.is_active = 1
      ORDER BY q.day_change_pct DESC
      LIMIT ?`,
    limit,
  );
}

export function getTopLosers(db: SQLiteDatabase, limit = 5): StockWithQuote[] {
  return db.getAllSync<StockWithQuote>(
    `SELECT ${STOCK_COLUMNS}
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      WHERE s.is_active = 1
      ORDER BY q.day_change_pct ASC
      LIMIT ?`,
    limit,
  );
}

/** Single stock with its complete quote row, for the detail screen. */
export function getStockDetail(
  db: SQLiteDatabase,
  symbol: string,
): StockDetail | null {
  return db.getFirstSync<StockDetail>(
    `SELECT ${STOCK_COLUMNS},
            q.open              AS open,
            q.day_high          AS dayHigh,
            q.day_low           AS dayLow,
            q.avg_volume_20d    AS avgVolume20d,
            q.return_1m_pct     AS return1mPct,
            q.return_6m_pct     AS return6mPct,
            q.return_1y_pct     AS return1yPct,
            q.updated_at        AS updatedAt
       FROM stocks s
       JOIN latest_quotes q ON q.stock_id = s.id
      WHERE s.symbol = ?`,
    symbol,
  );
}

/** Is this stock on the watchlist? */
export function isWatchlisted(db: SQLiteDatabase, stockId: number): boolean {
  return (
    db.getFirstSync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM watchlist_items WHERE stock_id = ?',
      stockId,
    )?.n === 1
  );
}

/**
 * Adds or removes a watchlist row and returns the new state.
 * The UNIQUE(stock_id) constraint makes this idempotent either way.
 */
export function toggleWatchlist(
  db: SQLiteDatabase,
  stockId: number,
): boolean {
  if (isWatchlisted(db, stockId)) {
    db.runSync('DELETE FROM watchlist_items WHERE stock_id = ?', stockId);
    return false;
  }
  db.runSync(
    'INSERT INTO watchlist_items (stock_id, created_at) VALUES (?, ?)',
    stockId,
    Date.now(),
  );
  return true;
}

/** Watchlisted stocks, oldest addition first. Empty until the user adds some. */
export function listWatchlist(db: SQLiteDatabase): StockWithQuote[] {
  return db.getAllSync<StockWithQuote>(
    `SELECT ${STOCK_COLUMNS}
       FROM watchlist_items w
       JOIN stocks s          ON s.id = w.stock_id
       JOIN latest_quotes q   ON q.stock_id = s.id
      ORDER BY w.created_at ASC`,
  );
}
