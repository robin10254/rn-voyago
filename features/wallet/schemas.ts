import { z } from 'zod';

import { BD_PHONE } from '@/features/auth/schemas';
import { parseAmountToPoisha } from '@/utils/money';

/**
 * Amount is kept as TEXT in the form (what the user typed) and converted to
 * poisha only when sending. Validation uses the same integer parser.
 */
const amountText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => parseAmountToPoisha(v) !== null, 'Enter a valid amount (max 2 decimals)')
    .refine((v) => (parseAmountToPoisha(v) ?? 0) >= min * 100, `Minimum is ${min} tk`)
    .refine((v) => (parseAmountToPoisha(v) ?? 0) <= max * 100, `Maximum is ${max.toLocaleString('en-US')} tk`);

export const sendMoneySchema = z.object({
  toPhone: z.string().trim().regex(BD_PHONE, 'Enter a valid phone number'),
  amount: amountText(10, 50_000),
  note: z.string().max(50, 'Keep the note under 50 characters').optional(),
});
export type SendMoneyForm = z.infer<typeof sendMoneySchema>;

export const topUpSchema = z.object({ amount: amountText(50, 50_000) });
export type TopUpForm = z.infer<typeof topUpSchema>;
