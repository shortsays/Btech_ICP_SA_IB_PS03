import { z } from 'zod';
import { TEXT_DIFFICULTIES, TEXT_STATUSES } from '../models/Text.js';
import { normalizeMode } from '../services/results.js';
import { MAX_TEXT_CHARS, MIN_TEXT_CHARS, normalizeTextBody } from './text.validator.js';

const STANDARD_KEYBOARD_REGEX = /^[\x20-\x7E\n]+$/;

export const adminTextQuerySchema = z.object({
  status: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.trim().toLowerCase() === 'all') return undefined;
      const upper = val.trim().toUpperCase();
      return TEXT_STATUSES.includes(upper) ? upper : '__INVALID__';
    })
    .refine((val) => val !== '__INVALID__', {
      message: 'status must be PENDING, ACTIVE, DISABLED, or all',
    }),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminUpdateTextSchema = z
  .object({
    status: z
      .string()
      .optional()
      .transform((val) => (val ? val.trim().toUpperCase() : undefined))
      .refine((val) => val === undefined || TEXT_STATUSES.includes(val), {
        message: 'status must be PENDING, ACTIVE, or DISABLED',
      }),
    body: z
      .string()
      .optional()
      .transform((val) => (val !== undefined ? normalizeTextBody(val) : undefined))
      .refine(
        (val) =>
          val === undefined ||
          (val.length >= MIN_TEXT_CHARS &&
            val.length <= MAX_TEXT_CHARS &&
            STANDARD_KEYBOARD_REGEX.test(val)),
        {
          message: `body must be ${MIN_TEXT_CHARS}-${MAX_TEXT_CHARS} standard keyboard characters`,
        },
      ),
    mode: z
      .string()
      .optional()
      .transform((val) => (val !== undefined ? normalizeMode(val) || '__INVALID__' : undefined))
      .refine((val) => val !== '__INVALID__', {
        message: 'Invalid mode',
      }),
    difficulty: z
      .string()
      .optional()
      .transform((val) => (val !== undefined ? val.trim().toUpperCase() : undefined))
      .refine((val) => val === undefined || TEXT_DIFFICULTIES.includes(val), {
        message: 'difficulty must be EASY, MEDIUM, or HARD',
      }),
  })
  .refine(
    (obj) =>
      obj.status !== undefined ||
      obj.body !== undefined ||
      obj.mode !== undefined ||
      obj.difficulty !== undefined,
    { message: 'At least one field to update is required' },
  );

export const adminUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminBanUserSchema = z.object({
  isBanned: z.boolean({ required_error: 'isBanned boolean is required' }),
});
