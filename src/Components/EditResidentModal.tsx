// File: EditResidentModal.tsx
'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, UserRound, UsersRound, Building2, Layers, Hash, ChevronDown, MapPin, Phone, Mail,
  KeyRound, Trash2, Save,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// One family member or emergency contact row
export type ContactRow = {
  name: string
  relationship: string
  mobile: string
}

// Resident data that comes from the clicked table row
export type EditableResident = {
  id: number
  tower: string
  floor: string
  unit: string
  fullName: string
  mobile: string
  email: string
  residentType: 'Owner' | 'Tenant'
  family: ContactRow[]
  emergencyContacts: ContactRow[]
}

type Errors = Record<string, string>

// Dropdown options (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']
const DEFAULT_FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']
const RESIDENT_TYPES = ['Owner', 'Tenant']
const FAMILY_RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Other']
const EMERGENCY_RELATIONS = ['Family', 'Friend', 'Relative', 'Neighbour', 'Colleague', 'Other']

const EMPTY_ROW: ContactRow = { name: '', relationship: '', mobile: '' }

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

const digitsOnly = (v: string) => v.replace(/\D/g, '')
const isValidMobile = (v: string) => {
  const n = digitsOnly(v).length
  return n >= 10 && n <= 13
}
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const isEmptyRow = (r: ContactRow) => !r.name.trim() && !r.relationship.trim() && !r.mobile.trim()

// Trim values and remove completely empty rows
const cleanRows = (rows: ContactRow[]): ContactRow[] =>
  rows
    .map((r) => ({ name: r.name.trim(), relationship: r.relationship.trim(), mobile: r.mobile.trim() }))
    .filter((r) => !isEmptyRow(r))

// Every row needs a name, a relationship and a valid mobile number (no blank input allowed)
const checkRows = (rows: ContactRow[], prefix: string, err: Errors) => {
  rows.forEach((r, i) => {
    if (!r.name.trim()) err[`${prefix}${i}.name`] = 'Name is required'
    if (!r.relationship.trim()) err[`${prefix}${i}.relationship`] = 'Select a relationship'
    if (!r.mobile.trim()) err[`${prefix}${i}.mobile`] = 'Mobile number is required'
    else if (!isValidMobile(r.mobile)) err[`${prefix}${i}.mobile`] = 'Enter a valid number'
  })
}

