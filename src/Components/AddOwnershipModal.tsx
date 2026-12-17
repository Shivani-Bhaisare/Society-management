'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Building2, Layers, DoorOpen, ChevronDown, House, KeyRound, User, Users,
  CalendarDays, Plus, Trash2, UserPlus,
} from 'lucide-react'
import { addOwnershipSchema } from '@/lib/validations/addOwnership.schema'

/* ---------- Config ---------- */

// Dropdown options (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']
const DEFAULT_FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']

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

type OwnershipType = (typeof OWNERSHIP_OPTIONS)[number]['value']

type OwnershipValues = {
  tower: string
  floor: string
  unit: string
  type: OwnershipType
  possessionDate: string
  moveInDate: string
  moveOutDate: string
}

const INITIAL: OwnershipValues = {
  tower: '', floor: '', unit: '', type: 'Owned',
  possessionDate: '', moveInDate: '', moveOutDate: '',
}

// Dates are in "yyyy-mm-dd" format ("" = not set)
export type OwnershipPayload = OwnershipValues & {
  id: number
  owners: string[]
  status: 'Active' | 'Inactive'
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Today's date in local time as "yyyy-mm-dd"
const today = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/* ---------- Styles (same as AddTowerModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-50 sm:py-2.5 sm:text-xs ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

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
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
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

// Date input with "Pick in Date" placeholder and a calendar icon on the right
function DateInput({
  value, error, ...props
}: { value: string; error?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'>) {
  return (
    <div className="relative">
      <input
        {...props}
        type="date"
        value={value}
        onClick={(e) => {
          // Open the calendar when clicking anywhere on the field
          try {
            e.currentTarget.showPicker()
          } catch {
            // Browser does not support showPicker, normal input still works
          }
        }}
        className={`peer ${inputCls(false, error)} relative block min-h-8.5 cursor-pointer appearance-none scheme-dark sm:min-h-9.5 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2 [&::-webkit-calendar-picker-indicator]:opacity-0 ${
          value ? '' : 'text-transparent! focus:text-white!'
        }`}
      />
      {!value && (
        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-500 peer-focus:hidden sm:text-xs">
          Pick in Date
        </span>
      )}
      <CalendarDays className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

/* ---------- Drawer ---------- */

type Props = {
  open: boolean
  onClose: () => void
  onSave?: (data: OwnershipPayload) => void
  towers?: string[]
  floors?: string[]
  // Returns the unit numbers for the selected tower and floor
  getUnits?: (tower: string, floor: string) => string[]
}

export default function AddOwnershipModal({ open, ...props }: Props) {
  return <AnimatePresence>{open && <Body {...props} />}</AnimatePresence>
}

function Body({
  onClose,
  onSave,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  getUnits = sampleUnits,
}: Omit<Props, 'open'>) {
  const [v, setV] = useState<OwnershipValues>(INITIAL)
  const [owners, setOwners] = useState([{ id: 1, name: '' }])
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
  const bind = (k: keyof OwnershipValues) => ({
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

  /* ---------- Owners ---------- */

  const addOwner = () =>
    setOwners((p) => [...p, { id: Math.max(...p.map((o) => o.id)) + 1, name: '' }])

  // Owner errors are stored by index, so they are cleared on change / remove
  const clearOwnerErrors = () =>
    setErrors((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('owners.'))))

  const removeOwner = (id: number) => {
    setOwners((p) => p.filter((o) => o.id !== id))
    clearOwnerErrors()
  }

  const changeOwner = (id: number, name: string) => {
    setOwners((p) => p.map((o) => (o.id === id ? { ...o, name } : o)))
    clearOwnerErrors()
  }

  // Validation comes from lib/validations/addOwnership.schema.ts
  function validate() {
    const result = addOwnershipSchema.safeParse({ ...v, owners })
    const err: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') // e.g. "tower" or "owners.0.name"
        if (!err[key]) err[key] = issue.message
      }
    }
    setErrors(err)
    return result.success
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    onSave?.({
      ...v,
      id: Date.now(),
      owners: owners.map((o) => o.name.trim()).filter(Boolean),
      // A past move-out date makes the record Inactive
      status: v.moveOutDate && v.moveOutDate < today() ? 'Inactive' : 'Active',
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
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Ownership</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Link an existing unit with its owner or tenant details.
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
            {/* Unit information */}
            <Section icon={Building2} title="Unit Information">
              <Field label="Tower / Block" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  options={towers}
                  error={!!errors.tower}
                  placeholder="Select Tower or Block"
                />
              </Field>

              <Field label="Floor" error={errors.floor}>
                <IconSelect
                  icon={Layers}
                  {...bind('floor')}
                  options={floors}
                  error={!!errors.floor}
                  placeholder="Select Floor"
                />
              </Field>

              <Field label="Unit / Flat Number">
                <IconSelect
                  icon={DoorOpen}
                  {...bind('unit')}
                  options={units}
                  disabled={units.length === 0}
                  placeholder="Select Unit Flat"
                />
              </Field>
            </Section>

            {/* Ownership type cards */}
            <Section icon={House} title="Ownership Details">
              <div role="radiogroup" aria-label="Ownership type" className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                {OWNERSHIP_OPTIONS.map(({ value, hint, icon: Icon }) => {
                  const active = v.type === value
                  return (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 transition-colors has-focus-visible:ring-1 has-focus-visible:ring-[#A29CFF] ${
                        active ? 'border-[#6C63FF] bg-[#6C63FF]/10' : 'border-[#272D39] bg-[#0B0E14] hover:bg-white/5'
                      }`}
                    >
                      <input
                        type="radio"
                        name="ownershipType"
                        checked={active}
                        onChange={() => setV((p) => ({ ...p, type: value }))}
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
                        <span className="block text-[11px] font-semibold sm:text-xs">{value}</span>
                        <span className="block text-[9px] text-slate-400 sm:text-[10px]">{hint}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </Section>

            {/* Owner information */}
            <Section icon={Users} title="Owner Information">
              {owners.map((o, i) => (
                <Field key={o.id} label={i === 0 ? 'Owner Name' : `Owner Name ${i + 1}`} error={errors[`owners.${i}.name`]}>
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                      <User className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                      <input
                        value={o.name}
                        onChange={(e) => changeOwner(o.id, e.target.value)}
                        placeholder="Amit Sharma"
                        aria-label={`Owner name ${i + 1}`}
                        className={inputCls(true, !!errors[`owners.${i}.name`])}
                      />
                    </div>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => removeOwner(o.id)}
                        aria-label={`Remove owner ${i + 1}`}
                        className="shrink-0 cursor-pointer rounded-md border border-[#272D39] p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </Field>
              ))}

              <button
                type="button"
                onClick={addOwner}
                className="flex w-fit cursor-pointer items-center gap-1 text-[10px] font-semibold text-[#4DA3FF] hover:underline sm:text-[11px]"
              >
                <Plus className="h-3 w-3" /> Add Another Owner
              </button>
            </Section>

            {/* Possession and occupancy dates */}
            <Section icon={CalendarDays} title="Possession & Occupancy Dates">
              <Field label="Possession Date">
                <DateInput {...bind('possessionDate')} aria-label="Possession date" />
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Move - In Date">
                  <DateInput {...bind('moveInDate')} aria-label="Move-in date" />
                </Field>
                <Field label="Move - Out Date" error={errors.moveOutDate}>
                  <DateInput
                    {...bind('moveOutDate')}
                    error={!!errors.moveOutDate}
                    min={v.moveInDate || undefined}
                    aria-label="Move-out date"
                  />
                </Field>
              </div>

              <p className="text-[9px] text-slate-400 sm:text-[10px]">
                Move-out is optional. Once a past move-out date is set, the record becomes Inactive.
              </p>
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
            <UserPlus className="h-3 w-3" /> Save Ownership
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}