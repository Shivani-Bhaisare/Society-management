'use client'

import { useEffect, useState } from 'react'
import type {
  ElementType,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, FileText, User, Home, IndianRupee, CalendarDays, ChevronDown, Save,
} from 'lucide-react'
import { generateInvoiceSchema } from '@/lib/validations/generateInvoice.schema'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const BILLING_PERIODS = [
  'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026',
]

// Data sent back to the page on Save
export type GenerateInvoicePayload = {
  resident: string
  unit: string
  amount: string
  billingPeriod: string
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error text wrapper
function Field({
  label, error, className = '', children,
}: {
  label: string
  error?: string
  className?: string
  children: ReactNode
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
}: { icon: ElementType; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: ElementType
  placeholder?: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7 ${empty ? 'text-slate-500' : ''}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddGenerateInvoiceModal({
  open, onClose, onSubmit, periods = BILLING_PERIODS,
}: {
  open: boolean // false = drawer closed
  onClose: () => void
  onSubmit?: (data: GenerateInvoicePayload) => void
  periods?: string[]
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSubmit={onSubmit} periods={periods} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSubmit, periods,
}: {
  onClose: () => void
  onSubmit?: (data: GenerateInvoicePayload) => void
  periods: string[]
}) {
  // Form values (form resets every time the drawer opens again)
  const [resident, setResident] = useState('')
  const [unit, setUnit] = useState('')
  const [amount, setAmount] = useState('')
  const [period, setPeriod] = useState(
    periods.includes('Oct 2026') ? 'Oct 2026' : periods[0] ?? '',
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Clears the error of one field when the user types
  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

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

  // Validation comes from lib/validations/generateInvoice.schema.ts
  function validate() {
    const result = generateInvoiceSchema(periods).safeParse({ resident, unit, amount, period })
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

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: call the API here
    onSubmit?.({
      resident: resident.trim(),
      unit: unit.trim(),
      amount,
      billingPeriod: period,
    })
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
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      {/* Drawer: slides in from the right (0.4s) */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-l-2xl border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <FileText className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Generate Invoice</h2>
              <p className="text-[10px] text-slate-400">All Fields Are Required</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Resident + Unit */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident" error={errors.resident}>
                <IconInput
                  icon={User}
                  value={resident}
                  onChange={(e) => { setResident(e.target.value); clearErr('resident') }}
                  error={!!errors.resident}
                  placeholder="Full Name"
                />
              </Field>

              <Field label="Unit" error={errors.unit}>
                <IconInput
                  icon={Home}
                  value={unit}
                  onChange={(e) => { setUnit(e.target.value); clearErr('unit') }}
                  error={!!errors.unit}
                  placeholder="A-1258"
                />
              </Field>
            </div>

            {/* Amount + Billing Period */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Amount (₹)" error={errors.amount}>
                <IconInput
                  icon={IndianRupee}
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => { setAmount(e.target.value); clearErr('amount') }}
                  error={!!errors.amount}
                  placeholder="4525"
                  className={inputCls(true, !!errors.amount) + ' [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'}
                />
              </Field>

              <Field label="Billing Period" error={errors.period}>
                <IconSelect
                  icon={CalendarDays}
                  value={period}
                  onChange={(e) => { setPeriod(e.target.value); clearErr('period') }}
                  error={!!errors.period}
                  placeholder="Select period"
                  options={periods}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="grid shrink-0 grid-cols-2 items-center gap-2 border-t border-[#272D39] p-3.5 sm:flex sm:flex-wrap sm:justify-end sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5"
          >
            <Save className="h-3 w-3" /> Save
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}