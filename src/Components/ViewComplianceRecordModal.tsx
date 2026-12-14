"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Pencil, Trash2, Link2 } from "lucide-react";

/* ---------- Types ---------- */

export type ComplianceRecordDetails = {
  id: number;
  name: string; // e.g. "Society Registration Documents"
  category: string; // e.g. "Society Registration"
  dueDate: string;
  status: string; // "Compliant" | "Due Soon" | "Under Review" | "Overdue"
  responsible: string;
  lastUpdate: string;
  document: string; // empty string means no linked document
  documentDate?: string; // falls back to lastUpdate
};

// Blank data (used if no record is passed)
export const EMPTY_RECORD: ComplianceRecordDetails = {
  id: 0,
  name: "",
  category: "",
  dueDate: "",
  status: "",
  responsible: "",
  lastUpdate: "",
  document: "",
  documentDate: "",
};

/* ---------- Styles (same as ViewStaffDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Section heading with the blue accent bar on the left
function SectionTitle({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  return (
    <div className={`mb-3 flex items-center gap-2 ${className}`}>
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
    </div>
  );
}

// One "label ........ value" row inside the details card
function Row({
  label,
  value,
  labelClass = "text-slate-400",
  valueClass = "text-white",
}: {
  label: string;
  value: string;
  labelClass?: string;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className={`shrink-0 text-[10px] sm:text-[11px] ${labelClass}`}>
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

type Props = {
  open: boolean;
  onClose: () => void;
  record?: ComplianceRecordDetails;
  onEdit?: (record: ComplianceRecordDetails) => void;
  onDelete?: (record: ComplianceRecordDetails) => void;
  onViewDocument?: (record: ComplianceRecordDetails) => void;
};

export default function ViewComplianceRecordModal({
  open,
  record = EMPTY_RECORD,
  ...actions
}: Props) {
  return (
    <AnimatePresence>
      {open && <Body record={record} {...actions} />}
    </AnimatePresence>
  );
}

function Body({
  record,
  onClose,
  onEdit,
  onDelete,
  onViewDocument,
}: Omit<Props, "open" | "record"> & { record: ComplianceRecordDetails }) {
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

  return createPortal(
    // Dark backdrop with the modal centered; click outside closes it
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
        {/* Header: record name and category */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="break-words text-sm font-bold text-white sm:text-base">
              {record.name || "-"}
            </h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">
              {record.category || "-"}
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

        {/* Scrollable body */}
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          {/* Section: basic information */}
          <SectionTitle title="Basic Information" />
          <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <Row label="Due Date" value={record.dueDate} />
            <Row label="Status" value={record.status} />
            <Row label="Responsible" value={record.responsible} />
            <Row
              label="Last Update"
              value={record.lastUpdate}
              labelClass="text-cyan-400"
              valueClass="text-cyan-400"
            />
          </div>

          {/* Section: linked documents */}
          <SectionTitle title="Linked Documents" className="mt-5" />
          {record.document ? (
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] px-3 py-3 min-[400px]:flex-row min-[400px]:items-center min-[400px]:justify-between sm:px-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-blue-600">
                  <Link2 className="h-4 w-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="break-words text-[11px] font-semibold sm:text-xs">
                    {record.document}
                  </p>
                  <p className="mt-1 text-[9px] text-slate-400 sm:text-[10px]">
                    {record.documentDate || record.lastUpdate}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onViewDocument?.(record)}
                className="shrink-0 cursor-pointer self-end text-[10px] font-medium text-blue-500 hover:underline min-[400px]:self-auto sm:text-[11px]"
              >
                View Linked Document
              </button>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-[#3A4252] bg-[#0B0E14] px-3 py-4 text-center text-[11px] text-slate-500">
              No linked document
            </p>
          )}

          {/* Bottom spacing */}
          <div className="h-4 sm:h-5" />
        </div>

        {/* Footer buttons (fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={() => onDelete?.(record)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(record)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" /> Edit Records
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}