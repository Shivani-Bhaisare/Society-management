// File: ViewParkingDetailsModal.tsx
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X, Car, ClipboardList, ClipboardCheck, Link2, House, UsersRound, ArrowUpRight,
} from "lucide-react";
import type { ParkingRecord } from "./SocietyParking";

/* ---------- Types ---------- */

// Extra data shown only inside the modal
type ParkingExtra = {
  resident?: string; // linked resident name
  residentType?: "Owner" | "Tenant";
};

/* ---------- Data (replace with API data later) ---------- */

// Key = record id. Records without an entry show "--" for the resident row
const EXTRA: Record<number, ParkingExtra> = {
  1: { resident: "Amit Sharma", residentType: "Owner" },
  2: { resident: "Amit Sharma", residentType: "Owner" },
  3: { resident: "Amit Sharma", residentType: "Owner" },
};

/* ---------- Styles (same as ViewOwnershipDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Divider and spacing above every section except the first
const NEXT_SECTION = "mt-5 border-t border-[#272D39] pt-4";

// "MP-04-SG-4486" -> "MP 04 SG 4486"
const formatVehicle = (v?: string) => (v ? v.replace(/-/g, " ") : "");

// Section heading (small icon box + title)
function SectionHead({
  icon: Icon,
  title,
  className = "",
}: {
  icon: React.ElementType;
  title: string;
  className?: string;
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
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
        {value || "--"}
      </span>
    </div>
  );
}

// Link row in the "Related Records" section (icon, title and an arrow button)
function RelatedLink({
  icon: Icon,
  title,
  disabled,
  onClick,
}: {
  icon: React.ElementType;
  title: string;
  disabled?: boolean; // true when there is no linked record to open
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? "No linked record" : undefined}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5 text-left transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#0B0E14] sm:px-3.5"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold sm:text-xs">{title}</span>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/5 text-slate-300">
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewParkingDetailsModal({
  record,
  onClose,
  onEdit,
  onViewUnit,
  onViewResident,
  onViewVehicle,
}: {
  record: ParkingRecord | null; // null = modal closed
  onClose: () => void;
  onEdit?: (record: ParkingRecord) => void;
  onViewUnit?: (record: ParkingRecord) => void;
  onViewResident?: (record: ParkingRecord) => void;
  onViewVehicle?: (record: ParkingRecord) => void;
}) {
  return (
    <AnimatePresence>
      {record && (
        <Body
          record={record}
          onClose={onClose}
          onEdit={onEdit}
          onViewUnit={onViewUnit}
          onViewResident={onViewResident}
          onViewVehicle={onViewVehicle}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  record,
  onClose,
  onEdit,
  onViewUnit,
  onViewResident,
  onViewVehicle,
}: {
  record: ParkingRecord;
  onClose: () => void;
  onEdit?: (record: ParkingRecord) => void;
  onViewUnit?: (record: ParkingRecord) => void;
  onViewResident?: (record: ParkingRecord) => void;
  onViewVehicle?: (record: ParkingRecord) => void;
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

  const extra = EXTRA[record.id] ?? {};

  // "Amit Sharma · Owner" (empty when the slot has no linked resident)
  const resident = extra.resident
    ? `${extra.resident}${extra.residentType ? ` · ${extra.residentType}` : ""}`
    : "";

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
                Parking Slot Details
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                View parking space information and its current allocation.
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
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: Parking Information */}
            <SectionHead icon={ClipboardList} title="Parking Information" />
            <RowsCard>
              <Row label="Parking Slot Number" value={record.slot} />
              <Row label="Parking Type" value={record.parkingType} />
              <Row label="Parking Area / Location" value={record.area} />
              <Row label="Tower / Block" value={record.tower} />
            </RowsCard>

            {/* Section: Allocation Information */}
            <SectionHead icon={ClipboardCheck} title="Allocation Information" className={NEXT_SECTION} />
            <RowsCard>
              <Row
                label="Allocation Status"
                value={record.status}
                valueClass={record.status === "Allocated" ? "text-emerald-400" : "text-slate-300"}
              />
              <Row label="Allocated Unit" value={record.unit ?? ""} />
              <Row label="Linked Resident" value={resident} />
              <Row label="Linked Vehicle" value={formatVehicle(record.vehicle)} />
            </RowsCard>

            {/* Section: Related Records (buttons are disabled when nothing is linked) */}
            <SectionHead icon={Link2} title="Related Records" className={NEXT_SECTION} />
            <div className="flex flex-col gap-2.5">
              <RelatedLink
                icon={House}
                title="View Unit Details"
                disabled={!record.unit}
                onClick={() => onViewUnit?.(record)}
              />
              <RelatedLink
                icon={UsersRound}
                title="View Residents Details"
                disabled={!record.unit}
                onClick={() => onViewResident?.(record)}
              />
              <RelatedLink
                icon={Car}
                title="View Vehicle Details"
                disabled={!record.vehicle}
                onClick={() => onViewVehicle?.(record)}
              />
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same style as AddTowerModal footer, fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Cancel = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          {/* Edit Parking Slot = gradient button (same as Save in AddTowerModal) */}
          <button
            type="button"
            onClick={() => onEdit?.(record)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Edit Parking Slot
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}