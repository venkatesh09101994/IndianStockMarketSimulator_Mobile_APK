/**
 * NSE market clock.
 *
 * All times are IST wall-clock minutes since midnight, derived from the device
 * clock by shifting into UTC+5:30. The simulator's replay mode drives its own
 * clock separately; these helpers answer "what time is it right now".
 */

import type { SQLiteDatabase } from 'expo-sqlite';

import {
  MARKET_CLOSE_MINUTES,
  MARKET_OPEN_MINUTES,
  SQUARE_OFF_MINUTES,
} from '../constants/trading';
import { isReplayMode } from '../db/app-state';

/** IST is UTC+5:30. */
const IST_OFFSET_MINUTES = 330;

/**
 * Returns a Date whose local fields (getHours/getMinutes/getDay) are the IST
 * wall clock, regardless of the device timezone.
 */
function toIst(date: Date): Date {
  return new Date(date.getTime() + (date.getTimezoneOffset() + IST_OFFSET_MINUTES) * 60_000);
}

/** Minutes since IST midnight, 0..1439. */
export function getIstMinutes(date: Date = new Date()): number {
  const ist = toIst(date);
  return ist.getHours() * 60 + ist.getMinutes();
}

/** 0 = Sunday .. 6 = Saturday, in IST. */
export function getIstDayOfWeek(date: Date = new Date()): number {
  return toIst(date).getDay();
}

export function isWeekend(date: Date = new Date()): boolean {
  const day = getIstDayOfWeek(date);
  return day === 0 || day === 6;
}

/** YYYY-MM-DD in IST, for joining `market_holidays`. */
export function getIstDateKey(date: Date = new Date()): string {
  const ist = toIst(date);
  const month = String(ist.getMonth() + 1).padStart(2, '0');
  const day = String(ist.getDate()).padStart(2, '0');
  return `${ist.getFullYear()}-${month}-${day}`;
}

export function isMarketHoliday(db: SQLiteDatabase, date: Date = new Date()): boolean {
  return (
    db.getFirstSync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM market_holidays WHERE date = ?',
      getIstDateKey(date),
    )?.n === 1
  );
}

/** True between 09:15 and 15:30 IST on a weekday. */
export function isMarketOpen(date: Date = new Date()): boolean {
  if (isWeekend(date)) return false;
  const minutes = getIstMinutes(date);
  return minutes >= MARKET_OPEN_MINUTES && minutes < MARKET_CLOSE_MINUTES;
}

/** Live market hours, or replay mode's 24/7 simulator clock. */
export function isTradingSessionOpen(db: SQLiteDatabase, date: Date = new Date()): boolean {
  if (isReplayMode(db)) return true;
  if (isMarketHoliday(db, date)) return false;
  return isMarketOpen(date);
}

/** MIS is allowed until 15:15 IST, or anytime in replay mode. */
export function isMisAllowed(db: SQLiteDatabase, date: Date = new Date()): boolean {
  if (!isTradingSessionOpen(db, date)) return false;
  if (isReplayMode(db)) return true;
  return getIstMinutes(date) < SQUARE_OFF_MINUTES;
}

export type MarketStatus = {
  open: boolean;
  label: string;
  /** e.g. "09:15 - 15:30" or a weekend message. */
  detail: string;
};

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Human-readable status for the header pill. */
export function getMarketStatus(
  db?: SQLiteDatabase,
  date: Date = new Date(),
): MarketStatus {
  if (db && isReplayMode(db)) {
    return {
      open: true,
      label: 'Replay Mode',
      detail: 'Offline simulator · 24/7 trading',
    };
  }

  if (isWeekend(date) || (db !== undefined && isMarketHoliday(db, date))) {
    return {
      open: false,
      label: 'Market Closed',
      detail: 'Weekend - replay data only',
    };
  }

  const minutes = getIstMinutes(date);

  if (minutes < MARKET_OPEN_MINUTES) {
    return {
      open: false,
      label: 'Pre-open',
      detail: `Opens ${formatMinutes(MARKET_OPEN_MINUTES)} IST`,
    };
  }

  if (minutes >= MARKET_CLOSE_MINUTES) {
    return {
      open: false,
      label: 'Market Closed',
      detail: `Closed at ${formatMinutes(MARKET_CLOSE_MINUTES)} IST`,
    };
  }

  return {
    open: true,
    label: 'Market Open',
    detail: `${formatMinutes(MARKET_OPEN_MINUTES)} - ${formatMinutes(MARKET_CLOSE_MINUTES)} IST`,
  };
}
