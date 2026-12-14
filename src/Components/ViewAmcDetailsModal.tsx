'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Upload, Download } from 'lucide-react'

// Types

// Document attached to the contract (optional)
export type AmcDocument = {
  name: string // e.g. "AMC-2025-048.pdf"
  url?: string // download link, if available
}

export type AmcDetails = {
  vendor: string // header title: "AMC · {vendor}"
  // Associated asset card
  assetName: string // e.g. "Passenger Lift A1"
  assetMeta: string // e.g. "AST-00125 · Elevator · Tower A"
  statusLabel: string // badge text, e.g. "Active Assets"
  amcStatus: string // "Active" | "Expiring Soon" | "No AMC" | "Expired"
  // Contract rows
  serviceProvider: string
  contractValue: string // already formatted, e.g. "₹1,85,000"
  startDate: string
  endDate: string
  duration: string // e.g. "1 Year"
  reminder: string // e.g. "30 days before"
  document?: AmcDocument | null
}

// Blank data (used if no contract is passed)
export const EMPTY_AMC: AmcDetails = {
  vendor: '',
  assetName: '',
  assetMeta: '',
  statusLabel: '',
  amcStatus: '',
  serviceProvider: '',
  contractValue: '',
  startDate: '',
  endDate: '',
  duration: '',
  reminder: '',
  document: null,
}

// Badge colors for the asset card (based on the AMC status)
const BADGE_TONE: Record<string, string> = {
  Active: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
  'Expiring Soon': 'border-amber-500/30 bg-amber-500/15 text-amber-400',
  Expired: 'border-red-500/30 bg-red-500/15 text-red-400',
  'No AMC': 'border-slate-500/30 bg-slate-500/15 text-slate-300',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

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
  label, value, highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span
        className={`shrink-0 text-[10px] sm:text-[11px] ${
          highlight ? 'text-cyan-400' : 'text-slate-400'
        }`}
      >
        {label}
      </span>
      <span
        className={`min-w-0 break-words text-right text-[11px] font-semibold sm:text-xs ${
          highlight ? 'text-cyan-400' : 'text-white'
        }`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewAmcDetailsModal({
  open,
  onClose,
  amc = EMPTY_AMC,
}: {
  open: boolean
  onClose: () => void
  amc?: AmcDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} amc={amc} />}
    </AnimatePresence>
  )
}

function Body({ onClose, amc }: { onClose: () => void; amc: AmcDetails }) {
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
        {/* Header: "AMC · vendor name" (no icon box, like the Figma design) */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              AMC · {amc.vendor}
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              AMC contract details
            </p>
          </div>

          {/* Close button: round, dark fill, thin border and a small bold X (Figma style) */}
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
          {/* Section: associated asset */}
          <SectionTitle title="Associated Asset" />
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[11px] font-semibold text-white sm:text-xs">
                {amc.assetName}
              </p>
              <p className="mt-1 truncate text-[9px] text-slate-400 sm:text-[11px]">
                {amc.assetMeta}
              </p>
            </div>
            {amc.statusLabel && (
              <span
                className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
                  BADGE_TONE[amc.amcStatus] ?? BADGE_TONE['No AMC']
                }`}
              >
                {amc.statusLabel}
              </span>
            )}
          </div>

          {/* Section: contract details */}
          <SectionTitle title="Contract Details" className="mt-5" />
          <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <Row label="Service provider" value={amc.serviceProvider} />
            <Row label="Contract value" value={amc.contractValue} />
            <Row label="Start date" value={amc.startDate} />
            <Row label="End date" value={amc.endDate} />
            <Row label="Duration" value={amc.duration} />
            <Row label="Renewal reminder" value={amc.reminder} highlight />
          </div>

          {/* Section: contract document */}
          <SectionTitle title="Contract Document" className="mt-5" />
          <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] px-2.5 py-2.5">
            <span className="flex min-w-0 items-center gap-2.5">
              {/* Round dark icon with a blue upload arrow */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B2030] text-blue-400">
                <Upload className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[10px] font-semibold text-white sm:text-[11px]">
                  Contract Documents
                </span>
                <span className="block truncate text-[9px] text-slate-400 sm:text-[10px]">
                  {amc.document ? amc.document.name : 'No document uploaded'}
                </span>
              </span>
            </span>

            {/* Download button (only when a file link is available).
                Button size same as ViewPaymentDetailsModal */}
            {amc.document?.url && (
              <a
                href={amc.document.url}
                download={amc.document.name}
                target="_blank"
                rel="noreferrer"
                className="flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white px-4 py-2 text-[11px] font-semibold text-black transition hover:opacity-90 sm:py-1.5 sm:text-xs"
              >
                <Download className="h-3 w-3" /> Download
              </a>
            )}
          </div>

          {/* Bottom spacing so the card does not touch the modal edge */}
          <div className="h-4 sm:h-5" />
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}