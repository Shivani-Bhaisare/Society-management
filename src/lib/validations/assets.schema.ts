import { z } from 'zod'

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Asset ID format, e.g. AST-00125
const ASSET_ID_RE = /^AST-\d{5}$/

// Today's date in local time as yyyy-mm-dd (used for the "not in future" check)
function todayStr() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// Main form schema
export const assetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Asset name is required')
    .min(3, 'Name must be at least 3 characters')
    .max(60, 'Name must be under 60 characters'),

  category: z.string().min(1, 'Please select a category'),

  assetId: z
    .string()
    .trim()
    .min(1, 'Asset ID is required')
    .regex(ASSET_ID_RE, 'Use the format AST-00125'),

  // Installation date: required, valid format, and not in the future
  installDate: z
    .string()
    .min(1, 'Installation date is required')
    .regex(DATE_RE, 'Enter a valid installation date')
    .refine((val) => !DATE_RE.test(val) || val <= todayStr(), {
      message: 'Installation date cannot be in the future',
    }),

  warranty: z.string().min(1, 'Please select a warranty option'),

  location: z
    .string()
    .trim()
    .min(1, 'Asset location is required')
    .min(2, 'Location must be at least 2 characters')
    .max(80, 'Location must be under 80 characters'),

  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(500, 'Description must be under 500 characters'),
})

export type AssetFormValues = z.infer<typeof assetSchema>