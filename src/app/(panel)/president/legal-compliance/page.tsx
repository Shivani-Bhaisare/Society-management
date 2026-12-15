// File: src/app/(panel)/president/legal-compliance/page.tsx
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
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
// View Records modal
import ViewComplianceRecordModal from "@/Components/ViewComplianceRecordModal";
// Edit Records modal
import EditComplianceRecordModal, {
  type EditCompliancePayload,
} from "@/Components/EditComplianceRecordModal";
// ADDED: Add Record modal
import AddComplianceRecordModal from "@/Components/AddComplianceRecordModal";
// ADDED: Compliance Calendar tab
import ComplianceCalendar from "@/Components/ComplianceCalendar";
// ADDED: Upcoming Renewals & Deadlines tab
import UpcomingRenewals from "@/Components/UpcomingRenewals";
// ADDED: Legal Cases & Notices tab
import ComplianceLegalCasesNotices from "@/Components/ComplianceLegalCasesNotices";
// ADDED: Filter modal (Legal Compliance design)
import FilterLegalComplianceModal, {
  type LegalComplianceFilterValues,
  EMPTY_LEGAL_COMPLIANCE_FILTERS,
} from "@/Components/FilterLegalComplianceModal";

/* ---------- Animation (same as parking management) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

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

type RecordStatus = "Compliant" | "Due Soon" | "Under Review" | "Overdue";

type ComplianceRecord = {
  id: number;
  name: string;
  // Reference number shown under the record name
  code: string;
  category: string;
  // Empty string means the document is missing
  document: string;
  // true when the related document is an uploaded file (shown as a link)
  isFile?: boolean;
  responsible: string;
  dueDate: string;
  lastUpdate: string;
  status: RecordStatus;
  // Filled from the Edit Records form
  description?: string;
  requiresDocument?: boolean;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as parking management)
const stats = [
  {
    label: "Total Compliance Records",
    value: "20",
    sub: "",
    icon: FileText,
    c: "#6C63FF",
  },
  {
    label: "Upcoming Deadlines",
    value: "03",
    sub: "Recorded Date Requiring attention",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Overdue Items",
    value: "12",
    sub: "Review Recorded Dates",
    icon: AlertTriangle,
    c: "#10B981",
  },
  {
    label: "Missing Documents",
    value: "4",
    sub: "Records Configured to Require a Document",
    icon: FileWarning,
    c: "#EF4444",
  },
];

// Tabs shown on the right of the section title
const tabs = [
  "Compliance Register",
  "Compliance Calendar",
  "Legal Cases & Notices",
  "Upcoming Renewals & Deadlines",
];

// 10 records per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// At most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- ADDED: Filter helpers ---------- */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "23-Oct-2026" -> "2026-10-23" (same format as the filter date inputs, so strings can be compared)
const toIsoDate = (text: string) => {
  const [d, m, y] = text.split("-");
  const idx = MONTHS.indexOf(m);
  if (!d || idx < 0 || !y) return "";
  return `${y}-${String(idx + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
};

// Status options shown in the Filter modal (same as the table statuses)
const FILTER_STATUSES: RecordStatus[] = [
  "Compliant",
  "Due Soon",
  "Under Review",
  "Overdue",
];

// Compliance record rows
const initialRecords: ComplianceRecord[] = [
  {
    id: 1,
    name: "Society Registration Documents",
    code: "LEGAL - REG - 01",
    category: "Society Registration",
    document: "Society Registration Certificate",
    responsible: "Anita Deshmukh",
    dueDate: "23-Oct-2026",
    lastUpdate: "30-Oct-2026",
    status: "Compliant",
  },
  {
    id: 2,
    name: "RWA Registration Records",
    code: "RWA - REG - 01",
    category: "RWA Documents",
    document: "",
    responsible: "Rahul Mehta",
    dueDate: "23-Oct-2026",
    lastUpdate: "30-Oct-2026",
    status: "Overdue",
  },
  {
    id: 3,
    name: "Annual Audit Report",
    code: "FIN - AUD - 2026",
    category: "Audit",
    document: "Annual Audit Report 2025 - 26",
    responsible: "Anita Deshmukh",
    dueDate: "23-Oct-2026",
    lastUpdate: "30-Oct-2026",
    status: "Compliant",
  },
  {
    id: 4,
    name: "GST Filing Record",
    code: "GST - Q3 - 2026",
    category: "GST",
    document: "",
    responsible: "Suresh Iyer",
    dueDate: "23-Oct-2026",
    lastUpdate: "30-Oct-2026",
    status: "Due Soon",
  },
  {
    id: 5,
    name: "Legal Notice Record",
    code: "Notice - 2026 - 07",
    category: "Notices",
    document: "Notices 2026-07.Pdf",
    isFile: true,
    responsible: "Anita Deshmukh",
    dueDate: "23-Oct-2026",
    lastUpdate: "30-Oct-2026",
    status: "Under Review",
  },
];

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "blue" | "red";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
};

const statusTone: Record<RecordStatus, Tone> = {
  Compliant: "green",
  "Due Soon": "orange",
  "Under Review": "blue",
  Overdue: "red",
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

/* ---------- Shared styles (same as parking management) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Gradient button used for the main action
const gradientBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Outlined button used for the secondary actions
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Row action menu items
const menuItems = [
  { key: "view", label: "View Records", icon: Eye, danger: false },
  { key: "edit", label: "Edit Records", icon: Pencil, danger: false },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
] as const;

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({
  title,
  sub,
  right,
}: {
  title: string;
  sub: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-start xl:justify-between xl:gap-3">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

/* ---------- Page ---------- */

export default function LegalCompliancePage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Active tab above the table
  const [tab, setTab] = useState(tabs[0]);
  // Record rows (kept in state so Delete can update the table)
  const [records, setRecords] = useState<ComplianceRecord[]>(initialRecords);
  // Record shown in the View Records modal (null = modal closed)
  const [viewing, setViewing] = useState<ComplianceRecord | null>(null);
  // Record shown in the Edit Records modal (null = modal closed)
  const [editing, setEditing] = useState<ComplianceRecord | null>(null);
  // ADDED: controls whether the Add Record modal is open
  const [recordOpen, setRecordOpen] = useState(false);
  // ADDED: controls whether the Filter modal is open + the applied filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<LegalComplianceFilterValues>(
    EMPTY_LEGAL_COMPLIANCE_FILTERS,
  );
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by record, reference number, category, document or person
  // CHANGED: also applies the Filter modal values (category, status, person, due date range)
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      const due = toIsoDate(r.dueDate);
      return (
        (!q ||
          [r.name, r.code, r.category, r.document, r.responsible].some((v) =>
            v.toLowerCase().includes(q),
          )) &&
        (!filters.category || r.category === filters.category) &&
        (!filters.status || r.status === filters.status) &&
        (!filters.responsible || r.responsible === filters.responsible) &&
        (!filters.fromDate || due >= filters.fromDate) &&
        (!filters.toDate || due <= filters.toDate)
      );
    });
  }, [query, records, filters]);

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
    // Menu is ~170px wide and ~120px tall; flip up if there is no room below
    const top =
      rect.bottom + 120 > window.innerHeight ? rect.top - 120 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Handle a click on one of the row menu items
  const onMenuAction = (key: (typeof menuItems)[number]["key"], id: number) => {
    if (key === "delete") {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
    // View Records opens the details modal for the selected row
    if (key === "view") setViewing(records.find((r) => r.id === id) ?? null);
    // Edit Records opens the edit form for the selected row
    if (key === "edit") setEditing(records.find((r) => r.id === id) ?? null);
    setMenu(null);
  };

  // Save changes from the Edit Records form
  const onSaveRecord = ({ file, ...data }: EditCompliancePayload) => {
    const today = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .split(" ")
      .map((part) => part.slice(0, 4).replace("Sept", "Sep"))
      .join("-");

    setRecords((prev) =>
      prev.map((r) =>
        r.id === data.id
          ? {
              ...r,
              ...data,
              status: (data.status || r.status) as RecordStatus,
              // A newly uploaded file replaces the linked document
              document: file ? file.name : data.document,
              isFile: file ? true : r.isFile && data.document === r.document,
              lastUpdate: today,
            }
          : r,
      ),
    );
    // TODO: add the API call here
  };

  // Export: download the filtered rows as a CSV file
  const onExport = () => {
    const head = [
      "Compliance Record",
      "Reference Number",
      "Category",
      "Related Document",
      "Responsible",
      "Due / Renewal",
      "Last Update",
      "Status",
    ];
    const rows = list.map((r) => [
      r.name,
      r.code,
      r.category,
      r.document || "Missing Document",
      r.responsible,
      r.dueDate,
      r.lastUpdate,
      r.status,
    ]);
    const csv = [head, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "compliance-records.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ---------- Pagination ---------- */

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / delete)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(
      page - Math.floor(MAX_PAGE_BUTTONS / 2),
      totalPages - MAX_PAGE_BUTTONS + 1,
    ),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Heading */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">Legal &amp; Compliance</h1>
          <p className="text-xs text-slate-400">
            Track society compliance records, legal documents, important dates,
            and upcoming renewals.
          </p>
        </motion.div>

        {/* Add Record first (front), Export after it (behind) */}
        <motion.div variants={item} className="flex flex-wrap items-center gap-2">
          {/* CHANGED: onClick opens the Add Record modal */}
          <button
            type="button"
            className={gradientBtn}
            onClick={() => setRecordOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Add Record
          </button>
          <button type="button" className={outlineBtn} onClick={onExport}>
            <Upload className="h-3.5 w-3.5" /> Export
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${c}26`, color: c }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            {/* Non-breaking space keeps all cards the same height */}
            <p className="mt-1 text-[10px] text-slate-400">{sub || "\u00A0"}</p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Compliance register */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title={tab}
          sub="Statuses are not legal verification"
          right={
            // Tabs (scroll sideways on small screens)
            <div className="flex min-w-0 items-center gap-4 overflow-x-auto text-[10px] font-medium [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 pb-1 transition-colors ${
                    tab === t
                      ? "border-blue-500 text-blue-400"
                      : "border-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        />

        {/* CHANGED: Calendar, Upcoming Renewals and Legal Cases tabs show their own components */}
        {tab === "Compliance Calendar" ? (
          <ComplianceCalendar />
        ) : tab === "Upcoming Renewals & Deadlines" ? (
          <UpcomingRenewals />
        ) : tab === "Legal Cases & Notices" ? (
          // ADDED: Legal Cases & Notices tab component
          <ComplianceLegalCasesNotices />
        ) : tab !== "Compliance Register" ? (
          // Placeholder for the other tabs (add their content here later)
          <div className={`${CARD} p-4`}>
            <p className="py-10 text-center text-xs text-slate-500">
              {tab} will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Search + filters */}
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 md:grid-cols-[1fr_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search Records, Categories or Reference Number"
                  className={`${field} pl-9`}
                />
              </div>

              <button
                type="button"
                onClick={() => setFilterOpen(true)} // CHANGED: opens the Filter modal
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </button>
            </div>

            {/* Records table (scrolls sideways on small screens) */}
            <div className={`${CARD} p-4`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-250 text-left text-[11px]">
                  <thead className="uppercase text-slate-400">
                    <tr>
                      <th className={th}>Compliance / Record</th>
                      <th className={`${th} text-center`}>Category</th>
                      <th className={`${th} text-center`}>Related Document</th>
                      <th className={`${th} text-center`}>Responsible</th>
                      <th className={`${th} text-center`}>Due / Renewal</th>
                      <th className={`${th} text-center`}>Last Update</th>
                      <th className={`${th} text-center`}>Status</th>
                      <th className={`${th} text-center`}>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pageRows.map((r) => (
                      <tr key={r.id} className="hover:bg-white/2">
                        {/* Record name (orange) with reference number */}
                        <td className={td}>
                          <p className="font-semibold text-orange-400">
                            {r.name}
                          </p>
                          <p className="text-[10px] text-slate-400">{r.code}</p>
                        </td>

                        <td className={`${td} text-center text-slate-300`}>
                          {r.category}
                        </td>

                        {/* Related document: teal, file link, or missing (red) */}
                        <td className={`${td} text-center font-medium`}>
                          {!r.document ? (
                            <span className="text-red-400">
                              Missing Document
                            </span>
                          ) : r.isFile ? (
                            <span className="text-orange-400 underline">
                              {r.document}
                            </span>
                          ) : (
                            <span className="inline-block max-w-40 whitespace-normal text-teal-400">
                              {r.document}
                            </span>
                          )}
                        </td>

                        <td className={`${td} text-center text-slate-300`}>
                          {r.responsible}
                        </td>
                        <td className={`${td} text-center text-slate-300`}>
                          {r.dueDate}
                        </td>
                        <td className={`${td} text-center text-slate-300`}>
                          {r.lastUpdate}
                        </td>

                        {/* Status */}
                        <td className={`${td} text-center`}>
                          <StatusBadge tone={statusTone[r.status]}>
                            {r.status}
                          </StatusBadge>
                        </td>

                        {/* Actions */}
                        <td className={`${td} text-center`}>
                          <button
                            type="button"
                            onClick={(e) => openMenu(e, r.id)}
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
                          No records found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
                <span>
                  Showing {start}-{end} of {list.length} records
                </span>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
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
                      className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                        p === page
                          ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                          : "border-[#272D39] hover:bg-white/5"
                      }`}
                    >
                      {p}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    aria-label="Next page"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </motion.section>

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ key, label, icon: Icon, danger }) => (
            <button
              key={key}
              type="button"
              onClick={() => onMenuAction(key, menu.id)}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${
                danger
                  ? "text-red-400 hover:bg-red-500/10"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* View Records modal (opens when viewing has a record) */}
      <ViewComplianceRecordModal
        open={viewing !== null}
        record={viewing ?? undefined}
        onClose={() => setViewing(null)}
        onEdit={(rec) => {
          setViewing(null);
          setEditing(records.find((r) => r.id === rec.id) ?? null);
        }}
        onDelete={(rec) => {
          setRecords((prev) => prev.filter((r) => r.id !== rec.id));
          setViewing(null);
        }}
      />

      {/* Edit Records modal (opens when editing has a record) */}
      <EditComplianceRecordModal
        open={editing !== null}
        record={editing}
        onClose={() => setEditing(null)}
        onSave={onSaveRecord}
      />

      {/* ADDED: Filter modal (opens when filterOpen is true) */}
      <FilterLegalComplianceModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        statuses={FILTER_STATUSES}
        onApply={(f) => {
          setFilters(f);
          // Go back to the first page after filtering
          setPage(1);
        }}
      />

      {/* ADDED: Add Record modal (opens when recordOpen is true) */}
      <AddComplianceRecordModal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        onSave={(data) => console.log(data)}
      />
    </div>
  );
}