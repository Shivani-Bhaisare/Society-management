'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronDown, CalendarDays, Trash2, FileText, Upload, Save } from 'lucide-react'

// Config

const VEHICLE_TYPES = ['Two Wheeler', 'Four Wheeler', 'Bicycle', 'Other']
const COLORS = ['Black', 'White', 'Silver', 'Grey', 'Red', 'Blue', 'Green', 'Yellow', 'Other']

// Sample data: Tower -> Unit -> Residents (replace with API data)
const TOWER_DATA: Record<string, Record<string, string[]>> = {
  'Tower A': {
    'A-101': ['Rajesh Sharma', 'Meena Sharma'],
    'A-102': ['Amit Verma'],
  },
  'Tower B': {
    'B-201': ['Suresh Patel'],
    'B-202': ['Neha Gupta', 'Rohit Gupta'],
  },
  'Tower C': {
    'C-301': ['Vikram Singh'],
  },
}

// Types

// Values the user can change in the form
export type EditVehicleFormValues = {
  vehicleNumber: string
  vehicleType: string
  make: string
  model: string
  color: string
  registrationDate: string // date input value (yyyy-mm-dd)
  tower: string
  unit: string
  resident: string
}

// Data sent back when "Save Changes" is clicked
export type EditVehiclePayload = EditVehicleFormValues & {
  certificate: File | null // newly uploaded file (null if nothing uploaded)
  removeCertificate: boolean // true if the existing file was removed
}

export type EditVehicleDetails = {
  vehicleNumber: string // header sub title: "MH 12 AB 4521"
  documentName?: string // not shown in the form until the user uploads a file
  documentSize?: string // not shown in the form until the user uploads a file
  // Initial values of the form (optional, blank if not passed)
  values?: Partial<EditVehicleFormValues>
}

// Blank data (used if no vehicle is passed)
export const EMPTY_EDIT_VEHICLE: EditVehicleDetails = {
  vehicleNumber: '',
  documentName: '',
  documentSize: '',
  values: {},
}

