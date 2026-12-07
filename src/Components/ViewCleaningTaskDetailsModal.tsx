'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ImageOff, Save, RefreshCw, X } from 'lucide-react'

/* ---------- Types ---------- */

// One line of the activity history (title + small text under it)
export type CleaningHistoryItem = {
  title: string // example: "Marked Pending"
  meta: string // example: "29 Oct, 10:00 AM · Housekeeping Supervisor"
}

// Cleaning task data needed by this popup (fields left empty show "-")
export type CleaningTaskDetails = {
  id: string // internal row id
  taskCode: string // example: "HK-1024"
  title: string // example: "Lobby Cleaning"
  category: string // example: "Lobby Cleaning"
  tower: string // example: "Tower A"
  floor: string // example: "Ground Floor Lobby"
  status: string // Completed | In Progress | Assigned | Pending
  staff: string // example: "Ramesh Kumar"
  date: string // example: "28-Oct-2026"
  timeWindow: string // example: "08:00 AM - 10:00 AM"
  photoEvidence: string // example: "Uploaded Photo"
  instruction: string // example: "Clean entrance glass, reception desk, and floor mats."
  photoUrl?: string // completion photo (undefined = default photo, "" = "No Completion Photo")
  history: CleaningHistoryItem[] // newest first
}

// Values typed in the "Update Task" box (all blank by default)
export type CleaningTaskUpdateValues = {
  status: string
  staff: string
  floor: string
  notes: string
}

/* ---------- Config (replace with API data later) ---------- */

// Default completion photo (file is inside the /public folder)
const DEFAULT_PHOTO = '/img56.png'

const STATUS_OPTIONS = ['Completed', 'In Progress', 'Assigned', 'Pending']

const DEFAULT_STAFF = [
  'Ramesh Kumar',
  'Sanjay Patil',
  'Meena Shah',
  'Kavita Shah',
]

const DEFAULT_AREAS = [
  'Ground Floor Lobby',
  'Staircase',
  'Corridor',
  'Terrace',
  'Gym & Lounge',
  'Parking',
]

// Text colour for the status value
const STATUS_COLOR: Record<string, string> = {
  Completed: 'text-emerald-400',
  'In Progress': 'text-orange-400',
  Assigned: 'text-blue-400',
  Pending: 'text-red-500',
}

const BLANK_UPDATE: CleaningTaskUpdateValues = {
  status: '',
  staff: '',
  floor: '',
  notes: '',
}

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Section title with the blue bar on the left
function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="border-l-2 border-blue-500 pl-2 text-xs font-bold text-white sm:text-sm">
      {title}
    </h3>
  )
}

// Bordered card that holds the rows (light outline like the design)
function InfoCard({
  children, className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`overflow-hidden rounded-lg border border-white/70 bg-[#10131A] ${className}`}>
      {children}
    </div>
  )
}

// One row: label on the left, value on the right
function InfoRow({
  label, value, accent, valueClass,
}: {
  label: string
  value?: string
  accent?: boolean // cyan label + value (Instruction)
  valueClass?: string // custom value colour (example: green for "Completed")
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#272D39] px-3 py-2 last:border-b-0">
      <span className={`shrink-0 text-[10px] ${accent ? 'text-cyan-400' : 'text-slate-300'}`}>
        {label}
      </span>
      <span
        className={`min-w-0 text-right text-[10px] font-semibold ${
          valueClass ?? (accent ? 'text-cyan-400' : 'text-white')
        }`}
      >
        {value || '-'}
      </span>
    </div>
  )
}

// Shared input style (same as the other modals)
const inputCls =
  'w-full rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs'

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
      <label className="mb-1 block text-[10px] text-slate-300 sm:text-[11px]">{label}</label>
      {children}
    </div>
  )
}

