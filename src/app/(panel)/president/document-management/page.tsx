"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { motion, type Variants } from "framer-motion";
import {
  Archive,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  FileWarning,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from "lucide-react";
// ADDED: import the Upload Document drawer (change the path to where you saved the file)
import AddUploadDocument from "@/Components/AddUploadDocument";
// ADDED: import the View Document modal (change the path to where you saved the file)
import ViewUploadedDocumentModal, {
  type DocumentDetails,
} from "@/Components/ViewUploadedDocumentModal";
// ADDED: import the Edit Document modal
import EditUploadedDocumentModal from "@/Components/EditUploadedDocumentModal";
// ADDED: import the Filter Document modal
import FilterUploadedDocumentModal from "@/Components/FilterUploadedDocumentModal";
// ADDED: import the Archive confirmation modal
import ArchiveUploadedDocumentModal from "@/Components/ArchiveUploadedDocumentModal";

/* ---------- Animation (same as Society Master) ---------- */

// Smooth "expo-out" curve: starts fast, settles softly
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Replays every time a section enters the screen (set once: true to play only once)
const VIEWPORT = { once: false, amount: 0.15 };

// Container: children appear one after another
const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

// Each child fades in while moving up and scaling slightly
const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: EASE },
  },
};

/* ---------- Types ---------- */

type DocStatus = "Active" | "Expiring" | "Archived";

type DocumentRow = {
  id: number;
  name: string;
  // File type and size shown under the document name
  meta: string;
  // Color of the small file icon tile
  fileTone: "orange" | "blue";
  category: string;
  // Related module name and its reference code
  module: string;
  moduleCode: string;
  uploadedBy: string;
  uploadedDate: string;
  expiry: string;
  status: DocStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards
const stats = [
  {
    label: "Total Documents",
    value: "250",
    sub: "Across All Categories",
    icon: FileText,
    c: "#6C63FF",
  },
  {
    label: "Expiring Soon",
    value: "10",
    sub: "Within the New 90 Days",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Recently Upload",
    value: "12",
    sub: "Added in the Last 30 Days",
    icon: Upload,
    c: "#10B981",
  },
  {
    label: "Missing Documents",
    value: "4",
    sub: "Configured Required records",
    icon: FileWarning,
    c: "#EF4444",
  },
];

// Number of documents shown on one page
const PAGE_SIZE = 5;

// Status filter options
const statusOptions = ["All Status", "Active", "Expiring", "Archived"];

// Document rows
const initialDocs: DocumentRow[] = [
  {
    id: 1,
    name: "Society Bye - Laws 2026",
    meta: "PDF - 2.4 MB",
    fileTone: "orange",
    category: "Bye - Laws",
    module: "Society Management",
    moduleCode: "SM-2026-001",
    uploadedBy: "Sanjay Kapoor",
    uploadedDate: "20-Oct-2026",
    expiry: "N/A",
    status: "Active",
  },
  {
    id: 2,
    name: "AGM Meeting Minutes - Set",
    meta: "PDF - 2.4 MB",
    fileTone: "orange",
    category: "AGM Minutes",
    module: "Society Management",
    moduleCode: "AGM -SMP-2026",
    uploadedBy: "Rahul Sharma",
    uploadedDate: "20-Oct-2026",
    expiry: "N/A",
    status: "Active",
  },
  {
    id: 3,
    name: "Lift AMC Agreement",
    meta: "PDF - 2.4 MB",
    fileTone: "blue",
    category: "AMC",
    module: "Asset & AGM",
    moduleCode: "AMC - LIFT -042",
    uploadedBy: "Meera Iyer",
    uploadedDate: "20-Oct-2026",
    expiry: "30-Nov-2026",
    status: "Expiring",
  },
  {
    id: 4,
    name: "Building Insurance Policy",
    meta: "PDF - 2.4 MB",
    fileTone: "orange",
    category: "Insurance",
    module: "Vendor Management",
    moduleCode: "SM-2026-001",
    uploadedBy: "Anita Kumar",
    uploadedDate: "20-Oct-2026",
    expiry: "N/A",
    status: "Active",
  },
  {
    id: 5,
    name: "Committee Appointment Doc..",
    meta: "PDF - 2.4 MB",
    fileTone: "orange",
    category: "Committee Document",
    module: "Society Management",
    moduleCode: "COM-2026-04",
    uploadedBy: "Sanjay Kapoor",
    uploadedDate: "20-Oct-2026",
    expiry: "N/A",
    status: "Active",
  },
];

/* ---------- Date helper ---------- */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Today as "20-Oct-2026"
function today() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
}

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-400",
};

