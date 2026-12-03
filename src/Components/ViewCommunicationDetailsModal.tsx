'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Megaphone, ClipboardList } from 'lucide-react'

// Data shown in the modal (map your row to this shape)
export type CommunicationDetails = {
  title: string
  channel: string
  status: string
  audience: string
  createdOn: string
  createdBy: string
  // Message typed in the Create / Edit form (shown only when it is not empty)
  message?: string
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// One "label ........ value" row inside the details card
function Row({
  label, value, highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 sm:py-3">
      <span
        className={`shrink-0 text-[10px] sm:text-[11px] ${
          highlight ? 'text-amber-400' : 'text-slate-400'
        }`}
      >
        {label}
      </span>
      <span className="min-w-0 break-words text-right text-[11px] font-semibold text-white sm:text-xs">
        {value}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewCommunicationDetailsModal({
  open, onClose, communication,
}: {
  open: boolean
  onClose: () => void
  communication: CommunicationDetails | null
}) {
  return (
    <AnimatePresence>
      {open && communication && (
        <Body onClose={onClose} data={communication} />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, data,
}: {
  onClose: () => void
  data: CommunicationDetails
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
        {/* Header (shows the communication title) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Megaphone className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{data.title}</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Communication details</p>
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: details */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ClipboardList className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Details</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Channel, status, audience, creator and message</p>
              </div>
            </div>

            {/* Detail rows */}
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Channel" value={data.channel} />
              <Row label="Status" value={data.status} />
              <Row label="Audience" value={data.audience} />
              <Row label="Created On" value={data.createdOn} />
              <Row label="Create By" value={data.createdBy} highlight />

              {/* Message typed in the form (long text wraps and keeps line breaks) */}
              {data.message?.trim() && (
                <div className="border-t border-[#272D39] pt-2.5 sm:pt-3">
                  <span className="block text-[10px] text-slate-400 sm:text-[11px]">
                    Message
                  </span>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-white sm:text-xs">
                    {data.message}
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Bottom spacing so the card does not touch the modal edge */}
        <div className="h-3 shrink-0 sm:h-4 lg:h-5" />
      </motion.div>
    </motion.div>,
    document.body,
  )
}