import type { SQLiteDatabase } from 'expo-sqlite';

/** One row of quote data, always in paise unless the field says otherwise. */
export interface QuoteUpdate {
  stockId: number;
  price: number;
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  dayChange: number;
  dayChangePct: number;
  week52High?: number | null;
  week52Low?: number | null;
  updatedAt: number;
}

/** Swappable quote source, mirroring the desktop PriceProvider ABC. */
export interface PriceProvider {
  id: 'replay' | 'live';
  label: string;
  getQuotes(db: SQLiteDatabase): Promise<QuoteUpdate[]>;
}
