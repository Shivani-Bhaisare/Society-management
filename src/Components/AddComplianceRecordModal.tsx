// File: AddComplianceRecordModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X,
  FileCheck2,
  FileText,
  ClipboardList,
  Paperclip,
  Link2,
  Upload,
  Save,
} from 'lucide-react'
import {
  complianceRecordSchema,
  validateComplianceFile,
} from '@/lib/validations/complianceRecord.schema'

// Config (replace with API data later)

const CATEGORIES = [
  'Society Registration',
  'NOC Documents',
  'Audit',
  'Insurance',
  'Tax & Filing',
  'Fire Safety',
]
const PERSONS = ['Anita Deshmukh', 'Rahul Verma', 'Vikram Rao', 'Suresh Patil']
const STATUSES = ['Compliant', 'Non-Compliant', 'Pending', 'Expiring Soon']
const EXISTING_DOCUMENTS = [
  'Society Registration Certificate',
  'Annual General Meeting Minutes',
  'Fire NOC Certificate',
  'Audit Report 2026',
]

// Form value types
type RecordValues = {
  recordName: string
  category: string
  person: string // responsible person (optional)
  description: string
  status: string
  needsDocument: boolean
  linkedDocument: string // existing document picked from Document Management
}

// Saved payload (returned from onSave)
export type ComplianceRecordPayload = RecordValues & {
  id: number
  file: File | null // uploaded supporting document
}

// Every input starts blank
const INITIAL: RecordValues = {
  recordName: '',
  category: '',
  person: '',
  description: '',
  status: '',
  needsDocument: false,
  linkedDocument: '',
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

// Select with a chevron on the right (placeholder text is shown in grey)
function Select({
  options, placeholder, error, icon: Icon, ...props
}: {
  options: string[]
  placeholder?: string
  error?: boolean
  icon?: React.ElementType
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      )}
      <select
        {...props}
        className={`${inputCls(!!Icon, error)} cursor-pointer appearance-none pr-7 ${
          props.value ? '' : 'text-slate-500'
        }`}
      >
        {placeholder && (
          <option value="" disabled className="bg-[#10131A] text-slate-500">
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

export default function AddComplianceRecordModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: ComplianceRecordPayload) => void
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
  onSave?: (data: ComplianceRecordPayload) => void
}) {
  const [v, setV] = useState<RecordValues>(INITIAL)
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

  // Connects a text / select input to the form state and clears its error on typing
  const bind = (k: Exclude<keyof RecordValues, 'needsDocument'>) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Handle the selected document (rules come from the schema file)
  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return

    const fileError = validateComplianceFile(f)
    if (fileError) {
      setErrors((p) => ({ ...p, file: fileError }))
      e.target.value = ''
      return
    }

    setFile(f)
    setErrors((p) => ({ ...p, file: '' }))
  }

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = complianceRecordSchema.safeParse(v)
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    // Keep an existing file error (type / size) so it blocks the save
    if (v.needsDocument && errors.file) err.file = errors.file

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
    // TODO: add API call here to create the compliance record
    onSave?.({
      ...v,
      recordName: v.recordName.trim(),
      description: v.description.trim(),
      // Ignore document fields when the checkbox is off
      linkedDocument: v.needsDocument ? v.linkedDocument : '',
      file: v.needsDocument ? file : null,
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
              <FileCheck2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Add Compliance Record
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Record what the committee holds. Saving a record does not verify
                legal compliance.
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
            {/* Section 1: basic information */}
            <SectionHead
              icon={FileText}
              title="Basic Information"
              sub="Record name, category and description"
            />

            {/* Record name: full width */}
            <Field label="Record Name" error={errors.recordName}>
              <input
                {...bind('recordName')}
                className={inputCls(false, !!errors.recordName)}
                placeholder="Enter record name"
              />
            </Field>

            {/* Category + responsible person */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Compliance Category" error={errors.category}>
                <Select
                  {...bind('category')}
                  options={CATEGORIES}
                  placeholder="Select Category"
                  error={!!errors.category}
                />
              </Field>

              <Field label="Responsible Person">
                <Select
                  {...bind('person')}
                  options={PERSONS}
                  placeholder="Select Person"
                />
              </Field>
            </div>

            {/* Description: full width textarea */}
            <div className="mt-3">
              <Field label="Description" error={errors.description}>
                <textarea
                  {...bind('description')}
                  rows={3}
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                  placeholder="Enter description"
                />
              </Field>
            </div>

            {/* Section 2: details */}
            <SectionHead
              icon={ClipboardList}
              title="Details"
              sub="Current status of this record"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <Field label="Status">
              <Select
                {...bind('status')}
                options={STATUSES}
                placeholder="Select Status"
              />
            </Field>
            <p className="mt-2 text-[9px] text-slate-400 sm:text-[10px]">
              Enter only dates the society has on record — the system does not
              generate legal deadlines.
            </p>

            {/* Section 3: supporting documents */}
            <SectionHead
              icon={Paperclip}
              title="Supporting Documents"
              sub="Link an existing document or upload a new one"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            {/* Checkbox: starts unchecked */}
            <label className="flex cursor-pointer items-center gap-2 text-[10px] text-white sm:text-[11px]">
              <input
                type="checkbox"
                checked={v.needsDocument}
                onChange={(e) => {
                  const checked = e.target.checked
                  setV((p) => ({ ...p, needsDocument: checked }))
                  // Hide any old file error when the document section is closed
                  if (!checked) setErrors((p) => ({ ...p, file: '' }))
                }}
                className="h-3.5 w-3.5 cursor-pointer accent-[#6C63FF]"
              />
              This record requires a supporting document
            </label>

            {/* Document fields show only when the checkbox is on */}
            {v.needsDocument && (
              <div className="mt-3 flex flex-col gap-3">
                <Field label="Link Existing Document">
                  <Select
                    {...bind('linkedDocument')}
                    icon={Link2}
                    options={EXISTING_DOCUMENTS}
                    placeholder="Link existing document from Document Management"
                  />
                </Field>

                {/* Upload button (opens the hidden file picker) */}
                <Field label="Upload Supporting Document" error={errors.file}>
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    onChange={pickFile}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={`${inputCls(true, !!errors.file)} relative flex cursor-pointer items-center text-left ${
                      file ? 'text-white' : 'text-slate-500'
                    } hover:bg-white/5`}
                  >
                    <Upload className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                    <span className="truncate">
                      {file ? file.name : 'Upload Supporting Document'}
                    </span>
                  </button>
                </Field>

                <p className="text-[9px] text-slate-400 sm:text-[10px]">
                  Prefer linking an existing document to avoid duplicate records.
                </p>
              </div>
            )}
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
            <Save className="h-3 w-3" /> Save Record
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}