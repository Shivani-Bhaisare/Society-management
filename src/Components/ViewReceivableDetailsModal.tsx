'use client'

import { useEffect } from 'react'
import type { ElementType, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Eye, FileText, Receipt, Bell, Send, IndianRupee } from 'lucide-react'

/* ---------- Types ---------- */

export type AccountInvoice = {
  title: string // e.g. September Maintenance / INV-202689
  due: string // e.g. Sep 10 2026
  amount: number
  status: string // "Active" | "Overdue"
}

export type AccountHistory = {
  title: string // e.g. ₹0 Payment Recorded
  meta: string // e.g. 8 Sep 2026 · UPI
  type: 'payment' | 'invoice'
}

export type AccountReminder = {
  title: string // e.g. Payment Reminder Queued
  meta: string // e.g. 1 Sep 2026 · Monthly Maintenance
  status: string // e.g. Queued
}

export type ResidentAccount = {
  id: number
  name: string
  unit: string // e.g. F-302
  tower: string // e.g. Tower F
  email: string
  phone: string
  totalOutstanding: number
  overdueAmount: number
  latestInvoice: string
  invoices: AccountInvoice[]
  history: AccountHistory[]
  reminders: AccountReminder[]
}

/* ---------- Helpers ---------- */

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// 1858 -> ₹1,858 (Indian grouping)
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

// "Sep 10 2026" -> "Sep 10, 2026" (adds the comma like the design)
const fmtDue = (d: string) => d.replace(/^([A-Za-z]{3} \d{1,2}) (\d{4})$/, '$1, $2')

/* ---------- Badge ---------- */

type Tone = 'green' | 'orange' | 'red' | 'gray'

const toneClass: Record<Tone, string> = {
  green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  orange: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  red: 'border-red-500/30 bg-red-500/10 text-red-400',
  gray: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
}

// Pick a badge colour from the status text
const toneOf = (status: string): Tone => {
  const s = status.toLowerCase()
  if (s === 'active' || s === 'sent' || s === 'paid') return 'green'
  if (s === 'queued' || s === 'pending') return 'orange'
  if (s === 'overdue' || s === 'failed') return 'red'
  return 'gray'
}

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-medium ${toneClass[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  )
}

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Section title with the small icon (same style as the payment popup)
function SectionTitle({ icon: Icon, title }: { icon: ElementType; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  )
}

// Small info box (label on top, value below)
function InfoBox({
  label, value, className = '',
}: { label: string; value: string; className?: string }) {
  return (
    <div className={`min-w-0 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2 ${className}`}>
      <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-0.5 truncate text-[11px] font-semibold text-white sm:text-xs">{value || '-'}</p>
    </div>
  )
}

// Bordered row card used in every list
const ROW =
  'flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2'

// Text shown when a list is empty
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-[#272D39] px-3 py-4 text-center text-[10px] text-slate-500 sm:text-[11px]">
      {children}
    </p>
  )
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function ViewReceivableDetailsModal({
  account, onClose, onAccountLedger, onSendReminder, onRecordPayment,
}: {
  account: ResidentAccount | null // null = popup closed
  onClose: () => void
  onAccountLedger?: (account: ResidentAccount) => void
  onSendReminder?: (account: ResidentAccount) => void
  onRecordPayment?: (account: ResidentAccount) => void
}) {
  return (
    <AnimatePresence>
      {account && (
        // key makes the popup reset when another resident is selected
        <Body
          key={account.id}
          account={account}
          onClose={onClose}
          onAccountLedger={onAccountLedger}
          onSendReminder={onSendReminder}
          onRecordPayment={onRecordPayment}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  account, onClose, onAccountLedger, onSendReminder, onRecordPayment,
}: {
  account: ResidentAccount
  onClose: () => void
  onAccountLedger?: (account: ResidentAccount) => void
  onSendReminder?: (account: ResidentAccount) => void
  onRecordPayment?: (account: ResidentAccount) => void
}) {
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
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{account.name}</h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                Resident Account&nbsp;&nbsp;{account.unit} · {account.tower}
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="flex flex-col gap-4 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Profile card */}
            <div className="flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">
              {/* Plain avatar circle */}
              <span className="h-9 w-9 shrink-0 rounded-full bg-slate-200" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold sm:text-xs">{account.name}</p>
                <p className="truncate text-[9px] text-slate-400 sm:text-[11px]">
                  {account.email} <span className="px-1 text-slate-500">|</span> {account.phone}
                </p>
              </div>
            </div>

            {/* Stat boxes */}
            <div className="grid grid-cols-2 gap-2">
              <InfoBox label="Total Outstanding" value={inr(account.totalOutstanding)} />
              <InfoBox label="Overdue Amount" value={inr(account.overdueAmount)} />
              <InfoBox label="Latest Invoice" value={account.latestInvoice} className="col-span-2" />
            </div>

            {/* Outstanding invoices */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={FileText} title="Outstanding Invoices" />
              <div className="flex flex-col gap-2">
                {account.invoices.length === 0 && <Empty>No outstanding invoices</Empty>}
                {account.invoices.map((inv, i) => (
                  <div key={`${inv.title}-${i}`} className={ROW}>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{inv.title}</p>
                      <p className="mt-0.5 text-[9px] text-slate-400 sm:text-[11px]">Due {fmtDue(inv.due)}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge tone={toneOf(inv.status)}>{inv.status}</Badge>
                      <span className="text-[11px] font-semibold sm:text-xs">{inr(inv.amount)}/-</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing & payment history */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Receipt} title="Billing & Payment History" />
              <div className="flex flex-col gap-2">
                {account.history.length === 0 && <Empty>No billing history yet</Empty>}
                {account.history.map((h, i) => (
                  <div key={`${h.title}-${i}`} className={ROW}>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-white sm:text-xs">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            h.type === 'payment' ? 'bg-emerald-400' : 'bg-blue-400'
                          }`}
                        />
                        <span className="truncate">{h.title}</span>
                      </p>
                      <p className="mt-0.5 pl-3 text-[9px] text-slate-400 sm:text-[11px]">{h.meta}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reminder history */}
            <div className="border-t border-[#272D39] pt-4">
              <SectionTitle icon={Bell} title="Reminder History" />
              <div className="flex flex-col gap-2">
                {account.reminders.length === 0 && <Empty>No reminders sent yet</Empty>}
                {account.reminders.map((r, i) => (
                  <div key={`${r.title}-${i}`} className={ROW}>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#272D39] text-slate-300">
                        <Send className="h-3 w-3" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{r.title}</p>
                        <p className="mt-0.5 truncate text-[9px] text-slate-400 sm:text-[11px]">{r.meta}</p>
                      </div>
                    </div>
                    <Badge tone={toneOf(r.status)}>{r.status}</Badge>
                  </div>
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
            onClick={() => onAccountLedger?.(account)}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Account Ledger
          </button>
          <button
            type="button"
            onClick={() => onSendReminder?.(account)}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Send Reminder
          </button>
          <button
            type="button"
            onClick={() => onRecordPayment?.(account)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <IndianRupee className="h-3 w-3" /> Record Payment
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}