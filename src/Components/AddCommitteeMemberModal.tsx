// File: AddCommitteeMemberModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, User, Home, Building2, Phone, Mail, Briefcase,
  CalendarDays, UserPlus, ListChecks, CircleCheck,
} from 'lucide-react'
import { committeeMemberSchema } from '@/lib/validations/committeeMember.schema'

// Config

const TOWERS = ['Tower A', 'Tower B', 'Tower C', 'Tower D']

const DESIGNATIONS = [
  'Committee Member', 'President', 'Vice President',
  'Secretary', 'Treasurer',
]

// Responsibility chips (multi select)
const RESPONSIBILITIES = [
  'Governance', 'Security', 'Maintenance', 'Amenities', 'Events',
  'Communication', 'Compliance', 'Legal', 'Vendors', 'Parking',
  'Housekeeping',
]

// Status chips (single select)
const STATUSES = ['Active', 'Term Ending', 'Inactive']

// Form value types
type MemberValues = {
  name: string
  unit: string
  tower: string
  phone: string
  email: string
  designation: string
  termStart: string
  termEnd: string
  status: string
}

const INITIAL: MemberValues = {
  name: '', unit: '', tower: '', phone: '', email: '',
  designation: '', termStart: '', termEnd: '', status: 'Active',
}

export type CommitteeMemberPayload = MemberValues & {
  id: number
  responsibilities: string[]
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

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: React.ElementType
  placeholder?: string
  options: string[]
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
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

// Small rounded chip button (used for responsibilities and status)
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

export default function AddCommitteeMemberModal({
  open, onClose, onSave, towers = TOWERS,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: CommitteeMemberPayload) => void
  towers?: string[]
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} towers={towers} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, towers,
}: {
  onClose: () => void
  onSave?: (data: CommitteeMemberPayload) => void
  towers: string[]
}) {
  const [v, setV] = useState<MemberValues>(INITIAL)
  const [resp, setResp] = useState<string[]>([])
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
  const bind = (k: keyof MemberValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      // When term start changes, the term end error may no longer be valid, so clear both
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'termStart' ? { termEnd: '' } : {}),
      }))
    },
  })

  // Select or unselect a responsibility chip
  const toggleResp = (r: string) =>
    setResp((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]))

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = committeeMemberSchema.safeParse(v)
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

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      ...v,
      name: v.name.trim(),
      unit: v.unit.trim(),
      phone: v.phone.trim(),
      email: v.email.trim(),
      id: Date.now(),
      responsibilities: resp,
    })
    onClose()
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
              <UserPlus className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Committee Member</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Appoint a resident to the managing committee.</p>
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
            {/* Section 1: member details */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <User className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Member Details</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Resident, contact and designation</p>
              </div>
            </div>

            {/* Name: full width */}
            <Field label="Name" error={errors.name}>
              <IconInput
                icon={User}
                {...bind('name')}
                error={!!errors.name}
                placeholder="Green Resident"
              />
            </Field>

            {/* Unit + Tower */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Unit" error={errors.unit}>
                <IconInput
                  icon={Home}
                  {...bind('unit')}
                  error={!!errors.unit}
                  placeholder="A - 120"
                />
              </Field>

              <Field label="Tower" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  error={!!errors.tower}
                  placeholder="Select Tower"
                  options={towers}
                />
              </Field>
            </div>

            {/* Phone + Email */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Phone Number" error={errors.phone}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  {...bind('phone')}
                  error={!!errors.phone}
                  placeholder="+91"
                />
              </Field>

              <Field label="Email" error={errors.email}>
                <IconInput
                  icon={Mail}
                  type="email"
                  {...bind('email')}
                  error={!!errors.email}
                  placeholder="example@gmail.com"
                />
              </Field>
            </div>

            {/* Designation: full width */}
            <div className="mt-3">
              <Field label="Designation" error={errors.designation}>
                <IconSelect
                  icon={Briefcase}
                  {...bind('designation')}
                  error={!!errors.designation}
                  placeholder="Committee Member"
                  options={DESIGNATIONS}
                />
              </Field>
            </div>

            {/* Term start + Term end */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Term Start" error={errors.termStart}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('termStart')}
                    className={`${inputCls(true, !!errors.termStart)} scheme-dark ${v.termStart ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="Term end" error={errors.termEnd}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('termEnd')}
                    className={`${inputCls(true, !!errors.termEnd)} scheme-dark ${v.termEnd ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>
            </div>

            {/* Section 2: responsibilities */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ListChecks className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Responsibilities</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Select one or more areas</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {RESPONSIBILITIES.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  active={resp.includes(r)}
                  onClick={() => toggleResp(r)}
                />
              ))}
            </div>

            {/* Section 3: status */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <CircleCheck className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Status</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Current state of the member</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  active={v.status === s}
                  onClick={() => setV((p) => ({ ...p, status: s }))}
                />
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
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <UserPlus className="h-3 w-3" /> Add Member
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}