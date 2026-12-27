import type { SQLiteDatabase } from 'expo-sqlite';

import { STARTING_CASH_PAISE } from '@/constants/trading';

/** Cash balance in paise. There is exactly one wallet row (id = 1). */
export function getCashPaise(db: SQLiteDatabase): number {
  const row = db.getFirstSync<{ cash_paise: number }>(
    'SELECT cash_paise FROM wallet WHERE id = 1',
  );
  // Defensive: seedWallet always creates the row, but never render NaN if a
  // future migration runs before seeding.
  return row?.cash_paise ?? STARTING_CASH_PAISE;
}

/** Writes the single wallet row. Money is always paise. */
export function setCashPaise(db: SQLiteDatabase, cashPaise: number): void {
  db.runSync(
    'UPDATE wallet SET cash_paise = ?, updated_at = ? WHERE id = 1',
    cashPaise,
    Date.now(),
  );
}

/** Appends an auditable cash movement. `amount` is signed paise. */
export function addWalletTransaction(
  db: SQLiteDatabase,
  tx: {
    type: string;
    amount: number;
    balanceAfter: number;
    refOrderId?: number | null;
    note?: string;
  },
): void {
  db.runSync(
    `INSERT INTO wallet_transactions
       (type, amount, balance_after, ref_order_id, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    tx.type,
    tx.amount,
    tx.balanceAfter,
    tx.refOrderId ?? null,
    tx.note ?? null,
    Date.now(),
  );
}

export interface WalletTransaction {
  id: number;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string | null;
  createdAt: number;
}

export function listWalletTransactions(
  db: SQLiteDatabase,
  limit = 20,
): WalletTransaction[] {
  return db.getAllSync<WalletTransaction>(
    `SELECT id,
            type            AS type,
            amount          AS amount,
            balance_after   AS balanceAfter,
            note            AS note,
            created_at      AS createdAt
       FROM wallet_transactions
      ORDER BY id DESC
      LIMIT ?`,
    limit,
  );
}
