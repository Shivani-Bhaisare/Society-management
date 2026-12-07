'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ChevronDown, FileText, Tag, AlignLeft, Link2, Building2, CalendarDays,
  UploadCloud, Save, ClipboardList, CalendarClock,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// Document data the modal edits (same fields as DocumentRow + a few optional extras)
export type EditableDocument = {
  id: number
  name: string // "Society Registration Certificate"
  category: string // "Society Registration / RWA"
  description?: string
  linkedType: string // "Society", "Tower", "Unit / Flat", "Owner", "Tenant", "Resident"
  linkedName: string // "Green wood Heights"
  fileType: string // "PDF"
  fileSize: string // "2.4 MB"
  documentDate?: string // "YYYY-MM-DD"
  expiryDate?: string // "YYYY-MM-DD"
}

// Data sent to the parent on save (file is only set when a new file was picked)
export type EditDocumentPayload = EditableDocument & { file?: File }

// Categories (replace with API data later)
const DEFAULT_CATEGORIES = [
  'Society Registration / RWA',
  'Society Rules',
  'Ownership Documents',
  'Tenant Agreements',
  'Resident Documents',
  'Meeting Minutes',
  'Other',
]

// Records for each "Link Document To" type (replace with API data later)
const DEFAULT_RECORDS: Record<string, string[]> = {
  Society: ['Green wood Heights'],
  Tower: ['Tower A', 'Tower B', 'Tower C'],
  'Unit / Flat': ['Unit A-101', 'Unit A-102', 'Unit B-201', 'Unit E-001'],
  Owner: ['Amit Sharma · A-102', 'Rahul Verma · B-201'],
  Tenant: ['Arjun Nair · E-001', 'Neha Gupta · B-104'],
  Resident: ['Priya Mehta · A-101', 'Rohit Jain · C-302'],
}

// Allowed upload types and max size (10 MB)
const ACCEPT = '.pdf,.doc,.docx,.jpg,.jpeg,.png'
const MAX_SIZE = 10 * 1024 * 1024

// File size in bytes -> "2.4 MB" or "120 KB"
const fileSizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

// "report.pdf" -> "PDF"
const extOf = (fileName: string) => fileName.split('.').pop()?.toUpperCase() || 'FILE'

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditFloorModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

