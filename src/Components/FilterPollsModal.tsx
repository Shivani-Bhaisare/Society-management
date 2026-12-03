'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, SlidersHorizontal, Vote, ListChecks, CircleCheck, Users,
  CalendarDays, RotateCcw, Check, ListFilter,
} from 'lucide-react'

// Config

const CATEGORIES = [
  'Society Poll',
  'Committee Voting',
  'Resolution Voting',
  'AGM Voting',
  'Opinion Poll',
]

const VOTING_TYPES = ['Yes / No']

const STATUSES = ['Active', 'Completed', 'Cancelled']

const AUDIENCES = ['Entire Society', 'Owners', 'Committee']

// Filter value types ("" means "all", no filter on that field)
export type PollFilterValues = {
  category: string
  votingType: string
  status: string
  audience: string
  fromDate: string // yyyy-mm-dd
  toDate: string // yyyy-mm-dd
}

const EMPTY: PollFilterValues = {
  category: '',
  votingType: '',
  status: '',
  audience: '',
  fromDate: '',
  toDate: '',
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
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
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

// Modal wrapper (handles open / close animation)

export default function FilterPollsModal({
  open,
  onClose,
  onApply,
  onReset,
  initial = EMPTY,
}: {
  open: boolean
  onClose: () => void
  // Called with the selected filters when "Apply Filters" is clicked
  onApply?: (data: PollFilterValues) => void
  // Called when "Reset Filters" is clicked
  onReset?: () => void
  // Currently applied filters (used to pre-fill the form)
  initial?: PollFilterValues
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          onApply={onApply}
          onReset={onReset}
          initial={initial}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onApply, onReset, initial,
}: {
  onClose: () => void
  onApply?: (data: PollFilterValues) => void
  onReset?: () => void
  initial: PollFilterValues
}) {
  // Local draft: nothing is applied until "Apply Filters" is clicked
  const [v, setV] = useState<PollFilterValues>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  // Connects an input to the draft state and clears its error on change
  const bind = (k: keyof PollFilterValues) => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Simple validation (end date must not be before start date)
  function validate() {
    const err: Record<string, string> = {}
    if (v.fromDate && v.toDate && v.toDate < v.fromDate)
      err.toDate = 'To date must be after from date'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onApply?.(v)
    onClose()
  }

  // Clear every filter, apply immediately and close
  function reset() {
    setV(EMPTY)
    setErrors({})
    onApply?.(EMPTY)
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
              <p className="text-[10px] text-slate-400 sm:text-xs">Narrow down the polls and voting records.</p>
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
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Category, type, status, audience and dates</p>
              </div>
            </div>

            {/* Voting category + Voting type */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Voting Category">
                <IconSelect
                  icon={Vote}
                  {...bind('category')}
                  placeholder="All Categories"
                  options={CATEGORIES}
                />
              </Field>

              <Field label="Voting Type">
                <IconSelect
                  icon={ListChecks}
                  {...bind('votingType')}
                  placeholder="All Voting Types"
                  options={VOTING_TYPES}
                />
              </Field>
            </div>

            {/* Status + Audience */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Status">
                <IconSelect
                  icon={CircleCheck}
                  {...bind('status')}
                  placeholder="All Status"
                  options={STATUSES}
                />
              </Field>

              <Field label="Audience">
                <IconSelect
                  icon={Users}
                  {...bind('audience')}
                  placeholder="All Audiences"
                  options={AUDIENCES}
                />
              </Field>
            </div>

            {/* From date + To date */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="From Date">
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('fromDate')}
                    className={`${inputCls(true)} scheme-dark ${v.fromDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="To Date" error={errors.toDate}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('toDate')}
                    className={`${inputCls(true, !!errors.toDate)} scheme-dark ${v.toDate ? '' : 'text-slate-500'}`}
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