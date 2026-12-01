import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Screen, ScreenHeader } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { listOrders, type Order, type OrderStatus } from '@/db/orders';
import { runTradingEngine } from '@/engine/trading';
import { useQuoteVersion } from '@/hooks/use-quote-version';
import { formatCount, formatMoney } from '@/utils/format';

/** Orders submitted from the ticket, newest first. */
export default function OrdersScreen() {
  const db = useSQLiteContext();
  const quoteVersion = useQuoteVersion();
  const [orders, setOrders] = useState<Order[]>(() => listOrders(db));

  // This tab stays mounted while the user places an order on a stock page.
  useFocusEffect(
    useCallback(() => {
      void quoteVersion;
      runTradingEngine(db);
      setOrders(listOrders(db));
    }, [db, quoteVersion]),
  );

  return (
    <Screen>
      <ScreenHeader
        title="Orders"
        subtitle={
          orders.length > 0
            ? `${formatCount(orders.length)} total`
            : 'Order book and history'
        }
      />
      <FlatList
        data={orders}
        keyExtractor={(order) => String(order.id)}
        renderItem={({ item }) => <OrderCard order={item} />}
        initialNumToRender={10}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.card}>
            <EmptyState
              icon="📋"
              title="No orders yet"
              body="Market, limit and stop-loss orders you place will be listed here with their status."
            />
          </View>
        }
      />
    </Screen>
  );
}

function OrderCard({ order }: { order: Order }) {
  const status = statusColor(order.status);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.symbol}>{order.symbol}</Text>
        <View style={[styles.statusPill, { backgroundColor: status.background }]}>
          <Text style={[styles.statusText, { color: status.text }]}>
            {order.status.replace('_', ' ')}
          </Text>
        </View>
      </View>
      <Text style={styles.company} numberOfLines={1}>
        {order.companyName}
      </Text>
      <Text style={styles.meta}>
        #{order.id} · {new Date(order.createdAt).toLocaleString()}
      </Text>

      <View style={styles.tags}>
        <Text style={[styles.tag, { color: status.text }]}>{order.side}</Text>
        <Text style={styles.tag}>{order.productType}</Text>
        <Text style={styles.tag}>{order.orderType.replace('_', '-')}</Text>
      </View>

      <View style={styles.details}>
        <Detail label="Quantity" value={formatCount(order.quantity)} />
        <Detail label="Filled" value={formatCount(order.filledQuantity)} />
        <Detail
          label="Limit price"
          value={price(order.limitPrice)}
        />
        <Detail
          label="Trigger price"
          value={price(order.triggerPrice)}
        />
        <Detail label="Placed at" value={price(order.placedPrice)} />
        {order.blockedAmount > 0 ? (
          <Detail label="Funds blocked" value={formatMoney(order.blockedAmount)} />
        ) : null}
      </View>

      {order.rejectReason ? (
        <Text style={styles.rejectReason}>{order.rejectReason}</Text>
      ) : null}
    </View>
  );
}

function price(value: number | null): string {
  return value === null ? '—' : formatMoney(value);
}

function statusColor(status: OrderStatus): { background: string; text: string } {
  if (status === 'FILLED' || status === 'PARTIALLY_FILLED') {
    return { background: Colors.accentSubtle, text: Colors.accentText };
  }
  if (status === 'REJECTED' || status === 'CANCELLED' || status === 'EXPIRED') {
    return { background: Colors.lossSubtle, text: Colors.lossText };
  }
  return { background: Colors.backgroundSelected, text: Colors.textSecondary };
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  card: {
    borderRadius: Radius.lg,
    backgroundColor: Colors.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  symbol: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  company: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  tags: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tag: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  detail: {
    minWidth: '45%',
    gap: 2,
  },
  detailLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  detailValue: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rejectReason: {
    color: Colors.lossText,
    fontSize: 12,
    lineHeight: 18,
  },
});
