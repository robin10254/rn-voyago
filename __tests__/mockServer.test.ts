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
