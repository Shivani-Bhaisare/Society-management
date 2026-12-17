import { z } from 'zod'

// Length limits
export const UPLOAD_DOC_NAME_MIN = 3
export const UPLOAD_DOC_NAME_MAX = 100
export const UPLOAD_DOC_DESC_MIN = 5
export const UPLOAD_DOC_DESC_MAX = 500

// Allowed file types and max size for the uploaded document
export const UPLOAD_DOC_ALLOWED_FILES = /\.(pdf|docx?|xlsx?|jpe?g|png)$/i
export const UPLOAD_DOC_MAX_FILE_MB = 10

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Main form schema
export const uploadDocumentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Document name is required')
    .min(
      UPLOAD_DOC_NAME_MIN,
      `Document name must be at least ${UPLOAD_DOC_NAME_MIN} characters`,
    )
    .max(
      UPLOAD_DOC_NAME_MAX,
      `Document name must be under ${UPLOAD_DOC_NAME_MAX} characters`,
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
      UPLOAD_DOC_DESC_MAX,
      `Description must be under ${UPLOAD_DOC_DESC_MAX} characters`,
    )
    .refine((val) => val === '' || HAS_TEXT_RE.test(val), {
      message: 'Enter a valid description',
    })
    .refine((val) => val === '' || val.length >= UPLOAD_DOC_DESC_MIN, {
      message: `Description must be at least ${UPLOAD_DOC_DESC_MIN} characters`,
    }),
})

export type UploadDocumentFormValues = z.infer<typeof uploadDocumentSchema>

// File check (returns an error message, or null if the file is fine)
export function validateUploadDocumentFile(file: File): string | null {
  if (!UPLOAD_DOC_ALLOWED_FILES.test(file.name)) {
    return 'Only PDF, DOC, XLS, JPG, PNG files are allowed'
  }
  if (file.size === 0) return 'This file is empty'
  if (file.size > UPLOAD_DOC_MAX_FILE_MB * 1024 * 1024) {
    return `File size must be up to ${UPLOAD_DOC_MAX_FILE_MB} MB`
  }
  return null
}