'use client'

import { useEffect, useState } from 'react'
import type { ElementType, ReactNode, SelectHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, FilePen, UploadCloud, FileText, Trash2, ChevronDown, Download, Info,
} from 'lucide-react'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const CATEGORIES = [
  'Bye - Laws', 'AGM Minutes', 'Committee Document', 'Legal Document', 'NOC',
  'Audit Report', 'Bills', 'Receipts', 'Vendor Agreements', 'Insurance',
  'Notice', 'AMC',
]
const MODULES = [
  'Society Management', 'Asset & AGM', 'Vendor Management', 'Finance', 'Staff Management',
]
const RECORDS = [
  'Managing Committee 2026 - 27', 'Lift AMC - 042', 'General Records',
]

// Allowed file types and max size for a new version
const ALLOWED_FILES = /\.(pdf|docx?|xlsx?|jpe?g|png)$/i
const MAX_FILE_MB = 10

export type EditDocumentPayload = {
  name: string
  category: string
  relatedModule: string
  relatedRecord: string
  description: string
  file: File | null
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as EditProfileModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  }`

// Label + input wrapper with an optional error line
function Field({
  label, hint, error, className = '', children,
}: {
  label: string
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Plain select with a chevron on the right (starts blank with a placeholder)
function PlainSelect({
  placeholder, options, error, ...props
}: {
  placeholder: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls(error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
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

// Section heading with an icon
function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: ElementType; title: string; sub: string; first?: boolean }) {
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

export default function EditUploadedDocumentModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: EditDocumentPayload) => void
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
  onSave?: (data: EditDocumentPayload) => void
}) {
  // All fields start blank
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [relatedModule, setRelatedModule] = useState('')
  const [relatedRecord, setRelatedRecord] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  // Highlights the drop zone while a file is dragged over it
  const [dragOver, setDragOver] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  /* New version file (browse or drag & drop) */
  function pickFile(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    const okType = ALLOWED_FILES.test(f.name)
    const okSize = f.size <= MAX_FILE_MB * 1024 * 1024
    if (okType && okSize) {
      setFile(f)
      setFileError('')
    } else {
      setFileError(
        okType
          ? `File size must be up to ${MAX_FILE_MB} MB`
          : 'Only PDF, DOC, XLS, JPG, PNG files are allowed',
      )
    }
  }

  // Name and category are needed, the new file is optional (metadata-only edit)
  function validate() {
    const err: Record<string, string> = {}
    if (!name.trim()) err.name = 'Document name is required'
    if (!category) err.category = 'Please select a category'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function save() {
    if (!validate()) return
    // TODO: call the API here
    onSave?.({
      name: name.trim(),
      category,
      relatedModule,
      relatedRecord,
      description: description.trim(),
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
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <FilePen className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Document</h2>
              <p className="text-[10px] text-slate-400">
                Update metadata, or attach a new file to create a new version.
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

        {/* Body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Upload File */}
            <SectionHead first icon={UploadCloud} title="Upload File" sub="Preview or attach a new version" />

            {!file ? (
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragOver(false)
                  pickFile(e.dataTransfer.files)
                }}
                className={`flex h-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border bg-[#0B0E14] px-3 text-center transition-colors hover:border-[#6C63FF] ${
                  dragOver
                    ? 'border-[#6C63FF]'
                    : fileError
                    ? 'border-red-500/60'
                    : 'border-[#272D39]'
                }`}
              >
                <UploadCloud className="h-5 w-5 text-[#4DA3FF]" />
                <span className="text-[11px] font-semibold text-white">Preview Unavailable</span>
                <span className="text-[9px] text-slate-500">
                  Supported file types follow workspace configuration
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    pickFile(e.target.files)
                    e.target.value = ''
                  }}
                />
              </label>
            ) : (
              <div className="flex items-center gap-2 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2.5">
                <FileText className="h-3 w-3 shrink-0 text-red-400" />
                <span className="min-w-0 flex-1 truncate text-[10px] text-white">{file.name}</span>
                <span className="shrink-0 text-[9px] text-slate-500">
                  {(file.size / (1024 * 1024)).toFixed(1)} MB
                </span>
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
            {fileError && <p className="mt-1 text-[9px] text-red-400">{fileError}</p>}

            {/* Section 2: Document Information */}
            <SectionHead icon={Info} title="Document Information" sub="Name, category, module and description" />

            <div className="flex flex-col gap-3">
              <Field label="Document Name" error={errors.name}>
                <input
                  value={name}
                  onChange={(e) => { setName(e.target.value); clearErr('name') }}
                  placeholder="Enter document name"
                  className={inputCls(!!errors.name)}
                />
              </Field>

              <Field label="Document Category" error={errors.category}>
                <PlainSelect
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); clearErr('category') }}
                  error={!!errors.category}
                  placeholder="Select a category"
                  options={CATEGORIES}
                />
              </Field>

              {/* Related Modules + Related Record side by side */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Related Modules">
                  <PlainSelect
                    value={relatedModule}
                    onChange={(e) => setRelatedModule(e.target.value)}
                    placeholder="Select module"
                    options={MODULES}
                  />
                </Field>
                <Field label="Related Record">
                  <PlainSelect
                    value={relatedRecord}
                    onChange={(e) => setRelatedRecord(e.target.value)}
                    placeholder="Select record"
                    options={RECORDS}
                  />
                </Field>
              </div>

              <Field label="Description" hint="Optional">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Add context for other administrators"
                  className={`${inputCls()} resize-none`}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-[#272D39] p-3.5 sm:flex sm:flex-wrap sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5"
          >
            <Download className="h-3 w-3" /> Save/Download
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}