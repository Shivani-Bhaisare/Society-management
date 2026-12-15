'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Pencil, FileText, Tag, User, CalendarDays, CircleCheck, Hash, Files,
  Link2, Paperclip, Save,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// Compliance record data the modal edits
export type EditableComplianceRecord = {
  id: number
  name: string // "Consumer Forum Case - Lift Contractor"
  category: string // "Legal Cases"
  responsiblePerson?: string // "Anita Deshmukh"
  description: string
  dueDate?: string // "YYYY-MM-DD"
  effectiveDate?: string // "YYYY-MM-DD"
  status: string // "Pending"
  referenceNumber?: string // "CF/PNE/2026/331"
  requiresDocument?: boolean
  linkedDocuments?: string[] // names of documents linked from Document Management
}

// Data sent to the parent on save (file is only set when a file was uploaded)
export type EditCompliancePayload = EditableComplianceRecord & { file?: File }

// Categories (replace with API data later)
const DEFAULT_CATEGORIES = [
  'Legal Cases',
  'Notices',
  'Licenses & Permits',
  'Tax & Filings',
  'Insurance',
  'Audits',
  'Other',
]

// Responsible people (replace with API data later)
const DEFAULT_PEOPLE = ['Anita Deshmukh', 'Sanjay Kapoor', 'Rahul Verma', 'Priya Mehta']

// Status options (replace with API data later)
const DEFAULT_STATUSES = ['Pending', 'In Progress', 'Completed', 'Overdue']

// Documents available in Document Management (replace with API data later)
const DEFAULT_DOCUMENTS = [
  'Society Bye - laws 2026',
  'Society Registration Certificate',
  'Fire NOC 2026',
  'Lift Maintenance Agreement',
  'GST Registration Certificate',
]

// Allowed upload types and max size (10 MB)
const ACCEPT = '.pdf,.doc,.docx,.jpg,.jpeg,.png'
const MAX_SIZE = 10 * 1024 * 1024

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Keeps the current value in the list even if it is not a default option
const withCurrent = (list: string[], value: string) =>
  value && !list.includes(value) ? [...list, value] : list

