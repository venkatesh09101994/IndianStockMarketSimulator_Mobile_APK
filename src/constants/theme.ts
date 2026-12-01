/**
 * The app ships a single fixed matte-black theme with emerald accents.
 *
 * Colors are ported from the desktop app's Tailwind palette (zinc / emerald /
 * rose) so the two builds read as the same product:
 *   https://github.com/venkatesh09101994/IndianStockMarketSimulator
 *
 * There is deliberately no light mode: a trading UI benefits from a stable,
 * high-contrast surface, and the desktop hero card is already zinc-950.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  /** App background - matte black (zinc-950). */
  background: '#09090b',
  /** Cards and sheets raised off the background. */
  backgroundElement: '#131316',
  /** Secondary surfaces: inputs, chips, list rows. */
  backgroundSecondary: '#18181b',
  /** Pressed / selected state (zinc-800). */
  backgroundSelected: '#27272a',

  /** Primary text (zinc-50). */
  text: '#fafafa',
  /** Secondary text (zinc-400). */
  textSecondary: '#a1a1aa',
  /** Tertiary / placeholder text (zinc-500). */
  textMuted: '#71717a',

  /** Hairline borders (zinc-800). */
  border: '#27272a',
  /** Stronger borders and dividers (zinc-700). */
  borderStrong: '#3f3f46',

  /** Brand accent (emerald-500). */
  accent: '#10b981',
  /** Accent for filled buttons and strong emphasis (emerald-600). */
  accentStrong: '#059669',
  /** Accent text on dark surfaces (emerald-400). */
  accentText: '#34d399',
  /** Tinted accent surface for badges and pills. */
  accentSubtle: '#0c2b22',

  /** Positive P&L (emerald-500). */
  gain: '#10b981',
  /** Positive P&L text (emerald-400). */
  gainText: '#34d399',
  /** Negative P&L (rose-500). */
  loss: '#f43f5e',
  /** Negative P&L text (rose-400). */
  lossText: '#fb7185',
  /** Tinted surface behind a loss value. */
  lossSubtle: '#32101a',

  /** Pure white - used for the primary CTA on matte black. */
  white: '#ffffff',
  /** Pure black - used for text on white CTAs. */
  black: '#000000',

  /** Destructive / sell action. */
  danger: '#f43f5e',
} as const;

export type ThemeColor = keyof typeof Colors;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Corner radii, matching the desktop app's rounded-2xl / rounded-3xl. */
export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;
