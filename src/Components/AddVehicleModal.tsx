// File: AddVehicleModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Car, CalendarDays, Upload, FileText, Trash2, ChevronDown, Hash, Tag,
  Palette, Building2, House, User, Users, Plus,
} from 'lucide-react'
import {
  addVehicleSchema,
  validateVehicleFile,
  VEHICLE_MAX_FILE_MB,
} from '@/lib/validations/addVehicle.schema'

/* ---------- Config ---------- */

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

// Form value types (all inputs are strings)
type VehicleValues = {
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

// Data sent back when "Register Vehicle" is clicked
export type VehiclePayload = VehicleValues & {
  id: number
  certificate: File | null
}

// All inputs start blank
const INITIAL: VehicleValues = {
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

// Hide the scrollbar but keep scrolling
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddUnitModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-60 sm:py-2.5 sm:text-xs ${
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
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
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
      <input {...props} className={`${inputCls(true, error)} ${props.className ?? ''}`} />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right (first option is blank)
function IconSelect({
  icon: Icon, options, error, ...props
}: {
  icon: React.ElementType
  options: string[]
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7`}
      >
        {/* Blank option (shown when nothing is selected) */}
        <option value="" className="bg-[#10131A] text-white" />
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Section heading (small icon box + title)
function SectionHead({
  icon: Icon, title, className = '',
}: {
  icon: React.ElementType
  title: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  )
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddVehicleModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: VehiclePayload) => void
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
  onSave?: (data: VehiclePayload) => void
}) {
  const [v, setV] = useState<VehicleValues>(INITIAL)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null)

  // Dependent dropdown lists
  const towers = Object.keys(TOWER_DATA)
  const units = v.tower ? Object.keys(TOWER_DATA[v.tower] ?? {}) : []
  const residents = v.tower && v.unit ? TOWER_DATA[v.tower]?.[v.unit] ?? [] : []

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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof VehicleValues) => ({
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
      // Vehicle number error depends on the vehicle type, so clear both when type changes
      setErrors((p) => ({
        ...p,
        [k]: '',
        ...(k === 'vehicleType' ? { vehicleNumber: '' } : {}),
        ...(k === 'tower' ? { unit: '', resident: '' } : {}),
        ...(k === 'unit' ? { resident: '' } : {}),
      }))
    },
  })

  // Handle the selected certificate (rules come from the schema file)
  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return

    const fileError = validateVehicleFile(f)
    if (fileError) {
      setErrors((p) => ({ ...p, file: fileError }))
      e.target.value = ''
      return
    }

    setFile(f)
    setErrors((p) => ({ ...p, file: '' }))
  }

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = addVehicleSchema.safeParse(v)
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    // Keep an existing file error (type / size) so it blocks the save
    if (errors.file) err.file = errors.file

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
    // TODO: add API call here (send form values + certificate file)
    onSave?.({
      ...v,
      vehicleNumber: v.vehicleNumber.trim().toUpperCase(),
      make: v.make.trim(),
      model: v.model.trim(),
      id: Date.now(),
      certificate: file,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop. Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: slides in from the right, full screen on mobile, max-w-md from sm screens */}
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
              <Car className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Register New Vehicle</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Link a resident vehicle to an existing society flat and unit.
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

        {/* Body: scrolls without a visible scrollbar */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: Vehicle Information */}
            <SectionHead icon={Car} title="Vehicle Information" />
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field label="Vehicle Number" error={errors.vehicleNumber}>
                <IconInput
                  icon={Hash}
                  {...bind('vehicleNumber')}
                  error={!!errors.vehicleNumber}
                />
              </Field>

              <Field label="Vehicle Type">
                <IconSelect icon={Car} {...bind('vehicleType')} options={VEHICLE_TYPES} />
              </Field>

              <Field label="Vehicle Make" error={errors.make}>
                <IconInput icon={Tag} {...bind('make')} error={!!errors.make} />
              </Field>

              <Field label="Vehicle Model" error={errors.model}>
                <IconInput icon={Tag} {...bind('model')} error={!!errors.model} />
              </Field>

              <Field label="Vehicle Color">
                <IconSelect icon={Palette} {...bind('color')} options={COLORS} />
              </Field>

              <Field label="Registration Date" error={errors.registrationDate}>
                {/* Light "mm/dd/yyyy" text is hidden while the date is empty */}
                <IconInput
                  icon={CalendarDays}
                  type="date"
                  {...bind('registrationDate')}
                  error={!!errors.registrationDate}
                  className={`scheme-dark ${
                    v.registrationDate ? '' : 'text-transparent focus:text-white'
                  }`}
                />
              </Field>
            </div>

            {/* Section: Resident Association */}
            <SectionHead
              icon={Users}
              title="Resident Association"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field label="Tower / Block" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  error={!!errors.tower}
                  options={towers}
                />
              </Field>

              <Field label="Unit / Flat" error={errors.unit}>
                <IconSelect
                  icon={House}
                  {...bind('unit')}
                  error={!!errors.unit}
                  disabled={!v.tower}
                  options={units}
                />
              </Field>

              <Field label="Resident" error={errors.resident} className="min-[480px]:col-span-2">
                <IconSelect
                  icon={User}
                  {...bind('resident')}
                  error={!!errors.resident}
                  disabled={!v.unit}
                  options={residents}
                />
              </Field>
            </div>

            {/* Section: Vehicle Documents */}
            <SectionHead
              icon={FileText}
              title="Vehicle Documents"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              className="hidden"
              onChange={pickFile}
            />

            {/* Dashed upload card */}
            <div
              data-invalid={errors.file ? 'true' : undefined}
              className={`flex items-center justify-between gap-3 rounded-md border border-dashed bg-[#0B0E14] px-2.5 py-2.5 ${
                errors.file ? 'border-red-500/60' : 'border-[#272D39]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                  {file ? <FileText className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[10px] font-semibold text-white sm:text-[11px]">
                    {file ? file.name : 'Upload Registration Certificate'}
                  </span>
                  <span className="block text-[9px] text-slate-400 sm:text-[10px]">
                    PDF, DOC or Image up to {VEHICLE_MAX_FILE_MB} MB
                  </span>
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-1.5">
                {file && (
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null)
                      setErrors((p) => ({ ...p, file: '' }))
                      if (fileRef.current) fileRef.current.value = ''
                    }}
                    aria-label="Remove file"
                    className="cursor-pointer rounded-md border border-[#272D39] p-1.5 text-slate-300 hover:bg-white/5 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="cursor-pointer rounded-md border border-[#272D39] px-3 py-1 text-[10px] font-semibold text-white hover:bg-white/5 sm:text-[11px]"
                >
                  Upload
                </button>
              </span>
            </div>
            {errors.file && (
              <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{errors.file}</p>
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
            <Plus className="h-3 w-3" /> Register Vehicle
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}