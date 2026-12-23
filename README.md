# Voyago: travel booking + e-wallet (Expo practice project)

"Expo and React Native cheat sheet (short)" er **protita topic** ei app e real feature hishebe implement kora ache.
Niche table e dekho kon topic kon file e ache, file khule comment gula poro.

> Ager version (custom tab + Redux) er code `.legacy/` folder e backup kora ache, tulona korar jonno.

## Chalano

```bash
npm install
npm start            # tarpor: a = Android, i = iOS, w = web
npm test             # jest-expo + Testing Library
npm run typecheck    # tsc
```

- Login: jekono `01XXXXXXXXX` number, OTP **123456**. Prothom login e 4-digit PIN banate hobe.
- Backend lagbe na: `services/mock/` e ekta in-app mock server ache (axios adapter). `.env` e
  `EXPO_PUBLIC_USE_MOCK_API=false` dile real `EXPO_PUBLIC_API_URL` e call jabe.
- Expo Go te beshirbhag cholbe. Remote push, Face ID prompt text, ar maps er full setup er jonno dev build:
  `npm run build:dev`.
- Web (`w`) e kichu native jinish (map, WebView, calendar) er `.web.tsx` fallback ache.

## Folder structure

```
app/                     screens only (Expo Router, file = route)
  _layout.tsx            providers, fonts, splash, Sentry, root Stack
  (auth)/login, otp      "/login", "/otp"   (signed in hole redirect kore)
  (app)/_layout.tsx      AUTH GATE: <Redirect href="/login" />, lock screen, PIN prompt
  (app)/(tabs)/          home, bookings, wallet, profile  (bottom tabs)
  (app)/flights, flight/[id], hotels, hotel/[id], package/[id]
  (app)/checkout, payment/[id], payment/callback, booking/[id]
  (app)/send-money, add-money, receive, scan, pay, transaction/[id]  (wallet)
components/              reusable UI (Button, TextField, FlightCard, PinPad, …)
features/<name>/         types.ts, api.ts (React Query hooks), schemas.ts (zod)
services/                api.ts (axios), queryClient, secureStorage, pin, biometrics, i18n, sentry, mock/
store/                   Zustand: auth, settings, search, lock
hooks/                   useTheme, useDebounce, useAuthorize, useAutoLock, useSecureScreen, …
constants/               theme.ts (colors, spacing), config.ts (env)
utils/                   money, date, errors, logger, idempotency
locales/                 en.ts, bn.ts
__tests__/  .maestro/    unit/component tests, end-to-end flows
```

## Cheat sheet topic → kothay dekhbe

