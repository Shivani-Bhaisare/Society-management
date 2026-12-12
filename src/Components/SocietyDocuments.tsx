"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Building2, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Download, Eye,
  FileText, Link2, ListFilter, MapPin, MoreVertical, Pencil, RefreshCw, Search,
  Trash2, Upload, Users,
} from "lucide-react";
// Upload Document drawer
import AdduploadDocumentsModal, { type DocumentPayload } from "@/Components/AdduploadDocumentsModal";
// View Document Details modal
import ViewDocumentDetailsModal, { type DocumentRecord } from "@/Components/ViewDocumentDetailsModal";
// Edit Document drawer
import EditDocumentModal, { type EditDocumentPayload } from "@/Components/EditDocumentModal";
// Replace File modal
import ReplaceFileModal from "@/Components/ReplaceFileModal";
// Filter Documents modal
import FilterDocumentModal, {
  EMPTY_DOCUMENT_FILTERS, type DocumentFilterValues,
} from "@/Components/FilterDocumentModal";

/* ---------- Types ---------- */

export type DocumentRow = {
  id: number; // unique row key
  name: string; // document file name
  fileType: string; // "PDF", "DOCX" etc.
  category: string; // category pill text
  linkedType: string; // small label above the linked name (Society, Tenant, Unit / Flat, Resident)
  linkedName: string; // orange linked record name
  uploadedBy: string;
  uploadedDate: string;
  fileSize: string;
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_DOCUMENTS: DocumentRow[] = [
  { id: 1, name: "Society Registration Certificate", fileType: "PDF", category: "Society Registration / RWA", linkedType: "Society", linkedName: "Green wood Heights", uploadedBy: "Admin User", uploadedDate: "12-Oct-2026", fileSize: "2.4 MB" },
  { id: 2, name: "Leave_Licence_E-001", fileType: "PDF", category: "Tenant Agreements", linkedType: "Tenant", linkedName: "Arjun Nair · E-001", uploadedBy: "Ownership Module", uploadedDate: "12-Oct-2026", fileSize: "2.4 MB" },
  { id: 3, name: "Society Rules & Regulation", fileType: "PDF", category: "Society Rules", linkedType: "Society", linkedName: "Green wood Heights", uploadedBy: "Admin User", uploadedDate: "12-Oct-2026", fileSize: "2.4 MB" },
  { id: 4, name: "Ownership Document A-102", fileType: "PDF", category: "Ownership Documents", linkedType: "Unit / Flat", linkedName: "Unit A-102", uploadedBy: "Admin User", uploadedDate: "12-Oct-2026", fileSize: "2.4 MB" },
  { id: 5, name: "Resident ID Document A-10", fileType: "PDF", category: "Resident Documents", linkedType: "Resident", linkedName: "Priya Mehta · A-101", uploadedBy: "Admin User", uploadedDate: "12-Oct-2026", fileSize: "2.4 MB" },
];

const STATS = [
  { label: "Total Documents", value: "06", sub: "Total documents stored in the repository", icon: FileText, color: "#3B82F6" },
  { label: "Society Documents", value: "08", sub: "Documents linked directly to the society", icon: Building2, color: "#A855F7" },
  { label: "Record-linked Documents", value: "10", sub: "Linked to towers, units, owners, tenants, or residents", icon: Link2, color: "#10B981" },
  { label: "Recently Uploaded", value: "05", sub: "Uploaded during the last 30 days", icon: Upload, color: "#F97316" },
];

const COLUMNS = [
  "Document Name", "Category", "Linked To", "Uploaded By", "Uploaded Date", "File Size", "Action",
];
const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

// Today as "03-Dec-2026" (same format as the table dates)
const formatDate = () =>
  new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-");

// File size in bytes -> "2.4 MB" or "120 KB"
const fileSizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// "12-Oct-2026" -> Date (used by the Uploaded Date filter)
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const parseDate = (value: string) => {
  const [day, mon, year] = value.split("-");
  return new Date(Number(year), MONTHS.indexOf(mon.toLowerCase()), Number(day));
};

// Check if a date matches the selected "Uploaded Date" option
const matchesDate = (value: string, option: string) => {
  if (!option) return true;
  const date = parseDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAgo = (today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  switch (option) {
    case "Today": return daysAgo === 0;
    case "Last 7 Days": return daysAgo >= 0 && daysAgo < 7;
    case "Last 30 Days": return daysAgo >= 0 && daysAgo < 30;
    case "Last 90 Days": return daysAgo >= 0 && daysAgo < 90;
    case "This Year": return date.getFullYear() === today.getFullYear();
    default: return true;
  }
};

// Table row -> data shape used by the View Document Details modal
const toDocumentRecord = (d: DocumentRow): DocumentRecord => ({
  id: d.id,
  name: d.name,
  fileName: `${d.name}.${d.fileType.toLowerCase()}`, // "Society Registration Certificate.pdf"
  category: d.category,
  fileType: d.fileType.toLowerCase(), // "pdf"
  fileSize: d.fileSize,
  entityType: d.linkedType,
  linkedRecord: d.linkedName,
  uploadedBy: d.uploadedBy,
  uploadedDate: d.uploadedDate.replace(/-/g, " "), // "12-Oct-2026" -> "12 Oct 2026"
});

/* ---------- Animation and styles ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

// Shared props for the "appear on scroll" animation
const reveal = { variants: item, initial: "hidden", whileInView: "show", viewport: VIEWPORT };

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";
const OUTLINE_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";
const GRADIENT_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

/* ---------- Small pieces ---------- */

// White square with a blue file icon, shown before the document name
function FileIcon() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-blue-600">
      <FileText className="h-3.5 w-3.5" />
    </span>
  );
}

