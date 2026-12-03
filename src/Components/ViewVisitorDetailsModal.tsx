'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Eye } from 'lucide-react'

/* ---------- Config ---------- */

// Section heading text (copied from the Figma design, change here if needed)
const SECTION_INFO = 'Visit Information'
const SECTION_TIMELINE = 'Entry Timeline'
const SECTION_NOTES = 'Security Notes'
const EMPTY_NOTES = 'No Notes Have Been Added for This Visit.'

// Visitor data that this popup needs (the Visitor Records table row fits this type)
export type ViewableVisitor = {
  id: number
  visitorId: string // example: "VIS-20688"
  name: string // example: "Kathryn Murphy"
  type: string // example: "Delivery Boy" | "Guest" | "Cab / Rider"
  flat: string // example: "Flat No A - 420"
  enterTime: string // example: "10:44 AM"
  exitTime?: string // example: "11:44 PM"
  gate: string // example: "Main Gate"
  status: string // Checked In | Checked Out | Pending | Rejected
  // Optional extra details (fallback "-" is shown when missing)
  approval?: string // example: "Resident Approval"
  purpose?: string // example: "Parcel Delivery"
  vehicleNumber?: string // example: "MP40SG0001"
  mobile?: string // example: "+91 8717859885"
  notes?: string // security notes text
  // Custom timeline, otherwise it is built from the fields above
  timeline?: { title: string; sub: string }[]
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

// Build a default timeline when the page does not send one
function buildTimeline(v: ViewableVisitor) {
  if (v.timeline && v.timeline.length) return v.timeline

  const list = [
    {
      title: `Visitor Registered at ${v.gate}`,
      sub: `Today, ${v.enterTime} · ${v.gate}`,
    },
  ]
  if (v.status !== 'Pending' && v.status !== 'Rejected') {
    list.push({
      title: 'Entry Approved by Resident',
      sub: `Approval received at ${v.enterTime}`,
    })
  }
  if (v.status === 'Rejected') {
    list.push({ title: 'Entry Rejected', sub: `Rejected at ${v.enterTime}` })
  }
  if (v.status === 'Checked Out' && v.exitTime) {
    list.push({ title: 'Visitor Checked Out', sub: `Exit at ${v.exitTime}` })
  }
  return list
}

/* ---------- Styles ---------- */
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

// Section heading with blue bar on the left (like the Figma design)
function SectionTitle({ title }: { title: string }) {
  return (
    <div className="mb-2 mt-4 flex items-center gap-2 first:mt-0">
      <span className="h-4 w-0.75 shrink-0 rounded-full bg-[#4DA3FF]" />
      <h3 className="text-xs font-bold text-white sm:text-sm">{title}</h3>
    </div>
  )
}

// One row inside the "Visit Information" box (label left, value right)
function Row({
  label, value, tone, extra, last,
}: {
  label: string
  value?: string
  tone?: string // tailwind text colour class for the value
  extra?: string // small cyan text after the value (example: Resident Approval)
  last?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3 py-2.5 text-[10px] sm:text-[11px] ${
        last ? '' : 'border-b border-[#272D39]'
      }`}
    >
      <span className="shrink-0 text-slate-300">{label}</span>
      <span className="flex min-w-0 flex-wrap items-center justify-end gap-x-1.5 text-right font-semibold">
        <span className={`wrap-break-word ${tone || 'text-white'}`}>{value || '-'}</span>
        {extra && <span className="text-[#22B8F0]">- {extra}</span>}
      </span>
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewVisitorDetailsModal({
  visitor, onClose, onExit,
}: {
  visitor: ViewableVisitor | null // null = modal closed
  onClose: () => void
  onExit?: (visitor: ViewableVisitor) => void // optional: runs when "Exit" is clicked
}) {
  return (
    <AnimatePresence>
      {visitor && (
        <Body key={visitor.id} visitor={visitor} onClose={onClose} onExit={onExit} />
      )}
    </AnimatePresence>
  )
}

function Body({
  visitor, onClose, onExit,
}: {
  visitor: ViewableVisitor
  onClose: () => void
  onExit?: (visitor: ViewableVisitor) => void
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

  // Exit button: custom handler from the page (optional), then close the modal
  const handleExit = () => {
    if (onExit) onExit(visitor)
    onClose()
  }

  const timeline = buildTimeline(visitor)

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered on screen, max 448px wide, scales + fades in from the center */}
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{visitor.name}</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">{visitor.visitorId}</p>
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
            {/* Visit information */}
            <SectionTitle title={SECTION_INFO} />
            <div className="overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14]">
              <Row label="Visitor Type" value={visitor.type} />
              <Row label="Visitor Flat" value={visitor.flat} extra={visitor.approval} />
              <Row label="Enter Gate" value={visitor.gate} />
              <Row label="Purpose" value={visitor.purpose} tone="text-orange-400" />
              <Row label="Vehicle Number" value={visitor.vehicleNumber} />
              <Row label="Mobile Number" value={visitor.mobile} last />
            </div>

            {/* Entry timeline */}
            <SectionTitle title={SECTION_TIMELINE} />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3">
              <ul className="relative space-y-3.5">
                {/* Vertical line joining the dots */}
                {timeline.length > 1 && (
                  <span className="absolute left-0.75 top-1.5 bottom-1.5 w-px bg-[#272D39]" />
                )}
                {timeline.map((t, i) => (
                  <li key={i} className="relative flex items-start gap-2.5">
                    <span className="relative z-10 mt-1 h-1.75 w-1.75 shrink-0 rounded-full border border-emerald-400 bg-[#0B0E14] ring-2 ring-emerald-400/20" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-white sm:text-[11px]">{t.title}</p>
                      <p className="text-[9px] text-slate-400 sm:text-[10px]">{t.sub}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Security notes */}
            <SectionTitle title={SECTION_NOTES} />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 text-[10px] text-slate-200 sm:text-[11px]">
              {visitor.notes?.trim() ? visitor.notes : EMPTY_NOTES}
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExit}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Exit
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}