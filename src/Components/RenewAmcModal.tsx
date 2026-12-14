'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, CalendarDays, IndianRupee, Upload, Trash2 } from 'lucide-react'

// Config

// TODO: fetch these from the API later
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

// Form value types
export type RenewValues = {
  asset: string
  vendor: string
  startDate: string // date input value (yyyy-mm-dd)
  endDate: string // date input value (yyyy-mm-dd)
  value: string
  reminder: string
}

// Saved payload
export type RenewAmcPayload = RenewValues & {
  id: number
  contractId: string
  valueNumber: number
  document: File | null
}

// Blank form (used when no prefill is passed)
const INITIAL: RenewValues = {
  asset: '',
  vendor: '',
  startDate: '',
  endDate: '',
  value: '',
  reminder: '30 Days Before',
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles (same sizes and colors as ViewAmcDetailsModal, input border as AddStaffModal)
// bg: #10131A | card bg: #0B0E14 | border: #272D39 | focus: #6C63FF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-lg border bg-[#10131A] py-2 text-[11px] font-semibold text-white outline-none transition-colors placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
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

// Section heading with the blue accent bar on the left (like the Figma design)
function SectionTitle({
  title, className = '',
}: {
  title: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2 ${className}`}>
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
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

// Modal wrapper (handles open / close animation)
// One modal for both "Renew AMC" (assets tab) and "Renew Contract" (AMC tab)

export default function RenewAmcModal({
  open,
  onClose,
  onSave,
  contractId = 'AMC-2007',
  initial,
  assetOptions = [],
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: RenewAmcPayload) => void
  // Shown in the header: "Renew {contractId}"
  contractId?: string
  // Optional prefill (e.g. the asset and vendor of the clicked row)
  initial?: Partial<RenewValues>
  // List shown in the "Asset" dropdown
  assetOptions?: string[]
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          onSave={onSave}
          contractId={contractId}
          initial={initial}
          assetOptions={assetOptions}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, contractId, initial, assetOptions,
}: {
  onClose: () => void
  onSave?: (data: RenewAmcPayload) => void
  contractId: string
  initial?: Partial<RenewValues>
  assetOptions: string[]
}) {
  const [v, setV] = useState<RenewValues>({ ...INITIAL, ...initial })
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  // Make sure a prefilled asset is always present in the dropdown
  const assets =
    v.asset && !assetOptions.includes(v.asset) ? [v.asset, ...assetOptions] : assetOptions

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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof RenewValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Handle the selected document (size check)
  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setErrors((p) => ({ ...p, file: `File must be under ${MAX_FILE_MB} MB` }))
      e.target.value = ''
      return
    }
    setFile(f)
    setErrors((p) => ({ ...p, file: '' }))
  }

  function removeFile() {
    setFile(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  // Simple validation for the required fields
  function validate() {
    const err: Record<string, string> = {}
    if (!v.asset) err.asset = 'Please select an asset'
    if (!v.vendor) err.vendor = 'Please select a service provider'
    if (!v.startDate) err.startDate = 'Contract start date is required'
    if (!v.endDate) err.endDate = 'Contract end date is required'
    else if (v.startDate && v.endDate <= v.startDate)
      err.endDate = 'End must be after start'
    const amount = Number(v.value.replace(/[^0-9.]/g, ''))
    if (!v.value.trim() || !amount) err.value = 'Enter a valid contract value'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here (renew the contract and upload the document)
    onSave?.({
      ...v,
      id: Date.now(),
      contractId,
      valueNumber: Number(v.value.replace(/[^0-9.]/g, '')),
      document: file,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s) with the modal centered on screen. Click outside closes the modal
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
        {/* Header: "Renew AMC-2007" + subtitle + close button */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              Renew {contractId}
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              Link a maintenance contract to an existing asset.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          {/* Card: contract fields */}
          <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            {/* Asset: full width */}
            <Field label="Asset" error={errors.asset}>
              <Select
                {...bind('asset')}
                options={assets}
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

              <Field label="Renewal Reminder">
                <Select
                  {...bind('reminder')}
                  options={REMINDERS}
                  placeholder="Select reminder"
                />
              </Field>
            </div>
          </div>

          {/* Section: contract document */}
          <SectionTitle title="Contract document" className="mt-5" />
          <div
            className={`flex items-center justify-between gap-3 rounded-lg border border-dashed bg-[#0B0E14] px-2.5 py-2.5 ${
              errors.file ? 'border-red-500/60' : 'border-[#272D39]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {/* Round dark icon with a blue upload arrow */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B2030] text-blue-400">
                <Upload className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[10px] font-semibold text-white sm:text-[11px]">
                  Upload A Document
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
                className="shrink-0 cursor-pointer rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-black transition hover:opacity-90 sm:text-[11px]"
              >
                Upload
              </button>
            )}
          </div>
          {errors.file && (
            <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.file}</p>
          )}

          {/* Bottom spacing so the content does not touch the footer */}
          <div className="h-4 sm:h-5" />
        </div>

        {/* Footer (same style as AddTowerModal footer, buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Cancel = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          {/* Save Contract = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Save Contract
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}