// All inputs start blank
const BLANK: EditVehicleFormValues = {
  vehicleNumber: '',
  vehicleType: '',
  make: '',
  model: '',
  color: '',
  registrationDate: '',
  tower: '',
  unit: '',
  resident: '',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF

// Input / select style (same as EditStaffAttendanceModal)
const field = (error = false) =>
  `w-full rounded-lg border bg-[#10131A] px-3 py-2 text-[11px] text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60 disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  }`

// Small label above every field
function Label({ text, htmlFor }: { text: string; htmlFor: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[10px] font-semibold text-white sm:text-[11px]"
    >
      {text}
    </label>
  )
}

// Section heading with the blue accent bar on the left (like the Figma design)
function SectionTitle({
  title, className = '',
}: {
  title: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2 ${className}`}>
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
    </div>
  )
}

// Label + control + error text wrapper
function Field({
  label, htmlFor, error, className = '', children,
}: {
  label: string
  htmlFor: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <Label text={label} htmlFor={htmlFor} />
      {children}
      {error && <p className="mt-1 text-[10px] text-red-400">{error}</p>}
    </div>
  )
}

// Select with a blank first option and a chevron on the right
function Select({
  id, options, error, ...props
}: {
  id: string
  options: string[]
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        id={id}
        {...props}
        className={`${field(error)} cursor-pointer appearance-none pr-9`}
      >
        {/* Blank option (shown when nothing is selected) */}
        <option value="" className="bg-[#10131A]" />
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function EditVehicleModal({
  open,
  onClose,
  onSave,
  vehicle = EMPTY_EDIT_VEHICLE,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: EditVehiclePayload) => void
  vehicle?: EditVehicleDetails
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} vehicle={vehicle} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, vehicle,
}: {
  onClose: () => void
  onSave?: (data: EditVehiclePayload) => void
  vehicle: EditVehicleDetails
}) {
  const [v, setV] = useState<EditVehicleFormValues>({ ...BLANK, ...vehicle.values })
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Only the file picked by the user is shown (no pre-filled document)
  const [file, setFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Dependent dropdown lists
  const towers = Object.keys(TOWER_DATA)
  const units = v.tower ? Object.keys(TOWER_DATA[v.tower] ?? {}) : []
  const residents = v.tower && v.unit ? TOWER_DATA[v.tower]?.[v.unit] ?? [] : []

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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof EditVehicleFormValues) => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => {
        const next = { ...p, [k]: val }
        // Reset child dropdowns when a parent changes
        if (k === 'tower') { next.unit = ''; next.resident = '' }
        if (k === 'unit') next.resident = ''
        return next
      })
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Simple validation (main fields are required)
  function validate() {
    const err: Record<string, string> = {}
    if (!v.vehicleNumber.trim()) err.vehicleNumber = 'Vehicle number is required'
    if (!v.make.trim()) err.make = 'Vehicle make is required'
    if (!v.model.trim()) err.model = 'Vehicle model is required'
    if (!v.registrationDate) err.registrationDate = 'Registration date is required'
    if (!v.tower) err.tower = 'Select a tower / block'
    if (!v.unit) err.unit = 'Select a unit / flat'
    if (!v.resident) err.resident = 'Select a resident'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    // TODO: add API call here (update the vehicle)
    onSave?.({
      ...v,
      certificate: file,
      removeCertificate: false,
    })
    onClose()
  }

  // File name and size are shown only after the user uploads a file
  const docName = file ? file.name : ''
  const docSize = file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : ''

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
        {/* Header: "Edit Vehicle" + sub title */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">
              Edit Vehicle
            </h2>
            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              Update vehicle details or unit association
              {vehicle.vehicleNumber ? ` for ${vehicle.vehicleNumber}.` : '.'}
            </p>
          </div>

          {/* Close button: plain X, soft hover background */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Form (scrollable body + fixed footer buttons) */}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          {/* Scrollable body (scrollbar hidden) */}
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
            {/* Section: vehicle information */}
            <SectionTitle title="Vehicle Information" />
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3 min-[480px]:grid-cols-2 sm:p-3.5">
              <Field label="Vehicle Number" htmlFor="ev-number" error={errors.vehicleNumber}>
                <input
                  id="ev-number"
                  {...bind('vehicleNumber')}
                  className={field(!!errors.vehicleNumber)}
                />
              </Field>

              <Field label="Vehicle Type" htmlFor="ev-type">
                <Select id="ev-type" {...bind('vehicleType')} options={VEHICLE_TYPES} />
              </Field>

              <Field label="Vehicle Make" htmlFor="ev-make" error={errors.make}>
                <input
                  id="ev-make"
                  {...bind('make')}
                  className={field(!!errors.make)}
                />
              </Field>

              <Field label="Vehicle Model" htmlFor="ev-model" error={errors.model}>
                <input
                  id="ev-model"
                  {...bind('model')}
                  className={field(!!errors.model)}
                />
              </Field>

              <Field label="Vehicle Color" htmlFor="ev-color">
                <Select id="ev-color" {...bind('color')} options={COLORS} />
              </Field>

              <Field label="Registration Date" htmlFor="ev-date" error={errors.registrationDate}>
                <div className="relative">
                  {/* Light "mm/dd/yyyy" text is hidden while the date is empty */}
                  <input
                    id="ev-date"
                    type="date"
                    {...bind('registrationDate')}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    className={`${field(!!errors.registrationDate)} pr-9 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden ${
                      v.registrationDate ? '' : 'text-transparent focus:text-white'
                    }`}
                  />
                  <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300" />
                </div>
              </Field>
            </div>

            {/* Section: resident association */}
            <SectionTitle title="Resident Association" className="mt-5" />
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3 min-[480px]:grid-cols-2 sm:p-3.5">
              <Field label="Tower / Block" htmlFor="ev-tower" error={errors.tower}>
                <Select
                  id="ev-tower"
                  {...bind('tower')}
                  options={towers}
                  error={!!errors.tower}
                />
              </Field>

              <Field label="Unit / Flat" htmlFor="ev-unit" error={errors.unit}>
                <Select
                  id="ev-unit"
                  {...bind('unit')}
                  options={units}
                  disabled={!v.tower}
                  error={!!errors.unit}
                />
              </Field>

              <Field
                label="Resident"
                htmlFor="ev-resident"
                error={errors.resident}
                className="min-[480px]:col-span-2"
              >
                <Select
                  id="ev-resident"
                  {...bind('resident')}
                  options={residents}
                  disabled={!v.unit}
                  error={!!errors.resident}
                />
              </Field>
            </div>

            {/* Section: vehicle documents */}
            <SectionTitle title="Vehicle Documents" className="mt-5" />
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />

            {/* CHANGED: before upload it shows "Upload Registration Certificate" + Upload button.
                After upload it shows the file name + size and the trash button.
                select-none removes the blue text selection highlight */}
            <div className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 select-none items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2">
                <span className="flex min-w-0 items-center gap-2">
                  {docName ? (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[#A29CFF]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                  <span className="min-w-0 truncate text-[10px] font-semibold text-white sm:text-[11px]">
                    {docName
                      ? `${docName}${docSize ? ` (${docSize})` : ''}`
                      : 'Upload Registration Certificate'}
                  </span>
                </span>
                {!docName && (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="shrink-0 cursor-pointer rounded-md border border-[#272D39] px-3 py-1 text-[10px] font-semibold text-white hover:bg-white/5 sm:text-[11px]"
                  >
                    Upload
                  </button>
                )}
              </div>

              {/* Remove file button (only after a document is uploaded) */}
              {docName && (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null)
                    if (fileRef.current) fileRef.current.value = ''
                  }}
                  aria-label="Remove file"
                  className="shrink-0 cursor-pointer rounded-lg border border-[#272D39] bg-[#0B0E14] p-2 text-slate-300 transition hover:bg-white/5 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Bottom spacing so the card does not touch the footer */}
            <div className="h-3 sm:h-4" />
          </div>

          {/* Footer buttons (same style as EditStaffAttendanceModal):
              Cancel (outline) + Save Changes (gradient), with a top border line */}
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:px-5">
            <button
              type="button"
              onClick={onClose}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] bg-[#10131A] px-4 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:flex-none sm:text-xs"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:flex-none sm:text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>,
    document.body,
  )
}