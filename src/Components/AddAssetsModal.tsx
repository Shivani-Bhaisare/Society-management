// File: AddAssetsModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Boxes, Package, Tag, CalendarDays, MapPin, Save,
} from 'lucide-react'
import { assetSchema } from '@/lib/validations/assets.schema'

// Config

// TODO: fetch these from the API later
const CATEGORIES = [
  'Lift',
  'Generator',
  'Water Pump',
  'CCTV Camera',
  'Fire Safety',
  'STP Plant',
  'Other',
]

const WARRANTY_OPTIONS = [
  'No Warranty',
  '6 Months',
  '1 Year',
  '2 Years',
  '3 Years',
  '5 Years',
]

// Form value types
type AssetValues = {
  name: string
  category: string
  assetId: string
  installDate: string // date input value (yyyy-mm-dd)
  warranty: string
  location: string
  description: string
}

// Saved payload (same as before, so the page code does not change)
export type AddAssetPayload = {
  id: number
  name: string
  category: string
  assetId: string
  installationDate: string
  warranty: string
  location: string
  description: string
}

const INITIAL: AssetValues = {
  name: '',
  category: '',
  assetId: 'AST-00125',
  installDate: '',
  warranty: '1 Year',
  location: '',
  description: '',
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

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

// Section heading (icon + title + small subtitle)
function SectionHead({
  icon: Icon, title, sub, className = '',
}: {
  icon: React.ElementType
  title: string
  sub: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
        <p className="text-[9px] text-slate-400 sm:text-[11px]">{sub}</p>
      </div>
    </div>
  )
}

// Input with a small icon on the left
function IconInput({
  icon: Icon, error, ...props
}: { icon: React.ElementType; error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select with a chevron on the right (placeholder supported)
function Select({
  options, placeholder, error, ...props
}: {
  options: string[]
  placeholder?: string
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls(false, error)} cursor-pointer appearance-none pr-7 ${
          props.value === '' ? 'text-slate-500' : 'text-white'
        }`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-500">
            {placeholder}
          </option>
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

export default function AddAssetsModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AddAssetPayload) => void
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
  onSave?: (data: AddAssetPayload) => void
}) {
  const [v, setV] = useState<AssetValues>(INITIAL)
  const [errors, setErrors] = useState<Record<string, string>>({})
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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof AssetValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = assetSchema.safeParse(v)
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

  function save() {
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      id: Date.now(),
      name: v.name.trim(),
      category: v.category,
      assetId: v.assetId.trim(),
      installationDate: v.installDate,
      warranty: v.warranty,
      location: v.location.trim(),
      description: v.description.trim(),
    })
    onClose()
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    save()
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
              <Boxes className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Add Assets
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">New Assets</p>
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
            {/* Section: assets information */}
            <SectionHead
              icon={Package}
              title="Assets Information"
              sub="Name, category, dates and location"
            />

            {/* Asset name: full width */}
            <Field label="Asset Name" error={errors.name}>
              <IconInput
                icon={Package}
                {...bind('name')}
                error={!!errors.name}
                placeholder="e.g. Passenger Lift - Tower A"
              />
            </Field>

            {/* Category + Asset ID */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Asset Category" error={errors.category}>
                <Select
                  {...bind('category')}
                  options={CATEGORIES}
                  placeholder="Select Category (Ex: Lift)"
                  error={!!errors.category}
                />
              </Field>

              <Field label="Asset ID" error={errors.assetId}>
                <IconInput
                  icon={Tag}
                  {...bind('assetId')}
                  error={!!errors.assetId}
                  placeholder="AST-00125"
                />
              </Field>
            </div>

            {/* Installation date + Warranty expiry */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Installation Date" error={errors.installDate}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('installDate')}
                    className={`${inputCls(true, !!errors.installDate)} scheme-dark ${v.installDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="Warranty Expiry" error={errors.warranty}>
                <Select
                  {...bind('warranty')}
                  options={WARRANTY_OPTIONS}
                  error={!!errors.warranty}
                />
              </Field>
            </div>

            {/* Asset location: full width */}
            <div className="mt-3">
              <Field label="Asset Location" error={errors.location}>
                <IconInput
                  icon={MapPin}
                  {...bind('location')}
                  error={!!errors.location}
                  placeholder="e.g. Basement"
                />
              </Field>
            </div>

            {/* Detailed description: full width textarea */}
            <div className="mt-3">
              <Field label="Detailed Description" error={errors.description}>
                <textarea
                  {...bind('description')}
                  rows={4}
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                  placeholder="Add Optional Notes About This Asset."
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Assets
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}