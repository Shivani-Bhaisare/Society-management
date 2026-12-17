'use client'

import { useEffect, useMemo, useState } from 'react'
import type {
  ChangeEvent,
  ElementType,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, User, Users, Mail, Phone, Briefcase, Building2, Layers, Home,
  CalendarDays, Car, ParkingCircle, ChevronDown, Trash2, UserPlus,
  ClipboardList, MapPin, Contact, Pencil, Save,
} from 'lucide-react'
import { residentSchema } from '@/lib/validations/addResident.schema'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const GENDERS = ['Male', 'Female', 'Other']
const RESIDENT_TYPES = ['Owner', 'Tenant', 'Co-Owner', 'Family Member']
const TOWERS = ['Tower A', 'Tower B', 'Tower C', 'Tower D', 'Tower E', 'Tower F']
const FLOORS = Array.from({ length: 15 }, (_, i) => String(i + 1))

// Generate flats for a tower + floor: A-101, A-102 ... (load from API later)
const unitsFor = (tower: string, floor: string) => {
  const t = tower.replace('Tower ', '')
  return [1, 2, 3, 4].map((n) => `${t}-${floor}0${n}`)
}

// One vehicle (a resident can have more than one)
export type VehicleForm = {
  registration: string
  model: string
  parkingSlot: string
}

// Data sent to the parent when the form is submitted
export type NewResidentPayload = {
  id: number
  name: string
  gender: string
  mobile: string
  email: string
  occupation: string
  tower: string
  floor: string
  unit: string
  moveIn: string // "YYYY-MM-DD"
  possession: string // "YYYY-MM-DD"
  type: string
  household: string
  emergencyName: string
  emergencyPhone: string
  vehicles: VehicleForm[]
}

// All single-value fields of the form (every field is a string)
type Vals = Omit<NewResidentPayload, 'id' | 'vehicles'>

const INITIAL: Vals = {
  name: '', gender: '', mobile: '', email: '', occupation: '',
  tower: '', floor: '', unit: '', moveIn: '', possession: '',
  type: '', household: '', emergencyName: '', emergencyPhone: '',
}

const EMPTY_VEHICLE: VehicleForm = { registration: '', model: '', parkingSlot: '' }

// ADDED: resident data -> form values (used to pre-fill the form in edit mode)
const toVals = (r: NewResidentPayload): Vals => ({
  name: r.name, gender: r.gender, mobile: r.mobile, email: r.email, occupation: r.occupation,
  tower: r.tower, floor: r.floor, unit: r.unit, moveIn: r.moveIn, possession: r.possession,
  type: r.type, household: r.household, emergencyName: r.emergencyName, emergencyPhone: r.emergencyPhone,
})

// ADDED: keeps the current value in a list even if it is not one of the default options
const withCurrent = (list: string[], value: string) =>
  value && !list.includes(value) ? [...list, value] : list

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Keep only digits
const digits = (v: string) => v.replace(/\D/g, '')

