'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, History, ClipboardList, MessageSquare, BarChart3, ListChecks,
} from 'lucide-react'

// Types

// One voter row (vote = the option the voter chose)
export type VotingRecord = {
  name: string
  unit: string
  vote: string
}

// One result bar (one per option)
export type VotingResult = {
  label: string
  votes: number
  percent: number
}

export type VotingHistoryDetails = {
  title: string
  description: string // small line under the title
  category: string
  configuration: string
  audience: string
  responses: number
  status: string
  votingPeriod: string
  question: string
  results: VotingResult[]
  totalResponses: number // responses received
  eligible: number // total eligible voters
  turnout: number // percent
  records: VotingRecord[]
}

// Sample data from the Figma design (shown if no poll is passed.
// Replace with API data later)
export const SAMPLE_HISTORY: VotingHistoryDetails = {
  title: 'Annual General Meeting Agenda',
  description: 'Selection of the additional discussion item for the upcoming AGM agenda.',
  category: 'Society Poll',
  configuration: 'Multiple Choice',
  audience: 'Owners',
  responses: 150,
  status: 'Completed',
  votingPeriod: '20-Oct-2026, 10:14 AM → 30-Oct-2026, 10:14 PM',
  question: 'Which additional item should be added to the AGM agenda?',
  results: [
    { label: 'Parking allocation policy', votes: 40, percent: 80.9 },
    { label: 'Solar panel installation', votes: 10, percent: 48.1 },
    { label: 'Security staffing review', votes: 10, percent: 16.1 },
  ],
  totalResponses: 47,
  eligible: 412,
  turnout: 11,
  records: [
    { name: 'Sunil Joshi', unit: 'A-101', vote: 'Solar panel installation' },
    { name: 'Meera Iyer', unit: 'B-503', vote: 'Parking allocation policy' },
    { name: 'Vikram Rao', unit: 'C-808', vote: 'Solar panel installation' },
  ],
}

// Bar colors (green, blue, then extra colors for more options)
const BAR_COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#A29CFF', '#EC4899', '#06B6D4']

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
    <div className="flex items-start justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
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
        {value}
      </span>
    </div>
  )
}

// Result bar with animated fill
function ResultBar({
  item, color,
}: {
  item: VotingResult
  color: string
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-white sm:text-[11px]">
        <span className="min-w-0 truncate">{item.label}</span>
        <span className="shrink-0">
          ({item.votes}) - {item.percent}%
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(item.percent, 100)}%` }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewVotingHistoryModal({
  open,
  onClose,
  poll = SAMPLE_HISTORY,
}: {
  open: boolean
  onClose: () => void
  poll?: VotingHistoryDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} poll={poll} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, poll,
}: {
  onClose: () => void
  poll: VotingHistoryDetails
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
        {/* Header (poll title + small description) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <History className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {poll.title}
              </h2>
              <p className="line-clamp-2 text-[10px] text-slate-400 sm:text-xs">
                {poll.description}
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
            {/* Section 1: details */}
            <SectionHead
              icon={ClipboardList}
              title="Details"
              sub="Category, configuration, audience and period"
            />

            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Voting Category" value={poll.category} />
              <Row label="Configuration" value={poll.configuration} />
              <Row label="Eligible Audience" value={poll.audience} />
              <Row label="Responses" value={String(poll.responses)} />
              <Row label="Status" value={poll.status} />
              <Row label="Voting Period" value={poll.votingPeriod} highlight />
            </div>

            {/* Section 2: question */}
            <SectionHead
              icon={MessageSquare}
              title="Question"
              sub="Question asked in this poll"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="min-h-9 break-words rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white sm:py-2.5 sm:text-xs">
              {poll.question}
            </div>

            {/* Section 3: results */}
            <SectionHead
              icon={BarChart3}
              title="Results"
              sub="Vote count for each option"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <div className="flex flex-col gap-3">
                {poll.results.map((r, i) => (
                  <ResultBar
                    key={`${r.label}-${i}`}
                    item={r}
                    color={BAR_COLORS[i % BAR_COLORS.length]}
                  />
                ))}

                {poll.results.length === 0 && (
                  <p className="text-center text-[10px] text-slate-500 sm:text-[11px]">
                    No results yet
                  </p>
                )}
              </div>
              <p className="mt-3 text-[9px] text-slate-400 sm:text-[10px]">
                {poll.totalResponses} responses of {poll.eligible} eligible ({poll.turnout}% turnout)
              </p>
            </div>

            {/* Section 4: identifiable voting record */}
            <SectionHead
              icon={ListChecks}
              title="Identifiable Voting Record"
              sub="Who voted and what they chose"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="flex flex-col gap-1.5">
              {poll.records.map((r) => (
                <div
                  key={`${r.name}-${r.unit}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[10px] sm:text-xs"
                >
                  <span className="min-w-0 flex-1 truncate text-white">
                    {r.name} · {r.unit}
                  </span>
                  <span className="max-w-[55%] shrink-0 truncate text-right font-bold text-white">
                    {r.vote}
                  </span>
                </div>
              ))}

              {poll.records.length === 0 && (
                <p className="rounded-md border border-[#272D39] bg-[#0B0E14] py-3 text-center text-[10px] text-slate-500 sm:text-[11px]">
                  No voting records yet
                </p>
              )}
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (button stays fixed at the bottom) */}
        <div className="flex shrink-0 flex-col items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}