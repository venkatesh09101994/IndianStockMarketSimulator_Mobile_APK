# v1.1.0 Hardening Design

## Intent
Make the shipped Indian Stock Simulator app more correct, better tested, cleaner to maintain, and easier to release, without adding dependencies or changing the user's established matte-black UI and single-user local DB model.

## Approaches
1. **Recommended — focused in-repo hardening (this design).** Fix the remaining desktop-parity engine gap (MIS square-off), expand the existing dependency-free assert self-check, polish Settings/UX and README, clean gitignore, bump to 1.1.0, rebuild and publish. Lowest risk, no new libraries, builds on the existing `engine:check` and `PriceFeed` architecture.
2. **Full desktop feature parity.** Add autonomous AI trading, backtesting, insights, price history charts. Larger scope, unrequested behavior, new UI surfaces, much higher regression risk.
3. **Test framework migration.** Add Jest/Maestro and full component tests. Stronger long-term coverage, but needs new dependencies and config for a single-user local app.

Chosen: approach 1.

## Goals
- Square off open MIS positions at 15:15 IST in live mode, releasing blocked margin and realizing P&L through the wallet ledger.
- Assert-based coverage for money conservation, MIS flips, pending order fills/expires, blocked-fund releases, and session guard.
- Clearer Settings provider state, honest disabled Live NSE button outside market hours in live mode, and real README documentation.
- Clean repo hygiene: ignore `.gradle/` and `.idea/`, bump version to `1.1.0`, publish APK in GitHub release `v1.1.0`.

## Non-goals / anti-goals
- No new npm dependencies, no native modules, no auth/users table, no server.
- No autonomous AI order placement or backtesting.
- No visual redesign of the 5 tabs or detail screen.
- No change to `app_state` schema version or existing DB migrations unless square-off requires a new state key (it does not).

## Constraints
- Expo SDK 58, Expo Router routes under `src/app/`, `expo-sqlite` synchronous APIs.
- All money integer paise; timestamps epoch ms; IST market clock in `src/utils/market-clock.ts`.
- Release APK built as ARM64 via `gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`.
- `npx tsc --noEmit`, `npx expo lint`, `npm run engine:check` must pass before release.

## Design details
### MIS auto square-off
- Add `squareOffMisPositions(db)` in `src/engine/trading.ts`, called at the start of `runTradingEngine` before processing pending orders.
- Runs only when `!isReplayMode(db)` and `getIstMinutes(now) >= SQUARE_OFF_MINUTES`.
- For each `positions` row with `is_open = 1 AND net_quantity != 0`, compute an opposing synthetic MARKET MIS fill at the current `latest_quotes.price`, reusing the existing MIS close math (margin release, intraday P&L, closing charges), updating position to zero, and inserting a `trades` row with `reason = 'SQUARE_OFF'`.
- If no price is available, skip rather than fabricate a fill.
- Keep the closing math in one shared helper so normal MIS closes and square-off cannot diverge.

### Tests
- Extend `scripts/engine-check.mjs` with focused scenarios built on the existing `Db` shim:
  - CNC buy/sell round-trip with charge-inclusive cost basis and zero P&L drift when sold at break-even-plus-charges.
  - MIS long + opposite SELL flip that closes and opens a short side, asserting cash and margin invariants.
  - Pending LIMIT BUY that stays pending until a replay price tick makes it marketable, then fills exactly once; and a second call does not double-fill.
  - Blocked funds released exactly once on rejection.
  - Square-off at/after 15:15 IST outside replay, and no square-off in replay mode.

### Settings / UX
- Settings (`src/app/more.tsx`) shows current provider, last update, and fallback error; disable the Live NSE button when outside NSE session in live mode with a short hint, while still allowing switching back to Replay.
- Keep Replay available 24/7.

### Repo / release
- Add `.gradle/` and `.idea/` to `.gitignore`.
- Replace starter `README.md` with concise project docs: features, build commands, release path, provider/AI config, and verification commands.
- Bump `app.json` and `package.json` version to `1.1.0`.
- Rebuild ARM64 release APK, copy to `releases/IndianStockSimulator-v1.1.0.apk`, push to phone, commit, push `main`, create GitHub release `v1.1.0` and upload the APK.

## What is left to the builder
- Implement in small steps, running `engine:check` and typecheck/lint after each.
- Verify on phone via ADB after install: app launches, Settings shows v1.1.0 behavior, replay prices still move, no fatal errors.
