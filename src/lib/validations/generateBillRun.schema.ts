// File: src/lib/validations/generateBillRun.schema.ts
import { z } from 'zod'

// Length limits
export const BILL_DESC_MIN = 5
export const BILL_DESC_MAX = 200

// Max amount allowed per invoice (in rupees)
export const BILL_MAX_AMOUNT = 1000000

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Money format: digits with up to 2 decimals (e.g. 1200 or 1200.50)
const MONEY_RE = /^\d+(\.\d{1,2})?$/

// Money text field: "required" decides if an empty value is allowed
const moneyField = (opts: { required: boolean; requiredMsg: string; label: string }) =>
  z.string().superRefine((val, ctx) => {
    const text = val.trim()
    if (!text) {
      if (opts.required) {
        ctx.addIssue({ code: 'custom', message: opts.requiredMsg })
      }
      return
    }
    if (!MONEY_RE.test(text)) {
      ctx.addIssue({
        code: 'custom',
        message: `Enter a valid ${opts.label} (max 2 decimals)`,
      })
      return
    }
    const n = Number(text)
    if (opts.required && n <= 0) {
      ctx.addIssue({
        code: 'custom',
        message: `${opts.label[0].toUpperCase()}${opts.label.slice(1)} must be greater than 0`,
      })
    } else if (n > BILL_MAX_AMOUNT) {
      ctx.addIssue({
        code: 'custom',
        message: `Amount cannot be more than ₹${BILL_MAX_AMOUNT.toLocaleString('en-IN')}`,
      })
    }
  })

// Main form schema
export const generateBillRunSchema = z
  .object({
    period: z.string().min(1, 'Select a billing period'),

    scope: z.enum(['all', 'towers', 'units']),

    baseCharge: moneyField({
      required: true,
      requiredMsg: 'Enter a base maintenance charge',
      label: 'base charge',
    }),

    // Optional
    additionalCharge: moneyField({
      required: false,
      requiredMsg: '',
      label: 'additional charge',
    }),

    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .min(
        BILL_DESC_MIN,
        `Description must be at least ${BILL_DESC_MIN} characters`,
      )
      .max(
        BILL_DESC_MAX,
        `Description must be under ${BILL_DESC_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid description',
      }),

    dueDate: z
      .string()
      .min(1, 'Select a due date')
      .regex(DATE_RE, 'Enter a valid due date'),

    // Optional
    discount: moneyField({
      required: false,
      requiredMsg: '',
      label: 'discount',
    }),

    lateFee: z.boolean(),

    // Number of invoices in this run (not an input, used for the discount check)
    invoiceCount: z.number().int().min(1, 'No invoices to generate'),
  })
  // Discount cannot be more than the total billing amount
  .superRefine((d, ctx) => {
    const base = d.baseCharge.trim()
    const extra = d.additionalCharge.trim()
    const disc = d.discount.trim()
    if (!MONEY_RE.test(base) || !MONEY_RE.test(disc)) return
    if (extra && !MONEY_RE.test(extra)) return

    const total = (Number(base) + (extra ? Number(extra) : 0)) * d.invoiceCount
    if (Number(disc) > total) {
      ctx.addIssue({
        code: 'custom',
        path: ['discount'],
        message: 'Discount cannot be more than the total billing amount',
      })
    }
  })

export type GenerateBillRunFormValues = z.infer<typeof generateBillRunSchema>