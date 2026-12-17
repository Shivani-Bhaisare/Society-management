// File: AddAmcContractModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, FileText, CalendarDays, IndianRupee, Upload, FileUp, Trash2, Save,
} from 'lucide-react'

// Config

// TODO: fetch these from the API later
const DEFAULT_ASSETS = [
  'AST-00124 Passenger Lift - Tower A',
  'AST-00125 DG Set 500 KVA',
  'AST-00126 Water Pump - Main',
  'AST-00127 Fire Extinguisher System',
  'AST-00128 Water Treatment Plant',
]

const VENDORS = [
  'Otis India Co.',
  'Cummins India Co.',
  'Kirloskar India Co.',
  'Safe Guard Services',
  'Aqua Pure Solutions',
]

const REMINDERS = [
  '7 Days Before',
  '15 Days Before',
  '30 Days Before',
  '45 Days Before',
  '60 Days Before',
]

// Max upload size for the contract document (in MB)
const MAX_FILE_MB = 10

// Allowed document extensions for the upload
const ALLOWED_FILE_EXT = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp']

// Max contract value allowed (in rupees)
const MAX_CONTRACT_VALUE = 100000000

// Strict yyyy-mm-dd format (also blocks 5+ digit years)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Form value types
type ContractValues = {
  asset: string
  vendor: string
  startDate: string // date input value (yyyy-mm-dd)
  endDate: string // date input value (yyyy-mm-dd)
  value: string
  reminder: string
}

// Saved payload
export type AddAmcPayload = {
  id: number
  asset: string
  vendor: string
  startDate: string
  endDate: string
  value: number
  reminder: string
  document: File | null
}

