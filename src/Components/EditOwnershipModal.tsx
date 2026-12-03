'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, House, Building2, Layers, Hash, ChevronDown, MapPin, KeyRound, User, Users,
  CalendarDays, Plus, Trash2, Upload, Save,
} from 'lucide-react'
import type { OwnershipRecord } from './SocietyOwnership'

/* ---------- Types and config ---------- */

// Extra values that are not part of the table row
export type EditOwnershipExtra = {
  moveInDate: string // "yyyy-mm-dd" ("" = not set)
  moveOutDate: string // "yyyy-mm-dd" ("" = not set)
  agreementName: string // "" = no agreement
  agreementFile: File | null // set only when a new file is chosen
}

// Dropdown options (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']
const DEFAULT_FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']

// Sample agreement files, key = record id (replace with API data later)
const SAMPLE_AGREEMENTS: Record<number, string> = {
  2: 'Agreement_A-001.pdf',
}

// Sample unit numbers, e.g. "A - 001" or "B - 201" (replace with API data later)
const sampleUnits = (tower: string, floor: string) => {
  const level = DEFAULT_FLOORS.indexOf(floor)
  if (!tower || level < 0) return []
  const letter = tower.slice(-1)
  return [1, 2, 3, 4].map((n) => `${letter} - ${level}0${n}`)
}

