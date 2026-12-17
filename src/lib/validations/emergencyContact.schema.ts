// File: src/lib/validations/emergencyContact.schema.ts
import { z } from 'zod'

// Length limits
export const EMERGENCY_NAME_MIN = 2
export const EMERGENCY_NAME_MAX = 50
export const EMERGENCY_ROLE_MAX = 60

// Name: letters (any language), numbers, spaces and . ' & / ( ) -
// (numbers are allowed for names like "Ward 5 Hospital")
const NAME_RE = /^[\p{L}\d][\p{L}\d\s.'&/()-]*$/u

// Must contain at least one letter
const HAS_LETTER_RE = /\p{L}/u

// Short emergency numbers like 100, 101, 108, 112, 1091
const SHORT_CODE_RE = /^\d{3,4}$/

// Full number: optional +91 / 91 / 0 prefix, then 10 digits (mobile or landline with area code)
const FULL_NUMBER_RE = /^(\+91|91|0)?[2-9]\d{9}$/

// Toll free number, e.g. 1800 123 4567
const TOLL_FREE_RE = /^1800\d{6,7}$/

// Removes spaces and hyphens so numbers can be compared and checked easily
export function normalizeEmergencyPhone(value: string) {
  return value.replace(/[\s-]/g, '')
}

// Main form schema
export const emergencyContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .min(
      EMERGENCY_NAME_MIN,
      `Name must be at least ${EMERGENCY_NAME_MIN} characters`,
    )
    .max(
      EMERGENCY_NAME_MAX,
      `Name must be under ${EMERGENCY_NAME_MAX} characters`,
    )
    .regex(NAME_RE, 'Name contains invalid characters')
    .refine((val) => HAS_LETTER_RE.test(val), {
      message: 'Name must contain letters',
    }),

  // Optional
  role: z
    .string()
    .trim()
    .max(
      EMERGENCY_ROLE_MAX,
      `Role must be under ${EMERGENCY_ROLE_MAX} characters`,
    ),

  // Phone: spaces and hyphens are ignored while checking
  phone: z.string().superRefine((val, ctx) => {
    const text = normalizeEmergencyPhone(val)
    if (!text) {
      ctx.addIssue({ code: 'custom', message: 'Phone number is required' })
      return
    }
    const ok =
      SHORT_CODE_RE.test(text) ||
      FULL_NUMBER_RE.test(text) ||
      TOLL_FREE_RE.test(text)
    if (!ok) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid number (e.g. 108 or 10 digit number)',
      })
    }
  }),
})

export type EmergencyContactFormValues = z.infer<typeof emergencyContactSchema>