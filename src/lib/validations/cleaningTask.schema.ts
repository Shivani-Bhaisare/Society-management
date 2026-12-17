import { z } from 'zod'

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// 24-hour time format (HH:mm), same as the time input value
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

// Today's date in local time as yyyy-mm-dd (used for the "not in past" check)
function todayStr() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// Optional time field: empty is fine, but if filled it must be a valid time
const optionalTime = z
  .string()
  .refine((val) => val === '' || TIME_RE.test(val), {
    message: 'Enter a valid time',
  })

// Main form schema
export const cleaningTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title is required')
      .min(3, 'Title must be at least 3 characters')
      .max(80, 'Title must be under 80 characters'),

    category: z.string().min(1, 'Please select a category'),

    staff: z.string().min(1, 'Please select a staff member'),

    tower: z.string().min(1, 'Please select a tower'),

    area: z.string().min(1, 'Please select a floor / area'),

    // Scheduled date: required, valid format, and not in the past
    date: z
      .string()
      .min(1, 'Scheduled date is required')
      .regex(DATE_RE, 'Enter a valid scheduled date')
      .refine((val) => !DATE_RE.test(val) || val >= todayStr(), {
        message: 'Scheduled date cannot be in the past',
      }),

    startTime: optionalTime,
    dueTime: optionalTime,

    // Optional, but limited in length
    instructions: z
      .string()
      .trim()
      .max(500, 'Instructions must be under 500 characters'),

    photoRequired: z.boolean(),
  })
  // Due time must be after start time (only when both are filled)
  .superRefine((d, ctx) => {
    if (
      TIME_RE.test(d.startTime) &&
      TIME_RE.test(d.dueTime) &&
      d.dueTime <= d.startTime
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueTime'],
        message: 'Due time must be after start time',
      })
    }
  })

export type CleaningTaskFormValues = z.infer<typeof cleaningTaskSchema>