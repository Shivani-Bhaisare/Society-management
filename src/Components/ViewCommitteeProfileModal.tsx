'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Phone, Mail, Download, FileText, ListChecks,
  Clock, FolderOpen, Activity, UserRound,
} from 'lucide-react'

// Member data needed by this popup (the Committee page member fits this type)
export type ProfileMember = {
  id: number
  name: string
  designation: string
  unit: string
  tower: string // example: "Tower A • 12th"
  phone: string
  email: string
  responsibilities: string[]
  termRange: string // example: "15 Apr 2025 - 14 Apr 2026"
  termProgress: number // 0 - 100
  status: string
  lastUpdated: string
}

// TODO: fetch from API later
const DOCUMENTS = [
  'Appointment Letter.pdf',
  'ID Proof.pdf',
  'Declaration Form.pdf',
  'Signatory Authority.pdf',
  'Undertaking.pdf',
]

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Status badge colors
const statusCls: Record<string, string> = {
  Active: 'bg-emerald-500/15 text-emerald-400',
  'Term Ending': 'bg-orange-500/15 text-orange-400',
  Inactive: 'bg-slate-500/20 text-slate-300',
}

// Initials for the avatar fallback
const initials = (n: string) =>
  n.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

// Section title with the small icon (same style as the Add form)
function SectionTitle({
  icon: Icon, title, sub,
}: { icon: React.ElementType; title: string; sub: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
        <p className="text-[9px] text-slate-400 sm:text-[11px]">{sub}</p>
      </div>
    </div>
  )
}

// Small info box (label on top, value below)
function InfoBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-0.5 truncate text-[11px] font-semibold text-white sm:text-xs">{value}</p>
      {sub && <p className="truncate text-[10px] text-slate-400">{sub}</p>}
    </div>
  )
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function ViewCommitteeProfileModal({
  member, photo, onClose,
}: {
  member: ProfileMember | null // null = popup closed
  photo?: string // optional photo path from the public folder
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {member && <Body key={member.id} member={member} photo={photo} onClose={onClose} />}
    </AnimatePresence>
  )
}

function Body({
  member, photo, onClose,
}: {
  member: ProfileMember
  photo?: string
  onClose: () => void
}) {
  const [imgFailed, setImgFailed] = useState(false)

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

  // Split the stored strings into separate values
  const [towerName, floor = '-'] = member.tower.split(' • ')
  const [termStart = '-', termEnd = '-'] = member.termRange.split(' - ')
  const committeeId = `CDM-${String(member.id).padStart(5, '0')}`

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
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <UserRound className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">View Profile</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Committee member details and records</p>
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
            {/* Profile card: photo, name, badges, contact buttons */}
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
              <div className="flex items-center gap-3">
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-[#6C63FF] to-[#8B85FF] text-xs font-bold">
                  {photo && !imgFailed ? (
                    <Image
                      src={photo}
                      alt={member.name}
                      fill
                      sizes="48px"
                      onError={() => setImgFailed(true)}
                      className="object-cover"
                    />
                  ) : (
                    initials(member.name)
                  )}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{member.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#6C63FF]/20 px-2 py-0.5 text-[9px] font-semibold text-[#A29CFF]">
                      {member.designation}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${statusCls[member.status] ?? statusCls.Inactive}`}>
                      ● {member.status}
                    </span>
                    <span className="text-[10px] text-slate-500">{committeeId}</span>
                  </div>
                </div>
              </div>

              {/* Call + email buttons */}
              <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                <a
                  href={`tel:${member.phone.replace(/\s/g, '')}`}
                  className="flex min-w-0 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-2 text-[10px] font-semibold text-white hover:opacity-90 sm:text-[11px]"
                >
                  <Phone className="h-3 w-3 shrink-0" />
                  <span className="truncate">{member.phone}</span>
                </a>
                <a
                  href={`mailto:${member.email}`}
                  className="flex min-w-0 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-2 text-[10px] font-semibold text-white hover:opacity-90 sm:text-[11px]"
                >
                  <Mail className="h-3 w-3 shrink-0" />
                  <span className="truncate">{member.email}</span>
                </a>
              </div>
            </div>

            {/* Unit, floor, term start, term end */}
            <div className="grid grid-cols-2 gap-2">
              <InfoBox label="Unit" value={member.unit} sub={towerName} />
              <InfoBox label="Floor" value={floor} />
              <InfoBox label="Term Start" value={termStart} />
              <InfoBox label="Term End" value={termEnd} />
            </div>

            {/* Responsibilities */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={ListChecks} title="Responsibilities" sub="Responsibilities & Work" />
              <div className="flex flex-wrap gap-1.5">
                {member.responsibilities.map((r) => (
                  <span
                    key={r}
                    className="rounded-md border border-[#6C63FF]/40 bg-[#6C63FF]/15 px-2.5 py-1 text-[10px] text-[#A29CFF] sm:text-[11px]"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>

            {/* Tenure */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Clock} title="Tenure" sub="Current term progress" />
              <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
                  <span className="text-slate-300">{member.termRange}</span>
                  <span className="font-semibold text-[#A29CFF]">{member.termProgress}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  {/* Progress bar fills with a small animation */}
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${member.termProgress}%` }}
                    transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-linear-to-r from-[#6C63FF] to-[#4DA3FF]"
                  />
                </div>
              </div>
            </div>

            {/* Documents */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={FolderOpen} title={`Documents (${DOCUMENTS.length})`} sub="Responsibilities & Work" />
              <div className="flex flex-col gap-1.5">
                {DOCUMENTS.map((d) => (
                  <div
                    key={d}
                    className="flex items-center gap-2.5 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                    <span className="min-w-0 flex-1 truncate text-[10px] text-white sm:text-xs">{d}</span>
                    <button
                      type="button"
                      aria-label={`Download ${d}`}
                      className="shrink-0 cursor-pointer text-slate-400 hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent activity */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Activity} title="Recent Activity" sub="Latest changes on this profile" />
              <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5 text-[10px] text-slate-400 sm:text-[11px]">
                <p>Profile updated · {member.lastUpdated}</p>
                <p className="mt-1">Appointed as {member.designation} · {termStart}</p>
              </div>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full cursor-pointer rounded-md border border-[#272D39] px-4 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:w-auto sm:py-1.5 sm:text-xs"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}