import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getAppState } from '@/db/app-state';

/** Polls the quote revision so screens refresh when the price feed updates. */
export function useQuoteVersion(): number {
  const db = useSQLiteContext();
  const [version, setVersion] = useState(() =>
    Number(getAppState(db, 'quote_version', '0')) || 0,
  );

  useEffect(() => {
    const refresh = () =>
      setVersion(Number(getAppState(db, 'quote_version', '0')) || 0);
    const timer = setInterval(refresh, 15_000);
    return () => clearInterval(timer);
  }, [db]);

  return version;
}
