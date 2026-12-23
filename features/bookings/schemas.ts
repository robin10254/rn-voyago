import { z } from 'zod';

import { BD_PHONE } from '@/features/auth/schemas';

export const passengerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().regex(BD_PHONE, 'Enter a valid phone number'),
  email: z.email('Enter a valid email'),
  passport: z
    .string()
    .trim()
    .min(6, 'Enter your passport number')
    .regex(/^[A-Za-z0-9]+$/, 'Letters and numbers only'),
});
export type PassengerForm = z.infer<typeof passengerSchema>;

/** Checkout form = traveller + chosen payment method. */
export const checkoutSchema = passengerSchema.extend({
  method: z.enum(['wallet', 'bkash', 'card']),
});
export type CheckoutForm = z.infer<typeof checkoutSchema>;
