// File: AddAmenityModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Building2, ImagePlus, UploadCloud, Trash2, Clock, Info,
} from 'lucide-react'
import {
  amenitySchema,
  validateAmenityImage,
  AMENITY_MAX_IMAGE_MB,
} from '@/lib/validations/amenity.schema'

// Config

const CATEGORIES = ['Social', 'Sports', 'Wellness', 'Recreation', 'Utility']

const AVAILABILITY = ['Available', 'Unavailable', 'Under Maintenance']

const BOOKING = ['Open for Booking', 'Approval Required', 'Closed']

// Form value types
type AmenityValues = {
  name: string
  category: string
  location: string
  capacity: string
  openingTime: string
  closingTime: string
  availability: string
  booking: string
  description: string
}

// All fields start blank
const INITIAL: AmenityValues = {
  name: '',
  category: '',
  location: '',
  capacity: '',
  openingTime: '',
  closingTime: '',
  availability: '',
  booking: '',
  description: '',
}

export type AmenityPayload = AmenityValues & {
  id: number
  image: File | null
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles (same as AddCommitteeMemberModal)
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  }`

// Label + input + error text wrapper
function Field({
  label, error, className = '', children,
}: {
  label: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Select with a placeholder option and a custom chevron on the right
function Select({
  options, placeholder, error, ...props
}: {
  options: string[]
  placeholder?: string
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls(error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
}

// Drawer wrapper (handles open / close animation)

export default function AddAmenityModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AmenityPayload) => void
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
  onSave?: (data: AmenityPayload) => void
}) {
  const [v, setV] = useState<AmenityValues>(INITIAL)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null)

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

  // Create / clean up the image preview URL
  useEffect(() => {
    if (!image) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof AmenityValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      // When opening time changes, the closing time error may no longer be valid, so clear both
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'openingTime' ? { closingTime: '' } : {}),
      }))
    },
  })

  // Validate and store the picked / dropped image (rules come from the schema file)
  function pickFile(file?: File | null) {
    if (!file) return
    const imageError = validateAmenityImage(file)
    if (imageError) {
      setErrors((p) => ({ ...p, image: imageError }))
      return
    }
    setErrors((p) => ({ ...p, image: '' }))
    setImage(file)
  }

  // Remove the selected image and clear its error
  function removeImage() {
    setImage(null)
    setErrors((p) => ({ ...p, image: '' }))
  }

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = amenitySchema.safeParse(v)
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    setErrors(err)

    // Scroll to the first field with an error
    if (Object.keys(err).length > 0) {
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      ...v,
      name: v.name.trim(),
      location: v.location.trim(),
      capacity: v.capacity.trim(),
      description: v.description.trim(),
      id: Date.now(),
      image,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: full screen on mobile, 448px (max-w-md) wide from sm screens.
          Slides in from the right in 0.4s */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md sm:rounded-l-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Building2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Amenity</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Facility details shown to residents when they book.</p>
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

        {/* Scrollable body (scrollbar hidden) */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Amenity name: full width */}
            <Field label="Amenity Name" error={errors.name}>
              <input
                {...bind('name')}
                className={inputCls(!!errors.name)}
                placeholder="Example Like Indoor Games"
              />
            </Field>

            {/* Category: full width */}
            <div className="mt-3">
              <Field label="Category" error={errors.category}>
                <Select
                  {...bind('category')}
                  error={!!errors.category}
                  placeholder="Select Category"
                  options={CATEGORIES}
                />
              </Field>
            </div>

            {/* Location: full width */}
            <div className="mt-3">
              <Field label="Location" error={errors.location}>
                <input
                  {...bind('location')}
                  className={inputCls(!!errors.location)}
                  placeholder="e.g. Clubhouse First Floor"
                />
              </Field>
            </div>

            {/* Maximum capacity: full width */}
            <div className="mt-3">
              <Field label="Maximum Capacity" error={errors.capacity}>
                <input
                  type="number"
                  min={1}
                  {...bind('capacity')}
                  className={inputCls(!!errors.capacity)}
                  placeholder="110"
                />
              </Field>
            </div>

            {/* Opening + Closing time */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Opening Time" error={errors.openingTime}>
                <div className="relative">
                  <input
                    type="time"
                    {...bind('openingTime')}
                    className={`${inputCls(!!errors.openingTime)} scheme-dark pr-8 ${v.openingTime ? '' : 'text-slate-500'}`}
                  />
                  <Clock className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>

              <Field label="Closing Time" error={errors.closingTime}>
                <div className="relative">
                  <input
                    type="time"
                    {...bind('closingTime')}
                    className={`${inputCls(!!errors.closingTime)} scheme-dark pr-8 ${v.closingTime ? '' : 'text-slate-500'}`}
                  />
                  <Clock className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>
            </div>

            {/* Availability + Booking status */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Availability Status" error={errors.availability}>
                <Select
                  {...bind('availability')}
                  error={!!errors.availability}
                  placeholder="Select Status"
                  options={AVAILABILITY}
                />
              </Field>

              <Field label="Booking Status" error={errors.booking}>
                <Select
                  {...bind('booking')}
                  error={!!errors.booking}
                  placeholder="Select Status"
                  options={BOOKING}
                />
              </Field>
            </div>

            {/* Description */}
            <div className="mt-3">
              <Field label="Description" error={errors.description}>
                <textarea
                  {...bind('description')}
                  rows={3}
                  className={`${inputCls(!!errors.description)} resize-none`}
                  placeholder="Any Notes"
                />
              </Field>
            </div>

            {/* Amenity image (drag & drop or browse) */}
            <div className="mt-3">
              <Field label="Amenity Image" error={errors.image}>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />

                {preview ? (
                  // Image preview with remove button
                  <div className="relative overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Amenity preview"
                      className="h-32 w-full object-cover sm:h-36"
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      aria-label="Remove image"
                      className="absolute right-2 top-2 cursor-pointer rounded-md bg-black/70 p-1.5 text-red-300 hover:bg-black/90"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  // Drop zone
                  <div
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragging(true)
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setDragging(false)
                      pickFile(e.dataTransfer.files?.[0])
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-6 text-center transition-colors sm:py-8 ${
                      errors.image
                        ? 'border-red-500/60 bg-[#0B0E14]'
                        : dragging
                          ? 'border-[#6C63FF] bg-[#6C63FF]/10'
                          : 'border-[#272D39] bg-[#0B0E14] hover:border-[#6C63FF]/60'
                    }`}
                  >
                    <UploadCloud className="h-4 w-4 text-slate-300" />
                    <p className="text-[10px] text-slate-300 sm:text-[11px]">
                      Drop a file here or{' '}
                      <span className="text-[#4DA3FF]">browse files</span>
                    </p>
                    <p className="flex items-center gap-1 text-[9px] text-slate-500 sm:text-[10px]">
                      <ImagePlus className="h-3 w-3" />
                      Image only, up to {AMENITY_MAX_IMAGE_MB}MB
                    </p>
                  </div>
                )}
              </Field>
            </div>

            {/* Info note */}
            <p className="mt-3 flex items-start gap-1.5 text-[9px] text-slate-500 sm:text-[10px]">
              <Info className="mt-px h-3 w-3 shrink-0" />
              Residents will see these details while booking this amenity.
            </p>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Save Amenity
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}