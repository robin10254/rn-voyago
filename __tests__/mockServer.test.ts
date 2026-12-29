/**
 * Business rules of the backend contract: server-side prices, idempotency,
 * balance checks. Runs against the in-app mock server.
 */
import { handleMockRequest, resetMockServer, type MockRequest } from '@/services/mock/server';

const req = (r: Partial<MockRequest>): MockRequest => ({ method: 'GET', path: '/', query: {}, body: undefined, headers: {}, ...r });

async function login() {
  await handleMockRequest(req({ method: 'POST', path: '/auth/otp/request', body: { phone: '01712345678' } }));
  const res = await handleMockRequest(req({ method: 'POST', path: '/auth/otp/verify', body: { phone: '01712345678', code: '123456' } }));
  const { accessToken } = res.body as { accessToken: string };
  return { authorization: `Bearer ${accessToken}` };
}

beforeEach(() => resetMockServer());

it('rejects requests without a token', async () => {
  const res = await handleMockRequest(req({ path: '/wallet' }));
  expect(res.status).toBe(401);
});

it('computes the price on the server', async () => {
  const headers = await login();
  const res = await handleMockRequest(req({ method: 'POST', path: '/quotes', headers, body: { kind: 'hotel', itemId: 'ht-001', quantity: 2 } }));
  const q = res.body as { base: number; tax: number; fee: number; total: number };
  expect(q.base).toBe(850000 * 2);
  expect(q.total).toBe(q.base + q.tax + q.fee);
  expect(Number.isInteger(q.total)).toBe(true);
});

it('replays the same result for the same idempotency key (no double charge)', async () => {
  const headers = await login();
  const before = (await handleMockRequest(req({ path: '/wallet', headers }))).body as { balance: number };
  const body = { toPhone: '01811111111', amount: 50000 };
  const send = () =>
    handleMockRequest(req({ method: 'POST', path: '/wallet/transfer', headers: { ...headers, 'idempotency-key': 'k-1' }, body }));
  const a = await send();
  const b = await send(); // double tap / retry
  expect(a.status).toBe(201);
  expect(b.body).toEqual(a.body);
  const after = (await handleMockRequest(req({ path: '/wallet', headers }))).body as { balance: number };
  expect(before.balance - after.balance).toBe(50000); // charged once
});

it('requires an idempotency key on payments', async () => {
  const headers = await login();
  const res = await handleMockRequest(req({ method: 'POST', path: '/wallet/transfer', headers, body: { toPhone: '01811111111', amount: 5000 } }));
  expect(res.status).toBe(400);
});

it('blocks sending more than the balance', async () => {
  const headers = await login();
  const res = await handleMockRequest(
    req({ method: 'POST', path: '/wallet/transfer', headers: { ...headers, 'idempotency-key': 'k-2' }, body: { toPhone: '01811111111', amount: 4_900_000 } }),
  );
  expect([402, 422]).toContain(res.status);
});

describe('seat selection', () => {
  async function firstFlight(headers: Record<string, string>) {
    const date = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const res = await handleMockRequest(req({ path: '/flights', headers, query: { from: 'DAC', to: 'CXB', date } }));
    return (res.body as { items: { id: string; seatsLeft: number; price: number }[] }).items[0];
  }
  async function seatMap(headers: Record<string, string>, flightId: string) {
    const res = await handleMockRequest(req({ path: `/flights/${flightId}/seats`, headers }));
    return res.body as { columns: (string | null)[]; rows: number; taken: string[]; frontRows: number; frontFee: number };
  }
  const freeSeats = (m: Awaited<ReturnType<typeof seatMap>>) => {
    const taken = new Set(m.taken);
    const all: string[] = [];
    for (let r = 1; r <= m.rows; r++) for (const c of m.columns) if (c) all.push(`${r}${c}`);
    return all.filter((s) => !taken.has(s));
  };

  it('returns a map with exactly seatsLeft free seats', async () => {
    const headers = await login();
    const f = await firstFlight(headers);
    const map = await seatMap(headers, f.id);
    expect(map.columns).toContain(null); // the aisle
    expect(freeSeats(map)).toHaveLength(f.seatsLeft);
  });

  it('prices front-row seats on the server and rejects bad picks', async () => {
    const headers = await login();
    const f = await firstFlight(headers);
    const map = await seatMap(headers, f.id);
    const seat = freeSeats(map)[0];
    const quote = (s: string[], quantity = 1) =>
      handleMockRequest(req({ method: 'POST', path: '/quotes', headers, body: { kind: 'flight', itemId: f.id, quantity, seats: s } }));

    const ok = (await quote([seat])).body as { seatFee: number; total: number; base: number; tax: number; fee: number };
    const front = Number(seat.match(/^\d+/)![0]) <= map.frontRows;
    expect(ok.seatFee).toBe(front ? map.frontFee : 0);
    expect(ok.total).toBe(ok.base + ok.tax + ok.fee + ok.seatFee);

    expect((await quote([map.taken[0]])).status).toBe(409); // already sold
    expect((await quote(['99Z'])).status).toBe(400); // does not exist
    expect((await quote([seat], 2)).status).toBe(400); // 2 passengers, 1 seat
  });

  it('a booked seat becomes taken', async () => {
    const headers = await login();
    const f = await firstFlight(headers);
    const seat = freeSeats(await seatMap(headers, f.id))[0];
    const q = (await handleMockRequest(req({ method: 'POST', path: '/quotes', headers, body: { kind: 'flight', itemId: f.id, quantity: 1, seats: [seat] } }))).body as { id: string };
    const booked = await handleMockRequest(
      req({
        method: 'POST',
        path: '/bookings',
        headers: { ...headers, 'idempotency-key': 'seat-1' },
        body: { quoteId: q.id, paymentMethod: 'wallet', passenger: { name: 'Test', phone: '01712345678', email: 'a@b.co', passport: 'A1234567' } },
      }),
    );
    expect(booked.status).toBe(201);
    expect((booked.body as { booking: { seats: string[] } }).booking.seats).toEqual([seat]);
    expect((await seatMap(headers, f.id)).taken).toContain(seat);
  });
});
