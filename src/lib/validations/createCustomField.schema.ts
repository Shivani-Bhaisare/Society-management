import { z } from 'zod'

// Length limits
export const CUSTOM_FIELD_NAME_MIN = 2
export const CUSTOM_FIELD_NAME_MAX = 60
export const CUSTOM_FIELD_PLACEHOLDER_MAX = 80
export const CUSTOM_FIELD_MAX_LENGTH_LIMIT = 5000
export const CUSTOM_FIELD_HELP_MAX = 250

// The generated key only keeps a-z and 0-9, so the name needs at least one of them
const HAS_KEY_CHAR_RE = /[A-Za-z0-9]/

// Main form schema
export const createCustomFieldSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Field name is required')
    .min(
      CUSTOM_FIELD_NAME_MIN,
      `Field name must be at least ${CUSTOM_FIELD_NAME_MIN} characters`,
    )
    .max(
      CUSTOM_FIELD_NAME_MAX,
      `Field name must be under ${CUSTOM_FIELD_NAME_MAX} characters`,
    )
    .refine((val) => HAS_KEY_CHAR_RE.test(val), {
      message: 'Field name must contain letters or numbers',
    }),

  entity: z.string().min(1, 'Please select an entity type'),

  fieldType: z.string().min(1, 'Please select a field type'),

  // Optional
  placeholder: z
    .string()
    .trim()
    .max(
      CUSTOM_FIELD_PLACEHOLDER_MAX,
      `Placeholder must be under ${CUSTOM_FIELD_PLACEHOLDER_MAX} characters`,
    ),

  // Optional: empty means "No Limit", but if filled it must be a valid number
  maxLength: z.string().superRefine((val, ctx) => {
    const text = val.trim()
    if (!text) return
    if (!/^\d+$/.test(text)) {
      ctx.addIssue({ code: 'custom', message: 'Enter a whole number only' })
      return
    }
    const n = Number(text)
    if (n < 1) {
      ctx.addIssue({ code: 'custom', message: 'Maximum length must be at least 1' })
    } else if (n > CUSTOM_FIELD_MAX_LENGTH_LIMIT) {
      ctx.addIssue({
        code: 'custom',
        message: `Maximum length cannot be more than ${CUSTOM_FIELD_MAX_LENGTH_LIMIT}`,
      })
    }
  }),

  // Optional
  helpText: z
    .string()
    .trim()
    .max(
      CUSTOM_FIELD_HELP_MAX,
      `Help text must be under ${CUSTOM_FIELD_HELP_MAX} characters`,
    ),
})

export type CreateCustomFieldFormValues = z.infer<typeof createCustomFieldSchema>