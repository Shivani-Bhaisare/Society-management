'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, SlidersHorizontal, FolderOpen, Tags, CreditCard, CircleCheck,
  CalendarDays, Search, ChevronDown, RotateCcw, Check,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// "" means "All" (no filter on that field)
export type ExpenseFilterValues = {
  category: string
  expenseType: string
  paymentMode: string
  status: string
  expenseDate: string
  vendorName: string
}

export const EMPTY_EXPENSE_FILTERS: ExpenseFilterValues = {
  category: '',
  expenseType: '',
  paymentMode: '',
  status: '',
  expenseDate: '',
  vendorName: '',
}

// Dropdown options (replace with API data later)
const DEFAULT_CATEGORIES = [
  'Security',
  'Utilities',
  'Repairs & AMC',
  'Housekeeping',
  'Salary',
  'Other',
]
const DEFAULT_EXPENSE_TYPES = ['Recurring', 'One Time', 'Vendor Bill', 'Reimbursement']
const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card']
const STATUSES = ['Paid', 'Approved', 'Awaiting Approval', 'Rejected']
const EXPENSE_DATES = ['Today', 'Last 7 Days', 'Last 30 Days', 'This Month', 'This Year']

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Styles (same as FilterFinanceModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls =
  'w-full rounded-md border border-[#272D39] bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-400 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs'

// Label + input wrapper
function Field({
  label, children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right
function SelectField({
  label, icon: Icon, placeholder, options, value, onChange,
}: {
  label: string
  icon: React.ElementType
  placeholder: string
  options: string[]
  value: string
  onChange: (value: string) => void
}) {
  // Keep the current value visible even if it is not in the default list
  const all = value && !options.includes(value) ? [value, ...options] : options

  return (
    <Field label={label}>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} cursor-pointer appearance-none truncate pr-7! ${value ? '' : 'text-slate-400'}`}
        >
          {/* Empty value = "All" (no filter) */}
          <option value="" className="bg-[#10131A] text-slate-400">{placeholder}</option>
          {all.map((o) => (
            <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
      </div>
    </Field>
  )
}

// Text input with a small icon on the left
function TextField({
  label, icon: Icon, placeholder, value, onChange,
}: {
  label: string
  icon: React.ElementType
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field label={label}>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          aria-label={label}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      </div>
    </Field>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

type Props = {
  open: boolean
  onClose: () => void
  // Called with the selected filters when "Apply Filters" is clicked
  onApply?: (data: ExpenseFilterValues) => void
  // Called when "Reset Filters" is clicked
  onReset?: () => void
  // Currently applied filters (used to pre-fill the form)
  initial?: ExpenseFilterValues
  categories?: string[]
  expenseTypes?: string[]
}

export default function FilterExpenseModal({ open, ...props }: Props) {
  return <AnimatePresence>{open && <Body {...props} />}</AnimatePresence>
}

function Body({
  onClose,
  onApply,
  onReset,
  initial = EMPTY_EXPENSE_FILTERS,
  categories = DEFAULT_CATEGORIES,
  expenseTypes = DEFAULT_EXPENSE_TYPES,
}: Omit<Props, 'open'>) {
  // Local draft: nothing is applied until "Apply Filters" is clicked
  const [v, setV] = useState<ExpenseFilterValues>(initial)

  // Lock background page scroll while the modal is open + close on Esc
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

  const set = (key: keyof ExpenseFilterValues) => (value: string) =>
    setV((p) => ({ ...p, [key]: value }))

  function apply(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    // TODO: add the API call here
    onApply?.({ ...v, vendorName: v.vendorName.trim() })
    onClose()
  }

  // Clear every filter, apply immediately and close
  function reset() {
    setV(EMPTY_EXPENSE_FILTERS)
    onApply?.(EMPTY_EXPENSE_FILTERS)
    onReset?.()
    onClose()
  }

  return createPortal(
    // Dark backdrop with the modal centered on screen. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full width on mobile, max-w-md from sm screens */}
      <motion.form
        onSubmit={apply}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <SlidersHorizontal className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <h2 className="min-w-0 truncate text-sm font-bold text-white sm:text-base">Filter</h2>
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
          {/* 1 column on mobile, 2 columns from sm screens */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#272D39] p-3 sm:grid-cols-2 sm:p-3.5 lg:p-4">
            <SelectField
              label="Expense Category"
              icon={FolderOpen}
              placeholder="All Categories"
              options={categories}
              value={v.category}
              onChange={set('category')}
            />
            <SelectField
              label="Expense Type"
              icon={Tags}
              placeholder="All Types"
              options={expenseTypes}
              value={v.expenseType}
              onChange={set('expenseType')}
            />
            <SelectField
              label="Payment Mode"
              icon={CreditCard}
              placeholder="All Modes"
              options={PAYMENT_MODES}
              value={v.paymentMode}
              onChange={set('paymentMode')}
            />
            <SelectField
              label="Payment Status"
              icon={CircleCheck}
              placeholder="All Status"
              options={STATUSES}
              value={v.status}
              onChange={set('status')}
            />
            <SelectField
              label="Expense Date"
              icon={CalendarDays}
              placeholder="All Date"
              options={EXPENSE_DATES}
              value={v.expenseDate}
              onChange={set('expenseDate')}
            />
            <TextField
              label="Vendor Name"
              icon={Search}
              placeholder="Search Vendor Name"
              value={v.vendorName}
              onChange={set('vendorName')}
            />
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={reset}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <RotateCcw className="h-3 w-3" /> Reset Filters
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Check className="h-3 w-3" /> Apply Filters
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}