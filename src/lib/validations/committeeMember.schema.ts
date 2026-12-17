import { z } from 'zod'

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Name: letters (any language), spaces, dot, apostrophe and hyphen only
const NAME_RE = /^\p{L}[\p{L}\s.'-]*$/u

// Unit: letters, numbers, spaces, hyphen and slash (e.g. A - 120, B/204)
const UNIT_RE = /^[A-Za-z0-9][A-Za-z0-9\s\-/]*$/

// Indian mobile number: optional +91 / 91 / 0 prefix, then 10 digits starting with 6-9
const PHONE_RE = /^(\+91|91|0)?[6-9]\d{9}$/

// Basic email format
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Optional date field: empty is fine, but if filled it must be a valid date
const optionalDate = (invalidMsg: string) =>
  z.string().refine((val) => val === '' || DATE_RE.test(val), {
    message: invalidMsg,
  })

// Main form schema
export const committeeMemberSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name must be under 50 characters')
      .regex(NAME_RE, 'Name can only contain letters and spaces'),

    unit: z
      .string()
      .trim()
      .min(1, 'Unit is required')
      .max(15, 'Unit must be under 15 characters')
      .regex(UNIT_RE, 'Enter a valid unit (e.g. A - 120)'),

    tower: z.string().min(1, 'Select a tower'),

    // Phone: spaces and hyphens are ignored while checking
    phone: z.string().superRefine((val, ctx) => {
      const text = val.replace(/[\s-]/g, '')
      if (!text) {
        ctx.addIssue({ code: 'custom', message: 'Phone number is required' })
        return
      }
      if (!PHONE_RE.test(text)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Enter a valid 10 digit mobile number',
        })
      }
    }),

    // Email is optional, but if filled it must be valid
    email: z
      .string()
      .trim()
      .max(100, 'Email must be under 100 characters')
      .refine((val) => val === '' || EMAIL_RE.test(val), {
        message: 'Enter a valid email',
      }),

    designation: z.string().min(1, 'Select a designation'),

    termStart: optionalDate('Enter a valid start date'),
    termEnd: optionalDate('Enter a valid end date'),

    status: z.string().min(1, 'Select a status'),
  })
  // Term end must be after term start (only when both are filled)
  .superRefine((d, ctx) => {
    if (
      DATE_RE.test(d.termStart) &&
      DATE_RE.test(d.termEnd) &&
      d.termEnd <= d.termStart
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['termEnd'],
        message: 'End date must be after start date',
      })
    }
  })

export type CommitteeMemberFormValues = z.infer<typeof committeeMemberSchema>