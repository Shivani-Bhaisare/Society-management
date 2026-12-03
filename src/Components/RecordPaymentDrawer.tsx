'use client'

import { useEffect, useMemo, useState } from 'react'
import type {
  ElementType,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Receipt, CalendarDays, ChevronDown, IndianRupee, User, Wallet, Landmark,
  FileText, Hash, CreditCard, Eye, ClipboardList, Clock,
} from 'lucide-react'

/* ---------- Config / dummy data ---------- */

type Invoice = {
  id: string
  amount: number // total invoice amount
  paid: number // amount already paid
}

type Resident = {
  id: string
  name: string
  flat: string
  tower: string
  overdue: boolean
  invoices: Invoice[]
}

// TODO: fetch these from the API later
const RESIDENTS: Resident[] = [
  {
    id: 'r1',
    name: 'Amit Sharma',
    flat: 'A-204',
    tower: 'Tower A',
    overdue: true,
    invoices: [
      { id: 'INV - 260904', amount: 15000, paid: 0 },
      { id: 'INV - 260811', amount: 3500, paid: 1500 },
    ],
  },
  {
    id: 'r2',
    name: 'Neha Patel',
    flat: 'A-258',
    tower: 'Tower A',
    overdue: false,
    invoices: [{ id: 'INV - 260905', amount: 1858, paid: 0 }],
  },
  {
    id: 'r3',
    name: 'Rakesh Verma',
    flat: 'B-101',
    tower: 'Tower B',
    overdue: true,
    invoices: [{ id: 'INV - 260712', amount: 4200, paid: 200 }],
  },
]

const PAYMENT_METHODS = ['UPI', 'Cash', 'Cheque', 'Bank Transfer', 'Card']
const DEPOSIT_ACCOUNTS = ['HDFC Bank - 4859', 'SBI Bank - 1203', 'ICICI Bank - 7781']
const RECEIPT_OPTIONS = ['Generate Digital Receipt', 'Print Receipt', 'No Receipt']

type Option = { value: string; label: string }

const toOptions = (list: string[]): Option[] => list.map((v) => ({ value: v, label: v }))

export type RecordPaymentDrawerPayload = {
  residentId: string
  residentName: string
  flat: string
  invoiceId: string
  paymentAmount: number
  paymentDate: string // yyyy-mm-dd
  method: string
  reference: string
  depositAccount: string
  receiptOption: string
  notes: string
  remainingBalance: number
}

const MAX_NOTES = 300

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Helpers ---------- */

// 12000 -> 12,000 (Indian format)
const inr = (n: number) => n.toLocaleString('en-IN')

// Today's date as yyyy-mm-dd (for the date input default)
const today = () => new Date().toISOString().split('T')[0]

// 2026-11-19 -> 19 Nov 2026
const fmt = (iso: string) =>
  iso
    ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : '--'

