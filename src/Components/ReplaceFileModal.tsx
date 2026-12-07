'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Upload, FileText, Trash2, RefreshCw, AlertCircle } from 'lucide-react'

/* ---------- Config ---------- */

// Allowed file extensions (shown in the drop zone and used for validation)
const ALLOWED_EXT = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png']
const ACCEPT_ATTR = ALLOWED_EXT.map((e) => `.${e}`).join(',')
const ALLOWED_LABEL = 'PDF, DOC, DOCX, XLS, XLSX, JPG, PNG'

// Max file size (10 MB). Change as per your backend limit
const MAX_SIZE_MB = 10

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

// Convert bytes into a readable size like "2.4 MB"
function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Return an error message if the file is not valid, otherwise null
function validateFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED_EXT.includes(ext)) return `Only ${ALLOWED_LABEL} files are allowed`
  if (file.size > MAX_SIZE_MB * 1024 * 1024) return `File size must be less than ${MAX_SIZE_MB} MB`
  return null
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

type Props = {
  open: boolean
  onClose: () => void
  // Called with the new file when "Replace File" is clicked
  onReplace?: (file: File) => void
  // Optional: name of the document being replaced (shown under the title)
  documentName?: string
}

export default function ReplaceFileModal({ open, ...props }: Props) {
  return <AnimatePresence>{open && <Body {...props} />}</AnimatePresence>
}

function Body({ onClose, onReplace, documentName }: Omit<Props, 'open'>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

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

  // Validate and store the picked / dropped file
  function pickFile(f?: File | null) {
    if (!f) return
    const err = validateFile(f)
    if (err) {
      setError(err)
      setFile(null)
      return
    }
    setError('')
    setFile(f)
  }

  // Remove the selected file and clear the input so the same file can be picked again
  function clearFile() {
    setFile(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  /* Drag and drop handlers */
  function onDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(true)
  }
  function onDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
  }
  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer.files?.[0])
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!file) {
      setError('Please select a file to replace')
      return
    }
    // TODO: add the API call here
    onReplace?.(file)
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
      {/* Modal: full width on mobile, max-w-lg from sm screens */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-lg"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">Replace File</h2>
            {documentName && (
              <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-[11px]">
                Replacing: <span className="text-[#A29CFF]">{documentName}</span>
              </p>
            )}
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
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 lg:p-5 ${noScrollbar}`}>
          {/* Outer bordered box (same as the filter modal card) */}
          <div className="rounded-xl border border-[#272D39] p-2.5 sm:p-3">
            {/* Hidden native file input */}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTR}
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />

            {/* Drop zone: click to browse or drag a file onto it */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  inputRef.current?.click()
                }
              }}
              onDragOver={onDragOver}
              onDragEnter={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border px-3 py-7 text-center outline-none transition-colors focus-visible:border-[#6C63FF] sm:py-9 ${
                dragging
                  ? 'border-[#6C63FF] bg-[#6C63FF]/10'
                  : error
                    ? 'border-red-500/60 bg-[#0B0E14]'
                    : 'border-[#272D39] bg-[#0B0E14] hover:border-[#6C63FF]/60'
              }`}
            >
              <Upload className="mb-2 h-5 w-5 text-[#4DA3FF] sm:h-6 sm:w-6" />
              <p className="text-[11px] font-semibold text-[#A29CFF] sm:text-xs">
                {dragging ? 'Drop your file here' : 'Drag and drop your file here'}
              </p>
              <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">
                or <span className="text-[#4DA3FF] underline underline-offset-2">browse files</span> from your device
              </p>
              <p className="mt-1 text-[9px] text-slate-500 sm:text-[10px]">
                {ALLOWED_LABEL} (Max {MAX_SIZE_MB} MB)
              </p>
            </div>

            {/* Selected file preview */}
            {file && (
              <div className="mt-2.5 flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
                  <FileText className="h-4 w-4 text-white" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{file.name}</p>
                  <p className="text-[10px] text-slate-400">{formatSize(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={clearFile}
                  aria-label="Remove file"
                  className="shrink-0 cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Validation error */}
            {error && (
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-red-400 sm:text-[11px]">
                <AlertCircle className="h-3 w-3 shrink-0" /> {error}
              </p>
            )}
          </div>
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <X className="h-3 w-3" /> Cancel
          </button>
          <button
            type="submit"
            disabled={!file}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:py-1.5 sm:text-xs"
          >
            <RefreshCw className="h-3 w-3" /> Replace File
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}