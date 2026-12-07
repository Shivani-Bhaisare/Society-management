// File: src/Components/ViewCleaningPhotoModal.tsx
'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ImageOff, X } from 'lucide-react'

/* ---------- Types ---------- */

// Photo data needed by this popup (fields left empty show "-")
export type CleaningPhotoDetails = {
  id: string // internal row id
  taskCode: string // example: "HK-1024"
  category: string // example: "Lobby Cleaning"
  tower: string // example: "Tower A"
  floor: string // example: "Ground Floor Lobby"
  uploadedBy: string // example: "Ramesh Kumar"
  uploadedAt: string // example: "28-Oct-2026, 08:30AM"
  photoUrl?: string // completion photo (undefined = default photo, "" = "No Completion Photo")
}

/* ---------- Config ---------- */

// Default completion photo (file is inside the /public folder)
const DEFAULT_PHOTO = '/img57.png'

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Popup wrapper (handles open / close animation) ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

export default function ViewCleaningPhotoModal({
  photo, onClose,
}: {
  photo: CleaningPhotoDetails | null // null = popup closed
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {photo && (
        // key makes the popup reset when another photo is selected
        <Body key={photo.id} photo={photo} onClose={onClose} />
      )}
    </AnimatePresence>
  )
}

function Body({ photo, onClose }: { photo: CleaningPhotoDetails; onClose: () => void }) {
  // Switches to the empty photo box when the image file can not be loaded
  const [photoFailed, setPhotoFailed] = useState(false)

  // Completion photo: undefined = default photo, "" = no photo
  const photoSrc = photo.photoUrl === undefined ? DEFAULT_PHOTO : photo.photoUrl

  // Small text under the title, example: "Lobby Cleaning · Tower A Ground Floor Lobby"
  const subtitle = `${photo.category || '-'} · ${photo.tower || '-'} ${photo.floor || ''}`.trim()

  // Small text under the photo, example: "Uploaded By Ramesh Kumar, 28-Oct-2026, 08:30AM"
  const caption = `Uploaded By ${photo.uploadedBy || '-'}, ${photo.uploadedAt || '-'}`

  // Lock background page scroll while the popup is open + close on Esc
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

  return createPortal(
    // Dark backdrop (fades in 0.25s). The popup is centered. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Popup: centered, max 448px wide, max 90% of screen height.
          Fades in with a small zoom and moves up slightly */}
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header: "Completion Photo - HK-1024" + subtitle, close button on the right */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              Completion Photo - {photo.taskCode}
            </h2>
            <p className="truncate text-[10px] text-slate-300 sm:text-xs">{subtitle}</p>
          </div>
          {/* Close button (same style as the other modals) */}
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
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          {/* Photo box (light outline like the design, empty state when no photo) */}
          <div className="overflow-hidden rounded-lg border border-white/70 bg-[#10131A] p-1.5">
            {photoSrc && !photoFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoSrc}
                alt={`Completion photo ${photo.taskCode}`}
                onError={() => setPhotoFailed(true)}
                className="aspect-[3/2] w-full rounded-md border border-[#272D39] object-cover"
              />
            ) : (
              <div className="flex aspect-[3/2] w-full flex-col items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#0B0E14]">
                <ImageOff className="h-5 w-5 text-blue-500" />
                <p className="text-[10px] font-semibold text-white sm:text-xs">No Completion Photo Uploaded</p>
              </div>
            )}
          </div>

          {/* Caption under the photo */}
          <p className="mt-2 text-[9px] text-slate-400 sm:text-[11px]">{caption}</p>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}