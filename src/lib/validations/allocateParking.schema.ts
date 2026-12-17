// File: src/lib/validations/allocateParking.schema.ts
import { z } from 'zod'

// Length limits
export const ALLOCATE_REMARKS_MIN = 3
export const ALLOCATE_REMARKS_MAX = 250

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Main form schema
export const allocateParkingSchema = z.object({
  slot: z.string().min(1, 'Select a parking slot'),

  flat: z.string().min(1, 'Select a flat / unit'),

  resident: z.string().min(1, 'Select an owner / resident'),

  vehicle: z.string().min(1, 'Select a registered vehicle'),

  date: z
    .string()
    .min(1, 'Pick an allocated date')
    .regex(DATE_RE, 'Enter a valid allocated date'),

  // Optional: empty is fine, but if filled it must be proper text
  remarks: z
    .string()
    .trim()
    .max(
      ALLOCATE_REMARKS_MAX,
      `Remarks must be under ${ALLOCATE_REMARKS_MAX} characters`,
    )
    .refine((val) => val === '' || HAS_TEXT_RE.test(val), {
      message: 'Enter valid remarks',
    })
    .refine((val) => val === '' || val.length >= ALLOCATE_REMARKS_MIN, {
      message: `Remarks must be at least ${ALLOCATE_REMARKS_MIN} characters`,
    }),
})

export type AllocateParkingFormValues = z.infer<typeof allocateParkingSchema>