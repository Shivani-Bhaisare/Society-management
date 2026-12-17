// File: AddSocietyResidentModal.tsx
'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Building2, Layers, DoorOpen, ChevronDown, User, Users, Phone, Mail,
  Contact, PhoneCall, Plus, Trash2, UserPlus,
} from 'lucide-react'
import { societyResidentSchema } from '@/lib/validations/societyResident.schema'

/* ---------- Config ---------- */

// Dropdown options (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']
const DEFAULT_FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']
const RESIDENT_TYPES = ['Owned', 'Tenant']
const FAMILY_RELATIONS = ['Son', 'Daughter', 'Spouse', 'Father', 'Mother', 'Brother', 'Sister', 'Other']
const EMERGENCY_RELATIONS = ['Family', 'Friend', 'Neighbour', 'Colleague', 'Other']

// Sample unit numbers, e.g. "A - 001" or "B - 201" (replace with API data later)
const sampleUnits = (tower: string, floor: string) => {
  const level = DEFAULT_FLOORS.indexOf(floor)
  if (!tower || level < 0) return []
  const letter = tower.slice(-1)
  return [1, 2, 3, 4].map((n) => `${letter} - ${level}0${n}`)
}

type ResidentValues = {
  tower: string
  floor: string
  unit: string
  fullName: string
  mobile: string
  email: string
  type: string // "Owned" | "Tenant" | "" (not selected)
}

const INITIAL: ResidentValues = {
  tower: '', floor: '', unit: '', fullName: '', mobile: '', email: '', type: '',
}

// Extra person added with the "Add" button (name + relationship + mobile)
export type PersonDetail = { name: string; relationship: string; mobile: string }

export type SocietyResidentPayload = ResidentValues & {
  id: number
  familyMembers: string[]
  emergencyContacts: string[]
  extraFamilyMembers: PersonDetail[]
  extraEmergencyContacts: PersonDetail[]
}

// One row of the original single input (family member or emergency contact)
type Row = { id: number; value: string }

// One extra row added by the "Add" button
type ExtraRow = { id: number; name: string; relationship: string; mobile: string }

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddOwnershipModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-50 sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

const LEFT_ICON = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

// Card with an icon and a heading
function Section({
  icon: Icon, title, children,
}: {
  icon: React.ElementType
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h3 className="min-w-0 text-xs font-bold sm:text-sm">{title}</h3>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  )
}

