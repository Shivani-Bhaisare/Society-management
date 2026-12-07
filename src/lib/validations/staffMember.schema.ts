import { z } from 'zod'

/* ---------- Helpers ---------- */

// Indian mobile: optional +91, then 10 digits starting with 6-9
const PHONE_RE = /^(\+91)?[6-9]\d{9}$/

// Remove spaces and dashes before checking the number
export const cleanStaffPhone = (v: string) => v.replace(/[\s-]/g, '')

const todayISO = () => new Date().toISOString().split('T')[0]

// Age in full years from a YYYY-MM-DD string
const ageFrom = (iso: string) => {
  const dob = new Date(iso)
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const m = now.getMonth() - dob.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--
  return age
}

const phoneField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => PHONE_RE.test(cleanStaffPhone(v)), 'Enter a valid 10-digit mobile number')

/* ---------- Schema ---------- */

export const staffMemberSchema = z.object({
  // Personal information
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .min(3, 'Name must be at least 3 characters')
    .max(60, 'Name must be under 60 characters')
    .regex(/^[A-Za-z\s.'-]+$/, 'Name can only contain letters'),
  dob: z
    .string()
    .min(1, 'Date of birth is required')
    .refine((v) => !v || v < todayISO(), 'Date of birth must be in the past')
    .refine((v) => !v || ageFrom(v) >= 18, 'Staff must be at least 18 years old'),
  gender: z.string().min(1, 'Please select a gender'),
  mobile: phoneField('Mobile number'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  address: z.string().trim().max(250, 'Address must be under 250 characters'),

  // Employee information
  staffId: z
    .string()
    .trim()
    .min(1, 'Staff ID is required')
    .regex(/^ST-\d{3,}$/i, 'Use the format ST-049'),
  department: z.string().min(1, 'Please select a department'),
  designation: z
    .string()
    .trim()
    .min(1, 'Designation is required')
    .min(2, 'Designation is too short'),
  joiningDate: z.string().min(1, 'Joining date is required'),
  employmentType: z.string().min(1, 'Please select employment type'),
  employmentStatus: z.string().min(1, 'Please select employment status'),

  // Emergency contact
  contactName: z
    .string()
    .trim()
    .min(1, 'Contact person name is required')
    .min(3, 'Name must be at least 3 characters')
    .regex(/^[A-Za-z\s.'-]+$/, 'Name can only contain letters'),
  relationship: z.string().min(1, 'Please select a relationship'),
  emergencyNumber: phoneField('Emergency contact number'),
})

export type StaffMemberFormValues = z.infer<typeof staffMemberSchema>