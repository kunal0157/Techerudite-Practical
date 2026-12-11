import { z } from 'zod';
import { SLOT_MINUTES, toMinutes } from '../utils/time.js';

const isRealDate = (value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
};

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine(isRealDate, 'Date does not exist');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM');
const email = z.string().trim().toLowerCase().email('Enter a valid email').max(254);
const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(60);

export const registerSchema = z.object({
  name,
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(128),
});

export const availabilitySchema = z
  .object({ date, start: time, end: time })
  .refine((v) => toMinutes(v.end) - toMinutes(v.start) >= SLOT_MINUTES, {
    path: ['end'],
    message: `End time must be at least ${SLOT_MINUTES} minutes after start time`,
  });

export const bookingSchema = z.object({ date, start: time, name, email });

export const monthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'),
});

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  when: z.enum(['upcoming', 'past']).default('upcoming'),
});

export const dateQuerySchema = z.object({ date });