const statusTone: Record<DocStatus, Tone> = {
  Active: "green",
  Expiring: "orange",
  Archived: "gray",
};

function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${toneClass[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Shared styles ---------- */

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style (Filters) - same as digital voting
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// File icon tile colors
const fileToneClass: Record<DocumentRow["fileTone"], string> = {
  orange: "bg-amber-500/15 text-amber-400",
  blue: "bg-blue-500/15 text-blue-400",
};

// Row action menu items (all slate-300 like the other pages, Delete is red)
const menuItems = [
  { key: "view", label: "View Details", icon: Eye, tone: "text-slate-300" },
  { key: "download", label: "Download", icon: Download, tone: "text-slate-300" },
  { key: "edit", label: "Edit Metadata", icon: Pencil, tone: "text-slate-300" },
  { key: "archive", label: "Archive", icon: Archive, tone: "text-slate-300" },
  { key: "delete", label: "Delete", icon: Trash2, tone: "text-red-400" },
] as const;

type MenuKey = (typeof menuItems)[number]["key"];

/* ---------- Helpers (same as Society Master) ---------- */

// Dark card panel
const Panel = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`min-w-0 rounded-xl border border-[#272D39] bg-[#10131A] p-3 sm:p-4 ${className}`}
  >
    {children}
  </div>
);

// Section heading with the blue accent bar on the left
const Title = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="mb-3 flex items-start justify-between gap-3 border-l-2 border-blue-500 pl-3">
    <div className="min-w-0">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {sub && <p className="text-[11px] text-slate-400">{sub}</p>}
    </div>
  </div>
);

