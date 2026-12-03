'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ClipboardList, FileText, UserCheck, History, NotebookPen,
  CircleCheck, FileSearch,
} from 'lucide-react'

// Types

// One step in the activity timeline
export type ViewComplaintTimelineStep = {
  title: string
  time: string
  done: boolean
}

// Data shown inside the modal (optional fields fall back to defaults)
export type ViewComplaintDetailsData = {
  code: string
  title: string
  category: string
  status: string
  created: string
  due: string
  resident: string
  flat: string
  assignedTo: string
  description?: string
  createdTime?: string
  team?: string
  assignedOn?: string
  timeline?: ViewComplaintTimelineStep[]
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | inner bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF / #4DA3FF

// Status badge colours
const statusCls: Record<string, string> = {
  New: 'border-violet-500/30 bg-violet-500/10 text-violet-400',
  Assigned: 'border-violet-500/30 bg-violet-500/10 text-violet-400',
  'In Progress': 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  Resolved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  Closed: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
}

// Default timeline used when no timeline is passed
const DEFAULT_TIMELINE: ViewComplaintTimelineStep[] = [
  { title: 'Complaint created', time: '18 Jun 2025', done: true },
  { title: 'Assigned To Responsible Staff', time: '20-Oct-2026, 10:55 AM', done: true },
  { title: 'Work Started', time: '21-Oct-2026, 11:10 AM', done: true },
  { title: 'Resolution Submitted', time: 'Pending', done: false },
]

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

// One row inside the summary box (label on the left, value on the right)
function SummaryRow({
  label, value, highlight = false, last = false,
}: {
  label: string
  value: string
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
        className={`text-right font-semibold ${highlight ? 'text-[#4DA3FF]' : 'text-white'}`}
      >
        {value}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewComplaintDetailsModal({
  open, onClose, data, onReassign, onAddNote, onResolve,
}: {
  open: boolean
  onClose: () => void
  data: ViewComplaintDetailsData | null
  onReassign?: (data: ViewComplaintDetailsData) => void
  onAddNote?: (data: ViewComplaintDetailsData) => void
  onResolve?: (data: ViewComplaintDetailsData) => void
}) {
  return (
    <AnimatePresence>
      {open && data && (
        <Body
          data={data}
          onClose={onClose}
          onReassign={onReassign}
          onAddNote={onAddNote}
          onResolve={onResolve}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  data, onClose, onReassign, onAddNote, onResolve,
}: {
  data: ViewComplaintDetailsData
  onClose: () => void
  onReassign?: (data: ViewComplaintDetailsData) => void
  onAddNote?: (data: ViewComplaintDetailsData) => void
  onResolve?: (data: ViewComplaintDetailsData) => void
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

  const timeline = data.timeline ?? DEFAULT_TIMELINE
  const description =
    data.description ?? 'Continuous water leakage from the concealed pipe near the bathroom wash basin'
  const createdText = data.createdTime ? `${data.created} - ${data.createdTime}` : data.created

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
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <FileSearch className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Complaint Details</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">{data.code}</p>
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
            {/* Top card: category, title, description and status */}
            <div className="flex items-start justify-between gap-3 rounded-md border border-[#272D39] bg-[#0B0E14] p-3">
              <div className="min-w-0">
                <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400 sm:text-[10px]">
                  {data.category}
                </p>
                <h4 className="mt-1 text-xs font-bold text-white sm:text-sm">{data.title}</h4>
                <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">{description}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  statusCls[data.status] ?? statusCls.Closed
                }`}
              >
                <span className="h-1 w-1 rounded-full bg-current" />
                {data.status}
              </span>
            </div>

            {/* Section 1: complaint summary */}
            <SectionHead
              icon={ClipboardList}
              title="Complaint Summary"
              sub="Dates, resident and residence"
              divider
            />
            <div className="overflow-hidden rounded-md border border-[#272D39] bg-[#0B0E14]">
              <SummaryRow label="Created Date" value={createdText} />
              <SummaryRow label="Target Resolution" value={data.due} />
              <SummaryRow label="Resident" value={data.resident} />
              <SummaryRow label="Residence" value={data.flat} highlight last />
            </div>

            {/* Section 2: assignment details */}
            <SectionHead
              icon={UserCheck}
              title="Assignment Details"
              sub="Staff currently handling this complaint"
              divider
            />
            <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] p-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10131A] text-[#4DA3FF]">
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <h4 className="truncate text-[11px] font-semibold text-white sm:text-xs">
                    {data.assignedTo}
                  </h4>
                  <p className="truncate text-[9px] text-slate-400 sm:text-[10px]">
                    {data.team ?? 'Maintenance Team'}
                    {data.assignedOn ? ` - Assigned ${data.assignedOn}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onReassign?.(data)}
                className="shrink-0 cursor-pointer rounded-md border border-[#6C63FF] bg-[#6C63FF]/20 px-2.5 py-1 text-[10px] text-[#A29CFF] transition-colors hover:bg-[#6C63FF]/30 sm:text-[11px]"
              >
                Reassign
              </button>
            </div>

            {/* Section 3: activity timeline */}
            <SectionHead
              icon={History}
              title="Activity Timeline"
              sub="Progress of this complaint"
              divider
            />
            <div className="rounded-md border border-[#272D39] bg-[#0B0E14] p-3">
              <ul>
                {timeline.map((step, i) => {
                  const isLast = i === timeline.length - 1
                  return (
                    <li key={`${step.title}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                      {/* Dashed vertical line between dots */}
                      {!isLast && (
                        <span className="absolute left-[4.5px] top-3 h-full border-l border-dashed border-[#3A4152]" />
                      )}
                      {/* Dot: blue when done, white when pending */}
                      <span
                        className={`relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          step.done ? 'bg-[#4DA3FF]' : 'bg-white'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-white sm:text-xs">{step.title}</p>
                        <p className="text-[9px] text-slate-400 sm:text-[10px]">{step.time}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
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
            onClick={() => onAddNote?.(data)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <NotebookPen className="h-3 w-3" /> Add Internal Note
          </button>
          <button
            type="button"
            onClick={() => {
              onResolve?.(data)
              onClose()
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <CircleCheck className="h-3 w-3" /> Mark as Resolved
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}