// All inputs start blank
const INITIAL: ContractValues = {
  asset: '',
  vendor: '',
  startDate: '',
  endDate: '',
  value: '',
  reminder: '',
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

export default function AddAmcContractModal({
  open, onClose, onSave, assetOptions = DEFAULT_ASSETS,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AddAmcPayload) => void
  // List shown in the "Select Existing Asset" dropdown
  assetOptions?: string[]
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} assetOptions={assetOptions} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, assetOptions,
}: {
  onClose: () => void
  onSave?: (data: AddAmcPayload) => void
  assetOptions: string[]
}) {
  const [v, setV] = useState<ContractValues>(INITIAL)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof ContractValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      // When start date changes, the end date error may no longer be valid, so clear both
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'startDate' ? { endDate: '' } : {}),
      }))
    },
  })

  // Handle the selected document (type + size check)
  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return

    // Check the file extension
    const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ALLOWED_FILE_EXT.includes(ext)) {
      setErrors((p) => ({ ...p, file: 'Only PDF, DOC, DOCX or image files are allowed' }))
      e.target.value = ''
      return
    }

    // Check the file size
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setErrors((p) => ({ ...p, file: `File must be under ${MAX_FILE_MB} MB` }))
      e.target.value = ''
      return
    }

    // Empty files are not allowed
    if (f.size === 0) {
      setErrors((p) => ({ ...p, file: 'This file is empty' }))
      e.target.value = ''
      return
    }

    setFile(f)
    setErrors((p) => ({ ...p, file: '' }))
  }

  function removeFile() {
    setFile(null)
    setErrors((p) => ({ ...p, file: '' }))
    if (fileRef.current) fileRef.current.value = ''
  }

  // Validation for all fields
  function validate() {
    const err: Record<string, string> = {}

    // Asset
    if (!v.asset) err.asset = 'Please select an asset'

    // Vendor
    if (!v.vendor) err.vendor = 'Please select a service provider'

    // Start date
    if (!v.startDate) err.startDate = 'Contract start date is required'
    else if (!DATE_RE.test(v.startDate)) err.startDate = 'Enter a valid start date'

    // End date
    if (!v.endDate) err.endDate = 'Contract end date is required'
    else if (!DATE_RE.test(v.endDate)) err.endDate = 'Enter a valid end date'
    else if (v.startDate && DATE_RE.test(v.startDate) && v.endDate <= v.startDate)
      err.endDate = 'End must be after start'

    // Contract value (numbers only, up to 2 decimals)
    const amountText = v.value.replace(/,/g, '').trim()
    if (!amountText) {
      err.value = 'Contract value is required'
    } else if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {
      err.value = 'Enter numbers only (max 2 decimals)'
    } else if (Number(amountText) <= 0) {
      err.value = 'Value must be greater than 0'
    } else if (Number(amountText) > MAX_CONTRACT_VALUE) {
      err.value = 'Value is too large'
    }

    // Renewal reminder
    if (!v.reminder) err.reminder = 'Please select a renewal reminder'

    // Keep an existing file error (type / size) so it blocks the save
    if (errors.file) err.file = errors.file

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
    // TODO: add API call here (upload the document too)
    onSave?.({
      id: Date.now(),
      asset: v.asset,
      vendor: v.vendor,
      startDate: v.startDate,
      endDate: v.endDate,
      value: Number(v.value.replace(/[^0-9.]/g, '')),
      reminder: v.reminder,
      document: file,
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
              <FileText className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Add AMC Contract
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">New Contract</p>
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
            {/* Section: contract information */}
            <SectionHead
              icon={FileText}
              title="Contract Information"
              sub="Asset, vendor, period and value"
            />

            {/* Existing asset: full width */}
            <Field label="Select Existing Asset" error={errors.asset}>
              <Select
                {...bind('asset')}
                options={assetOptions}
                placeholder="Select asset"
                error={!!errors.asset}
              />
            </Field>

            {/* Service provider: full width */}
            <div className="mt-3">
              <Field label="Service Provider / Vendor" error={errors.vendor}>
                <Select
                  {...bind('vendor')}
                  options={VENDORS}
                  placeholder="e.g. Otis India"
                  error={!!errors.vendor}
                />
              </Field>
            </div>

            {/* Contract start + end */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Contract Start" error={errors.startDate}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('startDate')}
                    className={`${inputCls(true, !!errors.startDate)} scheme-dark ${v.startDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="Contract End" error={errors.endDate}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('endDate')}
                    className={`${inputCls(true, !!errors.endDate)} scheme-dark ${v.endDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>
            </div>

            {/* Contract value + renewal reminder */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Contract Value (₹)" error={errors.value}>
                <IconInput
                  icon={IndianRupee}
                  {...bind('value')}
                  error={!!errors.value}
                  inputMode="decimal"
                  placeholder="50000"
                />
              </Field>

              <Field label="Renewal Reminder" error={errors.reminder}>
                <Select
                  {...bind('reminder')}
                  options={REMINDERS}
                  placeholder="Select reminder"
                  error={!!errors.reminder}
                />
              </Field>
            </div>
          </div>

          {/* Contract documents upload card (dashed) */}
          <div
            data-invalid={errors.file ? 'true' : undefined}
            className={`mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed bg-[#0B0E14] px-3 py-3 sm:px-3.5 ${
              errors.file ? 'border-red-500/60' : 'border-[#272D39]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <FileUp className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[10px] font-semibold text-white sm:text-[11px]">
                  Contract Documents
                </span>
                {/* Shows the file name once a file is chosen */}
                <span className="block truncate text-[9px] text-slate-400 sm:text-[10px]">
                  {file ? file.name : `PDF, DOC or Image up to ${MAX_FILE_MB} MB`}
                </span>
              </span>
            </span>

            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              onChange={pickFile}
              className="hidden"
            />

            {file ? (
              <button
                type="button"
                onClick={removeFile}
                aria-label="Remove document"
                className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-1.5 text-slate-300 hover:bg-white/5 hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-black transition hover:opacity-90 sm:text-[11px]"
              >
                <Upload className="h-3 w-3" /> Upload
              </button>
            )}
          </div>
          {errors.file && (
            <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.file}</p>
          )}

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
            <Save className="h-3 w-3" /> Save Contract
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}