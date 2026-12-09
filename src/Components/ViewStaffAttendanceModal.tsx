'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

// Types

// One entry inside the "Record History" list
export type AttendanceHistoryItem = {
  title: string // e.g. "Recorded as Present"
  meta: string // e.g. "28 Oct, 07:00 AM · Supervisor"
}

export type StaffAttendanceDetails = {
  staffName: string // header title: "Ramesh Kumar"
  staffMeta: string // sub title: "HK-1024 · Tower A"
  // Attendance rows
  attendanceDate: string // e.g. "28-Oct-2026"
  status: string // "Present" | "Absent" | "Late" | "On Leave"
  checkIn: string // e.g. "07:00 PM"
  source: string // e.g. "Supervisor Entry"
  instruction: string // highlighted row value, e.g. "28-Oct-26 07:00 PM"
  instructionLabel?: string // highlighted row label (default: "Instruction")
  // Record history
  history: AttendanceHistoryItem[]
}

// Blank data (used if no record is passed)
export const EMPTY_ATTENDANCE: StaffAttendanceDetails = {
  staffName: '',
  staffMeta: '',
  attendanceDate: '',
  status: '',
  checkIn: '',
  source: '',
  instruction: '',
  instructionLabel: 'Instruction',
  history: [],
}

// Text color of the "Status" value (based on the attendance status)
const STATUS_TONE: Record<string, string> = {
  Present: 'text-emerald-400',
  Late: 'text-amber-400',
  Absent: 'text-red-400',
  'On Leave': 'text-slate-300',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: blue-500 / cyan-400

// Section heading with the blue accent bar on the left (like the Figma design)
function SectionTitle({
  title, className = '',
}: {
  title: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2 ${className}`}>
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
    </div>
  )
}

// One "label ........ value" row inside the details card
function Row({
  label, value, valueClass = 'text-white', highlight = false,
}: {
  label: string
  value: string
  valueClass?: string // custom color for the value (e.g. status color)
  highlight?: boolean // cyan label + value (used for the "Instruction" row)
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] px-3 py-2.5 first:border-t-0 sm:px-3.5 sm:py-3">
      <span
        className={`shrink-0 text-[10px] sm:text-[11px] ${
          highlight ? 'text-cyan-400' : 'text-slate-300'
        }`}
      >
        {label}
      </span>
      <span
        className={`min-w-0 break-words text-right text-[10px] font-semibold sm:text-[11px] ${
          highlight ? 'text-cyan-400' : valueClass
        }`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewStaffAttendanceModal({
  open,
  onClose,
  record = EMPTY_ATTENDANCE,
}: {
  open: boolean
  onClose: () => void
  record?: StaffAttendanceDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} record={record} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, record,
}: {
  onClose: () => void
  record: StaffAttendanceDetails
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
        {/* Header: staff name + staff id / tower */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              {record.staffName}
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              {record.staffMeta}
            </p>
          </div>

          {/* Close button: same as the AMC modal (plain X, soft hover background) */}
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
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          {/* Card: attendance details */}
          <div className="overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14]">
            <Row label="Attendance Date" value={record.attendanceDate} />
            <Row
              label="Status"
              value={record.status}
              valueClass={STATUS_TONE[record.status] ?? 'text-white'}
            />
            <Row label="Check - in" value={record.checkIn} />
            <Row label="Source" value={record.source} />
            <Row
              label={record.instructionLabel || 'Instruction'}
              value={record.instruction}
              highlight
            />
          </div>

          {/* Section: record history */}
          <SectionTitle title="Record History" className="mt-5" />
          {record.history.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {record.history.map((item, i) => (
                <li
                  key={`${item.title}-${i}`}
                  className="flex items-start gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5 sm:px-3.5"
                >
                  {/* Small blue timeline dot */}
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[10px] font-semibold text-white sm:text-[11px]">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[9px] text-slate-400 sm:text-[10px]">
                      {item.meta}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] px-3 py-3 text-center text-[10px] text-slate-400 sm:text-[11px]">
              No history available
            </p>
          )}

          {/* Bottom spacing so the card does not touch the modal edge */}
          <div className="h-4 sm:h-5" />
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}