| Topic | File |
|---|---|
| View/Text/Image/TextInput/Pressable/FlatList/StyleSheet | `components/*`, sob screen |
| SafeAreaView, KeyboardAvoidingView (iOS `padding`, Android `height`) | `components/Screen.tsx` |
| useState / useEffect / useRef / useMemo / useCallback | `app/(app)/checkout.tsx` (useRef idempotency key, field focus), `app/(app)/flights/index.tsx` |
| Text `numberOfLines`, Pressable `hitSlop` + `pressed` style | `components/FlightCard.tsx`, `components/IconButton.tsx` |
| expo-image (cache, blurhash placeholder) | `components/HotelCard.tsx` |
| ScrollView `keyboardShouldPersistTaps`, `refreshControl` | `components/Screen.tsx`, `app/(app)/(tabs)/home.tsx` |
| FlatList horizontal / SectionList / FlashList | home (packages), `bookings.tsx`, `wallet.tsx`, `flights/index.tsx` |
| Modal, Switch, ActivityIndicator, ImageBackground, StatusBar | `AirportPicker`, `profile.tsx`, `StateViews`, `PackageCard`, `app/_layout.tsx` |
| Alert, Linking (tel/https/settings), Share, Clipboard, Toast, Keyboard.dismiss | `booking/[id].tsx`, `features/bookings/ticket.ts`, `login.tsx`, `scan.tsx` |
| useFocusEffect refresh, AppState | `hooks/useRefreshOnFocus.ts`, `hooks/useAutoLock.ts`, `services/queryClient.ts` |
| Icons, custom font (`useFonts`), `useWindowDimensions` | tab layout, `app/_layout.tsx`, home |
| Timer cleanup (`setInterval` + `clearInterval`) | `app/(auth)/otp.tsx` (resend countdown) |
| Loading / error / empty pattern | `components/StateViews.tsx` + protita list screen |
| TypeScript types, path alias `@/` | `features/*/types.ts`, `tsconfig.json` |
| Theme, dark mode, `useColorScheme` | `constants/theme.ts`, `hooks/useTheme.ts`, app.json `userInterfaceStyle` |
| Accessibility (label, role, 44×44, font scaling) | `IconButton`, `Button`, `AppText` |
| Expo Router: groups, tabs, `[id]`, modal, Redirect, `Stack.Screen` inside screen, `headerRight`, `dismissAll` | `app/**` (dekho `payment/[id].tsx`, `booking/[id].tsx`) |
| Deep links (`voyago://booking/55`, `voyago://pay?to=…`) | app.json `scheme`, `app/(app)/pay.tsx`, `payment/callback.tsx` |
| Debounced search, filters in query key, bottom sheet | `AirportPicker.tsx`, `store/search.ts`, `FlightFilterSheet.tsx` |
| DateTimePicker + airport time zone (dayjs tz) | `components/DateField.tsx`, `utils/date.ts` |
| react-hook-form + zod, `returnKeyType="next"`, amount as text | `checkout.tsx`, `send-money.tsx`, `features/*/schemas.ts` |
| React Query (`useQuery`, `useInfiniteQuery`, `useMutation`, invalidate, optimistic update) | `features/*/api.ts` (`useCancelBooking` = optimistic) |
| Zustand (select only what you need, `persist`) | `store/*` |
| Offline: persisted cache + NetInfo banner | `services/queryClient.ts`, `components/OfflineBanner.tsx` |
| axios instance, token header, 401 → refresh once → retry → logout | `services/api.ts` |
| Money in poisha, `Intl.NumberFormat`, server-side price, idempotency key | `utils/money.ts`, `POST /quotes`, `utils/idempotency.ts`, `services/mock/server.ts` |
| Payment gateway (WebView / expo-web-browser), server status polling | `components/GatewayWebView.tsx`, `features/payments/*` |
| SecureStore, OTP login, Face ID + PIN, PIN before sending, app lock, screenshot block | `services/secureStorage.ts`, `services/pin.ts`, `hooks/useAuthorize.ts`, `LockScreen.tsx`, `hooks/useSecureScreen.ts` |
| No `console.log` of secrets, HTTPS only | `utils/logger.ts`, `constants/config.ts` |
| Camera QR scan, QR code, PDF + share, notifications, maps + location, i18n, haptics, calendar | `scan.tsx`, `receive.tsx`, `ticket.ts`, `features/notifications/*`, `hotel/[id].tsx`, `services/i18n.ts`, `Button.tsx`, `ticket.ts` |
| Reanimated, gesture-handler (swipe), bottom sheet, Lottie, SVG, gradient, skeleton | `Button.tsx`, `BookingCard.tsx`, `FlightFilterSheet.tsx`, `SuccessAnimation.tsx`, `Logo.tsx`, wallet card, `Skeleton.tsx` |
| Platform differences: shadow, BackHandler, `.web.tsx` files | `constants/theme.ts`, `hooks/useConfirmLeave.ts`, `components/*.web.tsx` |
| Performance: `React.memo` rows, stable `renderItem`, FlashList | `FlightCard.tsx`, `flights/index.tsx` |
| Sentry, error boundary | `services/sentry.ts`, `components/ScreenErrorBoundary.tsx` (`export function ErrorBoundary` in routes) |
| Tests: jest-expo, Testing Library, API mock, Maestro | `__tests__/`, `.maestro/` |
| eas.json (3 profiles), app.json plugins/permissions, env, splash | `eas.json`, `app.json`, `.env.example`, `app/_layout.tsx` |

## Important flow gula

**Login.** `/login` → OTP → `useAuth.signIn()` token gula SecureStore e rakhe. Kono screen navigate kore na:
`(auth)/_layout.tsx` status dekhe nijei redirect kore (prothombar hole `/security-setup` e).

**Token refresh.** Mock server er access token 2 minute e expire hoy. 401 ashle `services/api.ts` ekbar
refresh kore abar same request pathay. Eksathe onek request 401 pele shobai **ekta** refresh er jonno wait kore.
Profile > Developer > "Expire access token" diye test koro.

**Booking + payment.** Detail → `/checkout?kind&itemId&quantity`. Price ashe `POST /quotes` theke (app
kokhono amount pathay na). Pay chaple: wallet hole age Face ID/PIN, tarpor `POST /bookings` sathe
`Idempotency-Key`. bKash/card hole `/payment/[id]` e WebView khole; gateway fire pathale app server ke
status jiggesh kore (pending thakle protiti 3s e). Success hole `router.dismissAll()` + `replace('/bookings')`.

**Send money.** Amount text hishebe form e thake, pathanor shomoy `parseAmountToPoisha` diye integer hoy.
Face ID/PIN → `POST /wallet/transfer` (idempotent) → `invalidateQueries(['wallet'])` → balance refresh.
Idempotency key ta abar use hoy shudhu jokhon ager try er kono uttor ashe nai (timeout/network).

**Offline.** Bookings query AsyncStorage e persist hoy, tai internet chara-o My trips ar ticket QR khule.
Wallet data persist hoy na (taka-r data disk e rakha hoy na, ar fresh hote hobe).

## Ja ekhane nai (real app e lagbe)

- SSL pinning: native library ar dev build lagbe.
- Real payment gateway SDK ar server-side IPN: mock e `features/payments/gateway.ts` simulate kore.
- PIN server-side verify: ekhane device e salted SHA-256 hash.
- Remote push er jonno `eas init` kore `extra.eas.projectId` set korte hobe.

## Git flow (roj er kaj)

```bash
git status                     # ki change hoyeche
git add .                      # stage
git commit -m "docs: ..."      # snapshot (feat/fix/docs/refactor/test/chore)
git push                       # GitHub e pathao
```
