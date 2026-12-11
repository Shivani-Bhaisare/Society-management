'use client'

import { useEffect } from 'react'
import type { ElementType, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Eye, CalendarDays, CreditCard, Activity } from 'lucide-react'
// Change the path if AmenityApprovals is in another folder
import type { Approval } from '@/Components/AmenityApprovals'

/* ---------- Types ---------- */

// Table row + extra fields shown only in this modal (send them from the API later)
export type ApprovalDetails = Approval & {
  location?: string
  transactionId?: string
  paymentMethod?: string
  paymentDate?: string
}

/* ---------- Helpers ---------- */

// Used only when the row has no location (replace with API data)
const DEFAULT_LOCATION: Record<string, string> = {
  'Badminton Court': 'Sports Complex, Court 1',
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Value colors used in the rows (like the Figma design)
const VALUE_TONE = {
  default: 'text-white',
  amber: 'text-amber-400',
  cyan: 'text-cyan-400',
  green: 'text-emerald-400',
  red: 'text-red-400',
} as const

type Tone = keyof typeof VALUE_TONE

const STATUS_TONE: Record<Approval['status'], Tone> = {
  Pending: 'amber',
  Paid: 'cyan',
  Approved: 'green',
  Rejected: 'red',
}

/* ---------- Small UI parts (same as ViewVehicleModal) ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

// Section title with the small icon box
function SectionTitle({ icon: Icon, title }: { icon: ElementType; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  )
}

// Rounded box that holds a group of rows
function DetailsCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">
      {children}
    </div>
  )
}

// One "label ........ value" row inside a details box
function Row({
  label, value, tone = 'default',
}: {
  label: string
  value: string
  tone?: Tone
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 first:border-t-0 sm:py-2.5">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span
        className={`min-w-0 wrap-break-word text-right text-[11px] font-semibold sm:text-xs ${VALUE_TONE[tone]}`}
      >
        {value || '--'}
      </span>
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewApprovalDetailsModal({
  approval,
  onClose,
  onRecordPayment,
}: {
  approval: ApprovalDetails | null // null = closed
  onClose: () => void
  onRecordPayment?: (approval: ApprovalDetails) => void // "Record Payment" button
}) {
  return (
    <AnimatePresence>
      {approval && (
        <Body approval={approval} onClose={onClose} onRecordPayment={onRecordPayment} />
      )}
    </AnimatePresence>
  )
}

function Body({
  approval, onClose, onRecordPayment,
}: {
  approval: ApprovalDetails
  onClose: () => void
  onRecordPayment?: (approval: ApprovalDetails) => void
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

  const location = approval.location || DEFAULT_LOCATION[approval.amenity] || '--'
  // Payment cannot be recorded again, or for a rejected request
  const paymentClosed = approval.status === 'Paid' || approval.status === 'Rejected'

  return createPortal(
    // Dark backdrop. The modal is centered. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, max 448px wide, max 90% of screen height */}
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
        {/* Header: icon box, amenity name, then resident and flat */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {approval.amenity}
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {approval.resident} · Flat {approval.flat}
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

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="flex flex-col gap-4 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: booking details */}
            <div>
              <SectionTitle icon={CalendarDays} title="Details" />
              <DetailsCard>
                <Row label="Booking date" value={approval.bookingDate} tone="amber" />
                <Row label="Time slot" value={approval.timeSlot} />
                <Row label="Location" value={location} />
                <Row label="Guests" value={String(approval.guests)} />
                <Row label="Status" value={approval.status} tone={STATUS_TONE[approval.status]} />
                <Row label="Amount" value={`₹${approval.amount.toLocaleString('en-IN')}`} />
                <Row label="Requested on" value={approval.requestedAt} />
              </DetailsCard>
            </div>

            {/* Section: payment */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={CreditCard} title="Payment" />
              <DetailsCard>
                <Row label="Transaction ID" value={approval.transactionId ?? ''} />
                <Row label="Method" value={approval.paymentMethod ?? ''} />
                <Row label="Payment date" value={approval.paymentDate ?? ''} />
              </DetailsCard>
            </div>

            {/* Section: activity timeline */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Activity} title="Activity" />
              <DetailsCard>
                <div className="flex gap-2.5 py-1.5">
                  {/* Blue dot with a dashed line below it */}
                  <span className="flex shrink-0 flex-col items-center pt-1">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    <span className="mt-1 h-4 border-l border-dashed border-slate-500" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[11px] font-semibold text-white sm:text-xs">
                      Booking requested by resident
                    </span>
                    <span className="mt-0.5 block text-[9px] text-slate-400 sm:text-[11px]">
                      {approval.requestedAt}
                    </span>
                  </span>
                </div>
              </DetailsCard>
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
            disabled={paymentClosed}
            onClick={() => onRecordPayment?.(approval)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:py-1.5 sm:text-xs"
          >
            <CreditCard className="h-3 w-3" /> Record Payment
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}