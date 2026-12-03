'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Settings, Home, Car, Dumbbell, Droplets, Wallet, ReceiptText, Plus,
} from 'lucide-react'

// Config

// Payload sent to the parent when "Save Rules" is clicked
export type ChargeRule = {
  id: string
  name: string
  note: string
  enabled: boolean
  // Extra details saved by the "Add Charge Component" form
  amount?: number
  method?: string
  appliesTo?: string
}

// Icon used for each default rule (custom rules use the fallback icon)
const RULE_ICONS: Record<string, React.ElementType> = {
  base: Home,
  parking: Car,
  clubhouse: Dumbbell,
  water: Droplets,
  other: Wallet,
}

// Default rules (replace with API data later)
const DEFAULT_RULES: ChargeRule[] = [
  { id: 'base', name: 'Base maintenance', note: 'Fixed amount per occupied unit', enabled: true },
  { id: 'parking', name: 'Parking Charges', note: 'Fixed - per allotted slot', enabled: true },
  { id: 'clubhouse', name: 'Clubhouse Charges', note: 'Optional - as per subscription', enabled: true },
  { id: 'water', name: 'Water Charges', note: 'Slab based - per sq.ft', enabled: true },
  { id: 'other', name: 'Other Approved Charges', note: 'Optional - additional charges', enabled: false },
]

// Dropdown options for the "Charge Rules" form
const METHODS = [
  'Fixed Amount Per Unit',
  'Per Sq.Ft',
  'Per Slot',
  'Based On Usage',
  'Slab Based',
]

