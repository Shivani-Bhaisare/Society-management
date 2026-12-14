'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Building2, ChevronDown, Hash, Layers, Save } from 'lucide-react'

/* ---------- Types and config ---------- */

export type EditableFloor = {
  id: number
  name: string
  number: number
  tower: string
  totalUnits: number
}

// Tower names (replace with API data later)
const DEFAULT_TOWERS = ['Tower A', 'Tower B', 'Tower C']

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditProfileModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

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

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

/* ---------- Modal (centered on screen) ---------- */

export default function EditFloorModal({
  floor,
  towers = DEFAULT_TOWERS,
  onClose,
  onSave,
}: {
  floor: EditableFloor | null // the modal is open while a floor is selected
  towers?: string[]
  onClose: () => void
  onSave?: (data: EditableFloor) => void
}) {
  return (
    <AnimatePresence>
      {floor && (
        <Body key={floor.id} floor={floor} towers={towers} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  )
}

function Body({
  floor, towers, onClose, onSave,
}: {
  floor: EditableFloor
  towers: string[]
  onClose: () => void
  onSave?: (data: EditableFloor) => void
}) {
  // Form starts with the selected floor's details
  const [tower, setTower] = useState(floor.tower)
  const [name, setName] = useState(floor.name)
  const [number, setNumber] = useState(String(floor.number))
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Keep the current tower in the list even if it is not in the options
  const options = Array.from(new Set([...towers, floor.tower])).filter(Boolean)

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

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (!tower) err.tower = 'Select a tower / block'
    if (!name.trim()) err.name = 'Floor name is required'
    if (number === '' || !Number.isInteger(Number(number)) || Number(number) < 0)
      err.number = 'Enter a whole number (0 or more)'
    setErrors(err)
    if (Object.keys(err).length) return

    // TODO: add the API call here
    onSave?.({ ...floor, tower, name: name.trim(), number: Number(number) })
    onClose()
  }

  return createPortal(
    // CHANGED: dark backdrop with the form centered on screen. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* CHANGED: centered modal (scale + fade), full width on mobile, max-w-md from sm screens */}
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
              <Layers className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Floor</h2>
              <p className="text-[10px] text-slate-400">Update the selected floor&apos;s information.</p>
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
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <Layers className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-xs font-bold">Add Floors From</h3>
            </div>

            <div className="flex flex-col gap-3">
              <Field label="Select Tower / Blocks" error={errors.tower}>
                <div className="relative">
                  <Building2 className={ICON_CLS} />
                  <select
                    value={tower}
                    onChange={(e) => {
                      setTower(e.target.value)
                      clearError('tower')
                    }}
                    className={`${inputCls(errors.tower)} cursor-pointer appearance-none pr-7!`}
                  >
                    <option value="" className="bg-[#10131A] text-slate-400">Select tower / block</option>
                    {options.map((o) => (
                      <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>

              <Field label="Floor Name" error={errors.name}>
                <div className="relative">
                  <Layers className={ICON_CLS} />
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      clearError('name')
                    }}
                    placeholder="e.g. Ground Floor"
                    className={inputCls(errors.name)}
                  />
                </div>
              </Field>

              <Field label="Floor Number" error={errors.number}>
                <div className="relative">
                  <Hash className={ICON_CLS} />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={number}
                    onChange={(e) => {
                      setNumber(e.target.value)
                      clearError('number')
                    }}
                    placeholder="e.g. 4"
                    className={`${inputCls(errors.number)} scheme-dark`}
                  />
                </div>
                <p className="mt-1 text-[9px] text-slate-500">Use 0 for the Ground Floor. Whole numbers only.</p>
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
          {/* Save Changes = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" /> Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}