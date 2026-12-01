import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { StockWithQuote } from '@/db/stocks';
import { formatMoney, formatPercent } from '@/utils/format';

type StockRowProps = {
  stock: StockWithQuote;
  onPress?: (stock: StockWithQuote) => void;
  /** Show the sector line under the company name. */
  showSector?: boolean;
};

/**
 * One row in a stock list: symbol + company on the left, LTP and day change on
 * the right. The change value is tinted emerald for gains and rose for losses,
 * matching the desktop app's P&L colors.
 */
export function StockRow({ stock, onPress, showSector = true }: StockRowProps) {
  const isUp = stock.dayChangePct >= 0;
  const changeColor = isUp ? Colors.gainText : Colors.lossText;

  return (
    <Pressable
      onPress={onPress ? () => onPress(stock) : undefined}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && onPress && styles.pressed]}>
      <View style={styles.left}>
        <Text style={styles.symbol} numberOfLines={1}>
          {stock.symbol}
        </Text>
        <Text style={styles.name} numberOfLines={1}>
          {stock.companyName}
        </Text>
        {showSector && stock.sector ? (
          <Text style={styles.sector} numberOfLines={1}>
            {stock.sector}
          </Text>
        ) : null}
      </View>

      <View style={styles.right}>
        <Text style={styles.price} numberOfLines={1}>
          {formatMoney(stock.price)}
        </Text>
        <View style={[styles.changePill, { backgroundColor: isUp ? Colors.accentSubtle : Colors.lossSubtle }]}>
          <Text style={[styles.change, { color: changeColor }]}>
            {isUp ? '▲' : '▼'} {formatPercent(stock.dayChangePct)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  pressed: {
    backgroundColor: Colors.backgroundSecondary,
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  symbol: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  name: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 1,
  },
  sector: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
  },
  price: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  changePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  change: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
