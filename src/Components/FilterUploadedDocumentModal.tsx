'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, SlidersHorizontal, FolderOpen, FileType, CircleCheck, User, Layers,
  Calendar, RotateCcw, Check,
} from 'lucide-react'

// Config (replace with API data later)

const CATEGORIES = [
  'Bye - Laws', 'AGM Minutes', 'Committee Document', 'Legal Document', 'NOC',
  'Audit Report', 'Bills', 'Receipts', 'Vendor Agreements', 'Insurance',
  'Notice', 'AMC',
]

const FILE_TYPES = ['PDF', 'DOC', 'DOCX', 'XLS', 'XLSX', 'JPG', 'PNG']

const STATUSES = ['Active', 'Expiring', 'Archived']

const UPLOADERS = ['Sanjay Kapoor', 'Rahul Sharma', 'Meera Iyer', 'Anita Kumar']

const MODULES = [
  'Society Management', 'Asset & AGM', 'Vendor Management', 'Finance', 'Staff Management',
]

// Filter value types ("" means no filter on that field)
export type DocumentFilterValues = {
  category: string
  fileType: string
  status: string
  uploadedBy: string
  relatedModule: string
  uploadFrom: string
  uploadTo: string
  expiryFrom: string
  expiryTo: string
}

export const EMPTY_DOCUMENT_FILTERS: DocumentFilterValues = {
  category: '',
  fileType: '',
  status: '',
  uploadedBy: '',
  relatedModule: '',
  uploadFrom: '',
  uploadTo: '',
  expiryFrom: '',
  expiryTo: '',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles (same as FilterTowerModal)
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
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
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select {...props} className={`${inputCls()} cursor-pointer appearance-none pr-7!`}>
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

// Date input that shows "Pick A Date" while blank. Clicking anywhere opens the calendar
function DateInput({
  error, value, ...props
}: {
  error?: boolean
  value: string
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'>) {
  return (
    <div className="relative">
      <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        {...props}
        type="date"
        value={value}
        className={`${inputCls(error)} peer min-h-8.5 cursor-pointer appearance-none scheme-dark sm:min-h-9.5 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${
          value ? '' : 'text-transparent! focus:text-white!'
        }`}
      />
      {!value && (
        <span className="pointer-events-none absolute left-8 top-1/2 -translate-y-1/2 text-[11px] text-slate-500 peer-focus:hidden sm:text-xs">
          Pick A Date
        </span>
      )}
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function FilterUploadedDocumentModal({
  open,
  onClose,
  onApply,
  onReset,
  initial = EMPTY_DOCUMENT_FILTERS,
}: {
  open: boolean
  onClose: () => void
  // Called with the selected filters when "Apply Filters" is clicked
  onApply?: (data: DocumentFilterValues) => void
  // Called when "Reset Filters" is clicked
  onReset?: () => void
  // Currently applied filters (used to pre-fill the form)
  initial?: DocumentFilterValues
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body onClose={onClose} onApply={onApply} onReset={onReset} initial={initial} />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onApply, onReset, initial,
}: {
  onClose: () => void
  onApply?: (data: DocumentFilterValues) => void
  onReset?: () => void
  initial: DocumentFilterValues
}) {
  // Local draft: nothing is applied until "Apply Filters" is clicked
  const [v, setV] = useState<DocumentFilterValues>(initial)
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

  // Connects an input to the draft state and clears the date errors on change
  const bind = (k: keyof DocumentFilterValues) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors({})
    },
  })

  // "To" date must not be earlier than "From" date (values are yyyy-mm-dd)
  function validate() {
    const err: Record<string, string> = {}
    if (v.uploadFrom && v.uploadTo && v.uploadTo < v.uploadFrom)
      err.uploadTo = 'To date must not be before from date'
    if (v.expiryFrom && v.expiryTo && v.expiryTo < v.expiryFrom)
      err.expiryTo = 'To date must not be before from date'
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
    setV(EMPTY_DOCUMENT_FILTERS)
    setErrors({})
    onApply?.(EMPTY_DOCUMENT_FILTERS)
    onReset?.()
    onClose()
  }

  return createPortal(
    // Dark backdrop with the modal centered on screen. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full width on mobile, max-w-md from sm screens */}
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
        <div className="flex shrink-0 items-center justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <SlidersHorizontal className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <h2 className="min-w-0 truncate text-sm font-bold text-white sm:text-base">Filter</h2>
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#272D39] p-3 sm:grid-cols-2 sm:p-3.5 lg:p-4">
            <Field label="Document Category">
              <IconSelect
                icon={FolderOpen}
                {...bind('category')}
                placeholder="Select category"
                options={CATEGORIES}
              />
            </Field>

            <Field label="File Type">
              <IconSelect
                icon={FileType}
                {...bind('fileType')}
                placeholder="Select file type"
                options={FILE_TYPES}
              />
            </Field>

            <Field label="Document Status">
              <IconSelect
                icon={CircleCheck}
                {...bind('status')}
                placeholder="Select status"
                options={STATUSES}
              />
            </Field>

            <Field label="Uploaded By">
              <IconSelect
                icon={User}
                {...bind('uploadedBy')}
                placeholder="Select uploader"
                options={UPLOADERS}
              />
            </Field>

            {/* Full width row */}
            <Field label="Related Module" className="sm:col-span-2">
              <IconSelect
                icon={Layers}
                {...bind('relatedModule')}
                placeholder="Select module"
                options={MODULES}
              />
            </Field>

            <Field label="Upload From Date">
              <DateInput {...bind('uploadFrom')} aria-label="Upload from date" />
            </Field>

            <Field label="Upload To Date" error={errors.uploadTo}>
              <DateInput
                {...bind('uploadTo')}
                error={!!errors.uploadTo}
                aria-label="Upload to date"
              />
            </Field>

            <Field label="Expiry From Date">
              <DateInput {...bind('expiryFrom')} aria-label="Expiry from date" />
            </Field>

            <Field label="Expiry To Date" error={errors.expiryTo}>
              <DateInput
                {...bind('expiryTo')}
                error={!!errors.expiryTo}
                aria-label="Expiry to date"
              />
            </Field>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={reset}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Reset Filters
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Check className="h-3 w-3" /> Apply Filters
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}