import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { CIRCUIT_LIMIT_PERCENT, MIS_MARGIN_PERCENT } from '@/constants/trading';
import { getAvailableSellQuantity } from '@/db/holdings';
import { type NewOrder, type OrderSide } from '@/db/orders';
import { placeOrder, type PlaceOrderResult } from '@/engine/trading';
import type { StockDetail } from '@/db/stocks';
import { getCashPaise } from '@/db/wallet';
import { estimateChargesPaise } from '@/utils/charges';
import { formatCount, formatMoney } from '@/utils/format';

type OrderTicketProps = {
  stock: StockDetail;
  /** Side chosen by the Buy/Sell button that opened the ticket. */
  initialSide?: OrderSide;
  onClose: () => void;
  onSubmitted: (result: PlaceOrderResult) => void;
};

type Choice<T extends string> = {
  value: T;
  label: string;
  hint?: string;
};

const SIDES: readonly Choice<'BUY' | 'SELL'>[] = [
  { value: 'BUY', label: 'Buy' },
  { value: 'SELL', label: 'Sell' },
];

const PRODUCTS: readonly Choice<'CNC' | 'MIS'>[] = [
  { value: 'CNC', label: 'CNC', hint: 'Delivery · full cash' },
  { value: 'MIS', label: 'MIS', hint: 'Intraday · 20% margin' },
];

const ORDER_TYPES: readonly Choice<'MARKET' | 'LIMIT' | 'SL_M'>[] = [
  { value: 'MARKET', label: 'Market' },
  { value: 'LIMIT', label: 'Limit' },
  { value: 'SL_M', label: 'SL-M' },
];