// White pill used for the category
function CategoryPill({ text }: { text: string }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
      {text}
    </span>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium hover:bg-white/5";

function ActionMenu({
  menu, onView, onEdit, onDownload, onReplace, onDelete, onClose,
}: {
  menu: MenuState;
  onView: () => void;
  onEdit: () => void;
  onDownload: () => void;
  onReplace: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  // Close the menu on scroll, resize or Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        style={{ top: menu.top, left: menu.left }}
        className="fixed z-60 w-44 rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        <button type="button" onClick={onView} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
        <button type="button" onClick={onEdit} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Pencil className="h-3.5 w-3.5" /> Edit Document
        </button>
        <button type="button" onClick={onDownload} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Download className="h-3.5 w-3.5" /> Download
        </button>
        <button type="button" onClick={onReplace} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <RefreshCw className="h-3.5 w-3.5" /> Replace File
        </button>
        <button
          type="button"
          onClick={onDelete}
          className={`${MENU_ITEM} text-red-500 hover:bg-red-500/15!`}
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete Document
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Documents tab ---------- */

export default function SocietyDocuments({
  tabs,
  activeTab,
  onTabChange,
  documents: documentsProp = INITIAL_DOCUMENTS,
  onExport,
  onUpload,
  onFilters,
  onView,
  onEdit,
  onDownload,
  onReplace,
  onDelete,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  documents?: DocumentRow[];
  onExport?: () => void;
  onUpload?: () => void;
  onFilters?: () => void;
  onView?: (row: DocumentRow) => void;
  onEdit?: (row: DocumentRow) => void;
  onDownload?: (row: DocumentRow) => void;
  onReplace?: (row: DocumentRow) => void;
  onDelete?: (row: DocumentRow) => void;
}) {
  // Documents are kept in state so delete can update the table
  const [documents, setDocuments] = useState<DocumentRow[]>(documentsProp);
  const [uploading, setUploading] = useState(false); // Upload Document drawer open / closed
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [viewing, setViewing] = useState<DocumentRow | null>(null); // View Details modal (null = closed)
  const [editing, setEditing] = useState<DocumentRow | null>(null); // Edit Document drawer (null = closed)
  const [replacing, setReplacing] = useState<DocumentRow | null>(null); // Replace File modal (null = closed)
  const [filterOpen, setFilterOpen] = useState(false); // Filter modal open / closed
  const [filters, setFilters] = useState<DocumentFilterValues>(EMPTY_DOCUMENT_FILTERS); // applied filters

  // Search by document name, category or linked record + apply the selected filters
  const q = query.trim().toLowerCase();
  const list = documents.filter(
    (d) =>
      (!q || [d.name, d.category, d.linkedType, d.linkedName].some((v) => v.toLowerCase().includes(q))) &&
      (!filters.category || d.category === filters.category) &&
      (!filters.linkedTo || d.linkedType === filters.linkedTo) &&
      (!filters.fileType || d.fileType.toUpperCase() === filters.fileType) &&
      matchesDate(d.uploadedDate, filters.uploadedDate),
  );

  // Pagination
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = list.slice(start, start + PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(current - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i);

  const menuRow = documents.find((d) => d.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 178; // five items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 176) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: DocumentRow) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  // Remove the document from the table (and notify the parent page)
  const deleteDocument = (row: DocumentRow) => {
    setDocuments((prev) => prev.filter((d) => d.id !== row.id));
    onDelete?.(row);
  };

  // Save the edited document back into the table (only the table fields are updated)
  const updateDocument = (data: EditDocumentPayload) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === data.id
          ? {
              ...d,
              name: data.name,
              category: data.category,
              linkedType: data.linkedType,
              linkedName: data.linkedName,
              fileType: data.fileType,
              fileSize: data.fileSize,
            }
          : d,
      ),
    );
  };

  // Replace the file of a document (name and category stay the same; file type, size and date are updated)
  const replaceFile = (row: DocumentRow, file: File) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === row.id
          ? {
              ...d,
              fileType: file.name.split(".").pop()?.toUpperCase() || d.fileType,
              fileSize: fileSizeText(file.size),
              uploadedDate: formatDate(),
            }
          : d,
      ),
    );
  };

  // Add the uploaded document at the top (linked to the society) and clear the search so it is visible
  const addDocument = (data: DocumentPayload) => {
    setDocuments((prev) => [
      {
        id: Math.max(0, ...prev.map((d) => d.id)) + 1,
        name: data.title,
        fileType: data.file.name.split(".").pop()?.toUpperCase() || "FILE",
        category: data.category,
        linkedType: "Society",
        linkedName: "Green Valley Residency",
        uploadedBy: "Admin User",
        uploadedDate: formatDate(),
        fileSize: fileSizeText(data.file.size),
      },
      ...prev,
    ]);
    setQuery("");
    setPage(1);
  };

  const actionButton = (d: DocumentRow) => (
    <button
      type="button"
      onClick={(e) => openMenu(d.id, e.currentTarget)}
      aria-label={`Actions for document ${d.name}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Header */}
      <motion.div {...reveal} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Documents</h1>
          <p className="text-xs text-slate-400">
            Store, organize, and manage society documents and files linked to registered society records.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUploading(true);
              onUpload?.();
            }}
            className={GRADIENT_BTN}
          >
            <Upload className="h-3.5 w-3.5" /> Uploaded Documents
          </button>
          <button type="button" onClick={onExport} className={OUTLINE_BTN}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </motion.div>

      {/* Society card */}
      <motion.div {...reveal} className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
            <Building2 className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">Green Valley Residency</h2>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span>Registered Residential Welfare Association</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Bhopal, Madhya Pradesh
              </span>
            </p>
          </div>
          <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">● Active</span>
        </div>
        <div className="border-t border-[#272D39] bg-white/2 px-4 py-3">
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap sm:gap-8">
            <div>
              <p className="text-[9px] uppercase text-slate-500">Registration No.</p>
              <p className="flex items-center gap-1 text-xs font-semibold">
                <CircleCheck className="h-3 w-3 text-emerald-400" /> Verified
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated</p>
              <p className="text-xs font-semibold">10 Sep 2026</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated By</p>
              <p className="text-xs font-semibold">Rahul Sharma</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs (scroll sideways on small screens) */}
      <motion.div
        {...reveal}
        className="overflow-x-auto border-b border-[#272D39] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max gap-5">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onTabChange(t)}
              className={`cursor-pointer whitespace-nowrap border-b-2 pb-2 text-[11px] transition-colors ${
                activeTab === t
                  ? "border-blue-500 font-semibold text-blue-500"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ label, value, sub, icon: Icon, color }) => (
          <motion.div key={label} {...reveal} className={`${CARD} relative overflow-hidden p-4`}>
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${color}26`, color }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">{sub}</p>
            <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color }} />
          </motion.div>
        ))}
      </div>

      {/* Section heading */}
      <motion.div {...reveal} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">All Documents</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Browse, search, and manage documents stored in your society repository.
        </p>
      </motion.div>

      {/* Search and filters */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Document name Category or linked record"
            aria-label="Search documents"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setFilterOpen(true); // open the Filter modal
            onFilters?.();
          }}
          className={`${OUTLINE_BTN} sm:shrink-0`}
        >
          <ListFilter className="h-3.5 w-3.5" /> Filters
        </button>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No documents found</div>
      ) : (
        <motion.div {...reveal} viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c) => (
                    <th
                      key={c}
                      className={`whitespace-nowrap py-3 font-semibold ${
                        // Document Name header is left aligned to match its cells
                        c === "Document Name" ? "px-3 text-left" : "px-2"
                      }`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="px-3 py-3 text-left">
                      <span className="flex items-center gap-2">
                        <FileIcon />
                        <span className="min-w-0">
                          <span className="block max-w-44 truncate text-cyan-400">{d.name}</span>
                          <span className="block text-[9px] font-normal text-slate-500">{d.fileType}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-2"><CategoryPill text={d.category} /></td>
                    {/* Linked To content is centered */}
                    <td className="px-2 text-center">
                      <span className="block text-[9px] font-normal text-slate-400">{d.linkedType}</span>
                      <span className="block whitespace-nowrap text-orange-400">{d.linkedName}</span>
                    </td>
                    <td className="whitespace-nowrap px-2">{d.uploadedBy}</td>
                    <td className="whitespace-nowrap px-2">{d.uploadedDate}</td>
                    <td className="whitespace-nowrap px-2">{d.fileSize}</td>
                    <td className="px-2">{actionButton(d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((d) => (
              <article key={d.id} className={`${CARD} p-3`}>
                <div className="flex items-center gap-2.5">
                  <FileIcon />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold text-cyan-400">{d.name}</h3>
                    <p className="text-[10px] text-slate-400">{d.fileType} · {d.fileSize}</p>
                  </div>
                  {actionButton(d)}
                </div>
                <div className="mt-3 flex flex-col gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-400">Category: </span>
                    <CategoryPill text={d.category} />
                  </p>
                  <p>
                    <span className="text-slate-400">Linked To: </span>
                    {d.linkedType} · <span className="font-semibold text-orange-400">{d.linkedName}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <p><span className="text-slate-400">Uploaded By: </span>{d.uploadedBy}</p>
                    <p><span className="text-slate-400">Date: </span>{d.uploadedDate}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start + 1}-{start + rows.length} of {list.length} documents
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, current - 1))}
                disabled={current === 1}
                aria-label="Previous page"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              {pages.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  aria-current={p === current ? "page" : undefined}
                  className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                    p === current
                      ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                      : "border-[#272D39] hover:bg-white/5"
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, current + 1))}
                disabled={current === totalPages}
                aria-label="Next page"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Three dot menu */}
      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          onView={() =>
            runAction((row) => {
              setViewing(row); // open the View Document Details modal
              onView?.(row);
            })
          }
          onEdit={() =>
            runAction((row) => {
              setEditing(row); // open the Edit Document drawer
              onEdit?.(row);
            })
          }
          onDownload={() => runAction(onDownload)}
          onReplace={() =>
            runAction((row) => {
              setReplacing(row); // open the Replace File modal
              onReplace?.(row);
            })
          }
          onDelete={() => runAction(deleteDocument)}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Upload Document drawer */}
      <AdduploadDocumentsModal
        open={uploading}
        onClose={() => setUploading(false)}
        onSave={addDocument}
      />

      {/* Edit Document drawer */}
      <EditDocumentModal
        document={editing}
        onClose={() => setEditing(null)}
        onSave={updateDocument}
      />

      {/* Replace File modal */}
      <ReplaceFileModal
        open={!!replacing}
        documentName={replacing?.name}
        onClose={() => setReplacing(null)}
        onReplace={(file) => replacing && replaceFile(replacing, file)}
      />

      {/* Filter Documents modal (go back to page 1 when filters change) */}
      <FilterDocumentModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={(data) => {
          setFilters(data);
          setPage(1);
        }}
      />

      {/* View Document Details modal (Download uses the parent handler when given) */}
      <ViewDocumentDetailsModal
        record={viewing ? toDocumentRecord(viewing) : null}
        onClose={() => setViewing(null)}
        onDownload={onDownload && viewing ? () => onDownload(viewing) : undefined}
      />
    </div>
  );
}