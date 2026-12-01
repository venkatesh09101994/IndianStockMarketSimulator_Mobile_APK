import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { PriceFeed } from '@/components/price-feed';
import { Colors } from '@/constants/theme';
import { DATABASE_NAME, initDatabase } from '@/db';

// Keep the native splash on screen until React mounts; AnimatedSplashOverlay
// hides it once the database has been opened and seeded.
SplashScreen.preventAutoHideAsync();

/** Navigation chrome matched to the matte-black palette. */
const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    primary: Colors.accent,
    border: Colors.border,
    notification: Colors.accent,
  },
};

export default function RootLayout() {
  return (
    // onInit runs migrations + seed before children render, so the splash
    // overlay below cannot appear until the database is usable.
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase}>
      <ThemeProvider value={navTheme}>
        <PriceFeed />
        <AnimatedSplashOverlay />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </SQLiteProvider>
  );
}
