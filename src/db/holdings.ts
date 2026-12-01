import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Shares available to sell in CNC: holdings minus shares already reserved by
 * pending sell orders. Pending sell reservations stop one holding being sold
 * twice by splitting it across several tickets.
 */
export function getAvailableSellQuantity(
  db: SQLiteDatabase,
  stockId: number,
): number {
  return (
    db.getFirstSync<{ quantity: number }>(
      `SELECT COALESCE((SELECT quantity FROM holdings WHERE stock_id = ?), 0)
            - COALESCE((SELECT SUM(quantity - filled_quantity)
                          FROM orders
                         WHERE stock_id = ?
                           AND side = 'SELL'
                           AND product_type = 'CNC'
                           AND status = 'PENDING'), 0) AS quantity`,
      stockId,
      stockId,
    )?.quantity ?? 0
  );
}

/** CNC holdings with their current mark-to-market P&L, in paise. */
export interface Holding {
  stockId: number;
  symbol: string;
  companyName: string;
  quantity: number;
  avgBuyPrice: number;
  price: number;
  pnl: number;
}

export function listHoldings(db: SQLiteDatabase): Holding[] {
  return db.getAllSync<Holding>(
    `SELECT h.stock_id        AS stockId,
            s.symbol          AS symbol,
            s.company_name    AS companyName,
            h.quantity        AS quantity,
            h.avg_buy_price   AS avgBuyPrice,
            q.price           AS price,
            (q.price - h.avg_buy_price) * h.quantity AS pnl
       FROM holdings h
       JOIN stocks s        ON s.id = h.stock_id
       JOIN latest_quotes q ON q.stock_id = h.stock_id
      ORDER BY s.symbol ASC`,
  );
}

/** Open MIS positions with their current mark-to-market P&L, in paise. */
export interface Position {
  stockId: number;
  symbol: string;
  companyName: string;
  netQuantity: number;
  avgPrice: number;
  marginBlocked: number;
  realizedPnl: number;
  price: number;
  pnl: number;
}

export function listOpenPositions(db: SQLiteDatabase): Position[] {
  return db.getAllSync<Position>(
    `SELECT p.stock_id        AS stockId,
            s.symbol          AS symbol,
            s.company_name    AS companyName,
            p.net_quantity    AS netQuantity,
            p.avg_price       AS avgPrice,
            p.margin_blocked  AS marginBlocked,
            p.realized_pnl    AS realizedPnl,
            q.price           AS price,
            CASE WHEN p.net_quantity > 0
                   THEN (q.price - p.avg_price) * p.net_quantity
                   ELSE (p.avg_price - q.price) * -p.net_quantity
            END AS pnl
       FROM positions p
       JOIN stocks s        ON s.id = p.stock_id
       JOIN latest_quotes q ON q.stock_id = p.stock_id
      WHERE p.is_open = 1 AND p.net_quantity != 0
      ORDER BY s.symbol ASC`,
  );
}