/* ---------- Small UI helpers (same as EditUnitModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

// Label + input + error text wrapper (the red * marker is removed)
function Field({
  label, error, children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, value, onChange, placeholder, options, error,
}: {
  icon: React.ElementType
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: string[]
  error?: string
}) {
  // Keep the current value visible even if it is not in the default list
  const all = value && !options.includes(value) ? [value, ...options] : options
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500'}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {all.map((o) => (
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
      <h3 className="text-xs font-bold">{title}</h3>
    </div>
  )
}

// Family members / emergency contacts: rows of name, relationship and mobile
function ContactRows({
  rowLabel, nameLabel, relations, addLabel, prefix, rows, errors, onChange, onClearError, onClearPrefix,
}: {
  rowLabel: string
  nameLabel: string
  relations: string[]
  addLabel: string
  prefix: string // used to build the error keys (f0.name, e1.mobile ...)
  rows: ContactRow[]
  errors: Errors
  onChange: (rows: ContactRow[]) => void
  onClearError: (key: string) => void
  onClearPrefix: (prefix: string) => void
}) {
  const canRemove = rows.length > 1

  const update = (i: number, key: keyof ContactRow, value: string) => {
    onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)))
    onClearError(`${prefix}${i}.${key}`)
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <div key={i} className={i > 0 ? 'border-t border-[#272D39] pt-3' : ''}>
          {canRemove && (
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-400">{rowLabel} {i + 1}</span>
              <button
                type="button"
                onClick={() => {
                  onChange(rows.filter((_, idx) => idx !== i))
                  onClearPrefix(prefix)
                }}
                aria-label={`Remove ${rowLabel} ${i + 1}`}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
            <Field label={nameLabel} required error={errors[`${prefix}${i}.name`]}>
              <div className="relative">
                <UserRound className={ICON_CLS} />
                <input
                  value={r.name}
                  onChange={(e) => update(i, 'name', e.target.value)}
                  placeholder="Enter Name"
                  className={inputCls(errors[`${prefix}${i}.name`])}
                />
              </div>
            </Field>

            <Field label="Relationship" required error={errors[`${prefix}${i}.relationship`]}>
              <IconSelect
                icon={UsersRound}
                value={r.relationship}
                onChange={(v) => update(i, 'relationship', v)}
                placeholder="Select"
                options={relations}
                error={errors[`${prefix}${i}.relationship`]}
              />
            </Field>

            <div className="min-[480px]:col-span-2">
              <Field label="Mobile Number" required error={errors[`${prefix}${i}.mobile`]}>
                <div className="relative">
                  <Phone className={ICON_CLS} />
                  <input
                    value={r.mobile}
                    onChange={(e) => update(i, 'mobile', e.target.value)}
                    placeholder="Enter Mobile Number"
                    inputMode="tel"
                    className={inputCls(errors[`${prefix}${i}.mobile`])}
                  />
                </div>
              </Field>
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...rows, { ...EMPTY_ROW }])}
        className="w-fit cursor-pointer text-[10px] font-medium text-blue-500 hover:text-blue-400"
      >
        + {addLabel}
      </button>
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditResidentModal({
  resident,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  onClose,
  onSave,
}: {
  resident: EditableResident | null // the modal is open while a resident is selected
  towers?: string[]
  floors?: string[]
  onClose: () => void
  onSave?: (data: EditableResident) => void
}) {
  return (
    <AnimatePresence>
      {resident && (
        <Body key={resident.id} resident={resident} towers={towers} floors={floors} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  )
}

function Body({
  resident, towers, floors, onClose, onSave,
}: {
  resident: EditableResident
  towers: string[]
  floors: string[]
  onClose: () => void
  onSave?: (data: EditableResident) => void
}) {
  // Inputs start with the saved resident data
  const [tower, setTower] = useState(resident.tower)
  const [floor, setFloor] = useState(resident.floor)
  const [unit, setUnit] = useState(resident.unit)
  const [fullName, setFullName] = useState(resident.fullName)
  const [mobile, setMobile] = useState(resident.mobile)
  const [email, setEmail] = useState(resident.email)
  const [residentType, setResidentType] = useState<string>(resident.residentType)
  // Always show at least one row, like the design
  const [family, setFamily] = useState<ContactRow[]>(
    resident.family.length ? resident.family : [{ ...EMPTY_ROW }],
  )
  const [emergency, setEmergency] = useState<ContactRow[]>(
    resident.emergencyContacts.length ? resident.emergencyContacts : [{ ...EMPTY_ROW }],
  )
  const [errors, setErrors] = useState<Errors>({})

  // Lock the page scroll behind the modal + close on Esc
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

  const clearError = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))
  const clearPrefix = (prefix: string) =>
    setErrors((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith(prefix))))

  // All inputs are needed (no blank input). Mobile numbers and email must also be valid
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Errors = {}
    if (!tower) err.tower = 'Select a tower / block'
    if (!floor) err.floor = 'Select a floor'
    if (!unit.trim()) err.unit = 'Unit / flat number is required'
    if (!fullName.trim()) err.fullName = 'Full name is required'
    if (!mobile.trim()) err.mobile = 'Mobile number is required'
    else if (!isValidMobile(mobile)) err.mobile = 'Enter a valid mobile number'
    if (!email.trim()) err.email = 'Email address is required'
    else if (!isValidEmail(email.trim())) err.email = 'Enter a valid email address'
    if (!residentType) err.residentType = 'Select a resident type'
    checkRows(family, 'f', err)
    checkRows(emergency, 'e', err)
    setErrors(err)
    if (Object.values(err).some(Boolean)) return

    // TODO: add the API call here
    onSave?.({
      ...resident,
      tower,
      floor,
      unit: unit.trim(),
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      residentType: residentType === 'Tenant' ? 'Tenant' : 'Owner',
      family: cleanRows(family),
      emergencyContacts: cleanRows(emergency),
    })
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
      {/* Modal: centered, full width on mobile, max-w-md from sm screens.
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
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <UserRound className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Resident</h2>
              <p className="text-[10px] text-slate-400">
                Update the resident profile and household contact information.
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section: Unit Association */}
            <SectionHead icon={MapPin} title="Unit Association" />
            <div className="flex flex-col gap-3">
              <Field label="Tower / Block" required error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  value={tower}
                  onChange={(v) => {
                    setTower(v)
                    clearError('tower')
                  }}
                  placeholder="Select Tower or Block"
                  options={towers}
                  error={errors.tower}
                />
              </Field>

              <Field label="Floor" required error={errors.floor}>
                <IconSelect
                  icon={Layers}
                  value={floor}
                  onChange={(v) => {
                    setFloor(v)
                    clearError('floor')
                  }}
                  placeholder="Select Floor"
                  options={floors}
                  error={errors.floor}
                />
              </Field>

              <Field label="Unit / Flat Number" error={errors.unit}>
                <div className="relative">
                  <Hash className={ICON_CLS} />
                  <input
                    value={unit}
                    onChange={(e) => {
                      setUnit(e.target.value)
                      clearError('unit')
                    }}
                    placeholder="Enter Unit or Flat Number"
                    className={inputCls(errors.unit)}
                  />
                </div>
              </Field>
            </div>

            {/* Section: Resident Information */}
            <SectionHead
              icon={UserRound}
              title="Resident Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="flex flex-col gap-3">
              <Field label="Full Name" error={errors.fullName}>
                <div className="relative">
                  <UserRound className={ICON_CLS} />
                  <input
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value)
                      clearError('fullName')
                    }}
                    placeholder="Enter Full Name"
                    className={inputCls(errors.fullName)}
                  />
                </div>
              </Field>

              <Field label="Mobile Number" error={errors.mobile}>
                <div className="relative">
                  <Phone className={ICON_CLS} />
                  <input
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value)
                      clearError('mobile')
                    }}
                    placeholder="Enter Mobile Number"
                    inputMode="tel"
                    className={inputCls(errors.mobile)}
                  />
                </div>
              </Field>

              <Field label="Email Address" error={errors.email}>
                <div className="relative">
                  <Mail className={ICON_CLS} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      clearError('email')
                    }}
                    placeholder="example@gmail.com"
                    className={inputCls(errors.email)}
                  />
                </div>
              </Field>

              <Field label="Resident Type" error={errors.residentType}>
                <IconSelect
                  icon={KeyRound}
                  value={residentType}
                  onChange={(v) => {
                    setResidentType(v)
                    clearError('residentType')
                  }}
                  placeholder="Select Resident Type"
                  options={RESIDENT_TYPES}
                  error={errors.residentType}
                />
              </Field>
            </div>

            {/* Section: Family Members */}
            <SectionHead
              icon={UsersRound}
              title="Family Members"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <ContactRows
              rowLabel="Member"
              nameLabel="Full Name"
              relations={FAMILY_RELATIONS}
              addLabel="Add Family Member"
              prefix="f"
              rows={family}
              errors={errors}
              onChange={setFamily}
              onClearError={clearError}
              onClearPrefix={clearPrefix}
            />

            {/* Section: Emergency Contacts */}
            <SectionHead
              icon={Phone}
              title="Emergency Contacts"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <ContactRows
              rowLabel="Contact"
              nameLabel="Contact Name"
              relations={EMERGENCY_RELATIONS}
              addLabel="Add Emergency Contact"
              prefix="e"
              rows={emergency}
              errors={errors}
              onChange={setEmergency}
              onClearError={clearError}
              onClearPrefix={clearPrefix}
            />
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <Save className="h-3 w-3" /> Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}