'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, FileText, Tag, Flag, Phone, CalendarDays, Building2, Home, User,
  UserCheck, Users, ClipboardList, MapPin, Wrench, Paperclip, Plus, FilePlus2,
} from 'lucide-react'

// Config (dropdown options)

const CATEGORIES = [
  'Plumbing', 'Electrical', 'Lift', 'Security', 'Housekeeping',
  'Parking', 'Water Supply', 'Noise', 'Other',
]

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

const TOWERS = ['Tower A', 'Tower B', 'Tower C', 'Tower D']

const STAFF = ['Suresh Patel', 'Ramesh Kumar', 'Anil Sharma']

const TEAMS = [
  'Maintenance Team', 'Security Team', 'Housekeeping Team', 'Electrical Team',
]

// Form value types
type NewComplaintValues = {
  title: string
  category: string
  priority: string
  contact: string
  dateReported: string
  description: string
  tower: string
  flat: string
  residentName: string
  assignTo: string
  resolutionDate: string
  team: string
}

// All inputs start blank
const INITIAL: NewComplaintValues = {
  title: '', category: '', priority: '', contact: '', dateReported: '',
  description: '', tower: '', flat: '', residentName: '',
  assignTo: '', resolutionDate: '', team: '',
}

export type AddNewComplaintPayload = NewComplaintValues & {
  id: number
  attachments: File[]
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
    <div className={`min-w-0 ${className}`}>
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
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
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

// Date input with calendar icon on the left
function IconDate({
  error, value, ...props
}: { error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        value={value}
        {...props}
        className={`${inputCls(true, error)} scheme-dark ${value ? '' : 'text-slate-500'}`}
      />
    </div>
  )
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

// Drawer wrapper (handles open / close animation)

export default function AddNewComplaintDrawer({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AddNewComplaintPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <AddNewBody onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function AddNewBody({
  onClose, onSave,
}: {
  onClose: () => void
  onSave?: (data: AddNewComplaintPayload) => void
}) {
  const [v, setV] = useState<NewComplaintValues>(INITIAL)
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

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
  const bind = (k: keyof NewComplaintValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Add selected files to the attachment list
  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? [])
    setFiles((p) => [...p, ...list])
    e.target.value = ''
  }

  // Simple validation
  function validate() {
    const err: Record<string, string> = {}
    if (!v.title.trim()) err.title = 'Complaint title is required'
    if (!v.category) err.category = 'Select a category'
    if (v.contact.trim() && !/^\+?\d[\d\s]{8,14}$/.test(v.contact.trim()))
      err.contact = 'Enter a valid phone number'
    if (!v.description.trim()) err.description = 'Description is required'
    if (v.dateReported && v.resolutionDate && v.resolutionDate < v.dateReported)
      err.resolutionDate = 'Resolution date must be after reported date'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSave?.({ ...v, id: Date.now(), attachments: files })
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
              <FilePlus2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Create complaint</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Residents should primarily submit complaints through the Resident App.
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
            {/* Section 1: complaint information */}
            <SectionHead
              icon={ClipboardList}
              title="Complaint Information"
              sub="Issue, category and priority"
            />

            {/* Title: full width */}
            <Field label="Complaint Title" error={errors.title}>
              <IconInput
                icon={FileText}
                {...bind('title')}
                error={!!errors.title}
                placeholder="e.g. Water Leakage In Bathroom"
              />
            </Field>

            {/* Category + Priority */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Complaint Category" error={errors.category}>
                <IconSelect
                  icon={Tag}
                  {...bind('category')}
                  error={!!errors.category}
                  placeholder="Select Category"
                  options={CATEGORIES}
                />
              </Field>
              <Field label="Priority" error={errors.priority}>
                <IconSelect
                  icon={Flag}
                  {...bind('priority')}
                  placeholder="Select Priority"
                  options={PRIORITIES}
                />
              </Field>
            </div>

            {/* Contact + Date reported */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Contact Information" error={errors.contact}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  {...bind('contact')}
                  error={!!errors.contact}
                  placeholder="+91"
                />
              </Field>
              <Field label="Date Reported" error={errors.dateReported}>
                <IconDate {...bind('dateReported')} />
              </Field>
            </div>
            <p className="mt-1.5 text-[9px] text-slate-400 sm:text-[10px]">
              Restricted to authorized administrators
            </p>

            {/* Description */}
            <div className="mt-3">
              <Field label="Detailed Description" error={errors.description}>
                <textarea
                  {...bind('description')}
                  rows={4}
                  className={`${inputCls(false, !!errors.description)} resize-none`}
                  placeholder="Describe the issue in detail"
                />
              </Field>
            </div>

            {/* Section 2: resident information */}
            <SectionHead
              icon={MapPin}
              title="Resident Information"
              sub="Tower, flat and resident"
              divider
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tower / Block" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  placeholder="Select Tower"
                  options={TOWERS}
                />
              </Field>
              <Field label="Flat Number" error={errors.flat}>
                <IconInput
                  icon={Home}
                  {...bind('flat')}
                  error={!!errors.flat}
                  placeholder="e.g. 100"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Resident Name" error={errors.residentName}>
                <IconInput
                  icon={User}
                  {...bind('residentName')}
                  error={!!errors.residentName}
                  placeholder="Resident name"
                />
              </Field>
            </div>

            {/* Section 3: assignment */}
            <SectionHead
              icon={Wrench}
              title="Assignment"
              sub="Staff, team and resolution date"
              divider
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Assign To" error={errors.assignTo}>
                <IconSelect
                  icon={UserCheck}
                  {...bind('assignTo')}
                  placeholder="Select Staff Member"
                  options={STAFF}
                />
              </Field>
              <Field label="Resolution Date" error={errors.resolutionDate}>
                <IconDate {...bind('resolutionDate')} error={!!errors.resolutionDate} />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Responsible Team" error={errors.team}>
                <IconSelect
                  icon={Users}
                  {...bind('team')}
                  placeholder="Select Team"
                  options={TEAMS}
                />
              </Field>
            </div>

            {/* Section 4: attachments */}
            <SectionHead
              icon={Paperclip}
              title="Attachments"
              sub="Upload photos or supporting documents"
              divider
            />

            <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] p-2.5">
              <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">
                {files.length > 0 ? `${files.length} file(s) selected` : 'No file selected'}
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#6C63FF] bg-[#6C63FF]/20 px-2.5 py-1 text-[10px] text-[#A29CFF] transition-colors hover:bg-[#6C63FF]/30 sm:text-[11px]"
              >
                <Plus className="h-3 w-3" /> Browse
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={onFiles}
                className="hidden"
              />
            </div>

            {/* Selected files list */}
            {files.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {files.map((f, i) => (
                  <li
                    key={`${f.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-1.5 text-[10px] text-slate-300 sm:text-[11px]"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      aria-label="Remove file"
                      onClick={() => setFiles((p) => p.filter((_, x) => x !== i))}
                      className="shrink-0 cursor-pointer text-slate-400 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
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
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
          <FilePlus2 className="h-3 w-3" /> Create Complaint
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}