/** Order entry sheet, opened from the stock detail screen. */
export function OrderTicket({
  stock,
  initialSide = 'BUY',
  onClose,
  onSubmitted,
}: OrderTicketProps) {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const [side, setSide] = useState<OrderSide>(initialSide);
  const [product, setProduct] = useState<'CNC' | 'MIS'>('CNC');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'SL_M'>('MARKET');
  const [quantity, setQuantity] = useState('1');
  const [limitPrice, setLimitPrice] = useState(() => rupeesToInput(stock.price));
  const [triggerPrice, setTriggerPrice] = useState(() =>
    rupeesToInput(defaultTriggerPrice(initialSide, stock.price)),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cashPaise = useMemo(() => getCashPaise(db), [db]);
  const availableSellQty = useMemo(
    () => getAvailableSellQuantity(db, stock.id),
    [db, stock.id],
  );

  const qty = Number(quantity);
  const limitPaise = Math.round(Number(limitPrice) * 100);
  const triggerPaise = Math.round(Number(triggerPrice) * 100);

  /** Price used for the estimate: the order's own price where one is set. */
  const estimatePrice =
    orderType === 'LIMIT' && limitPaise > 0
      ? limitPaise
      : orderType === 'SL_M' && triggerPaise > 0
        ? triggerPaise
        : stock.price;
  const orderValue = Number.isFinite(qty) && qty > 0 ? qty * estimatePrice : 0;
  const charges = estimateChargesPaise(side, product, qty, estimatePrice);
  const margin = Math.round((orderValue * MIS_MARGIN_PERCENT) / 100);
  // CNC SELL needs no cash; MIS always needs margin + charges.
  const requiredFunds =
    product === 'MIS' ? margin + charges : side === 'BUY' ? orderValue + charges : 0;
  // Market orders fill on placement; only resting orders reserve funds.
  const blockedAmount = orderType === 'MARKET' ? 0 : requiredFunds;

  // Client-side copy of the desktop ticket's validation. The engine will
  // re-check everything before it executes a queued order.
  const validationError = useMemo(() => {
    if (!Number.isInteger(qty) || qty <= 0) return 'Enter a whole number of shares.';
    if (
      orderType === 'LIMIT' &&
      (!Number.isFinite(limitPaise) ||
        limitPaise <= 0 ||
        Math.abs(limitPaise - stock.price) / stock.price >
          CIRCUIT_LIMIT_PERCENT / 100)
    ) {
      return `Limit price must be within ${CIRCUIT_LIMIT_PERCENT}% of the current price.`;
    }
    if (orderType === 'SL_M') {
      if (!Number.isFinite(triggerPaise) || triggerPaise <= 0) {
        return 'Enter a valid trigger price.';
      }
      if (side === 'BUY' && triggerPaise <= stock.price) {
        return 'Buy trigger must be above the current price.';
      }
      if (side === 'SELL' && triggerPaise >= stock.price) {
        return 'Sell trigger must be below the current price.';
      }
    }
    if (side === 'SELL' && product === 'CNC' && qty > availableSellQty) {
      return `Insufficient holdings: ${formatCount(availableSellQty)} shares available.`;
    }
    if (requiredFunds > cashPaise) {
      return `Insufficient funds: need ${formatMoney(requiredFunds)}, have ${formatMoney(cashPaise)}.`;
    }
    return null;
  }, [
    qty,
    orderType,
    limitPaise,
    triggerPaise,
    side,
    product,
    stock.price,
    availableSellQty,
    requiredFunds,
    cashPaise,
  ]);

  const canSubmit = validationError === null;

  function handleSideChange(next: OrderSide) {
    setSide(next);
    setTriggerPrice(rupeesToInput(defaultTriggerPrice(next, stock.price)));
    setError(null);
  }

  function handleMaxQty() {
    const factor = product === 'MIS' ? MIS_MARGIN_PERCENT / 100 : 1;
    // 0.1% buffer covers estimated charges, matching the desktop ticket.
    const maxQty = Math.floor(cashPaise / (estimatePrice * factor * 1.001));
    setQuantity(String(Math.max(1, maxQty)));
    setError(null);
  }

  function submit() {
    if (submitting || validationError) {
      if (validationError) setError(validationError);
      return;
    }

    const order: NewOrder = {
      stockId: stock.id,
      side,
      productType: product,
      orderType,
      quantity: qty,
      limitPrice: orderType === 'LIMIT' ? limitPaise : null,
      triggerPrice: orderType === 'SL_M' ? triggerPaise : null,
      placedPrice: stock.price,
      placedDayHigh: stock.dayHigh,
      placedDayLow: stock.dayLow,
      blockedAmount,
    };

    setSubmitting(true);
    try {
      const result = placeOrder(db, order);
      onSubmitted(result);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not place the order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={true}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, Spacing.three) },
          ]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Place order</Text>
              <Text style={styles.subtitle}>
                {stock.symbol} · {formatMoney(stock.price)}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityLabel="Close order ticket"
              style={styles.close}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}>
            <Segmented
              choices={SIDES}
              value={side}
              onChange={handleSideChange}
              tone={side === 'BUY' ? 'buy' : 'sell'}
            />

            <Field label="Product">
              <Segmented
                choices={PRODUCTS}
                value={product}
                onChange={setProduct}
                tone="neutral"
              />
            </Field>

            <Field label="Order type">
              <Segmented
                choices={ORDER_TYPES}
                value={orderType}
                onChange={setOrderType}
                tone="neutral"
              />
            </Field>

            <Field label="Quantity">
              <TextInput
                value={quantity}
                onChangeText={(text) => {
                  setQuantity(text.replace(/[^0-9]/g, ''));
                  setError(null);
                }}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="number-pad"
                returnKeyType="done"
                style={styles.input}
              />
              <View style={styles.qtyChips}>
                {[1, 5, 10, 25].map((step) => (
                  <Pressable
                    key={step}
                    onPress={() => {
                      setQuantity(String((Number.isFinite(qty) ? qty : 0) + step));
                      setError(null);
                    }}
                    style={styles.qtyChip}>
                    <Text style={styles.qtyChipText}>+{step}</Text>
                  </Pressable>
                ))}
                {side === 'BUY' ? (
                  <Pressable onPress={handleMaxQty} style={styles.qtyChip}>
                    <Text style={styles.qtyChipText}>MAX</Text>
                  </Pressable>
                ) : null}
              </View>
            </Field>

            {orderType === 'LIMIT' ? (
              <Field label="Limit price (₹)">
                <TextInput
                  value={limitPrice}
                  onChangeText={(text) => {
                    setLimitPrice(text.replace(/[^0-9.]/g, ''));
                    setError(null);
                  }}
                  placeholder={rupeesToInput(stock.price)}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </Field>
            ) : null}

            {orderType === 'SL_M' ? (
              <Field label="Trigger price (₹)">
                <TextInput
                  value={triggerPrice}
                  onChangeText={(text) => {
                    setTriggerPrice(text.replace(/[^0-9.]/g, ''));
                    setError(null);
                  }}
                  placeholder={rupeesToInput(stock.price)}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </Field>
            ) : null}

            <View style={styles.summary}>
              <SummaryRow label="Order value" value={formatMoney(orderValue)} />
              <SummaryRow label="Charges (est.)" value={formatMoney(charges)} />
              <SummaryRow label="Available cash" value={formatMoney(cashPaise)} />
              <SummaryRow
                label={product === 'MIS' ? 'Margin + charges' : 'Cash required'}
                value={formatMoney(requiredFunds)}
                strong
              />
            </View>

            {error ?? validationError ? (
              <Text style={styles.error}>{error ?? validationError}</Text>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={submitting || !canSubmit}
              style={({ pressed }) => [
                styles.submit,
                side === 'SELL' && styles.submitSell,
                (submitting || !canSubmit) && styles.submitDisabled,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.submitText}>
                {side === 'BUY' ? 'Place buy order' : 'Place sell order'}
              </Text>
            </Pressable>

            <Text style={styles.disclaimer}>
              Orders are queued for the on-device trading engine. No real money
              or market orders are involved.
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function rupeesToInput(paise: number): string {
  return (paise / 100).toFixed(2);
}

/** BUY stops sit above the market, SELL stops below it, like the desktop app. */
function defaultTriggerPrice(side: OrderSide, pricePaise: number): number {
  return Math.round(pricePaise * (side === 'BUY' ? 1.05 : 0.95));
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, strong && styles.summaryValueStrong]}>
        {value}
      </Text>
    </View>
  );
}

