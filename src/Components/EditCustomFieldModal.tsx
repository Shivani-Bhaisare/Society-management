'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, ChevronDown, Save, Settings2, ShieldCheck, SlidersHorizontal, ClipboardList, Type,
  Building2, Layers, Hash, CalendarDays, CalendarClock, ListChecks, ToggleLeft, AlignLeft,
  TextCursorInput, Ruler,
} from 'lucide-react'

/* ---------- Types and config ---------- */

// Custom field data that comes from the clicked table row
export type EditableCustomField = {
  id: number
  name: string // field label
  key: string // field key (alternate_contact_number)
  fieldType: string // "Text", "Number", "Dropdown", "Date", "Yes / No"
  entity: string // record type (Society, Unit / Flat ...)
  required: boolean
  active: boolean
  updatedOn: string
  placeholder?: string // Text / Number config
  maxLength?: number // Text config
  minValue?: number // Number config
  maxValue?: number // Number config
  options?: string[] // Dropdown config
  minDate?: string // Date config ("YYYY-MM-DD")
  maxDate?: string // Date config ("YYYY-MM-DD")
  defaultValue?: string // Yes / No config ("Yes", "No" or "")
  helpText?: string
}

// Field types shown in the dropdown (replace with API data later)
const FIELD_TYPES = ['Text', 'Number', 'Dropdown', 'Date', 'Yes / No']

const MAX_HELP = 250

// Today as "04-Dec-2026" (same format as the table dates)
const formatDate = () =>
  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Small UI helpers (same as EditDocumentModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 pl-8 pr-2.5 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? 'border-red-500/60' : 'border-[#272D39]'
  }`

const ICON_CLS = 'pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500'

// Label + input + error text wrapper
function Field({
  label, required, error, children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400">
        {label}
        
      </label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  )
}

// Section heading (small icon box + title), divider above every section except the first
function SectionHead({
  icon: Icon, title, first,
}: {
  icon: React.ElementType
  title: string
  first?: boolean
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${first ? '' : 'mt-5 border-t border-[#272D39] pt-4'}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold">{title}</h3>
    </div>
  )
}

// Select with a left icon and a chevron on the right
function SelectBox({
  icon: Icon, value, onChange, placeholder, options, error,
}: {
  icon: React.ElementType
  value: string
  onChange: (v: string) => void
  placeholder: string
  options: string[]
  error?: string
}) {
  return (
    <div className="relative">
      <Icon className={ICON_CLS} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-7! ${value ? '' : 'text-slate-500!'}`}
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

// Toggle switch (white when off, blue when on)
function Toggle({
  checked, onChange, label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-4.5 w-8 shrink-0 cursor-pointer rounded-full transition-colors ${
        checked ? 'bg-[#155DFC]' : 'bg-white'
      }`}
    >
      <span
        className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
          checked ? 'left-4 bg-white' : 'left-0.5 bg-slate-800'
        }`}
      />
    </button>
  )
}

