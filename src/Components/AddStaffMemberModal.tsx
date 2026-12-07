'use client'

import { useEffect, useRef, useState } from 'react'
import type {
  ElementType,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ChevronDown, CalendarDays, UserPlus, User, UserRound, Phone, PhoneCall, Mail,
  MapPin, Hash, Building2, BadgeCheck, Clock, Activity, Users, Briefcase, HeartPulse,
  UploadCloud, Trash2, Save,
} from 'lucide-react'
import { staffMemberSchema, cleanStaffPhone } from '@/lib/validations/staffMember.schema'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const EXISTING_STAFF_IDS = ['ST-045', 'ST-046', 'ST-047', 'ST-048']
const GENDERS = ['Male', 'Female', 'Other']
const DEPARTMENTS = ['Security', 'Housekeeping', 'Maintenance', 'Electrical', 'Plumbing', 'Gardening', 'Administration']
const DESIGNATIONS = ['Security Guard', 'Security Supervisor', 'Housekeeping Staff', 'Electrician', 'Plumber', 'Gardener', 'Lift Operator', 'Office Assistant']
const EMPLOYMENT_TYPES = ['Full Time', 'Part Time', 'Contract', 'Temporary']
const EMPLOYMENT_STATUSES = ['Active', 'On Leave', 'Inactive']
const RELATIONSHIPS = ['Parent', 'Spouse', 'Sibling', 'Child', 'Friend', 'Other']

const MAX_PHOTO_MB = 2

// Suggest the next sequential ID as a placeholder (e.g. ST-049)
const nextStaffId = () => {
  const max = EXISTING_STAFF_IDS.reduce((m, id) => Math.max(m, Number(id.split('-')[1]) || 0), 0)
  return `ST-${String(max + 1).padStart(3, '0')}`
}

