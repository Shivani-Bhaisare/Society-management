'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Eye, ListChecks, Download } from 'lucide-react'

/* ---------- Config ---------- */

// Section heading text (copied from the Figma design, change here if needed)
const SECTION_TITLE = 'Responsibilities'
const SECTION_SUB = 'Responsibilities & Mark'

// Status chips (label shown in the UI -> status value of the invoice)
const STATUS_CHIPS = [
  { label: 'Paid', value: 'Paid' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Partially Paid', value: 'Partial' },
  { label: 'Overdue', value: 'Overdue' },
]

// Invoice data that this popup needs (the Maintenance Billing page invoice fits this type)
export type ViewableInvoice = {
  id: number
  invoice: string // example: "INV-2026-1001"
  cycle: string // example: "Oct 2026"
  resident: string
  unit: string
  amount: string // example: "₹ 4,525"
  paid: string // example: "₹ 4,850"
  due: string // example: "10 Oct 2026"
  status: string // Paid | Pending | Partial | Overdue
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

// Default download: saves the invoice details as a simple text file
function downloadInvoice(inv: ViewableInvoice) {
  const text = [
    `Invoice: ${inv.invoice}`,
    `Resident: ${inv.resident}`,
    `Unit: ${inv.unit}`,
    `Period: ${inv.cycle}`,
    `Amount: ${inv.amount}`,
    `Paid: ${inv.paid}`,
    `Due Date: ${inv.due}`,
    `Status: ${inv.status}`,
  ].join('\n')

  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${inv.invoice}.txt`
  a.click()
  URL.revokeObjectURL(url)
}

/* ---------- Styles ---------- */
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Label + read-only value box
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      <div className="w-full truncate rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white sm:py-2.5 sm:text-xs">
        {value || '-'}
      </div>
    </div>
  )
}

// Small rounded chip (display only, the active one is highlighted)
function Chip({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className={`rounded-md border px-2.5 py-1 text-[10px] sm:text-[11px] ${
        active
          ? 'border-[#6C63FF] bg-[#6C63FF]/20 text-[#A29CFF]'
          : 'border-[#272D39] bg-[#0B0E14] text-slate-300'
      }`}
    >
      {label}
    </span>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewInvoiceDetailsModal({
  invoice, onClose, onDownload,
}: {
  invoice: ViewableInvoice | null // null = modal closed
  onClose: () => void
  onDownload?: (invoice: ViewableInvoice) => void
}) {
  return (
    <AnimatePresence>
      {invoice && (
        <Body key={invoice.id} invoice={invoice} onClose={onClose} onDownload={onDownload} />
      )}
    </AnimatePresence>
  )
}

function Body({
  invoice, onClose, onDownload,
}: {
  invoice: ViewableInvoice
  onClose: () => void
  onDownload?: (invoice: ViewableInvoice) => void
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

  // Download button: custom handler from the page, otherwise the default text file
  const handleDownload = () => {
    if (onDownload) onDownload(invoice)
    else downloadInvoice(invoice)
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered on screen, max 448px wide, scales + fades in from the center */}
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Eye className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{invoice.invoice}</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">All Fields Are Required</p>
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
            {/* Invoice details */}
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <Info label="ID" value={invoice.invoice} />
              <Info label="Resident" value={invoice.resident} />
              <Info label="Unit" value={invoice.unit} />
              <Info label="Period" value={invoice.cycle} />
              <Info label="Amount" value={invoice.amount} />
              <Info label="Paid" value={invoice.paid} />
              <Info label="Due Date" value={invoice.due} />
            </div>

            {/* Status section */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ListChecks className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">{SECTION_TITLE}</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">{SECTION_SUB}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STATUS_CHIPS.map((c) => (
                <Chip key={c.value} label={c.label} active={invoice.status === c.value} />
              ))}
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