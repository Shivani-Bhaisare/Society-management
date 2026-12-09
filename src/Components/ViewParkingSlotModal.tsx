'use client'

import { useEffect } from 'react'
import type { ElementType, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Eye, ParkingSquare, UserCheck, History, Pencil, Unlock,
} from 'lucide-react'

/* ---------- Types ---------- */

// One row of the allocation history list
export type AllocationHistoryItem = {
  flat: string // e.g. "A-602"
  resident: string // e.g. "Swati Nair"
  vehicle: string // e.g. "MH 12 CC 2760"
  from: string // e.g. "06 Jun 2024"
  to: string // e.g. "Present"
}

export type ParkingSlotDetails = {
  slotId: string // e.g. "P-A-001"
  // Slot details
  parkingType: string // e.g. "Covered"
  level: string // e.g. "Basement 2"
  tower: string // e.g. "Tower A"
  status: string // e.g. "Occupied"
  location: string // e.g. "Bay 6, Row D"
  remarks: string
  size: string // e.g. "2.5m × 5.0m"
  // Current allocation
  linkedFlat: string
  owner: string // e.g. "Swati Nair (Owner)"
  vehicleNumber: string
  vehicleName: string
  allocationDate: string // already formatted, e.g. "06 Jun 2024"
  allocationRemarks: string
  // Allocation history
  history: AllocationHistoryItem[]
}

// Default data (same as the Figma design), replace with API data
export const SAMPLE_PARKING_SLOT: ParkingSlotDetails = {
  slotId: 'P-A-001',
  parkingType: 'Covered',
  level: 'Basement 2',
  tower: 'Tower A',
  status: 'Occupied',
  location: 'Bay 6, Row D',
  remarks: '--',
  size: '2.5m × 5.0m',
  linkedFlat: 'A-101',
  owner: 'Swati Nair (Owner)',
  vehicleNumber: 'MP 04 SG 4455',
  vehicleName: 'Honda City',
  allocationDate: '06 Jun 2024',
  allocationRemarks: '--',
  history: [
    {
      flat: 'A-602',
      resident: 'Swati Nair',
      vehicle: 'MH 12 CC 2760',
      from: '06 Jun 2024',
      to: 'Present',
    },
  ],
}

/* ---------- Helpers ---------- */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Value colors used in the rows (like the Figma design)
const VALUE_TONE = {
  default: 'text-white',
  orange: 'text-amber-400',
  cyan: 'text-cyan-400',
} as const

type Tone = keyof typeof VALUE_TONE

/* ---------- Small UI parts ---------- */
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
  label, value, tone = 'default', labelTone = 'text-slate-400',
}: {
  label: string
  value: string
  tone?: Tone
  labelTone?: string // label color class
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 first:border-t-0 sm:py-2.5">
      <span className={`shrink-0 text-[10px] sm:text-[11px] ${labelTone}`}>
        {label}
      </span>
      <span
        className={`min-w-0 wrap-break-word text-right text-[11px] font-semibold sm:text-xs ${VALUE_TONE[tone]}`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewParkingSlotModal({
  open,
  onClose,
  onEdit,
  onRelease,
  slot = SAMPLE_PARKING_SLOT,
}: {
  open: boolean
  onClose: () => void
  onEdit?: (slot: ParkingSlotDetails) => void // "Edit Slot Details" button
  onRelease?: (slot: ParkingSlotDetails) => void // "Release Slot" button
  slot?: ParkingSlotDetails
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body onClose={onClose} onEdit={onEdit} onRelease={onRelease} slot={slot} />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onEdit, onRelease, slot,
}: {
  onClose: () => void
  onEdit?: (slot: ParkingSlotDetails) => void
  onRelease?: (slot: ParkingSlotDetails) => void
  slot: ParkingSlotDetails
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

  // "Covered parking · Basement 2 · Tower A" (skips empty parts)
  const subLine = [
    slot.parkingType ? `${slot.parkingType} parking` : '',
    slot.level,
    slot.tower,
  ]
    .filter(Boolean)
    .join(' · ')

  return createPortal(
    // Dark backdrop (fades in 0.25s). The modal is centered. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, max 448px wide, max 90% of screen height.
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
        {/* Header: icon box, slot id, then parking type, level and tower */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {slot.slotId || 'Parking Slot Details'}
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {subLine || 'Parking slot details'}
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
            {/* Section: slot details */}
            <div>
              <SectionTitle icon={ParkingSquare} title="Slot Details" />
              <DetailsCard>
                <Row label="Parking Type" value={slot.parkingType} tone="orange" />
                <Row label="Parking Level" value={slot.level} />
                <Row label="Tower / Block" value={slot.tower} />
                <Row label="Status" value={slot.status} />
                <Row label="Location" value={slot.location} />
                <Row label="Remarks" value={slot.remarks} />
                <Row
                  label="Slot Size"
                  value={slot.size}
                  tone="cyan"
                  labelTone="text-cyan-400"
                />
              </DetailsCard>
            </div>

            {/* Section: current allocation */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={UserCheck} title="Current Allocation" />
              <DetailsCard>
                <Row label="Linked Flat" value={slot.linkedFlat} tone="orange" />
                <Row label="Owner / Resident" value={slot.owner} />
                <Row label="Vehicle Registration" value={slot.vehicleNumber} />
                <Row label="Vehicle" value={slot.vehicleName} />
                <Row label="Allocation Date" value={slot.allocationDate} />
                <Row label="Remarks" value={slot.allocationRemarks} />
              </DetailsCard>
            </div>

            {/* Section: allocation history */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={History} title="Allocation History" />
              <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
                {slot.history.length === 0 ? (
                  <p className="text-[11px] text-slate-500 sm:text-xs">
                    No allocation history
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {slot.history.map((h, i) => (
                      <li key={`${h.flat}-${i}`} className="flex items-start gap-2.5">
                        {/* Blue dot */}
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                        <span className="min-w-0 leading-tight">
                          <span className="block text-[11px] font-semibold text-white sm:text-xs">
                            {[h.flat, h.resident].filter(Boolean).join(' · ')}
                          </span>
                          <span className="mt-0.5 block text-[9px] text-slate-400 sm:text-[11px]">
                            {[h.vehicle, `${h.from} → ${h.to}`]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={() => onEdit?.(slot)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Slot Details
          </button>
          <button
            type="button"
            onClick={() => onRelease?.(slot)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Unlock className="h-3 w-3" /> Release Slot
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}