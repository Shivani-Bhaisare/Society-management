// File: src/Components/ViewRenewalDeadlineModal.tsx
'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, FileWarning, FileText, ClipboardList, Paperclip, Trash2, Pencil, Scale,
} from 'lucide-react'

// Types

// One linked document shown under "Linked Documents"
export type RenewalLinkedDocument = {
  name: string
  meta?: string // e.g. "PDF - 2.4 MB"
}

// Data shown inside the modal (the renewal card is mapped to this type)
export type ViewRenewalDeadlineData = {
  title: string // e.g. "GST Filing Record"
  category: string // e.g. "GST" (shown under the title)
  referenceNo: string // e.g. "GST - 20 - Oct - 2026"
  status: string // e.g. "Due Soon"
  dueDate?: string // e.g. "30-Oct-2026"
  effectiveDate?: string // used as the due date when dueDate is not given
  responsible: string
  lastUpdate: string
  documents?: RenewalLinkedDocument[] // empty / undefined => "Document missing" box
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | inner bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF / #4DA3FF

// Status text colours (shown on the "Status" row)
const statusTextCls: Record<string, string> = {
  Compliant: 'text-emerald-400',
  Resolved: 'text-emerald-400',
  Active: 'text-emerald-400',
  'Due Soon': 'text-orange-500',
  Open: 'text-orange-500',
  'Under Review': 'text-blue-400',
  Overdue: 'text-red-400',
  Expired: 'text-red-400',
  Closed: 'text-red-400',
  Pending: 'text-[#6C8CC4]',
  'Not Applicable': 'text-slate-400',
}

// Section heading: icon box + title + small subtitle
function SectionHead({
  icon: Icon, title, sub, divider = false,
}: {
  icon: React.ElementType
  title: string
  sub: string
  divider?: boolean
}) {
  return (
    <div
      className={`mb-3 flex items-center gap-2.5 ${
        divider ? 'mt-5 border-t border-[#272D39] pt-4' : ''
      }`}
    >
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

// One row inside the info box (label on the left, value on the right)
function InfoRow({
  label, value, valueCls = 'text-white', highlight = false, last = false,
}: {
  label: string
  value: string
  valueCls?: string
  highlight?: boolean
  last?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3 py-2.5 text-[11px] sm:text-xs ${
        last ? '' : 'border-b border-[#272D39]'
      }`}
    >
      <span className={highlight ? 'text-[#4DA3FF]' : 'text-slate-400'}>{label}</span>
      <span
        className={`text-right font-semibold ${highlight ? 'text-[#4DA3FF]' : valueCls}`}
      >
        {value}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewRenewalDeadlineModal({
  open, onClose, data, onDelete, onEdit,
}: {
  open: boolean
  onClose: () => void
  data: ViewRenewalDeadlineData | null
  // Called when "Delete" is clicked (the modal closes after it)
  onDelete?: () => void
  // Called when "Edit Records" is clicked (the modal closes after it)
  onEdit?: () => void
}) {
  return (
    <AnimatePresence>
      {open && data && (
        <Body data={data} onClose={onClose} onDelete={onDelete} onEdit={onEdit} />
      )}
    </AnimatePresence>
  )
}

function Body({
  data, onClose, onDelete, onEdit,
}: {
  data: ViewRenewalDeadlineData
  onClose: () => void
  onDelete?: () => void
  onEdit?: () => void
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

  const documents = data.documents ?? []

  return createPortal(
    // Dark backdrop (fades in 0.25s). Content is centered. Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-0 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full screen on mobile, centered 448px (max-w-md) card from sm screens.
          Fades and scales in from the center in 0.4s */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
      >
        {/* Header: gradient icon + title + category, close button on the right */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Scale className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{data.title}</h2>
              {/* Category text (underline removed) */}
              <p className="text-[10px] text-slate-400 sm:text-xs">
                {data.category}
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
            {/* Section 1: basic information */}
            <SectionHead
              icon={ClipboardList}
              title="Basic Information"
              sub="Reference, status, dates and responsible person"
            />
            <div className="overflow-hidden rounded-md border border-[#272D39] bg-[#0B0E14]">
              <InfoRow label="Reference No" value={data.referenceNo} />
              <InfoRow
                label="Status"
                value={data.status}
                valueCls={statusTextCls[data.status] ?? 'text-white'}
              />
              <InfoRow label="Due Date" value={data.dueDate ?? data.effectiveDate ?? '-'} />
              <InfoRow label="Responsible" value={data.responsible} />
              <InfoRow label="Last Update" value={data.lastUpdate} highlight last />
            </div>

            {/* Section 2: linked documents */}
            <SectionHead
              icon={Paperclip}
              title="Linked Documents"
              sub="Supporting documents for this record"
              divider
            />

            {documents.length === 0 ? (
              // Empty state: red dashed "Document missing" box
              <div className="flex items-start gap-2.5 rounded-md border border-dashed border-red-500/70 bg-red-500/5 p-2.5 sm:p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-red-500/40 bg-red-500/10 text-red-400">
                  <FileWarning className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-red-500 sm:text-xs">Document missing</p>
                  <p className="mt-0.5 text-[9px] leading-snug text-slate-400 sm:text-[10px]">
                    This record is marked as requiring a supporting document, but none is linked. Edit
                    the record to link one from Document Management.
                  </p>
                </div>
              </div>
            ) : (
              // Linked documents list
              <ul className="space-y-2">
                {documents.map((doc, i) => (
                  <li
                    key={`${doc.name}-${i}`}
                    className="flex items-center gap-2.5 rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] p-2.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10131A] text-[#4DA3FF]">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{doc.name}</p>
                      {doc.meta && (
                        <p className="truncate text-[9px] text-slate-400 sm:text-[10px]">{doc.meta}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={() => {
              onDelete?.()
              onClose()
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
          <button
            type="button"
            onClick={() => {
              onEdit?.()
              onClose()
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Records
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}