/* ---------- Styles (same as AddResidentModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Input style (red border when the field has an error)
const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error message
function Field({
  label, error, className = '', children,
}: {
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Input with a small icon on the left
function IconInput({
  icon: Icon, error, ...props
}: { icon: ElementType; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Date input with a calendar icon on the left
function DateInput({
  error, value, ...props
}: { error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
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

// Select with a small icon on the left and a chevron on the right (first option is blank)
function IconSelect({
  icon: Icon, options, error, ...props
}: {
  icon: ElementType
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7 disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <option value="" className="bg-[#10131A] text-slate-400" />
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Section heading with a small icon (sections after the first get a divider line)
function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: ElementType; title: string; sub: string; first?: boolean }) {
  return (
    <div
      className={`mb-3 flex items-center gap-2.5 ${
        first ? '' : 'mt-5 border-t border-[#272D39] pt-4'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddNewResidentModal({
  open, onClose, onSave, resident,
}: {
  open: boolean
  onClose: () => void
  // Called with the form data when the form is submitted
  onSave?: (data: NewResidentPayload) => void
  // ADDED: pass a resident to open the same form in edit mode (pre-filled). No resident = add mode
  resident?: NewResidentPayload | null
}) {
  return (
    <AnimatePresence>
      {/* key resets the form when another resident is selected */}
      {open && <Body key={resident?.id ?? 'new'} resident={resident} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, resident,
}: {
  onClose: () => void
  onSave?: (data: NewResidentPayload) => void
  resident?: NewResidentPayload | null
}) {
  // ADDED: edit mode when a resident is given
  const isEdit = !!resident
  // CHANGED: the form starts with the resident's details in edit mode, blank in add mode
  const [v, setV] = useState<Vals>(() => (resident ? toVals(resident) : INITIAL))
  const [vehicles, setVehicles] = useState<VehicleForm[]>(() =>
    resident && resident.vehicles.length
      ? resident.vehicles.map((x) => ({ ...x }))
      : [{ ...EMPTY_VEHICLE }],
  )
  const [errors, setErrors] = useState<Record<string, string>>({}) // error message per field

  // Flats depend on the selected tower and floor
  // CHANGED: the current unit is kept in the list in edit mode even if it is not generated
  const units = useMemo(
    () => withCurrent(v.tower && v.floor ? unitsFor(v.tower, v.floor) : [], v.unit),
    [v.tower, v.floor, v.unit],
  )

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

  // Binds a field: updates the value and clears its error
  // Changing the tower clears floor + unit, changing the floor clears the unit
  const bind = (k: keyof Vals) => ({
    value: v[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => {
        if (k === 'tower') return { ...p, tower: val, floor: '', unit: '' }
        if (k === 'floor') return { ...p, floor: val, unit: '' }
        return { ...p, [k]: val }
      })
      setErrors((p) => {
        if (k === 'tower') return { ...p, tower: '', floor: '', unit: '' }
        if (k === 'floor') return { ...p, floor: '', unit: '' }
        return { ...p, [k]: '' }
      })
    },
  })

  // Update one field of one vehicle
  const setVehicle = (index: number, key: keyof VehicleForm, value: string) => {
    setVehicles((p) => p.map((x, i) => (i === index ? { ...x, [key]: value } : x)))
    setErrors((p) => ({ ...p, [`vehicles.${index}.${key}`]: '' }))
  }

  const addVehicle = () => setVehicles((p) => [...p, { ...EMPTY_VEHICLE }])
  const removeVehicle = (index: number) => {
    setVehicles((p) => p.filter((_, i) => i !== index))
    setErrors((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('vehicles.'))))
  }

  // Validation comes from lib/validations/addResident.schema.ts
  function validate() {
    const result = residentSchema.safeParse({ ...v, vehicles })
    const err: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') // e.g. "name" or "vehicles.0.registration"
        if (!err[key]) err[key] = issue.message
      }
    }
    setErrors(err)
    return result.success
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return // stop here when there are errors
    // Send only the vehicles that have at least one value
    const filled = vehicles.filter((x) => x.registration || x.model || x.parkingSlot)
    // TODO: call the API here
    onSave?.({
      // CHANGED: edit mode keeps the resident's id
      id: resident?.id ?? Date.now(),
      ...v,
      name: v.name.trim(),
      email: v.email.trim(),
      occupation: v.occupation.trim(),
      vehicles: filled,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop, drawer slides in from the right. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      // Gap only on top and bottom (and a small left gap on phones), none on the right
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-2 pl-2 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      {/* Drawer: full width on mobile, max-w-md from sm screens */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-l-2xl border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              {/* CHANGED: icon and title depend on add / edit mode */}
              {isEdit ? <Pencil className="h-4 w-4 text-white" /> : <UserPlus className="h-4 w-4 text-white" />}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">{isEdit ? 'Edit Resident' : 'Add Resident'}</h2>
              <p className="text-[10px] text-slate-400">Green Valley Residency</p>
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

        {/* Body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5">
            {/* Section 1: Basic Information */}
            <SectionHead
              first
              icon={ClipboardList}
              title="Basic Information"
              sub="Personal and contact details"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Full Name" error={errors.name} className="sm:col-span-2">
                <IconInput icon={User} {...bind('name')} error={!!errors.name} />
              </Field>

              <Field label="Gender">
                <IconSelect icon={Users} {...bind('gender')} options={GENDERS} />
              </Field>

              <Field label="Mobile Number" error={errors.mobile}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="numeric"
                  {...bind('mobile')}
                  error={!!errors.mobile}
                />
              </Field>

              <Field label="Email" error={errors.email}>
                <IconInput icon={Mail} type="email" {...bind('email')} error={!!errors.email} />
              </Field>

              <Field label="Occupation" error={errors.occupation}>
                <IconInput icon={Briefcase} {...bind('occupation')} error={!!errors.occupation} />
              </Field>
            </div>

            {/* Section 2: Unit Assignment & Move-in Schedule */}
            <SectionHead
              icon={MapPin}
              title="Unit Assignment & Move-in Schedule"
              sub="Tower, floor, flat and dates"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tower" error={errors.tower}>
                <IconSelect icon={Building2} {...bind('tower')} error={!!errors.tower} options={withCurrent(TOWERS, v.tower)} />
              </Field>

              {/* Disabled until a tower is selected */}
              <Field label="Floor" error={errors.floor}>
                <IconSelect
                  icon={Layers}
                  {...bind('floor')}
                  error={!!errors.floor}
                  disabled={!v.tower}
                  options={withCurrent(FLOORS, v.floor)}
                />
              </Field>

              {/* Disabled until a floor is selected */}
              <Field label="Flat / Unit" error={errors.unit}>
                <IconSelect
                  icon={Home}
                  {...bind('unit')}
                  error={!!errors.unit}
                  disabled={!v.floor}
                  options={units}
                />
              </Field>

              <Field label="Move-in Date">
                <DateInput {...bind('moveIn')} />
              </Field>

              <Field label="Possession Date">
                <DateInput {...bind('possession')} />
              </Field>
            </div>

            {/* Section 3: Resident Type (Family & Emergency Contacts) */}
            <SectionHead
              icon={Contact}
              title="Resident Type (Family & Emergency Contacts)"
              sub="Type, household and emergency contact"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident Type">
                <IconSelect icon={User} {...bind('type')} options={RESIDENT_TYPES} />
              </Field>

              <Field label="Total Household Members" error={errors.household}>
                <IconInput
                  icon={Users}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  {...bind('household')}
                  error={!!errors.household}
                />
              </Field>

              <Field label="Emergency Contact Name" error={errors.emergencyName}>
                <IconInput icon={User} {...bind('emergencyName')} error={!!errors.emergencyName} />
              </Field>

              <Field label="Emergency Contact Phone" error={errors.emergencyPhone}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="numeric"
                  {...bind('emergencyPhone')}
                  error={!!errors.emergencyPhone}
                />
              </Field>
            </div>

            {/* Section 4: Vehicles & Parking */}
            <SectionHead
              icon={Car}
              title="Vehicles & Parking"
              sub="Vehicle details and parking slot"
            />

            <div className="flex flex-col gap-4">
              {vehicles.map((x, i) => (
                <div key={i} className={i > 0 ? 'border-t border-[#272D39] pt-4' : ''}>
                  {/* Remove button only for the extra vehicles */}
                  {i > 0 && (
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Vehicle {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeVehicle(i)}
                        aria-label="Remove vehicle"
                        className="flex cursor-pointer items-center gap-1 text-[10px] text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Vehicle Registration" error={errors[`vehicles.${i}.registration`]}>
                      <IconInput
                        icon={Car}
                        value={x.registration}
                        onChange={(e) => setVehicle(i, 'registration', e.target.value)}
                        error={!!errors[`vehicles.${i}.registration`]}
                      />
                    </Field>
                    <Field label="Vehicle Model" error={errors[`vehicles.${i}.model`]}>
                      <IconInput
                        icon={Car}
                        value={x.model}
                        onChange={(e) => setVehicle(i, 'model', e.target.value)}
                        error={!!errors[`vehicles.${i}.model`]}
                      />
                    </Field>
                    <Field label="Parking Slot" error={errors[`vehicles.${i}.parkingSlot`]}>
                      <IconInput
                        icon={ParkingCircle}
                        value={x.parkingSlot}
                        onChange={(e) => setVehicle(i, 'parkingSlot', e.target.value)}
                        error={!!errors[`vehicles.${i}.parkingSlot`]}
                      />
                    </Field>
                  </div>
                </div>
              ))}

              {/* CHANGED: Add another vehicle (no underline, no + sign) */}
              <button
                type="button"
                onClick={addVehicle}
                className="w-fit cursor-pointer text-[10px] text-blue-500 hover:text-blue-400"
              >
                Add Vehicle
              </button>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer: buttons share the full width on phones, sit on the right on larger screens */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-md border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 sm:flex-none"
          >
            Cancel
          </button>
          {/* CHANGED: Continue button now has an icon on the left */}
          <button
            type="submit"
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 sm:flex-none"
          >
            {isEdit ? <Save className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
            {isEdit ? 'Save Changes' : 'Continue'}
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}