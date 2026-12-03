'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Eye, RefreshCw, Download } from 'lucide-react'

/* ---------- Config ---------- */

// Status chips (single select)
const STATUSES = ['Draft', 'Awaiting Approval', 'Posted']

// Journal entry data needed by this popup (the Accounting page voucher fits this type)
export type ViewableVoucher = {
  id: number
  voucher: string // example: "JV-2026-0412"
  date: string // example: "09 Oct 2026"
  narration: string
  debit: string
  credit: string
  amount: string // example: "₹ 3,58,548"
  status: string
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

// Default download: saves the journal entry details as a simple text file
function downloadVoucher(v: ViewableVoucher, status: string) {
  const text = [
    `Voucher: ${v.voucher}`,
    `Date: ${v.date}`,
    `Narration: ${v.narration}`,
    `Debit: ${v.debit}`,
    `Credit: ${v.credit}`,
    `Amount: ${v.amount}`,
    `Status: ${status}`,
  ].join('\n')

  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${v.voucher}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Section title with the small icon (same style as the other popups)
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
function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-0.5 truncate text-[11px] font-semibold text-white sm:text-xs">{value || '-'}</p>
    </div>
  )
}

// Small rounded chip button (used for the status)
function Chip({
  label, active, onClick,
}: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-md border px-2.5 py-1 text-[10px] transition-colors sm:text-[11px] ${
        active
          ? 'border-[#6C63FF] bg-[#6C63FF]/20 text-[#A29CFF]'
          : 'border-[#272D39] bg-[#0B0E14] text-slate-300 hover:border-[#6C63FF]/60'
      }`}
    >
      {label}
    </button>
  )
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function ViewJournalEntryDetailsModal({
  voucher, onClose, onStatusChange, onDownload,
}: {
  voucher: ViewableVoucher | null // null = popup closed
  onClose: () => void
  onStatusChange?: (id: number, status: string) => void
  onDownload?: (voucher: ViewableVoucher) => void
}) {
  return (
    <AnimatePresence>
      {voucher && (
        // key makes the popup reset when another entry is selected
        <Body
          key={voucher.id}
          voucher={voucher}
          onClose={onClose}
          onStatusChange={onStatusChange}
          onDownload={onDownload}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  voucher, onClose, onStatusChange, onDownload,
}: {
  voucher: ViewableVoucher
  onClose: () => void
  onStatusChange?: (id: number, status: string) => void
  onDownload?: (voucher: ViewableVoucher) => void
}) {
  // Selected status starts with the entry's current status
  const [status, setStatus] = useState(voucher.status)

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

  // Click on a status chip: highlight it and tell the page to update the row
  const changeStatus = (s: string) => {
    setStatus(s)
    onStatusChange?.(voucher.id, s)
  }

  // Download button: custom handler from the page, otherwise the default text file
  const handleDownload = () => {
    if (onDownload) onDownload(voucher)
    else downloadVoucher(voucher, status)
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
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{voucher.voucher}</h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">{voucher.date}</p>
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
          <div className="flex flex-col gap-4 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Journal entry details */}
            <div className="grid grid-cols-2 gap-2">
              <InfoBox label="ID" value={voucher.voucher} />
              <InfoBox label="Date" value={voucher.date} />
              <InfoBox label="Narration" value={voucher.narration} />
              <InfoBox label="Amount" value={voucher.amount} />
              <InfoBox label="Debit" value={voucher.debit} />
              <InfoBox label="Credit" value={voucher.credit} />
              <InfoBox label="Status" value={status} />
            </div>

            {/* Update status */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={RefreshCw} title="Update Status" sub="Change the status of this entry" />
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    active={status === s}
                    onClick={() => changeStatus(s)}
                  />
                ))}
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
            onClick={handleDownload}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Download className="h-3 w-3" /> Download
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}