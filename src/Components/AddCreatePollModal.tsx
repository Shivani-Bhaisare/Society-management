// File: AddCreatePollModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Vote, FileText, Users, Settings2, CalendarClock, CalendarDays,
  ListChecks, CircleCheck, EyeOff, Plus, Trash2, Save, Send, Type,
} from 'lucide-react'
import { createPollSchema } from '@/lib/validations/createPoll.schema'

// Config

const CATEGORIES = [
  'Society Poll', 'Election', 'Policy Change', 'Event / Amenity', 'Maintenance',
]

// Voting type options (also shown as the two cards in "Voting Configuration")
const VOTING_TYPES = [
  { value: 'Yes / No', label: 'Yes / No', sub: 'Voters Answer Yes or No', icon: CircleCheck },
  { value: 'Multiple Choice', label: 'Multiple Choice', sub: 'Voters Pick One of Your Option', icon: ListChecks },
]

// Audience radio options (single select)
const AUDIENCES = ['Entire Society', 'Owners', 'Tenants', 'Committee']

// Form value types
type PollValues = {
  title: string
  category: string
  question: string
  startAt: string // datetime-local value
  endAt: string // datetime-local value
}

// Full poll data (used for the saved payload and for pre-filling in edit mode)
export type PollData = PollValues & {
  votingType: string
  audience: string
  anonymous: boolean
  options: string[] // only used for "Multiple Choice"
}

export type PollPayload = PollData & {
  id: number
  // "draft" = Save Draft button, "publish" = Create / Publish Poll button
  action: 'draft' | 'publish'
}

// Pass a poll here to open the form in edit mode
export type PollInitial = PollData & { id: number }

