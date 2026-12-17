'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ReceiptText, CalendarDays, Users, Wallet, ClipboardCheck, Check,
} from 'lucide-react'
import { generateBillRunSchema } from '@/lib/validations/generateBillRun.schema'

// Config

// Billing period options shown in the dropdown
const PERIODS = ['August 2026', 'September 2026', 'October 2026']

// Units already billed per period (replace with API data later)
const GENERATED_UNITS: Record<string, number> = {
  'August 2026': 648,
  'September 2026': 648,
}

// Demo numbers from the design (replace with API data later)
const ELIGIBLE_UNITS = 648
const INVOICE_COUNT = 12

type UnitScope = 'all' | 'towers' | 'units'

// Radio options for "Select Units"
const UNIT_OPTIONS: { value: UnitScope; label: string; hint: string }[] = [
  { value: 'all', label: 'All occupied units', hint: `${ELIGIBLE_UNITS} eligible` },
  { value: 'towers', label: 'Selected Towers', hint: 'Choose towers' },
  { value: 'units', label: 'Selected Units', hint: 'Choose Units' },
]

// Form value types
type BillValues = {
  period: string
  scope: UnitScope
  baseCharge: string
  additionalCharge: string
  description: string
  dueDate: string
  discount: string
  lateFee: boolean
  reviewed: boolean
}

const INITIAL: BillValues = {
  period: 'September 2026',
  scope: 'all',
  baseCharge: '1200',
  additionalCharge: '300',
  description: 'Monthly Maintenance Charges - September 2026',
  dueDate: '2026-09-10',
  discount: '0',
  lateFee: true,
  reviewed: false,
}

// Data sent to the parent when the form is submitted
export type GenerateBillPayload = {
  period: string
  scope: UnitScope
  baseCharge: number
  additionalCharge: number
  description: string
  dueDate: string
  discount: number
  applyLateFee: boolean
  invoiceCount: number
  finalAmount: number
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Helpers

// "₹1,200" or "1200" -> 1200
const toNum = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0

// 18000 -> "₹18,000" (Indian number format)
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`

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
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  )
}

// Section heading with the small icon box (same style as the committee drawer)
function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: React.ElementType; title: string; sub: string; first?: boolean }) {
  return (
    <div
      className={`mb-3 flex items-center gap-2.5 ${
        first ? '' : 'mt-5 border-t border-[#272D39] pt-4'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
        <p className="text-[9px] text-slate-400 sm:text-[11px]">{sub}</p>
      </div>
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, options, ...props
}: {
  icon: React.ElementType
  options: string[]
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select {...props} className={`${inputCls(true)} appearance-none pr-7`}>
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

// Money input with a rupee sign on the left
function MoneyInput({
  error, ...props
}: { error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 sm:text-xs">
        ₹
      </span>
      <input {...props} inputMode="decimal" className={inputCls(true, error)} />
    </div>
  )
}

// Radio card (single select)
function RadioCard({
  label, hint, active, onClick,
}: { label: string; hint: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left transition-colors ${
        active
          ? 'border-[#6C63FF] bg-[#6C63FF]/10'
          : 'border-[#272D39] bg-[#0B0E14] hover:border-[#6C63FF]/60'
      }`}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
            active ? 'border-[#6C63FF]' : 'border-slate-500'
          }`}
        >
          {active && <span className="h-1.5 w-1.5 rounded-full bg-[#6C63FF]" />}
        </span>
        <span className="truncate text-[11px] text-white sm:text-xs">{label}</span>
      </span>
      <span className="shrink-0 text-[9px] text-slate-400 sm:text-[10px]">{hint}</span>
    </button>
  )
}

// Custom checkbox row
function CheckRow({
  checked, onChange, children,
}: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-[10px] text-slate-300 sm:text-[11px]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        className={`mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-colors ${
          checked ? 'border-[#6C63FF] bg-[#6C63FF]' : 'border-[#272D39] bg-[#0B0E14]'
        }`}
      >
        {checked && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
      </span>
      <span className="min-w-0">{children}</span>
    </label>
  )
}

// One row inside the review summary
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#272D39] px-3 py-2.5 text-[10px] sm:text-[11px]">
      <span className="text-slate-300">{label}</span>
      <span className="font-semibold text-white">{value}</span>
    </div>
  )
}

