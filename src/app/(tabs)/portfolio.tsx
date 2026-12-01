import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Screen, ScreenHeader, SectionTitle } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { STARTING_CASH_PAISE } from '@/constants/trading';
import {
  listHoldings,
  listOpenPositions,
  type Holding,
  type Position,
} from '@/db/holdings';
import { runTradingEngine } from '@/engine/trading';
import { formatCount, formatMoney, formatSignedMoney } from '@/utils/format';
import { getCashPaise } from '@/db/wallet';
import { useQuoteVersion } from '@/hooks/use-quote-version';

export default function PortfolioScreen() {
  const db = useSQLiteContext();
  const quoteVersion = useQuoteVersion();
  const [cash, setCash] = useState(() => getCashPaise(db));
  const [holdings, setHoldings] = useState<Holding[]>(() => listHoldings(db));
  const [positions, setPositions] = useState<Position[]>(() => listOpenPositions(db));

  useFocusEffect(
    useCallback(() => {
      void quoteVersion;
      runTradingEngine(db);
      setCash(getCashPaise(db));
      setHoldings(listHoldings(db));
      setPositions(listOpenPositions(db));
    }, [db, quoteVersion]),
  );

  const deployed = STARTING_CASH_PAISE - cash;

  return (
    <Screen>
      <ScreenHeader title="Portfolio" subtitle="Holdings and intraday positions" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.summaryRow}>
          <SummaryCard label="Available cash" value={formatMoney(cash)} />
          <SummaryCard
            label="Deployed"
            value={formatMoney(deployed)}
            tone={deployed > 0 ? 'neutral' : 'muted'}
          />
        </View>

        <View style={styles.section}>
          <SectionTitle>Holdings</SectionTitle>
          <View style={styles.card}>
            {holdings.length === 0 ? (
              <EmptyState
                icon="📦"
                title="No holdings yet"
                body="CNC (delivery) buys land here and stay overnight. Place an order from any stock to open your first position."
              />
            ) : (
              holdings.map((holding) => (
                <PositionRow
                  key={holding.stockId}
                  symbol={holding.symbol}
                  detail={`${formatCount(holding.quantity)} shares · avg ${formatMoney(holding.avgBuyPrice)} · LTP ${formatMoney(holding.price)}`}
                  pnl={holding.pnl}
                />
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <SectionTitle>Intraday (MIS)</SectionTitle>
          <View style={styles.card}>
            {positions.length === 0 ? (
              <EmptyState
                icon="⚡"
                title="No intraday positions"
                body="MIS positions use 5x leverage with 20% margin blocked, and square off automatically at 15:15 IST."
              />
            ) : (
              positions.map((position) => (
                <PositionRow
                  key={`${position.stockId}-${position.netQuantity}`}
                  symbol={position.symbol}
                  detail={`${formatCount(position.netQuantity)} shares · margin ${formatMoney(position.marginBlocked)} · LTP ${formatMoney(position.price)}`}
                  pnl={position.pnl}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function PositionRow({
  symbol,
  detail,
  pnl,
}: {
  symbol: string;
  detail: string;
  pnl: number;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowSymbol}>{symbol}</Text>
        <Text style={styles.rowDetail} numberOfLines={2}>
          {detail}
        </Text>
      </View>
      <Text style={[styles.rowPnl, { color: pnl >= 0 ? Colors.gainText : Colors.lossText }]}>
        {formatSignedMoney(pnl)}
      </Text>
    </View>
  );
}

type SummaryCardProps = {
  label: string;
  value: string;
  tone?: 'neutral' | 'muted';
};

function SummaryCard({ label, value, tone = 'neutral' }: SummaryCardProps) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text
        style={[styles.summaryValue, tone === 'muted' && styles.summaryMuted]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  summaryCard: {
    flex: 1,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    backgroundColor: Colors.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    gap: 4,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryValue: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  summaryMuted: {
    color: Colors.textMuted,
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
    minHeight: 180,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowSymbol: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  rowDetail: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  rowPnl: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
