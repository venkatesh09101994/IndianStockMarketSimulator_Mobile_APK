import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';

import { PRICE_REFRESH_MS, refreshQuotes } from '@/providers/price';

/** Mounted inside SQLiteProvider; keeps offline/live quotes current in one place. */
export function PriceFeed() {
  const db = useSQLiteContext();

  useEffect(() => {
    const refresh = () => {
      void refreshQuotes(db).catch(() => undefined);
    };

    refresh();
    const timer = setInterval(refresh, PRICE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [db]);

  return null;
}
