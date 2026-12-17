// File: src/lib/validations/addExpense.schema.ts
import { z } from 'zod'

// Length limits
export const EXPENSE_VENDOR_MIN = 2
export const EXPENSE_VENDOR_MAX = 80
export const EXPENSE_REQUESTER_MIN = 2
export const EXPENSE_REQUESTER_MAX = 50

// Max expense amount allowed (in rupees)
export const EXPENSE_MAX_AMOUNT = 100000000

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Requester name: letters (any language), spaces, dot, apostrophe and hyphen only
const NAME_RE = /^\p{L}[\p{L}\s.'-]*$/u

// Main form schema
export const addExpenseSchema = z.object({
  vendor: z
    .string()
    .trim()
    .min(1, 'Vendor / description is required')
    .min(
      EXPENSE_VENDOR_MIN,
      `Vendor must be at least ${EXPENSE_VENDOR_MIN} characters`,
    )
    .max(
      EXPENSE_VENDOR_MAX,
      `Vendor must be under ${EXPENSE_VENDOR_MAX} characters`,
    )
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: 'Enter a valid vendor name',
    }),

  category: z.string().min(1, 'Select a category'),

  // Amount comes from a text input, so we validate the string
  amount: z.string().superRefine((val, ctx) => {
    const text = val.trim()
    if (!text) {
      ctx.addIssue({ code: 'custom', message: 'Amount is required' })
      return
    }
    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid amount (max 2 decimals)',
      })
      return
    }
    const n = Number(text)
    if (n <= 0) {
      ctx.addIssue({ code: 'custom', message: 'Amount must be greater than 0' })
    } else if (n > EXPENSE_MAX_AMOUNT) {
      ctx.addIssue({ code: 'custom', message: 'Amount is too large' })
    }
  }),

  requestedBy: z
    .string()
    .trim()
    .min(1, 'Requested by is required')
    .min(
      EXPENSE_REQUESTER_MIN,
      `Name must be at least ${EXPENSE_REQUESTER_MIN} characters`,
    )
    .max(
      EXPENSE_REQUESTER_MAX,
      `Name must be under ${EXPENSE_REQUESTER_MAX} characters`,
    )
    .regex(NAME_RE, 'Name can only contain letters and spaces'),
})

export type AddExpenseFormValues = z.infer<typeof addExpenseSchema>