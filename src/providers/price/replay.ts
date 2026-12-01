import type { SQLiteDatabase } from 'expo-sqlite';

import { MARKET_CLOSE_MINUTES, MARKET_OPEN_MINUTES } from '@/constants/trading';
import { getAppState, setAppState } from '@/db/app-state';
import { getIstMinutes } from '@/utils/market-clock';
import type { PriceProvider, QuoteUpdate } from './types';

const SESSION_MINUTES = MARKET_CLOSE_MINUTES - MARKET_OPEN_MINUTES;

interface ReplayRow {
  id: number;
  price: number;
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  avgVolume20d: number;
  volume: number;
}

function replayStartedAt(db: SQLiteDatabase): number {
  const stored = Number(getAppState(db, 'replay_started_at'));
  if (Number.isFinite(stored) && stored > 0) return stored;

  const now = Date.now();
  setAppState(db, 'replay_started_at', String(now));
  return now;
}

function clamp(value: number, low: number, high: number): number {
  return Math.round(Math.max(low, Math.min(high, value)));
}

/**
 * Offline quotes shaped like the desktop ReplayProvider: a slow sine wave
 * inside the day's range plus a small per-minute jitter. The replay clock loops
 * every NSE session, so prices keep moving even outside market hours.
 *
 * Each refresh recomputes from the stored OHLC anchor rather than the previous
 * price, so restarts and duplicate refreshes cannot drift the series.
 */
export const replayPriceProvider: PriceProvider = {
  id: 'replay',
  label: 'Offline replay',
  async getQuotes(db): Promise<QuoteUpdate[]> {
    const now = Date.now();
    const minutes = Math.max(0, now - replayStartedAt(db)) / 60_000;
    const progress = Math.min(1, Math.max(0.01, (minutes % SESSION_MINUTES) / SESSION_MINUTES));
    const rows = db.getAllSync<ReplayRow>(
      `SELECT stock_id AS id, price, prev_close AS prevClose, open,
              day_high AS dayHigh, day_low AS dayLow,
              COALESCE(avg_volume_20d, 0) AS avgVolume20d, volume
         FROM latest_quotes`,
    );

    return rows.map((row) => {
      const open = row.open > 0 ? row.open : row.price;
      const close = row.price > 0 ? row.price : open;
      const low = Math.min(row.dayLow, row.dayHigh);
      const high = Math.max(row.dayLow, row.dayHigh);
      const wave = Math.sin(progress * Math.PI * 3.5) * (high - low) * 0.28;
      const jitter = Math.cos(getIstMinutes(new Date()) * 0.4) * open * 0.001;
      const price = clamp(open + (close - open) * progress + wave + jitter, low, high);
      const dayChange = price - row.prevClose;

      return {
        stockId: row.id,
        price,
        prevClose: row.prevClose,
        open,
        dayHigh: Math.max(high, price),
        dayLow: Math.min(low, price),
        volume: Math.round(
          (row.avgVolume20d > 0 ? row.avgVolume20d : row.volume) *
            (0.08 + 0.92 * progress),
        ),
        dayChange,
        dayChangePct: row.prevClose > 0 ? (dayChange / row.prevClose) * 100 : 0,
        updatedAt: now,
      };
    });
  },
};
