import { loginSchema } from '@/features/auth/schemas';
import { passengerSchema } from '@/features/bookings/schemas';
import { sendMoneySchema } from '@/features/wallet/schemas';

describe('zod schemas', () => {
  it('validates Bangladeshi phone numbers', () => {
    expect(loginSchema.safeParse({ phone: '01712345678' }).success).toBe(true);
    expect(loginSchema.safeParse({ phone: '1712345678' }).success).toBe(false);
    expect(loginSchema.safeParse({ phone: '017123456789' }).success).toBe(false);
  });

  it('checks the passenger form', () => {
    const ok = passengerSchema.safeParse({ name: 'Rahim', phone: '01712345678', email: 'a@b.com', passport: 'A1234567' });
    expect(ok.success).toBe(true);
    const bad = passengerSchema.safeParse({ name: 'R', phone: '123', email: 'nope', passport: '12' });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(bad.error.issues.map((i) => i.path[0]).sort()).toEqual(['email', 'name', 'passport', 'phone']);
  });

  it('checks send-money amount limits as text', () => {
    const base = { toPhone: '01712345678' };
    expect(sendMoneySchema.safeParse({ ...base, amount: '500' }).success).toBe(true);
    expect(sendMoneySchema.safeParse({ ...base, amount: '5' }).success).toBe(false); // below 10 tk
    expect(sendMoneySchema.safeParse({ ...base, amount: '60000' }).success).toBe(false); // above max
    expect(sendMoneySchema.safeParse({ ...base, amount: '10.555' }).success).toBe(false);
  });
});
