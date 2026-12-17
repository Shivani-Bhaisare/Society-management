'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Car, Hash, MapPin, Building2, ChevronDown, ClipboardList, ListPlus,
} from 'lucide-react'
import { addParkingSlotSchema } from '@/lib/validations/addParkingSlot.schema'

/* ---------- Config ---------- */

// Dropdown options (replace with API data later)
const PARKING_TYPES = ['Four Wheeler', 'Two Wheeler']
const PARKING_AREAS = ['Basement 1', 'Basement 2', 'Ground Level', 'Open Parking', 'Terrace']
const TOWERS = ['Common Parking', 'Tower A', 'Tower B', 'Tower C']

type SlotValues = {
  slot: string
  parkingType: string
  area: string
  tower: string
}

// Form starts blank
const INITIAL: SlotValues = {
  slot: '', parkingType: '', area: '', tower: '',
}

// Data sent to the page when the form is saved
export type ParkingSlotPayload = {
  id: number
  slot: string // parking slot number
  parkingType: 'Four Wheeler' | 'Two Wheeler'
  area: string // parking area / location
  tower: string // "Common Parking" when no tower is selected
}

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddTowerModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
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
    <div className={`min-w-0 ${className}`}>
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
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, value, onChange, placeholder, options, error,
}: {
  icon: React.ElementType
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  placeholder: string
  options: string[]
  error?: boolean
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        value={value}
        onChange={onChange}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500'}`}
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

/* ---------- Drawer ---------- */

export default function AddParkingSlotModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: ParkingSlotPayload) => void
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
  onSave?: (data: ParkingSlotPayload) => void
}) {
  const [v, setV] = useState<SlotValues>(INITIAL)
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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof SlotValues) => ({
    value: v[k],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Validation comes from lib/validations/addParkingSlot.schema.ts
  function validate() {
    const result = addParkingSlotSchema.safeParse(v)
    const err: Record<string, string> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0])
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
      id: Date.now(),
      slot: v.slot.trim(),
      parkingType: v.parkingType as ParkingSlotPayload['parkingType'],
      area: v.area,
      tower: v.tower || 'Common Parking',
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
              <Car className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Parking Slot</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Register a physical parking space in the society parking inventory.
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

        {/* Body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ClipboardList className="h-3.5 w-3.5" />
              </span>
              <h3 className="min-w-0 text-xs font-bold sm:text-sm">Parking Slot Information</h3>
            </div>

            <div className="flex flex-col gap-3">
              <Field label="Parking Slot Number" error={errors.slot}>
                <IconInput
                  icon={Hash}
                  {...bind('slot')}
                  error={!!errors.slot}
                  placeholder="Enter Parking Slot Number"
                />
              </Field>

              <Field label="Parking Type" error={errors.parkingType}>
                <IconSelect
                  icon={Car}
                  {...bind('parkingType')}
                  error={!!errors.parkingType}
                  placeholder="Select Parking Type"
                  options={PARKING_TYPES}
                />
              </Field>

              <Field label="Parking Area / Location" error={errors.area}>
                <IconSelect
                  icon={MapPin}
                  {...bind('area')}
                  error={!!errors.area}
                  placeholder="Select Parking Area"
                  options={PARKING_AREAS}
                />
              </Field>

              <Field label="Tower / Block">
                <IconSelect
                  icon={Building2}
                  {...bind('tower')}
                  placeholder="Common Parking / Select Tower"
                  options={TOWERS}
                />
              </Field>
            </div>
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
            <ListPlus className="h-3 w-3" /> Save Parking Slot
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}