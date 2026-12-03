// File: ViewResidentDetailsModal.tsx
'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, User, Building2, Users, PhoneCall, ShieldCheck, Phone, Pencil,
} from 'lucide-react'

// Types

// A family member or an emergency contact
export type PersonItem = {
  name: string
  relationship: string
  mobile?: string // used for the call button
}

export type ResidentDetails = {
  // Resident profile
  fullName: string
  mobile: string
  email: string
  residentType: string
  status: string
  // Unit information
  unit: string
  flatType: string
  tower: string
  // Household
  familyMembers: PersonItem[]
  emergencyContacts: PersonItem[]
  // Ownership association (read-only)
  ownershipType: string
  owners: string
}

// Blank data (used if no resident is passed)
export const EMPTY_RESIDENT: ResidentDetails = {
  fullName: '',
  mobile: '',
  email: '',
  residentType: '',
  status: '',
  unit: '',
  flatType: '',
  tower: '',
  familyMembers: [],
  emergencyContacts: [],
  ownershipType: '',
  owners: '',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Returns up to 2 letters from a name (used inside the avatar circle)
const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

// Section heading (icon + title + small subtitle + optional link on the right)
function SectionHead({
  icon: Icon, title, sub, className = '', action,
}: {
  icon: React.ElementType
  title: string
  sub: string
  className?: string
  action?: React.ReactNode
}) {
  return (
    <div className={`mb-3 flex items-center justify-between gap-2.5 ${className}`}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
          <p className="text-[9px] text-slate-400 sm:text-[11px]">{sub}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

// One "label ........ value" row inside a details card
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 sm:py-3">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className="min-w-0 break-words text-right text-[11px] font-semibold text-white sm:text-xs">
        {value || '-'}
      </span>
    </div>
  )
}

// Small blue text button / link
function LinkButton({
  children, onClick,
}: {
  children: React.ReactNode
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 cursor-pointer text-[10px] font-semibold text-[#4DA3FF] hover:underline sm:text-[11px]"
    >
      {children}
    </button>
  )
}

// Round avatar with initials
function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/20 text-[10px] font-bold text-[#A29CFF] sm:h-9 sm:w-9 sm:text-[11px]">
      {initials(name) || <User className="h-3.5 w-3.5" />}
    </span>
  )
}

// Family member / emergency contact card with a call button
function PersonCard({ person }: { person: PersonItem }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 sm:px-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar name={person.name} />
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{person.name}</p>
          <p className="truncate text-[9px] text-slate-400 sm:text-[10px]">{person.relationship}</p>
        </div>
      </div>

      {/* Call button (disabled when there is no mobile number) */}
      {person.mobile ? (
        <a
          href={`tel:${person.mobile}`}
          aria-label={`Call ${person.name}`}
          className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-1.5 text-slate-300 hover:bg-white/5 hover:text-white sm:p-2"
        >
          <Phone className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        </a>
      ) : (
        <span
          aria-hidden="true"
          className="shrink-0 cursor-not-allowed rounded-md border border-[#272D39] p-1.5 text-slate-600 sm:p-2"
        >
          <Phone className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        </span>
      )}
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewResidentDetailsModal({
  open,
  onClose,
  resident = EMPTY_RESIDENT,
  onEdit,
  onViewUnit,
  onViewOwnership,
}: {
  open: boolean
  onClose: () => void
  resident?: ResidentDetails
  onEdit?: () => void
  onViewUnit?: () => void
  onViewOwnership?: () => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          resident={resident}
          onEdit={onEdit}
          onViewUnit={onViewUnit}
          onViewOwnership={onViewOwnership}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose,
  resident,
  onEdit,
  onViewUnit,
  onViewOwnership,
}: {
  onClose: () => void
  resident: ResidentDetails
  onEdit?: () => void
  onViewUnit?: () => void
  onViewOwnership?: () => void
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
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <User className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Resident Details</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                View resident profile and associated household information.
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: resident profile */}
            <SectionHead
              icon={User}
              title="Resident Profile"
              sub="Personal and contact information"
            />

            {/* Avatar + fixed "Unit / Flat Number" text (same as the Figma design) */}
            <div className="mb-2.5 flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 sm:px-3">
              <Avatar name={resident.fullName} />
              <span className="min-w-0 truncate text-[11px] font-semibold text-white sm:text-xs">
                Unit / Flat Number
              </span>
            </div>

            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Full Name" value={resident.fullName} />
              <Row label="Mobile Number" value={resident.mobile} />
              <Row label="Email Address" value={resident.email} />
              <Row label="Resident Type" value={resident.residentType} />
              <Row label="Status" value={resident.status} />
            </div>

            {/* Section: unit information */}
            <SectionHead
              icon={Building2}
              title="Unit Information"
              sub="Linked unit, flat type and tower"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Unit / Flat Number" value={resident.unit} />
              <Row label="Flat Type" value={resident.flatType} />
              <Row label="Tower / Block" value={resident.tower} />
              <div className="border-t border-[#272D39] pt-2.5 sm:pt-3">
                <LinkButton onClick={onViewUnit}>View Unit Details</LinkButton>
              </div>
            </div>

            {/* Section: family members */}
            <SectionHead
              icon={Users}
              title="Family Members"
              sub="People living in this unit"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="flex flex-col gap-1.5">
              {resident.familyMembers.map((m, i) => (
                <PersonCard key={`${m.name}-${i}`} person={m} />
              ))}

              {resident.familyMembers.length === 0 && (
                <p className="rounded-md border border-[#272D39] bg-[#0B0E14] py-3 text-center text-[10px] text-slate-500 sm:text-[11px]">
                  No family members added
                </p>
              )}
            </div>

            {/* Section: emergency contacts */}
            <SectionHead
              icon={PhoneCall}
              title="Emergency Contacts"
              sub="People to call in an emergency"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="flex flex-col gap-1.5">
              {resident.emergencyContacts.map((c, i) => (
                <PersonCard key={`${c.name}-${i}`} person={c} />
              ))}

              {resident.emergencyContacts.length === 0 && (
                <p className="rounded-md border border-[#272D39] bg-[#0B0E14] py-3 text-center text-[10px] text-slate-500 sm:text-[11px]">
                  No emergency contacts added
                </p>
              )}
            </div>

            {/* Section: ownership association (read-only) */}
            <SectionHead
              icon={ShieldCheck}
              title="Ownership Association"
              sub="Read-only ownership details"
              className="mt-5 border-t border-[#272D39] pt-4"
              action={<LinkButton onClick={onViewOwnership}>View Ownership Record</LinkButton>}
            />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Ownership Type" value={resident.ownershipType} />
              <Row label="Owner(s)" value={resident.owners} />
              <p className="border-t border-[#272D39] pt-2.5 text-[9px] text-slate-400 sm:pt-3 sm:text-[10px]">
                Read-only. Ownership is managed in the Ownership module.
              </p>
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
            onClick={onEdit}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Resident
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}