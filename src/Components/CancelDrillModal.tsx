"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, CalendarX2 } from "lucide-react";

/* ---------- Cancel Drill confirm popup ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

type CancelDrillModalProps = {
  open: boolean; // the modal is visible while this is true
  onClose: () => void; // "Keep Drill" / X button / outside click / Esc
  onConfirm: () => void; // "Cancel Drill"
  date: string; // e.g. "14 Nov 2026"
};

export default function CancelDrillModal({
  open,
  onClose,
  onConfirm,
  date,
}: CancelDrillModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <Body
          key="cancel-drill-modal"
          date={date}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  date,
  onClose,
  onConfirm,
}: {
  date: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  // Lock the page scroll behind the modal + close on Esc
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
    // Dark backdrop with the modal centered on screen. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Centered modal (scale + fade), full width on mobile, max-w-md from sm screens */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Cancel this drill"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <CalendarX2 className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">
                Cancel This Drill
              </h2>
              <p className="text-[10px] text-slate-400">
                Please confirm before cancelling the scheduled drill.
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

        {/* Body */}
        <div className="mt-2 min-h-0 flex-1 px-3.5 sm:px-4">
          <div className="rounded-xl border border-[#272D39] bg-[#0B0E14] p-3.5">
            <p className="text-xs text-slate-300">
              This Drill on{" "}
              <span className="font-semibold text-white">{date}</span> Will be
              Marked Cancelled
            </p>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Keep Drill
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 max-sm:flex-1"
          >
            <CalendarX2 className="h-3 w-3" /> Cancel Drill
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}