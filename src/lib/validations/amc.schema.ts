import { z } from 'zod'

// Max upload size for the contract document (in MB)
export const AMC_MAX_FILE_MB = 10

// Allowed document extensions for the upload
export const AMC_ALLOWED_FILE_EXT = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp']

// Max contract value allowed (in rupees)
export const AMC_MAX_CONTRACT_VALUE = 100000000

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Reusable date field rule
const dateField = (requiredMsg: string, invalidMsg: string) =>
  z.string().min(1, requiredMsg).regex(DATE_RE, invalidMsg)

// Main form schema
export const amcContractSchema = z
  .object({
    asset: z.string().min(1, 'Please select an asset'),
    vendor: z.string().min(1, 'Please select a service provider'),
    startDate: dateField('Contract start date is required', 'Enter a valid start date'),
    endDate: dateField('Contract end date is required', 'Enter a valid end date'),

    // Contract value comes from a text input, so we validate the string
    value: z.string().superRefine((val, ctx) => {
      const text = val.replace(/,/g, '').trim()
      if (!text) {
        ctx.addIssue({ code: 'custom', message: 'Contract value is required' })
        return
      }
      if (!/^\d+(\.\d{1,2})?$/.test(text)) {
        ctx.addIssue({ code: 'custom', message: 'Enter numbers only (max 2 decimals)' })
        return
      }
      const amount = Number(text)
      if (amount <= 0) {
        ctx.addIssue({ code: 'custom', message: 'Value must be greater than 0' })
      } else if (amount > AMC_MAX_CONTRACT_VALUE) {
        ctx.addIssue({ code: 'custom', message: 'Value is too large' })
      }
    }),

    reminder: z.string().min(1, 'Please select a renewal reminder'),
  })
  // End date must be after start date
  .superRefine((d, ctx) => {
    if (
      DATE_RE.test(d.startDate) &&
      DATE_RE.test(d.endDate) &&
      d.endDate <= d.startDate
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End must be after start',
      })
    }
  })

export type AmcContractValues = z.infer<typeof amcContractSchema>

// File check (returns an error message, or null if the file is fine)
export function validateAmcFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!AMC_ALLOWED_FILE_EXT.includes(ext)) {
    return 'Only PDF, DOC, DOCX or image files are allowed'
  }
  if (file.size === 0) return 'This file is empty'
  if (file.size > AMC_MAX_FILE_MB * 1024 * 1024) {
    return `File must be under ${AMC_MAX_FILE_MB} MB`
  }
  return null
}