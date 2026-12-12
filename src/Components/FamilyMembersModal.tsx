'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Pencil, Trash2, UserPlus, Users, UsersRound } from 'lucide-react'

/* ---------- Types and config ---------- */

export type FamilyMember = {
  id: number
  name: string
  relation: string
  image: string // path inside /public
}

// Default members (replace with API data later)
const DEFAULT_MEMBERS: FamilyMember[] = [
  { id: 1, name: 'Sunita Sharma', relation: 'Spouse', image: '/img17.png' },
  { id: 2, name: 'Aarav Sharma', relation: 'Son', image: '/img20.jpg' },
  { id: 3, name: 'Kamla Sharma', relation: 'Mother', image: '/img26.jpg' },
]

/* Hide the scrollbar (content still scrolls) */
const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

/* ---------- Modal (centered on screen) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

export default function FamilyMembersModal({
  open,
  members = DEFAULT_MEMBERS,
  onClose,
  onAdd,
  onEdit,
  onDelete,
}: {
  open: boolean // the modal is visible while this is true
  members?: FamilyMember[]
  onClose: () => void
  onAdd?: () => void
  onEdit?: (member: FamilyMember) => void
  onDelete?: (member: FamilyMember) => void
}) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          key="family-members-modal"
          initialMembers={members}
          onClose={onClose}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </AnimatePresence>
  )
}

function Body({
  initialMembers, onClose, onAdd, onEdit, onDelete,
}: {
  initialMembers: FamilyMember[]
  onClose: () => void
  onAdd?: () => void
  onEdit?: (member: FamilyMember) => void
  onDelete?: (member: FamilyMember) => void
}) {
  // Local list so a deleted member disappears right away
  const [list, setList] = useState<FamilyMember[]>(initialMembers)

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

  function handleDelete(member: FamilyMember) {
    // TODO: add the delete API call here
    setList((prev) => prev.filter((m) => m.id !== member.id))
    onDelete?.(member)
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
      {/* Centered modal (scale + fade), full width on mobile, max-w-md from sm screens */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Family Members"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Users className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Family Members</h2>
              <p className="text-[10px] text-slate-400">
                Manage household members associated with this resident and unit.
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
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <UsersRound className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-xs font-bold">Add Members</h3>
            </div>

            {/* Members list */}
            <div className="flex flex-col gap-3">
              {list.length === 0 && (
                <p className="rounded-lg border border-dashed border-[#272D39] py-6 text-center text-[11px] text-slate-500">
                  No family members added yet.
                </p>
              )}

              {list.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5"
                >
                  {/* Avatar + name + relation */}
                  <div className="flex min-w-0 items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.image}
                      alt={m.name}
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-white">{m.name}</p>
                      <p className="truncate text-[10px] text-slate-400">{m.relation}</p>
                    </div>
                  </div>

                  {/* Edit + delete buttons */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit?.(m)}
                      aria-label={`Edit ${m.name}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m)}
                      aria-label={`Delete ${m.name}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-red-500 transition-colors hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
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
            type="button"
            onClick={onAdd}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <UserPlus className="h-3 w-3" /> Add Family Member
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}