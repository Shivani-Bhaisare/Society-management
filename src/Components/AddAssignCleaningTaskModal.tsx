// File: AddAssignCleaningTaskModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ClipboardList, Camera, CalendarDays, Clock, Save, ListTodo,
} from 'lucide-react'
import { cleaningTaskSchema } from '@/lib/validations/cleaningTask.schema'

// Config

// TODO: fetch these from the API later
const CATEGORIES = [
  'Lobby Cleaning',
  'Staircase Cleaning',
  'Corridor Cleaning',
  'Washroom Cleaning',
  'Garden / Open Area',
  'Parking Cleaning',
  'Garbage Collection',
  'Other',
]

const STAFF = [
  'Ramesh Kumar',
  'Sunita Devi',
  'Mahesh Yadav',
  'Geeta Bai',
  'Rajesh Singh',
]

// Floors / areas depend on the selected tower
const TOWER_AREAS: Record<string, string[]> = {
  'Tower A': ['Ground Floor', 'Floor 1', 'Floor 2', 'Floor 3', 'Terrace'],
  'Tower B': ['Ground Floor', 'Floor 1', 'Floor 2', 'Floor 3', 'Terrace'],
  'Tower C': ['Ground Floor', 'Floor 1', 'Floor 2', 'Terrace'],
  'Club House': ['Reception', 'Gym', 'Pool Area', 'Banquet Hall'],
}

const TOWERS = Object.keys(TOWER_AREAS)

// Form value types
type TaskValues = {
  title: string
  category: string
  staff: string
  tower: string
  area: string
  date: string // date input value (yyyy-mm-dd)
  startTime: string // time input value (hh:mm)
  dueTime: string // time input value (hh:mm)
  instructions: string
  photoRequired: boolean
}

// Saved payload (passed to the page through onSave)
export type AddAssignCleaningTaskPayload = {
  id: number
  title: string
  category: string
  staff: string
  tower: string
  area: string
  scheduledDate: string
  startTime: string
  dueTime: string
  instructions: string
  photoRequired: boolean
}

const INITIAL: TaskValues = {
  title: '',
  category: '',
  staff: '',
  tower: '',
  area: '',
  date: '',
  startTime: '',
  dueTime: '',
  instructions: '',
  photoRequired: true,
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-60 sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error text wrapper
function Field({
  label, optional = false, error, className = '', children,
}: {
  label: string
  optional?: boolean
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
        {optional && <span className="text-slate-500"> (optional)</span>}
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

// Select with a chevron on the right (placeholder supported)
function Select({
  options, placeholder, error, ...props
}: {
  options: string[]
  placeholder?: string
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls(false, error)} cursor-pointer appearance-none pr-7 ${
          props.value === '' ? 'text-slate-500' : 'text-white'
        }`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-500">
            {placeholder}
          </option>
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

// On / off switch
function Toggle({
  checked, onChange, label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
        checked ? 'bg-linear-to-r from-[#6C63FF] to-[#4DA3FF]' : 'bg-[#272D39]'
      }`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
          checked ? 'left-4.5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

// Drawer wrapper (handles open / close animation)

export default function AddAssignCleaningTaskModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: AddAssignCleaningTaskPayload) => void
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
  onSave?: (data: AddAssignCleaningTaskPayload) => void
}) {
  const [v, setV] = useState<TaskValues>(INITIAL)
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
  const bind = (k: Exclude<keyof TaskValues, 'photoRequired'>) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      // When start time changes, the due time error may no longer be valid, so clear both
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'startTime' ? { dueTime: '' } : {}),
      }))
    },
  })

  // When the tower changes, the floor / area list changes too, so reset it
  function onTowerChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const tower = e.target.value
    setV((p) => ({ ...p, tower, area: '' }))
    setErrors((p) => ({ ...p, tower: '', area: '' }))
  }

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = cleaningTaskSchema.safeParse(v)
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

  function save() {
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      id: Date.now(),
      title: v.title.trim(),
      category: v.category,
      staff: v.staff,
      tower: v.tower,
      area: v.area,
      scheduledDate: v.date,
      startTime: v.startTime,
      dueTime: v.dueTime,
      instructions: v.instructions.trim(),
      photoRequired: v.photoRequired,
    })
    onClose()
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    save()
  }

  const areaOptions = v.tower ? TOWER_AREAS[v.tower] ?? [] : []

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
              <ClipboardList className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Assign Cleaning Task
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
               Create a housekeeping task Towers, areas and staff come from existing society records.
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
            {/* Section: task details */}
            <SectionHead
              icon={ListTodo}
              title="Task Details"
              sub="Title, category, staff, location and schedule"
            />

            {/* Task title: full width */}
            <Field label="Task Title" error={errors.title}>
              <IconInput
                icon={ClipboardList}
                {...bind('title')}
                error={!!errors.title}
                placeholder="e.g. Tower A - Lobby Cleaning"
              />
            </Field>

            {/* Category + Staff */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Cleaning Category" error={errors.category}>
                <Select
                  {...bind('category')}
                  options={CATEGORIES}
                  placeholder="Select Category"
                  error={!!errors.category}
                />
              </Field>

              <Field label="Assigned Housekeeping Staff" error={errors.staff}>
                <Select
                  {...bind('staff')}
                  options={STAFF}
                  placeholder="Select Staff Member"
                  error={!!errors.staff}
                />
              </Field>
            </div>

            {/* Tower + Floor / Area */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tower / Block" error={errors.tower}>
                <Select
                  value={v.tower}
                  onChange={onTowerChange}
                  options={TOWERS}
                  placeholder="Select"
                  error={!!errors.tower}
                />
              </Field>

              <Field label="Floor / Area" error={errors.area}>
                <Select
                  {...bind('area')}
                  options={areaOptions}
                  placeholder={v.tower ? 'Select Floor / Area' : 'Pick Tower First'}
                  disabled={!v.tower}
                  error={!!errors.area}
                />
              </Field>
            </div>

            {/* Scheduled date: full width */}
            <div className="mt-3">
              <Field label="Scheduled Date" error={errors.date}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('date')}
                    className={`${inputCls(true, !!errors.date)} scheme-dark ${v.date ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>
            </div>

            {/* Start time + Due time */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Start Time" optional error={errors.startTime}>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="time"
                    {...bind('startTime')}
                    className={`${inputCls(true, !!errors.startTime)} scheme-dark ${v.startTime ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="Due Time" optional error={errors.dueTime}>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="time"
                    {...bind('dueTime')}
                    className={`${inputCls(true, !!errors.dueTime)} scheme-dark ${v.dueTime ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>
            </div>

            {/* Task instructions: full width textarea */}
            <div className="mt-3">
              <Field label="Task Instructions" error={errors.instructions}>
                <textarea
                  {...bind('instructions')}
                  rows={4}
                  className={`${inputCls(false, !!errors.instructions)} resize-none`}
                  placeholder="What should be cleaned and how?"
                />
              </Field>
            </div>

            {/* Photo evidence toggle (dashed card) */}
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14]/40 p-2.5 sm:p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                  <Camera className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-white sm:text-xs">
                    Photo Evidence Required
                  </p>
                  <p className="text-[9px] text-slate-400 sm:text-[11px]">
                    Staff must upload a completion photo from the Staff App.
                  </p>
                </div>
              </div>
              <Toggle
                checked={v.photoRequired}
                onChange={(next) => setV((p) => ({ ...p, photoRequired: next }))}
                label="Photo evidence required"
              />
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Task
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}