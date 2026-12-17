import { z } from 'zod'

// Length limits
export const SOCIETY_DOC_NAME_MIN = 3
export const SOCIETY_DOC_NAME_MAX = 100
export const SOCIETY_DOC_DESC_MAX = 300

// Max upload size for the document (in MB)
export const SOCIETY_DOC_MAX_MB = 10

// Allowed file types
const ALLOWED_FILES = /\.(pdf|docx?|xlsx?|jpe?g|png)$/i

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Today as YYYY-MM-DD (same as the modal, document date cannot be in the future)
const todayISO = () => new Date().toISOString().slice(0, 10)

// Optional date field: empty is fine, but if filled it must be a valid date
const optionalDate = (invalidMsg: string) =>
  z.string().refine((val) => val === '' || DATE_RE.test(val), {
    message: invalidMsg,
  })

// Main form schema
export const societyDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Document name is required')
      .min(
        SOCIETY_DOC_NAME_MIN,
        `Document name must be at least ${SOCIETY_DOC_NAME_MIN} characters`,
      )
      .max(
        SOCIETY_DOC_NAME_MAX,
        `Document name must be under ${SOCIETY_DOC_NAME_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid document name',
      }),

    category: z.string().min(1, 'Please select a category'),

    // Optional: empty is fine, but if filled it must be proper text
    description: z
      .string()
      .trim()
      .max(
        SOCIETY_DOC_DESC_MAX,
        `Description must be under ${SOCIETY_DOC_DESC_MAX} characters`,
      )
      .refine((val) => val === '' || HAS_TEXT_RE.test(val), {
        message: 'Enter a valid description',
      }),

    // Optional fields
    linkType: z.string(),
    linkedRecord: z.string(),

    documentDate: optionalDate('Enter a valid document date'),
    expiryDate: optionalDate('Enter a valid expiry date'),
  })
  .superRefine((d, ctx) => {
    const docOk = DATE_RE.test(d.documentDate)
    const expOk = DATE_RE.test(d.expiryDate)

    // Document date cannot be in the future
    if (docOk && d.documentDate > todayISO()) {
      ctx.addIssue({
        code: 'custom',
        path: ['documentDate'],
        message: 'Date cannot be in the future',
      })
    }

    // Expiry date cannot be before the document date (only when both are filled)
    if (docOk && expOk && d.expiryDate < d.documentDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['expiryDate'],
        message: 'Expiry date must be after the document date',
      })
    }
  })

export type SocietyDocumentFormValues = z.infer<typeof societyDocumentSchema>

// File check (returns an error message, or '' if the file is fine)
export function validateSocietyDocumentFile(f: File): string {
  if (!ALLOWED_FILES.test(f.name)) {
    return 'Only PDF, DOC, DOCX, XLS, XLSX, JPG or PNG files are allowed'
  }
  if (f.size === 0) return 'This file is empty'
  if (f.size > SOCIETY_DOC_MAX_MB * 1024 * 1024) {
    return `File size must be ${SOCIETY_DOC_MAX_MB}MB or less`
  }
  return ''
}