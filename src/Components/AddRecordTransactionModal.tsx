// File: Components/AddRecordTransactionModal.tsx
'use client'

import { useEffect, useState } from 'react'
import type { ElementType, FormEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ChevronDown, ReceiptText, FileText, IndianRupee, LayoutGrid, CreditCard,
  Landmark, StickyNote, Plus,
} from 'lucide-react'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const DESCRIPTION_SUGGESTIONS = ['Electricity Bill', 'Water Bill', 'Lift Maintenance', 'Security Salary', 'Garden Maintenance']
const CATEGORIES = ['Vendor Payment', 'Maintenance Charges', 'Utility Bill', 'Salary', 'Repair', 'Other']
const PAYMENT_MODES = ['NEFT', 'RTGS', 'UPI', 'Cheque', 'Cash']
const BANK_ACCOUNTS = ['HDFC Bank - Operation A/c', 'SBI - Maintenance A/c', 'ICICI Bank - Reserve Fund A/c']

const MAX_NOTES = 300

export type TransactionPayload = {
  id: number
  description: string
  amount: string
  date: string
  category: string
  paymentMode: string
  bankAccount: string
  notes: string
}

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as AddAssetModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

// Label + input + error text wrapper
function Field({
  label, hint, error, children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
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
      <Icon className={ICON_CLS} />
      <input {...props} className={inputCls(true, error)} />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon, placeholder, options, error, ...props
}: {
  icon: ElementType
  placeholder: string
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none truncate pr-7 ${props.value ? '' : 'text-slate-500'}`}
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

// Section heading with an icon box
function SectionHead({
  icon: Icon, title, sub,
}: { icon: ElementType; title: string; sub: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddRecordTransactionModal({
  open, period = 'September 2026', onClose, onSave,
}: {
  open: boolean
  period?: string // month shown in the subtitle
  onClose: () => void
  onSave?: (data: TransactionPayload) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body period={period} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  period, onClose, onSave,
}: {
  period: string
  onClose: () => void
  onSave?: (data: TransactionPayload) => void
}) {
  // All inputs start blank
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState('')
  const [category, setCategory] = useState('')
  const [paymentMode, setPaymentMode] = useState('')
  const [bankAccount, setBankAccount] = useState('')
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

  // Check the required fields
  function validate() {
    const err: Record<string, string> = {}
    if (!description.trim()) err.description = 'Description is required'
    if (!amount || Number(amount) <= 0) err.amount = 'Enter an amount greater than 0'
    if (!date) err.date = 'Pick a date'
    if (!category) err.category = 'Select a category'
    if (!paymentMode) err.paymentMode = 'Select a payment mode'
    if (!bankAccount) err.bankAccount = 'Select a bank account'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: call the API here
    onSave?.({
      id: Date.now(),
      description: description.trim(),
      amount,
      date,
      category,
      paymentMode,
      bankAccount,
      notes: notes.trim(),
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
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      {/* Drawer: slides in from the right, full width on mobile, max-w-md from sm screens */}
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
              <ReceiptText className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Record Transaction</h2>
              <p className="text-[10px] text-slate-400">
                Add an income or expense entry to {period}.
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
            <SectionHead icon={FileText} title="Basic Information" sub="Enter the transaction details" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Description (type freely or pick a suggestion) */}
              <div className="sm:col-span-2">
                <Field label="Description" error={errors.description}>
                  <div className="relative">
                    <FileText className={ICON_CLS} />
                    <input
                      list="transaction-descriptions"
                      value={description}
                      onChange={(e) => { setDescription(e.target.value); clearErr('description') }}
                      placeholder="e.g. Electricity Bill"
                      className={`${inputCls(true, !!errors.description)} pr-7 [&::-webkit-calendar-picker-indicator]:opacity-0`}
                    />
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                    <datalist id="transaction-descriptions">
                      {DESCRIPTION_SUGGESTIONS.map((d) => <option key={d} value={d} />)}
                    </datalist>
                  </div>
                </Field>
              </div>

              <Field label="Amount" error={errors.amount}>
                <IconInput
                  icon={IndianRupee}
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => { setAmount(e.target.value.replace(/[^\d.]/g, '')); clearErr('amount') }}
                  error={!!errors.amount}
                  placeholder="e.g. 1,400"
                />
              </Field>

              <Field label="Date" error={errors.date}>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => { setDate(e.target.value); clearErr('date') }}
                  className={`${inputCls(false, !!errors.date)} scheme-dark ${date ? '' : 'text-slate-500'}`}
                />
              </Field>

              <Field label="Category" error={errors.category}>
                <IconSelect
                  icon={LayoutGrid}
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); clearErr('category') }}
                  error={!!errors.category}
                  placeholder="Select category"
                  options={CATEGORIES}
                />
              </Field>

              <Field label="Payment Mode" error={errors.paymentMode}>
                <IconSelect
                  icon={CreditCard}
                  value={paymentMode}
                  onChange={(e) => { setPaymentMode(e.target.value); clearErr('paymentMode') }}
                  error={!!errors.paymentMode}
                  placeholder="Select payment mode"
                  options={PAYMENT_MODES}
                />
              </Field>

              <div className="sm:col-span-2">
                <Field label="Bank Account" error={errors.bankAccount}>
                  <IconSelect
                    icon={Landmark}
                    value={bankAccount}
                    onChange={(e) => { setBankAccount(e.target.value); clearErr('bankAccount') }}
                    error={!!errors.bankAccount}
                    placeholder="Select bank account"
                    options={BANK_ACCOUNTS}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2">
                <Field label="Notes" hint="Optional">
                  <div className="relative">
                    <StickyNote className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                    <textarea
                      rows={3}
                      maxLength={MAX_NOTES}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add context for the committee"
                      className={`${inputCls(true)} resize-none ${noScrollbar}`}
                    />
                  </div>
                  <p className="mt-1 text-right text-[9px] text-slate-500">
                    {notes.length}/{MAX_NOTES}
                  </p>
                </Field>
              </div>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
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
            <Plus className="h-3 w-3" /> Record Transaction
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}