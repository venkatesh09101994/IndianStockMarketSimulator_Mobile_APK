import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { EmptyState, Screen, ScreenHeader } from '@/components/screen';
import { StockRow } from '@/components/stock-row';
import { Spacing } from '@/constants/theme';
import { listWatchlist, type StockWithQuote } from '@/db/stocks';
import { useQuoteVersion } from '@/hooks/use-quote-version';

export default function WatchlistScreen() {
  const db = useSQLiteContext();
  const quoteVersion = useQuoteVersion();
  const [stocks, setStocks] = useState<StockWithQuote[]>(() => listWatchlist(db));

  // Toggling on the detail screen changes this table while this tab stays
  // mounted, so reload whenever it comes back into focus or quotes update.
  useFocusEffect(
    useCallback(() => {
      void quoteVersion;
      setStocks(listWatchlist(db));
    }, [db, quoteVersion]),
  );

  return (
    <Screen>
      <ScreenHeader
        title="Watchlist"
        subtitle={
          stocks.length > 0
            ? `${stocks.length} saved`
            : 'Track stocks you care about'
        }
      />

      <FlatList
        data={stocks}
        keyExtractor={(item) => item.symbol}
        renderItem={({ item }) => (
          <StockRow
            stock={item}
            onPress={(stock) =>
              router.push({
                pathname: '/stock/[symbol]',
                params: { symbol: stock.symbol },
              })
            }
          />
        )}
        initialNumToRender={12}
        contentContainerStyle={
          stocks.length === 0 ? styles.emptyList : styles.list
        }
        ListEmptyComponent={
          <EmptyState
            icon="🔖"
            title="Nothing saved yet"
            body="Open a stock and tap the bookmark to keep it here for quick access."
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'transparent',
    paddingBottom: Spacing.six,
  },
  emptyList: {
    flexGrow: 1,
  },
});
