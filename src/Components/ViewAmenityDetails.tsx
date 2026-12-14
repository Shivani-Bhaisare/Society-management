"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, CalendarDays, Pencil, type LucideIcon } from "lucide-react";

/* ---------- Types ---------- */

// Basic amenity data (comes from the clicked card)
export type AmenityViewData = {
  id: number;
  name: string;
  category: string;
  bookingType: string;
  location: string;
  capacity: number;
  timing: string;
  image: string; // path inside the "public" folder
  icon: LucideIcon;
};

type Booking = {
  slot: string; // date and time
  resident: string; // name and flat number
  status: "Approved" | "Pending";
};

// Extra data shown only inside the modal
type AmenityExtra = {
  description?: string;
  location?: string;
  capacity?: number;
  timing?: string;
  residentPrice?: string;
  guestPrice?: string;
  bookings?: Booking[];
};

/* ---------- Data (replace with API data later) ---------- */

// Key = amenity id. Only the Clubhouse design is available right now
const EXTRA: Record<number, AmenityExtra> = {
  1: {
    description:
      "Air-conditioned lounge with pantry, ideal for small gatherings and kitty parties.",
    location: "Central Block, Ground Floor",
    capacity: 40,
    timing: "9:00 AM – 11:00 PM",
    residentPrice: "₹2,500",
    guestPrice: "₹100 / guest",
    bookings: [
      { slot: "20 Nov 2026 - 5:00 PM - 7:00 PM", resident: "Kabir Singh (A-110)", status: "Approved" },
      { slot: "21 Nov 2026 - 5:00 PM - 7:00 PM", resident: "A (A-110)", status: "Pending" },
    ],
  },
};

/* ---------- Styles (same as ViewAssetDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Badge colors for the booking status
const BADGE_TONE: Record<Booking["status"], string> = {
  Approved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
  Pending: "border-amber-500/30 bg-amber-500/15 text-amber-400",
};

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// One "label ........ value" row inside the details card
function Row({
  label,
  value,
  valueClass = "text-white",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </span>
      <span
        className={`min-w-0 break-words text-right text-[11px] font-semibold sm:text-xs ${valueClass}`}
      >
        {value || "-"}
      </span>
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewAmenityDetails({
  amenity,
  onClose,
  onEdit,
}: {
  amenity: AmenityViewData | null; // null = modal closed
  onClose: () => void;
  onEdit?: (amenity: AmenityViewData) => void;
}) {
  return (
    <AnimatePresence>
      {amenity && <Body amenity={amenity} onClose={onClose} onEdit={onEdit} />}
    </AnimatePresence>
  );
}

function Body({
  amenity,
  onClose,
  onEdit,
}: {
  amenity: AmenityViewData;
  onClose: () => void;
  onEdit?: (amenity: AmenityViewData) => void;
}) {
  // Lock background page scroll while the modal is open + close on Esc
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const extra = EXTRA[amenity.id] ?? {};
  const bookings = extra.bookings ?? [];
  const Icon = amenity.icon;

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the modal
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
              <Icon className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {amenity.name}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                ({amenity.category}) {extra.description}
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

        {/* Scrollable body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Amenity photo */}
            <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={amenity.image}
                alt={amenity.name}
                className="aspect-455/210 w-full rounded-md object-cover"
              />
            </div>

            {/* Details */}
            <div className="mt-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
              <Row label="Location" value={extra.location ?? amenity.location} />
              <Row label="Capacity" value={`${extra.capacity ?? amenity.capacity} people`} />
              <Row label="Operating hours" value={extra.timing ?? amenity.timing} />
              <Row label="Booking type" value={amenity.bookingType} valueClass="text-amber-400" />
              <Row label="Resident price" value={extra.residentPrice ?? ""} valueClass="text-cyan-400" />
              <Row label="Guest price" value={extra.guestPrice ?? ""} />
            </div>

            {/* Section: upcoming bookings */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <CalendarDays className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-xs font-bold sm:text-sm">Upcoming Booking</h3>
            </div>

            {bookings.length > 0 ? (
              <div className="flex flex-col gap-2">
                {bookings.map((b) => (
                  <div
                    key={`${b.slot}-${b.resident}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5"
                  >
                    <div className="min-w-0 leading-tight">
                      <p className="text-[10px] font-semibold text-white sm:text-[11px]">
                        {b.slot}
                      </p>
                      <p className="mt-1 truncate text-[9px] text-slate-400 sm:text-[10px]">
                        {b.resident}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${BADGE_TONE[b.status]}`}
                    >
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-[#272D39] bg-[#0B0E14] py-3 text-center text-[10px] text-slate-500 sm:text-[11px]">
                No upcoming bookings
              </p>
            )}
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (button size same as ViewPaymentDetailsModal):
            Cancel (outline) + Edit Amenity (gradient), with a top border line */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(amenity)}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" />
            Edit Amenity
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}