// Small select dropdown (same as digital voting)
function FilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-3 pr-8 text-xs text-slate-300 outline-none transition-colors hover:bg-white/5 focus:border-[#A29CFF]/60"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ---------- Page ---------- */

export default function DocumentManagementPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Selected status filter
  const [statusFilter, setStatusFilter] = useState(statusOptions[0]);
  // ADDED: controls the Upload Document drawer (open / close)
  const [uploadOpen, setUploadOpen] = useState(false);
  // ADDED: holds the document shown in the View modal (null = modal closed)
  const [viewDoc, setViewDoc] = useState<DocumentDetails | null>(null);
  // ADDED: controls the Edit Document modal (open / close)
  const [editOpen, setEditOpen] = useState(false);
  // ADDED: controls the Filter modal (open / close)
  const [filterOpen, setFilterOpen] = useState(false);
  // ADDED: holds the document to be archived (null = modal closed)
  const [archiveDoc, setArchiveDoc] = useState<DocumentRow | null>(null);
  // Document rows (kept in state so Upload / Archive / Delete can update the table)
  const [docs, setDocs] = useState<DocumentRow[]>(initialDocs);
  // Hidden file input used by the Upload Document button
  const fileRef = useRef<HTMLInputElement>(null);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by name, category, module, code or uploader + status filter
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      // Status filter
      const statusOk = statusFilter === "All Status" || d.status === statusFilter;
      // Search filter
      const searchOk =
        !q ||
        [d.name, d.category, d.module, d.moduleCode, d.uploadedBy].some((v) =>
          v.toLowerCase().includes(q),
        );
      return statusOk && searchOk;
    });
  }, [query, statusFilter, docs]);

  // Close the action menu on outside click, scroll or resize
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    e.stopPropagation();
    if (menu?.id === id) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Menu is ~170px wide and ~185px tall; flip up if there is no room below
    const top =
      rect.bottom + 185 > window.innerHeight ? rect.top - 185 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Handle a click on one of the row menu items
  const onMenuAction = (key: MenuKey, id: number) => {
    // ADDED: "Archive" opens the confirmation modal first
    if (key === "archive") setArchiveDoc(docs.find((d) => d.id === id) ?? null);
    if (key === "delete") {
      // Remove the document from the table
      setDocs((prev) => prev.filter((d) => d.id !== id));
    }
    // ADDED: "View Details" opens the View Document modal for this row
    if (key === "view") {
      const row = docs.find((d) => d.id === id);
      if (row) {
        setViewDoc({
          id: row.id,
          name: row.name,
          category: row.category,
          description: row.category, // replace with real description later
          relatedTo: row.module,
          relatedCode: row.moduleCode,
          uploadDate: row.uploadedDate,
          uploadedBy: row.uploadedBy,
          expiry: row.expiry,
          versions: [
            {
              date: "7 Oct 2026",
              by: row.uploadedBy,
              size: "392 KB",
              current: true,
            },
          ],
        });
      }
    }
    // ADDED: "Edit Metadata" opens the Edit Document modal
    if (key === "edit") setEditOpen(true);
    // TODO: open Edit Metadata modal and start the download here
    if (key === "edit" || key === "download") {
      console.log(key, id);
    }
    setMenu(null);
  };

  // Upload Document: open the file picker
  const onUploadClick = () => fileRef.current?.click();

  // Add the picked files to the table
  const onFilesPicked = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setDocs((prev) => [
      ...files.map((f, i) => ({
        id: Date.now() + i,
        name: f.name.replace(/\.[^.]+$/, ""),
        meta: `${(f.name.split(".").pop() ?? "FILE").toUpperCase()} - ${(
          f.size /
          (1024 * 1024)
        ).toFixed(1)} MB`,
        fileTone: "orange" as const,
        category: "Notice",
        module: "Society Management",
        moduleCode: `DOC-2026-${String(prev.length + i + 1).padStart(3, "0")}`,
        uploadedBy: "Rahul Sharma",
        uploadedDate: today(),
        expiry: "N/A",
        status: "Active" as DocStatus,
      })),
      ...prev,
    ]);
    // Show the first page, where the new files appear
    setPage(1);
    // Reset so the same file can be picked again
    e.target.value = "";
  };

  // Export: download the filtered rows as a CSV file
  const onExport = () => {
    const head = [
      "Document Name",
      "Category",
      "Related Module",
      "Module Code",
      "Uploaded By",
      "Uploaded Date",
      "Expiry",
      "Status",
    ];
    const rows = list.map((d) => [
      d.name,
      d.category,
      d.module,
      d.moduleCode,
      d.uploadedBy,
      d.uploadedDate,
      d.expiry,
      d.status,
    ]);
    const csv = [head, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "documents.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ---------- Pagination ---------- */

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  // Stays valid even if rows are deleted from the last page
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  // Rows visible on the current page
  const pageRows = list.slice(startIndex, startIndex + PAGE_SIZE);

  // Page buttons: all pages if 7 or fewer, otherwise shortened with ".."
  const pages: (number | "..")[] =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, i) => i + 1)
      : currentPage <= 4
        ? [1, 2, 3, 4, 5, "..", totalPages]
        : currentPage >= totalPages - 3
          ? [1, "..", ...[4, 3, 2, 1, 0].map((n) => totalPages - n)]
          : [1, "..", currentPage - 1, currentPage, currentPage + 1, "..", totalPages];

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-5">
      {/* Header */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
      >
        <motion.div variants={item} className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Document Management</h1>
          <p className="max-w-xl text-xs text-slate-400">
            Manage Society Records, Agreements, Financial Documents, and
            Compliance Files in one Place.
          </p>
        </motion.div>

        {/* Upload Document first (front), Export after it (behind) */}
        <motion.div variants={item} className="flex items-center gap-2">
          {/* Hidden file input opened by the Upload Document button */}
          <input
            ref={fileRef}
            type="file"
            multiple
            onChange={onFilesPicked}
            className="hidden"
          />
          {/* ADDED: onClick opens the Upload Document drawer */}
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Upload Document
          </button>
          <button
            type="button"
            onClick={onExport}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-3 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden min-[480px]:inline">Export</span>
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (1 col mobile, 2 cols small, 4 cols laptop) */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map(({ label, value, sub, icon: Icon, c }) => (
          <motion.div
            key={label}
            variants={item}
            className="relative overflow-hidden rounded-xl border border-[#272D39] bg-[#10131A] p-4"
          >
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: `${c}26`, color: c }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">{sub}</p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* All documents */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
      >
        <Title
          title="All Documents"
          sub={`${pageRows.length} Illustrative Records Shown`}
        />

        <div className="flex flex-col gap-3">
          {/* Search + status + filters (same as digital voting) */}
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 md:grid-cols-[1fr_auto_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by Document e.g. 2026 Lift AGM Agreement..."
                className={`${field} pl-9`}
              />
            </div>
            <FilterSelect
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={statusOptions}
            />
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className={outlineBtn}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
          </div>

          {/* Table + pagination */}
          <Panel>
            {/* Documents table (scrolls sideways on small screens) */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-250 text-left text-[11px]">
                <thead className="text-slate-400">
                  <tr>
                    <th className={`${th} uppercase`}>Document Name</th>
                    <th className={`${th} text-center uppercase`}>Category</th>
                    <th className={`${th} text-center uppercase`}>
                      Related Module
                    </th>
                    <th className={`${th} text-center uppercase`}>
                      Uploaded By
                    </th>
                    <th className={`${th} text-center uppercase`}>
                      Uploaded Date
                    </th>
                    <th className={`${th} text-center uppercase`}>Expiry</th>
                    <th className={`${th} text-center uppercase`}>Status</th>
                    <th className={`${th} text-center uppercase`}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {pageRows.map((d) => (
                    <tr key={d.id} className="hover:bg-white/2">
                      {/* Document name with file icon and size */}
                      <td className={td}>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${fileToneClass[d.fileTone]}`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-amber-400">
                              {d.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {d.meta}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {d.category}
                      </td>

                      {/* Related module (teal name + code) */}
                      <td className={`${td} text-center`}>
                        <p className="font-medium text-teal-400">{d.module}</p>
                        <p className="text-[10px] text-slate-400">
                          {d.moduleCode}
                        </p>
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {d.uploadedBy}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {d.uploadedDate}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {d.expiry}
                      </td>

                      {/* Status */}
                      <td className={`${td} text-center`}>
                        <StatusBadge tone={statusTone[d.status]}>
                          {d.status}
                        </StatusBadge>
                      </td>

                      {/* Actions */}
                      <td className={`${td} text-center`}>
                        <button
                          type="button"
                          onClick={(e) => openMenu(e, d.id)}
                          aria-label="Open actions menu"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {list.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className={`${td} py-8 text-center text-slate-500`}
                      >
                        No documents found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
              <span>
                Showing {list.length === 0 ? 0 : startIndex + 1}-
                {startIndex + pageRows.length} of {list.length} documents
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  aria-label="Previous page"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                {pages.map((p, i) =>
                  p === ".." ? (
                    <span key={`gap-${i}`} className="px-1 text-slate-500">
                      ..
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                        p === currentPage
                          ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                          : "border-[#272D39] hover:bg-white/5"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  aria-label="Next page"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </Panel>
        </div>
      </motion.section>

      {/* Action dropdown (fixed, outside the scroll area) - same style as digital voting */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ key, label, icon: Icon, tone }) => (
            <button
              key={key}
              type="button"
              onClick={() => onMenuAction(key, menu.id)}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${tone} ${
                key === "delete"
                  ? "hover:bg-red-500/10"
                  : "hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ADDED: Upload Document drawer (opens when uploadOpen is true) */}
      <AddUploadDocument
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSave={(d) => console.log(d)}
      />

      {/* ADDED: View Document modal (opens from the "View Details" menu item) */}
      <ViewUploadedDocumentModal
        doc={viewDoc}
        onClose={() => setViewDoc(null)}
        onEdit={(d) => console.log("edit", d)}
        onDownload={(d) => console.log("download", d)}
      />

      {/* ADDED: Edit Document modal (opens from the "Edit Metadata" menu item) */}
      <EditUploadedDocumentModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={(d) => console.log(d)}
      />

      {/* ADDED: Filter modal (opens from the "Filters" button) */}
      <FilterUploadedDocumentModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />

      {/* ADDED: Archive modal (opens from the "Archive" menu item) */}
      <ArchiveUploadedDocumentModal
        open={!!archiveDoc}
        documentName={archiveDoc?.name}
        onClose={() => setArchiveDoc(null)}
        onConfirm={() =>
          setDocs((prev) =>
            prev.map((d) =>
              d.id === archiveDoc?.id ? { ...d, status: "Archived" } : d,
            ),
          )
        }
      />
    </div>
  );
}