// File: src/Components/UndeliveryParcelDetailsModal.tsx
'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ShieldCheck, X } from 'lucide-react'
import type { ParcelDetails } from '@/Components/ViewParcelDetailsModal'

/* ---------- Types ---------- */

// Same data as the View Parcel Details popup + the exception fields
export type UndeliveryParcelDetails = ParcelDetails & {
  exceptionReason?: string // example: "Uncollected for over 4 days."
  exceptionNotes?: string // free text notes (blank by default)
}

// Data sent back when "Save Notes" is clicked
export type UndeliveryExceptionPayload = {
  id: string
  reason: string
  notes: string
}

/* ---------- Config ---------- */

// The 5 workflow steps (label + small text under it)
const STEPS = [
  { label: 'Parcel Received', sub: 'Guard App' },
  { label: 'Flat Selected', sub: 'Recorded status' },
  { label: 'Resident Notification', sub: 'Recorded status' },
  { label: 'OTP Verification', sub: 'Recorded status' },
  { label: 'Delivered', sub: 'Verified handover' },
]

// Look of each step for an undelivered parcel:
// done = blue + check | active = blue + number | alert = red | pending = white
type StepTone = 'done' | 'active' | 'alert' | 'pending'
const STEP_TONES: StepTone[] = ['done', 'done', 'active', 'alert', 'pending']

const STEP_CLASS: Record<StepTone, string> = {
  done: 'bg-blue-600 text-white',
  active: 'bg-blue-600 text-white',
  alert: 'bg-red-600 text-white ring-2 ring-red-400/70',
  pending: 'bg-white text-[#0B0E14]',
}

// Text colour for the notification value
const NOTIFICATION_COLOR: Record<string, string> = {
  Sent: 'text-emerald-400',
  Failed: 'text-red-500',
  Pending: 'text-red-500',
}

// Default text shown in the exception box (used only when no value is passed)
const DEFAULT_REASON = 'Uncollected for over 4 days.'

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF / #4DA3FF

// Section title with the blue bar on the left
function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="border-l-2 border-blue-500 pl-2 text-xs font-bold text-white sm:text-sm">
      {title}
    </h3>
  )
}

// Bordered card that holds the rows (light outline like the design)
function InfoCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-white/70 bg-[#10131A]">{children}</div>
  )
}

