'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, House, Building2, Layers, Hash, ChevronDown, MapPin, ClipboardList, Ruler, Save,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// Unit data that comes from the clicked table row
export type EditableUnit = {
  id: number
  number: string // unit / flat number
  tower: string
  floor: string
  flatType: string
  carpetArea: number // in sq.ft
  builtUpArea: number // in sq.ft
  ownership: string
  status: 'Occupied' | 'Vacant'
}

// Dropdown options (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']
const DEFAULT_FLOORS = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']
const FLAT_TYPES = ['1 BHK', '2 BHK', '3 BHK', '4 BHK']

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditFloorModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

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
  icon: Icon, value, onChange, placeholder, options, error,
}: {
  icon: React.ElementType
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: string[]
  error?: string
}) {
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500'}`}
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

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditUnitModal({
  unit,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  onClose,
  onSave,
}: {
  unit: EditableUnit | null // the modal is open while a unit is selected
  towers?: string[]
  floors?: string[]
  onClose: () => void
  onSave?: (data: EditableUnit) => void
}) {
  return (
    <AnimatePresence>
      {unit && (
        <Body key={unit.id} unit={unit} towers={towers} floors={floors} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  )
}

function Body({
  unit, towers, floors, onClose, onSave,
}: {
  unit: EditableUnit
  towers: string[]
  floors: string[]
  onClose: () => void
  onSave?: (data: EditableUnit) => void
}) {
  // All inputs start blank (no data is pre-filled)
  const [tower, setTower] = useState('')
  const [floor, setFloor] = useState('')
  const [number, setNumber] = useState('')
  const [flatType, setFlatType] = useState('')
  const [carpetArea, setCarpetArea] = useState('')
  const [builtUpArea, setBuiltUpArea] = useState('')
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

  const clearError = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  // Tower, floor, unit number and flat type are needed. Areas are optional but must be positive numbers
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (!tower) err.tower = 'Select a tower / block'
    if (!floor) err.floor = 'Select a floor'
    if (!number.trim()) err.number = 'Unit / flat number is required'
    if (!flatType) err.flatType = 'Select a flat type'
    const badArea = (x: string) => x !== '' && (Number.isNaN(Number(x)) || Number(x) <= 0)
    if (badArea(carpetArea)) err.carpetArea = 'Enter a valid area'
    if (badArea(builtUpArea)) err.builtUpArea = 'Enter a valid area'
    setErrors(err)
    if (Object.keys(err).length) return

    // TODO: add the API call here
    onSave?.({
      ...unit,
      tower,
      floor,
      number: number.trim(),
      flatType,
      carpetArea: carpetArea ? Number(carpetArea) : 0,
      builtUpArea: builtUpArea ? Number(builtUpArea) : 0,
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
              <House className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Unit / Flat</h2>
              <p className="text-[10px] text-slate-400">
                Update the registered information of this residential unit.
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
            {/* Section: Unit Location */}
            <SectionHead icon={MapPin} title="Unit Location" />
            <div className="flex flex-col gap-3">
              <Field label="Tower / Block" error={errors.tower}>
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

              <Field label="Floor" error={errors.floor}>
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
            </div>

            {/* Section: Unit Information */}
            <SectionHead
              icon={ClipboardList}
              title="Unit Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="flex flex-col gap-3">
              <Field label="Unit / Flat Number" error={errors.number}>
                <div className="relative">
                  <Hash className={ICON_CLS} />
                  <input
                    value={number}
                    onChange={(e) => {
                      setNumber(e.target.value)
                      clearError('number')
                    }}
                    placeholder="Enter Unit or Flat Number"
                    className={inputCls(errors.number)}
                  />
                </div>
              </Field>

              <Field label="Flat Type" error={errors.flatType}>
                <IconSelect
                  icon={House}
                  value={flatType}
                  onChange={(v) => {
                    setFlatType(v)
                    clearError('flatType')
                  }}
                  placeholder="Select Flat Type"
                  options={FLAT_TYPES}
                  error={errors.flatType}
                />
              </Field>
            </div>

            {/* Section: Area Information */}
            <SectionHead
              icon={Ruler}
              title="Area Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field label="Carpet Area" error={errors.carpetArea}>
                <div className="relative">
                  <Ruler className={ICON_CLS} />
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={carpetArea}
                    onChange={(e) => {
                      setCarpetArea(e.target.value)
                      clearError('carpetArea')
                    }}
                    placeholder="Enter Carpet Area"
                    className={`${inputCls(errors.carpetArea)} scheme-dark`}
                  />
                </div>
              </Field>

              <Field label="Built - Up Area" error={errors.builtUpArea}>
                <div className="relative">
                  <Ruler className={ICON_CLS} />
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={builtUpArea}
                    onChange={(e) => {
                      setBuiltUpArea(e.target.value)
                      clearError('builtUpArea')
                    }}
                    placeholder="Enter Built - Up Area"
                    className={`${inputCls(errors.builtUpArea)} scheme-dark`}
                  />
                </div>
              </Field>
            </div>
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
            <Save className="h-3 w-3" /> Save Change
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}