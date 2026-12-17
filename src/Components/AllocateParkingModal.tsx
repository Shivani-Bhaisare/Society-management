// File: AllocateParkingModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Car, Hash, Home, User, CalendarDays, ChevronDown, ClipboardList, CheckCircle2, Settings2,
} from 'lucide-react'
import { allocateParkingSchema } from '@/lib/validations/allocateParking.schema'

/* ---------- Config ---------- */

// Dropdown options (replace with API data later)
const AVAILABLE_SLOTS = ['P-A-001', 'P-A-002', 'P-A-003', 'P-A-004', 'P-A-005', 'P-A-006']
const FLATS = ['A-101', 'A-102', 'A-103', 'A-104']

// Residents linked to each flat (from Society Master)
const RESIDENTS_BY_FLAT: Record<string, string[]> = {
  'A-101': ['Ramesh Kumar (Owner)', 'Rahul Kumar (Tenant)'],
  'A-102': ['Amit Sharma (Owner)', 'Neha Sharma (Owner)'],
  'A-103': ['Priya Joshi (Owner)', 'Amit Shetty (Tenant)'],
  'A-104': ['Vikram Reddy (Owner)'],
}

// Registered vehicles linked to each flat (from Vehicle Master)
const VEHICLES_BY_FLAT: Record<string, string[]> = {
  'A-101': ['MP 40 SG 4455', 'MP 40 WH 4005'],
  'A-102': ['MP 40 AB 1472', 'MP 40 ZY 3485'],
  'A-103': ['MP 04 GS 4455', 'DL 50 AB 4458'],
  'A-104': ['MP 40 UX 0001'],
}

type AllocateValues = {
  slot: string
  flat: string
  resident: string
  vehicle: string
  date: string
  remarks: string
}

// Form starts blank
const INITIAL: AllocateValues = {
  slot: '', flat: '', resident: '', vehicle: '', date: '', remarks: '',
}

// Data sent to the page when the allocation is confirmed
export type AllocateParkingPayload = {
  id: number
  slot: string // parking slot id, e.g. "P-A-001"
  flat: string // flat / unit, e.g. "A-101"
  resident: string // owner / resident name
  vehicle: string // registered vehicle number
  date: string // allocated date (yyyy-mm-dd)
  remarks: string
}

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddParkingSlotModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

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
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Input with a small icon on the left
function IconInput({
  icon: Icon, error, className = '', ...props
}: { icon: React.ElementType; error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={`${inputCls(true, error)} ${className}`} />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, value, onChange, placeholder, options, error, disabled = false,
}: {
  icon: React.ElementType
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  placeholder: string
  options: string[]
  error?: boolean
  disabled?: boolean
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`${inputCls(true, error)} cursor-pointer appearance-none truncate pr-7! disabled:cursor-not-allowed disabled:opacity-60 ${value ? '' : 'text-slate-500'}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function AllocateParkingModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AllocateParkingPayload) => void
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
  onSave?: (data: AllocateParkingPayload) => void
}) {
  const [v, setV] = useState<AllocateValues>(INITIAL)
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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof AllocateValues) => ({
    value: v[k],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Changing the flat resets the resident and vehicle (they depend on the flat)
  const onFlatChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const flat = e.target.value
    setV((p) => ({ ...p, flat, resident: '', vehicle: '' }))
    setErrors((p) => ({ ...p, flat: '', resident: '', vehicle: '' }))
  }

  // Residents and vehicles of the selected flat
  const residents = v.flat ? RESIDENTS_BY_FLAT[v.flat] ?? [] : []
  const vehicles = v.flat ? VEHICLES_BY_FLAT[v.flat] ?? [] : []

  // Validate the form using the zod schema (everything except remarks is required)
  function validate() {
    const err: Record<string, string> = {}

    const result = allocateParkingSchema.safeParse(v)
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
      id: Date.now(),
      slot: v.slot,
      flat: v.flat,
      resident: v.resident,
      vehicle: v.vehicle,
      date: v.date,
      remarks: v.remarks.trim(),
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop. Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: full screen on mobile, 448px (max-w-md) from sm screens */}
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
              <Settings2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Allocate Parking</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Link a slot to a flat, its resident and a registered vehicle from the Vehicle Master.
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

        {/* Body */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ClipboardList className="h-3.5 w-3.5" />
              </span>
              <h3 className="min-w-0 text-xs font-bold sm:text-sm">Slot Information</h3>
            </div>

            <div className="flex flex-col gap-3">
              {/* Row 1: Parking Slot + Flat / Unit (2 columns from sm screens) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Parking Slot" error={errors.slot}>
                  <IconSelect
                    icon={Hash}
                    {...bind('slot')}
                    error={!!errors.slot}
                    placeholder="Select an available slot"
                    options={AVAILABLE_SLOTS}
                  />
                </Field>

                <Field label="Flat / Unit" error={errors.flat}>
                  <IconSelect
                    icon={Home}
                    value={v.flat}
                    onChange={onFlatChange}
                    error={!!errors.flat}
                    placeholder="Select flat from Society Master"
                    options={FLATS}
                  />
                </Field>
              </div>

              {/* Row 2: Owner / Resident + Registered Vehicle (enabled after a flat is selected) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Owner / Resident" error={errors.resident}>
                  <IconSelect
                    icon={User}
                    {...bind('resident')}
                    error={!!errors.resident}
                    disabled={!v.flat}
                    placeholder={v.flat ? 'Select owner / resident' : 'Select a Flat First'}
                    options={residents}
                  />
                </Field>

                <Field label="Registered Vehicle" error={errors.vehicle}>
                  <IconSelect
                    icon={Car}
                    {...bind('vehicle')}
                    error={!!errors.vehicle}
                    disabled={!v.flat}
                    placeholder={v.flat ? 'Select registered vehicle' : 'Select a Flat First'}
                    options={vehicles}
                  />
                </Field>
              </div>

              {/* Allocated Date (shows dd-mm-yyyy) */}
              <Field label="Allocated Date" error={errors.date}>
                <IconInput
                  icon={CalendarDays}
                  type="date"
                  {...bind('date')}
                  error={!!errors.date}
                  className={`cursor-pointer [color-scheme:dark] ${v.date ? '' : 'text-slate-500'}`}
                />
              </Field>

              {/* Remarks */}
              <Field label="Remarks (optional)" error={errors.remarks}>
                <textarea
                  rows={3}
                  maxLength={250}
                  {...bind('remarks')}
                  placeholder="e.g. Second Car. Approved by Committee"
                  className={`${inputCls(false, !!errors.remarks)} resize-none ${noScrollbar}`}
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
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <CheckCircle2 className="h-3 w-3" /> Confirm Allocated
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}