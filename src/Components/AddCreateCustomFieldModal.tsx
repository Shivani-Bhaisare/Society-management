// File: AddCreateCustomFieldModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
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
  X, ChevronDown, Plus, SlidersHorizontal, ClipboardList, Type, Layers, ListChecks,
  TextCursorInput, Ruler, ShieldCheck, BadgeCheck, CircleDot, HelpCircle, Info,
} from 'lucide-react'
import { createCustomFieldSchema } from '@/lib/validations/createCustomField.schema'

/* ---------- Config ---------- */

// TODO: fetch these from the API later
export const ENTITY_TYPES = ['Society', 'Tower / Block', 'Unit / Flat', 'Ownership', 'Resident', 'Parking']
export const FIELD_TYPES = ['Text', 'Number', 'Dropdown', 'Date', 'Yes / No']

const MAX_HELP = 250

export type CustomFieldPayload = {
  name: string // field label (e.g. "Blood Group")
  key: string // auto-generated snake_case key (e.g. "blood_group")
  entity: string
  fieldType: string
  placeholder: string
  maxLength: number | null // null = no limit
  required: boolean
  active: boolean
  helpText: string
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// "Blood Group" -> "blood_group"
const toKey = (v: string) =>
  v.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

/* ---------- Styles (same as AddAssetModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] disabled:cursor-not-allowed disabled:opacity-40 ${
    error ? 'border-red-500/60' : 'border-[#272D39]'
  } ${icon ? 'pl-8 pr-2.5' : 'px-2.5'}`

// Label + input + error message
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
    // data-invalid is used to scroll to the first error on submit
    <div className={`min-w-0 ${className}`} data-invalid={error ? 'true' : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400">
        {label} {hint && <span className="text-slate-500">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Text input with a small icon on the left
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

// Section title with an icon (first section has no top border)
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
      <div className="min-w-0 flex-1">
        <h3 className="text-xs font-bold">{title}</h3>
        <p className="text-[9px] text-slate-400">{sub}</p>
      </div>
    </div>
  )
}

// On / off switch
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
        checked ? 'border-[#6C63FF] bg-[#6C63FF]' : 'border-[#272D39] bg-[#0B0E14]'
      }`}
    >
      <span
        className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all ${
          checked ? 'left-4.5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

// Dashed box with icon, title, description and a Yes / No switch (Field Rules)
function RuleRow({
  icon: Icon, title, sub, checked, onChange,
}: {
  icon: ElementType
  title: string
  sub: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-md border border-dashed border-[#3A4152] bg-[#0B0E14] p-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/15 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-[9px] text-slate-400">{sub}</p>
      </div>
      <span className="shrink-0 text-[10px] text-slate-400">{checked ? 'Yes' : 'No'}</span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  )
}

/* ---------- Drawer ---------- */

export default function AddCreateCustomFieldModal({
  open, onClose, onSave, defaultEntity,
}: {
  open: boolean
  onClose: () => void
  onSave?: (data: CustomFieldPayload) => void
  // Optional: pre-select the entity type (e.g. the selected entity card)
  defaultEntity?: string
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} defaultEntity={defaultEntity} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, onSave, defaultEntity = '',
}: {
  onClose: () => void
  onSave?: (data: CustomFieldPayload) => void
  defaultEntity?: string
}) {
  // Field information
  const [name, setName] = useState('')
  const [entity, setEntity] = useState(defaultEntity)
  const [fieldType, setFieldType] = useState('')

  // Text configuration
  const [placeholder, setPlaceholder] = useState('')
  const [maxLength, setMaxLength] = useState('') // "" = no limit

  // Field rules
  const [required, setRequired] = useState(false)
  const [active, setActive] = useState(true)

  // Help text
  const [helpText, setHelpText] = useState('')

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

  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: '' }))

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {}

    const result = createCustomFieldSchema.safeParse({
      name,
      entity,
      fieldType,
      placeholder,
      maxLength,
      helpText,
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

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: call the API here
    onSave?.({
      name: name.trim(),
      key: toKey(name),
      entity,
      fieldType,
      placeholder: placeholder.trim(),
      maxLength: maxLength ? Number(maxLength) : null,
      required,
      active,
      helpText: helpText.trim(),
    })
    onClose()
  }

  return createPortal(
    // Dark backdrop; the drawer slides in from the right. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-3 pl-3 backdrop-blur-sm sm:py-5 sm:pl-0"
    >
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
              <SlidersHorizontal className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Create Custom Field</h2>
              <p className="text-[10px] text-slate-400">Add an additional field to an existing society record type.</p>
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
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section 1: Field Information */}
            <SectionHead first icon={ClipboardList} title="Field Information" sub="Name the field and choose where it is used" />

            <Field label="Field" error={errors.name}>
              <IconInput
                icon={Type}
                value={name}
                maxLength={60}
                onChange={(e) => { setName(e.target.value); clearErr('name') }}
                error={!!errors.name}
                placeholder="Enter Field Name"
              />
              {/* Live preview of the generated key */}
              {toKey(name) && (
                <p className="mt-1 text-[9px] text-slate-500">
                  Key: <span className="text-[#A29CFF]">{toKey(name)}</span>
                </p>
              )}
            </Field>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Entity Type" error={errors.entity}>
                <IconSelect
                  icon={Layers}
                  value={entity}
                  onChange={(e) => { setEntity(e.target.value); clearErr('entity') }}
                  error={!!errors.entity}
                  placeholder="Select entity type"
                  options={ENTITY_TYPES}
                />
              </Field>

              <Field label="Field Type" error={errors.fieldType}>
                <IconSelect
                  icon={ListChecks}
                  value={fieldType}
                  onChange={(e) => { setFieldType(e.target.value); clearErr('fieldType') }}
                  error={!!errors.fieldType}
                  placeholder="Select field type"
                  options={FIELD_TYPES}
                />
              </Field>
            </div>

            {/* Section 2: Text Configuration */}
            <SectionHead icon={TextCursorInput} title="Text Configuration" sub="Control how the input looks and how much can be typed" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Placeholder Text" hint="Optional" error={errors.placeholder}>
                <IconInput
                  icon={TextCursorInput}
                  value={placeholder}
                  maxLength={80}
                  onChange={(e) => { setPlaceholder(e.target.value); clearErr('placeholder') }}
                  error={!!errors.placeholder}
                  placeholder="Shown inside the empty input"
                />
              </Field>

              <Field label="Maximum Length" hint="Optional" error={errors.maxLength}>
                <IconInput
                  icon={Ruler}
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={maxLength}
                  onChange={(e) => { setMaxLength(e.target.value.replace(/\D/g, '')); clearErr('maxLength') }}
                  error={!!errors.maxLength}
                  placeholder="No Limit"
                />
              </Field>
            </div>

            {/* Section 3: Field Rules */}
            <SectionHead icon={ShieldCheck} title="Field Rules" sub="Decide if the field is mandatory and visible" />

            <div className="flex flex-col gap-2.5">
              <RuleRow
                icon={BadgeCheck}
                title="Required Field"
                sub="Must be filled when saving the record."
                checked={required}
                onChange={setRequired}
              />
              <RuleRow
                icon={CircleDot}
                title="Field Status"
                sub="Inactive fields are hidden from new record entry."
                checked={active}
                onChange={setActive}
              />
            </div>

            {/* Section 4: Help Text */}
            <SectionHead icon={HelpCircle} title="Help Text" sub="Guide users on what to enter in this field" />

            <Field label="Help Text" hint="Optional" error={errors.helpText}>
              <div className="relative">
                <Info className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                <textarea
                  rows={3}
                  maxLength={MAX_HELP}
                  value={helpText}
                  onChange={(e) => { setHelpText(e.target.value); clearErr('helpText') }}
                  placeholder="Explain what information should be entered"
                  className={`${inputCls(true, !!errors.helpText)} resize-none ${noScrollbar}`}
                />
              </div>
              <p className="mt-1 text-right text-[9px] text-slate-500">
                {helpText.length}/{MAX_HELP}
              </p>
            </Field>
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
            <Plus className="h-3 w-3" /> Create Field
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}