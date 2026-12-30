import { z } from 'zod';

import { BD_PHONE } from '@/features/auth/schemas';
import i18n from '@/services/i18n';
import { parseAmountToPoisha } from '@/utils/money';

/**
 * Amount is kept as TEXT in the form (what the user typed) and converted to
 * poisha only when sending. Validation uses the same integer parser.
 */
const amountText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => parseAmountToPoisha(v) !== null, { error: () => i18n.t('validation.amount') })
    .refine((v) => (parseAmountToPoisha(v) ?? 0) >= min * 100, { error: () => i18n.t('validation.amountMin', { min }) })
    .refine((v) => (parseAmountToPoisha(v) ?? 0) <= max * 100, {
      error: () => i18n.t('validation.amountMax', { max: max.toLocaleString('en-US') }),
    });

export const sendMoneySchema = z.object({
  toPhone: z.string().trim().regex(BD_PHONE, { error: () => i18n.t('validation.phone') }),
  amount: amountText(10, 50_000),
  note: z.string().max(50, { error: () => i18n.t('validation.noteLength', { max: 50 }) }).optional(),
});
export type SendMoneyForm = z.infer<typeof sendMoneySchema>;

export const topUpSchema = z.object({ amount: amountText(50, 50_000) });
export type TopUpForm = z.infer<typeof topUpSchema>;
