import type { SQLiteDatabase } from 'expo-sqlite';

import { runTradingEngine } from '../engine/trading';
import { migrate } from '@/db/schema';
import { seedDatabase } from '@/db/seed';

/** Name of the on-device database file. */
export const DATABASE_NAME = 'market-simulator.db';

/**
 * Passed to `<SQLiteProvider onInit={...}>`.
 *
 * Must be a module-level named function: expo-sqlite compares `onInit` by
 * reference in its provider memo and effect deps, so an inline arrow would
 * reopen and re-seed the database on every render.
 */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  migrate(db);
  seedDatabase(db);
  runTradingEngine(db);
}

export type { SQLiteDatabase };
