/**
 * A tiny in-app "backend" so the app runs without a real server.
 * It behaves like a real API on purpose, so the app code is production-shaped:
 *  - access tokens expire after 2 minutes -> app must refresh on 401
 *  - prices and totals are computed HERE, never trusted from the app
 *  - payment endpoints require an Idempotency-Key and replay the first result
 *  - gateway payments stay "pending" until the gateway's IPN arrives
 * Data is saved to AsyncStorage (the "server disk") so it survives reloads.
 *
 * NOTE: AsyncStorage is fine here because this file pretends to be a server.
 * App-side secrets (tokens, PIN) go to SecureStore, never AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

import type { User } from '@/features/auth/types';
import type {
  Booking,
  BookingKind,
  CreateBookingRequest,
  CreateQuoteRequest,
  PaymentMethod,
  PaymentStatus,
  Quote,
} from '@/features/bookings/types';
import type { Airport, Flight, FlightSort, SeatMap } from '@/features/flights/types';
import type { Payment } from '@/features/payments/types';
import type { Transaction, TransactionType } from '@/features/wallet/types';
import type { Page } from '@/services/types';
import { dayjs } from '@/utils/date';
import { percentOf, type Poisha } from '@/utils/money';

import { AIRPORTS, CONTACT_NAMES, DOMESTIC_AIRLINES, HOTELS, INTERNATIONAL_AIRLINES, PACKAGES } from './seed';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type MockRequest = {
  method: string;
  path: string;
  query: Record<string, unknown>;
  body: any;
  headers: Record<string, string>;
};
export type MockResponse = { status: number; body: unknown };

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

type StoredPayment = Payment & { userId: string; ipn?: { status: 'success' | 'failed'; settleAt: number } };

type Db = {
  version: 2;
  users: Record<string, User>; // by phone
  otps: Record<string, { code: string; expiresAt: number }>;
  accessTokens: Record<string, { userId: string; expiresAt: number }>;
  refreshTokens: Record<string, { userId: string; expiresAt: number }>;
  wallets: Record<string, { balance: Poisha; dailyLimit: Poisha }>;
  transactions: Record<string, Transaction[]>;
  quotes: Record<string, Quote & { userId: string }>;
  bookings: Record<string, Booking[]>;
  payments: Record<string, StoredPayment>;
  idempotency: Record<string, { fingerprint: string; response: MockResponse }>;
  devices: Record<string, string[]>;
  /** Seats sold through the app, by flight id (added later: may be missing in an old saved db). */
  seats?: Record<string, string[]>;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const DB_KEY = 'voyago-mock-server-db-v2';
const ACCESS_TTL_MS = 2 * 60 * 1000; // short on purpose: shows the refresh flow
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DEMO_OTP = '123456';
const PAGE_SIZE = 10;
const CONVENIENCE_FEE: Poisha = 20000; // 200 tk
const TAX_PERCENT: Record<BookingKind, number> = { flight: 15, hotel: 10, package: 5 };
const FRONT_ROWS = 3;
const FRONT_SEAT_FEE: Poisha = 50000; // 500 tk per extra-legroom seat

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
let db: Db | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function emptyDb(): Db {
  return {
    version: 2, users: {}, otps: {}, accessTokens: {}, refreshTokens: {}, wallets: {},
    transactions: {}, quotes: {}, bookings: {}, payments: {}, idempotency: {}, devices: {},
  };
}

async function getDb(): Promise<Db> {
  if (db) return db;
  const raw = await AsyncStorage.getItem(DB_KEY);
  const parsed = raw ? (JSON.parse(raw) as Db) : null;
  db = parsed?.version === 2 ? parsed : emptyDb();
  return db;
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (db) void AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  }, 200);
}

