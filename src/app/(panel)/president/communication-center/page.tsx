"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  MessageSquare,
  Send,
  CalendarClock,
  XCircle,
  Search,
  SlidersHorizontal,
  Plus,
  MoreVertical,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
// Create / Edit Communication drawer (change the path to match your folder)
import AddCreateCommunicationModal, {
  type CommunicationPayload,
} from "@/Components/AddCreateCommunicationModal";
// View Details drawer
import ViewCommunicationDetailsModal from "@/Components/ViewCommunicationDetailsModal";
// ADDED: import the Filter drawer and its types
import FilterCommunicationModal, {
  EMPTY_FILTERS,
  type CommunicationFilters,
} from "@/Components/FilterCommunicationModal";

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

const PAGE_SIZE = 10; // 10 communications per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type CommStatus = "Sent" | "Scheduled" | "Failed" | "Draft";

type Communication = {
  id: number;
  title: string;
  code: string;
  channel: string;
  audience: string;
  createdBy: string;
  date: string;
  // time of creation (shown in View Details as "Created On")
  time: string;
  status: CommStatus;
  // message body (used to pre-fill the Edit form)
  message: string;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as accounting)
const stats = [
  { label: "Total Communication", value: "250", sub: "All Channels", subC: "text-blue-400", icon: MessageSquare, c: "#3B82F6" },
  { label: "Sent", value: "150", sub: "30% Of Total", subC: "text-emerald-400", icon: Send, c: "#10B981" },
  { label: "Scheduled", value: "12", sub: "Next 7 Days", subC: "text-orange-400", icon: CalendarClock, c: "#F59E0B" },
  { label: "Failed", value: "04", sub: "Needs Attention", subC: "text-red-400", icon: XCircle, c: "#EF4444" },
];

// Communication history rows
const communications: Communication[] = [
  { id: 1, title: "Monthly Maintenance Reminder", code: "CDM-0248", channel: "App Notification", audience: "Entire Society", createdBy: "Rahul Sharma", date: "24-Oct-2026", time: "10:15 AM", status: "Sent", message: "Dear residents, please pay your monthly maintenance before the 10th to avoid late fees." },
  { id: 2, title: "Water Supply Interruption Notice", code: "CDM-0247", channel: "SMS", audience: "Tower B", createdBy: "Anita Verma", date: "24-Oct-2026", time: "09:40 AM", status: "Scheduled", message: "Water supply in Tower B will be interrupted tomorrow from 10 AM to 2 PM for tank cleaning." },
  { id: 3, title: "Annual General Meeting Notice", code: "CDM-0246", channel: "Email", audience: "Owners", createdBy: "Rahul Sharma", date: "24-Oct-2026", time: "09:10 AM", status: "Sent", message: "The Annual General Meeting will be held on 15 Nov at the clubhouse. All owners are requested to attend." },
  { id: 4, title: "Lift Maintenance Update", code: "CDM-0245", channel: "WhatsApp", audience: "Tower A", createdBy: "Vikram Singh", date: "24-Oct-2026", time: "08:55 AM", status: "Failed", message: "Lift 2 in Tower A is under maintenance today. Please use the other lifts." },
  { id: 5, title: "Society Fire Drill Announcement", code: "CDM-0244", channel: "Notice Board", audience: "Entire Society", createdBy: "Security Desk", date: "24-Oct-2026", time: "08:30 AM", status: "Draft", message: "A fire drill is scheduled for 14 Nov at 10 AM. All residents must assemble at the main ground." },
];

// Filter options
const channelOptions = ["All Channels", "App Notification", "SMS", "Email", "WhatsApp", "Notice Board"];
const statusOptions = ["All Status", "Sent", "Scheduled", "Failed", "Draft"];

// Audience chips used by the form (also used as the Audience Type filter options)
const audienceChips = [
  "Entire Society", "Tower", "Floor", "Selected Flats", "Owners",
  "Tenants", "Committee", "Staff", "Security",
];

// "Tower B" -> ["Tower"], "Owners" -> ["Owners"], unknown -> ["Entire Society"]
const toAudienceList = (text: string) => {
  const hit = audienceChips.find((c) =>
    text.toLowerCase().startsWith(c.toLowerCase()),
  );
  return [hit ?? "Entire Society"];
};

