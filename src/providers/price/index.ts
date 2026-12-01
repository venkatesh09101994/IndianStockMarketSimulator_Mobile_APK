import type { SQLiteDatabase } from 'expo-sqlite';

import { isReplayMode, setAppState } from '@/db/app-state';
import { runTradingEngine } from '@/engine/trading';
import { livePriceProvider } from './live';
import { replayPriceProvider } from './replay';
import type { PriceProvider, QuoteUpdate } from './types';

export const PRICE_REFRESH_MS = 60_000;

export function getActivePriceProvider(db: SQLiteDatabase): PriceProvider {
  return isReplayMode(db) ? replayPriceProvider : livePriceProvider;
}

function applyQuotes(db: SQLiteDatabase, quotes: QuoteUpdate[]): void {
  db.withTransactionSync(() => {
    for (const quote of quotes) {
      db.runSync(
        `UPDATE latest_quotes
            SET price = ?, prev_close = ?, open = ?, day_high = ?, day_low = ?,
                volume = ?, day_change = ?, day_change_pct = ?,
                week52_high = COALESCE(?, week52_high),
                week52_low  = COALESCE(?, week52_low),
                updated_at = ?
          WHERE stock_id = ?`,
        quote.price,
        quote.prevClose,
        quote.open,
        quote.dayHigh,
        quote.dayLow,
        quote.volume,
        quote.dayChange,
        quote.dayChangePct,
        quote.week52High ?? null,
        quote.week52Low ?? null,
        quote.updatedAt,
        quote.stockId,
      );
    }
  });
}

export interface RefreshResult {
  provider: PriceProvider['id'];
  updated: number;
  fallbackError?: string;
}

/** Fetches quotes, persists them, then lets pending orders react to new prices. */
export async function refreshQuotes(db: SQLiteDatabase): Promise<RefreshResult> {
  const preferred = getActivePriceProvider(db);
  let provider = preferred;
  let fallbackError: string | undefined;
  let quotes: QuoteUpdate[];

  try {
    try {
      quotes = await preferred.getQuotes(db);
    } catch (error) {
      if (preferred.id !== 'live') throw error;
      fallbackError = error instanceof Error ? error.message : 'Live quotes failed.';
      provider = replayPriceProvider;
      quotes = await replayPriceProvider.getQuotes(db);
    }

    applyQuotes(db, quotes);
    setAppState(db, 'quote_version', String(Date.now()));
    setAppState(db, 'quote_provider', provider.id);
    setAppState(db, 'quote_updated_at', String(Date.now()));
    setAppState(db, 'quote_count', String(quotes.length));
    setAppState(db, 'quote_error', fallbackError ?? '');
    runTradingEngine(db);

    return { provider: provider.id, updated: quotes.length, fallbackError };
  } catch (error) {
    setAppState(
      db,
      'quote_error',
      error instanceof Error ? error.message : 'Quote refresh failed.',
    );
    throw error;
  }
}

export type { PriceProvider, QuoteUpdate } from './types';
