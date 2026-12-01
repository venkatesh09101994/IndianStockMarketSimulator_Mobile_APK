/**
 * Estimate Indian equity charges for one order leg, in paise.
 *
 * Mirrors the desktop backend's charges.py (flat brokerage defaults to zero).
 * The trading engine will recompute the final amount at execution time.
 */

export function estimateChargesPaise(
  side: 'BUY' | 'SELL',
  productType: 'CNC' | 'MIS',
  quantity: number,
  pricePaise: number,
): number {
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(pricePaise) || pricePaise <= 0) {
    return 0;
  }

  const turnover = quantity * pricePaise;
  const pct = (percent: number) => Math.round((turnover * percent) / 100);
  const stt = side === 'SELL' ? pct(productType === 'MIS' ? 0.025 : 0.1) : 0;
  const stamp = side === 'BUY' ? pct(productType === 'MIS' ? 0.003 : 0.015) : 0;
  const transaction = pct(0.00297);
  const sebi = pct(0.0001);
  const gst = Math.round((transaction + sebi) * 0.18);

  return stt + stamp + transaction + sebi + gst;
}
