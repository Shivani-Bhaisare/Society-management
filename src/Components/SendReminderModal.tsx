'use client'

import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Bell, Send } from 'lucide-react'

// Config (replace with API data later)

const CHANNELS = ['Email', 'SMS', 'WhatsApp']

// One resident who will receive the reminder
export type ReminderRecipient = {
  id: number
  name: string
  unit: string
  outstanding: number // amount in rupees
}

// Form value types
type ReminderValues = {
  channel: string
  message: string
  reviewed: boolean
}

// Message starts blank, the user types it
const INITIAL: ReminderValues = {
  channel: CHANNELS[0],
  message: '',
  reviewed: false,
}

export type SendReminderPayload = ReminderValues & {
  id: number
  recipientIds: number[]
  count: number
  totalOutstanding: number
}

// Format number as Indian rupees
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

// Pad single digit counts (7 -> 07)
const pad = (n: number) => String(n).padStart(2, '0')

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  }`

// Label + input + error text wrapper
function Field({
  label, error, className = '', children,
}: {
  label: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function SendReminderModal({
  open, onClose, onSend, recipients = [],
}: {
  open: boolean
  onClose: () => void
  onSend?: (data: SendReminderPayload) => void
  recipients?: ReminderRecipient[]
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSend={onSend} recipients={recipients} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSend, recipients,
}: {
  onClose: () => void
  onSend?: (data: SendReminderPayload) => void
  recipients: ReminderRecipient[]
}) {
  const [v, setV] = useState<ReminderValues>(INITIAL)
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  // Summary numbers shown in the top box
  const count = recipients.length
  const total = useMemo(
    () => recipients.reduce((sum, r) => sum + r.outstanding, 0),
    [recipients],
  )

  // Simple validation (replace with a schema file later if needed)
  function validate() {
    const err: Record<string, string> = {}
    if (count === 0) err.recipients = 'No residents selected'
    if (!v.channel) err.channel = 'Select a delivery channel'
    if (!v.message.trim()) err.message = 'Message is required'
    if (!v.reviewed) err.reviewed = 'Please confirm that you reviewed the details'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSend?.({
      ...v,
      id: Date.now(),
      recipientIds: recipients.map((r) => r.id),
      count,
      totalOutstanding: total,
    })
    onClose()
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
      <motion.form
        onSubmit={submit}
        noValidate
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
              <Bell className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Send Payment Reminders</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Collection follow-up</p>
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
          <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Summary: selected residents + total outstanding */}
            <div>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">Selected Residents</p>
                  <p className="mt-1 truncate text-xs font-bold text-white sm:text-sm">{pad(count)}</p>
                </div>
                <div className="min-w-0 text-right">
                  <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">Total Outstanding</p>
                  <p className="mt-1 truncate text-xs font-bold text-white sm:text-sm">{inr(total)}</p>
                </div>
              </div>
              {errors.recipients && (
                <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.recipients}</p>
              )}
            </div>

            {/* Delivery channel */}
            <Field label="Delivery Channel" error={errors.channel}>
              <div className="relative">
                <select
                  value={v.channel}
                  onChange={(e) => {
                    setV((p) => ({ ...p, channel: e.target.value }))
                    setErrors((p) => ({ ...p, channel: '' }))
                  }}
                  className={`${inputCls(!!errors.channel)} cursor-pointer appearance-none pr-7`}
                >
                  {CHANNELS.map((c) => (
                    <option key={c} value={c} className="bg-[#10131A] text-white">{c}</option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </Field>

            {/* Message preview (blank, user types the message) */}
            <Field label="Message Preview" error={errors.message}>
              <textarea
                value={v.message}
                onChange={(e) => {
                  setV((p) => ({ ...p, message: e.target.value }))
                  setErrors((p) => ({ ...p, message: '' }))
                }}
                rows={5}
                placeholder="Type your reminder message"
                className={`${inputCls(!!errors.message)} resize-none leading-relaxed`}
              />
            </Field>

            {/* Review confirmation checkbox */}
            <div>
              <label
                className={`flex cursor-pointer items-start gap-2 rounded-lg border bg-[#0B0E14] px-3 py-2.5 text-[10px] text-slate-200 transition-colors hover:border-[#6C63FF]/60 sm:items-center sm:text-[11px] ${
                  errors.reviewed ? 'border-red-500/60' : 'border-[#272D39]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={v.reviewed}
                  onChange={(e) => {
                    setV((p) => ({ ...p, reviewed: e.target.checked }))
                    setErrors((p) => ({ ...p, reviewed: '' }))
                  }}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#6C63FF] sm:mt-0"
                />
                <span>I have reviewed the Recipients, Outstanding Amount, Channel, and Message</span>
              </label>
              {errors.reviewed && (
                <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.reviewed}</p>
              )}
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
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Send className="h-3 w-3" /> Queue {count} Reminder{count === 1 ? '' : 's'}
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}