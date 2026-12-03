"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Car } from "lucide-react";
import type { ParkingRecord } from "./SocietyParking";

/* ---------- Types ---------- */

// Extra data shown only inside the modal
type VehicleExtra = {
  makeModel?: string; // e.g. "Hyundai Creta"
  resident?: string; // linked resident name
};

/* ---------- Data (replace with API data later) ---------- */

// Key = record id. Records without an entry show "--" for these rows
const EXTRA: Record<number, VehicleExtra> = {
  1: { makeModel: "Hyundai Creta", resident: "Amit Sharma" },
  2: { makeModel: "Hyundai Creta", resident: "Amit Sharma" },
  3: { makeModel: "Hyundai Creta", resident: "Amit Sharma" },
};

/* ---------- Styles (same as ViewParkingDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// "MP-04-SG-4486" -> "MP 04 SG 4486"
const formatVehicle = (v?: string) => (v ? v.replace(/-/g, " ") : "");

// Section heading (small icon box + title)
function SectionHead({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  );
}

// Dark card that holds the rows of one section
function RowsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
      {children}
    </div>
  );
}

// One "label ........ value" row inside a card
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className="min-w-0 break-words text-right text-[11px] font-semibold text-white sm:text-xs">
        {value || "--"}
      </span>
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function VehicleDetailsModal({
  record,
  onClose,
}: {
  record: ParkingRecord | null; // null = modal closed
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {record && <Body record={record} onClose={onClose} />}
    </AnimatePresence>
  );
}

function Body({ record, onClose }: { record: ParkingRecord; onClose: () => void }) {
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

  const extra = EXTRA[record.id] ?? {};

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
      {/* Modal: centered, full width on mobile, max-w-md from sm screens */}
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
              <Car className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Vehicle Details
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Registered vehicle record from Vehicle Management.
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
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3.5 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: Vehicle */}
            <SectionHead icon={Car} title="Vehicle" />
            <RowsCard>
              <Row label="Registration Number" value={formatVehicle(record.vehicle)} />
              <Row label="Vehicle Type" value={record.vehicle ? record.parkingType : ""} />
              <Row label="Make / Model" value={extra.makeModel ?? ""} />
              <Row label="Unit" value={record.unit ?? ""} />
              <Row label="Resident" value={extra.resident ?? ""} />
            </RowsCard>
          </div>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}