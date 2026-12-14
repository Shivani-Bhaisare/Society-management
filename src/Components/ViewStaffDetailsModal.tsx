'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Pencil } from 'lucide-react'

// Types

export type StaffDetails = {
  staffId: string // e.g. "ID-001"
  name: string // e.g. "Amit Sharma"
  photoUrl?: string // profile photo, if available
  designation: string // e.g. "Security Guard"
  department: string // e.g. "Security"
  status: string // "Active" | "On Leave" | "Inactive"
  // Personal information
  dob: string // already formatted, e.g. "4 Jun 1991"
  gender: string
  mobile: string
  alternateContact: string
  address: string
  // Employment information
  employmentType: string // e.g. "Full-Time"
  joiningDate: string // e.g. "14 Mar 2021"
  serviceTenure: string // e.g. "5 yrs 8 mos"
  lastUpdated: string // e.g. "12 Oct 2026"
  // Emergency contact
  contactPerson: string
  relationship: string
  emergencyNumber: string
}

// Blank data (used if no staff is passed)
export const EMPTY_STAFF: StaffDetails = {
  staffId: '',
  name: '',
  photoUrl: '',
  designation: '',
  department: '',
  status: '',
  dob: '',
  gender: '',
  mobile: '',
  alternateContact: '',
  address: '',
  employmentType: '',
  joiningDate: '',
  serviceTenure: '',
  lastUpdated: '',
  contactPerson: '',
  relationship: '',
  emergencyNumber: '',
}

// Badge colors for the profile card (based on the staff status)
const BADGE_TONE: Record<string, string> = {
  Active: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
  'On Leave': 'border-amber-500/30 bg-amber-500/15 text-amber-400',
  Inactive: 'border-red-500/30 bg-red-500/15 text-red-400',
}

// Value colors used in the rows (like the Figma design)
const VALUE_TONE = {
  default: 'text-white',
  orange: 'text-orange-400',
  cyan: 'text-cyan-400',
  blue: 'text-blue-500',
} as const

type Tone = keyof typeof VALUE_TONE

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// First letters of the name, shown when there is no photo
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

// Styles
// bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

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

// One "label ........ value" row inside a details card
function Row({
  label, value, tone = 'default',
}: {
  label: string
  value: string
  tone?: Tone
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span
        className={`min-w-0 break-words text-right text-[11px] font-semibold sm:text-xs ${VALUE_TONE[tone]}`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

// Rounded card that holds a group of rows
function DetailsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
      {children}
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewStaffDetailsModal({
  open,
  onClose,
  onEdit,
  staff = EMPTY_STAFF,
}: {
  open: boolean
  onClose: () => void
  onEdit?: (staff: StaffDetails) => void
  staff?: StaffDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onEdit={onEdit} staff={staff} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onEdit, staff,
}: {
  onClose: () => void
  onEdit?: (staff: StaffDetails) => void
  staff: StaffDetails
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

  // "Security Guard · Security" (skips empty parts)
  const roleLine = [staff.designation, staff.department].filter(Boolean).join(' · ')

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
        {/* Header: "View Details" + staff name and ID */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">View Details</h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              {[staff.name, staff.staffId].filter(Boolean).join(' · ') || 'Staff member details'}
            </p>
          </div>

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
          {/* Section: personal information */}
          <SectionTitle title="Personal Information" />

          {/* Profile card: photo, name, role and status badge */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#272D39] bg-[#6C63FF]/15 text-[11px] font-bold text-[#A29CFF] sm:h-10 sm:w-10">
                {staff.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={staff.photoUrl} alt={staff.name} className="h-full w-full object-cover" />
                ) : (
                  initials(staff.name) || '-'
                )}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] font-semibold text-white sm:text-xs">
                  {staff.name || '-'}
                </p>
                <p className="mt-1 truncate text-[9px] text-slate-400 sm:text-[11px]">
                  {roleLine || '-'}
                </p>
              </div>
            </div>
            {staff.status && (
              <span
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
                  BADGE_TONE[staff.status] ?? BADGE_TONE.Inactive
                }`}
              >
                {staff.status}
              </span>
            )}
          </div>

          <div className="mt-3">
            <DetailsCard>
              <Row label="Date of Birth" value={staff.dob} tone="orange" />
              <Row label="Gender" value={staff.gender} />
              <Row label="Mobile Number" value={staff.mobile} />
              <Row label="Alternate Contact" value={staff.alternateContact} />
              <Row label="Residential Address" value={staff.address} tone="cyan" />
            </DetailsCard>
          </div>

          {/* Section: employment information */}
          <SectionTitle title="Employment Information" className="mt-5" />
          <DetailsCard>
            <Row label="Department" value={staff.department} tone="cyan" />
            <Row label="Designation" value={staff.designation} />
            <Row label="Employment Type" value={staff.employmentType} />
            <Row label="Joining Date" value={staff.joiningDate} />
            <Row label="Service Tenure" value={staff.serviceTenure} />
            <Row label="Last Updated" value={staff.lastUpdated} tone="blue" />
          </DetailsCard>

          {/* Section: emergency contact */}
          <SectionTitle title="Emergency Contact" className="mt-5" />
          <DetailsCard>
            <Row label="Contact Person" value={staff.contactPerson} tone="orange" />
            <Row label="Relationship" value={staff.relationship} />
            <Row label="Emergency Number" value={staff.emergencyNumber} tone="cyan" />
          </DetailsCard>

          {/* Bottom spacing so the card does not touch the footer */}
          <div className="h-4 sm:h-5" />
        </div>

        {/* Footer buttons (button size same as ViewPaymentDetailsModal):
            Close (outline) + Edit Staff (gradient), with a top border line.
            Fixed at the bottom */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(staff)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Staff
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}