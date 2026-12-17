'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Building2, Hash, Layers, ChevronDown, CircleCheck, FileText, StickyNote, ListPlus,
} from 'lucide-react'
import { addTowerSchema } from '@/lib/validations/addTower.schema'

/* ---------- Config ---------- */

const STATUSES = ['Active', 'Inactive']

type TowerValues = {
  name: string
  code: string
  floors: string
  status: string
  description: string
  notes: string
}

// Form starts blank (status is "Active" by default)
const INITIAL: TowerValues = {
  name: '', code: '', floors: '', status: 'Active', description: '', notes: '',
}

export type TowerPayload = Omit<TowerValues, 'floors' | 'status'> & {
  id: number
  floors: number
  status: 'Active' | 'Inactive'
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddAgendaModal) ---------- */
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

// Textarea with a small icon in the top left corner
function IconTextarea({
  icon: Icon, ...props
}: { icon: React.ElementType } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
      <textarea rows={3} maxLength={500} {...props} className={`${inputCls(true)} resize-none ${noScrollbar}`} />
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function AddTowerModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: TowerPayload) => void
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
  onSave?: (data: TowerPayload) => void
}) {
  const [v, setV] = useState<TowerValues>(INITIAL)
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
  const bind = (k: keyof TowerValues) => ({
    value: v[k],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Validation comes from lib/validations/addTower.schema.ts
  function validate() {
    const result = addTowerSchema.safeParse(v)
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
      name: v.name.trim(),
      code: v.code.trim(),
      floors: Number(v.floors),
      status: v.status as TowerPayload['status'],
      description: v.description.trim(),
      notes: v.notes.trim(),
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
              <Building2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Add Tower / Block</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Tower-level details only. Floors, flats and residents are managed in their own screens.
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
                <ListPlus className="h-3.5 w-3.5" />
              </span>
              <h3 className="min-w-0 text-xs font-bold sm:text-sm">Add Tower Form</h3>
            </div>

            <div className="flex flex-col gap-3">
              <Field label="Tower / Block Name" error={errors.name}>
                <IconInput icon={Building2} {...bind('name')} error={!!errors.name} placeholder="e.g. Tower A" />
              </Field>

              <Field label="Tower / Block Code" error={errors.code}>
                <IconInput icon={Hash} {...bind('code')} error={!!errors.code} placeholder="e.g. TWR-A" />
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Number of Floors (planned)" error={errors.floors}>
                  <IconInput
                    icon={Layers}
                    type="number"
                    min={1}
                    {...bind('floors')}
                    error={!!errors.floors}
                    placeholder="12"
                  />
                </Field>

                <Field label="Status">
                  <div className="relative">
                    <CircleCheck className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                    <select {...bind('status')} className={`${inputCls(true)} cursor-pointer appearance-none pr-7`}>
                      {STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-[#10131A] text-white">{s}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  </div>
                </Field>
              </div>

              <Field label="Description">
                <IconTextarea icon={FileText} {...bind('description')} placeholder="writer" />
              </Field>

              <Field label="Notes">
                <IconTextarea icon={StickyNote} {...bind('notes')} placeholder="Writer" />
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
            <ListPlus className="h-3 w-3" /> Save Tower / Block
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}