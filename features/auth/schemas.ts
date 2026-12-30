import { z } from 'zod';

import i18n from '@/services/i18n';

// Messages are functions: they run when the form is checked, so they use the CURRENT language.

/** Bangladeshi mobile: 01 + 9 digits. */
export const BD_PHONE = /^01\d{9}$/;

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE, { error: () => i18n.t('validation.phone') }),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { error: () => i18n.t('validation.otp') }),
});
export type OtpForm = z.infer<typeof otpSchema>;
