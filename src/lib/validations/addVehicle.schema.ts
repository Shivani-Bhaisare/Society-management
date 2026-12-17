import { z } from 'zod'

// Length limits
export const VEHICLE_MAKE_MIN = 2
export const VEHICLE_MAKE_MAX = 30
export const VEHICLE_MODEL_MIN = 1
export const VEHICLE_MODEL_MAX = 30

// Max upload size for the registration certificate (in MB)
export const VEHICLE_MAX_FILE_MB = 10

// Allowed file extensions for the certificate
export const VEHICLE_ALLOWED_FILE_EXT = [
  'pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp',
]

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Must contain at least one letter or digit (blocks text like "---" or "...")
const HAS_TEXT_RE = /[\p{L}\d]/u

// Indian number plate (spaces and hyphens are ignored), e.g. MP07AB1234
const PLATE_RE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/
// Bharat series plate, e.g. 22BH1234AA
const BH_PLATE_RE = /^\d{2}BH\d{4}[A-Z]{1,2}$/
// Simple number for bicycle / other vehicles
const GENERIC_NUMBER_RE = /^[A-Z0-9]{3,15}$/

// Removes spaces and hyphens and makes the number uppercase
export function normalizeVehicleNumber(value: string) {
  return value.replace(/[\s-]/g, '').toUpperCase()
}

// Today's date in local time as yyyy-mm-dd (used for the "not in future" check)
function todayStr() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// Main form schema
export const addVehicleSchema = z
  .object({
    vehicleNumber: z.string(),

    // Optional
    vehicleType: z.string(),

    make: z
      .string()
      .trim()
      .min(1, 'Vehicle make is required')
      .min(
        VEHICLE_MAKE_MIN,
        `Vehicle make must be at least ${VEHICLE_MAKE_MIN} characters`,
      )
      .max(
        VEHICLE_MAKE_MAX,
        `Vehicle make must be under ${VEHICLE_MAKE_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid vehicle make',
      }),

    model: z
      .string()
      .trim()
      .min(1, 'Vehicle model is required')
      .max(
        VEHICLE_MODEL_MAX,
        `Vehicle model must be under ${VEHICLE_MODEL_MAX} characters`,
      )
      .refine((val) => HAS_TEXT_RE.test(val), {
        message: 'Enter a valid vehicle model',
      }),

    // Optional
    color: z.string(),

    // Registration date: required, valid format, and not in the future
    registrationDate: z
      .string()
      .min(1, 'Registration date is required')
      .regex(DATE_RE, 'Enter a valid registration date')
      .refine((val) => !DATE_RE.test(val) || val <= todayStr(), {
        message: 'Registration date cannot be in the future',
      }),

    tower: z.string().min(1, 'Select a tower / block'),
    unit: z.string().min(1, 'Select a unit / flat'),
    resident: z.string().min(1, 'Select a resident'),
  })
  // Vehicle number rules depend on the vehicle type
  .superRefine((d, ctx) => {
    const num = normalizeVehicleNumber(d.vehicleNumber)

    if (!num) {
      ctx.addIssue({
        code: 'custom',
        path: ['vehicleNumber'],
        message: 'Vehicle number is required',
      })
      return
    }

    const isMotor =
      d.vehicleType === 'Two Wheeler' || d.vehicleType === 'Four Wheeler'

    if (isMotor) {
      if (!PLATE_RE.test(num) && !BH_PLATE_RE.test(num)) {
        ctx.addIssue({
          code: 'custom',
          path: ['vehicleNumber'],
          message: 'Enter a valid vehicle number (e.g. MP07AB1234)',
        })
      }
    } else if (!GENERIC_NUMBER_RE.test(num)) {
      ctx.addIssue({
        code: 'custom',
        path: ['vehicleNumber'],
        message: 'Use 3 to 15 letters or numbers only',
      })
    }
  })

export type AddVehicleFormValues = z.infer<typeof addVehicleSchema>

// File check (returns an error message, or null if the file is fine)
export function validateVehicleFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!VEHICLE_ALLOWED_FILE_EXT.includes(ext)) {
    return 'Only PDF, DOC, DOCX or image files are allowed'
  }
  if (file.size === 0) return 'This file is empty'
  if (file.size > VEHICLE_MAX_FILE_MB * 1024 * 1024) {
    return `File must be under ${VEHICLE_MAX_FILE_MB} MB`
  }
  return null
}