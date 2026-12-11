'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, SlidersHorizontal, Users, DoorOpen, CircleCheck, CalendarDays,
  RotateCcw, Check, ListFilter,
} from 'lucide-react'

// Config (replace with API data later)

const DEFAULT_TYPES = [
  'Guest',
  'Delivery',
  'Vendor',
  'Cab / Taxi',
  'Service Staff',
  'Contractor',
]

const DEFAULT_GATES = [
  'Main Gate 1',
  'Main Gate 2',
  'Back Gate',
  'Service Gate',
]

const STATUSES = ['Approved', 'Pending', 'Rejected', 'Checked In', 'Checked Out']

// Filter value types ("" means "all", no filter on that field)
export type VisitorFilterValues = {
  type: string
  gate: string
  status: string
  fromDate: string
  toDate: string
}

export const EMPTY_VISITOR_FILTERS: VisitorFilterValues = {
  type: '',
  gate: '',
  status: '',
  fromDate: '',
  toDate: '',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false) =>
  `w-full rounded-md border border-[#272D39] bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    icon ? 'pl-8 pr-2.5' : 'px-2.5'
  }`

// Label + input wrapper
function Field({
  label, className = '', children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, ...props
}: {
  icon: React.ElementType
  placeholder: string
  options: string[]
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true)} cursor-pointer appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {/* CHANGED: the first option is blank (placeholder is an empty string), so the field looks empty */}
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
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

// Date picker: shows the native "dd-mm-yyyy" when empty, calendar icon on the right.
// The whole field is clickable and opens the native date picker
function DateField({
  value, onChange,
}: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <div className="relative">
      <input
        type="date"
        value={value}
        onChange={onChange}
        onClick={(e) => {
          // Open the picker on click (browsers that support showPicker)
          try {
            e.currentTarget.showPicker?.()
          } catch {
            /* ignore */
          }
        }}
        style={{ colorScheme: 'dark' }}
        // CHANGED: no transparent text, so "dd-mm-yyyy" stays visible (muted grey until a date is picked)
        className={`${inputCls(false)} relative cursor-pointer appearance-none pr-8 ${
          value ? '' : 'text-slate-500'
        } [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`}
      />
      {/* CHANGED: the "Pick A Date" text is removed */}
      <CalendarDays className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function FilterVisitorSecurityModal({
  open,
  onClose,
  onApply,
  onReset,
  initial = EMPTY_VISITOR_FILTERS,
  types = DEFAULT_TYPES,
  gates = DEFAULT_GATES,
}: {
  open: boolean
  onClose: () => void
  // Called with the selected filters when "Apply Filters" is clicked
  onApply?: (data: VisitorFilterValues) => void
  // Called when "Reset Filters" is clicked
  onReset?: () => void
  // Starting values (blank by default)
  initial?: VisitorFilterValues
  types?: string[]
  gates?: string[]
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          onApply={onApply}
          onReset={onReset}
          initial={initial}
          types={types}
          gates={gates}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onApply, onReset, initial, types, gates,
}: {
  onClose: () => void
  onApply?: (data: VisitorFilterValues) => void
  onReset?: () => void
  initial: VisitorFilterValues
  types: string[]
  gates: string[]
}) {
  // Local draft: nothing is applied until "Apply Filters" is clicked
  const [v, setV] = useState<VisitorFilterValues>(initial)

  // Lock background page scroll while the modal is open + close on Esc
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

  // Connects a select to the draft state
  const bind = (k: keyof VisitorFilterValues) => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
    },
  })

  // Connects a date input to the draft state
  const bindDate = (k: 'fromDate' | 'toDate') => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
    },
  })

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // TODO: add API call here
    onApply?.(v)
    onClose()
  }

  // Clear every filter, apply immediately and close
  function reset() {
    setV(EMPTY_VISITOR_FILTERS)
    onApply?.(EMPTY_VISITOR_FILTERS)
    onReset?.()
    onClose()
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s) with the modal centered on screen.
    // Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, full width on mobile, 448px (max-w-md) from sm screens.
          Fades and scales in from the center in 0.4s */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <SlidersHorizontal className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Filter</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Narrow down the visitor records.</p>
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: filter options */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ListFilter className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Filter Options</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Type, gate, status and date</p>
              </div>
            </div>

            {/* All Types + All Gates */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="All Types">
                {/* CHANGED: placeholder is blank, so the field is empty by default */}
                <IconSelect
                  icon={Users}
                  {...bind('type')}
                  placeholder=""
                  options={types}
                />
              </Field>

              <Field label="All Gates">
                {/* CHANGED: placeholder is blank, so the field is empty by default */}
                <IconSelect
                  icon={DoorOpen}
                  {...bind('gate')}
                  placeholder=""
                  options={gates}
                />
              </Field>
            </div>

            {/* All Status + Date */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="All Status">
                {/* CHANGED: placeholder is blank, so the field is empty by default */}
                <IconSelect
                  icon={CircleCheck}
                  {...bind('status')}
                  placeholder=""
                  options={STATUSES}
                />
              </Field>

              <Field label="Date">
                <DateField {...bindDate('fromDate')} />
              </Field>
            </div>

            {/* Second Date (half width on larger screens, like the Figma design) */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Date">
                <DateField {...bindDate('toDate')} />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={reset}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Reset Filters
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Check className="h-3 w-3" /> Apply Filters
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}