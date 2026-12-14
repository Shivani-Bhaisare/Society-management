'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Car, Hash, MapPin, Building2, ChevronDown, ClipboardList, Save,
} from 'lucide-react'
import type { ParkingRecord } from './SocietyParking'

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

/* Hide the scrollbar (content still scrolls, the bar is just not visible) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditProfileModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string, icon = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    icon ? 'pl-8 pr-2.5' : 'px-2.5'
  } ${err ? 'border-red-500/60' : 'border-[#272D39]'}`

// Label + input + error text wrapper
function Field({
  label, error, className = '', children,
}: {
  label: string; error?: string; className?: string; children: React.ReactNode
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
}: { icon: React.ElementType; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(error, true)} />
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
  error?: string
}) {
  // Keep the current value visible even if it is not in the default list
  const all = value && !options.includes(value) ? [value, ...options] : options
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        value={value}
        onChange={onChange}
        className={`${inputCls(error, true)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500'}`}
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

/* ---------- Modal (handles open / close animation) ---------- */

export default function EditParkingSlotModal({
  record,
  onClose,
  onSave,
}: {
  record: ParkingRecord | null // the modal is open while a parking slot is selected
  onClose: () => void
  onSave?: (data: ParkingRecord) => void
}) {
  return (
    <AnimatePresence>
      {record && <Body key={record.id} record={record} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  record, onClose, onSave,
}: {
  record: ParkingRecord
  onClose: () => void
  onSave?: (data: ParkingRecord) => void
}) {
  // Inputs start with the saved parking slot data
  const [v, setV] = useState<SlotValues>({
    slot: record.slot,
    parkingType: record.parkingType,
    area: record.area,
    tower: record.tower,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof SlotValues) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Slot number, parking type and parking area are required. Tower is optional
  function validate() {
    const err: Record<string, string> = {}
    if (!v.slot.trim()) err.slot = 'Parking slot number is required'
    if (!v.parkingType) err.parkingType = 'Select a parking type'
    if (!v.area) err.area = 'Select a parking area'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add the API call here
    onSave?.({
      ...record, // keeps floor, unit, vehicle and status as they were
      slot: v.slot.trim(),
      parkingType: v.parkingType as ParkingRecord['parkingType'],
      area: v.area,
      tower: v.tower || 'Common Parking',
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop. Click outside closes the modal. The form is centered on the screen
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, max-w-md wide, never taller than the screen */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Car className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Parking Slot</h2>
              <p className="text-[10px] text-slate-400">
                Update the registered information of this parking space.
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ClipboardList className="h-3.5 w-3.5" />
              </span>
              <h3 className="min-w-0 text-xs font-bold">Parking Slot Information</h3>
            </div>

            <div className="flex flex-col gap-3">
              <Field label="Parking Slot Number" error={errors.slot}>
                <IconInput
                  icon={Hash}
                  {...bind('slot')}
                  error={errors.slot}
                  placeholder="Enter Parking Slot Number"
                />
              </Field>

              <Field label="Parking Type" error={errors.parkingType}>
                <IconSelect
                  icon={Car}
                  {...bind('parkingType')}
                  error={errors.parkingType}
                  placeholder="Select Parking Type"
                  options={PARKING_TYPES}
                />
              </Field>

              <Field label="Parking Area / Location" error={errors.area}>
                <IconSelect
                  icon={MapPin}
                  {...bind('area')}
                  error={errors.area}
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

        {/* Footer (same style as AddTowerModal footer, buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Cancel = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          {/* Save Change = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Change
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}