function Segmented<T extends string>({
  choices,
  value,
  onChange,
  tone,
}: {
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  tone: 'buy' | 'sell' | 'neutral';
}) {
  return (
    <View style={styles.segment}>
      {choices.map((choice) => {
        const selected = choice.value === value;
        const selectedBg =
          tone === 'buy'
            ? Colors.accentSubtle
            : tone === 'sell'
              ? Colors.lossSubtle
              : Colors.backgroundSelected;
        const selectedText =
          tone === 'buy'
            ? Colors.accentText
            : tone === 'sell'
              ? Colors.lossText
              : Colors.text;

        return (
          <Pressable
            key={choice.value}
            onPress={() => onChange(choice.value)}
            style={[
              styles.segmentItem,
              selected && { backgroundColor: selectedBg },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected }}>
            <Text
              style={[
                styles.segmentText,
                selected && { color: selectedText, fontWeight: '700' },
              ]}>
              {choice.label}
            </Text>
            {choice.hint ? (
              <Text style={styles.segmentHint}>{choice.hint}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  sheet: {
    maxHeight: '92%',
    backgroundColor: Colors.backgroundElement,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderStrong,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    marginTop: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  title: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  close: {
    padding: Spacing.two,
  },
  closeText: {
    color: Colors.textMuted,
    fontSize: 16,
  },
  body: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
  field: {
    gap: Spacing.two,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    color: Colors.text,
    fontSize: 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontVariant: ['tabular-nums'],
  },
  qtyChips: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  qtyChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  qtyChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  segment: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  segmentText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  segmentHint: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  summary: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  summaryValue: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  summaryValueStrong: {
    color: Colors.accentText,
    fontSize: 17,
    fontWeight: '800',
  },
  error: {
    color: Colors.lossText,
    fontSize: 13,
  },
  submit: {
    backgroundColor: Colors.accentStrong,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  submitSell: {
    backgroundColor: Colors.loss,
  },
  submitDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.8,
  },
  submitText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  disclaimer: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