// One row: label on the left, value on the right
function InfoRow({
  label, value, accent, valueClass,
}: {
  label: string
  value?: string
  accent?: boolean // cyan label + value (Current Status, Verified By)
  valueClass?: string // custom value colour (example: green for "Sent")
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#272D39] px-3 py-2 last:border-b-0">
      <span className={`shrink-0 text-[10px] ${accent ? 'text-cyan-400' : 'text-slate-300'}`}>
        {label}
      </span>
      <span
        className={`min-w-0 text-right text-[10px] font-semibold ${
          valueClass ?? (accent ? 'text-cyan-400' : 'text-white')
        }`}
      >
        {value || '--'}
      </span>
    </div>
  )
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function UndeliveryParcelDetailsModal({
  parcel, onClose, onSave,
}: {
  parcel: UndeliveryParcelDetails | null // null = popup closed
  onClose: () => void
  onSave?: (data: UndeliveryExceptionPayload) => void // called by "Save Notes"
}) {
  return (
    <AnimatePresence>
      {parcel && (
        // key makes the popup (and its form) reset when another parcel is selected
        <Body key={parcel.id} parcel={parcel} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  )
}

function Body({
  parcel, onClose, onSave,
}: {
  parcel: UndeliveryParcelDetails
  onClose: () => void
  onSave?: (data: UndeliveryExceptionPayload) => void
}) {
  // Exception form values (prefilled from the parcel)
  const [reason, setReason] = useState(parcel.exceptionReason ?? DEFAULT_REASON)
  const [notes, setNotes] = useState(parcel.exceptionNotes ?? '')

  // Status history like the design (newest first):
  // OTP Verified — Delivered, Resident Notification Sent, Flat Selected, Parcel Received.
  // If the data has no "OTP Verified" line, it is added on top.
  const hasOtpLine = parcel.history.some((h) => h.title.startsWith('OTP Verified'))
  const history = hasOtpLine
    ? parcel.history
    : [
        {
          title: 'OTP Verified — Delivered',
          meta: `${parcel.receivedAt} · ${parcel.receivingGuard} (Guard App)`,
        },
        ...parcel.history,
      ]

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

  // Save the exception + notes, then close the popup
  const handleSave = () => {
    onSave?.({ id: parcel.id, reason: reason.trim(), notes: notes.trim() })
    onClose()
  }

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
        {/* Header: parcel title + courier, close button on the right */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">{parcel.parcelType}</h2>
            <p className="truncate text-[10px] text-slate-300 sm:text-xs">{parcel.courier}</p>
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
          <div className="flex flex-col gap-4">
            {/* Parcel Workflow: 5 steps joined by a dashed line (step 4 is red) */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Parcel Workflow" />
              <InfoCard>
                <div className="relative px-2 py-3">
                  {/* Dashed line behind the circles */}
                  <span className="absolute left-[10%] right-[10%] top-5.5 border-t border-dashed border-slate-500" />
                  <ol className="relative grid grid-cols-5 gap-1">
                    {STEPS.map((s, i) => {
                      const tone = STEP_TONES[i]
                      return (
                        <li key={s.label} className="flex flex-col items-center text-center">
                          <span
                            className={`z-10 flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${STEP_CLASS[tone]}`}
                          >
                            {tone === 'done' ? <Check className="h-3 w-3" /> : i + 1}
                          </span>
                          <span className="mt-1.5 text-[8px] font-semibold leading-tight text-white">
                            {s.label}
                          </span>
                          <span className="mt-0.5 text-[7px] leading-tight text-slate-500">{s.sub}</span>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              </InfoCard>
            </div>

            {/* Parcel Information */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Parcel Information" />
              <InfoCard>
                <InfoRow label="Courier / Service" value={parcel.courier} />
                <InfoRow label="Parcel Type" value={parcel.parcelType} />
                <InfoRow label="Received" value={parcel.receivedAt} />
                <InfoRow label="Receiving Guard" value={parcel.receivingGuard} />
                {/* Status is shown in red for an undelivered parcel */}
                <InfoRow label="Current Status" value={parcel.status} valueClass="text-red-500" accent />

                {/* Parcel photo box */}
                <div className="p-2">
                  <div className="rounded-lg border border-white/70 p-1.5">
                    {parcel.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={parcel.photoUrl}
                        alt="Parcel"
                        className="h-28 w-full rounded-md border border-[#272D39] object-cover"
                      />
                    ) : (
                      <div className="flex h-28 flex-col items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#0B0E14]">
                        <ShieldCheck className="h-4 w-4 text-blue-500" />
                        <p className="text-[9px] font-semibold text-white">
                          Parcel photo captured in Guard App
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </InfoCard>
            </div>

            {/* Resident Information */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Resident Information" />
              <InfoCard>
                <InfoRow label="Resident" value={parcel.resident} />
                <InfoRow label="Tower / Flat" value={parcel.flat} />
              </InfoCard>
            </div>

            {/* Delivery Information */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Delivery Information" />
              <InfoCard>
                <InfoRow
                  label="Notification"
                  value={parcel.notification}
                  valueClass={NOTIFICATION_COLOR[parcel.notification] ?? 'text-white'}
                />
                <InfoRow label="Handover" value={parcel.handover} />
                <InfoRow label="Pickup Date & Time" value={parcel.pickupAt} />
                <InfoRow label="Verification" value={parcel.verification} />
                <InfoRow label="Verified By" value={parcel.verifiedBy} accent />
              </InfoCard>
            </div>

            {/* Delivery Exception: reason + notes + Save Notes button */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Delivery Exception" />
              <InfoCard>
                <div className="flex flex-col gap-2.5 p-3">
                  {/* Exception reason */}
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    aria-label="Exception reason"
                    className="w-full rounded-lg border border-white/70 bg-[#0B0E14] px-3 py-2 text-[10px] font-medium text-white outline-none transition focus:border-[#6C63FF]"
                  />

                  {/* Notes */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-semibold text-white">Notes</label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add an Delivery Exception (e.g. Resident requested hold units every Friday)"
                      className={`w-full resize-none rounded-lg border border-white/70 bg-[#0B0E14] px-3 py-2 text-[10px] text-white outline-none transition placeholder:text-slate-500 focus:border-[#6C63FF] ${noScrollbar}`}
                    />
                  </div>

                  {/* Save Notes button (right aligned) */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSave}
                      className="cursor-pointer rounded-full bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90"
                    >
                      Save Notes
                    </button>
                  </div>
                </div>
              </InfoCard>
            </div>

            {/* Status History: dots joined by a dashed line */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Status History" />
              <InfoCard>
                <ul className="p-3">
                  {history.map((h, i) => {
                    const isLast = i === history.length - 1
                    return (
                      <li key={`${h.title}-${i}`} className={`relative pl-5 ${isLast ? '' : 'pb-3.5'}`}>
                        {/* Dashed line down to the next dot */}
                        {!isLast && (
                          <span className="absolute bottom-0 left-[3px] top-3 border-l border-dashed border-slate-500" />
                        )}
                        {/* Blue dot */}
                        <span className="absolute left-0 top-1 h-2 w-2 rounded-full bg-blue-600" />
                        <p className="text-[10px] font-semibold text-white">{h.title}</p>
                        <p className="mt-0.5 text-[9px] text-slate-400">{h.meta}</p>
                      </li>
                    )
                  })}
                </ul>
              </InfoCard>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}