// File: ViewDocumentDetailsModal.tsx
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X, FileText, ClipboardList, Link2, Upload, Eye, Download,
} from "lucide-react";

/* ---------- Types ---------- */

// One document record (move this type to your main Documents page if you already have one)
export type DocumentRecord = {
  id: number;
  name: string; // "Society Registration Certificate"
  fileName: string; // "Society Registration Certificate.pdf"
  category: string; // "Society Registration / RWA"
  fileType?: string; // "pdf" (taken from fileName when empty)
  fileSize?: string; // "2.4 MB"
  entityType?: string; // "Society"
  linkedRecord?: string; // "Greenwood Heights CHS"
  uploadedBy?: string; // "Admin User"
  uploadedDate?: string; // "12 Oct 2026"
  fileUrl?: string; // stored file link (empty = no file attached)
};

/* ---------- Styles (same as ViewParkingDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Divider and spacing above every section except the first
const NEXT_SECTION = "mt-5 border-t border-[#272D39] pt-4";

// "Society Registration Certificate.pdf" -> "pdf"
const getExtension = (fileName?: string) =>
  fileName && fileName.includes(".") ? fileName.split(".").pop()!.toLowerCase() : "";

// File types the browser can show inside the preview box
const IMAGE_TYPES = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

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
  value?: string;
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

// File card shown at the top of "Document Information" (dashed border)
function FileCard({ name, fileName }: { name: string; fileName: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5 rounded-lg border border-dashed border-[#3A4252] px-3 py-2.5 sm:px-3.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6C63FF]/20 text-[#A29CFF]">
        <FileText className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-white sm:text-xs">{name || "--"}</p>
        <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">{fileName || "--"}</p>
      </div>
    </div>
  );
}

// "File Preview" box: shows the image / pdf when a file is stored, otherwise an empty state
function FilePreview({
  fileName,
  fileUrl,
  type,
}: {
  fileName: string;
  fileUrl?: string;
  type: string;
}) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5 sm:p-3">
      {fileUrl && IMAGE_TYPES.includes(type) ? (
        // Image file
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fileUrl}
          alt={fileName}
          className="max-h-72 w-full rounded-md object-contain"
        />
      ) : fileUrl && type === "pdf" ? (
        // PDF file
        <iframe
          src={fileUrl}
          title={fileName}
          className="h-64 w-full rounded-md border-0 bg-white sm:h-80"
        />
      ) : (
        // No stored file (or a type the browser can't preview)
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-[#272D39] px-3 py-6 text-center sm:py-8">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#6C63FF]">
            <FileText className="h-4 w-4" />
          </span>
          <p className="max-w-full truncate text-[10px] font-semibold text-[#4DA3FF] sm:text-[11px]">
            {fileName || "--"}
          </p>
          <p className="text-[10px] text-slate-400 sm:text-[11px]">
            {fileUrl
              ? "Preview is not available for this file type."
              : "No stored file is attached to this record."}
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewDocumentDetailsModal({
  record,
  onClose,
  onDownload,
}: {
  record: DocumentRecord | null; // null = modal closed
  onClose: () => void;
  onDownload?: (record: DocumentRecord) => void;
}) {
  return (
    <AnimatePresence>
      {record && <Body record={record} onClose={onClose} onDownload={onDownload} />}
    </AnimatePresence>
  );
}

function Body({
  record,
  onClose,
  onDownload,
}: {
  record: DocumentRecord;
  onClose: () => void;
  onDownload?: (record: DocumentRecord) => void;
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

  const type = (record.fileType || getExtension(record.fileName)).toLowerCase();

  // Use the parent handler if given, otherwise download the stored file directly
  const handleDownload = () => {
    if (onDownload) return onDownload(record);
    if (!record.fileUrl) return;
    const a = document.createElement("a");
    a.href = record.fileUrl;
    a.download = record.fileName;
    a.target = "_blank";
    a.rel = "noopener";
    a.click();
  };

  // Download is disabled when there is nothing to download and no parent handler
  const canDownload = Boolean(onDownload || record.fileUrl);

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
                Document Details
              </h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                {record.fileName || "--"}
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
            {/* Section: Document Information */}
            <SectionHead icon={ClipboardList} title="Document Information" />
            <RowsCard>
              <FileCard name={record.name} fileName={record.fileName} />
              <Row label="Document Name" value={record.name} />
              <Row label="Category" value={record.category} />
              <Row label="File Type" value={type} />
              <Row label="File Size" value={record.fileSize} />
            </RowsCard>

            {/* Section: Linked Record */}
            <SectionHead icon={Link2} title="Linked Record" className={NEXT_SECTION} />
            <RowsCard>
              <Row label="Entity Type" value={record.entityType} />
              <Row label="Linked Record" value={record.linkedRecord} />
            </RowsCard>

            {/* Section: Upload Information */}
            <SectionHead icon={Upload} title="Upload Information" className={NEXT_SECTION} />
            <RowsCard>
              <Row label="Uploaded By" value={record.uploadedBy} />
              <Row label="Uploaded Date" value={record.uploadedDate} />
            </RowsCard>

            {/* Section: File Preview */}
            <SectionHead icon={Eye} title="File Preview" className={NEXT_SECTION} />
            <FilePreview fileName={record.fileName} fileUrl={record.fileUrl} type={type} />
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
          {/* Download = gradient button (same as Save in AddTowerModal) */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={!canDownload}
            title={canDownload ? undefined : "No stored file to download"}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:py-1.5 sm:text-xs"
          >
            <Download className="h-3 w-3" /> Download
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}