// Dashed row used in "Field Rules" (icon + title + hint + Yes/No toggle)
function RuleRow({
  icon: Icon, title, hint, checked, onChange,
}: {
  icon: React.ElementType
  title: string
  hint: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] p-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-white">{title}</p>
        <p className="text-[9px] text-slate-500">{hint}</p>
      </div>
      <span className="text-[10px] font-semibold text-slate-300">{checked ? 'Yes' : 'No'}</span>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  )
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditCustomFieldModal({
  field,
  onClose,
  onSave,
}: {
  field: EditableCustomField | null // the modal is open while a field is selected
  lockedRecords?: number // kept so the parent page does not break (no longer used)
  onClose: () => void
  onSave?: (data: EditableCustomField) => void
}) {
  return (
    <AnimatePresence>
      {field && <Body key={field.id} field={field} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  )
}

function Body({
  field, onClose, onSave,
}: {
  field: EditableCustomField
  onClose: () => void
  onSave?: (data: EditableCustomField) => void
}) {
  // Inputs start with the saved values of the selected field
  const [name, setName] = useState(field.name)
  const [fieldType, setFieldType] = useState(field.fieldType)
  const [placeholder, setPlaceholder] = useState(field.placeholder ?? '')
  const [maxLength, setMaxLength] = useState(field.maxLength !== undefined ? String(field.maxLength) : '')
  const [minValue, setMinValue] = useState(field.minValue !== undefined ? String(field.minValue) : '')
  const [maxValue, setMaxValue] = useState(field.maxValue !== undefined ? String(field.maxValue) : '')
  const [options, setOptions] = useState((field.options ?? []).join('\n')) // one option per line
  const [minDate, setMinDate] = useState(field.minDate ?? '')
  const [maxDate, setMaxDate] = useState(field.maxDate ?? '')
  const [defaultValue, setDefaultValue] = useState(field.defaultValue ?? '')
  const [required, setRequired] = useState(field.required)
  const [active, setActive] = useState(field.active)
  const [helpText, setHelpText] = useState(field.helpText ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Keep the current type in the list even if it is not in the options
  const typeOptions = Array.from(new Set([...FIELD_TYPES, field.fieldType])).filter(Boolean)

  // Which config inputs to show for the selected field type
  const isText = fieldType === 'Text'
  const isNumber = fieldType === 'Number'
  const isDropdown = fieldType === 'Dropdown'
  const isDate = fieldType === 'Date'
  const isYesNo = fieldType === 'Yes / No'
  const hasConfig = isText || isNumber || isDropdown || isDate || isYesNo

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

  // Field label is needed. Config inputs are checked for the selected field type only
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (!name.trim()) err.name = 'Field label is required'
    if (!fieldType) err.fieldType = 'Select a field type'

    const badNumber = (x: string) => x !== '' && Number.isNaN(Number(x))
    if (isText && maxLength !== '' && (badNumber(maxLength) || Number(maxLength) <= 0)) {
      err.maxLength = 'Enter a valid length'
    }
    if (isNumber) {
      if (badNumber(minValue)) err.minValue = 'Enter a valid number'
      if (badNumber(maxValue)) err.maxValue = 'Enter a valid number'
      if (!err.minValue && !err.maxValue && minValue !== '' && maxValue !== '' && Number(minValue) > Number(maxValue)) {
        err.maxValue = 'Max cannot be less than min'
      }
    }
    const optionList = options.split('\n').map((o) => o.trim()).filter(Boolean)
    if (isDropdown && optionList.length === 0) err.options = 'Add at least one option'
    if (isDate && minDate && maxDate && maxDate < minDate) err.maxDate = 'Max date cannot be before min date'

    setErrors(err)
    if (Object.values(err).some(Boolean)) return

    // TODO: add the API call here
    onSave?.({
      ...field, // entity and key stay the same
      name: name.trim(),
      fieldType,
      required,
      active,
      helpText: helpText.trim(),
      updatedOn: formatDate(),
      ...(isText && {
        placeholder: placeholder.trim(),
        maxLength: maxLength ? Number(maxLength) : undefined,
      }),
      ...(isNumber && {
        placeholder: placeholder.trim(),
        minValue: minValue ? Number(minValue) : undefined,
        maxValue: maxValue ? Number(maxValue) : undefined,
      }),
      ...(isDropdown && { options: optionList }),
      ...(isDate && { minDate, maxDate }),
      ...(isYesNo && { defaultValue }),
    })
    onClose()
  }

  // Section title for the selected field type
  const configTitle = `${fieldType} Configuration`

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      // Form is centered on every screen size
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <SlidersHorizontal className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Edit Custom Field</h2>
              <p className="text-[10px] text-slate-400">
                Update this field&apos;s settings. Existing saved values are always preserved.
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
            {/* Section: Field Information */}
            <SectionHead icon={ClipboardList} title="Field Information" first />
            <div className="flex flex-col gap-3">
              <Field label="Field Label" required error={errors.name}>
                <div className="relative">
                  <Type className={ICON_CLS} />
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      clearError('name')
                    }}
                    placeholder="Enter Field Label"
                    className={inputCls(errors.name)}
                  />
                </div>
              </Field>

              {/* Entity type and field type: 1 column on mobile, 2 from small screens */}
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <Field label="Entity Type" required>
                  <div className="relative">
                    <Building2 className={ICON_CLS} />
                    <input
                      readOnly
                      tabIndex={-1}
                      value={field.entity}
                      className={`${inputCls()} cursor-not-allowed opacity-80`}
                    />
                  </div>
                </Field>
                <Field label="Field Type" required error={errors.fieldType}>
                  <SelectBox
                    icon={Layers}
                    value={fieldType}
                    onChange={(v) => {
                      setFieldType(v)
                      // Old config errors do not apply to the new type
                      setErrors({})
                    }}
                    placeholder="Select Field Type"
                    options={typeOptions}
                    error={errors.fieldType}
                  />
                </Field>
              </div>
            </div>

            {/* Section: Config (inputs change with the selected field type) */}
            {hasConfig && <SectionHead icon={SlidersHorizontal} title={configTitle} />}

            {/* Text: placeholder + maximum length */}
            {isText && (
              <div className="flex flex-col gap-3">
                <Field label="Placeholder Text">
                  <div className="relative">
                    <TextCursorInput className={ICON_CLS} />
                    <input
                      value={placeholder}
                      onChange={(e) => setPlaceholder(e.target.value)}
                      placeholder="e.g. +91 1258792868"
                      className={inputCls()}
                    />
                  </div>
                </Field>
                <Field label="Maximum Length" error={errors.maxLength}>
                  <div className="relative">
                    <Ruler className={ICON_CLS} />
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={maxLength}
                      onChange={(e) => {
                        setMaxLength(e.target.value)
                        clearError('maxLength')
                      }}
                      placeholder="Enter Maximum Length"
                      className={`${inputCls(errors.maxLength)} scheme-dark`}
                    />
                  </div>
                </Field>
              </div>
            )}

            {/* Number: placeholder + minimum / maximum value */}
            {isNumber && (
              <div className="flex flex-col gap-3">
                <Field label="Placeholder Text">
                  <div className="relative">
                    <TextCursorInput className={ICON_CLS} />
                    <input
                      value={placeholder}
                      onChange={(e) => setPlaceholder(e.target.value)}
                      placeholder="e.g. 2015"
                      className={inputCls()}
                    />
                  </div>
                </Field>
                <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <Field label="Minimum Value" error={errors.minValue}>
                    <div className="relative">
                      <Hash className={ICON_CLS} />
                      <input
                        type="number"
                        inputMode="decimal"
                        value={minValue}
                        onChange={(e) => {
                          setMinValue(e.target.value)
                          clearError('minValue')
                          clearError('maxValue')
                        }}
                        placeholder="Enter Minimum Value"
                        className={`${inputCls(errors.minValue)} scheme-dark`}
                      />
                    </div>
                  </Field>
                  <Field label="Maximum Value" error={errors.maxValue}>
                    <div className="relative">
                      <Hash className={ICON_CLS} />
                      <input
                        type="number"
                        inputMode="decimal"
                        value={maxValue}
                        onChange={(e) => {
                          setMaxValue(e.target.value)
                          clearError('maxValue')
                        }}
                        placeholder="Enter Maximum Value"
                        className={`${inputCls(errors.maxValue)} scheme-dark`}
                      />
                    </div>
                  </Field>
                </div>
              </div>
            )}

            {/* Dropdown: options list (one per line) */}
            {isDropdown && (
              <Field label="Options (one per line)" error={errors.options}>
                <div className="relative">
                  {/* Icon stays at the top-left of the textarea */}
                  <ListChecks className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                  <textarea
                    rows={4}
                    value={options}
                    onChange={(e) => {
                      setOptions(e.target.value)
                      clearError('options')
                    }}
                    placeholder={'Option 1\nOption 2'}
                    className={`${inputCls(errors.options)} resize-none ${noScrollbar}`}
                  />
                </div>
              </Field>
            )}

            {/* Date: earliest / latest allowed date */}
            {isDate && (
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <Field label="Minimum Date">
                  <div className="relative">
                    <CalendarDays className={ICON_CLS} />
                    <input
                      type="date"
                      value={minDate}
                      onChange={(e) => {
                        setMinDate(e.target.value)
                        clearError('maxDate')
                      }}
                      className={`${inputCls()} scheme-dark ${minDate ? '' : 'text-slate-500!'}`}
                    />
                  </div>
                </Field>
                <Field label="Maximum Date" error={errors.maxDate}>
                  <div className="relative">
                    <CalendarClock className={ICON_CLS} />
                    <input
                      type="date"
                      value={maxDate}
                      min={minDate || undefined}
                      onChange={(e) => {
                        setMaxDate(e.target.value)
                        clearError('maxDate')
                      }}
                      className={`${inputCls(errors.maxDate)} scheme-dark ${maxDate ? '' : 'text-slate-500!'}`}
                    />
                  </div>
                </Field>
              </div>
            )}

            {/* Yes / No: default value */}
            {isYesNo && (
              <Field label="Default Value">
                <SelectBox
                  icon={ToggleLeft}
                  value={defaultValue}
                  onChange={setDefaultValue}
                  placeholder="No default value"
                  options={['Yes', 'No']}
                />
              </Field>
            )}

            {/* Section: Field Rules */}
            <SectionHead icon={ShieldCheck} title="Field Rules" />
            <div className="flex flex-col gap-2.5">
              <RuleRow
                icon={ShieldCheck}
                title="Required Field"
                hint="Must be filled when saving the record."
                checked={required}
                onChange={setRequired}
              />
              <RuleRow
                icon={Settings2}
                title="Field Status"
                hint="Inactive fields are hidden from new record entry."
                checked={active}
                onChange={setActive}
              />
            </div>

            {/* Section: Help Text */}
            <SectionHead icon={AlignLeft} title="Help Text" />
            <Field label="Help Text">
              <div className="relative">
                {/* Icon stays at the top-left of the textarea */}
                <AlignLeft className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 text-slate-500" />
                <textarea
                  rows={3}
                  maxLength={MAX_HELP}
                  value={helpText}
                  onChange={(e) => setHelpText(e.target.value)}
                  placeholder="Enter help text for this field"
                  className={`${inputCls()} resize-none ${noScrollbar}`}
                />
              </div>
            </Field>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <Save className="h-3 w-3" /> Save Change
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}