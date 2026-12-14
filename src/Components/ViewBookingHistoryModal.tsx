'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, History, ClipboardList, CreditCard, Activity, XCircle } from 'lucide-react'

// Types

export type BookingActivity = {
  title: string
  time: string
}

export type BookingHistoryDetails = {
  amenity: string
  resident: string
  flat: string
  bookingDate: string
  timeSlot: string
  location: string
  guests: number
  status: string
  amount: string
  requestedOn: string
  transactionId: string
  method: string
  paymentDate: string
  activity: BookingActivity[]
}

// Sample data from the Figma design (replace with API data later)
export const SAMPLE_BOOKING_HISTORY: BookingHistoryDetails = {
  amenity: 'Swimming Pool',
  resident: 'Ananya Bose',
  flat: 'C-401',
  bookingDate: '20 Nov 2026',
  timeSlot: '5:00 PM – 10:00 PM',
  location: 'Podium Level, Tower B',
  guests: 40,
  status: 'Completed',
  amount: 'Paid',
  requestedOn: '22 Nov 2026, 10:10 AM',
  transactionId: 'TXN88258',
  method: 'UPI',
  paymentDate: '20 Nov 2026, 10:32 AM',
  activity: [
    { title: 'Booking requested by resident', time: '22 Nov 2026, 10:10 AM' },
    { title: 'Payment received via UPI', time: '20 Nov 2026, 10:32 AM' },
    { title: 'Approved by admin', time: '21 Nov 2026, 10:32 AM' },
  ],
}

// Styles
// bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const noScrollbar =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'

const BOX = 'rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5'

// Section heading (icon + title)
function SectionHead({
  icon: Icon, title, className = '',
}: {
  icon: React.ElementType
  title: string
  className?: string
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="min-w-0 text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  )
}

// One "label ........ value" row inside a card
function Row({
  label, value, valueCls = 'text-white',
}: {
  label: string
  value: string
  valueCls?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className={`min-w-0 break-words text-right text-[11px] font-semibold sm:text-xs ${valueCls}`}>
        {value}
      </span>
    </div>
  )
}

// Modal wrapper (handles open / close animation)

type Props = {
  open: boolean
  onClose: () => void
  booking?: BookingHistoryDetails
  onCancelBooking?: () => void
}

export default function ViewBookingHistoryModal({
  open,
  onClose,
  booking = SAMPLE_BOOKING_HISTORY,
  onCancelBooking,
}: Props) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} booking={booking} onCancelBooking={onCancelBooking} />}
    </AnimatePresence>
  )
}

function Body({
  onClose, booking, onCancelBooking,
}: {
  onClose: () => void
  booking: BookingHistoryDetails
  onCancelBooking?: () => void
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

  const cancelBooking = () => {
    // TODO: add the cancel booking API call here
    onCancelBooking?.()
    onClose()
  }

  return createPortal(
    // Dark backdrop with the modal centered on screen. Click outside closes the modal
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
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <History className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">{booking.amenity}</h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {booking.resident} · Flat {booking.flat}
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: details */}
            <SectionHead icon={ClipboardList} title="Details" />
            <div className={BOX}>
              <Row label="Booking date" value={booking.bookingDate} valueCls="text-amber-400" />
              <Row label="Time slot" value={booking.timeSlot} />
              <Row label="Location" value={booking.location} />
              <Row label="Guests" value={String(booking.guests)} />
              <Row label="Status" value={booking.status} valueCls="text-blue-500" />
              <Row label="Amount" value={booking.amount} valueCls="text-emerald-500" />
              <Row label="Requested on" value={booking.requestedOn} />
            </div>

            {/* Section: payment */}
            <SectionHead icon={CreditCard} title="Payment" className="mt-5 border-t border-[#272D39] pt-4" />
            <div className={BOX}>
              <Row label="Transaction ID" value={booking.transactionId} valueCls="text-amber-400" />
              <Row label="Method" value={booking.method} />
              <Row label="Payment date" value={booking.paymentDate} />
            </div>

            {/* Section: activity timeline */}
            <SectionHead icon={Activity} title="Activity" className="mt-5 border-t border-[#272D39] pt-4" />
            <ol className={BOX}>
              {booking.activity.map((a, i) => (
                <li key={`${a.title}-${i}`} className="relative pb-3 pl-5 last:pb-0">
                  {/* Dot and dashed connector line */}
                  <span className="absolute left-0 top-1 h-2 w-2 rounded-full bg-blue-500" />
                  {i < booking.activity.length - 1 && (
                    <span className="absolute bottom-0 left-[3.5px] top-4 border-l border-dashed border-slate-600" />
                  )}
                  <p className="text-[11px] font-semibold sm:text-xs">{a.title}</p>
                  <p className="mt-0.5 text-[9px] text-slate-400 sm:text-[10px]">{a.time}</p>
                </li>
              ))}

              {booking.activity.length === 0 && (
                <li className="text-center text-[10px] text-slate-500 sm:text-[11px]">No activity yet</li>
              )}
            </ol>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same size as ViewPaymentDetailsModal):
            stacked on mobile, side by side from sm screens */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={cancelBooking}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            <XCircle className="h-3 w-3" />
            Cancel Booking
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}