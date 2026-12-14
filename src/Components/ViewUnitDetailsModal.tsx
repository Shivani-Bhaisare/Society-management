"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, House, ClipboardList, Ruler, KeyRound, CircleCheck } from "lucide-react";

/* ---------- Types ---------- */

// Unit data (same shape as the row in the Units / Flats table)
export type UnitViewData = {
  id: number;
  number: string; // unit / flat number
  tower: string;
  floor: string;
  flatType: string;
  carpetArea: number; // in sq.ft
  builtUpArea: number; // in sq.ft
  ownership: string; // "Owned" | "Rented" | "" (not set)
  status: "Occupied" | "Vacant";
};

// Extra data shown only inside the modal
type UnitExtra = {
  owner?: string;
  tenant?: string;
  resident?: string;
};

/* ---------- Data (replace with API data later) ---------- */

// Key = unit id. Units without an entry show "--" for these rows
const EXTRA: Record<number, UnitExtra> = {
  2: { owner: "Priya Sharma", tenant: "Arjun Nair", resident: "Arjun Nair" },
};

// 1050 -> "1,050 Sq.ft"
const area = (n: number) => `${n.toLocaleString("en-IN")} Sq.ft`;

/* ---------- Styles (same as ViewAmenityDetails) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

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

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewUnitDetailsModal({
  unit,
  onClose,
  onEdit,
}: {
  unit: UnitViewData | null; // null = modal closed
  onClose: () => void;
  onEdit?: (unit: UnitViewData) => void;
}) {
  return (
    <AnimatePresence>
      {unit && <Body unit={unit} onClose={onClose} onEdit={onEdit} />}
    </AnimatePresence>
  );
}

function Body({
  unit,
  onClose,
  onEdit,
}: {
  unit: UnitViewData;
  onClose: () => void;
  onEdit?: (unit: UnitViewData) => void;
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

  const extra = EXTRA[unit.id] ?? {};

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
              <House className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Unit Details
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                View registered unit information and its linked records.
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
            {/* Section: Basic Units Information */}
            <SectionHead icon={ClipboardList} title="Basic Units Information" />
            <RowsCard>
              <Row label="Unit / Flat Number" value={unit.number} />
              <Row label="Flat Type" value={unit.flatType} />
              <Row label="Tower / Block" value={unit.tower} />
              <Row label="Floor" value={unit.floor} />
            </RowsCard>

            {/* Section: Area Information */}
            <SectionHead
              icon={Ruler}
              title="Area Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <RowsCard>
              <Row label="Carpet Area" value={area(unit.carpetArea)} />
              <Row label="Built - Up Area" value={area(unit.builtUpArea)} />
            </RowsCard>

            {/* Section: Ownership Information */}
            <SectionHead
              icon={KeyRound}
              title="Ownership Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <RowsCard>
              <Row label="Ownership Type" value={unit.ownership} />
              <Row label="Linked Owner" value={extra.owner ?? ""} />
              <Row label="Linked Tenant" value={extra.tenant ?? ""} />
            </RowsCard>

            {/* Section: Occupancy Information */}
            <SectionHead
              icon={CircleCheck}
              title="Occupancy Information"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <RowsCard>
              <Row
                label="Occupancy Status"
                value={unit.status}
                valueClass={unit.status === "Occupied" ? "text-emerald-400" : "text-slate-300"}
              />
              <Row label="Linked Resident" value={extra.resident ?? ""} />
            </RowsCard>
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
          {/* Edit Unit = gradient button (same as Save in AddTowerModal) */}
          <button
            type="button"
            onClick={() => onEdit?.(unit)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Edit Unit
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}