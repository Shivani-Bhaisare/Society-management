import { z } from 'zod'

// Length limits
export const EMERGENCY_LOG_REPORTER_MIN = 2
export const EMERGENCY_LOG_REPORTER_MAX = 80
export const EMERGENCY_LOG_NOTES_MIN = 5
export const EMERGENCY_LOG_NOTES_MAX = 500

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Main form schema
export const emergencyLogSchema = z.object({
  type: z.string().min(1, 'Select an emergency type'),

  team: z.string().min(1, 'Select an assigned team'),

  // Location was optional before, so it stays optional
  location: z.string(),

  // Reported by can be a name, flat number or security desk, so numbers are allowed
  reportedBy: z
    .string()
    .trim()
    .min(1, 'Reported by is required')
    .min(
      EMERGENCY_LOG_REPORTER_MIN,
      `Reported by must be at least ${EMERGENCY_LOG_REPORTER_MIN} characters`,
    )
    .max(
      EMERGENCY_LOG_REPORTER_MAX,
      `Reported by must be under ${EMERGENCY_LOG_REPORTER_MAX} characters`,
    )
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: 'Enter a valid name or flat number',
    }),

  // Optional: empty is fine, but if filled it must be proper text
  notes: z
    .string()
    .trim()
    .max(
      EMERGENCY_LOG_NOTES_MAX,
      `Notes must be under ${EMERGENCY_LOG_NOTES_MAX} characters`,
    )
    .refine((val) => val === '' || HAS_TEXT_RE.test(val), {
      message: 'Enter valid notes',
    })
    .refine((val) => val === '' || val.length >= EMERGENCY_LOG_NOTES_MIN, {
      message: `Notes must be at least ${EMERGENCY_LOG_NOTES_MIN} characters`,
    }),
})

export type EmergencyLogFormValues = z.infer<typeof emergencyLogSchema>