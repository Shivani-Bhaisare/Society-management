// File: Components/ViewFireDetailsModal.tsx
"use client";

import { useEffect, type ElementType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Eye } from "lucide-react";

/* ---------- Types ---------- */

export type IncidentDetails = {
  code: string;
  type: string;
  location: string;
  reportedAt: string;
  reportedBy: string;
  team: string;
  status: "Resolved" | "In Progress";
  notes?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  incident: IncidentDetails | null;
};

/* ---------- Helpers ---------- */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Default notes text (same placeholder as the Figma design)
const DEFAULT_NOTES =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor";

/* ---------- Badge (same style as the receivable popup) ---------- */

type Tone = "green" | "blue";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
};

const statusTone: Record<IncidentDetails["status"], Tone> = {
  Resolved: "green",
  "In Progress": "blue",
};

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-medium ${toneClass[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Small UI parts ---------- */
// bg: #10131A | box bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

// Bordered row box: label on the left, value on the right
function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[10px]">
        {label}
      </span>
      <span className="min-w-0 text-right text-[11px] font-semibold text-white wrap-break-word sm:text-xs">
        {children}
      </span>
    </div>
  );
}

// Section icon (kept for the same look as the receivable popup)
function IconBox({ icon: Icon }: { icon: ElementType }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
      <Icon className="h-4 w-4 text-white sm:h-5 sm:w-5" />
    </span>
  );
}

/* ---------- Popup wrapper (handles open / close animation) ---------- */

export default function ViewFireDetailsModal({
  open,
  onClose,
  incident,
}: Props) {
  return (
    <AnimatePresence>
      {open && incident && (
        // key makes the popup reset when another incident is selected
        <Body key={incident.code} incident={incident} onClose={onClose} />
      )}
    </AnimatePresence>
  );
}

function Body({
  incident,
  onClose,
}: {
  incident: IncidentDetails;
  onClose: () => void;
}) {
  // Lock background page scroll while the popup is open + close on Esc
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
    // Dark backdrop (fades in 0.25s). The popup is centered. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Popup: centered, max 448px wide, max 90% of screen height.
          Fades in with a small zoom and moves up slightly */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`${incident.code} - ${incident.type}`}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconBox icon={Eye} />
            <h2 className="min-w-0 truncate text-sm font-bold text-white sm:text-base">
              {incident.code} - {incident.type}
            </h2>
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
          className={`my-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="flex flex-col gap-2 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            <DetailRow label="Status">
              <Badge tone={statusTone[incident.status]}>{incident.status}</Badge>
            </DetailRow>

            <DetailRow label="Location">{incident.location}</DetailRow>

            <DetailRow label="Reported At">{incident.reportedAt}</DetailRow>

            <DetailRow label="Reported By">
              <span className="text-amber-400">{incident.reportedBy}</span>
            </DetailRow>

            <DetailRow label="Assigned Team">{incident.team}</DetailRow>

            <DetailRow label="Notes">
              <span className="block max-w-56 sm:max-w-64">
                {incident.notes ?? DEFAULT_NOTES}
              </span>
            </DetailRow>
          </div>
          <div className="h-3" />
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}