export type StaffMemberPayload = {
  id: number
  photo: File | null
  fullName: string
  dob: string
  gender: string
  mobile: string
  email: string
  address: string
  staffId: string
  department: string
  designation: string
  joiningDate: string
  employmentType: string
  employmentStatus: string
  contactName: string
  relationship: string
  emergencyNumber: string
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

const toISO = (d: Date) => d.toISOString().split('T')[0]

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

function Field({
  label, hint, error, className = '', children,
}: {
  label: string
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

function IconInput({
  icon: Icon, error, ...props
}: { icon: ElementType; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: ElementType
  placeholder?: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

function DateInput({
  value, onChange, error, max,
}: { value: string; onChange: (v: string) => void; error?: boolean; max?: string }) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        value={value}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(true, error)} scheme-dark ${value ? '' : 'text-slate-500'}`}
      />
    </div>
  )
}

function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: ElementType; title: string; sub: string; first?: boolean }) {
  return (
    <div
      className={`mb-3 flex items-center gap-2.5 ${
        first ? '' : 'mt-5 border-t border-[#272D39] pt-4'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function AddStaffMemberModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: StaffMemberPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave,
}: {
  onClose: () => void
  onSave?: (data: StaffMemberPayload) => void
}) {
  // Personal information
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoUrl, setPhotoUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [fullName, setFullName] = useState('')
  const [dob, setDob] = useState('')
  const [gender, setGender] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')

  // Employee information
  const [staffId, setStaffId] = useState('')
  const [department, setDepartment] = useState('')
  const [designation, setDesignation] = useState('')
  const [joiningDate, setJoiningDate] = useState('')
  const [employmentType, setEmploymentType] = useState('')
  const [employmentStatus, setEmploymentStatus] = useState('')

  // Emergency contact
  const [contactName, setContactName] = useState('')
  const [relationship, setRelationship] = useState('')
  const [emergencyNumber, setEmergencyNumber] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)
  const suggestedId = nextStaffId()

  // Lock background page scroll while the drawer is open + close on Esc
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.overflow
    const prevBody = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prevHtml
      body.style.overflow = prevBody
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // Free the preview URL when the photo changes or the drawer closes
  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl)
    }
  }, [photoUrl])

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* Profile photo */
  function pickPhoto(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    const okType = /\.(jpe?g|png)$/i.test(f.name)
    const okSize = f.size <= MAX_PHOTO_MB * 1024 * 1024
    if (!okType || !okSize) {
      setPhotoError(`Only JPG or PNG up to ${MAX_PHOTO_MB} MB is allowed`)
      return
    }
    setPhotoError('')
    setPhoto(f)
    setPhotoUrl(URL.createObjectURL(f))
  }

  function removePhoto() {
    setPhoto(null)
    setPhotoUrl('')
    setPhotoError('')
  }

  // Validation runs through the zod schema, plus duplicate checks
  function validate() {
    const result = staffMemberSchema.safeParse({
      fullName, dob, gender, mobile, email, address,
      staffId, department, designation, joiningDate, employmentType, employmentStatus,
      contactName, relationship, emergencyNumber,
    })

    const err: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0])
        if (!err[key]) err[key] = issue.message
      }
    }

    // Block duplicate staff IDs
    if (!err.staffId && EXISTING_STAFF_IDS.includes(staffId.trim().toUpperCase())) {
      err.staffId = 'This Staff ID already exists'
    }

    // Joining date cannot be before date of birth
    if (!err.joiningDate && dob && joiningDate && joiningDate <= dob) {
      err.joiningDate = 'Joining date must be after date of birth'
    }

    // Emergency number should be different from the staff's own number
    if (
      !err.emergencyNumber && mobile && emergencyNumber &&
      cleanStaffPhone(mobile).slice(-10) === cleanStaffPhone(emergencyNumber).slice(-10)
    ) {
      err.emergencyNumber = 'Use a number different from the staff mobile'
    }

    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: call the API here
    onSave?.({
      id: Date.now(),
      photo,
      fullName: fullName.trim(),
      dob,
      gender,
      mobile: mobile.trim(),
      email: email.trim(),
      address: address.trim(),
      staffId: staffId.trim().toUpperCase(),
      department,
      designation: designation.trim(),
      joiningDate,
      employmentType,
      employmentStatus,
      contactName: contactName.trim(),
      relationship,
      emergencyNumber: emergencyNumber.trim(),
    })
    onClose()
  }

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-l-2xl border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <UserPlus className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Add New Staff Member</h2>
              <p className="text-[10px] text-slate-400">
                Create a verified employee profile in the SocietyOS workforce directory
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Personal Information */}
            <SectionHead first icon={UserRound} title="Personal Information" sub="Photo, name, contact and address" />

            {/* Profile photo card */}
            <div className="mb-3 rounded-md border border-[#272D39] bg-[#0B0E14] p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#272D39] bg-[#6C63FF]/15 text-[#A29CFF]">
                    {photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoUrl} alt="Staff photo" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-white">
                      Staff ID - <span className="text-slate-300">{staffId.trim().toUpperCase() || '—'}</span>
                    </p>
                    <p className="truncate text-[11px] font-semibold text-white">
                      Staff Name - <span className="text-slate-300">{fullName.trim() || '—'}</span>
                    </p>
                    <p className="mt-0.5 text-[9px] text-slate-500">JPG or PNG, square works best</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {photo && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      aria-label="Remove photo"
                      className="cursor-pointer rounded-md border border-[#272D39] p-1.5 text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex cursor-pointer items-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-3 py-1.5 text-[10px] font-semibold text-white hover:opacity-90"
                  >
                    <UploadCloud className="h-3 w-3" />
                    {photo ? 'Change Photo' : 'Upload Profile'}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      pickPhoto(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </div>
              </div>
              {photoError && <p className="mt-2 text-[9px] text-red-400">{photoError}</p>}
            </div>

            <Field label="Full Name" error={errors.fullName}>
              <IconInput
                icon={User}
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); clearErr('fullName') }}
                error={!!errors.fullName}
                placeholder="e.g. Ramesh Kumar"
              />
            </Field>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Date of Birth" error={errors.dob}>
                <DateInput
                  value={dob}
                  max={toISO(new Date())}
                  onChange={(v) => { setDob(v); clearErr('dob') }}
                  error={!!errors.dob}
                />
              </Field>

              <Field label="Gender" error={errors.gender}>
                <IconSelect
                  icon={Users}
                  value={gender}
                  onChange={(e) => { setGender(e.target.value); clearErr('gender') }}
                  error={!!errors.gender}
                  placeholder="Select a gender"
                  options={GENDERS}
                />
              </Field>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Mobile Number" error={errors.mobile}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={mobile}
                  onChange={(e) => { setMobile(e.target.value.replace(/[^\d+\s-]/g, '')); clearErr('mobile') }}
                  error={!!errors.mobile}
                  placeholder="+91 98765 43210"
                />
              </Field>

              <Field label="Email" error={errors.email}>
                <IconInput
                  icon={Mail}
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearErr('email') }}
                  error={!!errors.email}
                  placeholder="example@gmail.com"
                />
              </Field>
            </div>

            <Field label="Address" hint="Optional" error={errors.address} className="mt-3">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                <textarea
                  rows={3}
                  maxLength={250}
                  value={address}
                  onChange={(e) => { setAddress(e.target.value); clearErr('address') }}
                  placeholder="Flat / House No, Street, Locality, City, PIN"
                  className={`${inputCls(true, !!errors.address)} resize-none ${noScrollbar}`}
                />
              </div>
            </Field>

            {/* Section 2: Employee Information */}
            <SectionHead
              icon={Briefcase}
              title="Employee Information"
              sub="System-generated sequential ID (duplicate IDs blocked)"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Staff ID" error={errors.staffId}>
                <IconInput
                  icon={Hash}
                  value={staffId}
                  onChange={(e) => { setStaffId(e.target.value.toUpperCase()); clearErr('staffId') }}
                  error={!!errors.staffId}
                  placeholder={`e.g. ${suggestedId}`}
                />
              </Field>

              <Field label="Department" error={errors.department}>
                <IconSelect
                  icon={Building2}
                  value={department}
                  onChange={(e) => { setDepartment(e.target.value); clearErr('department') }}
                  error={!!errors.department}
                  placeholder="Select department"
                  options={DEPARTMENTS}
                />
              </Field>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Designation" error={errors.designation}>
                {/* Datalist lets the user pick a suggestion or type their own */}
                <IconInput
                  icon={BadgeCheck}
                  list="staff-member-designations"
                  value={designation}
                  onChange={(e) => { setDesignation(e.target.value); clearErr('designation') }}
                  error={!!errors.designation}
                  placeholder="Select or enter designation"
                />
                <datalist id="staff-member-designations">
                  {DESIGNATIONS.map((d) => <option key={d} value={d} />)}
                </datalist>
              </Field>

              <Field label="Joining Date" error={errors.joiningDate}>
                <DateInput
                  value={joiningDate}
                  onChange={(v) => { setJoiningDate(v); clearErr('joiningDate') }}
                  error={!!errors.joiningDate}
                />
              </Field>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Employment Type" error={errors.employmentType}>
                <IconSelect
                  icon={Clock}
                  value={employmentType}
                  onChange={(e) => { setEmploymentType(e.target.value); clearErr('employmentType') }}
                  error={!!errors.employmentType}
                  placeholder="Select employment type"
                  options={EMPLOYMENT_TYPES}
                />
              </Field>

              <Field label="Employment Status" error={errors.employmentStatus}>
                <IconSelect
                  icon={Activity}
                  value={employmentStatus}
                  onChange={(e) => { setEmploymentStatus(e.target.value); clearErr('employmentStatus') }}
                  error={!!errors.employmentStatus}
                  placeholder="Select status"
                  options={EMPLOYMENT_STATUSES}
                />
              </Field>
            </div>

            {/* Section 3: Emergency Contact */}
            <SectionHead icon={HeartPulse} title="Emergency Contact" sub="Who to call in case of an emergency" />

            <Field label="Contact Person Name" error={errors.contactName}>
              <IconInput
                icon={User}
                value={contactName}
                onChange={(e) => { setContactName(e.target.value); clearErr('contactName') }}
                error={!!errors.contactName}
                placeholder="Contact person name"
              />
            </Field>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Relationship" error={errors.relationship}>
                <IconSelect
                  icon={Users}
                  value={relationship}
                  onChange={(e) => { setRelationship(e.target.value); clearErr('relationship') }}
                  error={!!errors.relationship}
                  placeholder="Select relationship"
                  options={RELATIONSHIPS}
                />
              </Field>

              <Field label="Emergency Contact Number" error={errors.emergencyNumber}>
                <IconInput
                  icon={PhoneCall}
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={emergencyNumber}
                  onChange={(e) => {
                    setEmergencyNumber(e.target.value.replace(/[^\d+\s-]/g, ''))
                    clearErr('emergencyNumber')
                  }}
                  error={!!errors.emergencyNumber}
                  placeholder="+91 98765 43210"
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-[#272D39] p-3.5 sm:flex sm:flex-wrap sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5"
          >
            <Save className="h-3 w-3" /> Save Staff
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}