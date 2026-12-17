// File: AddEmergencyContactModal.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, PhoneCall, Phone, Trash2, UserCheck, UserX, UserPlus, User, Briefcase,
} from 'lucide-react'
import {
  emergencyContactSchema,
  normalizeEmergencyPhone,
} from '@/lib/validations/emergencyContact.schema'

// Types

export type EmergencyContact = {
  id: number
  name: string
  role: string
  phone: string
  available: boolean
}

// Default list shown in the drawer (replace with API data later)
const DEFAULT_CONTACTS: EmergencyContact[] = [
  { id: 1, name: 'Vikram Rao', role: 'Society Emergency Coordinator', phone: '+91 25689 5555', available: true },
  { id: 2, name: 'Suresh Patil', role: 'Security Supervisor', phone: '+91 25689 5556', available: true },
  { id: 3, name: 'Ambulance Service', role: 'Partner Hospital', phone: '108', available: true },
  { id: 4, name: 'Deepak Nair', role: 'Maintenance Supervisor', phone: '+91 25689 5557', available: true },
  { id: 5, name: 'Fire Department', role: 'Fire Service (Local Station)', phone: '101', available: true },
]

// Form value types
type ContactValues = {
  name: string
  role: string
  phone: string
}

// All inputs start blank
const INITIAL: ContactValues = { name: '', role: '', phone: '' }

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF / #4DA3FF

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

// Section heading with the blue accent bar on the left
function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3 border-l-2 border-[#4DA3FF] pl-2.5">
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
      {sub && <p className="text-[9px] text-slate-400 sm:text-[11px]">{sub}</p>}
    </div>
  )
}

// Drawer wrapper (handles open / close animation)

export default function AddEmergencyContactModal({
  open, onClose, contacts = DEFAULT_CONTACTS, onChange,
}: {
  open: boolean
  onClose: () => void
  contacts?: EmergencyContact[]
  onChange?: (contacts: EmergencyContact[]) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} initial={contacts} onChange={onChange} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, initial, onChange,
}: {
  onClose: () => void
  initial: EmergencyContact[]
  onChange?: (contacts: EmergencyContact[]) => void
}) {
  const [list, setList] = useState<EmergencyContact[]>(initial)
  const [v, setV] = useState<ContactValues>(INITIAL)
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

  // Update the list and tell the parent about the change
  const update = (next: EmergencyContact[]) => {
    setList(next)
    onChange?.(next)
  }

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof ContactValues) => ({
    value: v[k] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value
      setV((p) => ({ ...p, [k]: val }))
      setErrors((p) => ({ ...p, [k]: '' }))
    },
  })

  // Switch a contact between available and unavailable
  const toggle = (id: number) =>
    update(list.map((c) => (c.id === id ? { ...c, available: !c.available } : c)))

  // Remove a contact from the list
  const remove = (id: number) => update(list.filter((c) => c.id !== id))

  // Validate the form using the zod schema (+ duplicate phone check against the list)
  function validate() {
    const err: Record<string, string> = {}

    const result = emergencyContactSchema.safeParse(v)
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (key && !err[key]) err[key] = issue.message
      }
    }

    // Same phone number should not be added twice
    if (!err.phone) {
      const newPhone = normalizeEmergencyPhone(v.phone)
      const exists = list.some(
        (c) => normalizeEmergencyPhone(c.phone) === newPhone,
      )
      if (exists) err.phone = 'This phone number is already in the list'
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

  // Add the new contact to the top of the list and clear the form
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    if (!validate()) return
    // TODO: add API call here
    update([
      {
        id: Date.now(),
        name: v.name.trim(),
        role: v.role.trim(),
        phone: v.phone.trim(),
        available: true,
      },
      ...list,
    ])
    setV(INITIAL)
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
              <PhoneCall className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Manage emergency contacts</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Toggle availability, add or remove contacts.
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
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          {/* Contacts list */}
          <div className="rounded-xl border border-[#272D39] p-2.5 sm:p-3">
            <div className="flex flex-col gap-2">
              {list.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2"
                >
                  {/* Icon + name + role / phone */}
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6C63FF]/20 text-[#A29CFF]">
                      <Phone className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{c.name}</p>
                      <p className="truncate text-[9px] text-slate-400 sm:text-[10px]">
                        {c.role ? `${c.role} · ${c.phone}` : c.phone}
                      </p>
                    </div>
                  </div>

                  {/* Actions: toggle availability + delete */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggle(c.id)}
                      aria-label={c.available ? 'Mark as unavailable' : 'Mark as available'}
                      title={c.available ? 'Available' : 'Unavailable'}
                      className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition-colors sm:h-7 sm:w-7 ${
                        c.available
                          ? 'border-[#4DA3FF]/40 bg-[#4DA3FF]/15 text-[#4DA3FF] hover:bg-[#4DA3FF]/25'
                          : 'border-slate-500/30 bg-slate-500/10 text-slate-400 hover:bg-slate-500/20'
                      }`}
                    >
                      {c.available ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      aria-label="Delete contact"
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-red-500/30 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20 sm:h-7 sm:w-7"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}

              {list.length === 0 && (
                <p className="py-6 text-center text-[11px] text-slate-500">No contacts added</p>
              )}
            </div>
          </div>

          {/* Add contact form (all inputs blank) */}
          <div className="mt-4">
            <SectionHead title="Add Contact" />
            <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
              {/* Name + Role / Organization */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Name" error={errors.name}>
                  <IconInput
                    icon={User}
                    {...bind('name')}
                    error={!!errors.name}
                  />
                </Field>
                <Field label="Role / Organization" error={errors.role}>
                  <IconInput
                    icon={Briefcase}
                    {...bind('role')}
                    error={!!errors.role}
                  />
                </Field>
              </div>

              {/* Phone number: half width on larger screens */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Phone Number" error={errors.phone}>
                  <IconInput
                    icon={Phone}
                    type="tel"
                    {...bind('phone')}
                    error={!!errors.phone}
                  />
                </Field>
              </div>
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
            <UserPlus className="h-3 w-3" /> Add Contact
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  )
}