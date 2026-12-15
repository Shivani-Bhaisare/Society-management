'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Archive } from 'lucide-react'

// Styles (same as ArchiveUploadedDocumentModal)
// bg: #10131A | border: #272D39 | accent: #6C63FF / #4DA3FF

// Modal wrapper (handles open / close animation)

export default function ArchiveResidentModal({
  open,
  onClose,
  onConfirm,
  residentName,
}: {
  open: boolean
  onClose: () => void
  // Called when "Archive" is clicked
  onConfirm?: () => void
  // Name of the resident being archived
  residentName?: string
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body onClose={onClose} onConfirm={onConfirm} residentName={residentName} />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onConfirm, residentName,
}: {
  onClose: () => void
  onConfirm?: () => void
  residentName?: string
}) {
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

  function confirm() {
    // TODO: add API call here
    onConfirm?.()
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
      {/* Modal: full width on mobile, max-w-md from sm screens */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-resident-title"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Archive className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            {/* Title: "Archive <resident name>" */}
            <h2
              id="archive-resident-title"
              className="min-w-0 wrap-break-word text-sm font-bold text-white sm:text-base"
            >
              Archive {residentName || 'This Resident'}
            </h2>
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

        {/* Message */}
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3 sm:px-4 lg:px-5">
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            <p className="wrap-break-word text-[11px] leading-relaxed text-slate-300 sm:text-xs">
              Archived residents are hidden from the directory and lose app
              access. Records are kept for audit.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Archive className="h-3 w-3" /> Archive
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}