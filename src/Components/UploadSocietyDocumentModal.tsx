'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { DragEvent, FormEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronDown, Upload, UploadCloud, FileText, Trash2, CalendarDays } from 'lucide-react'
import {
  societyDocumentSchema,
  validateSocietyDocumentFile,
  SOCIETY_DOC_NAME_MAX,
  SOCIETY_DOC_DESC_MAX,
} from '@/lib/validations/societyDocument.schema'

/* ---------- Config ---------- */

// Data sent to the parent page when the form is saved
export type SocietyDocumentPayload = {
  id: number
  name: string
  category: string
  description: string
  linkType: string // what the document is linked to (Society, Unit / Flat ...)
  linkedRecord: string // selected record name ("" = not linked)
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
] as const

const LINK_TYPES = ['Society', 'Tower / Block', 'Unit / Flat', 'Owner', 'Tenant', 'Resident'] as const

// Records shown in "Linked Record" for each link type (replace with API data later)
const RECORDS: Record<string, string[]> = {
  Society: ['Green Valley Residency'],
  'Tower / Block': ['Tower A', 'Tower B', 'Tower C', 'Tower D'],
  'Unit / Flat': ['Unit A-101', 'Unit A-102', 'Unit B-201'],
  Owner: ['Amit Sharma · A-101', 'Jane Cooper · A-102'],
  Tenant: ['Arjun Nair · E-001', 'Wade Warren · B-201'],
  Resident: ['Priya Mehta · A-101', 'Bessie Cooper · B-202'],
}

const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png'
const MAX_NAME = SOCIETY_DOC_NAME_MAX
const MAX_DESC = SOCIETY_DOC_DESC_MAX

const noScrollbar = '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Today as YYYY-MM-DD (used as the max for the document date)
const todayISO = () => new Date().toISOString().slice(0, 10)

const fmtSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

// Icon colour based on the file type
const fileColor = (name: string) => {
  if (/\.pdf$/i.test(name)) return 'text-red-400 bg-red-500/15'
  if (/\.docx?$/i.test(name)) return 'text-blue-400 bg-blue-500/15'
  if (/\.xlsx?$/i.test(name)) return 'text-emerald-400 bg-emerald-500/15'
  return 'text-amber-400 bg-amber-500/15'
}

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#0B0E14] px-2.5 py-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  }`

// Section heading with the blue bar on the left
function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="border-l-2 border-blue-500 pl-3 text-sm font-semibold text-white">{title}</h3>
  )
}

// Bordered box that holds the fields of one section
function Box({ children }: { children: ReactNode }) {
  return <div className="mt-3 rounded-xl border border-[#272D39] p-3.5">{children}</div>
}