// Select with a chevron on the right (blank placeholder by default)
function Select({
  options, placeholder, ...props
}: {
  options: string[]
  placeholder: string
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls} cursor-pointer appearance-none pr-7 ${
          props.value === '' ? 'text-slate-500' : 'text-white'
        }`}
      >
        <option value="" className="bg-[#10131A] text-slate-500">{placeholder}</option>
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

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function ViewCleaningTaskDetailsModal({
  task,
  onClose,
  onSaveCorrection,
  onUpdateStatus,
  staffOptions = DEFAULT_STAFF,
  areaOptions = DEFAULT_AREAS,
}: {
  task: CleaningTaskDetails | null // null = popup closed
  onClose: () => void
  // Called with the typed values when "Save Correction" is clicked
  onSaveCorrection?: (task: CleaningTaskDetails, values: CleaningTaskUpdateValues) => void
  // Called with the typed values when "Update Status" is clicked
  onUpdateStatus?: (task: CleaningTaskDetails, values: CleaningTaskUpdateValues) => void
  staffOptions?: string[]
  areaOptions?: string[]
}) {
  return (
    <AnimatePresence>
      {task && (
        // key makes the popup reset when another task is selected
        <Body
          key={task.id}
          task={task}
          onClose={onClose}
          onSaveCorrection={onSaveCorrection}
          onUpdateStatus={onUpdateStatus}
          staffOptions={staffOptions}
          areaOptions={areaOptions}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  task, onClose, onSaveCorrection, onUpdateStatus, staffOptions, areaOptions,
}: {
  task: CleaningTaskDetails
  onClose: () => void
  onSaveCorrection?: (task: CleaningTaskDetails, values: CleaningTaskUpdateValues) => void
  onUpdateStatus?: (task: CleaningTaskDetails, values: CleaningTaskUpdateValues) => void
  staffOptions: string[]
  areaOptions: string[]
}) {
  // "Update Task" inputs start blank
  const [v, setV] = useState<CleaningTaskUpdateValues>(BLANK_UPDATE)
  // Switches to the empty photo box when the image file can not be loaded
  const [photoFailed, setPhotoFailed] = useState(false)

  // Completion photo: undefined = default photo, "" = no photo
  const photoSrc = task.photoUrl === undefined ? DEFAULT_PHOTO : task.photoUrl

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

  // Connects an input to the form state
  const bind = (k: keyof CleaningTaskUpdateValues) => ({
    value: v[k] ?? '',
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
    },
  })

  // "Update Status" button (form submit)
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // TODO: add API call here
    onUpdateStatus?.(task, v)
    onClose()
  }

  // "Save Correction" button
  function saveCorrection() {
    // TODO: add API call here
    onSaveCorrection?.(task, v)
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
        role="dialog"
        aria-modal="true"
        noValidate
        onSubmit={submit}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header: task title + task code, close button on the right */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">{task.title}</h2>
            <p className="truncate text-[10px] text-slate-300 sm:text-xs">{task.taskCode}</p>
          </div>
          {/* Close button (same style as the other modals) */}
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
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="flex flex-col gap-4">
            {/* Task Information */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Task Information" />
              <InfoCard>
                <InfoRow label="Category" value={task.category} />
                <InfoRow label="Tower / Block" value={task.tower} />
                <InfoRow label="Floor / Area" value={task.floor} />
                <InfoRow
                  label="Status"
                  value={task.status}
                  valueClass={STATUS_COLOR[task.status] ?? 'text-white'}
                />
                <InfoRow label="Assigned Staff" value={task.staff} />
                <InfoRow label="Scheduled Date" value={task.date} />
                <InfoRow label="Time Window" value={task.timeWindow} />
                <InfoRow label="Photo Evidence" value={task.photoEvidence} />
                <InfoRow label="Instruction" value={task.instruction} accent />
              </InfoCard>
            </div>

            {/* Completion Evidence (photo box, empty state when no photo) */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Completion Evidence" />
              <InfoCard className="p-1.5">
                {photoSrc && !photoFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoSrc}
                    alt="Completion evidence"
                    onError={() => setPhotoFailed(true)}
                    className="h-24 w-full rounded-md border border-[#272D39] object-cover sm:h-28"
                  />
                ) : (
                  <div className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#0B0E14] sm:h-28">
                    <ImageOff className="h-4 w-4 text-blue-500" />
                    <p className="text-[9px] font-semibold text-white">No Completion Photo Uploaded</p>
                  </div>
                )}
              </InfoCard>
            </div>

            {/* Update Task (inputs are blank) */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Update Task" />
              <InfoCard className="p-2.5 sm:p-3">
                {/* Status + Assigned staff */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Status">
                    <Select
                      {...bind('status')}
                      options={STATUS_OPTIONS}
                      placeholder="Select Status"
                    />
                  </Field>

                  <Field label="Assigned Staff">
                    <Select
                      {...bind('staff')}
                      options={staffOptions}
                      placeholder="Select Staff Member"
                    />
                  </Field>
                </div>

                {/* Floor / area: full width */}
                <div className="mt-3">
                  <Field label="Floor / Area">
                    <Select
                      {...bind('floor')}
                      options={areaOptions}
                      placeholder="Select Floor / Area"
                    />
                  </Field>
                </div>

                {/* Notes: full width textarea */}
                <div className="mt-3">
                  <Field label="Notes">
                    <textarea
                      {...bind('notes')}
                      rows={3}
                      className={`${inputCls} resize-none`}
                      placeholder="Reason / Notes Only"
                    />
                  </Field>
                </div>
              </InfoCard>
            </div>

            {/* Activity History: dots joined by a dashed line */}
            <div className="flex flex-col gap-2.5">
              <SectionTitle title="Activity History" />
              <InfoCard>
                {task.history.length === 0 ? (
                  <p className="px-3 py-4 text-center text-[10px] text-slate-500">No history yet</p>
                ) : (
                  <ul className="p-3">
                    {task.history.map((h, i) => {
                      const isLast = i === task.history.length - 1
                      return (
                        <li key={`${h.title}-${i}`} className={`relative pl-5 ${isLast ? '' : 'pb-3.5'}`}>
                          {/* Dashed line down to the next dot */}
                          {!isLast && (
                            <span className="absolute bottom-0 left-0.75 top-3 border-l border-dashed border-slate-500" />
                          )}
                          {/* Blue dot */}
                          <span className="absolute left-0 top-1 h-2 w-2 rounded-full bg-blue-600" />
                          <p className="text-[10px] font-semibold text-white">{h.title}</p>
                          <p className="mt-0.5 text-[9px] text-slate-400">{h.meta}</p>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </InfoCard>
            </div>
          </div>
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={saveCorrection}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Correction
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <RefreshCw className="h-3 w-3" /> Update Status
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}