// Month names used to read dates like "24-Oct-2026"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ADDED: "24-Oct-2026" -> timestamp (so dates can be compared)
const labelToTime = (label: string) => {
  const [d, m, y] = label.split("-");
  return new Date(Number(y), MONTHS.indexOf(m), Number(d)).getTime();
};

// ADDED: "2026-10-24" (date input value) -> timestamp
const inputToTime = (value: string) => new Date(`${value}T00:00:00`).getTime();

// Format today's date like "24-Oct-2026"
const todayLabel = () => {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-GB", { month: "short" });
  return `${day}-${month}-${d.getFullYear()}`;
};

// Format the current time like "10:15 AM"
const nowTimeLabel = () =>
  new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const statusTone: Record<CommStatus, Tone> = {
  Sent: "green",
  Scheduled: "blue",
  Failed: "red",
  Draft: "gray",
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

// Outline button style (Filters)
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Gradient primary button style
const primaryBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Row action menu items (the last one is shown in red with danger: true)
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Edit", icon: Pencil, danger: false },
  { label: "Delete", icon: Trash2, danger: true },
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

// Select dropdown with a custom chevron
function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`${field} cursor-pointer appearance-none pr-8`}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Page ---------- */

export default function CommunicationCenterPage() {
  // Table rows are state so Create / Edit can update the list
  const [rows, setRows] = useState<Communication[]>(communications);

  // Controls whether the Create / Edit drawer is open
  const [formOpen, setFormOpen] = useState(false);

  // The row being edited (null = create mode)
  const [editing, setEditing] = useState<Communication | null>(null);

  // The row whose View Details drawer is open (null = closed)
  const [viewing, setViewing] = useState<Communication | null>(null);

  // ADDED: controls whether the Filter drawer is open
  const [filterOpen, setFilterOpen] = useState(false);

  // CHANGED: one shared filters object (top dropdowns + Filter drawer use it)
  const [filters, setFilters] = useState<CommunicationFilters>(EMPTY_FILTERS);

  const [query, setQuery] = useState("");

  // ADDED: current page number for the pagination
  const [page, setPage] = useState(1);

  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // ADDED: unique creator names for the "Created By" filter dropdown
  const creatorOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.createdBy))),
    [rows],
  );

  // CHANGED: filter by search text + every field in the filters object
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const from = filters.fromDate ? inputToTime(filters.fromDate) : null;
    const to = filters.toDate ? inputToTime(filters.toDate) : null;

    return rows.filter((r) => {
      const matchQuery =
        !q ||
        [r.title, r.code, r.channel, r.audience, r.createdBy, r.status].some(
          (v) => v.toLowerCase().includes(q),
        );
      const matchChannel = !filters.channel || r.channel === filters.channel;
      const matchStatus = !filters.status || r.status === filters.status;
      const matchCreator =
        !filters.createdBy || r.createdBy === filters.createdBy;
      const matchAudience =
        !filters.audience ||
        r.audience.toLowerCase().startsWith(filters.audience.toLowerCase());

      const rowTime = labelToTime(r.date);
      const matchFrom = from === null || rowTime >= from;
      const matchTo = to === null || rowTime <= to;

      return (
        matchQuery &&
        matchChannel &&
        matchStatus &&
        matchCreator &&
        matchAudience &&
        matchFrom &&
        matchTo
      );
    });
  }, [rows, query, filters]);

  // ADDED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: a new search or a new filter always starts from page 1
  useEffect(() => {
    setPage(1);
  }, [query, filters]);

  // ADDED: keep the current page valid when the list gets shorter (delete / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ADDED: page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // ADDED: "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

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
    // Menu is ~170px wide and ~130px tall; flip up if there is no room below
    const top =
      rect.bottom + 130 > window.innerHeight ? rect.top - 130 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Open the form empty (create mode)
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  // Handle a menu item click
  // View Details opens the details drawer, Edit opens the form with the row data
  const onMenuAction = (label: string, id: number) => {
    const row = rows.find((r) => r.id === id) ?? null;
    if (label === "View Details") setViewing(row);
    if (label === "Edit") {
      setEditing(row);
      setFormOpen(true);
    }
    setMenu(null);
  };

  // Save from the form (replace the row when editing, add a new row otherwise)
  const handleSave = (data: CommunicationPayload) => {
    const newStatus: CommStatus = data.action === "draft" ? "Draft" : "Sent";
    const audience = data.audience.join(", ");

    if (editing) {
      setRows((p) =>
        p.map((r) =>
          r.id === editing.id
            ? {
                ...r,
                title: data.title,
                message: data.message,
                channel: data.channel,
                audience,
                status: newStatus,
              }
            : r,
        ),
      );
    } else {
      const nextNo =
        Math.max(...rows.map((r) => parseInt(r.code.replace("CDM-", ""), 10))) +
        1;
      setRows((p) => [
        {
          id: data.id,
          title: data.title,
          message: data.message,
          code: `CDM-${String(nextNo).padStart(4, "0")}`,
          channel: data.channel,
          audience,
          createdBy: "Rahul Sharma",
          date: todayLabel(),
          time: nowTimeLabel(),
          status: newStatus,
        },
        ...p,
      ]);
    }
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
          <h1 className="text-xl font-bold sm:text-2xl">Communication Center</h1>
          <p className="text-xs text-slate-400">
            Manage society announcements and resident communication from one
            place.
          </p>
        </motion.div>

        <motion.div variants={item} className="flex items-center gap-2">
          <button type="button" onClick={openCreate} className={primaryBtn}>
            <Plus className="h-3.5 w-3.5" /> Create Communication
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

      {/* ---------- Communication history ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Communication History"
          sub={`${list.length} Illustrative Records Shown`}
        />

        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-2 lg:grid-cols-[1fr_160px_160px_auto]">
          <div className="relative min-[480px]:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Title or Reference..."
              className={`${field} pl-9`}
            />
          </div>
          {/* CHANGED: top dropdowns read / write the shared filters object */}
          <Select
            value={filters.channel || "All Channels"}
            onChange={(v) =>
              setFilters((p) => ({
                ...p,
                channel: v === "All Channels" ? "" : v,
              }))
            }
            options={channelOptions}
            label="Filter by channel"
          />
          <Select
            value={filters.status || "All Status"}
            onChange={(v) =>
              setFilters((p) => ({
                ...p,
                status: v === "All Status" ? "" : v,
              }))
            }
            options={statusOptions}
            label="Filter by status"
          />
          {/* CHANGED: onClick opens the Filter drawer */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className={`${outlineBtn} min-[480px]:col-span-2 lg:col-span-1`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Table */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-225 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Communication Title</th>
                  <th className={`${th} text-center`}>Channel</th>
                  <th className={`${th} text-center`}>Audience</th>
                  <th className={`${th} text-center`}>Created By</th>
                  <th className={`${th} text-center`}>Date</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {/* CHANGED: only the rows of the current page are shown */}
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Title + reference code */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium text-cyan-400">
                          {r.title}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {r.code}
                        </span>
                      </span>
                    </td>

                    <td className={`${td} text-center text-slate-300`}>
                      {r.channel}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.audience}
                    </td>
                    <td className={`${td} text-center font-medium text-amber-400`}>
                      {r.createdBy}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.date}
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
                      colSpan={7}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No communications found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination (10 rows per page, pages grow with the data, same as Committee) */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} communications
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
              onClick={() => onMenuAction(label, menu.id)}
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

      {/* Create / Edit Communication drawer (edit mode when "initial" is passed) */}
      <AddCreateCommunicationModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        initial={
          editing
            ? {
                id: editing.id,
                title: editing.title,
                message: editing.message,
                channel: editing.channel,
                audience: toAudienceList(editing.audience),
              }
            : null
        }
      />

      {/* View Details drawer (opens when a row is selected) */}
      <ViewCommunicationDetailsModal
  open={viewing !== null}
  onClose={() => setViewing(null)}
  communication={
    viewing
      ? {
          title: viewing.title,
          channel: viewing.channel,
          status: viewing.status,
          audience: viewing.audience,
          createdOn: `${viewing.date}, ${viewing.time}`,
          createdBy: viewing.createdBy,
          message: viewing.message, // ADDED: show the message filled in the form
        }
      : null
  }
/>

      {/* ADDED: Filter drawer (Apply Filters updates the shared filters object) */}
      <FilterCommunicationModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={setFilters}
        values={filters}
        channels={channelOptions.slice(1)}
        audiences={audienceChips}
        statuses={statusOptions.slice(1)}
        creators={creatorOptions}
      />
    </div>
  );
}