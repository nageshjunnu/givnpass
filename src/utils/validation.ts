import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 letters')
    .regex(/^[\p{L}\s.'-]+$/u, 'Enter your name using letters only'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._]{3,20}$/, '3–20 letters, numbers, dots or underscores')
    .refine((v) => !/^[._]|[._]$|\.\.|__/.test(v), 'Cannot start, end, or repeat dots/underscores'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  accepted: z.boolean().refine((v) => v, 'Accept the Terms and Privacy Policy'),
});

export type RegisterFormInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your username or 10-digit mobile number'),
  password: z.string().min(6, 'Enter your password'),
});

export type LoginFormInput = z.infer<typeof loginSchema>;

export const createSignalSchema = z.object({
  title: z.string().trim().min(4, 'Add a clear headline (at least 4 characters)').max(100),
  body: z.string().trim().min(8, 'Share a few helpful details (at least 8 characters)').max(360),
  zone: z.string().min(2),
  category: z.enum(['Food', 'Transit', 'Events', 'Help', 'Deals', 'Alerts']),
  expiryHours: z.number().min(1).max(24),
  ctaLabel: z.string().trim().min(2).max(24),
});

export type CreateSignalFormInput = z.infer<typeof createSignalSchema>;

export const editProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 letters').max(50),
  bio: z.string().trim().max(140),
  zone: z.string().min(2),
});

export type EditProfileFormInput = z.infer<typeof editProfileSchema>;
