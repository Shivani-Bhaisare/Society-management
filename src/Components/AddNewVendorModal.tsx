// File: Components/AddNewVendorModal.tsx
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  ChangeEvent,
  ElementType,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Store, Tag, Hash, Phone, Mail, MapPin, Briefcase, BadgeCheck, FileText,
  CreditCard, CalendarDays, ShieldCheck, Paperclip, ChevronDown, Save,
  ClipboardList, ScrollText, Wrench, Star, Info,
} from 'lucide-react'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
const SERVICE_CATEGORIES = [
  'Security',
  'Housekeeping',
  'Lift Maintenance',
  'Plumbing & Water',
  'Gardening & Landscaping',
  'Electrical',
  'Pest Control',
]
const BUSINESS_TYPES = ['Private Limited', 'Public Limited', 'Partnership', 'Proprietorship', 'LLP']
const GST_STATUSES = ['Registered', 'Unregistered', 'Composition']

// Data sent to the parent when the form is submitted
export type NewVendorPayload = {
  vendorId: string
  name: string
  category: string
  mobile: string
  email: string
  address: string
  businessType: string
  gstStatus: string
  gstin: string
  pan: string
  contractStart: string // "YYYY-MM-DD"
  contractEnd: string // "YYYY-MM-DD"
  contractStatus: string // derived from the dates
  agreementDoc: File | null
  amcEnabled: boolean
  amcStart: string // "YYYY-MM-DD"
  amcEnd: string // "YYYY-MM-DD" (ADDED)
  amcDoc: File | null
}

// All simple fields of the form (every field is a string)
type Vals = {
  name: string
  category: string
  mobile: string
  email: string
  address: string
  businessType: string
  gstStatus: string
  gstin: string
  pan: string
  contractStart: string
  contractEnd: string
  amcStart: string
  amcEnd: string // ADDED
}

const INITIAL: Vals = {
  name: '', category: '', mobile: '', email: '', address: '',
  businessType: '', gstStatus: '', gstin: '', pan: '',
  contractStart: '', contractEnd: '', amcStart: '', amcEnd: '', // ADDED: amcEnd
}

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Keep only digits
const digits = (v: string) => v.replace(/\D/g, '')

// Contract status is derived from the end date (same labels as the vendor table)
function deriveContractStatus(end: string) {
  const active = { label: 'Active Contract', cls: 'text-emerald-400' }
  if (!end) return active
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.ceil((new Date(`${end}T00:00:00`).getTime() - today.getTime()) / 86400000)
  if (days < 0) return { label: 'Inactive Contract', cls: 'text-red-500' }
  if (days <= 30) return { label: 'Expiring Soon', cls: 'text-orange-400' }
  return active
}

/* ---------- Styles (same as AddNewResidentModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Input style (red border when the field has an error)
const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error message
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

// Multi line input with a small icon on the left (top aligned)
function IconTextArea({
  icon: Icon, error, ...props
}: { icon: ElementType; error?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-3 h-3 w-3 text-slate-500" />
      <textarea {...props} className={`${inputCls(true, error)} h-20 resize-none`} />
    </div>
  )
}

// CHANGED: Date input like the Figma design
// Shows "DD/MM/YYYY" when empty (or the picked date in the same format), calendar icon on the RIGHT.
// The real date input sits invisibly on top, so clicking anywhere on the field opens the calendar
function DateInput({
  error, value, ...props
}: { error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  // "2026-10-30" -> "30/10/2026"
  const text = typeof value === 'string' && value ? value.split('-').reverse().join('/') : ''

  return (
    <div
      className={`${inputCls(false, error)} relative flex h-8.5 items-center justify-between py-0 focus-within:border-[#6C63FF]`}
    >
      <span className={text ? 'text-white' : 'text-slate-500'}>{text || 'DD/MM/YYYY'}</span>
      <CalendarDays className="pointer-events-none h-3.5 w-3.5 shrink-0 text-slate-400" />

      {/* Invisible native date input covers the whole field (its picker icon fills the field too) */}
      <input
        type="date"
        value={value}
        {...props}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.()
          } catch {
            /* picker already open / not supported */
          }
        }}
        className="scheme-dark absolute inset-0 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
      />
    </div>
  )
}

// Select with a small icon on the left and a chevron on the right (first option is blank)
function IconSelect({
  icon: Icon, options, error, ...props
}: {
  icon: ElementType
  options: string[]
  error?: boolean
} & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} cursor-pointer appearance-none pr-7 disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <option value="" className="bg-[#10131A] text-slate-400" />
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

// Read-only box that looks like an input (used for the system generated values)
function ReadOnlyBox({
  icon: Icon, children,
}: { icon: ElementType; children: ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <div className={`${inputCls(true)} flex min-h-8 items-center truncate`}>{children}</div>
    </div>
  )
}

