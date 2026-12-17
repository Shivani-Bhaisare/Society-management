import { z } from 'zod'

// Max upload size for the amenity image (in MB)
export const AMENITY_MAX_IMAGE_MB = 5

// Allowed image types for the upload
export const AMENITY_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

// Max capacity allowed
export const AMENITY_MAX_CAPACITY = 10000

// 24-hour time format (HH:mm), same as the time input value
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

// Main form schema
export const amenitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Amenity name is required')
      .min(3, 'Name must be at least 3 characters')
      .max(50, 'Name must be under 50 characters'),

    category: z.string().min(1, 'Select a category'),

    location: z
      .string()
      .trim()
      .min(1, 'Location is required')
      .min(2, 'Location must be at least 2 characters')
      .max(80, 'Location must be under 80 characters'),

    // Capacity comes from a number input as a string, so we validate the string
    capacity: z.string().superRefine((val, ctx) => {
      const text = val.trim()
      if (!text) {
        ctx.addIssue({ code: 'custom', message: 'Capacity is required' })
        return
      }
      if (!/^\d+$/.test(text)) {
        ctx.addIssue({ code: 'custom', message: 'Enter a whole number only' })
        return
      }
      const n = Number(text)
      if (n <= 0) {
        ctx.addIssue({ code: 'custom', message: 'Capacity must be greater than 0' })
      } else if (n > AMENITY_MAX_CAPACITY) {
        ctx.addIssue({
          code: 'custom',
          message: `Capacity cannot be more than ${AMENITY_MAX_CAPACITY}`,
        })
      }
    }),

    openingTime: z
      .string()
      .min(1, 'Opening time is required')
      .regex(TIME_RE, 'Enter a valid time'),

    closingTime: z
      .string()
      .min(1, 'Closing time is required')
      .regex(TIME_RE, 'Enter a valid time'),

    availability: z.string().min(1, 'Select availability status'),

    booking: z.string().min(1, 'Select booking status'),

    // Optional, but limited in length
    description: z
      .string()
      .trim()
      .max(300, 'Description must be under 300 characters'),
  })
  // Closing time must be after opening time
  .superRefine((d, ctx) => {
    if (
      TIME_RE.test(d.openingTime) &&
      TIME_RE.test(d.closingTime) &&
      d.closingTime <= d.openingTime
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['closingTime'],
        message: 'Closing time must be after opening time',
      })
    }
  })

export type AmenityFormValues = z.infer<typeof amenitySchema>

// Image check (returns an error message, or null if the image is fine)
export function validateAmenityImage(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'Only image files are allowed'
  if (!AMENITY_ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Only JPG, PNG, WEBP or GIF images are allowed'
  }
  if (file.size === 0) return 'This image is empty'
  if (file.size > AMENITY_MAX_IMAGE_MB * 1024 * 1024) {
    return `Image must be under ${AMENITY_MAX_IMAGE_MB}MB`
  }
  return null
}