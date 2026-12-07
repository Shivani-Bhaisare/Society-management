'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, SlidersHorizontal, Building2, MapPin, User, ClipboardList,
  CircleCheck, UserCheck, CalendarDays, RotateCcw, Check, ListFilter,
} from 'lucide-react'

// Config (replace with API data later)

// Floors / areas depend on the selected tower
const TOWER_AREAS: Record<string, string[]> = {
  'Tower A': ['Ground Floor', 'Floor 1', 'Floor 2', 'Floor 3', 'Terrace'],
  'Tower B': ['Ground Floor', 'Floor 1', 'Floor 2', 'Floor 3', 'Terrace'],
  'Tower C': ['Ground Floor', 'Floor 1', 'Floor 2', 'Terrace'],
  'Club House': ['Reception', 'Gym', 'Pool Area', 'Banquet Hall'],
}

const DEFAULT_TOWERS = Object.keys(TOWER_AREAS)

const DEFAULT_STAFF = [
  'Ramesh Kumar',
  'Sanjay Patil',
  'Meena Shah',
  'Kavita Shah',
]

const DEFAULT_CATEGORIES = [
  'Lobby Cleaning',
  'Staircase Cleaning',
  'Corridor Cleaning',
  'Washroom Cleaning',
  'Garden / Open Area',
  'Parking Cleaning',
  'Garbage Collection',
  'Other',
]

const TASK_STATUSES = ['Completed', 'In Progress', 'Assigned', 'Pending']
const ATTENDANCE_STATUSES = ['Present', 'Not Marked', 'On Leave']

// Filter value types ("" means "all", no filter on that field)
export type HouseKeepingFilterValues = {
  tower: string
  area: string
  staff: string
  category: string
  taskStatus: string
  attendanceStatus: string
  fromDate: string // date input value (yyyy-mm-dd)
  toDate: string // date input value (yyyy-mm-dd)
}

export const EMPTY_HOUSEKEEPING_FILTERS: HouseKeepingFilterValues = {
  tower: '',
  area: '',
  staff: '',
  category: '',
  taskStatus: '',
  attendanceStatus: '',
  fromDate: '',
  toDate: '',
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false) =>
  `w-full rounded-md border border-[#272D39] bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    icon ? 'pl-8 pr-2.5' : 'px-2.5'
  }`

// Label + input wrapper
function Field({
  label, className = '', children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, ...props
}: {
  icon: React.ElementType
  placeholder: string
  options: string[]
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true)} cursor-pointer appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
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

// Modal wrapper (handles open / close animation)

export default function FilterHouseKeepingModal({
  open,
  onClose,
  onApply,
  onReset,
  initial = EMPTY_HOUSEKEEPING_FILTERS,
  towers = DEFAULT_TOWERS,
  staffList = DEFAULT_STAFF,
  categories = DEFAULT_CATEGORIES,
}: {
  open: boolean
  onClose: () => void
  // Called with the selected filters when "Apply Filters" is clicked
  onApply?: (data: HouseKeepingFilterValues) => void
  // Called when "Reset Filters" is clicked
  onReset?: () => void
  // Starting values (blank by default)
  initial?: HouseKeepingFilterValues
  towers?: string[]
  staffList?: string[]
  categories?: string[]
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          onClose={onClose}
          onApply={onApply}
          onReset={onReset}
          initial={initial}
          towers={towers}
          staffList={staffList}
          categories={categories}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  onClose, onApply, onReset, initial, towers, staffList, categories,
}: {
  onClose: () => void
  onApply?: (data: HouseKeepingFilterValues) => void
  onReset?: () => void
  initial: HouseKeepingFilterValues
  towers: string[]
  staffList: string[]
  categories: string[]
}) {
  // Local draft: nothing is applied until "Apply Filters" is clicked
  const [v, setV] = useState<HouseKeepingFilterValues>(initial)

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

  // Connects an input / select to the draft state
  const bind = (k: keyof HouseKeepingFilterValues) => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
    },
  })

  // When the tower changes, the floor / area list changes too, so reset it
  function onTowerChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const tower = e.target.value
    setV((p) => ({ ...p, tower, area: '' }))
  }

  // Floor / area options: only the selected tower's areas, or all areas when no tower is selected
  const areaOptions = v.tower
    ? TOWER_AREAS[v.tower] ?? []
    : Array.from(new Set(Object.values(TOWER_AREAS).flat()))

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // TODO: add API call here
    onApply?.(v)
    onClose()
  }

  // Clear every filter, apply immediately and close
  function reset() {
    setV(EMPTY_HOUSEKEEPING_FILTERS)
    onApply?.(EMPTY_HOUSEKEEPING_FILTERS)
    onReset?.()
    onClose()
  }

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
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <SlidersHorizontal className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Filter</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Narrow down tasks and attendance records.</p>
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
            {/* Section: filter options */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ListFilter className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Filter Options</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">Location, staff, status and date range</p>
              </div>
            </div>

            {/* Tower + Floor / Area */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tower / Block">
                <IconSelect
                  icon={Building2}
                  value={v.tower}
                  onChange={onTowerChange}
                  placeholder="All"
                  options={towers}
                />
              </Field>

              <Field label="Floor / Area">
                <IconSelect
                  icon={MapPin}
                  {...bind('area')}
                  placeholder="All"
                  options={areaOptions}
                />
              </Field>
            </div>

            {/* Assigned staff + Cleaning category */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Assigned Staff">
                <IconSelect
                  icon={User}
                  {...bind('staff')}
                  placeholder="All"
                  options={staffList}
                />
              </Field>

              <Field label="Cleaning Category">
                <IconSelect
                  icon={ClipboardList}
                  {...bind('category')}
                  placeholder="All"
                  options={categories}
                />
              </Field>
            </div>

            {/* Task status + Attendance status */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Task Status">
                <IconSelect
                  icon={CircleCheck}
                  {...bind('taskStatus')}
                  placeholder="All"
                  options={TASK_STATUSES}
                />
              </Field>

              <Field label="Attendance Status">
                <IconSelect
                  icon={UserCheck}
                  {...bind('attendanceStatus')}
                  placeholder="All"
                  options={ATTENDANCE_STATUSES}
                />
              </Field>
            </div>

            {/* From date + To date */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="From Date">
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('fromDate')}
                    max={v.toDate || undefined}
                    className={`${inputCls(true)} scheme-dark ${v.fromDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="To Date">
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind('toDate')}
                    min={v.fromDate || undefined}
                    className={`${inputCls(true)} scheme-dark ${v.toDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>
            </div>
          </div>

          {/* Helper note under the card */}
          <p className="mt-2 text-[9px] text-slate-400 sm:text-[11px]">
            Attendance Status applies to the Attendance section. Tower and Staff apply to both.
          </p>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={reset}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Reset Filters
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Check className="h-3 w-3" /> Apply Filters
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}