const INITIAL: PollValues = {
  title: '', category: CATEGORIES[0], question: '', startAt: '', endAt: '',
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

// Input with a small icon on the left
function IconInput({
  icon: Icon, error, ...props
}: { icon: React.ElementType; error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select with a chevron on the right
function Select({
  options, ...props
}: { options: string[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls()} cursor-pointer appearance-none pr-7`}
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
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
  )
}

// Radio option (round dot + label) used for the audience
function Radio({
  label, active, onClick,
}: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className="flex cursor-pointer items-center gap-1.5 text-[10px] text-slate-300 sm:text-[11px]"
    >
      <span
        className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full border transition-colors ${
          active ? 'border-[#6C63FF]' : 'border-slate-500'
        }`}
      >
        {active && <span className="h-1.5 w-1.5 rounded-full bg-[#6C63FF]" />}
      </span>
      {label}
    </button>
  )
}

// Voting type card (icon + title + small text)
function TypeCard({
  label, sub, icon: Icon, active, onClick,
}: {
  label: string
  sub: string
  icon: React.ElementType
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-2.5 py-2.5 text-left transition-colors ${
        active
          ? 'border-[#6C63FF] bg-[#6C63FF]/20'
          : 'border-[#272D39] bg-[#0B0E14] hover:border-[#6C63FF]/60'
      }`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 ${
          active ? 'text-[#A29CFF]' : 'text-slate-400'
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block truncate text-[10px] font-semibold sm:text-[11px] ${active ? 'text-[#A29CFF]' : 'text-white'}`}>
          {label}
        </span>
        <span className="block text-[9px] text-slate-400 sm:text-[10px]">{sub}</span>
      </span>
    </button>
  )
}

// Drawer wrapper (handles open / close animation)

export default function AddCreatePollModal({
  open, onClose, onSave, initial = null,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: PollPayload) => void
  initial?: PollInitial | null
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} initial={initial} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, initial,
}: {
  onClose: () => void
  onSave?: (data: PollPayload) => void
  initial: PollInitial | null
}) {
  const isEdit = initial !== null

  const [v, setV] = useState<PollValues>(
    initial
      ? {
          title: initial.title,
          category: initial.category,
          question: initial.question,
          startAt: initial.startAt,
          endAt: initial.endAt,
        }
      : INITIAL,
  )
  const [votingType, setVotingType] = useState(initial?.votingType ?? VOTING_TYPES[0].value)
  const [audience, setAudience] = useState(initial?.audience ?? AUDIENCES[0])
  const [anonymous, setAnonymous] = useState(initial?.anonymous ?? false)
  // Choices for "Multiple Choice" polls (at least 2 are needed to publish)
  const [options, setOptions] = useState<string[]>(
    initial?.options?.length ? initial.options : ['', ''],
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null)

  const isMultiple = votingType === 'Multiple Choice'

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
  const bind = (k: keyof PollValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      // When start changes, the end error may no longer be valid, so clear both
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'startAt' ? { endAt: '' } : {}),
      }))
    },
  })

  // Multiple choice option helpers
  const setOption = (i: number, val: string) => {
    setOptions((p) => p.map((o, idx) => (idx === i ? val : o)))
    setErrors((p) => ({ ...p, options: '' }))
  }
  const addOption = () => setOptions((p) => [...p, ''])
  const removeOption = (i: number) =>
    setOptions((p) => (p.length > 2 ? p.filter((_, idx) => idx !== i) : p))

  // Validate the form using the zod schema (draft needs a title, publish needs everything)
  function validate(action: 'draft' | 'publish') {
    const err: Record<string, string> = {}

    const result = createPollSchema.safeParse({
      title: v.title,
      category: v.category,
      votingType,
      audience,
      question: v.question,
      isMultiple,
      options: isMultiple ? options : [],
      startAt: v.startAt,
      endAt: v.endAt,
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

  function save(action: 'draft' | 'publish') {
    if (!validate(action)) return
    // TODO: add API call here (update when editing, create otherwise)
    onSave?.({
      ...v,
      title: v.title.trim(),
      question: v.question.trim(),
      id: initial?.id ?? Date.now(),
      votingType,
      audience,
      anonymous,
      options: isMultiple ? options.map((o) => o.trim()).filter(Boolean) : [],
      action,
    })
    onClose()
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    save('publish')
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
        {/* Header (title changes in edit mode) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Vote className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {isEdit ? 'Edit Poll' : 'Create Poll'}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Set up the question, configuration, audience and voting period.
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
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section 1: basic details */}
            <SectionHead
              icon={FileText}
              title="Basic Details"
              sub="Title, category and question"
            />

            {/* Poll title: full width */}
            <Field label="Poll / Voting Title" error={errors.title}>
              <IconInput
                icon={Type}
                {...bind('title')}
                error={!!errors.title}
                placeholder="e.g. Water Conservation initiative"
              />
            </Field>

            {/* Category + Voting type */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Voting Category">
                <Select {...bind('category')} options={CATEGORIES} />
              </Field>

              <Field label="Voting Type">
                <Select
                  value={votingType}
                  onChange={(e) => setVotingType(e.target.value)}
                  options={VOTING_TYPES.map((t) => t.value)}
                />
              </Field>
            </div>

            {/* Question: full width textarea */}
            <div className="mt-3">
              <Field label="Question" error={errors.question}>
                <textarea
                  {...bind('question')}
                  rows={3}
                  className={`${inputCls(false, !!errors.question)} resize-none`}
                  placeholder="Write the Question Resident Will Answer..."
                />
              </Field>
            </div>

            {/* Section 2: audience */}
            <SectionHead
              icon={Users}
              title="Select Audience"
              sub="Who can vote on this poll"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div
              role="radiogroup"
              aria-label="Audience"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-[#272D39] bg-[#0B0E14] px-3 py-2.5"
            >
              {AUDIENCES.map((a) => (
                <Radio
                  key={a}
                  label={a}
                  active={audience === a}
                  onClick={() => setAudience(a)}
                />
              ))}
            </div>

            {/* Section 3: voting configuration */}
            <SectionHead
              icon={Settings2}
              title="Voting Configuration"
              sub="Poll type and privacy"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {VOTING_TYPES.map((t) => (
                <TypeCard
                  key={t.value}
                  label={t.label}
                  sub={t.sub}
                  icon={t.icon}
                  active={votingType === t.value}
                  onClick={() => setVotingType(t.value)}
                />
              ))}
            </div>

            {/* Options list (only for Multiple Choice) */}
            {isMultiple && (
              <div className="mt-3">
                <Field label="Options" error={errors.options}>
                  <div className="flex flex-col gap-2">
                    {options.map((o, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          value={o}
                          onChange={(e) => setOption(i, e.target.value)}
                          className={inputCls(false, !!errors.options)}
                          placeholder={`Option ${i + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeOption(i)}
                          disabled={options.length <= 2}
                          aria-label={`Remove option ${i + 1}`}
                          className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-2 text-slate-300 hover:bg-white/5 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addOption}
                      className="flex w-fit cursor-pointer items-center gap-1.5 rounded-md border border-[#272D39] px-3 py-1.5 text-[10px] font-semibold text-slate-300 hover:bg-white/5 sm:text-[11px]"
                    >
                      <Plus className="h-3 w-3" /> Add Option
                    </button>
                  </div>
                </Field>
              </div>
            )}

            {/* Anonymous poll toggle (dashed card) */}
            <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] px-2.5 py-2.5">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-slate-400">
                  <EyeOff className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[10px] font-semibold text-white sm:text-[11px]">
                    Anonymous Poll
                  </span>
                  <span className="block text-[9px] text-slate-400 sm:text-[10px]">
                    Do Not Expose Individual Voter Identities in Results.
                  </span>
                </span>
              </span>

              {/* Toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={anonymous}
                aria-label="Anonymous poll"
                onClick={() => setAnonymous((p) => !p)}
                className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
                  anonymous
                    ? 'border-[#6C63FF] bg-[#6C63FF]'
                    : 'border-[#272D39] bg-[#10131A]'
                }`}
              >
                <span
                  className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-white transition-all ${
                    anonymous ? 'left-4.5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Section 4: voting period */}
            <SectionHead
              icon={CalendarClock}
              title="Voting Period"
              sub="When voting opens and closes"
              className="mt-5 border-t border-[#272D39] pt-4"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Start Date and Time" error={errors.startAt}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="datetime-local"
                    {...bind('startAt')}
                    className={`${inputCls(true, !!errors.startAt)} scheme-dark ${v.startAt ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="End Date and Time" error={errors.endAt}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="datetime-local"
                    {...bind('endAt')}
                    className={`${inputCls(true, !!errors.endAt)} scheme-dark ${v.endAt ? '' : 'text-slate-500'}`}
                  />
                </div>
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
            <Send className="h-3 w-3" /> Create / Publish Poll
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}