const APPLIES_TO = [
  'All Occupied Units',
  'Selected Towers',
  'Selected Units',
  'Parking Owners',
  'Clubhouse Members',
]

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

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
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Select with a chevron on the right
function SelectBox({
  options, ...props
}: { options: string[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${inputCls()} appearance-none pr-7`}>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
}

// Small on / off switch
function Toggle({
  checked, onChange, label,
}: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-4 w-7 shrink-0 cursor-pointer rounded-full transition-colors ${
        checked ? 'bg-[#6C63FF]' : 'bg-slate-600'
      }`}
    >
      <span
        className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
          checked ? 'left-3.5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

// One charge rule row (icon, name, note, switch)
function RuleRow({
  rule, onToggle,
}: { rule: ChargeRule; onToggle: (v: boolean) => void }) {
  const Icon = RULE_ICONS[rule.id] ?? ReceiptText
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
      {/* Icon box */}
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/15 text-[#A29CFF]">
        <Icon className="h-4 w-4" />
      </span>

      {/* Name + note */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-white sm:text-xs">
          {rule.name}
        </p>
        <p className="truncate text-[9px] text-slate-400 sm:text-[10px]">
          {rule.note}
        </p>
      </div>

      <Toggle checked={rule.enabled} onChange={onToggle} label={rule.name} />
    </div>
  )
}

/* ---------- "Charge Rules" form (opens from Add Charge Component) ---------- */

type ChargeFormValues = {
  name: string
  amount: string
  method: string
  appliesTo: string
}

const FORM_INITIAL: ChargeFormValues = {
  name: '',
  amount: '',
  method: METHODS[0],
  appliesTo: APPLIES_TO[0],
}

function ChargeRuleForm({
  onClose, onSave,
}: {
  onClose: () => void
  onSave: (data: { name: string; amount: number; method: string; appliesTo: string }) => void
}) {
  const [f, setF] = useState<ChargeFormValues>(FORM_INITIAL)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Close this form on Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Update one field and clear its error
  const set = (k: keyof ChargeFormValues, val: string) => {
    setF((p) => ({ ...p, [k]: val }))
    setErrors((p) => ({ ...p, [k]: '' }))
  }

  // Simple validation
  function validate() {
    const err: Record<string, string> = {}
    if (!f.name.trim()) err.name = 'Charge name is required'
    if (!f.amount || Number(f.amount) <= 0) err.amount = 'Enter a valid amount'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // Stop the submit from reaching the parent drawer form
    ev.stopPropagation()
    if (!validate()) return
    onSave({
      name: f.name.trim(),
      amount: Number(f.amount),
      method: f.method,
      appliesTo: f.appliesTo,
    })
  }

  return createPortal(
    // Dark backdrop (sits above the drawer). Click outside closes this form
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-110 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Popup: centered, max 448px wide, max 90% of screen height */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <ReceiptText className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Charge Rules
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Configure the components used when generating monthly maintenance invoices.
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

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Charge name */}
            <Field label="Charge Name" error={errors.name}>
              <input
                value={f.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Base Maintenance"
                className={inputCls(false, !!errors.name)}
              />
            </Field>

            {/* Amount / rate with a rupee sign */}
            <Field label="Amount / Rate" error={errors.amount} className="mt-3">
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 sm:text-xs">
                  ₹
                </span>
                <input
                  inputMode="decimal"
                  value={f.amount}
                  onChange={(e) => set('amount', e.target.value.replace(/[^\d.]/g, ''))}
                  placeholder="1,200"
                  className={inputCls(true, !!errors.amount)}
                />
              </div>
            </Field>

            {/* Calculation method + applies to (stacked on mobile, 2 columns from sm) */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Calculation Method">
                <SelectBox
                  value={f.method}
                  onChange={(e) => set('method', e.target.value)}
                  options={METHODS}
                />
              </Field>

              <Field label="Applies To">
                <SelectBox
                  value={f.appliesTo}
                  onChange={(e) => set('appliesTo', e.target.value)}
                  options={APPLIES_TO}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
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
            Save Charge
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}

// Drawer wrapper (handles open / close animation)

export default function BillingSettingModal({
  open, onClose, onSave,
}: {
  open: boolean
  onClose: () => void
  onSave?: (rules: ChargeRule[]) => void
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
  onSave?: (rules: ChargeRule[]) => void
}) {
  const [rules, setRules] = useState<ChargeRule[]>(DEFAULT_RULES)
  // Opens the "Charge Rules" form
  const [adding, setAdding] = useState(false)

  // Lock background page scroll while the drawer is open + close on Esc
  // (Esc is ignored here while the Charge Rules form is open on top)
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.overflow
    const prevBody = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !adding) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prevHtml
      body.style.overflow = prevBody
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose, adding])

  // Turn one rule on or off
  const toggleRule = (id: string, enabled: boolean) =>
    setRules((p) => p.map((r) => (r.id === id ? { ...r, enabled } : r)))

  // Save the new charge from the form and add it to the list
  const addRule = (data: {
    name: string
    amount: number
    method: string
    appliesTo: string
  }) => {
    setRules((p) => [
      ...p,
      {
        id: `custom-${Date.now()}`,
        name: data.name,
        note: `₹${data.amount.toLocaleString('en-IN')} · ${data.method} · ${data.appliesTo}`,
        enabled: true,
        amount: data.amount,
        method: data.method,
        appliesTo: data.appliesTo,
      },
    ])
    setAdding(false)
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // TODO: add API call here
    onSave?.(rules)
    onClose()
  }

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: full screen on mobile, 448px (max-w-md) wide from sm screens.
          Slides in from the right in 0.4s */}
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
              <Settings className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Manage Charge Rules
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Billing settings</p>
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

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}>
          <p className="mb-3 text-[10px] text-slate-400 sm:text-[11px]">
            Configure which charges apply and how each amount is calculated.
          </p>

          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Charge rules list */}
            <div className="flex flex-col gap-2">
              {rules.map((r) => (
                <RuleRow
                  key={r.id}
                  rule={r}
                  onToggle={(v) => toggleRule(r.id, v)}
                />
              ))}
            </div>

            {/* Add charge component (opens the Charge Rules form) */}
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-[#6C63FF]/60 hover:bg-white/5 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Charge Component
            </button>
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
            Save Rules
          </button>
        </div>

        {/* Charge Rules form (opens on top of the drawer) */}
        <AnimatePresence>
          {adding && (
            <ChargeRuleForm onClose={() => setAdding(false)} onSave={addRule} />
          )}
        </AnimatePresence>
      </motion.form>
    </motion.div>,
    document.body,
  )
}