/* ---------- Styles (same as EditComplianceRecordModal) ---------- */
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error text wrapper (no required asterisk)
function Field({
  label, error, children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Input with a small icon on the left
function IconInput({
  icon: Icon, error, ...props
}: {
  icon: React.ElementType
  error?: boolean
} & React.InputHTMLAttributes<HTMLInputElement>) {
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
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
}

// Date input with a "Pick A Date" placeholder while empty
function DateInput({
  label, value, onChange,
}: {
  label: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={onChange}
        className={`${inputCls(true)} peer scheme-dark ${value ? '' : 'text-transparent! focus:text-white!'}`}
      />
      {/* Placeholder shown while no date is picked */}
      {!value && (
        <span className="pointer-events-none absolute left-8 top-1/2 -translate-y-1/2 text-[11px] text-slate-500 peer-focus:hidden sm:text-xs">
          Pick A Date
        </span>
      )}
    </div>
  )
}

// Section heading with a small icon (divider line above, except the first one)
function SectionTitle({
  icon: Icon, title, first = false,
}: {
  icon: React.ElementType
  title: string
  first?: boolean
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${first ? '' : 'mt-5 border-t border-[#272D39] pt-4'}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="min-w-0 text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditLegalComplianceModal({
  record,
  categories = DEFAULT_CATEGORIES,
  people = DEFAULT_PEOPLE,
  statuses = DEFAULT_STATUSES,
  documents = DEFAULT_DOCUMENTS,
  onClose,
  onSave,
}: {
  record: EditableComplianceRecord | null // the modal is open while a record is selected
  categories?: string[]
  people?: string[]
  statuses?: string[]
  documents?: string[] // documents available to link
  onClose: () => void
  onSave?: (data: EditCompliancePayload) => void
}) {
  return (
    <AnimatePresence>
      {/* key makes the form reset when another record is selected */}
      {record && (
        <Body
          key={record.id}
          rec={record}
          categories={categories}
          people={people}
          statuses={statuses}
          documents={documents}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </AnimatePresence>
  )
}

type FormKey =
  | 'name' | 'category' | 'responsible' | 'description'
  | 'dueDate' | 'effectiveDate' | 'status' | 'reference'

function Body({
  rec, categories, people, statuses, documents, onClose, onSave,
}: {
  rec: EditableComplianceRecord
  categories: string[]
  people: string[]
  statuses: string[]
  documents: string[]
  onClose: () => void
  onSave?: (data: EditCompliancePayload) => void
}) {
  // Form always starts blank (no prefilled values from the record)
  const [v, setV] = useState({
    name: '',
    category: '',
    responsible: '',
    description: '',
    dueDate: '',
    effectiveDate: '',
    status: '',
    reference: '',
  })
  const [requiresDoc, setRequiresDoc] = useState(false)
  const [linkedDocs, setLinkedDocs] = useState<string[]>([])
  const [file, setFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: FormKey) => ({
    value: v[k],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Documents already linked are hidden from the dropdown
  const docOptions = documents.filter((d) => !linkedDocs.includes(d))

  // New file picked: check type and size
  function pickFile(f?: File) {
    if (!f) return
    const ok = ACCEPT.split(',').some((ext) => f.name.toLowerCase().endsWith(ext))
    if (!ok) return setErrors((p) => ({ ...p, docs: 'Only PDF, DOC, DOCX, JPG or PNG files are allowed' }))
    if (f.size > MAX_SIZE) return setErrors((p) => ({ ...p, docs: 'File size must be 10 MB or less' }))
    setFile(f)
    setErrors((p) => ({ ...p, docs: '' }))
  }

  function removeFile() {
    setFile(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  function validate() {
    const err: Record<string, string> = {}
    if (!v.name.trim()) err.name = 'Record name is required'
    if (!v.category) err.category = 'Select a compliance category'
    if (!v.description.trim()) err.description = 'Description is required'
    if (requiresDoc && linkedDocs.length === 0 && !file)
      err.docs = 'Link an existing document or upload a supporting document'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return

    // TODO: add the API call here
    onSave?.({
      ...rec,
      name: v.name.trim(),
      category: v.category,
      responsiblePerson: v.responsible,
      description: v.description.trim(),
      dueDate: v.dueDate,
      effectiveDate: v.effectiveDate,
      // Blank status keeps the record's current status
      status: v.status || rec.status,
      referenceNumber: v.reference.trim(),
      requiresDocument: requiresDoc,
      linkedDocuments: requiresDoc ? linkedDocs : [],
      file: requiresDoc ? file ?? undefined : undefined,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered on screen, max 448px wide, scales + fades in from the center */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Pencil className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Edit Compliance Record
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Record what the committee holds. Saving a record does not verify legal compliance.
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
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section 1: basic information */}
            <SectionTitle icon={FileText} title="Basic Information" first />

            <Field label="Record Name" error={errors.name}>
              <IconInput
                icon={FileText}
                {...bind('name')}
                error={!!errors.name}
                placeholder="Enter record name"
              />
            </Field>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Compliance Category" error={errors.category}>
                <IconSelect
                  icon={Tag}
                  {...bind('category')}
                  error={!!errors.category}
                  placeholder="Select category"
                  options={withCurrent(categories, v.category)}
                />
              </Field>

              <Field label="Responsible Person">
                <IconSelect
                  icon={User}
                  {...bind('responsible')}
                  placeholder="Select person"
                  options={withCurrent(people, v.responsible)}
                />
              </Field>
            </div>

            <div className="mt-3">
              <Field label="Description" error={errors.description}>
                <textarea
                  {...bind('description')}
                  rows={3}
                  maxLength={300}
                  placeholder="Enter description"
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                />
              </Field>
            </div>

            {/* Section 2: details */}
            <SectionTitle icon={CalendarDays} title="Details" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Due Date">
                <DateInput label="Due Date" {...bind('dueDate')} />
              </Field>

              <Field label="Effective Date">
                <DateInput label="Effective Date" {...bind('effectiveDate')} />
              </Field>

              <Field label="Status">
                <IconSelect
                  icon={CircleCheck}
                  {...bind('status')}
                  placeholder="Select status"
                  options={withCurrent(statuses, v.status)}
                />
              </Field>

              <Field label="Reference Number">
                <IconInput
                  icon={Hash}
                  {...bind('reference')}
                  placeholder="e.g. CF/PNE/2026/331"
                />
              </Field>
            </div>
            <p className="mt-2 text-[9px] text-slate-400 sm:text-[11px]">
              Enter only dates the society has on record — the system does not generate legal deadlines.
            </p>

            {/* Section 3: supporting documents */}
            <SectionTitle icon={Files} title="Supporting Documents" />

            <label className="mb-3 flex w-fit cursor-pointer items-center gap-2 text-[11px] sm:text-xs">
              <input
                type="checkbox"
                checked={requiresDoc}
                onChange={(e) => {
                  setRequiresDoc(e.target.checked)
                  setErrors((p) => ({ ...p, docs: '' }))
                }}
                className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#6C63FF]"
              />
              This record requires a supporting document
            </label>

            {/* Link an existing document (adds a chip below) */}
            <IconSelect
              icon={Link2}
              aria-label="Link existing document"
              value=""
              error={!!errors.docs}
              onChange={(e) => {
                const val = e.target.value
                if (!val) return
                setLinkedDocs((p) => [...p, val])
                setErrors((p) => ({ ...p, docs: '' }))
              }}
              placeholder="Link existing Document form Document Management"
              options={docOptions}
            />

            {/* Linked document chips (X to remove) */}
            {linkedDocs.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {linkedDocs.map((d) => (
                  <span
                    key={d}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#6C63FF] bg-[#6C63FF]/20 px-2.5 py-1 text-[10px] text-[#A29CFF] sm:text-[11px]"
                  >
                    <span className="truncate">{d}</span>
                    <button
                      type="button"
                      onClick={() => setLinkedDocs((p) => p.filter((x) => x !== d))}
                      aria-label={`Remove ${d}`}
                      className="shrink-0 cursor-pointer hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Upload a new document (X removes the picked file) */}
            <div className="mt-3 flex items-center gap-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white transition-colors focus-within:border-[#6C63FF] hover:border-[#6C63FF]/60 sm:py-2.5 sm:text-xs">
                <Paperclip className="h-3 w-3 shrink-0 text-slate-500" />
                <span className="truncate">{file ? file.name : 'Upload Supporting Document'}</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPT}
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />
              </label>
              {file && (
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove file"
                  className="shrink-0 cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {errors.docs && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.docs}</p>}
            <p className="mt-2 text-[9px] text-slate-400 sm:text-[11px]">
              Prefer linking an existing document to avoid duplicate records.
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
            <Save className="h-3 w-3" /> Save Record
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}