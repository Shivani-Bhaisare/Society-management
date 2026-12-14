'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

// Types

export type FloorDetails = {
  floorName: string
  floorNumber: string
  tower: string
  totalUnits: string
}

// Sample data, same as the Figma design (replace with API data later)
export const SAMPLE_FLOOR: FloorDetails = {
  floorName: 'BLK-D',
  floorNumber: 'Active',
  tower: 'Green Valley Residency Housing Society',
  totalUnits: 'Low - Rise - Block',
}

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

// Styles (same as ViewAmcDetailsModal)
// bg: #10131A | card bg: #0B0E14 | border: #272D39

// Section heading with the blue accent bar on the left
function SectionTitle({ title }: { title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
    </div>
  )
}

// One "label ........ value" row inside the details card
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className="min-w-0 break-words text-right text-[11px] font-semibold text-white sm:text-xs">
        {value || '-'}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

export default function ViewFloorDetailsModal({
  open,
  onClose,
  floor = SAMPLE_FLOOR,
  onEdit,
}: {
  open: boolean
  onClose: () => void
  floor?: FloorDetails
  // Called when "Edit Floors" is clicked
  onEdit?: (floor: FloorDetails) => void
}) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} floor={floor} onEdit={onEdit} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, floor, onEdit,
}: {
  onClose: () => void
  floor: FloorDetails
  onEdit?: (floor: FloorDetails) => void
}) {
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
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">Floor Details</h2>
            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              View the floor information and its linked tower or block.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body (scrollbar hidden) */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <SectionTitle title="Basic Information" />
          <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <Row label="Floor Name" value={floor.floorName} />
            <Row label="Floor Number" value={floor.floorNumber} />
            <Row label="Tower / Block" value={floor.tower} />
            <Row label="Total Units" value={floor.totalUnits} />
          </div>
        </div>

        {/* Footer (same style as AddTowerModal footer, buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Close = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Close
          </button>
          {/* Edit Floors = gradient button (same as Save in AddTowerModal) */}
          <button
            type="button"
            onClick={() => {
              onClose()
              onEdit?.(floor)
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Edit Floors
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}