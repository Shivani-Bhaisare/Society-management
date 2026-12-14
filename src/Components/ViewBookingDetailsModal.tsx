"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, CalendarDays, Check } from "lucide-react";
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
  onApproveBooking,
}: {
  booking: Booking | null; // null = modal closed
  onClose: () => void;
  // CHANGED: called with the booking id when "Approve Booking" is confirmed in the popup
  onApproveBooking?: (id: number) => void;
  // Old prop, kept so the parent does not break (not used anymore)
  onCancelBooking?: (id: number) => void;
}) {
  return (
    <AnimatePresence>
      {booking && (
        <Body key={booking.id} booking={booking} onClose={onClose} onApproveBooking={onApproveBooking} />
      )}
    </AnimatePresence>
  );
}

function Body({
  booking,
  onClose,
  onApproveBooking,
}: {
  booking: Booking;
  onClose: () => void;
  onApproveBooking?: (id: number) => void;
}) {
  // "Approved" button is disabled when the booking is already approved, cancelled or rejected
  const closed =
    booking.status === "Cancelled" ||
    booking.status === "Rejected" ||
    String(booking.status) === "Approved";

  // ADDED: open / close state of the "Approve This Booking?" popup
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Lock background page scroll while the modal is open
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, []);

  // Esc closes the popup first, then the modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (confirmOpen) setConfirmOpen(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, confirmOpen]);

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

  // ADDED: "Approve Booking" inside the popup -> approve the booking and close everything
  const approveBooking = () => {
    onApproveBooking?.(booking.id);
    setConfirmOpen(false);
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
            // CHANGED: opens the "Approve This Booking?" popup
            onClick={() => setConfirmOpen(true)}
            disabled={closed}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:py-1.5 sm:text-xs"
          >
            <Check className="h-3 w-3" />
            Approved
          </button>
        </div>
      </motion.div>

      {/* ADDED: "Approve This Booking?" popup (Go Back = close popup, Approve Booking = approve) */}
      <AnimatePresence>
        {confirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              e.stopPropagation();
              setConfirmOpen(false);
            }}
            className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-3 sm:p-5"
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#272D39] bg-[#10131A] p-4 text-white shadow-2xl sm:p-5"
            >
              <h3 className="text-sm font-bold sm:text-base">Approve This Booking?</h3>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-300 sm:text-xs">
                {booking.amenity} · {booking.resident} ({booking.flat}) · {longDate(booking.date)}, {booking.slot} ·{" "}
                {booking.amount}. The slot will be reserved and the resident notified.
              </p>

              {/* Popup buttons (same size as the footer buttons) */}
              <div className="mt-4 flex flex-col-reverse items-stretch justify-end gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:py-1.5 sm:text-xs"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={approveBooking}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5 sm:text-xs"
                >
                  <Check className="h-3 w-3" />
                  Approve Booking
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}