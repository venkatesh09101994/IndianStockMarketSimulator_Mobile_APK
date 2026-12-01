import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, Screen, SectionTitle } from '@/components/screen';
import { OrderTicket } from '@/components/order-ticket';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { type OrderSide } from '@/db/orders';
import type { PlaceOrderResult } from '@/engine/trading';
import {
  getStockDetail,
  isWatchlisted,
  toggleWatchlist,
} from '@/db/stocks';
import {
  formatMoney,
  formatPercent,
  formatSignedMoney,
  formatVolume,
} from '@/utils/format';
import { useQuoteVersion } from '@/hooks/use-quote-version';

/** Full-screen stock page: quote, stats, watchlist toggle and order ticket. */
export default function StockDetailScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const quoteVersion = useQuoteVersion();
  const stock = useMemo(() => {
    void quoteVersion;
    return getStockDetail(db, symbol);
  }, [db, symbol, quoteVersion]);
  const [watchlisted, setWatchlisted] = useState(() => {
    const next = getStockDetail(db, symbol);
    return next !== null && isWatchlisted(db, next.id);
  });
  const [ticketSide, setTicketSide] = useState<OrderSide>('BUY');
  const [ticketVisible, setTicketVisible] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  // The screen stays mounted in the stack, so refresh on every return (e.g.
  // after a watchlist toggle or a trip to the Orders tab).
  useFocusEffect(
    useCallback(() => {
      setWatchlisted(stock !== null && isWatchlisted(db, stock.id));
      setConfirmation(null);
    }, [db, stock]),
  );

  const isUp = (stock?.dayChangePct ?? 0) >= 0;

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="Back"
          style={styles.back}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <Text style={styles.crumb}>Stocks / {symbol}</Text>
      </View>

      {stock ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + Spacing.four },
          ]}>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.heroNames}>
                <Text style={styles.symbol}>{stock.symbol}</Text>
                <Text style={styles.company}>{stock.companyName}</Text>
                <Text style={styles.meta}>
                  {[stock.sector, stock.industry]
                    .filter(Boolean)
                    .join(' · ') || stock.exchange}
                </Text>
              </View>
              <View style={styles.exchangePill}>
                <Text style={styles.exchangeText}>{stock.exchange}</Text>
              </View>
            </View>

            <Text style={styles.price}>{formatMoney(stock.price)}</Text>
            <Text style={[styles.change, { color: isUp ? Colors.gainText : Colors.lossText }]}>
              {isUp ? '▲' : '▼'} {formatSignedMoney(stock.dayChange)} (
              {formatPercent(stock.dayChangePct)})
            </Text>
            <Text style={styles.updated}>
              Updated{' '}
              {new Date(stock.updatedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>

            <View style={styles.actions}>
              <Pressable
                onPress={() => setWatchlisted(toggleWatchlist(db, stock.id))}
                style={[styles.action, watchlisted && styles.actionWatched]}
                accessibilityState={{ selected: watchlisted }}>
                <Text style={[styles.actionText, watchlisted && styles.actionTextWatched]}>
                  {watchlisted ? '★ Watching' : '☆ Watchlist'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setTicketSide('BUY');
                  setTicketVisible(true);
                }}
                style={[styles.action, styles.buy]}>
                <Text style={styles.actionTextStrong}>Buy</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setTicketSide('SELL');
                  setTicketVisible(true);
                }}
                style={[styles.action, styles.sell]}>
                <Text style={styles.actionTextStrong}>Sell</Text>
              </Pressable>
            </View>

            {confirmation ? (
              <Text style={styles.confirmation}>{confirmation}</Text>
            ) : null}
          </View>

          <View style={styles.section}>
            <SectionTitle>Key statistics</SectionTitle>
            <View style={styles.card}>
              <View style={styles.statGrid}>
                <Stat label="Open" value={formatMoney(stock.open)} />
                <Stat label="Prev close" value={formatMoney(stock.prevClose)} />
                <Stat label="Day high" value={formatMoney(stock.dayHigh)} />
                <Stat label="Day low" value={formatMoney(stock.dayLow)} />
                <Stat
                  label="52W high"
                  value={stock.week52High === null ? '—' : formatMoney(stock.week52High)}
                />
                <Stat
                  label="52W low"
                  value={stock.week52Low === null ? '—' : formatMoney(stock.week52Low)}
                />
                <Stat label="Volume" value={formatVolume(stock.volume)} />
                <Stat
                  label="Avg 20d volume"
                  value={formatVolume(stock.avgVolume20d)}
                />
                <Stat label="1M return" value={formatPercent(stock.return1mPct)} />
                <Stat label="6M return" value={formatPercent(stock.return6mPct)} />
                <Stat label="1Y return" value={formatPercent(stock.return1yPct)} />
              </View>
            </View>
          </View>

          {stock.description ? (
            <View style={styles.section}>
              <SectionTitle>About</SectionTitle>
              <View style={styles.card}>
                <Text style={styles.description}>{stock.description}</Text>
              </View>
            </View>
          ) : null}
        </ScrollView>
      ) : (
        <EmptyState
          icon="◍"
          title="Stock not found"
          body={`No quote for ${symbol} on this device.`}
        />
      )}

      {stock && ticketVisible ? (
        <OrderTicket
          stock={stock}
          initialSide={ticketSide}
          onClose={() => setTicketVisible(false)}
          onSubmitted={(result: PlaceOrderResult) =>
            setConfirmation(
              result.status === 'FILLED'
                ? `Order #${result.orderId} filled at ${formatMoney(result.fillPrice ?? stock.price)}.`
                : `Order #${result.orderId} is open — check Orders for status.`,
            )
          }
        />
      ) : null}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  back: {
    paddingVertical: 4,
    paddingRight: Spacing.two,
  },
  backText: {
    color: Colors.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  crumb: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  content: {
    gap: Spacing.four,
  },
  hero: {
    marginHorizontal: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.xl,
    backgroundColor: Colors.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderStrong,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  heroNames: {
    flex: 1,
    minWidth: 0,
  },
  symbol: {
    color: Colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  company: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  exchangePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  exchangeText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  price: {
    color: Colors.text,
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    marginTop: Spacing.three,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  change: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  updated: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: Spacing.one,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.four,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  actionWatched: {
    backgroundColor: Colors.accentSubtle,
    borderColor: Colors.accent,
  },
  buy: {
    backgroundColor: Colors.accentStrong,
    borderColor: Colors.accentStrong,
  },
  sell: {
    backgroundColor: Colors.loss,
    borderColor: Colors.loss,
  },
  actionText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  actionTextWatched: {
    color: Colors.accentText,
  },
  actionTextStrong: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  confirmation: {
    color: Colors.accentText,
    fontSize: 12,
    lineHeight: 18,
    marginTop: Spacing.two,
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
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  stat: {
    flex: 1,
    minWidth: '46%',
    gap: 2,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statValue: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    padding: Spacing.three,
  },
});
