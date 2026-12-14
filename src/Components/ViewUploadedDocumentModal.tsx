"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X, FileText, Eye, ClipboardList, History, UploadCloud, Download,
} from "lucide-react";

/* ---------- Types ---------- */

// One entry in the Version History list
export type DocumentVersion = {
  date: string; // e.g. "7 Oct 2026"
  by: string; // uploader name
  size: string; // e.g. "392 KB"
  current?: boolean; // true = shows "Current version"
  url?: string; // file link used by the download button
};

// Data shown inside the modal (map your table row to this shape)
export type DocumentDetails = {
  id: number;
  name: string;
  category: string;
  description: string;
  relatedTo: string; // e.g. "Society Management"
  relatedCode: string; // e.g. "SM-2026-001"
  uploadDate: string;
  uploadedBy: string;
  expiry: string;
  previewUrl?: string; // image link for the preview box
  versions: DocumentVersion[];
};

/* ---------- Styles (same as ViewOwnershipDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Divider and spacing above every section except the first
const NEXT_SECTION = "mt-5 border-t border-[#272D39] pt-4";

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
  children,
  labelClass = "text-slate-400",
  valueClass = "text-white",
}: {
  label: string;
  children: React.ReactNode;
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
        {children || "--"}
      </span>
    </div>
  );
}

// One version row: history icon, date + uploader, size and a download button
function VersionItem({ v, name }: { v: DocumentVersion; name: string }) {
  const btn = "shrink-0 rounded-md p-1.5 text-slate-300";

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6C63FF]/20 text-[#A29CFF]">
        <History className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold sm:text-xs">
          {v.date} · {v.by}
        </p>
        <p className="text-[10px] text-slate-400">
          {v.size}
          {v.current ? " · Current version" : ""}
        </p>
      </div>
      {v.url ? (
        <a
          href={v.url}
          download={name}
          aria-label={`Download version ${v.date}`}
          className={`${btn} hover:bg-white/5 hover:text-white`}
        >
          <Download className="h-3.5 w-3.5" />
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-label="Download not available"
          title="Download not available"
          className={`${btn} cursor-not-allowed opacity-50`}
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewUploadedDocumentModal({
  doc,
  onClose,
  onEdit,
  onDownload,
}: {
  doc: DocumentDetails | null; // null = modal closed
  onClose: () => void;
  onEdit?: (doc: DocumentDetails) => void;
  onDownload?: (doc: DocumentDetails) => void;
}) {
  return (
    <AnimatePresence>
      {doc && (
        <Body
          doc={doc}
          onClose={onClose}
          onEdit={onEdit}
          onDownload={onDownload}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  doc,
  onClose,
  onEdit,
  onDownload,
}: {
  doc: DocumentDetails;
  onClose: () => void;
  onEdit?: (doc: DocumentDetails) => void;
  onDownload?: (doc: DocumentDetails) => void;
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
              <FileText className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                {doc.name}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Selected Document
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
            {/* Section: Preview */}
            <SectionHead icon={Eye} title="Preview" />
            <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14] sm:h-40">
              {doc.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doc.previewUrl}
                  alt={doc.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 px-3 text-center">
                  <UploadCloud className="h-5 w-5 text-[#4DA3FF]" />
                  <p className="text-[11px] font-semibold">Preview Unavailable</p>
                  <p className="text-[9px] text-slate-500">
                    Supported file types follow workspace configuration
                  </p>
                </div>
              )}
            </div>

            {/* Section: Details */}
            <SectionHead icon={ClipboardList} title="Details" className={NEXT_SECTION} />
            <RowsCard>
              <Row label="Category">{doc.category}</Row>
              <Row label="Description">{doc.description}</Row>
              <Row label="Related To">
                {doc.relatedTo}{" "}
                {doc.relatedCode && (
                  <span className="text-amber-400">({doc.relatedCode})</span>
                )}
              </Row>
              <Row label="Upload Date">{doc.uploadDate}</Row>
              <Row label="Uploaded By">{doc.uploadedBy}</Row>
              {/* Expiry Date is highlighted in cyan like the design */}
              <Row
                label="Expiry Date"
                labelClass="text-cyan-400"
                valueClass="text-cyan-400"
              >
                {doc.expiry}
              </Row>
            </RowsCard>

            {/* Section: Version History */}
            <SectionHead icon={History} title="Version History" className={NEXT_SECTION} />
            <div className="flex flex-col gap-2">
              {doc.versions.length === 0 ? (
                <RowsCard>
                  <p className="text-[10px] text-slate-400 sm:text-[11px]">
                    No versions available
                  </p>
                </RowsCard>
              ) : (
                doc.versions.map((v, i) => (
                  <VersionItem key={`${v.date}-${i}`} v={v} name={doc.name} />
                ))
              )}
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same size as ViewPaymentDetailsModal):
            stacked on mobile, side by side from sm screens */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={() => onEdit?.(doc)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            Edit Metadata
          </button>
          <button
            type="button"
            onClick={() => onDownload?.(doc)}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            <Download className="h-3 w-3" />
            Download
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}