// Drawer wrapper (handles open / close animation)

export default function AddGenerateBillModal({
  open, onClose, onGenerate,
}: {
  open: boolean
  onClose: () => void
  onGenerate?: (data: GenerateBillPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onGenerate={onGenerate} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onGenerate,
}: {
  onClose: () => void
  onGenerate?: (data: GenerateBillPayload) => void
}) {
  const [v, setV] = useState<BillValues>(INITIAL)
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null)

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

  // Update one field and clear its error
  const set = <K extends keyof BillValues>(k: K, val: BillValues[K]) => {
    setV((p) => ({ ...p, [k]: val }))
    setErrors((p) => ({ ...p, [k]: '' }))
  }

  // Money fields: keep only digits and one dot while typing
  const money_ = (k: 'baseCharge' | 'additionalCharge' | 'discount') => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      set(k, e.target.value.replace(/[^\d.]/g, ''))
      // Discount error depends on the charges, so clear it when charges change
      if (k !== 'discount') setErrors((p) => ({ ...p, discount: '' }))
    },
  })

  // Change period and keep the default description in sync
  const changePeriod = (next: string) => {
    setV((p) => ({
      ...p,
      period: next,
      description:
        p.description === `Monthly Maintenance Charges - ${p.period}`
          ? `Monthly Maintenance Charges - ${next}`
          : p.description,
    }))
  }

  // Review numbers (recalculated when charges change)
  const totals = useMemo(() => {
    const base = toNum(v.baseCharge) * INVOICE_COUNT
    const extra = toNum(v.additionalCharge) * INVOICE_COUNT
    const discount = toNum(v.discount)
    return { base, extra, discount, final: base + extra - discount }
  }, [v.baseCharge, v.additionalCharge, v.discount])

  const generatedUnits = GENERATED_UNITS[v.period] ?? 0

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = generateBillRunSchema.safeParse({
      period: v.period,
      scope: v.scope,
      baseCharge: v.baseCharge,
      additionalCharge: v.additionalCharge,
      description: v.description,
      dueDate: v.dueDate,
      discount: v.discount,
      lateFee: v.lateFee,
      invoiceCount: INVOICE_COUNT,
    })
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    setErrors(err)

    // Scroll to the first field with an error
    if (Object.keys(err).length > 0) {
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }

    return Object.keys(err).length === 0
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!v.reviewed || !validate()) return
    // TODO: add API call here
    onGenerate?.({
      period: v.period,
      scope: v.scope,
      baseCharge: toNum(v.baseCharge),
      additionalCharge: toNum(v.additionalCharge),
      description: v.description.trim(),
      dueDate: v.dueDate,
      discount: toNum(v.discount),
      applyLateFee: v.lateFee,
      invoiceCount: INVOICE_COUNT,
      finalAmount: totals.final,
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
              <ReceiptText className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Generate Maintenance Bills
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">New Billing Run</p>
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
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section 1: billing period */}
            <SectionHead
              first
              icon={CalendarDays}
              title="Billing Period"
              sub="Choose the billing period for the invoices you want to generate"
            />

            <Field label="Billing Period" error={errors.period}>
              <IconSelect
                icon={CalendarDays}
                value={v.period}
                onChange={(e) => changePeriod(e.target.value)}
                options={PERIODS}
              />
            </Field>

            {/* Info box: units already billed in this period */}
            <div className="mt-3 flex items-center gap-2.5 rounded-md border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#272D39] text-slate-300">
                <CalendarDays className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-white sm:text-[11px]">
                  {v.period}
                </p>
                <p className="text-[9px] text-slate-400 sm:text-[10px]">
                  {generatedUnits > 0
                    ? `Invoices have already been generated for ${generatedUnits} units in this period.`
                    : 'No invoices have been generated for this period yet.'}
                </p>
              </div>
            </div>

            {/* Section 2: select units */}
            <SectionHead
              icon={Users}
              title="Select Units"
              sub="Select which units should receive an invoice"
            />

            <div role="radiogroup" className="flex flex-col gap-2">
              {UNIT_OPTIONS.map((o) => (
                <RadioCard
                  key={o.value}
                  label={o.label}
                  hint={o.hint}
                  active={v.scope === o.value}
                  onClick={() => set('scope', o.value)}
                />
              ))}
            </div>

            {/* Section 3: configure charges */}
            <SectionHead
              icon={Wallet}
              title="Configure Charges"
              sub="Set the charges that apply to this billing run"
            />

            <Field label="Base Maintenance Charge" error={errors.baseCharge}>
              <MoneyInput
                {...money_('baseCharge')}
                error={!!errors.baseCharge}
                placeholder="1,200"
              />
            </Field>

            <Field label="Additional charges" error={errors.additionalCharge} className="mt-3">
              <MoneyInput
                {...money_('additionalCharge')}
                error={!!errors.additionalCharge}
                placeholder="0"
              />
            </Field>

            <Field label="Invoice Description" error={errors.description} className="mt-3">
              <textarea
                rows={3}
                value={v.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Monthly Maintenance Charges"
                className={`${inputCls(false, !!errors.description)} resize-none`}
              />
            </Field>

            {/* Due date + discount (stacked on mobile, 2 columns from sm) */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Due Date" error={errors.dueDate}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    value={v.dueDate}
                    onChange={(e) => set('dueDate', e.target.value)}
                    className={`${inputCls(true, !!errors.dueDate)} scheme-dark ${v.dueDate ? '' : 'text-slate-500'}`}
                  />
                </div>
              </Field>

              <Field label="Discount / adjustment" error={errors.discount}>
                <MoneyInput
                  {...money_('discount')}
                  error={!!errors.discount}
                  placeholder="0"
                />
              </Field>
            </div>

            <div className="mt-3">
              <CheckRow checked={v.lateFee} onChange={(c) => set('lateFee', c)}>
                Apply late fee rule after the due date
              </CheckRow>
            </div>

            {/* Section 4: review and generate */}
            <SectionHead
              icon={ClipboardCheck}
              title="Review & Generate"
              sub="Review the billing run before generating invoices. This action cannot be undone."
            />

            {/* Invoices to generate */}
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#272D39] text-slate-300">
                  <ReceiptText className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[9px] text-slate-400 sm:text-[10px]">
                    Invoices to generate
                  </p>
                  <p className="text-[11px] font-bold text-white sm:text-xs">
                    {INVOICE_COUNT} invoices
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                ● Generate
              </span>
            </div>

            {/* Amount summary */}
            <div className="mt-3 overflow-hidden rounded-md border border-[#272D39] bg-[#0B0E14]">
              <SummaryRow label="Total Base Charges" value={money(totals.base)} />
              <SummaryRow label="Additional Charges" value={money(totals.extra)} />
              <SummaryRow label="Adjustments" value={money(totals.discount)} />
              <div className="p-2">
                <div className="flex items-center justify-between gap-3 rounded-md border border-[#272D39] bg-[#10131A] px-3 py-2.5 text-[10px] sm:text-[11px]">
                  <span className="text-slate-300">Final billing amount</span>
                  <span className="font-bold text-white">{money(totals.final)}</span>
                </div>
              </div>
            </div>

            {/* Confirmation (required before generating) */}
            <div className="mt-3">
              <CheckRow checked={v.reviewed} onChange={(c) => set('reviewed', c)}>
                I have reviewed the units, charges, and due date. Generate{' '}
                {INVOICE_COUNT} invoices for {v.period}.
              </CheckRow>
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
            disabled={!v.reviewed}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:py-1.5 sm:text-xs"
          >
            <ReceiptText className="h-3 w-3" /> Generate Bills
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}