import { z } from 'zod'

// Max upload size for the supporting document (in MB)
export const COMPLIANCE_MAX_FILE_MB = 10

// Allowed document extensions for the upload
export const COMPLIANCE_ALLOWED_FILE_EXT = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg', 'webp',
]

// Must contain at least one letter or digit (blocks names like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Main form schema
export const complianceRecordSchema = z.object({
  recordName: z
    .string()
    .trim()
    .min(1, 'Record name is required')
    .min(3, 'Record name must be at least 3 characters')
    .max(80, 'Record name must be under 80 characters')
    .refine((val) => HAS_TEXT_RE.test(val), {
      message: 'Enter a valid record name',
    }),

  category: z.string().min(1, 'Select a compliance category'),

  // Optional fields
  person: z.string(),
  status: z.string(),

  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .min(5, 'Description must be at least 5 characters')
    .max(500, 'Description must be under 500 characters'),

  needsDocument: z.boolean(),
  linkedDocument: z.string(),
})

export type ComplianceRecordFormValues = z.infer<typeof complianceRecordSchema>

// File check (returns an error message, or null if the file is fine)
export function validateComplianceFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!COMPLIANCE_ALLOWED_FILE_EXT.includes(ext)) {
    return 'Only PDF, DOC, DOCX, XLS, XLSX or image files are allowed'
  }
  if (file.size === 0) return 'This file is empty'
  if (file.size > COMPLIANCE_MAX_FILE_MB * 1024 * 1024) {
    return `File must be under ${COMPLIANCE_MAX_FILE_MB} MB`
  }
  return null
}