// File: AdduploadDocumentsModal.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type {
  DragEvent,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ChevronDown, Upload, UploadCloud, FileText, Trash2, CalendarDays, Folder,
  Link2, Building2, type LucideIcon,
} from 'lucide-react'
import {
  societyDocumentSchema,
  validateSocietyDocumentFile,
  SOCIETY_DOC_MAX_MB,
  SOCIETY_DOC_NAME_MAX,
  SOCIETY_DOC_DESC_MAX,
} from '@/lib/validations/societyDocument.schema'

/* ---------- Config ---------- */

// Data sent to the parent page when the form is saved
export type DocumentPayload = {
  id: number
  title: string // document name
  category: string
  description: string
  linkType: string // what the document is linked to (Society, Unit / Flat ...)
  linkedRecord: string // selected record ("" = not linked)
  documentDate: string // ISO date ("" = not set)
  expiryDate: string // ISO date ("" = not set)
  file: File
}

const CATEGORIES = [
  'Society Registration / RWA',
  'Society Rules',
  'Tenant Agreements',
  'Ownership Documents',
  'Resident Documents',
  'Other',
]

const LINK_TYPES = ['Society', 'Tower / Block', 'Unit / Flat', 'Owner', 'Tenant', 'Resident']

// Records shown in "Linked Record" for each link type (load from the API later)
const RECORDS: Record<string, string[]> = {
  Society: ['Green Valley Residency'],
  'Tower / Block': ['Tower A', 'Tower B', 'Tower C', 'Tower D'],
  'Unit / Flat': ['Unit A-101', 'Unit A-102', 'Unit B-201'],
  Owner: ['Amit Sharma · A-101', 'Jane Cooper · A-102'],
  Tenant: ['Arjun Nair · E-001', 'Wade Warren · B-201'],
  Resident: ['Priya Mehta · A-101', 'Bessie Cooper · B-202'],
}

const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png'
const MAX_MB = SOCIETY_DOC_MAX_MB
const MAX_NAME = SOCIETY_DOC_NAME_MAX
const MAX_DESC = SOCIETY_DOC_DESC_MAX

// Hide the scrollbar (content still scrolls, the bar is just not visible)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Today as YYYY-MM-DD (document date cannot be in the future)
const todayISO = () => new Date().toISOString().slice(0, 10)

