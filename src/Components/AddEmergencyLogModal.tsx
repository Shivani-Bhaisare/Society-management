'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Siren, TriangleAlert, Users, MapPin, User, NotebookPen,
} from 'lucide-react'
import { emergencyLogSchema } from '@/lib/validations/emergencyLog.schema'

// Config (dropdown options)

const EMERGENCY_TYPES = [
  'Medical', 'Fire', 'Security', 'Lift Rescue', 'Gas Leak',
  'Water Leakage', 'Power Failure', 'Other',
]

const TEAMS = [
  'Medical Volunteers', 'Fire Safety Team', 'Security Team',
  'Maintenance Team', 'Committee Members',
]

const LOCATIONS = [
  'Tower A - Floor 1', 'Tower A - Floor 2', 'Tower B - Floor 1',
  'Tower B - Floor 2', 'Tower C - Floor 1', 'Tower D - Floor 1',
  'Parking Area', 'Clubhouse', 'Main Gate',
]

// Form value types
type EmergencyValues = {
  type: string
  team: string
  location: string
  reportedBy: string
  notes: string
}

// All inputs start blank
const INITIAL: EmergencyValues = {
  type: '', team: '', location: '', reportedBy: '', notes: '',
}

export type AddEmergencyLogPayload = EmergencyValues & {
  id: number
}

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

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: React.ElementType
  placeholder?: string
  options: string[]
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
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

export default function AddEmergencyLogModal({
  open, onClose, onSave, locations = LOCATIONS,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AddEmergencyLogPayload) => void
  locations?: string[]
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} locations={locations} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, locations,
}: {
  onClose: () => void
  onSave?: (data: AddEmergencyLogPayload) => void
  locations: string[]
}) {
  const [v, setV] = useState<EmergencyValues>(INITIAL)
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
  const bind = (k: keyof EmergencyValues) => ({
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

    const result = emergencyLogSchema.safeParse(v)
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
      reportedBy: v.reportedBy.trim(),
      notes: v.notes.trim(),
      id: Date.now(),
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
              <Siren className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Log emergency</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Records an incident for tracking. This does not send any alerts.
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

        {/* Scrollable body (scrollbar hidden) */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Emergency type + Assigned team */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Emergency type" error={errors.type}>
                <IconSelect
                  icon={TriangleAlert}
                  {...bind('type')}
                  error={!!errors.type}
                  placeholder="Select Type"
                  options={EMERGENCY_TYPES}
                />
              </Field>
              <Field label="Assigned team" error={errors.team}>
                <IconSelect
                  icon={Users}
                  {...bind('team')}
                  error={!!errors.team}
                  placeholder="Select Team"
                  options={TEAMS}
                />
              </Field>
            </div>

            {/* Location: full width */}
            <div className="mt-3">
              <Field label="Location" error={errors.location}>
                <IconSelect
                  icon={MapPin}
                  {...bind('location')}
                  error={!!errors.location}
                  placeholder="Select Location"
                  options={locations}
                />
              </Field>
            </div>

            {/* Reported by: full width */}
            <div className="mt-3">
              <Field label="Reported by" error={errors.reportedBy}>
                <IconInput
                  icon={User}
                  {...bind('reportedBy')}
                  error={!!errors.reportedBy}
                  placeholder="Resident Name / Flat or Security Desk"
                />
              </Field>
            </div>

            {/* Notes: full width */}
            <div className="mt-3">
              <Field label="Notes" error={errors.notes}>
                <div className="relative">
                  <NotebookPen className="pointer-events-none absolute left-2.5 top-3 h-3 w-3 text-slate-500" />
                  <textarea
                    {...bind('notes')}
                    rows={4}
                    className={`${inputCls(true, !!errors.notes)} resize-none`}
                    placeholder="Notes"
                  />
                </div>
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
            <Siren className="h-3 w-3" /> Log Emergency
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}