function Field({
  label, required, error, htmlFor, className = '', children,
}: {
  label: string
  required?: boolean
  error?: string
  htmlFor?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[10px] font-semibold text-white">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Dropdown with a chevron on the right
function Select({
  id, value, onChange, placeholder, options, error,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  options: readonly string[]
  error?: boolean
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error || undefined}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8 ${value ? '' : 'text-slate-500'}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Date input with the "Pick A Date" text and a calendar icon on the right
function DateInput({
  id, value, onChange, min, max, error,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  error?: boolean
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error || undefined}
        // The native picker icon is stretched over the whole input and hidden, so a click anywhere opens the calendar
        className={`${inputCls(error)} scheme-dark cursor-pointer pr-8 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${
          value ? '' : 'text-transparent'
        }`}
      />
      {!value && (
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-500">
          Pick A Date
        </span>
      )}
      <CalendarDays className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function UploadSocietyDocumentModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: SocietyDocumentPayload) => void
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
  onSave?: (data: SocietyDocumentPayload) => void
}) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [linkType, setLinkType] = useState<string>('Society')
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
  const id = (key: string) => `${uid}-${key}`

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
    if (!name.trim()) {
      setName(f.name.replace(/\.[^.]+$/, '').slice(0, MAX_NAME))
      clearErr('name')
    }
  }

  // Only turn the highlight off when the cursor really leaves the box
  function onDragLeave(e: DragEvent<HTMLLabelElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false)
  }

  // Validate all fields using the zod schema (+ the attached file)
  function validate() {
    const err: Record<string, string> = {}

    // The schema calls this field "title", this modal calls it "name"
    const result = societyDocumentSchema.safeParse({
      title: name,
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
        const raw = String(issue.path[0] ?? '')
        const key = raw === 'title' ? 'name' : raw
        if (key && !err[key]) err[key] = issue.message
      }
    }

    // File is required (an existing file error is kept as it is)
    if (!file) err.file = errors.file || 'Please select a document to upload'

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
      name: name.trim(),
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
        className="flex h-full w-full max-w-lg flex-col overflow-hidden rounded-l-2xl border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white">Upload Document</h2>
            <p className="text-[10px] text-slate-400 underline underline-offset-2">
              Add a document to the society repository and optionally link it to an existing society record.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-full border border-[#272D39] p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 text-white sm:px-4 ${noScrollbar}`}
        >
          {/* Section 1: Document Information */}
          <SectionTitle title="Document Information" />
          <Box>
            <div className="flex flex-col gap-3">
              <Field label="Document Name" required htmlFor={id('name')} error={errors.name}>
                <input
                  id={id('name')}
                  value={name}
                  maxLength={MAX_NAME}
                  onChange={(e) => { setName(e.target.value); clearErr('name') }}
                  aria-invalid={!!errors.name || undefined}
                  placeholder="Enter document Name"
                  className={inputCls(!!errors.name)}
                />
              </Field>

              <Field label="Document Category" required htmlFor={id('category')} error={errors.category}>
                <Select
                  id={id('category')}
                  value={category}
                  onChange={(v) => { setCategory(v); clearErr('category') }}
                  error={!!errors.category}
                  placeholder="Select Category"
                  options={CATEGORIES}
                />
              </Field>

              <Field label="Description (optional)" htmlFor={id('desc')} error={errors.description}>
                <textarea
                  id={id('desc')}
                  rows={3}
                  maxLength={MAX_DESC}
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); clearErr('description') }}
                  aria-invalid={!!errors.description || undefined}
                  placeholder="Add a short description about the document"
                  className={`${inputCls(!!errors.description)} resize-none ${noScrollbar}`}
                />
                <p className="mt-1 text-right text-[9px] text-slate-500">
                  {description.length}/{MAX_DESC}
                </p>
              </Field>
            </div>
          </Box>

          {/* Section 2: Link to a Record */}
          <div className="mt-5">
            <SectionTitle title="Link to a Record" />
            <Box>
              <div className="flex flex-col gap-3">
                <Field label="Link Document To" htmlFor={id('linkType')}>
                  <Select
                    id={id('linkType')}
                    value={linkType}
                    onChange={(v) => { setLinkType(v); setLinkedRecord('') }}
                    options={LINK_TYPES}
                  />
                </Field>

                <Field label="Linked Record" htmlFor={id('record')}>
                  <Select
                    id={id('record')}
                    value={linkedRecord}
                    onChange={setLinkedRecord}
                    placeholder="Select Existing Record"
                    options={RECORDS[linkType] ?? []}
                  />
                </Field>
              </div>
            </Box>
          </div>

          {/* Section 3: File */}
          <div className="mt-5">
            <SectionTitle title="Update File" />
            <Box>
              {!file ? (
                <>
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
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border bg-[#0B0E14] px-3 py-8 text-center outline-none transition-colors hover:border-[#6C63FF] sm:py-10 ${
                      dragOver ? 'border-[#6C63FF]' : errors.file ? 'border-red-500/60' : 'border-[#272D39]'
                    }`}
                  >
                    <UploadCloud className="h-5 w-5 text-blue-500" />
                    <span className="text-[10px] font-semibold text-blue-400">Drag and drop your file here</span>
                    <span className="text-[10px] text-slate-400">or browse files from your device</span>
                    <span className="text-[9px] text-slate-500">PDF, DOC, DOCX, XLS, XLSX, JPG, PNG</span>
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
                  {errors.file && <p className="mt-1 text-[9px] text-red-400">{errors.file}</p>}
                </>
              ) : (
                <div className="flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${fileColor(file.name)}`}>
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-white">{file.name}</p>
                    <p className="text-[9px] text-slate-500">{fmtSize(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setFile(null); clearErr('file') }}
                    aria-label="Remove file"
                    className="cursor-pointer text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </Box>
          </div>

          {/* Section 4: Document Dates */}
          <div className="mt-5">
            <SectionTitle title="Document Dates" />
            <Box>
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <Field label="Document Date (optional)" htmlFor={id('docDate')} error={errors.documentDate}>
                  <DateInput
                    id={id('docDate')}
                    value={documentDate}
                    onChange={(v) => { setDocumentDate(v); clearErr('documentDate'); clearErr('expiryDate') }}
                    max={todayISO()}
                    error={!!errors.documentDate}
                  />
                </Field>

                <Field label="Expiry Date (option)" htmlFor={id('expDate')} error={errors.expiryDate}>
                  <DateInput
                    id={id('expDate')}
                    value={expiryDate}
                    onChange={(v) => { setExpiryDate(v); clearErr('expiryDate') }}
                    min={documentDate || undefined}
                    error={!!errors.expiryDate}
                  />
                </Field>
              </div>
            </Box>
          </div>
        </div>

        {/* Footer */}
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-[#272D39] p-3.5 sm:flex sm:flex-wrap sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-white px-5 py-2 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-200 active:scale-95 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-5 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5"
          >
            <Upload className="h-3 w-3" /> Upload Document
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}