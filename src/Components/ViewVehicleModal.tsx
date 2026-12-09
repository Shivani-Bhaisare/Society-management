'use client'

import { useEffect } from 'react'
import type { ElementType, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Car, User, Building2, ParkingSquare, FileText, Pencil, Eye,
} from 'lucide-react'

/* ---------- Types ---------- */

export type VehicleDetails = {
  vehicleId: string // e.g. "VEH-001"
  makeModel: string // e.g. "Hyundai Creta SX"
  color: string // e.g. "White"
  // Vehicle information
  vehicleNumber: string
  vehicleType: string // e.g. "Four Wheeler"
  registrationDate: string // already formatted, e.g. "15 Jun 2024"
  registryStatus: string // "Active" | "Inactive"
  // Registered resident
  residentName: string
  residencyType: string // e.g. "Owner"
  contactNumber: string
  // Associated unit
  tower: string
  unit: string
  association: string
  // Parking allocation status
  parkingSlot: string
  parkingZone: string
  parkingHistory: string
  parkingStatus: string // e.g. "Allocated"
  // Vehicle documents
  documentName: string
  documentMeta: string // e.g. "RC Document · 640 KB · Uploaded 15 Jun 2024"
  createdDate: string
  lastUpdated: string
}

// Default data (same as the Figma design), replace with API data
export const SAMPLE_VEHICLE: VehicleDetails = {
  vehicleId: 'VEH-001',
  makeModel: 'Hyundai Creta SX',
  color: 'White',
  vehicleNumber: 'MH 12 AB 4521',
  vehicleType: 'Four Wheeler',
  registrationDate: '15 Jun 2024',
  registryStatus: 'Active',
  residentName: 'Vikramaditya Deshmukh',
  residencyType: 'Owner',
  contactNumber: '+91 9822014510',
  tower: 'Tower A',
  unit: 'A-101',
  association: 'Linked to existing society unit',
  parkingSlot: 'Tower A',
  parkingZone: 'A-101',
  parkingHistory: 'B1-A04Basement 1 · Tower A 16 Jun 2024 – Present (Active)',
  parkingStatus: 'Allocated',
  documentName: 'RC_MH12AB4521_Creta.pdf',
  documentMeta: 'RC Document · 640 KB · Uploaded 15 Jun 2024',
  createdDate: '15 Jun 2024',
  lastUpdated: '12 Aug 2026',
}

/* ---------- Helpers ---------- */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Value colors used in the rows (like the Figma design)
const VALUE_TONE = {
  default: 'text-white',
  cyan: 'text-cyan-400',
  blue: 'text-blue-500',
  green: 'text-emerald-400',
} as const

type Tone = keyof typeof VALUE_TONE

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

// Section title with the small icon box (same style as ViewReceivableDetailsModal)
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
  label, value, tone = 'default', boldLabel = false, labelTone = 'text-slate-400',
}: {
  label: string
  value: string
  tone?: Tone
  boldLabel?: boolean // some labels are bold in the Figma design
  labelTone?: string // label color class
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 first:border-t-0 sm:py-2.5">
      <span
        className={`shrink-0 text-[10px] sm:text-[11px] ${
          boldLabel ? 'font-semibold text-white' : labelTone
        }`}
      >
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

export default function ViewVehicleModal({
  open,
  onClose,
  onEdit,
  onViewDocument,
  vehicle = SAMPLE_VEHICLE,
}: {
  open: boolean
  onClose: () => void
  onEdit?: (vehicle: VehicleDetails) => void
  onViewDocument?: (vehicle: VehicleDetails) => void // "View RC" button
  vehicle?: VehicleDetails
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          onEdit={onEdit}
          onViewDocument={onViewDocument}
          vehicle={vehicle}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onEdit, onViewDocument, vehicle,
}: {
  onClose: () => void
  onEdit?: (vehicle: VehicleDetails) => void
  onViewDocument?: (vehicle: VehicleDetails) => void
  vehicle: VehicleDetails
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

  // "Hyundai Creta SX · White" (skips empty parts)
  const titleLine = [vehicle.makeModel, vehicle.color].filter(Boolean).join(' · ')
  // "VEH-001 Four Wheeler" (skips empty parts)
  const subLine = [vehicle.vehicleId, vehicle.vehicleType].filter(Boolean).join(' ')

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
        {/* Header: icon box, vehicle name + color, then vehicle ID and type */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {titleLine || 'Vehicle Details'}
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {subLine || 'Registered vehicle details'}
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
            {/* Section: vehicle information */}
            <div>
              <SectionTitle icon={Car} title="Vehicle Information" />
              <DetailsCard>
                <Row label="Vehicle Number" value={vehicle.vehicleNumber} />
                <Row label="Vehicle Type" value={vehicle.vehicleType} boldLabel />
                <Row label="Make & Model" value={vehicle.makeModel} />
                <Row label="Color" value={vehicle.color} />
                <Row label="Registration Date" value={vehicle.registrationDate} />
                <Row
                  label="Registry Status"
                  value={vehicle.registryStatus}
                  tone={vehicle.registryStatus === 'Active' ? 'cyan' : 'default'}
                  labelTone="text-cyan-400"
                />
              </DetailsCard>
            </div>

            {/* Section: registered resident */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={User} title="Registered Resident" />
              <DetailsCard>
                <Row label="Resident Name" value={vehicle.residentName} />
                <Row label="Residency Type" value={vehicle.residencyType} boldLabel />
                <Row label="Contact Number" value={vehicle.contactNumber} />
              </DetailsCard>
            </div>

            {/* Section: associated unit */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Building2} title="Associated Unit" />
              <DetailsCard>
                <Row label="Tower / Block" value={vehicle.tower} />
                <Row label="Unit / Flat" value={vehicle.unit} boldLabel />
                <Row label="Association" value={vehicle.association} />
              </DetailsCard>
            </div>

            {/* Section: parking allocation status */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={ParkingSquare} title="Parking Allocation Status" />
              <DetailsCard>
                <Row label="Linked Parking Slot" value={vehicle.parkingSlot} />
                <Row label="Parking Zone" value={vehicle.parkingZone} boldLabel />
                <Row label="Parking Allocation History" value={vehicle.parkingHistory} />
                <Row label="Status" value={vehicle.parkingStatus} tone="green" />
              </DetailsCard>
            </div>

            {/* Section: vehicle documents */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={FileText} title="Vehicle Documents" />

              {/* Dashed document card with the "View RC" button */}
              <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] px-3 py-2">
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[11px] font-semibold text-white sm:text-xs">
                    {vehicle.documentName || '-'}
                  </span>
                  <span className="mt-0.5 block text-[9px] text-slate-400 sm:text-[11px]">
                    {vehicle.documentMeta || '-'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onViewDocument?.(vehicle)}
                  className="shrink-0 cursor-pointer rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90 sm:text-[11px]"
                >
                  View RC
                </button>
              </div>

              {/* Created and last updated dates */}
              <div className="mt-2">
                <DetailsCard>
                  <Row label="Created Date" value={vehicle.createdDate} />
                  <Row label="Last Updated" value={vehicle.lastUpdated} />
                </DetailsCard>
              </div>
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
            onClick={() => onEdit?.(vehicle)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}