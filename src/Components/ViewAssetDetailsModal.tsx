'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Package, FileText, History, ChevronRight, Check,
} from 'lucide-react'

// Types

// One line in the service history timeline
export type ServiceRecord = {
  title: string // e.g. "Quarterly preventive maintenance"
  meta: string // e.g. "12-Oct-2026 · Otis Elevator Co."
  done?: boolean // true = shows a check mark instead of a plain dot
}

// AMC contract linked to the asset (optional)
export type AmcAssociation = {
  id: string // e.g. "AMC-2025-048"
  meta: string // e.g. "Otis India · Valid Until 31 Dec 2026"
}

export type AssetDetails = {
  name: string
  code: string
  category: string
  statusLabel: string // badge text, e.g. "Active Assets"
  location: string
  vendor: string
  amcStatus: string // "Active" | "Expiring Soon" | "No AMC" | "Expired"
  lastService: string
  amc?: AmcAssociation | null
  history: ServiceRecord[]
}

// Blank data (used if no asset is passed)
export const EMPTY_ASSET: AssetDetails = {
  name: '',
  code: '',
  category: '',
  statusLabel: '',
  location: '',
  vendor: '',
  amcStatus: '',
  lastService: '',
  amc: null,
  history: [],
}

// Badge colors for the summary card (based on the AMC status)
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

// Section heading (icon + title + small subtitle)
function SectionHead({
  icon: Icon, title, sub, className = '',
}: {
  icon: React.ElementType
  title: string
  sub: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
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

export default function ViewAssetDetailsModal({
  open,
  onClose,
  asset = EMPTY_ASSET,
  onAmcClick,
}: {
  open: boolean
  onClose: () => void
  asset?: AssetDetails
  // Called when the "Current AMC Association" card is clicked
  onAmcClick?: (amc: AmcAssociation) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} asset={asset} onAmcClick={onAmcClick} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, asset, onAmcClick,
}: {
  onClose: () => void
  asset: AssetDetails
  onAmcClick?: (amc: AmcAssociation) => void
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
        {/* Header (shows the asset name) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Package className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {asset.name}
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                Assets Details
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
            {/* Summary card: name, id + category and status badge */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] font-semibold text-white sm:text-xs">
                  {asset.name}
                </p>
                <p className="mt-1 truncate text-[9px] text-slate-400 sm:text-[11px]">
                  {asset.code} · {asset.category}
                </p>
              </div>
              {asset.statusLabel && (
                <span
                  className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
                    BADGE_TONE[asset.amcStatus] ?? BADGE_TONE['No AMC']
                  }`}
                >
                  {asset.statusLabel}
                </span>
              )}
            </div>

            {/* Section: asset details */}
            <SectionHead
              icon={Package}
              title="Assets"
              sub="Location, vendor and service info"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Location" value={asset.location} />
              <Row label="Assigned Vendor" value={asset.vendor} />
              <Row label="AMC Status" value={asset.amcStatus} />
              <Row label="Last Service" value={asset.lastService} highlight />
            </div>

            {/* Section: current AMC association */}
            <SectionHead
              icon={FileText}
              title="Current AMC Association"
              sub="Contract linked to this asset"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            {asset.amc ? (
              <button
                type="button"
                onClick={() => asset.amc && onAmcClick?.(asset.amc)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] px-2.5 py-2.5 text-left transition-colors hover:border-[#6C63FF]/60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[10px] font-semibold text-white sm:text-[11px]">
                      {asset.amc.id}
                    </span>
                    <span className="block truncate text-[9px] text-slate-400 sm:text-[10px]">
                      {asset.amc.meta}
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>
            ) : (
              <p className="rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] py-3 text-center text-[10px] text-slate-500 sm:text-[11px]">
                No AMC contract linked
              </p>
            )}

            {/* Section: service history timeline */}
            <SectionHead
              icon={History}
              title="Service History"
              sub="Recent maintenance and repairs"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              {asset.history.length > 0 ? (
                <div className="relative flex flex-col gap-3.5 pl-5">
                  {/* Dashed vertical line behind the markers */}
                  <span className="absolute bottom-2 left-1.25 top-2 border-l border-dashed border-blue-500/50" />

                  {asset.history.map((h, i) => (
                    <div key={`${h.title}-${i}`} className="relative leading-tight">
                      {/* Marker: plain dot, or a check mark when the record is done */}
                      <span className="absolute -left-5 top-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-blue-500">
                        {h.done && (
                          <Check className="h-1.5 w-1.5 text-white" strokeWidth={4} />
                        )}
                      </span>
                      <p className="text-[10px] font-semibold text-white sm:text-[11px]">
                        {h.title}
                      </p>
                      <p className="mt-0.5 text-[9px] text-slate-400 sm:text-[10px]">
                        {h.meta}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-[10px] text-slate-500 sm:text-[11px]">
                  No service history yet
                </p>
              )}
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Bottom spacing so the card does not touch the modal edge */}
        <div className="h-3 shrink-0 sm:h-4 lg:h-5" />
      </motion.div>
    </motion.div>,
    document.body,
  )
}