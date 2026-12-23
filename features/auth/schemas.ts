import { z } from 'zod';

/** Bangladeshi mobile: 01 + 9 digits. */
export const BD_PHONE = /^01\d{9}$/;

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE, 'Enter a valid phone number (01XXXXXXXXX)'),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});
export type OtpForm = z.infer<typeof otpSchema>;
