import { z } from 'zod';

export const registerSchema = z
  .object({
    username: z
      .string({ required_error: 'Username is required' })
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(24, 'Username cannot exceed 24 characters')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, _ and -'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(6, 'Password must be at least 6 characters')
      .max(100, 'Password cannot exceed 100 characters'),
    role: z.enum(['RACER', 'ADMIN']).optional().default('RACER'),
    adminCode: z.string().trim().max(128).optional(),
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

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
  portal: z.enum(['RACER', 'ADMIN']).optional(),
});

export const guestSchema = z.object({
  nickname: z
    .string({ required_error: 'Nickname is required' })
    .trim()
    .min(2, 'Nickname must be at least 2 characters')
    .max(20, 'Nickname cannot exceed 20 characters')
    .regex(/^[a-zA-Z0-9 _-]+$/, 'Nickname may only contain letters, numbers, spaces, _ and -'),
});
