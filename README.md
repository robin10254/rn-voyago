# Voyago: travel booking + e-wallet (Expo practice project)

[![CI](https://github.com/robin10254/rn-voyago/actions/workflows/ci.yml/badge.svg)](https://github.com/robin10254/rn-voyago/actions/workflows/ci.yml)

A React Native / Expo app that turns **every topic** of an "Expo and React Native cheat sheet" into a real feature:
flight, hotel and holiday-package booking, plus a mobile wallet (send, receive, scan to pay).
The table below maps each topic to the file that implements it. The code is commented for learning.

## Features

- Phone + OTP login, 4-digit PIN, Face ID / fingerprint, auto lock, screenshot blocking on money screens
- Flight and hotel search with recent-search chips, holiday packages, checkout with server-side pricing and payment gateway flow
- Seat selection on a cabin map, with extra-legroom seats priced and checked by the server
- Price alerts: set a target fare and get a notification when it drops
- Trip budget per booking: set a budget, log expenses by category, see what is left
- My trips with offline tickets (QR, PDF, share, add to calendar)
- Wallet: balance, send money with PIN, receive by QR, scan to pay, transaction history
- Light / dark mode, English / বাংলা, works on iOS, Android and web
- In-app mock backend, so no server is needed to run it

**Stack:** Expo Router · TypeScript · React Query · Zustand · axios · react-hook-form + zod · Reanimated · expo-image · Jest + Testing Library · Maestro

## Getting started

```bash
npm install
npm start            # then press: a = Android, i = iOS, w = web
npm test             # jest-expo + Testing Library
npm run typecheck    # tsc
```

- **Login:** any `01XXXXXXXXX` number, OTP **123456**. On first login you create a 4-digit PIN.
- **No backend needed:** `services/mock/` is an in-app mock server (an axios adapter). Set
  `EXPO_PUBLIC_USE_MOCK_API=false` in `.env` to call the real `EXPO_PUBLIC_API_URL` instead (see `.env.example`).
- **Expo Go** runs most of the app. Remote push, the Face ID prompt text and full maps setup need a dev build:
  `npm run build:dev`.
- **Web (`w`):** some native-only pieces (map, WebView, success animation) have a `.web.tsx` fallback.

## Folder structure

```
app/                     screens only (Expo Router, file = route)
  _layout.tsx            providers, fonts, splash, Sentry, root Stack, confirm dialog host
  (auth)/login, otp      "/login", "/otp"   (redirects away when already signed in)
  (app)/_layout.tsx      AUTH GATE: <Redirect href="/login" />, lock screen, PIN prompt
  (app)/(tabs)/          home, bookings, wallet, profile  (bottom tabs)
  (app)/flights, flight/[id], seats/[id], hotels, hotel/[id], package/[id]
  (app)/checkout, payment/[id], payment/callback, booking/[id], budget/[id]
  (app)/price-alerts, price-alerts/new  (modal)
  (app)/send-money, add-money, receive, scan, pay, transaction/[id]  (wallet)
components/              reusable UI (Button, TextField, DateField, PhotoHero, TabBar, ConfirmHost, PinPad, …)
features/<name>/         types.ts, api.ts (React Query hooks), schemas.ts (zod)
services/                api.ts (axios), queryClient, secureStorage, pin, biometrics, i18n, sentry, mock/
store/                   Zustand: auth, settings, search, lock, recentSearches, tripBudgets, priceAlerts
hooks/                   useTheme, useDebounce, useAuthorize, useAutoLock, useSecureScreen, …
constants/               theme.ts (colors, spacing), config.ts (env)
utils/                   money, date, errors, logger, idempotency, confirm
locales/                 en.ts, bn.ts
__tests__/  .maestro/    unit/component tests, end-to-end flows
.github/workflows/       CI: typecheck + tests on every pull request
```

## Cheat sheet topic → where to find it

| Topic | File |
|---|---|
| View/Text/Image/TextInput/Pressable/FlatList/StyleSheet | `components/*`, every screen |
| SafeAreaView, KeyboardAvoidingView (iOS `padding`, Android `height`) | `components/Screen.tsx` |
| useState / useEffect / useRef / useMemo / useCallback | `app/(app)/checkout.tsx` (useRef idempotency key, field focus), `app/(app)/flights/index.tsx` |
| Text `numberOfLines`, Pressable `hitSlop` + `pressed` style | `components/FlightCard.tsx`, `components/IconButton.tsx` |
| expo-image (disk cache, blurhash placeholder) | `components/HotelCard.tsx`, `components/PhotoHero.tsx` |
| ScrollView `keyboardShouldPersistTaps`, `refreshControl` | `components/Screen.tsx`, `app/(app)/(tabs)/home.tsx` |
| FlatList horizontal / SectionList / FlashList | home (packages), `bookings.tsx`, `wallet.tsx`, `flights/index.tsx` |
| Modal, Switch, ActivityIndicator, ImageBackground, StatusBar | `AirportPicker`, `DateField`, `ConfirmHost`, `profile.tsx`, `StateViews`, `PackageCard`, `app/_layout.tsx` |
| Confirm dialogs that work on web too (`Alert.alert` does nothing on react-native-web) | `utils/confirm.ts`, `components/ConfirmHost.tsx` |
| Linking (tel/https/settings), Share, Clipboard, Toast, Keyboard.dismiss | `booking/[id].tsx`, `features/bookings/ticket.ts`, `login.tsx`, `scan.tsx` |
| useFocusEffect refresh, AppState | `hooks/useRefreshOnFocus.ts`, `hooks/useAutoLock.ts`, `services/queryClient.ts` |
| Icons, custom font (`useFonts`), `useWindowDimensions` | `components/TabBar.tsx`, `app/_layout.tsx`, home, `login.tsx`, `DateField`, `seats/[id].tsx` |
| Custom tab bar (`tabBar` prop, sliding pill, overlay with safe-area padding) | `components/TabBar.tsx`, `app/(app)/(tabs)/_layout.tsx` |
| Timer cleanup (`setInterval` + `clearInterval`), AppState listener | `app/(auth)/otp.tsx` (resend countdown), `features/flights/usePriceAlertWatcher.ts` |
| Loading / error / empty pattern | `components/StateViews.tsx` + every list screen |
| TypeScript types, path alias `@/` | `features/*/types.ts`, `tsconfig.json` |
| Theme, dark mode, `useColorScheme` | `constants/theme.ts`, `hooks/useTheme.ts`, app.json `userInterfaceStyle` |
| Accessibility (label, role, 44×44, font scaling) | `IconButton`, `Button`, `AppText`, `DateField` |
| Expo Router: groups, tabs, `[id]`, modal, Redirect, `Stack.Screen` inside screen, `headerRight`, `dismissAll` | `app/**` (see `payment/[id].tsx`, `booking/[id].tsx`) |
| Deep links (`voyago://booking/55`, `voyago://pay?to=…`) | app.json `scheme`, `app/(app)/pay.tsx`, `payment/callback.tsx` |
| Debounced search, filters in query key, bottom sheet | `AirportPicker.tsx`, `store/search.ts`, `FlightFilterSheet.tsx` |
| Custom calendar (quick picks, min/max date) + airport time zone (dayjs tz) | `components/DateField.tsx`, `utils/date.ts` |
| react-hook-form + zod, `returnKeyType="next"`, amount as text | `checkout.tsx`, `send-money.tsx`, `features/*/schemas.ts` |
| React Query (`useQuery`, `useInfiniteQuery`, `useMutation`, invalidate, optimistic update) | `features/*/api.ts` (`useCancelBooking` = optimistic) |
| Zustand (select only what you need, `persist`, promise-based global modals) | `store/*` (`recentSearches`, `tripBudgets`, `priceAlerts` are persisted), `hooks/useAuthorize.ts`, `utils/confirm.ts` |
| Business rules as pure functions, unit tested without React | `features/flights/seats.ts`, `summarizeBudget` in `store/tripBudgets.ts`, `applyPrice` in `store/priceAlerts.ts` |
| Offline: persisted cache + NetInfo banner | `services/queryClient.ts`, `components/OfflineBanner.tsx` |
| axios instance, token header, 401 → refresh once → retry → logout | `services/api.ts` |
| Money in poisha, `Intl.NumberFormat`, server-side price, idempotency key | `utils/money.ts`, `POST /quotes`, `utils/idempotency.ts`, `services/mock/server.ts` |
| Payment gateway (WebView / expo-web-browser), server status polling | `components/GatewayWebView.tsx`, `features/payments/*` |
| SecureStore, OTP login, Face ID + PIN, PIN before sending, app lock, screenshot block | `services/secureStorage.ts`, `services/pin.ts`, `hooks/useAuthorize.ts`, `LockScreen.tsx`, `hooks/useSecureScreen.ts` |
| No `console.log` of secrets, HTTPS only | `utils/logger.ts`, `constants/config.ts` |
| Camera QR scan, QR code, PDF + share, notifications, maps + location, i18n, haptics, calendar | `scan.tsx`, `receive.tsx`, `ticket.ts`, `features/notifications/*`, `hotel/[id].tsx`, `services/i18n.ts`, `Button.tsx`, `ticket.ts` |
| Reanimated, gesture-handler (swipe), bottom sheet, Lottie, SVG, gradient, skeleton | `Button.tsx`, `BookingCard.tsx`, `FlightFilterSheet.tsx`, `SuccessAnimation.tsx`, `Logo.tsx`, `PhotoHero.tsx`, `Skeleton.tsx` |
| Platform differences: shadow, BackHandler, `Platform.OS`, `.web.tsx` files | `constants/theme.ts`, `hooks/useConfirmLeave.ts`, `login.tsx`, `components/*.web.tsx` |
| Performance: `React.memo` rows, stable `renderItem`, FlashList | `FlightCard.tsx`, `flights/index.tsx`, `Seat` in `seats/[id].tsx` |
| Sentry, error boundary | `services/sentry.ts`, `components/ScreenErrorBoundary.tsx` (`export function ErrorBoundary` in routes) |
| Tests: jest-expo, Testing Library, API mock, Maestro, CI | `__tests__/`, `.maestro/`, `.github/workflows/ci.yml` |
| eas.json (3 profiles), app.json plugins/permissions, env, splash | `eas.json`, `app.json`, `.env.example`, `app/_layout.tsx` |

## Key flows

**Login.** `/login` → OTP → `useAuth.signIn()` stores the tokens in SecureStore. No screen navigates by itself:
`(auth)/_layout.tsx` watches the auth status and redirects (to `/security-setup` on first login).

**Token refresh.** The mock server's access token expires after 2 minutes. On a 401, `services/api.ts` refreshes
once and retries the same request. If many requests get a 401 at once, they all wait for **one** refresh.
Try it from Profile > Developer > "Expire access token".

**Booking + payment.** Detail → (flights: `/seats/[id]`) → `/checkout?kind&itemId&quantity&seats`. The price comes from `POST /quotes` (the app never
sends an amount). On Pay: for wallet payments, Face ID/PIN first, then `POST /bookings` with an
`Idempotency-Key`. For bKash/card, `/payment/[id]` opens a WebView; when the gateway returns, the app asks the
server for the status (every 3s while pending). On success: `router.dismissAll()` + `replace('/bookings')`.

**Seat selection.** `GET /flights/:id/seats` returns the cabin layout and the taken seats (always fetched fresh).
The app picks one seat per passenger, and when it is full the oldest pick is swapped out. Checkout sends the seat ids with the quote,
and the server checks them again (they must exist, be free, and match the passenger count) and adds the front-row fee.
A booked seat becomes taken for everyone else.

**Price alerts.** The bell on the results screen saves a target fare for that route and date (`store/priceAlerts.ts`).
`usePriceAlertWatcher` checks the cheapest fare when the app starts, when it comes back to the foreground and every minute.
The first time the fare reaches the target it shows a toast and a local notification (not on web). Try it from
Profile > Developer > "Make fares 30% cheaper".

**Trip budget.** Booking details → Trip budget. The booking price counts as the first expense, and the rest are logged by
category. `summarizeBudget` works out spent, left and the status: warn from 80%, over above 100%. It is stored on the device only.

**Send money.** The amount stays a string in the form and becomes integer poisha with `parseAmountToPoisha` on submit.
Face ID/PIN → `POST /wallet/transfer` (idempotent) → `invalidateQueries(['wallet'])` → balance refreshes.
The idempotency key is reused only when the previous attempt got no response (timeout / network error).

**Offline.** The bookings query is persisted to AsyncStorage, so My trips and ticket QR codes open without internet.
Wallet data is not persisted (money data is never written to disk and must always be fresh).

## Not included (needed in a real app)

- SSL pinning: needs a native library and a dev build.
- A real payment gateway SDK and server-side IPN: `features/payments/gateway.ts` simulates them.
- Server-side PIN verification: here the PIN is a salted SHA-256 hash on the device.
- Remote push: run `eas init` and set `extra.eas.projectId`.
- Server-side price alerts: here the app checks fares only while it is open. A real backend would check and send a push.
- Synced trip budgets: budgets and expenses are stored on the device and are not backed up to a server.

## Contributing

`main` is always releasable. Work on a branch and open a pull request. GitHub Actions ([ci.yml](.github/workflows/ci.yml)) runs the typecheck and tests on every PR:

```bash
git checkout main && git pull
git checkout -b feature/<name>      # or fix/<name>, docs/<name>
# ...make changes, then check them:
npm run typecheck && npm test
git add <files>
git commit -m "feat: ..."           # Conventional Commits: feat, fix, docs, refactor, test, chore
git push -u origin feature/<name>   # then open a PR on GitHub
```

> The earlier version of the app (custom tabs + Redux) is kept locally in `.legacy/` for comparison. It is
> git-ignored, so it is not part of this repository.
