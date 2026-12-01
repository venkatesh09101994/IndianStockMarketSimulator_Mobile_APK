import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Screen, ScreenHeader } from '@/components/screen';
import { StockRow } from '@/components/stock-row';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { listSectors, listStocks } from '@/db/stocks';
import { useQuoteVersion } from '@/hooks/use-quote-version';

export default function StocksScreen() {
  const db = useSQLiteContext();
  const quoteVersion = useQuoteVersion();
  const [search, setSearch] = useState('');
  const [sector, setSector] = useState<string | null>(null);

  const sectors = useMemo(() => listSectors(db), [db]);
  const stocks = useMemo(() => {
    void quoteVersion;
    return listStocks(db, { search, sector });
  }, [db, search, sector, quoteVersion]);

  return (
    <Screen>
      <ScreenHeader
        title="Stocks"
        subtitle={`${stocks.length} of 102 listed`}
      />

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search symbol or company"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.search}
          accessibilityLabel="Search stocks"
        />
        {search.length > 0 ? (
          <Pressable
            onPress={() => setSearch('')}
            hitSlop={12}
            accessibilityLabel="Clear search"
            style={styles.clear}>
            <Text style={styles.clearText}>✕</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        <Chip
          label="All"
          selected={sector === null}
          onPress={() => setSector(null)}
        />
        {sectors.map(({ sector: name, count }) => (
          <Chip
            key={name}
            label={`${name} · ${count}`}
            selected={sector === name}
            onPress={() => setSector(sector === name ? null : name)}
          />
        ))}
      </ScrollView>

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
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        windowSize={10}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matches</Text>
            <Text style={styles.emptyBody}>
              Try a different symbol, company name or sector.
            </Text>
          </View>
        }
        contentContainerStyle={styles.list}
      />
    </Screen>
  );
}

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    paddingHorizontal: Spacing.three,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  searchIcon: {
    color: Colors.textMuted,
    fontSize: 18,
  },
  search: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
    paddingVertical: Spacing.three,
  },
  clear: {
    padding: 4,
  },
  clearText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  chips: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.accentSubtle,
    borderColor: Colors.accent,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: Colors.accentText,
  },
  list: {
    flexGrow: 1,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.five,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },
  emptyBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
