// File: AddUploadDocument.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import type {
  ElementType,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, UploadCloud, FileText, FileUp, Trash2, ChevronDown, History,
} from 'lucide-react'
import {
  uploadDocumentSchema,
  validateUploadDocumentFile,
} from '@/lib/validations/uploadDocument.schema'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const CATEGORIES = [
  'Bye - Laws', 'AGM Minutes', 'Committee Document', 'Legal Document', 'NOC',
  'Audit Report', 'Bills', 'Receipts', 'Vendor Agreements', 'Insurance',
  'Notice', 'AMC',
]

export type UploadDocumentPayload = {
  id: number
  name: string
  category: string
  description: string
  file: File | null
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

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
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Text input (left icon is optional, plain blank input when no icon is passed)
function IconInput({
  icon: Icon, error, ...props
}: { icon?: ElementType; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      )}
      <input {...props} className={inputCls(!!Icon, error)} />
    </div>
  )
}

// Select with a chevron on the right (left icon is optional)
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon?: ElementType
  placeholder?: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      )}
      <select
        {...props}
        className={`${inputCls(!!Icon, error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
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

// Section heading with an icon (same as Add Staff)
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

export default function AddUploadDocument({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: UploadDocumentPayload) => void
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
  onSave?: (data: UploadDocumentPayload) => void
}) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  // Highlights the drop zone while a file is dragged over it
  const [dragOver, setDragOver] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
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

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* File (browse or drag & drop), rules come from the schema file */
  function pickFile(list: FileList | null) {
    const f = list?.[0]
    if (!f) return
    const err = validateUploadDocumentFile(f)
    if (err) {
      setFileError(err)
      return
    }
    setFile(f)
    setFileError('')
  }

  // Validate the form using the zod schema (+ the attached file)
  function validate() {
    const err: Record<string, string> = {}

    const result = uploadDocumentSchema.safeParse({ name, category, description })
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    setErrors(err)

    // File is required (an existing file error is kept as it is)
    const noFile = !file
    if (noFile && !fileError) setFileError('Please attach a document file')

    const hasError = Object.keys(err).length > 0 || noFile || !!fileError

    // Scroll to the first field with an error
    if (hasError) {
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    return !hasError
  }

  function save() {
    if (!validate()) return
    // TODO: call the API here
    onSave?.({
      id: Date.now(),
      name: name.trim(),
      category,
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
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      <motion.form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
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
              <FileUp className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Upload Document</h2>
              <p className="text-[10px] text-slate-400">Add a document to the society repository</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Document Information */}
            <SectionHead first icon={FileText} title="Document Information" sub="Name, category and description" />

            <div className="flex flex-col gap-3">
              {/* Plain blank input (no left icon) */}
              <Field label="Document Name" error={errors.name}>
                <IconInput
                  value={name}
                  onChange={(e) => { setName(e.target.value); clearErr('name') }}
                  error={!!errors.name}
                  placeholder="e.g. Lift AMC Agreement 2026"
                />
              </Field>

              {/* Plain blank select (no left icon) */}
              <Field label="Document Category" error={errors.category}>
                <IconSelect
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); clearErr('category') }}
                  error={!!errors.category}
                  placeholder="Select a Category"
                  options={CATEGORIES}
                />
              </Field>

              {/* Plain blank textarea (no left icon) */}
              <Field label="Description" hint="Optional" error={errors.description}>
                <textarea
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); clearErr('description') }}
                  rows={3}
                  placeholder="Add Context for Other Administrators."
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                />
              </Field>
            </div>

            {/* Section 2: File Upload */}
            <SectionHead icon={UploadCloud} title="File Upload" sub="Drop a file or browse from your device" />

            <Field label="Document File" error={fileError}>
              {!file ? (
                <label
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragOver(false)
                    pickFile(e.dataTransfer.files)
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border bg-[#0B0E14] px-3 py-7 text-center transition-colors hover:border-[#6C63FF] ${
                    dragOver
                      ? 'border-[#6C63FF]'
                      : fileError
                      ? 'border-red-500/60'
                      : 'border-[#272D39]'
                  }`}
                >
                  <UploadCloud className="h-5 w-5 text-[#4DA3FF]" />
                  <span className="text-[11px] font-medium text-white">
                    Drop a file here or <span className="text-blue-500">browse files</span>
                  </span>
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
                    onClick={() => { setFile(null); setFileError('') }}
                    aria-label="Remove file"
                    className="cursor-pointer text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )}
            </Field>

            {/* Versioning & duplicate checks note */}
            <div className="mt-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold text-white">
                <History className="h-3 w-3 shrink-0" /> Versioning &amp; duplicate checks
              </p>
              <p className="mt-1 text-[9px] leading-relaxed text-slate-400">
                Replacing an existing file will create a new version. A filename match will
                show a review warning before saving. No files are overwritten automatically.
              </p>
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
            <FileUp className="h-3 w-3" /> Save Document
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}