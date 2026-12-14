"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Building2, ClipboardList, Layers, House } from "lucide-react";

/* ---------- Types ---------- */

// Tower data (same shape as the row in the Towers & Blocks table)
export type TowerViewData = {
  id: number;
  code: string;
  name: string;
  floors: string; // "created/planned Planned" e.g. "4/4 Planned"
  totalUnits: number;
  occupied: number;
  vacant: number;
  status: "Active" | "Inactive";
};

// Extra data shown only inside the modal
type TowerExtra = {
  society?: string;
  description?: string;
  notes?: string;
};

/* ---------- Data (replace with API data later) ---------- */

// Key = tower id. Towers without an entry use the fallback values below
const EXTRA: Record<number, TowerExtra> = {
  1: {
    society: "Green Valley Residency Housing Society",
    description: "Low - Rise - Block",
    notes: "",
  },
};

const DEFAULT_SOCIETY = "Green Valley Residency Housing Society";

/* ---------- Styles (same as ViewPollDetailsModal) ---------- */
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
  value: string | number;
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
        {value === "" ? "--" : value}
      </span>
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewTowerDetailsModal({
  tower,
  onClose,
  onEdit,
  onViewFloors,
}: {
  tower: TowerViewData | null; // null = modal closed
  onClose: () => void;
  onEdit?: (tower: TowerViewData) => void;
  onViewFloors?: (tower: TowerViewData) => void;
}) {
  return (
    <AnimatePresence>
      {tower && (
        <Body
          tower={tower}
          onClose={onClose}
          onEdit={onEdit}
          onViewFloors={onViewFloors}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  tower,
  onClose,
  onEdit,
  onViewFloors,
}: {
  tower: TowerViewData;
  onClose: () => void;
  onEdit?: (tower: TowerViewData) => void;
  onViewFloors?: (tower: TowerViewData) => void;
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

  const extra = EXTRA[tower.id] ?? {};

  // Floors are stored as "created/planned Planned" (e.g. "4/4 Planned")
  const [created, planned] = tower.floors
    .split(" ")[0]
    .split("/")
    .map((n) => parseInt(n, 10) || 0);

  return createPortal(
    // Dark backdrop (fades in 0.25s) with the modal centered on screen.
    // Click outside closes the modal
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
        {/* Header (tower name and code) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Building2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {tower.name}
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {tower.code}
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
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: Basic Information */}
            <SectionHead icon={ClipboardList} title="Basic Information" />
            <RowsCard>
              <Row label="Code" value={tower.code} />
              <Row
                label="Status"
                value={tower.status}
                valueClass={tower.status === "Active" ? "text-white" : "text-red-400"}
              />
              <Row label="Society" value={extra.society ?? DEFAULT_SOCIETY} />
              <Row label="Description" value={extra.description ?? ""} />
              <Row label="Notes" value={extra.notes ?? ""} />
            </RowsCard>

            {/* Section: Floor Summary */}
            <SectionHead
              icon={Layers}
              title="Floor Summary"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <RowsCard>
              <Row label="Planned Floors" value={planned} />
              <Row label="Created Floors Records" value={created} />
            </RowsCard>

            {/* Section: Unit Summary */}
            <SectionHead
              icon={House}
              title="Unit Summary"
              className="mt-5 border-t border-[#272D39] pt-4"
            />
            <RowsCard>
              <Row label="Total Units" value={tower.totalUnits} />
              <Row label="Occupied" value={tower.occupied} />
              <Row label="Vacant" value={tower.vacant} />
              <Row label="Derived From Flat / Unit Records." value="" />
            </RowsCard>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same style as AddTowerModal footer, fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Edit = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={() => onEdit?.(tower)}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Edit
          </button>
          {/* View Floors = gradient button (same as Save in AddTowerModal) */}
          <button
            type="button"
            onClick={() => onViewFloors?.(tower)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            View Floors
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}