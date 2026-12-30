import { z } from 'zod';

import { BD_PHONE } from '@/features/auth/schemas';
import i18n from '@/services/i18n';

export const passengerSchema = z.object({
  name: z.string().trim().min(2, { error: () => i18n.t('validation.name') }),
  phone: z.string().trim().regex(BD_PHONE, { error: () => i18n.t('validation.phone') }),
  email: z.email({ error: () => i18n.t('validation.email') }),
  passport: z
    .string()
    .trim()
    .min(6, { error: () => i18n.t('validation.passport') })
    .regex(/^[A-Za-z0-9]+$/, { error: () => i18n.t('validation.passportChars') }),
});
export type PassengerForm = z.infer<typeof passengerSchema>;

/** Checkout form = traveller + chosen payment method. */
export const checkoutSchema = passengerSchema.extend({
  method: z.enum(['wallet', 'bkash', 'card']),
});
export type CheckoutForm = z.infer<typeof checkoutSchema>;
