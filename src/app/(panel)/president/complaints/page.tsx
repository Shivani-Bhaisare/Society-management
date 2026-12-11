"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ClipboardList,
  AlertCircle,
  Wrench,
  CheckCircle2,
  FilePlus2,
  PauseCircle,
  Archive,
  UserCheck,
  Search,
  SlidersHorizontal,
  Plus,
  Upload,
  MoreVertical,
  Eye,
  UserPlus,
  RefreshCw,
  XCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
// ADDED: import the Add Complaint drawer (change the path to match your folder)
import AddNewComplaintDrawer from "@/Components/AddNewComplaintDrawer";
// ADDED: import the View Details modal
import ViewComplaintDetailsModal from "@/Components/ViewComplaintDetailsModal";
// ADDED: import the Filter modal + its types
import FilterComplaintsModal, {
  type ComplaintFilterValues,
  EMPTY_COMPLAINT_FILTERS,
} from "@/Components/FilterComplaintsModal";

/* ---------- Animation (same as accounting page) ---------- */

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

/* ---------- Pagination ---------- */

// ADDED: 10 complaints per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type Priority = "Urgent" | "High" | "Medium" | "Low";
type ComplaintStatus =
  | "New"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

type Complaint = {
  id: number;
  code: string;
  title: string;
  category: string;
  resident: string;
  flat: string;
  priority: Priority;
  assignedTo: string;
  created: string;
  due: string;
  status: ComplaintStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as accounting)
const stats = [
  {
    label: "Total Complaints",
    value: "155",
    sub: "All Complaints in Selected Period",
    subC: "text-blue-400",
    icon: ClipboardList,
    c: "#3B82F6",
  },
  {
    label: "Open Complaints",
    value: "80",
    sub: "Awaiting Resolution",
    subC: "text-orange-400",
    icon: AlertCircle,
    c: "#F59E0B",
  },
  {
    label: "In Progress",
    value: "25",
    sub: "Currently Being Addressed",
    subC: "text-violet-400",
    icon: Wrench,
    c: "#6C63FF",
  },
  {
    label: "Resolved",
    value: "100",
    sub: "Marked Resolved This Period",
    subC: "text-emerald-400",
    icon: CheckCircle2,
    c: "#10B981",
  },
];

// Status overview mini cards
const overview = [
  { label: "New", value: "18", icon: FilePlus2, c: "#3B82F6" },
  { label: "In Progress", value: "25", icon: Wrench, c: "#A855F7" },
  { label: "On Hold", value: "05", icon: PauseCircle, c: "#F59E0B" },
  { label: "Resolved", value: "15", icon: CheckCircle2, c: "#10B981" },
  { label: "Closed", value: "80", icon: Archive, c: "#94A3B8" },
  { label: "Assigned", value: "10", icon: UserCheck, c: "#6C63FF" },
];

// Complaint rows
const complaints: Complaint[] = [
  {
    id: 1,
    code: "CMP-258741",
    title: "Water Leakage in Bathroom",
    category: "Plumbing",
    resident: "Amit Sharma",
    flat: "Tower A Flat 420",
    priority: "High",
    assignedTo: "Ramesh Kumar",
    created: "20-Oct-2026",
    due: "22-Oct-2026",
    status: "In Progress",
  },
  {
    id: 2,
    code: "CMP-258742",
    title: "Lift Not Working",
    category: "Lift & Elevator",
    resident: "Priya Verma",
    flat: "Tower A Flat 420",
    priority: "Urgent",
    assignedTo: "Maintenance Supervisor",
    created: "20-Oct-2026",
    due: "22-Oct-2026",
    status: "Assigned",
  },
  {
    id: 3,
    code: "CMP-258743",
    title: "Corridor Lights Not Working",
    category: "Electrical",
    resident: "Rahul Mehta",
    flat: "Tower A Flat 820",
    priority: "Medium",
    assignedTo: "Electrician",
    created: "20-Oct-2026",
    due: "22-Oct-2026",
    status: "New",
  },
  {
    id: 4,
    code: "CMP-258744",
    title: "Garbage Collection Delay",
    category: "Housekeeping",
    resident: "Neha Jain",
    flat: "Tower C Flat 120",
    priority: "Low",
    assignedTo: "Housekeeping Team",
    created: "20-Oct-2026",
    due: "22-Oct-2026",
    status: "Resolved",
  },
  {
    id: 5,
    code: "CMP-258745",
    title: "Unauthorized Parking",
    category: "Parking",
    resident: "Suresh Patel",
    flat: "Tower B Flat 320",
    priority: "Medium",
    assignedTo: "Security Supervisor",
    created: "20-Oct-2026",
    due: "22-Oct-2026",
    status: "Closed",
  },
];

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "violet" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const priorityTone: Record<Priority, Tone> = {
  Urgent: "red",
  High: "orange",
  Medium: "orange",
  Low: "green",
};

