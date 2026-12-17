// File: src/lib/validations/addFloor.schema.ts
import { z } from 'zod'

// Length limits
export const FLOOR_NAME_MIN = 2
export const FLOOR_NAME_MAX = 40

// Highest floor number allowed
export const FLOOR_MAX_NUMBER = 200

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Main form schema
export const addFloorSchema = z.object({
  tower: z.string().min(1, 'Please select a tower / block'),

  name: z
    .string()
    .trim()
    .min(1, 'Floor name is required')
    .min(
      FLOOR_NAME_MIN,
      `Floor name must be at least ${FLOOR_NAME_MIN} characters`,
    )
    .max(
      FLOOR_NAME_MAX,
      `Floor name must be under ${FLOOR_NAME_MAX} characters`,
    )
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: 'Enter a valid floor name',
    }),

  // Floor number comes from a number input as a string, so we validate the string
  number: z.string().superRefine((val, ctx) => {
    const text = val.trim()
    if (!text) {
      ctx.addIssue({ code: 'custom', message: 'Floor number is required' })
      return
    }
    // Digits only (blocks decimals, negatives and values like 1e3)
    if (!/^\d+$/.test(text)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a whole number (0 or more)',
      })
      return
    }
    if (Number(text) > FLOOR_MAX_NUMBER) {
      ctx.addIssue({
        code: 'custom',
        message: `Floor number cannot be more than ${FLOOR_MAX_NUMBER}`,
      })
    }
  }),
})

export type AddFloorFormValues = z.infer<typeof addFloorSchema>