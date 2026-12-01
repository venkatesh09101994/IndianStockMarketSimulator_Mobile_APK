import { NativeTabs } from 'expo-router/native-tabs';

import { Colors } from '@/constants/theme';

/**
 * Five primary destinations, mirroring the desktop sidebar's top-level nav
 * (Dashboard / Stocks / Watchlist / Portfolio / Orders). Insights, AI Trader,
 * Backtest and Settings are reached from within these screens rather than
 * taking up permanent tab-bar slots.
 */
export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={Colors.background}
      indicatorColor={Colors.backgroundSelected}
      tintColor={Colors.accent}
      labelStyle={{
        color: Colors.textMuted,
        selected: { color: Colors.text, fontWeight: '600' },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Market</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="dashboard" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="stocks">
        <NativeTabs.Trigger.Label>Stocks</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="chart.line.uptrend.xyaxis"
          md="trending_up"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="watchlist">
        <NativeTabs.Trigger.Label>Watchlist</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bookmark.fill" md="bookmark" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="portfolio">
        <NativeTabs.Trigger.Label>Portfolio</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="briefcase.fill" md="business_center" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="orders">
        <NativeTabs.Trigger.Label>Orders</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="arrow.left.arrow.right"
          md="swap_horiz"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