const statusTone: Record<ComplaintStatus, Tone> = {
  New: "violet",
  Assigned: "violet",
  "In Progress": "blue",
  Resolved: "green",
  Closed: "gray",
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

/* ---------- Shared styles (same as accounting page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style (Export / Filters)
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Row action menu items
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Assign Staff", icon: UserPlus, danger: false },
  { label: "Change Status", icon: RefreshCw, danger: false },
  { label: "Close Complaint", icon: XCircle, danger: true },
];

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
    <div className="flex items-start justify-between gap-3">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

/* ---------- Page ---------- */

export default function ComplaintsHelpdeskPage() {
  const [query, setQuery] = useState("");
  // ADDED: current page of the complaints table
  const [page, setPage] = useState(1);
  // ADDED: controls whether the Add Complaint drawer is open
  const [formOpen, setFormOpen] = useState(false);
  // ADDED: View Details modal (open flag + selected complaint, kept separate so the close animation plays)
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selected, setSelected] = useState<Complaint | null>(null);
  // ADDED: Filter modal (open flag + applied filter values)
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<ComplaintFilterValues>(
    EMPTY_COMPLAINT_FILTERS,
  );
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by code, title, category, resident, assignee, priority or status
  // CHANGED: also applies the values from the Filter modal ("" = no filter)
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter((r) => {
      if (filters.status && r.status !== filters.status) return false;
      if (filters.category && r.category !== filters.category) return false;
      if (filters.priority && r.priority !== filters.priority) return false;
      if (filters.staff && r.assignedTo !== filters.staff) return false;
      if (!q) return true;
      return [
        r.code,
        r.title,
        r.category,
        r.resident,
        r.flat,
        r.assignedTo,
        r.priority,
        r.status,
      ].some((v) => v.toLowerCase().includes(q));
    });
  }, [query, filters]);

  // ADDED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / filter / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ADDED: page number buttons: at most 10 at a time, moving with the current page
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

  // ADDED: "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  // Total of all overview counts (used for the segmented progress bar)
  const overviewTotal = overview.reduce((sum, o) => sum + Number(o.value), 0);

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
    // Menu is ~170px wide and ~160px tall; flip up if there is no room below
    const top =
      rect.bottom + 160 > window.innerHeight ? rect.top - 160 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Heading */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">
            Complaints & Helpdesk
          </h1>
          <p className="text-xs text-slate-400">
            Track resident complaints, manage assignments and ensure timely
            resolution of society issues.
          </p>
        </motion.div>
        {/* ADDED: onClick opens the Add Complaint drawer */}

        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Create Complaint
          </button>
          {/* Export first, then Create Complaint */}

          <button type="button" className={outlineBtn + " py-2.5"}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as accounting) */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map(({ label, value, sub, subC, icon: Icon, c }) => (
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
            <p className={`mt-1 text-[10px] ${subC}`}>{sub}</p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* ---------- Status overview ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Status Overview"
          sub="Complaints Distribution By Current Status"
          right={
            <a
              href="#"
              className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
            >
              View Report <ArrowRight className="h-3 w-3" />
            </a>
          }
        />

        <div className={`${CARD} p-4`}>
          {/* Mini status cards */}
          <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 lg:grid-cols-6">
            {overview.map(({ label, value, icon: Icon, c }) => (
              <div
                key={label}
                className="relative overflow-hidden rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                {/* Colored accent bar on the left */}
                <span
                  className="absolute inset-y-0 left-0 w-[3px]"
                  style={{ background: c }}
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-lg font-bold leading-none">{value}</p>
                  <Icon className="h-3.5 w-3.5" style={{ color: c }} />
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">{label}</p>
              </div>
            ))}
          </div>

          {/* Segmented progress bar */}
          <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            {overview.map(({ label, value, c }) => (
              <span
                key={label}
                title={`${label}: ${value}`}
                style={{
                  width: `${(Number(value) / overviewTotal) * 100}%`,
                  background: c,
                }}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* ---------- Complaints records ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Complaints Records"
          sub="Manage and track all resident complaints."
          right={
            // Legend (hidden on very small screens)
            <div className="hidden shrink-0 items-center gap-3 text-[10px] text-slate-400 min-[480px]:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-red-400" /> Urgent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />{" "}
                Overdue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" /> Due
                today
              </span>
            </div>
          }
        />

        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              // CHANGED: a new search starts from page 1
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by: Complaint, Resident, Category..."
              className={`${field} pl-9`}
            />
          </div>
          {/* ADDED: onClick opens the Filter modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className={outlineBtn}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Table */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-275 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Complaint</th>
                  <th className={`${th} text-center`}>Category</th>
                  <th className={th}>Resident / Flat</th>
                  <th className={`${th} text-center`}>Priority</th>
                  <th className={th}>Assigned To</th>
                  <th className={`${th} text-center`}>Created</th>
                  <th className={`${th} text-center`}>Due Date</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {/* CHANGED: only the 10 rows of the current page */}
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Complaint code + title */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium text-amber-400">
                          {r.code}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {r.title}
                        </span>
                      </span>
                    </td>

                    {/* Category */}
                    <td className={`${td} text-center text-slate-300`}>
                      {r.category}
                    </td>

                    {/* Resident + flat */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium">{r.resident}</span>
                        <span className="block text-[10px] text-slate-400">
                          {r.flat}
                        </span>
                      </span>
                    </td>

                    {/* Priority */}
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={priorityTone[r.priority]}>
                        {r.priority}
                      </StatusBadge>
                    </td>

                    {/* Assigned staff (name only, no image) */}
                    <td className={`${td} text-slate-300`}>{r.assignedTo}</td>

                    {/* Dates */}
                    <td className={`${td} text-center text-slate-300`}>
                      {r.created}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.due}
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
                      colSpan={9}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No complaints found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} complaints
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
      </motion.section>

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ label, icon: Icon, danger }) => (
            <button
              key={label}
              type="button"
              // ADDED: View Details opens the details modal for the selected row
              onClick={() => {
                if (label === "View Details") {
                  setSelected(complaints.find((c) => c.id === menu.id) ?? null);
                  setDetailsOpen(true);
                }
                setMenu(null);
              }}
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

      {/* ADDED: Add Complaint drawer (opens when formOpen is true) */}
      <AddNewComplaintDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: View Details modal (opens when detailsOpen is true) */}
      <ViewComplaintDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        data={selected}
        onResolve={(d) => console.log("resolve", d)}
      />

      {/* ADDED: Filter modal (opens when filterOpen is true) */}
      <FilterComplaintsModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={(data) => {
          setFilters(data);
          setPage(1); // new filters start from page 1
        }}
      />
    </div>
  );
}