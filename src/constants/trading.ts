/**
 * Trading rules ported from the desktop backend's config.py / .env.
 * Money is always INTEGER paise.
 */

/** ₹10,00,000 starting cash (100000000 paise). */
export const STARTING_CASH_PAISE = 100_000_000;

/** MIS (intraday) blocks 20% of the position value, i.e. 5x leverage. */
export const MIS_MARGIN_PERCENT = 20;

/** NSE equity circuit limit: prices may not move more than this in a day. */
export const CIRCUIT_LIMIT_PERCENT = 20;

/** Market clock, IST. */
export const MARKET_OPEN_MINUTES = 9 * 60 + 15; // 09:15
export const MARKET_CLOSE_MINUTES = 15 * 60 + 30; // 15:30
/** Intraday positions are squared off from this time. */
export const SQUARE_OFF_MINUTES = 15 * 60 + 15; // 15:15

/** Order sides. */
export type OrderSide = 'BUY' | 'SELL';

/** CNC = delivery (overnight), MIS = intraday with leverage. */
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
