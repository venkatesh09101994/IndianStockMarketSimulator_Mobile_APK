import type { SQLiteDatabase } from 'expo-sqlite';

/** Reads a key from the single-user app_state table. */
export function getAppState(
  db: SQLiteDatabase,
  key: string,
  fallback = '',
): string {
  return (
    db.getFirstSync<{ value: string }>(
      'SELECT value FROM app_state WHERE key = ?',
      key,
    )?.value ?? fallback
  );
}

/** Writes a key, creating it on first use. */
export function setAppState(db: SQLiteDatabase, key: string, value: string): void {
  db.runSync(
    `INSERT INTO app_state (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value,
  );
}

/**
 * Replay mode enables 24/7 offline trading, matching the desktop simulator's
 * "Simulator Control" toggle. Until live quotes exist the mobile app ships with
 * replay on, so orders can be tested outside NSE hours.
 */
export function isReplayMode(db: SQLiteDatabase): boolean {
  return getAppState(db, 'replay_mode', 'true').toLowerCase() === 'true';
}
