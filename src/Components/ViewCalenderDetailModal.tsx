'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

// Types

export type CalenderDetails = {
  amenity: string // e.g. "Community Hall"
  resident: string // e.g. "Amit Verma"
  unit: string // e.g. "A-101"
  date: string // e.g. "2026-09-30"
  time: string // e.g. "10:00 AM - 1:00 PM"
  status: string // "Confirmed" | "Pending" | "Completed"
}

// Text color of the "Status" value (based on the calender status)
const STATUS_TONE: Record<string, string> = {
  Confirmed: 'text-emerald-400',
  Pending: 'text-amber-400',
  Completed: 'text-slate-300',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | card bg: #0B0E14 | border: #272D39

// One "label ........ value" row inside the details card
function Row({
  label, value, valueClass = 'text-white',
}: {
  label: string
  value: string
  valueClass?: string // custom color for the value (e.g. status color)
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] px-3 py-2.5 first:border-t-0 sm:px-3.5 sm:py-3">
      <span className="shrink-0 text-[10px] text-slate-300 sm:text-[11px]">
        {label}
      </span>
      <span
        className={`min-w-0 break-words text-right text-[10px] font-semibold sm:text-[11px] ${valueClass}`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)
// calender = null means the modal is closed

export default function ViewCalenderDetailModal({
  calender,
  onClose,
}: {
  calender: CalenderDetails | null
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {calender && <Body calender={calender} onClose={onClose} />}
    </AnimatePresence>
  )
}

function Body({
  calender, onClose,
}: {
  calender: CalenderDetails
  onClose: () => void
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

  return createPortal(
    // Dark backdrop (fades in 0.25s) with the modal centered on screen.
    // Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, full width on mobile, 448px (max-w-md) from sm screens.
          Fades and scales in from the center in 0.4s */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header: title + close button */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              Booking Details
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              {calender.amenity}
            </p>
          </div>

          {/* Close button: same as the other modals (plain X, soft hover background) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 text-white sm:px-4 sm:py-5 lg:px-5 ${noScrollbar}`}>
          {/* Card: calender details */}
          <div className="overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14]">
            <Row label="Amenity" value={calender.amenity} />
            <Row label="Resident" value={calender.resident} />
            <Row label="Unit" value={calender.unit} />
            <Row label="Date" value={calender.date} />
            <Row label="Time" value={calender.time} />
            <Row
              label="Status"
              value={calender.status}
              valueClass={STATUS_TONE[calender.status] ?? 'text-white'}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}