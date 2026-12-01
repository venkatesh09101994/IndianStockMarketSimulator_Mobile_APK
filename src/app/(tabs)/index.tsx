import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen, ScreenHeader, SectionTitle } from '@/components/screen';
import { StockRow } from '@/components/stock-row';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { STARTING_CASH_PAISE } from '@/constants/trading';
import { getTopGainers, getTopLosers } from '@/db/stocks';
import { getCashPaise } from '@/db/wallet';
import { useQuoteVersion } from '@/hooks/use-quote-version';
import { formatMoney } from '@/utils/format';
import { getMarketStatus } from '@/utils/market-clock';

export default function MarketScreen() {
  const db = useSQLiteContext();
  const quoteVersion = useQuoteVersion();

  const cash = useMemo(() => {
    void quoteVersion;
    return getCashPaise(db);
  }, [db, quoteVersion]);
  const gainers = useMemo(() => {
    void quoteVersion;
    return getTopGainers(db, 5);
  }, [db, quoteVersion]);
  const losers = useMemo(() => {
    void quoteVersion;
    return getTopLosers(db, 5);
  }, [db, quoteVersion]);
  const status = useMemo(() => {
    void quoteVersion;
    return getMarketStatus(db);
  }, [db, quoteVersion]);

  const totalReturn = cash - STARTING_CASH_PAISE;

  return (
    <Screen>
      <ScreenHeader
        title="Market"
        subtitle={status.detail}
        right={
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => router.push('/settings' as never)}
              hitSlop={12}
              accessibilityLabel="Settings">
              <Text style={styles.settingsText}>Settings</Text>
            </Pressable>
            <View
              style={[styles.statusPill, status.open && styles.statusPillOpen]}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: status.open ? Colors.accent : Colors.textMuted },
                ]}
              />
              <Text
                style={[styles.statusText, status.open && styles.statusTextOpen]}>
                {status.label}
              </Text>
            </View>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Hero card - matte black, matching the desktop dashboard banner. */}
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Virtual capital</Text>
          <Text style={styles.heroValue}>{formatMoney(cash)}</Text>
          <View style={styles.heroFooter}>
            <Text style={styles.heroMeta}>
              Starting {formatMoney(STARTING_CASH_PAISE)}
            </Text>
            <Text
              style={[
                styles.heroReturn,
                { color: totalReturn >= 0 ? Colors.gainText : Colors.lossText },
              ]}>
              {totalReturn >= 0 ? '+' : ''}
              {formatMoney(totalReturn)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <SectionTitle>Top gainers</SectionTitle>
          <View style={styles.card}>
            {gainers.map((stock) => (
              <StockRow
                key={stock.symbol}
                stock={stock}
                showSector={false}
                onPress={(item) =>
                  router.push({
                    pathname: '/stock/[symbol]',
                    params: { symbol: item.symbol },
                  })
                }
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <SectionTitle>Top losers</SectionTitle>
          <View style={styles.card}>
            {losers.map((stock) => (
              <StockRow
                key={stock.symbol}
                stock={stock}
                showSector={false}
                onPress={(item) =>
                  router.push({
                    pathname: '/stock/[symbol]',
                    params: { symbol: item.symbol },
                  })
                }
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  settingsText: {
    color: Colors.accentText,
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.two,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  statusPillOpen: {
    backgroundColor: Colors.accentSubtle,
    borderColor: Colors.accent,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextOpen: {
    color: Colors.accentText,
  },
  hero: {
    marginHorizontal: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.xl,
    backgroundColor: Colors.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderStrong,
  },
  heroLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroValue: {
    color: Colors.text,
    fontSize: 40,
    lineHeight: 48,
    fontWeight: '800',
    marginTop: Spacing.one,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.two,
    gap: Spacing.two,
  },
  heroMeta: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  heroReturn: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  section: {
    paddingHorizontal: Spacing.three,
  },
  card: {
    borderRadius: Radius.lg,
    backgroundColor: Colors.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
});