// Label + input + error text wrapper
function Field({
  label, error, children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Section heading (small icon box + title), divider above every section except the first
function SectionHead({
  icon: Icon, title, first,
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
      <h3 className="text-xs font-bold">{title}</h3>
    </div>
  )
}

// Select with a left icon and a chevron on the right
function SelectBox({
  icon: Icon, value, onChange, placeholder, options, error,
}: {
  icon: React.ElementType
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: string[]
  error?: string
}) {
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500!'}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

/* ---------- Modal ---------- */

export default function EditDocumentModal({
  document: doc,
  categories = DEFAULT_CATEGORIES,
  records = DEFAULT_RECORDS,
  onClose,
  onSave,
}: {
  document: EditableDocument | null // the modal is open while a document is selected
  categories?: string[]
  records?: Record<string, string[]>
  onClose: () => void
  onSave?: (data: EditDocumentPayload) => void
}) {
  return (
    <AnimatePresence>
      {doc && (
        <Body
          key={doc.id}
          doc={doc}
          categories={categories}
          records={records}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  doc, categories, records, onClose, onSave,
}: {
  doc: EditableDocument
  categories: string[]
  records: Record<string, string[]>
  onClose: () => void
  onSave?: (data: EditDocumentPayload) => void
}) {
  // Form starts with the selected document's details
  const [name, setName] = useState(doc.name)
  const [category, setCategory] = useState(doc.category)
  const [description, setDescription] = useState(doc.description ?? '')
  const [linkedType, setLinkedType] = useState(doc.linkedType)
  const [linkedName, setLinkedName] = useState(doc.linkedName)
  const [documentDate, setDocumentDate] = useState(doc.documentDate ?? '')
  const [expiryDate, setExpiryDate] = useState(doc.expiryDate ?? '')

  // File: keepOld = current stored file is still kept, newFile = a new file picked by the user
  const [keepOld, setKeepOld] = useState(true)
  const [newFile, setNewFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Keep the current values in the lists even if they are not in the options
  const categoryOptions = Array.from(new Set([...categories, doc.category])).filter(Boolean)
  const typeOptions = Array.from(new Set([...Object.keys(records), doc.linkedType])).filter(Boolean)
  const recordOptions = Array.from(
    new Set([...(records[linkedType] ?? []), ...(linkedType === doc.linkedType ? [doc.linkedName] : [])]),
  ).filter(Boolean)

  // Lock the page scroll behind the modal + close on Esc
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

  const clearError = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  // New file picked: check type and size
  function pickFile(file?: File) {
    if (!file) return
    const ok = ACCEPT.split(',').some((ext) => file.name.toLowerCase().endsWith(ext))
    if (!ok) return setErrors((p) => ({ ...p, file: 'Only PDF, DOC, DOCX, JPG or PNG files are allowed' }))
    if (file.size > MAX_SIZE) return setErrors((p) => ({ ...p, file: 'File size must be 10 MB or less' }))
    setNewFile(file)
    setKeepOld(false)
    clearError('file')
  }

  // Remove the shown file (new file first, otherwise the stored one)
  function removeFile() {
    if (newFile) setNewFile(null)
    else setKeepOld(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (!name.trim()) err.name = 'Document name is required'
    if (!category) err.category = 'Select a document category'
    if (!linkedType) err.linkedType = 'Select what this document is linked to'
    if (!linkedName) err.linkedName = 'Select a linked record'
    if (!keepOld && !newFile) err.file = 'Upload a file for this document'
    if (documentDate && expiryDate && expiryDate < documentDate)
      err.expiryDate = 'Expiry date cannot be before the document date'
    setErrors(err)
    if (Object.values(err).some(Boolean)) return

    // TODO: add the API call here
    onSave?.({
      ...doc,
      name: name.trim(),
      category,
      description: description.trim(),
      linkedType,
      linkedName,
      documentDate,
      expiryDate,
      fileType: newFile ? extOf(newFile.name) : doc.fileType,
      fileSize: newFile ? fileSizeText(newFile.size) : doc.fileSize,
      file: newFile ?? undefined,
    })
    onClose()
  }

  // File card text (new file or the stored one)
  const showFile = newFile || keepOld
  const fileTitle = newFile ? newFile.name : doc.name
  const fileMeta = newFile
    ? `${extOf(newFile.name)} ${fileSizeText(newFile.size)}`
    : `${doc.fileType} ${doc.fileSize}`

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      // Form is centered on every screen size
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <FileText className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Document Details</h2>
              <p className="text-[10px] text-slate-400">
                Update the information and linked record for this document.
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section: Document Information */}
            <SectionHead icon={ClipboardList} title="Document Information" first />
            <div className="flex flex-col gap-3">
              <Field label="Document Name" error={errors.name}>
                <div className="relative">
                  <FileText className={ICON_CLS} />
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      clearError('name')
                    }}
                    placeholder="Enter document name"
                    className={inputCls(errors.name)}
                  />
                </div>
              </Field>

              <Field label="Document Category" error={errors.category}>
                <SelectBox
                  icon={Tag}
                  value={category}
                  onChange={(v) => {
                    setCategory(v)
                    clearError('category')
                  }}
                  placeholder="Select category"
                  options={categoryOptions}
                  error={errors.category}
                />
              </Field>

              <Field label="Description (optional)">
                <div className="relative">
                  {/* Icon stays at the top-left of the textarea */}
                  <AlignLeft className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    maxLength={300}
                    placeholder="Add a short description about the document"
                    className={`${inputCls()} resize-none`}
                  />
                </div>
                <p className="mt-1 text-right text-[9px] text-slate-500">{description.length}/300</p>
              </Field>
            </div>

            {/* Section: Link to a Record */}
            <SectionHead icon={Link2} title="Link to a Record" />
            <div className="flex flex-col gap-3">
              <Field label="Link Document To" error={errors.linkedType}>
                <SelectBox
                  icon={Building2}
                  value={linkedType}
                  onChange={(v) => {
                    setLinkedType(v)
                    // Society has a single record, so select it automatically
                    const list = records[v] ?? []
                    setLinkedName(list.length === 1 ? list[0] : '')
                    clearError('linkedType')
                    clearError('linkedName')
                  }}
                  placeholder="Select record type"
                  options={typeOptions}
                  error={errors.linkedType}
                />
              </Field>

              <Field label="Linked Record" error={errors.linkedName}>
                <SelectBox
                  icon={Link2}
                  value={linkedName}
                  onChange={(v) => {
                    setLinkedName(v)
                    clearError('linkedName')
                  }}
                  placeholder="Select existing record"
                  options={recordOptions}
                  error={errors.linkedName}
                />
              </Field>
            </div>

            {/* Section: Update File */}
            <SectionHead icon={UploadCloud} title="Update File" />
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            {showFile ? (
              // Current / new file card (dashed border, X to remove)
              <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/20 text-[#A29CFF]">
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-white">{fileTitle}</p>
                  <p className="text-[9px] text-slate-400">{fileMeta}</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-[10px] font-semibold text-[#A29CFF] hover:bg-white/5"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove file"
                  className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              // Upload area (shown after the file is removed)
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed bg-[#0B0E14] px-3 py-5 text-center transition-colors hover:border-[#6C63FF] ${
                  errors.file ? 'border-red-500/60' : 'border-[#3A4252]'
                }`}
              >
                <UploadCloud className="h-5 w-5 text-[#A29CFF]" />
                <span className="text-[11px] font-semibold">Click to upload a new file</span>
                <span className="text-[9px] text-slate-500">PDF, DOC, DOCX, JPG or PNG (max 10 MB)</span>
              </button>
            )}
            {errors.file && <p className="mt-1 text-[9px] text-red-400">{errors.file}</p>}

            {/* Section: Document Dates (two columns from sm screens) */}
            <SectionHead icon={CalendarDays} title="Document Dates" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Document Date (optional)">
                <div className="relative">
                  <CalendarDays className={ICON_CLS} />
                  <input
                    type="date"
                    value={documentDate}
                    onChange={(e) => {
                      setDocumentDate(e.target.value)
                      clearError('expiryDate')
                    }}
                    className={`${inputCls()} scheme-dark ${documentDate ? '' : 'text-slate-500!'}`}
                  />
                </div>
              </Field>

              <Field label="Expiry Date (optional)" error={errors.expiryDate}>
                <div className="relative">
                  <CalendarClock className={ICON_CLS} />
                  <input
                    type="date"
                    value={expiryDate}
                    min={documentDate || undefined}
                    onChange={(e) => {
                      setExpiryDate(e.target.value)
                      clearError('expiryDate')
                    }}
                    className={`${inputCls(errors.expiryDate)} scheme-dark ${expiryDate ? '' : 'text-slate-500!'}`}
                  />
                </div>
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
            className="cursor-pointer rounded-lg border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <Save className="h-3 w-3" /> Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}