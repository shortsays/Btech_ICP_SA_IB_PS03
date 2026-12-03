import { z } from 'zod';
import { normalizeMode } from '../services/results.js';
import { TEXT_DIFFICULTIES } from '../models/Text.js';

export const MIN_TEXT_CHARS = 80;
export const MAX_TEXT_CHARS = 400;

const STANDARD_KEYBOARD_REGEX = /^[\x20-\x7E\n]+$/;

export function normalizeTextBody(rawBody) {
  if (typeof rawBody !== 'string') return '';
  return rawBody.normalize('NFC').replace(/\r\n?/g, '\n').trim();
}

function normalizeDifficulty(rawDiff) {
  if (typeof rawDiff !== 'string') return 'MEDIUM';
  const upper = rawDiff.trim().toUpperCase();
  return TEXT_DIFFICULTIES.includes(upper) ? upper : '__INVALID__';
}

export const submitTextSchema = z.object({
  body: z
    .string({ required_error: 'Text body is required' })
    .transform((val) => normalizeTextBody(val))
    .refine((val) => val.length >= MIN_TEXT_CHARS, {
      message: `Text must be at least ${MIN_TEXT_CHARS} characters`,
    })
    .refine((val) => val.length <= MAX_TEXT_CHARS, {
      message: `Text cannot exceed ${MAX_TEXT_CHARS} characters`,
    })
    .refine((val) => STANDARD_KEYBOARD_REGEX.test(val), {
      message: 'Text must only contain standard keyboard characters',
    }),
  mode: z
    .string({ required_error: 'Mode is required' })
    .transform((val) => normalizeMode(val) || '__INVALID__')
    .refine((val) => val !== '__INVALID__', {
      message: 'Mode must be QUOTE, CODE, HINGLISH, or NUMBERS',
    }),
  difficulty: z
    .string()
    .optional()
    .default('MEDIUM')
    .transform((val) => normalizeDifficulty(val))
    .refine((val) => val !== '__INVALID__', {
      message: 'Difficulty must be EASY, MEDIUM, or HARD',
    }),
  source: z.string().trim().max(120).optional().default('Community'),
});

export const listTextsQuerySchema = z.object({
  mode: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.trim().toLowerCase() === 'all') return undefined;
      return normalizeMode(val) || '__INVALID__';
    })
    .refine((val) => val !== '__INVALID__', {
      message: 'Invalid mode filter',
    }),
  difficulty: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.trim().toLowerCase() === 'all') return undefined;
      return normalizeDifficulty(val);
    })
    .refine((val) => val !== '__INVALID__', {
      message: 'Invalid difficulty filter',
    }),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
