import { z } from 'zod'

// Length limits
export const SOCIETY_NAME_MIN = 3
export const SOCIETY_NAME_MAX = 100
export const SOCIETY_REASON_MIN = 5
export const SOCIETY_REASON_MAX = 500

// Allowed status values
export const SOCIETY_STATUSES = ['Active', 'Inactive', 'Suspended'] as const

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Main form schema
export const updateSocietySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Society name is required')
      .min(
        SOCIETY_NAME_MIN,
        `Society name must be at least ${SOCIETY_NAME_MIN} characters`,
      )
      .max(
        SOCIETY_NAME_MAX,
        `Society name must be under ${SOCIETY_NAME_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid society name',
      }),

    currentStatus: z.enum(SOCIETY_STATUSES, {
      message: 'Select the current status',
    }),

    newStatus: z.enum(SOCIETY_STATUSES, {
      message: 'Select the new status',
    }),

    effectiveDate: z
      .string()
      .min(1, 'Effective date is required')
      .regex(DATE_RE, 'Enter a valid effective date'),

    reason: z
      .string()
      .trim()
      .min(1, 'Reason for status change is required')
      .min(
        SOCIETY_REASON_MIN,
        `Reason must be at least ${SOCIETY_REASON_MIN} characters`,
      )
      .max(
        SOCIETY_REASON_MAX,
        `Reason must be under ${SOCIETY_REASON_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid reason',
      }),
  })
  // New status must be different from the current status
  .superRefine((d, ctx) => {
    if (d.currentStatus === d.newStatus) {
      ctx.addIssue({
        code: 'custom',
        path: ['newStatus'],
        message: 'New status must be different from the current status',
      })
    }
  })

export type UpdateSocietyFormValues = z.infer<typeof updateSocietySchema>