const OWNERSHIP_OPTIONS = [
  { value: 'Owned', hint: 'Owner Occupied or hold', icon: House },
  { value: 'Rented', hint: 'Owner with active tenant', icon: KeyRound },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// "2025-10-27" -> "27-Oct-2025"
const formatDate = (value: string) => {
  const [year, month, day] = value.split('-')
  return `${day}-${MONTHS[Number(month) - 1]}-${year}`
}

// Today's date in local time as "yyyy-mm-dd"
const today = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditUnitModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-50 ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

const NEXT_SECTION = 'mt-5 border-t border-[#272D39] pt-4'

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
      <label className="mb-1 block text-[10px] text-slate-400">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, label, value, onChange, placeholder, options, error, disabled,
}: {
  icon: React.ElementType
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: string[]
  error?: string
  disabled?: boolean
}) {
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none truncate pr-7! ${value ? '' : 'text-slate-500'}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Date input with "Pick in Date" placeholder and a calendar icon on the right
function DateInput({
  label, value, onChange, min, error,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  error?: string
}) {
  return (
    <div className="relative">
      <input
        type="date"
        aria-label={label}
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // Open the calendar when clicking anywhere on the field
          try {
            e.currentTarget.showPicker()
          } catch {
            // Browser does not support showPicker, normal input still works
          }
        }}
        className={`peer ${inputCls(error)} relative block min-h-8.5 cursor-pointer appearance-none pl-2.5! scheme-dark [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2 [&::-webkit-calendar-picker-indicator]:opacity-0 ${
          value ? '' : 'text-transparent! focus:text-white!'
        }`}
      />
      {!value && (
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-500 peer-focus:hidden">
          Pick in Date
        </span>
      )}
      <CalendarDays className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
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

// PDF file icon for the agreement row
function PdfIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-slate-300"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 11V4a2 2 0 0 1 2-2h8l5 5v4" />
      <path d="M14 2v6h6" />
      <text x="12" y="22" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" stroke="none">
        PDF
      </text>
    </svg>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

type BodyProps = {
  towers?: string[]
  floors?: string[]
  // Returns the unit numbers for the selected tower and floor
  getUnits?: (tower: string, floor: string) => string[]
  onClose: () => void
  onSave?: (data: OwnershipRecord, extra: EditOwnershipExtra) => void
}

export default function EditOwnershipModal({
  record,
  ...props
}: BodyProps & {
  record: OwnershipRecord | null // the modal is open while a record is selected
}) {
  return (
    <AnimatePresence>
      {record && <Body key={record.id} record={record} {...props} />}
    </AnimatePresence>
  )
}

function Body({
  record,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  getUnits = sampleUnits,
  onClose,
  onSave,
}: BodyProps & { record: OwnershipRecord }) {
  // Inputs start blank (same as EditUnitModal). Ownership type shows the current value
  const [tower, setTower] = useState('')
  const [floor, setFloor] = useState('')
  const [number, setNumber] = useState('')
  const [type, setType] = useState<'Owned' | 'Rented'>(record.type || 'Owned')
  const [owners, setOwners] = useState([{ id: 1, name: '' }])
  const [possessionDate, setPossessionDate] = useState('')
  const [moveInDate, setMoveInDate] = useState('')
  const [moveOutDate, setMoveOutDate] = useState('')
  const [agreementName, setAgreementName] = useState(SAMPLE_AGREEMENTS[record.id] ?? '')
  const [agreementFile, setAgreementFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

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

  const units = getUnits(tower, floor)
  const clearError = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* ---------- Owners ---------- */

  const addOwner = () =>
    setOwners((p) => [...p, { id: Math.max(...p.map((o) => o.id)) + 1, name: '' }])

  const removeOwner = (id: number) => setOwners((p) => p.filter((o) => o.id !== id))

  const changeOwner = (id: number, name: string) =>
    setOwners((p) => p.map((o) => (o.id === id ? { ...o, name } : o)))

  /* ---------- Agreement file ---------- */

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      setAgreementFile(file)
      setAgreementName(file.name)
    }
    e.target.value = '' // allows picking the same file again
  }

  function removeFile() {
    setAgreementFile(null)
    setAgreementName('')
  }

  // Tower and floor are needed. Blank optional fields keep the old value
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (!tower) err.tower = 'Select a tower / block'
    if (!floor) err.floor = 'Select a floor'
    if (moveInDate && moveOutDate && moveOutDate < moveInDate) {
      err.moveOutDate = 'Move-out date cannot be before move-in date'
    }
    setErrors(err)
    if (Object.keys(err).length) return

    const names = owners.map((o) => o.name.trim()).filter(Boolean)

    // A past move-out date makes the record Inactive
    let status: OwnershipRecord['status'] = record.status === 'No Record' ? 'Active' : record.status
    if (moveOutDate) status = moveOutDate < today() ? 'Inactive' : 'Active'

    // TODO: add the API call here
    onSave?.(
      {
        ...record,
        tower,
        floor,
        number: number || record.number,
        type,
        owner: names[0] ?? record.owner,
        moreOwners: names.length ? names.length - 1 || undefined : record.moreOwners,
        possessionDate: possessionDate ? formatDate(possessionDate) : record.possessionDate,
        status,
      },
      { moveInDate, moveOutDate, agreementName, agreementFile },
    )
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
              <House className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Ownership</h2>
              <p className="text-[10px] text-slate-400">
                Update the ownership association and related details for this unit.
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
            {/* Section: Unit Information */}
            <SectionHead icon={MapPin} title="Unit Information" />
            <div className="flex flex-col gap-3">
              <Field label="Tower / Block" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  label="Tower / Block"
                  value={tower}
                  onChange={(v) => {
                    setTower(v)
                    setNumber('')
                    clearError('tower')
                  }}
                  placeholder="Select Tower or Block"
                  options={towers}
                  error={errors.tower}
                />
              </Field>

              <Field label="Floor" error={errors.floor}>
                <IconSelect
                  icon={Layers}
                  label="Floor"
                  value={floor}
                  onChange={(v) => {
                    setFloor(v)
                    setNumber('')
                    clearError('floor')
                  }}
                  placeholder="Select Floor"
                  options={floors}
                  error={errors.floor}
                />
              </Field>

              <Field label="Unit / Flat Number">
                <IconSelect
                  icon={Hash}
                  label="Unit / Flat Number"
                  value={number}
                  onChange={setNumber}
                  placeholder="Select Unit Flat"
                  options={units}
                  disabled={units.length === 0}
                />
              </Field>
            </div>

            {/* Section: Ownership Details */}
            <SectionHead icon={KeyRound} title="Ownership Details" className={NEXT_SECTION} />
            <div role="radiogroup" aria-label="Ownership type" className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {OWNERSHIP_OPTIONS.map(({ value, hint, icon: Icon }) => {
                const active = type === value
                return (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 transition-colors has-focus-visible:ring-1 has-focus-visible:ring-[#A29CFF] ${
                      active ? 'border-[#6C63FF] bg-[#6C63FF]/10' : 'border-[#272D39] bg-[#0B0E14] hover:bg-white/5'
                    }`}
                  >
                    <input
                      type="radio"
                      name="editOwnershipType"
                      checked={active}
                      onChange={() => setType(value)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        active ? 'border-[#6C63FF]/50 text-[#A29CFF]' : 'border-[#272D39] text-slate-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold">{value}</span>
                      <span className="block text-[9px] text-slate-400">{hint}</span>
                    </span>
                  </label>
                )
              })}
            </div>

            {/* Section: Owner Information */}
            <SectionHead icon={Users} title="Owner Information" className={NEXT_SECTION} />
            <div className="flex flex-col gap-3">
              {owners.map((o, i) => (
                <Field key={o.id} label={i === 0 ? 'Owner Name' : `Owner Name ${i + 1}`}>
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                      <User className={ICON_CLS} />
                      <input
                        value={o.name}
                        onChange={(e) => changeOwner(o.id, e.target.value)}
                        placeholder="Amit Sharma"
                        aria-label={`Owner name ${i + 1}`}
                        className={inputCls()}
                      />
                    </div>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => removeOwner(o.id)}
                        aria-label={`Remove owner ${i + 1}`}
                        className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </Field>
              ))}

              <button
                type="button"
                onClick={addOwner}
                className="flex w-fit cursor-pointer items-center gap-1 text-[10px] font-semibold text-[#4DA3FF] hover:underline"
              >
                <Plus className="h-3 w-3" /> Add Another Owner
              </button>
            </div>

            {/* Section: Possession & Occupancy Dates */}
            <SectionHead icon={CalendarDays} title="Possession & Occupancy Dates" className={NEXT_SECTION} />
            <div className="flex flex-col gap-3">
              <Field label="Possession Date">
                <DateInput label="Possession date" value={possessionDate} onChange={setPossessionDate} />
              </Field>

              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <Field label="Move - In Date">
                  <DateInput
                    label="Move-in date"
                    value={moveInDate}
                    onChange={(v) => {
                      setMoveInDate(v)
                      clearError('moveOutDate')
                    }}
                  />
                </Field>
                <Field label="Move - Out Date" error={errors.moveOutDate}>
                  <DateInput
                    label="Move-out date"
                    value={moveOutDate}
                    min={moveInDate || undefined}
                    error={errors.moveOutDate}
                    onChange={(v) => {
                      setMoveOutDate(v)
                      clearError('moveOutDate')
                    }}
                  />
                </Field>
              </div>

              <p className="text-[9px] text-slate-400">
                Move-out is optional. Once a past move-out date is set, the record becomes Inactive.
              </p>
            </div>

          </div>

          {/* Section: Tenant Agreement (outside the card, same as Figma) */}
          <div className="mt-4">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="h-4 w-0.75 shrink-0 rounded-full bg-[#0095FF]" />
              <h3 className="text-xs font-bold text-white">Tenant Agreement</h3>
            </div>
            <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={pickFile} className="hidden" />

            {agreementName ? (
              <div className="flex min-h-11 items-center gap-2 rounded-lg border border-[#8B909A]/70 bg-[#161A22] pl-3 pr-2">
                <PdfIcon />
                <span title={agreementName} className="min-w-0 flex-1 truncate text-[11px] text-slate-200">
                  {agreementName}
                </span>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="shrink-0 cursor-pointer px-1 text-[11px] font-semibold text-[#2F6BFF] hover:underline"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove agreement"
                  className="ml-1 shrink-0 cursor-pointer rounded-md p-1 text-slate-200 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#8B909A]/70 bg-[#161A22] px-3 text-[11px] text-slate-400 hover:border-[#0095FF] hover:text-white"
              >
                <Upload className="h-3 w-3" /> Upload Agreement (PDF)
              </button>
            )}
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