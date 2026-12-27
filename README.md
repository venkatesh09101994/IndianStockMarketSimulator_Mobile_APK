# Indian Stock Simulator (Android)

Standalone Expo/React Native Android app that ports the IndianStockMarketSimulator desktop trading engine onto the phone. No PC or backend is required: SQLite, the order engine, quotes, and settings all run on-device.

## What's inside
- **5 tabs:** Market, Stocks, Watchlist, Portfolio, Orders, plus a stock detail screen with Buy/Sell ticket and a Settings screen (From Market header).
- **On-device engine (`src/engine/trading.ts`):** CNC delivery holdings, MIS intraday with 5x leverage / 20% margin, wallet ledger, charges in integer paise, LIMIT / SL-M resting orders, expiry, and MIS auto square-off at 15:15 IST in live mode.
- **Price sources (`src/providers/price/`):** offline replay (default, deterministic OHLC wave, 24/7, 60s refresh) and live Yahoo NSE spark quotes with replay fallback on failure. Switch in Settings.
- **AI provider (`src/ai/`):** OpenAI-compatible `/chat/completions` config stored in `app_state`, single-stock analysis with 20%-of-cash guardrails, and a connection test. Shows a quiet "not configured" state by default.
- **Local database (`src/db/schema.ts`):** single-user SQLite (no `users` table), epoch-ms timestamps, money always integer paise.

## Requirements
- Node.js 24+ (uses `node:sqlite` for `npm run engine:check`), Android SDK + JDK for local release builds.

## Verify
```bash
npm install
npm run engine:check
npx tsc --noEmit
npx expo lint
```

## Run in development
```bash
npx expo start
```

## Build the release APK
Continuous Native Generation applies: edit `app.json` and config plugins, never hand-edit `android/`.

```powershell
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Copy `android/app/build/outputs/apk/release/app-release.apk` into `releases/` before publishing a GitHub release. Bump `app.json` and `package.json` versions together for every release so installs are distinguishable.

Releases and APK downloads: https://github.com/venkatesh09101994/IndianStockMarketSimulator_Mobile_APK/releases