// File size in bytes -> "2.4 MB" or "120 KB"
const fmtSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Same input style as AddCommitteeModal (red border when a field has an error)
const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error message
function Field({
  label, hint, error, htmlFor, className = '', children,
}: {
  label: string
  hint?: string
  error?: string
  htmlFor?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={htmlFor} className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Text input with an icon on the left
function IconInput({
  icon: Icon, error, ...props
}: { icon: LucideIcon; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} aria-invalid={error || undefined} className={inputCls(true, error)} />
    </div>
  )
}

// Dropdown with an icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: LucideIcon
  placeholder?: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        aria-invalid={error || undefined}
        className={`${inputCls(true, error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Date input with a calendar icon on the left
function DateInput({
  error, ...props
}: { error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        {...props}
        aria-invalid={error || undefined}
        className={`${inputCls(true, error)} scheme-dark ${props.value ? '' : 'text-slate-500'}`}
      />
    </div>
  )
}

// Section heading with a round icon (first section has no top border)
function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: LucideIcon; title: string; sub: string; first?: boolean }) {
  return (
    <div
      className={`mb-3 flex items-center gap-2.5 ${
        first ? '' : 'mt-5 border-t border-[#272D39] pt-4'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function AdduploadDocumentsModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: DocumentPayload) => void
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
  onSave?: (data: DocumentPayload) => void
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [linkType, setLinkType] = useState('Society')
  const [linkedRecord, setLinkedRecord] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [documentDate, setDocumentDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Used to focus the first invalid field after a failed submit
  const bodyRef = useRef<HTMLDivElement>(null)

  // Stops a double click from saving the document twice
  const submitted = useRef(false)

  // Unique ids so every label is linked to its input
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`

  // Lock the page scroll behind the drawer as soon as it opens + close on Esc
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

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* File select / drop (rules come from the schema file) */
  function pickFile(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    const msg = validateSocietyDocumentFile(f)
    if (msg) {
      setErrors((p) => ({ ...p, file: msg }))
      return
    }
    setFile(f)
    clearErr('file')
    // If the name is empty, fill it with the file name
    if (!title.trim()) {
      setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, MAX_NAME))
      clearErr('title')
    }
  }

  // Only turn the highlight off when the cursor really leaves the box
  function onDragLeave(e: DragEvent<HTMLLabelElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false)
  }

  // Validate all fields using the zod schema (+ the attached file)
  function validate() {
    const err: Record<string, string> = {}

    const result = societyDocumentSchema.safeParse({
      title,
      category,
      description,
      linkType,
      linkedRecord,
      documentDate,
      expiryDate,
    })
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    // File is required (an existing file error is kept as it is)
    if (!file && !errors.file) err.file = 'Please select a document to upload'
    else if (!file && errors.file) err.file = errors.file

    setErrors(err)
    return Object.keys(err).length === 0
  }

  // Scroll to and focus the first invalid field
  function focusFirstError() {
    setTimeout(() => {
      const root = bodyRef.current
      const el =
        root?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        root?.querySelector<HTMLElement>('[data-file-error="true"]')
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.focus?.({ preventScroll: true })
    }, 50)
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (submitted.current) return
    if (!validate() || !file) {
      focusFirstError()
      return
    }
    submitted.current = true
    // TODO: call the API here (send the file via FormData)
    onSave?.({
      id: Date.now(),
      title: title.trim(),
      category,
      description: description.trim(),
      linkType,
      linkedRecord,
      documentDate,
      expiryDate,
      file,
    })
    onClose()
  }

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      // No gap on the right side, only top and bottom gap
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-l-2xl border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Upload className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Upload Document</h2>
              <p className="text-[10px] text-slate-400">
                Add a document to the society repository and optionally link it to an existing society record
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

        {/* Body: scrolls without a visible scrollbar */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Document Information */}
            <SectionHead
              first
              icon={FileText}
              title="Document Information"
              sub="Name, category and a short description"
            />

            <div className="grid grid-cols-1 gap-3">
              <Field label="Document Name" htmlFor={id('title')} error={errors.title}>
                <IconInput
                  id={id('title')}
                  icon={FileText}
                  value={title}
                  maxLength={MAX_NAME}
                  onChange={(e) => { setTitle(e.target.value); clearErr('title') }}
                  error={!!errors.title}
                  placeholder="Enter document Name"
                />
              </Field>

              <Field label="Document Category" htmlFor={id('category')} error={errors.category}>
                <IconSelect
                  id={id('category')}
                  icon={Folder}
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); clearErr('category') }}
                  error={!!errors.category}
                  placeholder="Select Category"
                  options={CATEGORIES}
                />
              </Field>

              <Field label="Description" hint="optional" htmlFor={id('desc')} error={errors.description}>
                <textarea
                  id={id('desc')}
                  rows={4}
                  maxLength={MAX_DESC}
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); clearErr('description') }}
                  aria-invalid={!!errors.description || undefined}
                  placeholder="Add a short description about the document"
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                />
              </Field>
            </div>

            {/* Section 2: Link to a Record */}
            <SectionHead
              icon={Link2}
              title="Link to a Record"
              sub="Optionally link this document to a society record"
            />

            <div className="grid grid-cols-1 gap-3">
              <Field label="Link Document To" htmlFor={id('linkType')}>
                <IconSelect
                  id={id('linkType')}
                  icon={Building2}
                  value={linkType}
                  onChange={(e) => { setLinkType(e.target.value); setLinkedRecord('') }}
                  options={LINK_TYPES}
                />
              </Field>

              <Field label="Linked Record" htmlFor={id('record')}>
                <IconSelect
                  id={id('record')}
                  icon={Link2}
                  value={linkedRecord}
                  onChange={(e) => setLinkedRecord(e.target.value)}
                  placeholder="Select Existing Record"
                  options={RECORDS[linkType] ?? []}
                />
              </Field>
            </div>

            {/* Section 3: Update File */}
            <SectionHead
              icon={UploadCloud}
              title="Update File"
              sub="Choose the document you want to upload"
            />

            <Field label="Document File" error={errors.file}>
              {!file ? (
                <label
                  tabIndex={-1}
                  data-file-error={errors.file ? 'true' : undefined}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={onDragLeave}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragOver(false)
                    pickFile(e.dataTransfer.files)
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border bg-[#0B0E14] px-2.5 py-6 text-center outline-none transition-colors hover:border-[#6C63FF] ${
                    dragOver ? 'border-[#6C63FF]' : errors.file ? 'border-red-500/60' : 'border-[#272D39]'
                  }`}
                >
                  <UploadCloud className="h-4 w-4 text-[#A29CFF]" />
                  <span className="text-[11px] text-white">Drag and drop your file here</span>
                  <span className="text-[10px] text-slate-400">or browse files from your device</span>
                  <span className="text-[9px] text-slate-500">
                    PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (Max {MAX_MB}MB)
                  </span>
                  <input
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      pickFile(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              ) : (
                <div className="flex items-center gap-2.5 rounded-md border border-[#272D39] bg-[#0B0E14] p-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] text-white">{file.name}</p>
                    <p className="text-[9px] text-slate-400">{fmtSize(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Remove file"
                    className="cursor-pointer text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </Field>

            {/* Section 4: Document Dates */}
            <SectionHead
              icon={CalendarDays}
              title="Document Dates"
              sub="Document date and expiry date"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Document Date" hint="optional" htmlFor={id('docDate')} error={errors.documentDate}>
                <DateInput
                  id={id('docDate')}
                  value={documentDate}
                  max={todayISO()}
                  onChange={(e) => {
                    setDocumentDate(e.target.value)
                    clearErr('documentDate')
                    clearErr('expiryDate')
                  }}
                  error={!!errors.documentDate}
                />
              </Field>

              <Field label="Expiry Date" hint="option" htmlFor={id('expDate')} error={errors.expiryDate}>
                <DateInput
                  id={id('expDate')}
                  value={expiryDate}
                  min={documentDate || undefined}
                  onChange={(e) => { setExpiryDate(e.target.value); clearErr('expiryDate') }}
                  error={!!errors.expiryDate}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <Upload className="h-3 w-3" /> Upload Document
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}