// Label + input + error text wrapper
function Field({
  label, error, children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: React.ElementType
  placeholder: string
  options: string[]
  error?: boolean
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className={LEFT_ICON} />
      <select {...props} className={`${inputCls(true, error)} cursor-pointer appearance-none truncate pr-7!`}>
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Text input with a small icon on the left
function IconInput({
  icon: Icon, error, ...props
}: {
  icon: React.ElementType
  error?: boolean
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative min-w-0 flex-1">
      <Icon className={LEFT_ICON} />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select without a left icon (used inside the extra rows)
function PlainSelect({
  placeholder, options, ...props
}: {
  placeholder: string
  options: string[]
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${inputCls(false)} cursor-pointer appearance-none truncate pr-7`}>
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Label for the extra rows (fixed height so all 3 inputs stay on one line)
function ExtraLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 flex min-h-7 items-end text-[10px] leading-tight text-slate-400 sm:text-[11px]">
      {children}
    </label>
  )
}

// Original input (kept as is) + extra rows (Name / Relationship / Mobile) added by the "Add" button
function RowList({
  rows, setRows, extras, setExtras, label, addLabel, icon, placeholder,
  type = 'text', extraNameLabel, relations,
  errors, rowsKey, extrasKey, clearErrors,
}: {
  errors: Record<string, string>
  rowsKey: string
  extrasKey: string
  clearErrors: (prefix: string) => void
  rows: Row[]
  setRows: React.Dispatch<React.SetStateAction<Row[]>>
  extras: ExtraRow[]
  setExtras: React.Dispatch<React.SetStateAction<ExtraRow[]>>
  label: string
  addLabel: string
  icon: React.ElementType
  placeholder: string
  type?: 'text' | 'tel'
  extraNameLabel: string
  relations: string[]
}) {
  const remove = (id: number) => {
    setRows((p) => p.filter((r) => r.id !== id))
    clearErrors(rowsKey)
  }

  const change = (id: number, value: string) => {
    setRows((p) => p.map((r) => (r.id === id ? { ...r, value } : r)))
    clearErrors(rowsKey)
  }

  // "Add" button adds a new Name + Relationship + Mobile row below
  const addExtra = () =>
    setExtras((p) => [
      ...p,
      { id: Math.max(0, ...p.map((r) => r.id)) + 1, name: '', relationship: '', mobile: '' },
    ])

  const removeExtra = (id: number) => {
    setExtras((p) => p.filter((r) => r.id !== id))
    clearErrors(extrasKey)
  }

  const changeExtra = (id: number, key: 'name' | 'relationship' | 'mobile', value: string) => {
    setExtras((p) => p.map((r) => (r.id === id ? { ...r, [key]: value } : r)))
    clearErrors(extrasKey)
  }

  return (
    <>
      {/* Original input */}
      {rows.map((r, i) => (
        <Field key={r.id} label={i === 0 ? label : `${label} ${i + 1}`} error={errors[`${rowsKey}.${i}.value`]}>
          <div className="flex items-center gap-2">
            <IconInput
              icon={icon}
              type={type}
              value={r.value}
              onChange={(e) => change(r.id, e.target.value)}
              placeholder={placeholder}
              error={!!errors[`${rowsKey}.${i}.value`]}
              aria-label={`${label} ${i + 1}`}
            />
            {i > 0 && (
              <button
                type="button"
                onClick={() => remove(r.id)}
                aria-label={`Remove ${label} ${i + 1}`}
                className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </Field>
      ))}

      {/* Extra rows added by the button (blank inputs, all in one line) */}
      {extras.map((r, i) => (
        <div key={r.id} className="flex flex-col gap-1">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => removeExtra(r.id)}
              aria-label={`Remove ${extraNameLabel} ${i + 1}`}
              className="flex cursor-pointer items-center gap-1 text-[10px] text-slate-400 hover:text-red-400 sm:text-[11px]"
            >
              <Trash2 className="h-3 w-3" /> Remove
            </button>
          </div>

          {/* Always 3 columns in one line, inputs aligned at the bottom */}
          <div className="grid grid-cols-3 items-end gap-2">
            <div className="min-w-0">
              <ExtraLabel>{extraNameLabel}</ExtraLabel>
              <input
                type="text"
                value={r.name}
                onChange={(e) => changeExtra(r.id, 'name', e.target.value)}
                aria-label={`${extraNameLabel} ${i + 1}`}
                className={inputCls(false, !!errors[`${extrasKey}.${i}.name`])}
              />
            </div>

            <div className="min-w-0">
              <ExtraLabel>Relationship</ExtraLabel>
              <PlainSelect
                value={r.relationship}
                onChange={(e) => changeExtra(r.id, 'relationship', e.target.value)}
                options={relations}
                placeholder="Select"
                aria-label={`Relationship ${i + 1}`}
              />
            </div>

            <div className="min-w-0">
              <ExtraLabel>Mobile Number (optional)</ExtraLabel>
              <input
                type="tel"
                value={r.mobile}
                onChange={(e) => changeExtra(r.id, 'mobile', e.target.value)}
                aria-label={`Mobile number ${i + 1}`}
                className={inputCls(false, !!errors[`${extrasKey}.${i}.mobile`])}
              />
            </div>
          </div>

          {['name', 'relationship', 'mobile'].map((k) =>
            errors[`${extrasKey}.${i}.${k}`] ? (
              <p key={k} className="text-[9px] text-red-400 sm:text-[10px]">
                {errors[`${extrasKey}.${i}.${k}`]}
              </p>
            ) : null,
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={addExtra}
        className="flex w-fit cursor-pointer items-center gap-1 text-[10px] font-semibold text-[#4DA3FF] hover:underline sm:text-[11px]"
      >
        <Plus className="h-3 w-3" /> {addLabel}
      </button>
    </>
  )
}

/* ---------- Drawer ---------- */

type Props = {
  open: boolean
  onClose: () => void
  onSave?: (data: SocietyResidentPayload) => void
  towers?: string[]
  floors?: string[]
  // Returns the unit numbers for the selected tower and floor
  getUnits?: (tower: string, floor: string) => string[]
}

export default function AddSocietyResidentModal({ open, ...props }: Props) {
  return <AnimatePresence>{open && <Body {...props} />}</AnimatePresence>
}

function Body({
  onClose,
  onSave,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  getUnits = sampleUnits,
}: Omit<Props, 'open'>) {
  const [v, setV] = useState<ResidentValues>(INITIAL)
  const [members, setMembers] = useState<Row[]>([{ id: 1, value: '' }])
  const [contacts, setContacts] = useState<Row[]>([{ id: 1, value: '' }])
  const [extraMembers, setExtraMembers] = useState<ExtraRow[]>([])
  const [extraContacts, setExtraContacts] = useState<ExtraRow[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  const units = getUnits(v.tower, v.floor)

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof ResidentValues) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({
        ...p,
        [k]: val,
        // Changing tower or floor clears the selected unit
        ...(k === 'tower' || k === 'floor' ? { unit: '' } : {}),
      }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Validation comes from lib/validations/societyResident.schema.ts
  function validate() {
    const result = societyResidentSchema.safeParse({
      ...v, members, contacts, extraMembers, extraContacts,
    })
    const err: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') // e.g. "tower" or "extraMembers.0.name"
        if (!err[key]) err[key] = issue.message
      }
    }
    setErrors(err)
    return result.success
  }

  // Row errors are stored by index, so they are cleared when that list changes
  const clearRowErrors = (prefix: string) =>
    setErrors((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith(prefix + '.'))))

  // Removes empty rows
  const filled = (rows: Row[]) => rows.map((r) => r.value.trim()).filter(Boolean)

  // Removes empty extra rows and returns clean details
  const filledExtras = (rows: ExtraRow[]): PersonDetail[] =>
    rows
      .map((r) => ({ name: r.name.trim(), relationship: r.relationship, mobile: r.mobile.trim() }))
      .filter((r) => r.name || r.relationship || r.mobile)

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      ...v,
      id: Date.now(),
      familyMembers: filled(members),
      emergencyContacts: filled(contacts),
      extraFamilyMembers: filledExtras(extraMembers),
      extraEmergencyContacts: filledExtras(extraContacts),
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
      {/* Drawer: full screen on mobile, 448px (max-w-md) from sm screens */}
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
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Resident</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Register a resident profile and link it to an existing society unit.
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

        {/* Body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="flex flex-col gap-3">
            {/* Unit association */}
            <Section icon={Building2} title="Unit Association">
              <Field label="Tower / Block" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  options={towers}
                  error={!!errors.tower}
                  aria-label="Tower or Block"
                  placeholder="Select Tower or Block"
                />
              </Field>

              <Field label="Floor" error={errors.floor}>
                <IconSelect
                  icon={Layers}
                  {...bind('floor')}
                  options={floors}
                  error={!!errors.floor}
                  aria-label="Floor"
                  placeholder="Select Floor"
                />
              </Field>

              <Field label="Unit / Flat Number">
                <IconSelect
                  icon={DoorOpen}
                  {...bind('unit')}
                  options={units}
                  disabled={units.length === 0}
                  aria-label="Unit or Flat Number"
                  placeholder="Select Unit / Flat"
                />
              </Field>
            </Section>

            {/* Resident information */}
            <Section icon={User} title="Resident Information">
              <Field label="Full Name" error={errors.fullName}>
                <IconInput icon={User} {...bind('fullName')} error={!!errors.fullName} aria-label="Full name" placeholder="Full Name" />
              </Field>

              <Field label="Mobile Number" error={errors.mobile}>
                <IconInput icon={Phone} {...bind('mobile')} error={!!errors.mobile} type="tel" aria-label="Mobile number" placeholder="Mobile Number" />
              </Field>

              <Field label="Email Address" error={errors.email}>
                <IconInput
                  icon={Mail}
                  {...bind('email')}
                  type="email"
                  error={!!errors.email}
                  aria-label="Email address"
                  placeholder="example@gmail.com"
                />
              </Field>

              <Field label="Resident Type">
                <IconSelect
                  icon={Contact}
                  {...bind('type')}
                  options={RESIDENT_TYPES}
                  aria-label="Resident type"
                  placeholder="Select Resident Type"
                />
              </Field>
            </Section>

            {/* Family members */}
            <Section icon={Users} title="Family Members">
              <RowList
                rows={members}
                setRows={setMembers}
                extras={extraMembers}
                setExtras={setExtraMembers}
                label="Members Name"
                addLabel="Add Family Member"
                icon={User}
                placeholder="Amit Sharma"
                extraNameLabel="Full Name"
                relations={FAMILY_RELATIONS}
                errors={errors}
                rowsKey="members"
                extrasKey="extraMembers"
                clearErrors={clearRowErrors}
              />
            </Section>

            {/* Emergency contacts */}
            <Section icon={PhoneCall} title="Emergency Contacts">
              <RowList
                rows={contacts}
                setRows={setContacts}
                extras={extraContacts}
                setExtras={setExtraContacts}
                label="Contact Number"
                addLabel="Add Family Member"
                icon={Phone}
                placeholder="+91 9478598986"
                type="tel"
                extraNameLabel="Contact Name"
                relations={EMERGENCY_RELATIONS}
                errors={errors}
                rowsKey="contacts"
                extrasKey="extraContacts"
                clearErrors={clearRowErrors}
              />
            </Section>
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
            <UserPlus className="h-3 w-3" /> Save Resident
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}