// File picker that looks like an input (shows the file name after selecting)
// Fixed height so the field does not collapse when it is empty
function FileInput({
  file, onChange,
}: {
  file: File | null
  onChange: (file: File | null) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept=".pdf,.doc,.docx"
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <div className="relative">
        <Paperclip className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={`${inputCls(true)} flex h-8.5 cursor-pointer items-center py-0 text-left hover:border-[#6C63FF]/60`}
        >
          <span className="block min-w-0 flex-1 truncate">{file ? file.name : ''}</span>
        </button>
      </div>
    </>
  )
}

// Section heading with a small icon (sections after the first get a divider line)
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

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddNewVendorModal({
  open, onClose, onSave, nextVendorId = 'VID-006',
}: {
  open: boolean
  onClose: () => void
  // Called with the form data when the form is submitted
  onSave?: (data: NewVendorPayload) => void
  // System-generated vendor id shown in the form (comes from the API later)
  nextVendorId?: string
}) {
  return (
    <AnimatePresence>
      {open && <Body nextVendorId={nextVendorId} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, nextVendorId,
}: {
  onClose: () => void
  onSave?: (data: NewVendorPayload) => void
  nextVendorId: string
}) {
  const [v, setV] = useState<Vals>(INITIAL)
  const [agreementDoc, setAgreementDoc] = useState<File | null>(null)
  const [amcEnabled, setAmcEnabled] = useState(false) // AMC toggle
  const [amcDoc, setAmcDoc] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({}) // error message per field

  // Contract status follows the contract end date
  const contractStatus = useMemo(() => deriveContractStatus(v.contractEnd), [v.contractEnd])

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

  // Binds a field: updates the value and clears its error
  const bind = (k: keyof Vals) => ({
    value: v[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Basic validation
  function validate() {
    const err: Record<string, string> = {}

    if (!v.name.trim()) err.name = 'Vendor name is required'
    if (!v.category) err.category = 'Select a service category'
    if (!v.mobile.trim()) err.mobile = 'Mobile number is required'
    else if (digits(v.mobile).length < 10) err.mobile = 'Enter a valid mobile number'
    if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) err.email = 'Enter a valid email'
    if (!v.contractStart) err.contractStart = 'Contract start date is required'
    if (!v.contractEnd) err.contractEnd = 'Contract end date is required'
    else if (v.contractStart && v.contractEnd < v.contractStart)
      err.contractEnd = 'End date must be after start date'
    if (amcEnabled && !v.amcStart) err.amcStart = 'AMC start date is required'
    // ADDED: AMC end date is required and cannot be before the AMC start date
    if (amcEnabled) {
      if (!v.amcEnd) err.amcEnd = 'AMC end date is required'
      else if (v.amcStart && v.amcEnd < v.amcStart)
        err.amcEnd = 'End date must be after start date'
    }

    setErrors(err)
    return Object.keys(err).length === 0
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return // stop here when there are errors
    // TODO: call the API here
    onSave?.({
      vendorId: nextVendorId,
      ...v,
      name: v.name.trim(),
      email: v.email.trim(),
      address: v.address.trim(),
      gstin: v.gstin.trim().toUpperCase(),
      pan: v.pan.trim().toUpperCase(),
      contractStatus: contractStatus.label,
      agreementDoc,
      amcEnabled,
      // AMC values are sent only when the AMC toggle is on
      amcStart: amcEnabled ? v.amcStart : '',
      amcEnd: amcEnabled ? v.amcEnd : '', // ADDED
      amcDoc: amcEnabled ? amcDoc : null,
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop, drawer slides in from the right. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      // Gap only on top and bottom (and a small left gap on phones), none on the right
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-2 pl-2 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
      {/* Drawer: full width on mobile, max-w-md from sm screens (same as resident drawer) */}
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
        <div className="flex shrink-0 items-start justify-between gap-3 p-3 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Store className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">Add Vendor</h2>
              <p className="text-[10px] text-slate-400">Register a service provider with compliance, contact, and optional AMC details.</p>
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

        {/* Body (scrollbar hidden) */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 text-white sm:px-4 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5">
            {/* Section 1: Vendor Information */}
            <SectionHead
              first
              icon={ClipboardList}
              title="Vendor Information"
              sub="Register a service provider"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Vendor Name" error={errors.name} className="sm:col-span-2">
                <IconInput icon={Store} {...bind('name')} error={!!errors.name} />
              </Field>

              <Field label="Service Category" error={errors.category}>
                <IconSelect
                  icon={Tag}
                  {...bind('category')}
                  options={SERVICE_CATEGORIES}
                  error={!!errors.category}
                />
              </Field>

              {/* Read-only id generated by the system */}
              <Field label="Vendor ID">
                <ReadOnlyBox icon={Hash}>
                  <span className="text-slate-300">{nextVendorId}</span>
                </ReadOnlyBox>
              </Field>

              <Field label="Mobile Number" error={errors.mobile}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  inputMode="numeric"
                  {...bind('mobile')}
                  error={!!errors.mobile}
                />
              </Field>

              <Field label="Email" error={errors.email}>
                <IconInput icon={Mail} type="email" {...bind('email')} error={!!errors.email} />
              </Field>

              <Field label="Office Address" className="sm:col-span-2">
                <IconTextArea icon={MapPin} {...bind('address')} />
              </Field>
            </div>

            {/* Section 2: Business & Compliance Details */}
            <SectionHead
              icon={Briefcase}
              title="Business & Compliance Details"
              sub="Business type, GST and PAN"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Business Type">
                <IconSelect icon={Briefcase} {...bind('businessType')} options={BUSINESS_TYPES} />
              </Field>

              <Field label="GST Registration Status">
                <IconSelect icon={BadgeCheck} {...bind('gstStatus')} options={GST_STATUSES} />
              </Field>

              <Field label="GSTIN">
                <IconInput icon={FileText} {...bind('gstin')} />
              </Field>

              <Field label="PAN Number">
                <IconInput icon={CreditCard} {...bind('pan')} />
              </Field>
            </div>

            {/* Section 3: Contract Information */}
            <SectionHead
              icon={ScrollText}
              title="Contract Information"
              sub="Contract dates and agreement"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Contract Start Date" error={errors.contractStart}>
                <DateInput {...bind('contractStart')} error={!!errors.contractStart} />
              </Field>

              <Field label="Contract End Date" error={errors.contractEnd}>
                <DateInput
                  {...bind('contractEnd')}
                  min={v.contractStart}
                  error={!!errors.contractEnd}
                />
              </Field>

              {/* Read-only status that follows the dates */}
              <Field label="Contract Status">
                <ReadOnlyBox icon={ShieldCheck}>
                  <span className={contractStatus.cls}>{contractStatus.label}</span>
                </ReadOnlyBox>
              </Field>

              <Field label="Upload Agreement Document">
                <FileInput file={agreementDoc} onChange={setAgreementDoc} />
              </Field>
            </div>

            {/* Section 4: AMC Information (fields show only when the toggle is on) */}
            <SectionHead
              icon={Wrench}
              title="AMC Information"
              sub="Annual Maintenance Contract"
            />

            <div className="rounded-md border border-dashed border-[#272D39] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-white">AMC Information</p>
                  <p className="mt-0.5 text-[9px] text-slate-400">
                    Enable only if this vendor holds an Annual Maintenance Contract
                  </p>
                </div>
                {/* Toggle switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={amcEnabled}
                  aria-label="Enable AMC"
                  onClick={() => setAmcEnabled((o) => !o)}
                  className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                    amcEnabled ? 'bg-linear-to-r from-[#6C63FF] to-[#4DA3FF]' : 'bg-[#272D39]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                      amcEnabled ? 'left-4.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {amcEnabled && (
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-dashed border-[#272D39] pt-3 sm:grid-cols-2">
                  <Field label="AMC Start Date" error={errors.amcStart}>
                    <DateInput {...bind('amcStart')} error={!!errors.amcStart} />
                  </Field>

                  {/* ADDED: AMC End Date (cannot be before the AMC start date) */}
                  <Field label="AMC End Date" error={errors.amcEnd}>
                    <DateInput
                      {...bind('amcEnd')}
                      min={v.amcStart}
                      error={!!errors.amcEnd}
                    />
                  </Field>

                  {/* CHANGED: document field takes the full width (like the Figma design) */}
                  <Field label="AMC Document" className="sm:col-span-2">
                    <FileInput file={amcDoc} onChange={setAmcDoc} />
                  </Field>
                </div>
              )}
            </div>

            {/* Section 5: Performance Information (read-only note) */}
            <SectionHead
              icon={Star}
              title="Performance Information"
              sub="Rating and evaluation notes"
            />

            <div className="flex items-start gap-2 rounded-md border border-[#272D39] bg-[#0B0E14] p-3">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white">
                  Evaluation-driven rating unavailable at registration
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  Performance ratings and notes are generated exclusively from recorded post-onboarding
                  vendor evaluations and cannot be arbitrarily assigned during registration.
                </p>
              </div>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer: buttons share the full width on phones, sit on the right on larger screens */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-md border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 sm:flex-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 sm:flex-none"
          >
            <Save className="h-3 w-3" />
            Save Vendor
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}