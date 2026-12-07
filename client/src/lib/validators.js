import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(24, 'Username cannot exceed 24 characters')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, _ and - are allowed'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(100, 'Password cannot exceed 100 characters'),
    role: z.enum(['RACER', 'ADMIN']).optional().default('RACER'),
    adminCode: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'ADMIN' && !data.adminCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['adminCode'],
        message: 'Admin invite code is required for Admin sign up',
      });
    }
  });

export const guestFormSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(2, 'Nickname must be at least 2 characters')
    .max(20, 'Nickname cannot exceed 20 characters')
    .regex(/^[a-zA-Z0-9 _-]+$/, 'Only letters, numbers, spaces, _ and - are allowed'),
});

export const TEXT_MIN_CHARS = 80;
export const TEXT_MAX_CHARS = 400;
const STANDARD_KEYBOARD_REGEX = /^[\x20-\x7E\n]+$/;

export function normalizePassageText(raw) {
  return String(raw || '').normalize('NFC').replace(/\r\n?/g, '\n').trim();
}

export const submitTextFormSchema = z.object({
  body: z
    .string()
    .transform((v) => normalizePassageText(v))
    .refine((v) => v.length >= TEXT_MIN_CHARS, {
      message: `Passage must be at least ${TEXT_MIN_CHARS} characters`,
    })
    .refine((v) => v.length <= TEXT_MAX_CHARS, {
      message: `Passage cannot exceed ${TEXT_MAX_CHARS} characters`,
    })
    .refine((v) => STANDARD_KEYBOARD_REGEX.test(v), {
      message: 'Only standard keyboard characters are allowed (no emojis or special Unicode)',
    }),
  mode: z.enum(['QUOTE', 'CODE', 'HINGLISH', 'NUMBERS']),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
});

export function extractFieldErrors(zodError) {
  const fieldErrors = {};
  for (const issue of zodError?.issues || []) {
    const key = issue.path?.[0];
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
