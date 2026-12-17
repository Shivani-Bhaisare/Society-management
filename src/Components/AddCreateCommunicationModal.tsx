// File: AddCreateCommunicationModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Megaphone, Radio, Users, MessageSquareText, Bell, BellRing,
  MessageCircle, Smartphone, Mail, Send, Type, Save,
} from 'lucide-react'
import { createCommunicationSchema } from '@/lib/validations/createCommunication.schema'

// Config

// Channel cards (single select)
const CHANNELS = [
  { label: 'App Notification', icon: Bell },
  { label: 'Push Notification', icon: BellRing },
  { label: 'WhatsApp', icon: MessageCircle },
  { label: 'SMS', icon: Smartphone },
  { label: 'Email', icon: Mail },
  { label: 'Notice Board', icon: Megaphone },
]

// Audience chips (multi select, "Entire Society" is exclusive)
const ALL_AUDIENCE = 'Entire Society'
const AUDIENCES = [
  ALL_AUDIENCE, 'Tower', 'Floor', 'Selected Flats', 'Owners',
  'Tenants', 'Committee', 'Staff', 'Security',
]

// Form value types
type CommunicationValues = {
  title: string
  message: string
}

const INITIAL: CommunicationValues = { title: '', message: '' }

export type CommunicationPayload = CommunicationValues & {
  id: number
  channel: string
  audience: string[]
  // "draft" = Save Draft button, "send" = Send Now button
  action: 'draft' | 'send'
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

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
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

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

// Channel card button (icon + label, single select)
function ChannelCard({
  label, icon: Icon, active, onClick,
}: { label: string; icon: React.ElementType; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[10px] transition-colors sm:text-[11px] ${
        active
          ? 'border-[#6C63FF] bg-[#6C63FF]/20 text-[#A29CFF]'
          : 'border-[#272D39] bg-[#0B0E14] text-slate-300 hover:border-[#6C63FF]/60'
      }`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  )
}

// Small rounded chip button (used for audience)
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

// Drawer wrapper (handles open / close animation)

export default function AddCreateCommunicationModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: CommunicationPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave,
}: {
  onClose: () => void
  onSave?: (data: CommunicationPayload) => void
}) {
  const [v, setV] = useState<CommunicationValues>(INITIAL)
  const [channel, setChannel] = useState(CHANNELS[0].label)
  const [audience, setAudience] = useState<string[]>([ALL_AUDIENCE])
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null)

  // Lock background page scroll while the drawer is open + close on Esc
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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof CommunicationValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Select or unselect an audience chip
  // "Entire Society" clears the others, any other chip removes "Entire Society"
  const toggleAudience = (a: string) =>
    setAudience((p) => {
      if (a === ALL_AUDIENCE) return [ALL_AUDIENCE]
      const rest = p.filter((x) => x !== ALL_AUDIENCE)
      const next = rest.includes(a) ? rest.filter((x) => x !== a) : [...rest, a]
      return next.length ? next : [ALL_AUDIENCE]
    })

  // Validate the form using the zod schema (draft needs a title, send needs title + message)
  function validate(action: 'draft' | 'send') {
    const err: Record<string, string> = {}

    const result = createCommunicationSchema.safeParse({
      title: v.title,
      message: v.message,
      channel,
      audience,
      action,
    })
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    setErrors(err)

    // Scroll to the first field with an error
    if (Object.keys(err).length > 0) {
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    return Object.keys(err).length === 0
  }

  function save(action: 'draft' | 'send') {
    if (!validate(action)) return
    // TODO: add API call here
    onSave?.({
      ...v,
      title: v.title.trim(),
      message: v.message.trim(),
      id: Date.now(),
      channel,
      audience,
      action,
    })
    onClose()
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    save('send')
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: full screen on mobile, 448px (max-w-md) wide from sm screens.
          Slides in from the right in 0.4s */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md sm:rounded-l-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Megaphone className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Create Communication</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Choose a channel, pick the audience and compose your message.</p>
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
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section 1: channel */}
            <SectionHead
              icon={Radio}
              title="Channel"
              sub="Select how to send this message"
            />

            <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
              {CHANNELS.map((c) => (
                <ChannelCard
                  key={c.label}
                  label={c.label}
                  icon={c.icon}
                  active={channel === c.label}
                  onClick={() => setChannel(c.label)}
                />
              ))}
            </div>

            {/* Section 2: audience */}
            <SectionHead
              icon={Users}
              title="Audience"
              sub="Select one or more groups"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="flex flex-wrap gap-1.5">
              {AUDIENCES.map((a) => (
                <Chip
                  key={a}
                  label={a}
                  active={audience.includes(a)}
                  onClick={() => toggleAudience(a)}
                />
              ))}
            </div>

            {/* Section 3: message content */}
            <SectionHead
              icon={MessageSquareText}
              title="Message Content"
              sub="Title and message for residents"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            {/* Communication title: full width */}
            <Field label="Communication Title" error={errors.title}>
              <div className="relative">
                <Type className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                <input
                  {...bind('title')}
                  className={inputCls(true, !!errors.title)}
                  placeholder="e.g. Monthly Maintenance Reminder"
                />
              </div>
            </Field>

            {/* Message: full width textarea */}
            <div className="mt-3">
              <Field label="Type Your Message" error={errors.message}>
                <textarea
                  {...bind('message')}
                  rows={5}
                  className={`${inputCls(false, !!errors.message)} resize-none`}
                  placeholder="Write Your message"
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={() => save('draft')}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Draft
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Send className="h-3 w-3" /> Send Now
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}