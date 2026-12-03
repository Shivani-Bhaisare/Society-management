"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, CalendarDays } from "lucide-react";
import type { Booking } from "@/Components/AmenityBookings";

/* ---------- Data (replace with API data later) ---------- */

// Location of each amenity
const LOCATIONS: Record<string, string> = {
  "Community Hall": "Tower C, Ground Floor",
  Clubhouse: "Central Plaza · Ground Floor",
  "Swimming Pool": "Podium Level, Tower B",
};

// Sample values from the design
const SAMPLE = {
  requestedOn: "22 Nov 2026, 10:10 AM",
  transactionId: "TXN89405",
  method: "Cash / Cheque",
  paymentDate: "20 Nov 2026, 11:39 AM",
  approvedOn: "18 Nov 2026, 10:11 AM",
};

// "20-Nov-26" -> "20 Nov 2026"
const longDate = (date: string) => {
  const [d, m, y] = date.split("-");
  return `${d} ${m} 20${y}`;
};

/* ---------- Styles (same as the other drawers) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Text color for payment and status values
const TONE: Record<string, string> = {
  Paid: "text-emerald-400",
  Approved: "text-emerald-400",
  Pending: "text-amber-400",
  Rejected: "text-red-400",
  Cancelled: "text-red-400",
};

type RowData = { label: string; value: string; tone?: string };

// Section title with the blue bar + a card of "label ........ value" rows
function Section({ title, rows }: { title: string; rows: RowData[] }) {
  return (
    <section>
      <h3 className="mb-2 border-l-2 border-blue-500 pl-2 text-xs font-bold sm:text-sm">{title}</h3>
      <dl className="divide-y divide-[#272D39] rounded-xl border border-[#272D39] bg-[#0B0E14] px-3">
        {rows.map(({ label, value, tone = "text-white" }) => (
          <div key={label} className="flex items-start justify-between gap-3 py-2.5 text-[11px] sm:text-xs">
            <dt className="shrink-0 text-slate-400">{label}</dt>
            <dd className={`min-w-0 wrap-break-word text-right font-semibold ${tone}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewBookingDetailsModal({
  booking,
  onClose,
  onCancelBooking,
}: {
  booking: Booking | null; // null = modal closed
  onClose: () => void;
  onCancelBooking: (id: number) => void;
}) {
  return (
    <AnimatePresence>
      {booking && (
        <Body key={booking.id} booking={booking} onClose={onClose} onCancelBooking={onCancelBooking} />
      )}
    </AnimatePresence>
  );
}

function Body({
  booking,
  onClose,
  onCancelBooking,
}: {
  booking: Booking;
  onClose: () => void;
  onCancelBooking: (id: number) => void;
}) {
  const closed = booking.status === "Cancelled" || booking.status === "Rejected";

  // Lock background page scroll while the modal is open + close on Esc
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const details: RowData[] = [
    { label: "Booking date", value: longDate(booking.date) },
    { label: "Time slot", value: booking.slot },
    { label: "Location", value: LOCATIONS[booking.amenity] ?? "-" },
    { label: "Payment", value: booking.payment, tone: TONE[booking.payment] },
    { label: "Status", value: booking.status, tone: TONE[booking.status] },
    { label: "Guests", value: String(booking.guests) },
    { label: "Amount", value: booking.amount },
    { label: "Requested on", value: SAMPLE.requestedOn },
  ];

  // Payment details (sample values from the design)
  const payment: RowData[] = [
    { label: "Transaction ID", value: SAMPLE.transactionId, tone: "text-amber-400" },
    { label: "Method", value: SAMPLE.method },
    { label: "Payment date", value: SAMPLE.paymentDate },
  ];

  // Full timeline as in the design; the last step changes if the booking is closed
  const lastStep =
    booking.status === "Cancelled"
      ? { title: "Booking cancelled by admin", time: "" }
      : booking.status === "Rejected"
        ? { title: "Rejected by admin", time: "" }
        : { title: "Approved by admin", time: SAMPLE.approvedOn };

  const activity = [
    { title: "Booking requested by resident", time: SAMPLE.requestedOn },
    { title: "Payment recorded at society office", time: SAMPLE.paymentDate },
    lastStep,
  ];

  const cancelBooking = () => {
    if (!window.confirm(`Cancel the booking of ${booking.resident}?`)) return;
    onCancelBooking(booking.id);
    onClose();
  };

  return createPortal(
    // Dark backdrop (fades in 0.25s). Content is centered. Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-0 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full screen on mobile, centered max-w-md card from sm screens. Fades and scales in */}
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <CalendarDays className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">{booking.amenity}</h2>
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
        <div className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3.5 sm:p-4 lg:p-5 ${noScrollbar}`}>
          <Section title="Details" rows={details} />
          <Section title="Payment" rows={payment} />

          {/* Activity timeline */}
          <section>
            <h3 className="mb-2 border-l-2 border-blue-500 pl-2 text-xs font-bold sm:text-sm">Activity</h3>
            <ol className="rounded-xl border border-[#272D39] bg-[#0B0E14] p-3">
              {activity.map(({ title, time }) => (
                <li key={title} className="relative pb-3 pl-5 last:pb-0">
                  {/* Dot and dashed line */}
                  <span className="absolute left-0 top-1 h-2 w-2 rounded-full bg-blue-500" />
                  <span className="absolute bottom-0 left-[3.5px] top-4 border-l border-dashed border-slate-600" />
                  <p className="text-[11px] font-semibold sm:text-xs">{title}</p>
                  {time && <p className="mt-0.5 text-[10px] text-slate-400">{time}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center rounded-lg border border-[#272D39] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/5 active:scale-95"
          >
            Close
          </button>
          <button
            type="button"
            onClick={cancelBooking}
            disabled={closed}
            className="flex cursor-pointer items-center justify-center rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancel Booking
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}