/** Dev helper (Profile > Developer): wipe the fake server. */
export async function resetMockServer() {
  db = emptyDb();
  await AsyncStorage.removeItem(DB_KEY);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const id = (prefix: string) => `${prefix}_${Crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
const reference = () => `TX${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1000)}`;
const pnr = () => Crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();

/** Deterministic random numbers, so the same search returns the same flights. */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function paginate<T>(all: T[], pageParam: unknown): Page<T> {
  const page = Math.max(1, Number(pageParam) || 1);
  const start = (page - 1) * PAGE_SIZE;
  const items = all.slice(start, start + PAGE_SIZE);
  return { items, total: all.length, nextPage: start + PAGE_SIZE < all.length ? page + 1 : null };
}

function maskId(value: string) {
  return value.length <= 4 ? '****' : `${'X'.repeat(value.length - 4)}${value.slice(-4)}`;
}

function airport(code: string): Airport {
  const a = AIRPORTS.find((x) => x.code === code);
  if (!a) throw new HttpError(404, `Unknown airport ${code}`);
  return a;
}

// ---------------------------------------------------------------------------
// Flights: generated per route + date
// ---------------------------------------------------------------------------
/**
 * Dev tool (Profile > Developer): make every fare N% cheaper, to see price
 * alerts fire. In memory only: a reload puts prices back.
 */
let priceDropPercent = 0;
export function setMockPriceDrop(percent: number) {
  priceDropPercent = Math.min(90, Math.max(0, percent));
}

function generateFlights(fromCode: string, toCode: string, date: string): Flight[] {
  const from = airport(fromCode);
  const to = airport(toCode);
  if (from.code === to.code) return [];
  const domestic = from.country === 'Bangladesh' && to.country === 'Bangladesh';
  const airlines = domestic ? DOMESTIC_AIRLINES : INTERNATIONAL_AIRLINES;
  const rand = seededRandom(`${from.code}-${to.code}-${date}`);
  const baseDuration = domestic ? 45 + Math.floor(rand() * 25) : 150 + Math.floor(rand() * 420);
  const dayStart = dayjs.tz(`${date} 00:00`, from.tz);

  return Array.from({ length: 34 }, (_, i) => {
    const al = airlines[Math.floor(rand() * airlines.length)];
    const stops = domestic ? 0 : rand() < 0.45 ? 0 : rand() < 0.75 ? 1 : 2;
    const durationMin = baseDuration + stops * (80 + Math.floor(rand() * 120)) + Math.floor(rand() * 15);
    const departMinutes = 5 * Math.floor((330 + rand() * (22 * 60 - 330)) / 5);
    const departAt = dayStart.add(departMinutes, 'minute');
    const tk = domestic ? 3500 + rand() * 4000 : 18000 + rand() * 60000 - stops * 4000;
    const price = Math.round((tk * (1 - priceDropPercent / 100)) / 10) * 1000; // whole 10-taka steps, in poisha
    return {
      id: `${from.code}-${to.code}-${date}-${i}`,
      airline: al.name,
      airlineCode: al.code,
      flightNumber: `${al.code}-${100 + Math.floor(rand() * 899)}`,
      from,
      to,
      departAt: departAt.utc().toISOString(),
      arriveAt: departAt.add(durationMin, 'minute').utc().toISOString(),
      durationMin,
      stops,
      price,
      originalPrice: price + Math.round(price / 10000) * 1000,
      baggageKg: domestic ? 20 : 30,
      refundable: rand() > 0.3,
      cabin: 'economy' as const,
      seatsLeft: 1 + Math.floor(rand() * 15),
      airlinePhone: al.phone,
      airlineWebsite: al.website,
    };
  });
}

/**
 * Seat map: the layout depends on the plane (domestic = small 2-2 cabin,
 * international = 3-3). Exactly `seatsLeft` seats are free (seeded, so the
 * same flight always shows the same map), minus seats already sold in the app.
 */
function seatMap(d: Db, f: Flight): SeatMap {
  const domestic = f.from.country === 'Bangladesh' && f.to.country === 'Bangladesh';
  const columns = domestic ? ['A', 'B', null, 'C', 'D'] : ['A', 'B', 'C', null, 'D', 'E', 'F'];
  const rows = domestic ? 18 : 30;
  const all: string[] = [];
  for (let r = 1; r <= rows; r++) for (const col of columns) if (col) all.push(`${r}${col}`);

  // Fisher-Yates shuffle with the seeded random, then the first N are free
  const rand = seededRandom(`${f.id}-seats`);
  const shuffled = [...all];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const free = new Set(shuffled.slice(0, f.seatsLeft));
  const sold = new Set(d.seats?.[f.id] ?? []);
  return {
    flightId: f.id,
    columns,
    rows,
    taken: all.filter((s) => !free.has(s) || sold.has(s)),
    frontRows: FRONT_ROWS,
    frontFee: FRONT_SEAT_FEE,
  };
}

/** Server-side seat check: right count, real seats, not taken, no duplicates. Returns the extra fee. */
function priceSeats(d: Db, f: Flight, seats: string[], qty: number): Poisha {
  if (seats.length !== qty) throw new HttpError(400, `Pick ${qty} seat(s)`);
  if (new Set(seats).size !== seats.length) throw new HttpError(400, 'The same seat was picked twice');
  const map = seatMap(d, f);
  const taken = new Set(map.taken);
  let fee: Poisha = 0;
  for (const s of seats) {
    const m = /^(\d+)([A-Z])$/.exec(s);
    if (!m || Number(m[1]) < 1 || Number(m[1]) > map.rows || !map.columns.includes(m[2])) {
      throw new HttpError(400, `Seat ${s} does not exist`);
    }
    if (taken.has(s)) throw new HttpError(409, `Seat ${s} was just taken. Please pick another.`, 'SEAT_TAKEN');
    if (Number(m[1]) <= map.frontRows) fee += map.frontFee;
  }
  return fee;
}

function findFlight(flightId: string): Flight {
  const [from, to, y, m, d] = flightId.split('-');
  const flight = generateFlights(from, to, `${y}-${m}-${d}`).find((f) => f.id === flightId);
  if (!flight) throw new HttpError(404, 'Flight not found');
  return flight;
}

function sortFlights(list: Flight[], sort: FlightSort) {
  const by: Record<FlightSort, (a: Flight, b: Flight) => number> = {
    price: (a, b) => a.price - b.price,
    departure: (a, b) => a.departAt.localeCompare(b.departAt),
    duration: (a, b) => a.durationMin - b.durationMin,
  };
  return [...list].sort(by[sort] ?? by.price);
}

// ---------------------------------------------------------------------------
// Wallet helpers
// ---------------------------------------------------------------------------
function addTransaction(d: Db, userId: string, tx: Omit<Transaction, 'id' | 'reference' | 'createdAt'> & { createdAt?: string }) {
  const full: Transaction = { id: id('tx'), reference: reference(), createdAt: new Date().toISOString(), ...tx };
  d.transactions[userId] = [full, ...(d.transactions[userId] ?? [])];
  return full;
}

function wallet(d: Db, userId: string) {
  const w = d.wallets[userId];
  if (!w) throw new HttpError(404, 'Wallet not found');
  return w;
}

function seedNewUser(d: Db, user: User) {
  d.wallets[user.id] = { balance: 2_500_000, dailyLimit: 5_000_000 };
  const rand = seededRandom(user.phone);
  const types: TransactionType[] = ['receive', 'send', 'payment', 'topup', 'send', 'receive'];
  const txs: Transaction[] = Array.from({ length: 32 }, (_, i) => {
    const type = types[Math.floor(rand() * types.length)];
    const direction = type === 'receive' || type === 'topup' || type === 'refund' ? 'in' : 'out';
    const who = CONTACT_NAMES[Math.floor(rand() * CONTACT_NAMES.length)];
    const title = { send: `Sent to ${who}`, receive: `From ${who}`, payment: 'Bus ticket - Shohagh', topup: 'Add money from bank', refund: 'Refund' }[type];
    return {
      id: id('tx'),
      type,
      direction,
      amount: Math.round(200 + rand() * 4800) * 100,
      title,
      counterparty: type === 'send' || type === 'receive' ? who : null,
      note: null,
      status: 'success' as PaymentStatus,
      reference: reference(),
      createdAt: dayjs().subtract(Math.floor(i * 0.7), 'day').subtract(Math.floor(rand() * 600), 'minute').toISOString(),
    };
  });
  d.transactions[user.id] = txs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // One upcoming trip so "My trips" is not empty on first launch.
  const date = dayjs().add(10, 'day').format('YYYY-MM-DD');
  const flight = generateFlights('DAC', 'CXB', date)[0];
  const base = flight.price;
  const tax = percentOf(base, TAX_PERCENT.flight);
  d.bookings[user.id] = [
    {
      id: id('bk'), pnr: pnr(), kind: 'flight', itemId: flight.id,
      title: `${flight.from.city} → ${flight.to.city}`,
      subtitle: `${flight.airline} · ${flight.flightNumber}`,
      startAt: flight.departAt, endAt: flight.arriveAt, tz: flight.from.tz,
      location: flight.from.name, contactPhone: flight.airlinePhone,
      passenger: { name: user.name, phone: user.phone, email: '', passport: maskId('A01234567') },
      base, tax, fee: CONVENIENCE_FEE, total: base + tax + CONVENIENCE_FEE,
      status: 'confirmed',
      payment: { id: id('pay'), method: 'wallet', status: 'success', transactionId: reference() },
      createdAt: dayjs().subtract(1, 'day').toISOString(),
    },
  ];
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------
/** Called by the (mock) gateway, like a real IPN webhook from bKash/SSLCommerz. */
export async function receiveGatewayIpn(paymentId: string, status: 'success' | 'failed') {
  const d = await getDb();
  const p = d.payments[paymentId];
  if (!p || p.status !== 'pending') return;
  // Settle a bit later so the app's status polling is visible.
  p.ipn = { status, settleAt: Date.now() + 2500 };
  scheduleSave();
}

function settlePayment(d: Db, p: StoredPayment) {
  if (p.status !== 'pending' || !p.ipn || Date.now() < p.ipn.settleAt) return;
  p.status = p.ipn.status;
  const booking = d.bookings[p.userId]?.find((b) => b.id === p.bookingId);
  if (p.status === 'success') {
    const tx = addTransaction(d, p.userId, {
      type: 'payment', direction: 'out', amount: p.amount,
      title: `${booking?.title ?? 'Booking'} (${p.method === 'bkash' ? 'bKash' : 'Card'})`,
      counterparty: null, note: null, status: 'success',
    });
    p.transactionId = tx.reference;
  }
  if (booking) {
    booking.status = p.status === 'success' ? 'confirmed' : 'awaiting_payment';
    booking.payment = { id: p.id, method: p.method, status: p.status, transactionId: p.transactionId };
  }
  scheduleSave();
}

function publicPayment(p: StoredPayment): Payment {
  const { userId: _u, ipn: _i, ...rest } = p;
  return rest;
}

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------
type Ctx = { req: MockRequest; params: Record<string, string>; userId: string; d: Db };
type Handler = (ctx: Ctx) => unknown | Promise<unknown>;
type Route = { method: string; pattern: string; handler: Handler; auth: boolean; idempotent?: boolean };

const routes: Route[] = [];
const route = (method: string, pattern: string, handler: Handler, opts: { auth?: boolean; idempotent?: boolean } = {}) =>
  routes.push({ method, pattern, handler, auth: opts.auth ?? true, idempotent: opts.idempotent });

// ---- Auth ------------------------------------------------------------------
route('POST', '/auth/otp/request', ({ req, d }) => {
  const phone = String(req.body?.phone ?? '');
  if (!/^01\d{9}$/.test(phone)) throw new HttpError(400, 'Enter a valid phone number');
  d.otps[phone] = { code: DEMO_OTP, expiresAt: Date.now() + 5 * 60 * 1000 };
  return { expiresInSec: 300, resendAfterSec: 30 };
}, { auth: false });

route('POST', '/auth/otp/verify', ({ req, d }) => {
  const { phone, code } = req.body ?? {};
  const otp = d.otps[phone];
  if (!otp || otp.expiresAt < Date.now()) throw new HttpError(400, 'Code expired. Request a new one.');
  if (otp.code !== code) throw new HttpError(400, 'Wrong code. Try again.');
  delete d.otps[phone];
  let user = d.users[phone];
  if (!user) {
    user = { id: id('usr'), name: 'Voyago Traveller', phone };
    d.users[phone] = user;
    seedNewUser(d, user);
  }
  const accessToken = id('at');
  const refreshToken = id('rt');
  d.accessTokens[accessToken] = { userId: user.id, expiresAt: Date.now() + ACCESS_TTL_MS };
  d.refreshTokens[refreshToken] = { userId: user.id, expiresAt: Date.now() + REFRESH_TTL_MS };
  return { accessToken, refreshToken, user };
}, { auth: false });

route('POST', '/auth/refresh', ({ req, d }) => {
  const rt = d.refreshTokens[req.body?.refresh];
  if (!rt || rt.expiresAt < Date.now()) throw new HttpError(401, 'Session ended. Please log in again.', 'REFRESH_INVALID');
  const token = id('at');
  d.accessTokens[token] = { userId: rt.userId, expiresAt: Date.now() + ACCESS_TTL_MS };
  return { token };
}, { auth: false });

route('POST', '/auth/logout', ({ req, d, userId }) => {
  if (req.body?.refresh) delete d.refreshTokens[req.body.refresh];
  return { ok: true, userId };
});

route('GET', '/me', ({ d, userId }) => Object.values(d.users).find((u) => u.id === userId));

route('POST', '/devices', ({ req, d, userId }) => {
  const token = String(req.body?.pushToken ?? '');
  d.devices[userId] = Array.from(new Set([...(d.devices[userId] ?? []), token]));
  return { ok: true };
});

// ---- Catalogue -------------------------------------------------------------
route('GET', '/airports', ({ req }) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  if (!q) return AIRPORTS;
  return AIRPORTS.filter((a) => `${a.code} ${a.city} ${a.name} ${a.country}`.toLowerCase().includes(q));
});

route('GET', '/flights', ({ req }) => {
  const { from, to, date, sort = 'price', maxStops, page } = req.query as Record<string, string>;
  if (!from || !to || !date) throw new HttpError(400, 'from, to and date are required');
  const airlines = String(req.query.airlines ?? '').split(',').filter(Boolean);
  let list = generateFlights(from, to, date);
  if (airlines.length) list = list.filter((f) => airlines.includes(f.airlineCode));
  if (maxStops !== undefined && maxStops !== '') list = list.filter((f) => f.stops <= Number(maxStops));
  return paginate(sortFlights(list, sort as FlightSort), page);
});

route('GET', '/flights/:id', ({ params }) => findFlight(params.id));
route('GET', '/flights/:id/seats', ({ params, d }) => seatMap(d, findFlight(params.id)));

route('GET', '/hotels', ({ req }) => {
  const city = String(req.query.city ?? '').trim().toLowerCase();
  const list = city ? HOTELS.filter((h) => h.city.toLowerCase().includes(city)) : HOTELS;
  return paginate(list, req.query.page);
});
route('GET', '/hotels/:id', ({ params }) => {
  const h = HOTELS.find((x) => x.id === params.id);
  if (!h) throw new HttpError(404, 'Hotel not found');
  return h;
});

route('GET', '/packages', () => PACKAGES);
route('GET', '/packages/:id', ({ params }) => {
  const p = PACKAGES.find((x) => x.id === params.id);
  if (!p) throw new HttpError(404, 'Package not found');
  return p;
});

// ---- Quotes & bookings -----------------------------------------------------
route('POST', '/quotes', ({ req, d, userId }) => {
  const { kind, itemId, quantity, seats } = req.body as CreateQuoteRequest;
  const qty = Math.min(9, Math.max(1, Math.floor(Number(quantity) || 1)));
  let unit: Poisha;
  let title: string;
  let subtitle: string;
  let seatFee: Poisha = 0;
  if (kind === 'flight') {
    const f = findFlight(itemId);
    unit = f.price;
    title = `${f.from.city} → ${f.to.city}`;
    subtitle = `${f.airline} · ${f.flightNumber} · ${qty} passenger(s)`;
    if (seats?.length) {
      seatFee = priceSeats(d, f, seats, qty);
      subtitle += ` · Seat ${seats.join(', ')}`;
    }
  } else if (kind === 'hotel') {
    const h = HOTELS.find((x) => x.id === itemId);
    if (!h) throw new HttpError(404, 'Hotel not found');
    unit = h.pricePerNight;
    title = h.name;
    subtitle = `${h.roomType} · ${qty} night(s)`;
  } else if (kind === 'package') {
    const p = PACKAGES.find((x) => x.id === itemId);
    if (!p) throw new HttpError(404, 'Package not found');
    unit = p.price;
    title = p.title;
    subtitle = `${p.nights} nights · ${qty} traveller(s)`;
  } else {
    throw new HttpError(400, 'Unknown booking type');
  }
  const base = unit * qty;
  const tax = percentOf(base, TAX_PERCENT[kind]);
  const quote: Quote & { userId: string } = {
    id: id('qt'), kind, itemId, title, subtitle, quantity: qty,
    base, tax, fee: CONVENIENCE_FEE,
    ...(seats?.length ? { seats, seatFee } : {}),
    total: base + tax + CONVENIENCE_FEE + seatFee,
    expiresAt: dayjs().add(15, 'minute').toISOString(), userId,
  };
  d.quotes[quote.id] = quote;
  const { userId: _u, ...publicQuote } = quote;
  return publicQuote;
});

route('POST', '/bookings', ({ req, d, userId }) => {
  const { quoteId, passenger, paymentMethod } = req.body as CreateBookingRequest;
  const quote = d.quotes[quoteId];
  if (!quote || quote.userId !== userId) throw new HttpError(404, 'Quote not found');
  if (dayjs(quote.expiresAt).isBefore(dayjs())) throw new HttpError(410, 'Price expired. Please review the new price.');
  const allowed: PaymentMethod[] = ['wallet', 'bkash', 'card'];
  if (!allowed.includes(paymentMethod)) throw new HttpError(400, 'Unsupported payment method');

  // Trip dates/location from the catalogue item
  let startAt = dayjs().add(7, 'day').toISOString();
  let endAt = dayjs(startAt).add(quote.quantity, 'day').toISOString();
  let tz = 'Asia/Dhaka';
  let location = '';
  let contactPhone = '+8809610000000';
  if (quote.kind === 'flight') {
    const f = findFlight(quote.itemId);
    // Someone else may have bought the seat after the quote: check again, then hold it
    if (quote.seats?.length) {
      priceSeats(d, f, quote.seats, quote.quantity);
      d.seats = { ...d.seats, [f.id]: [...(d.seats?.[f.id] ?? []), ...quote.seats] };
    }
    startAt = f.departAt; endAt = f.arriveAt; tz = f.from.tz; location = f.from.name; contactPhone = f.airlinePhone;
  } else if (quote.kind === 'hotel') {
    const h = HOTELS.find((x) => x.id === quote.itemId)!;
    location = `${h.name}, ${h.address}`; contactPhone = h.phone;
  } else {
    const p = PACKAGES.find((x) => x.id === quote.itemId)!;
    location = p.destination;
    endAt = dayjs(startAt).add(p.nights, 'day').toISOString();
  }

  const paymentId = id('pay');
  const booking: Booking = {
    id: id('bk'), pnr: pnr(), kind: quote.kind, itemId: quote.itemId,
    title: quote.title, subtitle: quote.subtitle, startAt, endAt, tz, location, contactPhone,
    passenger: { ...passenger, passport: maskId(passenger.passport) },
    base: quote.base, tax: quote.tax, fee: quote.fee,
    ...(quote.seats ? { seats: quote.seats, seatFee: quote.seatFee } : {}),
    total: quote.total,
    status: 'awaiting_payment',
    payment: { id: paymentId, method: paymentMethod, status: 'pending', transactionId: null },
    createdAt: new Date().toISOString(),
  };
  const payment: StoredPayment = {
    id: paymentId, bookingId: booking.id, amount: quote.total, method: paymentMethod,
    status: 'pending', transactionId: null, createdAt: booking.createdAt, userId,
  };

  if (paymentMethod === 'wallet') {
    const w = wallet(d, userId);
    if (w.balance < quote.total) throw new HttpError(402, 'Not enough balance in your wallet', 'INSUFFICIENT_FUNDS');
    w.balance -= quote.total;
    const tx = addTransaction(d, userId, {
      type: 'payment', direction: 'out', amount: quote.total, title: quote.title,
      counterparty: null, note: booking.pnr, status: 'success',
    });
    payment.status = 'success';
    payment.transactionId = tx.reference;
    booking.status = 'confirmed';
    booking.payment = { id: paymentId, method: 'wallet', status: 'success', transactionId: tx.reference };
  }

  d.payments[paymentId] = payment;
  d.bookings[userId] = [booking, ...(d.bookings[userId] ?? [])];
  delete d.quotes[quoteId]; // a quote can be used once
  return {
    booking,
    paymentUrl: paymentMethod === 'wallet'
      ? undefined
      : `https://sandbox.mockpay.local/checkout?paymentId=${paymentId}&method=${paymentMethod}&amount=${quote.total}`,
  };
}, { idempotent: true });

