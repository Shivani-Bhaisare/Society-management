'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronDown, Clock, Save } from 'lucide-react'

// Types

// Values the user can change in the form
export type StaffAttendanceFormValues = {
  status: string // "Present" | "Absent" | "Late" | "On Leave" | "Not Marked"
  checkIn: string // time in "HH:mm" (24h) format, "" = not set
  checkOut: string // time in "HH:mm" (24h) format, "" = not set (optional)
  reason: string // correction reason (required)
}

export type EditAttendanceDetails = {
  staffName: string // header sub title: "Ramesh Kumar"
  // "Previous Values" card (read only)
  previousStatus: string // badge text, e.g. "Present"
  previousCheckIn: string // e.g. "07:14"
  previousCheckOut: string // e.g. "07:14"
  // Initial values of the form (optional, blank if not passed)
  status?: string
  checkIn?: string
  checkOut?: string
}

// Blank data (used if no record is passed)
export const EMPTY_EDIT_ATTENDANCE: EditAttendanceDetails = {
  staffName: '',
  previousStatus: '',
  previousCheckIn: '',
  previousCheckOut: '',
  status: 'Present',
  checkIn: '',
  checkOut: '',
}

// Options of the Status dropdown
const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'On Leave', 'Not Marked']

// Badge colors for the "Previous Values" card (based on the previous status)
const BADGE_TONE: Record<string, string> = {
  Present: 'bg-emerald-100 text-emerald-600',
  Late: 'bg-amber-100 text-amber-600',
  Absent: 'bg-red-100 text-red-600',
  'On Leave': 'bg-slate-200 text-slate-600',
  'Not Marked': 'bg-slate-200 text-slate-600',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

// Input / select / textarea style
const field =
  'w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-[11px] text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60 sm:text-xs'

// Small label above every field
function Label({ text, htmlFor }: { text: string; htmlFor: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[10px] font-semibold text-white sm:text-[11px]"
    >
      {text}
    </label>
  )
}

// Modal wrapper (handles open / close animation)

export default function EditStaffAttendanceModal({
  open,
  onClose,
  onSave,
  record = EMPTY_EDIT_ATTENDANCE,
}: {
  open: boolean
  onClose: () => void
  onSave?: (values: StaffAttendanceFormValues) => void
  record?: EditAttendanceDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} record={record} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, record,
}: {
  onClose: () => void
  onSave?: (values: StaffAttendanceFormValues) => void
  record: EditAttendanceDetails
}) {
  // Form state (status starts with the record value, time inputs always start blank)
  const [status, setStatus] = useState(record.status || 'Present')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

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

  // Validate and save (correction reason is required)
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Correction reason is required')
      return
    }
    onSave?.({ status, checkIn, checkOut, reason: reason.trim() })
    onClose()
  }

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
        {/* Header: "Edit Attendance" + staff name */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              Edit Attendance
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              {record.staffName}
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

        {/* Form (scrollable body + fixed footer buttons) */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable body (scrollbar hidden) */}
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
            {/* Card: previous values (read only) */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] font-semibold text-white sm:text-xs">
                  Previous Values
                </p>
                <p className="mt-1.5 flex flex-wrap gap-x-3 text-[9px] text-slate-300 sm:text-[11px]">
                  <span>Check in {record.previousCheckIn || '--'}</span>
                  <span>Check Out {record.previousCheckOut || '--'}</span>
                </p>
              </div>
              {record.previousStatus && (
                <span
                  className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
                    BADGE_TONE[record.previousStatus] ?? BADGE_TONE['Not Marked']
                  }`}
                >
                  {record.previousStatus}
                </span>
              )}
            </div>

            {/* Card: edit fields */}
            <div className="mt-3 flex flex-col gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3 sm:p-3.5">
              {/* Status dropdown */}
              <div>
                <Label text="Status" htmlFor="att-status" />
                <div className="relative">
                  <select
                    id="att-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className={`${field} cursor-pointer appearance-none pr-9`}
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o} value={o} className="bg-[#10131A]">
                        {o}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
                </div>
              </div>

              {/* Check-in + check-out (stacked on mobile, side by side from sm) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label text="Check - in" htmlFor="att-check-in" />
                  <div className="relative">
                    <input
                      id="att-check-in"
                      type="time"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      className={`${field} pr-9 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden`}
                    />
                    <Clock className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300" />
                  </div>
                </div>

                <div>
                  <Label text="Check Out (optional)" htmlFor="att-check-out" />
                  <div className="relative">
                    <input
                      id="att-check-out"
                      type="time"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      className={`${field} pr-9 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden`}
                    />
                    <Clock className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300" />
                  </div>
                </div>
              </div>

              {/* Correction reason (required) */}
              <div>
                <Label text="Correction Reason *" htmlFor="att-reason" />
                <textarea
                  id="att-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="e.g. Supervisor Confirmed Staff Arrived at 07:15"
                  className={`${field} resize-none ${
                    error ? 'border-red-500/60 focus:border-red-500/60' : ''
                  }`}
                />
                {error && (
                  <p className="mt-1 text-[10px] text-red-400">{error}</p>
                )}
              </div>
            </div>

            {/* Bottom spacing so the card does not touch the footer */}
            <div className="h-3 sm:h-4" />
          </div>

          {/* Footer buttons (same style as the View Details modal):
              Cancel (outline) + Save Changes (gradient), with a top border line */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:px-5">
            <button
              type="button"
              onClick={onClose}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] bg-[#10131A] px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:flex-none sm:text-xs"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:flex-none sm:text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>,
    document.body,
  )
}