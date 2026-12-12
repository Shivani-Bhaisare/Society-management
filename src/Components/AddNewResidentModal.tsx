// File: Components/AddNewResidentModal.tsx
'use client'

import { useEffect, useState } from 'react'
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
  X, ChevronDown, ChevronRight, UserPlus, User, Users, CalendarDays, Phone, Mail,
  Briefcase, UploadCloud, Trash2, ClipboardList,
} from 'lucide-react'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const GENDERS = ['Male', 'Female', 'Other']

export type NewResidentPayload = {
  id: number
  name: string
  gender: string
  dob: string // "YYYY-MM-DD"
  mobile: string
  email: string
  occupation: string
  photo: File | null
  draft: boolean // true when saved with "Save as Draft"
}

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Today as "YYYY-MM-DD" (a date of birth cannot be in the future)
const toISO = (d: Date) => d.toISOString().split('T')[0]

// Keep only digits
const digits = (v: string) => v.replace(/\D/g, '')

/* ---------- Styles (same as AddStaffModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input wrapper
function Field({
  label, error, className = '', children,
}: {
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Input with a small icon on the left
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

// Select with a small icon on the left and a chevron on the right (first option is blank)
function IconSelect({
  icon: Icon, options, error, ...props
}: {
  icon: ElementType
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7`}
      >
        <option value="" className="bg-[#10131A] text-slate-400" />
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Date input with a calendar icon on the left
function DateInput({
  error, value, ...props
}: { error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        value={value}
        {...props}
        className={`${inputCls(true, error)} scheme-dark ${value ? '' : 'text-slate-500'}`}
      />
    </div>
  )
}

// Section heading with a small icon
function SectionHead({
  icon: Icon, title, sub,
}: {
  icon: ElementType
  title: string
  sub: string
}) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddNewResidentModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  // Called with the form data when the form is saved
  onSave?: (data: NewResidentPayload) => void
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
  onSave?: (data: NewResidentPayload) => void
}) {
  // Basic information
  const [name, setName] = useState('')
  const [gender, setGender] = useState('')
  const [dob, setDob] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [occupation, setOccupation] = useState('')

  // Profile image
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [photoError, setPhotoError] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})

  const today = toISO(new Date())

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

  // Revoke the image preview URL on change / unmount
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* Image upload */
  function pickImage(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    const okType = /\.(png|jpe?g|webp)$/i.test(f.name)
    const okSize = f.size <= 5 * 1024 * 1024
    if (!okType || !okSize) {
      setPhotoError('Only PNG, JPG or WEBP images up to 5 MB are allowed')
      return
    }
    setPhotoError('')
    setPhoto(f)
    setPreview(URL.createObjectURL(f))
  }
  function removeImage() {
    setPhoto(null)
    setPreview('')
    setPhotoError('')
  }

  // Validate the form (a draft only needs the name)
  function validate(draft: boolean) {
    const err: Record<string, string> = {}
    if (!name.trim()) err.name = 'Name is required'
    if (!draft) {
      if (mobile && mobile.length !== 10) err.mobile = 'Enter a valid 10 digit mobile number'
      if (email && !/^\S+@\S+\.\S+$/.test(email)) err.email = 'Enter a valid email address'
      if (dob && dob > today) err.dob = 'Date of birth cannot be in the future'
    }
    setErrors(err)
    return Object.keys(err).length === 0
  }

  // Build the payload and send it to the parent
  function save(draft: boolean) {
    if (!validate(draft)) return
    // TODO: call the API here
    onSave?.({
      id: Date.now(),
      name: name.trim(),
      gender,
      dob,
      mobile,
      email: email.trim(),
      occupation: occupation.trim(),
      photo,
      draft,
    })
    onClose()
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    save(false)
  }

  return createPortal(
    // Dark backdrop, drawer slides in from the right. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      {/* Drawer: full width on mobile, max-w-md from sm screens */}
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
              <h2 className="text-sm font-bold text-white">Add New Resident</h2>
              <p className="text-[10px] text-slate-400">
                Create a verified resident record and connect it to a society unit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section: Basic Information */}
            <SectionHead
              icon={ClipboardList}
              title="Basic Information"
              sub="Enter the resident's personal and contact details."
            />

            {/* Photo card: round avatar on the left, Upload Image / Remove pill buttons pinned to the right */}
            <div className="mb-3">
              <div className="flex flex-nowrap items-center justify-between gap-2 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5">
                {/* Round avatar */}
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#272D39] bg-[#10131A]">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="Resident preview" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-5 w-5 text-slate-500" />
                  )}
                </div>

                {/* Buttons (always on the right side) */}
                <div className="flex shrink-0 items-center gap-2">
                  {/* Upload Image (gradient pill, label wraps a hidden file input) */}
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90 active:scale-95">
                    <UploadCloud className="h-3 w-3" /> {photo ? 'Change Image' : 'Upload Image'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      className="hidden"
                      onChange={(e) => {
                        pickImage(e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {/* Remove image (white pill with red text) */}
                  <button
                    type="button"
                    onClick={removeImage}
                    className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-red-500 transition hover:opacity-90 active:scale-95"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              </div>

              {/* Helper text / file info / error (below the card) */}
              <p className={`mt-1 truncate text-[9px] ${photoError ? 'text-red-400' : 'text-slate-500'}`}>
                {photoError ||
                  (photo
                    ? `${photo.name} • ${(photo.size / (1024 * 1024)).toFixed(1)} MB`
                    : 'PNG, JPG, WEBP (Max 5MB)')}
              </p>
            </div>

            {/* Form fields (all blank, no placeholders) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Name" error={errors.name}>
                <IconInput
                  icon={User}
                  value={name}
                  onChange={(e) => { setName(e.target.value); clearErr('name') }}
                  error={!!errors.name}
                />
              </Field>

              <Field label="Gender">
                <IconSelect
                  icon={Users}
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  options={GENDERS}
                />
              </Field>

              <Field label="Date Of Birth" error={errors.dob}>
                <DateInput
                  max={today}
                  value={dob}
                  onChange={(e) => { setDob(e.target.value); clearErr('dob') }}
                  error={!!errors.dob}
                />
              </Field>

              <Field label="Mobile Number" error={errors.mobile}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => { setMobile(digits(e.target.value)); clearErr('mobile') }}
                  error={!!errors.mobile}
                />
              </Field>

              <Field label="Email Address" error={errors.email}>
                <IconInput
                  icon={Mail}
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearErr('email') }}
                  error={!!errors.email}
                />
              </Field>

              <Field label="Occupation">
                <IconInput
                  icon={Briefcase}
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-[#272D39] p-3.5 sm:flex sm:flex-wrap sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={() => save(true)}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5"
          >
            Upload Image <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}