/* ---------- Styles ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-40 ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + control + error text
function Field({
  label, hint, error, className = '', children,
}: {
  label: string
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Input with an icon on the left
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

// Select with an icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, options, error, ...props
}: {
  icon: ElementType
  options: Option[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#10131A] text-white">{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Date input with a calendar icon on the left
function DateInput({
  error, value, ...props
}: { error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input
        type="date"
        value={value}
        {...props}
        className={`${inputCls(true, error)} scheme-dark ${value ? '' : 'text-slate-500'}`}
      />
    </div>
  )
}

// Section heading with a small icon (same as notice drawer)
function SectionHead({
  icon: Icon, title, sub, first = false,
}: { icon: ElementType; title: string; sub: string; first?: boolean }) {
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
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

// Small stat card (Invoice amount / Already paid / Outstanding balance)
function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2">
      <p className="truncate text-[10px] font-semibold text-white">{label}</p>
      <p className="mt-1 truncate text-[10px] text-slate-400">{value}</p>
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function RecordPaymentDrawer({
  open, onClose, onRecord, onSaveDraft,
}: {
  open: boolean
  onClose: () => void
  onRecord?: (data: RecordPaymentDrawerPayload) => void
  onSaveDraft?: (data: RecordPaymentDrawerPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onRecord={onRecord} onSaveDraft={onSaveDraft} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onRecord, onSaveDraft,
}: {
  onClose: () => void
  onRecord?: (data: RecordPaymentDrawerPayload) => void
  onSaveDraft?: (data: RecordPaymentDrawerPayload) => void
}) {
  /* ----- Form state ----- */
  const [residentId, setResidentId] = useState(RESIDENTS[0].id)
  const [invoiceId, setInvoiceId] = useState(RESIDENTS[0].invoices[0].id)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today())
  const [method, setMethod] = useState(PAYMENT_METHODS[0])
  const [reference, setReference] = useState('')
  const [account, setAccount] = useState(DEPOSIT_ACCOUNTS[0])
  const [receipt, setReceipt] = useState(RECEIPT_OPTIONS[0])
  const [notes, setNotes] = useState('')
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

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  /* ----- Derived values ----- */
  const resident = useMemo(() => RESIDENTS.find((r) => r.id === residentId)!, [residentId])
  const invoice = useMemo(
    () => resident.invoices.find((i) => i.id === invoiceId) ?? resident.invoices[0],
    [resident, invoiceId],
  )

  const outstanding = invoice.amount - invoice.paid
  const paying = Number(amount) || 0
  // Remaining balance after this payment (never below zero)
  const remaining = Math.max(outstanding - paying, 0)

  // Avatar initials (e.g. "Amit Sharma" -> "AS")
  const initials = resident.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  /* ----- Handlers ----- */

  // When the resident changes, reset the invoice to that resident's first invoice
  const changeResident = (id: string) => {
    const r = RESIDENTS.find((x) => x.id === id)!
    setResidentId(id)
    setInvoiceId(r.invoices[0].id)
    setAmount('')
    setErrors({})
  }

  const changeInvoice = (id: string) => {
    setInvoiceId(id)
    setAmount('')
    clearErr('invoice')
    clearErr('amount')
  }

  // Validate the form before recording the payment
  function validate() {
    const err: Record<string, string> = {}
    if (!residentId) err.resident = 'Select a resident'
    if (!invoiceId) err.invoice = 'Select an invoice'
    if (!amount || paying <= 0) err.amount = 'Enter an amount greater than zero'
    else if (paying > outstanding) err.amount = `Amount cannot exceed ₹ ${inr(outstanding)}`
    if (!date) err.date = 'Select a payment date'
    if (method !== 'Cash' && !reference.trim()) err.reference = 'Transaction reference is required'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  // Build the payload sent to the parent component
  const buildPayload = (): RecordPaymentDrawerPayload => ({
    residentId,
    residentName: resident.name,
    flat: resident.flat,
    invoiceId: invoice.id,
    paymentAmount: paying,
    paymentDate: date,
    method,
    reference: reference.trim(),
    depositAccount: account,
    receiptOption: receipt,
    notes: notes.trim(),
    remainingBalance: remaining,
  })

  function submit() {
    if (!validate()) return
    // TODO: call the API here
    onRecord?.(buildPayload())
    onClose()
  }

  function saveDraft() {
    // Draft does not need full validation
    onSaveDraft?.(buildPayload())
    onClose()
  }

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      <motion.form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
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
              <Receipt className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Record Payment</h2>
              <p className="text-[10px] text-slate-400">Record a resident payment against an invoice</p>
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

        {/* Body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Resident & Invoice */}
            <SectionHead first icon={User} title="Resident & Invoice" sub="Choose the resident and the invoice" />

            {/* Selected resident card */}
            <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/25 text-[11px] font-bold text-[#A29CFF]">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{resident.name}</p>
                <p className="truncate text-[9px] text-slate-400">
                  {resident.flat} · {resident.tower}
                </p>
              </div>
              {resident.overdue && (
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[9px] font-medium text-red-400">
                  <span className="h-1 w-1 rounded-full bg-current" />
                  Overdue
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident / Unit" error={errors.resident}>
                <IconSelect
                  icon={User}
                  value={residentId}
                  onChange={(e) => changeResident(e.target.value)}
                  error={!!errors.resident}
                  options={RESIDENTS.map((r) => ({ value: r.id, label: `${r.name} - ${r.flat}` }))}
                />
              </Field>

              <Field label="Invoice" error={errors.invoice}>
                <IconSelect
                  icon={FileText}
                  value={invoice.id}
                  onChange={(e) => changeInvoice(e.target.value)}
                  error={!!errors.invoice}
                  options={resident.invoices.map((i) => ({ value: i.id, label: i.id }))}
                />
              </Field>
            </div>

            {/* Invoice stats */}
            <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
              <StatCard label="Invoice amount" value={`₹${inr(invoice.amount)}`} />
              <StatCard label="Already paid" value={`₹${inr(invoice.paid)}`} />
              <StatCard label="Outstanding balance" value={`₹${inr(outstanding)}`} />
            </div>

            {/* Section 2: Payment Details */}
            <SectionHead icon={IndianRupee} title="Payment Details" sub="Amount, date and payment method" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Payment Amount" error={errors.amount}>
                <IconInput
                  icon={IndianRupee}
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => { setAmount(e.target.value); clearErr('amount') }}
                  error={!!errors.amount}
                  placeholder="0"
                />
              </Field>

              <Field label="Payment Date" error={errors.date}>
                <DateInput
                  value={date}
                  onChange={(e) => { setDate(e.target.value); clearErr('date') }}
                  error={!!errors.date}
                />
              </Field>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Payment Method">
                <IconSelect
                  icon={CreditCard}
                  value={method}
                  onChange={(e) => { setMethod(e.target.value); clearErr('reference') }}
                  options={toOptions(PAYMENT_METHODS)}
                />
              </Field>

              <Field label="Transaction Reference" error={errors.reference}>
                <IconInput
                  icon={Hash}
                  value={reference}
                  disabled={method === 'Cash'}
                  onChange={(e) => { setReference(e.target.value); clearErr('reference') }}
                  error={!!errors.reference}
                  placeholder="e.g. UPI-98765"
                />
              </Field>
            </div>

            {/* Section 3: Deposit & Receipt */}
            <SectionHead icon={Landmark} title="Deposit & Receipt" sub="Where the money goes and the receipt type" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Deposit Account">
                <IconSelect
                  icon={Landmark}
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  options={toOptions(DEPOSIT_ACCOUNTS)}
                />
              </Field>

              <Field label="Receipt Option">
                <IconSelect
                  icon={Receipt}
                  value={receipt}
                  onChange={(e) => setReceipt(e.target.value)}
                  options={toOptions(RECEIPT_OPTIONS)}
                />
              </Field>
            </div>

            {/* Section 4: Notes */}
            <SectionHead icon={ClipboardList} title="Notes" sub="Add any extra details about this payment" />

            <Field label="Payment Notes" hint="Optional">
              <textarea
                rows={3}
                value={notes}
                maxLength={MAX_NOTES}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write any notes about this payment..."
                className={`${inputCls()} resize-none ${noScrollbar}`}
              />
              <p className="mt-1 text-right text-[9px] text-slate-500">
                {notes.length}/{MAX_NOTES}
              </p>
            </Field>

            {/* Section 5: Payment Summary */}
            <SectionHead icon={Eye} title="Payment Summary" sub="Check the amounts before you record" />

            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
              <div className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/25 text-[#A29CFF]">
                  <Receipt className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{resident.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#6C63FF]/20 px-2 py-0.5 text-[9px] font-medium text-[#A29CFF]">
                      {invoice.id}
                    </span>
                    <span className="rounded-full bg-[#6C63FF]/20 px-2 py-0.5 text-[9px] font-medium text-[#A29CFF]">
                      {method}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 border-y border-[#272D39] py-2.5 min-[400px]:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Wallet className="h-3.5 w-3.5 text-slate-400" />
                  <div>
                    <p className="text-[10px] font-medium">₹{inr(paying)}</p>
                    <p className="text-[9px] text-slate-500">Payment Received</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <div>
                    <p className="text-[10px] font-medium">₹{inr(remaining)}</p>
                    <p className="text-[9px] text-slate-500">Remaining Balance</p>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-[10px] leading-relaxed text-slate-400">
                Payment date: {fmt(date)} · Deposit to {account}
              </p>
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
            type="button"
            onClick={saveDraft}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5"
          >
            Save Draft
          </button>
          <button
            type="submit"
            className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:col-span-1 sm:py-1.5"
          >
            <IndianRupee className="h-3 w-3" /> Record Payment
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}