route('GET', '/bookings', ({ d, userId }) => {
  // Settle any pending gateway payments before listing
  Object.values(d.payments).filter((p) => p.userId === userId).forEach((p) => settlePayment(d, p));
  return [...(d.bookings[userId] ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

route('GET', '/bookings/:id', ({ d, userId, params }) => {
  const b = d.bookings[userId]?.find((x) => x.id === params.id);
  if (!b) throw new HttpError(404, 'Booking not found');
  const p = d.payments[b.payment.id];
  if (p) settlePayment(d, p);
  return b;
});

route('POST', '/bookings/:id/cancel', ({ d, userId, params }) => {
  const b = d.bookings[userId]?.find((x) => x.id === params.id);
  if (!b) throw new HttpError(404, 'Booking not found');
  if (b.status === 'cancelled') throw new HttpError(409, 'Booking is already cancelled');
  if (dayjs(b.startAt).isBefore(dayjs())) throw new HttpError(400, 'This trip has already started');
  const wasPaid = b.payment.status === 'success';
  b.status = 'cancelled';
  if (wasPaid) {
    // Refund to the wallet (server decides the amount, not the app)
    wallet(d, userId).balance += b.total;
    addTransaction(d, userId, {
      type: 'refund', direction: 'in', amount: b.total, title: `Refund: ${b.title}`,
      counterparty: null, note: b.pnr, status: 'success',
    });
    b.payment = { ...b.payment, status: 'refunded' };
    const p = d.payments[b.payment.id];
    if (p) p.status = 'refunded';
  }
  return b;
}, { idempotent: true });

route('GET', '/payments/:id', ({ d, userId, params }) => {
  const p = d.payments[params.id];
  if (!p || p.userId !== userId) throw new HttpError(404, 'Payment not found');
  settlePayment(d, p);
  return publicPayment(p);
});

// ---- Wallet ----------------------------------------------------------------
route('GET', '/wallet', ({ d, userId }) => {
  const user = Object.values(d.users).find((u) => u.id === userId)!;
  const w = wallet(d, userId);
  return { balance: w.balance, currency: 'BDT', holderName: user.name, phone: user.phone, dailyLimit: w.dailyLimit };
});

route('GET', '/wallet/transactions', ({ req, d, userId }) => paginate(d.transactions[userId] ?? [], req.query.page));

route('GET', '/wallet/transactions/:id', ({ d, userId, params }) => {
  const tx = d.transactions[userId]?.find((t) => t.id === params.id);
  if (!tx) throw new HttpError(404, 'Transaction not found');
  return tx;
});

route('GET', '/users/lookup', ({ req, d, userId }) => {
  const phone = String(req.query.phone ?? '');
  if (!/^01\d{9}$/.test(phone)) throw new HttpError(400, 'Enter a valid phone number');
  const me = Object.values(d.users).find((u) => u.id === userId);
  if (me?.phone === phone) throw new HttpError(400, 'You cannot send money to yourself');
  const known = d.users[phone];
  return { phone, name: known?.name ?? CONTACT_NAMES[Number(phone.slice(-1))] };
});

route('POST', '/wallet/transfer', ({ req, d, userId }) => {
  const { toPhone, amount, note } = req.body ?? {};
  if (!Number.isSafeInteger(amount) || amount < 1000) throw new HttpError(400, 'Minimum amount is 10 tk');
  if (!/^01\d{9}$/.test(String(toPhone))) throw new HttpError(400, 'Enter a valid phone number');
  const w = wallet(d, userId);
  const sentToday = (d.transactions[userId] ?? [])
    .filter((t) => t.type === 'send' && dayjs(t.createdAt).isSame(dayjs(), 'day'))
    .reduce((sum, t) => sum + t.amount, 0);
  if (sentToday + amount > w.dailyLimit) throw new HttpError(422, 'This is over your daily send limit', 'LIMIT');
  if (w.balance < amount) throw new HttpError(402, 'Not enough balance', 'INSUFFICIENT_FUNDS');
  w.balance -= amount;
  const name = d.users[toPhone]?.name ?? CONTACT_NAMES[Number(String(toPhone).slice(-1))];
  return addTransaction(d, userId, {
    type: 'send', direction: 'out', amount, title: `Sent to ${name}`,
    counterparty: `${name} (${toPhone})`, note: note || null, status: 'success',
  });
}, { idempotent: true });

route('POST', '/wallet/topup', ({ req, d, userId }) => {
  const amount = req.body?.amount;
  if (!Number.isSafeInteger(amount) || amount < 5000 || amount > 5_000_000) {
    throw new HttpError(400, 'Add between 50 tk and 50,000 tk');
  }
  wallet(d, userId).balance += amount;
  return addTransaction(d, userId, {
    type: 'topup', direction: 'in', amount, title: 'Add money from card',
    counterparty: null, note: null, status: 'success',
  });
}, { idempotent: true });

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------
function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/');
  const a = path.split('/');
  if (p.length !== a.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(a[i]);
    else if (p[i] !== a[i]) return null;
  }
  return params;
}

export async function handleMockRequest(req: MockRequest): Promise<MockResponse> {
  const d = await getDb();
  try {
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const params = match(r.pattern, req.path);
      if (!params) continue;

      let userId = '';
      if (r.auth) {
        const token = req.headers.authorization?.replace(/^Bearer /, '');
        const session = token ? d.accessTokens[token] : undefined;
        if (!session) throw new HttpError(401, 'Please log in', 'UNAUTHENTICATED');
        if (session.expiresAt < Date.now()) throw new HttpError(401, 'Session expired', 'TOKEN_EXPIRED');
        userId = session.userId;
      }

      // Idempotency: same key + same body => same response, no second charge.
      let idemKey = '';
      if (r.idempotent) {
        const key = req.headers['idempotency-key'];
        if (!key) throw new HttpError(400, 'Idempotency-Key header is required');
        idemKey = `${userId}:${key}`;
        const fingerprint = JSON.stringify({ p: req.path, b: req.body });
        const seen = d.idempotency[idemKey];
        if (seen) {
          if (seen.fingerprint !== fingerprint) throw new HttpError(422, 'Idempotency key reused with a different request');
          return seen.response;
        }
      }

      const body = await r.handler({ req, params, userId, d });
      const response: MockResponse = { status: req.method === 'POST' ? 201 : 200, body };
      if (idemKey) d.idempotency[idemKey] = { fingerprint: JSON.stringify({ p: req.path, b: req.body }), response };
      if (req.method !== 'GET' || req.path.startsWith('/bookings') || req.path.startsWith('/payments')) scheduleSave();
      return response;
    }
    throw new HttpError(404, `No route for ${req.method} ${req.path}`);
  } catch (e) {
    if (e instanceof HttpError) return { status: e.status, body: { message: e.message, code: e.code } };
    return { status: 500, body: { message: 'Internal server error' } };
  }
}
