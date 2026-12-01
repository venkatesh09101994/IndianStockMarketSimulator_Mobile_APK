/**
 * Number and money formatting.
 *
 * Money is stored as INTEGER paise everywhere; these helpers convert for
 * display only. Indian digit grouping (1,00,000) is implemented directly
 * rather than via `Intl.NumberFormat` so output does not depend on the JS
 * engine's bundled ICU locale data.
 */

/** Groups a run of digits as 1,00,000 / 12,34,567.89. */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`;
}

function fixed(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

/** ₹1,164.41 - always two decimals, always grouped Indian-style. */
export function formatMoney(paise: number): string {
  const rupees = paise / 100;
  const [whole, fraction] = fixed(Math.abs(rupees), 2).split('.');
  const sign = rupees < 0 ? '-' : '';
  return `${sign}₹${groupIndian(whole)}${fraction ? `.${fraction}` : ''}`;
}

/** +₹12.40 / -₹12.40 - signed, for day change and P&L. */
export function formatSignedMoney(paise: number): string {
  const body = formatMoney(Math.abs(paise));
  if (paise > 0) return `+${body}`;
  if (paise < 0) return `-${body}`;
  return body;
}

/** +1.52% / -0.31% - signed, two decimals. */
export function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

/** Plain Indian-grouped integer, e.g. 1845200 -> 18,45,200. */
export function formatCount(value: number): string {
  const negative = value < 0;
  const grouped = groupIndian(String(Math.abs(Math.trunc(value))));
  return negative ? `-${grouped}` : grouped;
}

/**
 * Volume in lakh/crore, e.g. 1845200 -> 18.45L.
 * Falls back to the plain grouped number below 1 lakh.
 */
export function formatVolume(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `${(value / 10_000_000).toFixed(2)}Cr`;
  if (abs >= 100_000) return `${(value / 100_000).toFixed(2)}L`;
  return formatCount(value);
}

/** Converts paise to rupees for arithmetic (never for display). */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}
