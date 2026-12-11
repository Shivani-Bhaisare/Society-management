"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Users,
  Clock,
  UserCheck,
  ShieldAlert,
  Search,
  SlidersHorizontal,
  Upload,
  MoreVertical,
  Eye,
  DoorOpen,
  TriangleAlert,
  ArrowRight,
  Clock3,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
// View Details popup (change this path to where you saved the modal file)
import ViewVisitorDetailsModal, {
  type ViewableVisitor,
} from "@/Components/ViewVisitorDetailsModal";
// ADDED: import the Filter Visitor & Security modal (change the path to where you saved the file)
import FilterVisitorSecurityModal from "@/Components/FilterVisitorSecurityModal";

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

// ADDED: 10 visitors per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type VisitStatus =
  | "Approved"
  | "Entry Recorded"
  | "Awaiting Approval"
  | "Checked In"
  | "Checked Out";

type LiveEntry = {
  id: number;
  name: string;
  avatar: string;
  role: string;
  flat: string;
  resident: string;
  date: string;
  gate: string;
  status: VisitStatus;
};

type VisitorRecord = {
  id: number;
  visitorId: string;
  name: string;
  avatar: string;
  type: string;
  flat: string;
  enter: string;
  exit: string;
  gate: string;
  status: VisitStatus;
  // Optional extra details shown in the View Details popup
  approval?: string;
  purpose?: string;
  vehicleNumber?: string;
  mobile?: string;
  notes?: string;
};

/* ---------- Data (replace with API data later) ---------- */

// Stat cards (same card design as accounting)
const stats = [
  { label: "Visitors Today", value: "188", sub: "Total Entries Recorded Today", subC: "text-blue-400", icon: Users, c: "#3B82F6" },
  { label: "Awaiting Approval", value: "80", sub: "Visitors Waiting For Confirmation", subC: "text-orange-400", icon: Clock, c: "#F59E0B" },
  { label: "Currently Inside", value: "25", sub: "Visitors With Active Entry Records", subC: "text-emerald-400", icon: UserCheck, c: "#10B981" },
  { label: "Security Alerts", value: "05", sub: "Incidents Requiring Attention", subC: "text-red-400", icon: ShieldAlert, c: "#EF4444" },
];

// Live gate activity rows (avatar = image path from the /public folder)
const liveEntries: LiveEntry[] = [
  { id: 1, name: "Dianne Russell", avatar: "/img26.jpg", role: "Guest", flat: "Tower A Flat No 420", resident: "Pledro Kapoor", date: "15 Sep 2026", gate: "Main Gate No 1", status: "Approved" },
  { id: 2, name: "Esther Howard", avatar: "/img14.png", role: "Maintenance Staff", flat: "Tower D Flat No 480", resident: "Anil Kumar", date: "15 Sep 2026", gate: "Service Gate", status: "Entry Recorded" },
  { id: 3, name: "Annette Black", avatar: "/img37.jpg", role: "Delivery", flat: "Tower F Flat No 120", resident: "Pooja Rajan", date: "16 Sep 2026", gate: "Main Gate No 2", status: "Awaiting Approval" },
  { id: 4, name: "Jerome Bell", avatar: "/img15.png", role: "Guest", flat: "Tower A Flat No 420", resident: "Sonam Kapoor", date: "20 Sep 2026", gate: "Main Gate No 1", status: "Checked In" },
  { id: 5, name: "Jane Cooper", avatar: "/img17.png", role: "Guest", flat: "Tower A Flat No 420", resident: "Sonam Kapoor", date: "20 Sep 2026", gate: "Main Gate No 1", status: "Checked Out" },
];

// Visitor records rows
const records: VisitorRecord[] = [
  {
    id: 1, visitorId: "VIS-20688", name: "Kathryn Murphy", avatar: "/img24.jpg", type: "Guest", flat: "Tower A-420", enter: "10:44 AM", exit: "11:44 PM", gate: "Main Gate", status: "Checked In",
    approval: "Resident Approval", purpose: "Parcel Delivery", vehicleNumber: "MP40SG0001", mobile: "+91 8717859885",
  },
  { id: 2, visitorId: "VIS-20689", name: "Annette Black", avatar: "/img37.jpg", type: "Delivery", flat: "Tower S-420", enter: "10:44 AM", exit: "11:44 PM", gate: "Service Gate", status: "Checked Out" },
  { id: 3, visitorId: "VIS-20690", name: "Cody Fisher", avatar: "/img16.png", type: "Guest", flat: "Tower E-420", enter: "10:44 AM", exit: "11:44 PM", gate: "Main Gate", status: "Awaiting Approval" },
  { id: 4, visitorId: "VIS-20691", name: "Eleanor Pena", avatar: "/img15.png", type: "Maintenance Staff", flat: "Tower C-420", enter: "10:44 AM", exit: "11:44 PM", gate: "Main Gate", status: "Checked In" },
  { id: 5, visitorId: "VIS-20692", name: "Guy Hawkins", avatar: "/img17.png", type: "Cab / Rider", flat: "Tower B-420", enter: "10:44 AM", exit: "11:44 PM", gate: "Service Gate", status: "Checked Out" },
];

// Gate status list
const gates = [
  { name: "Main Gate", meta: "Kajal Mehta · On duty · Updated 2m Ago", badge: "Operational", tone: "green" },
  { name: "Service Gate", meta: "Sonas Joshi · On duty · Updated 4m Ago", badge: "Operational", tone: "green" },
  { name: "Gate No 3", meta: "Maintenance · Updated 10m Ago", badge: "Limited Access", tone: "orange" },
] as const;

// Security alerts list
const alerts = [
  { title: "Unknown Visitor Attempted Entry", meta: "Main Gate · 10:45 AM · Medium Severity", badge: "Open", tone: "green", color: "#F59E0B" },
  { title: "Access Denied By Resident", meta: "Tower B · 10:45 AM · Low Severity", badge: "Recorded", tone: "green", color: "#F59E0B" },
  { title: "Unregistered Vehicle At Service Entrance", meta: "Service Gate · 10:45 AM · High Severity", badge: "Action Required", tone: "orange", color: "#EF4444" },
] as const;

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const statusTone: Record<VisitStatus, Tone> = {
  Approved: "green",
  "Entry Recorded": "blue",
  "Awaiting Approval": "orange",
  "Checked In": "blue",
  "Checked Out": "green",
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

// Row action menu items (only View Details for now)
const menuItems = [{ label: "View Details", icon: Eye, danger: false }];

// Fallback avatar colors (used only if the image fails to load)
const avatarColors = ["#3B82F6", "#F59E0B", "#10B981", "#EF4444", "#6C63FF", "#EC4899"];

// Round avatar image with an initials fallback
function Avatar({
  name,
  src,
  index,
}: {
  name: string;
  src: string;
  index: number;
}) {
  const [failed, setFailed] = useState(false);

  if (!failed && src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className="h-7 w-7 shrink-0 rounded-full object-cover"
      />
    );
  }

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  const c = avatarColors[index % avatarColors.length];
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
      style={{ background: `${c}33`, color: c }}
    >
      {initials}
    </span>
  );
}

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

export default function VisitorsSecurityPage() {
  const [query, setQuery] = useState("");
  // ADDED: current page of the visitor records table
  const [page, setPage] = useState(1);
  // ADDED: controls the Filter Visitor & Security modal (open / close)
  const [filterOpen, setFilterOpen] = useState(false);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    key: string;
    top: number;
    left: number;
  } | null>(null);

  // Visitor shown in the View Details popup (null = popup closed)
  const [viewVisitor, setViewVisitor] = useState<ViewableVisitor | null>(null);

  // Search visitor records by id, name, type, flat, gate or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) =>
      [r.visitorId, r.name, r.type, r.flat, r.gate, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query]);

  // ADDED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / API refresh)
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

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>, key: string) => {
    e.stopPropagation();
    if (menu?.key === key) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Menu is ~170px wide and ~52px tall (one item); flip up if there is no room below
    const top =
      rect.bottom + 52 > window.innerHeight ? rect.top - 52 : rect.bottom + 6;
    setMenu({ key, top, left: rect.right - 170 });
  };

  // Open the View Details popup for the row whose key is given ("rec-1" / "live-1")
  const openDetails = (key: string) => {
    const [kind, idText] = key.split("-");
    const id = Number(idText);

    if (kind === "rec") {
      // Row from the Visitor Records table
      const r = records.find((x) => x.id === id);
      if (!r) return;
      setViewVisitor({
        id: r.id,
        visitorId: r.visitorId,
        name: r.name,
        type: r.type,
        flat: r.flat,
        enterTime: r.enter,
        exitTime: r.exit,
        gate: r.gate,
        status: r.status,
        approval: r.approval,
        purpose: r.purpose,
        vehicleNumber: r.vehicleNumber,
        mobile: r.mobile,
        notes: r.notes,
      });
      return;
    }

    // Row from the Live Gate Activity table
    const l = liveEntries.find((x) => x.id === id);
    if (!l) return;
    setViewVisitor({
      id: 1000 + l.id, // offset so it never clashes with record ids
      visitorId: `VIS-${20680 + l.id}`, // temporary id, replace with the API value
      name: l.name,
      type: l.role,
      flat: l.flat,
      enterTime: l.date,
      gate: l.gate,
      status: l.status,
    });
  };

  // Run the clicked menu item
  const handleMenuAction = (label: string) => {
    const key = menu?.key;
    setMenu(null);
    if (label === "View Details" && key) openDetails(key);
  };

  // Reusable action button for both tables
  // - Live Gate Activity ("live-..."): dots only, click opens View Details directly (no text menu)
  // - Visitor Records ("rec-..."): dots open the action menu (View Details only)
  const ActionButton = ({ k }: { k: string }) => (
    <button
      type="button"
      onClick={(e) => {
        if (k.startsWith("live-")) {
          e.stopPropagation();
          setMenu(null);
          openDetails(k);
        } else {
          openMenu(e, k);
        }
      }}
      aria-label={k.startsWith("live-") ? "View details" : "Open actions menu"}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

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
          <h1 className="text-xl font-bold sm:text-2xl">Visitors & Security</h1>
          <p className="text-xs text-slate-400">
            Monitor gate activity, manage visitor approvals, and maintain a
            secure community.
          </p>
        </motion.div>

        <motion.div variants={item} className="flex items-center gap-2">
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

      {/* ---------- Live gate activity ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Live Gate Activity"
          sub="Recent Visitor Entries Across all Gates"
          right={
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Updated Just Now
            </span>
          }
        />

        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-225 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Guest / Delivery Name</th>
                  <th className={`${th} text-center`}>Visiting Flat</th>
                  <th className={`${th} text-center`}>Date</th>
                  <th className={`${th} text-center`}>Gate</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {liveEntries.map((r, i) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Visitor image + name + role */}
                    <td className={td}>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={r.name} src={r.avatar} index={i} />
                        <span className="block leading-tight">
                          <span className="block font-medium">{r.name}</span>
                          <span className="block text-[10px] text-slate-400">
                            {r.role}
                          </span>
                        </span>
                      </span>
                    </td>

                    {/* Flat + resident name */}
                    <td className={`${td} text-center`}>
                      <span className="block leading-tight">
                        <span className="block font-medium text-slate-300">
                          {r.flat}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {r.resident}
                        </span>
                      </span>
                    </td>

                    <td className={`${td} text-center text-slate-300`}>
                      {r.date}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.gate}
                    </td>
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={statusTone[r.status]}>
                        {r.status}
                      </StatusBadge>
                    </td>
                    <td className={`${td} text-center`}>
                      <ActionButton k={`live-${r.id}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </motion.section>

      {/* ---------- Visitor records ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Visitor Records"
          sub="Search and Manage Today's Visitor Entries"
          right={
            <button type="button" className={outlineBtn}>
              <Upload className="h-3.5 w-3.5" /> Export
            </button>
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
              placeholder="Search by: Visitor, Flat, Gate, Status..."
              className={`${field} pl-9`}
            />
          </div>
          {/* ADDED: onClick opens the Filter Visitor & Security modal */}
          <button
            type="button"
            className={outlineBtn}
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-250 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Visitor ID</th>
                  <th className={th}>Visitor Name</th>
                  <th className={`${th} text-center`}>Type</th>
                  <th className={`${th} text-center`}>Visiting Flat</th>
                  <th className={`${th} text-center`}>Enter Time</th>
                  <th className={`${th} text-center`}>Exit Time</th>
                  <th className={`${th} text-center`}>Gate</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {/* CHANGED: only the 10 rows of the current page */}
                {pageRows.map((r, i) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    <td className={`${td} font-medium`}>{r.visitorId}</td>
                    <td className={td}>
                      <span className="flex items-center gap-2">
                        <Avatar name={r.name} src={r.avatar} index={i} />
                        <span className="font-medium">{r.name}</span>
                      </span>
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.type}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.flat}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.enter}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.exit}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.gate}
                    </td>
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={statusTone[r.status]}>
                        {r.status}
                      </StatusBadge>
                    </td>
                    <td className={`${td} text-center`}>
                      <ActionButton k={`rec-${r.id}`} />
                    </td>
                  </tr>
                ))}

                {list.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No visitor records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} visitors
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

      {/* ---------- Gate status + security alerts ---------- */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {/* Gate status */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Gate Status"
            sub="Current Access Point Status"
            right={
              <a
                href="#"
                className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
              >
                View Gate Logs <ArrowRight className="h-3 w-3" />
              </a>
            }
          />
          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {gates.map((g) => (
              <div
                key={g.name}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-500/15 text-blue-400">
                    <DoorOpen className="h-3.5 w-3.5" />
                  </span>
                  <span className="block min-w-0 leading-tight">
                    <span className="block truncate text-xs font-medium">
                      {g.name}
                    </span>
                    <span className="block truncate text-[10px] text-slate-400">
                      {g.meta}
                    </span>
                  </span>
                </span>
                <StatusBadge tone={g.tone}>{g.badge}</StatusBadge>
              </div>
            ))}

            <p className="mt-auto flex items-center gap-1.5 pt-1 text-[10px] text-amber-400">
              <Clock3 className="h-3 w-3" /> Last gate log update: 10:45:32 AM
            </p>
          </div>
        </motion.section>

        {/* Security alerts */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Security Alerts"
            sub="Items Requiring Attention"
            right={
              <a
                href="#"
                className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
              >
                View All Alerts <ArrowRight className="h-3 w-3" />
              </a>
            }
          />
          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {alerts.map((a) => (
              <div
                key={a.title}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                    style={{ background: `${a.color}26`, color: a.color }}
                  >
                    <TriangleAlert className="h-3.5 w-3.5" />
                  </span>
                  <span className="block min-w-0 leading-tight">
                    <span className="block truncate text-xs font-medium">
                      {a.title}
                    </span>
                    <span className="block truncate text-[10px] text-slate-400">
                      {a.meta}
                    </span>
                  </span>
                </span>
                <StatusBadge tone={a.tone}>{a.badge}</StatusBadge>
              </div>
            ))}
          </div>
        </motion.section>
      </motion.div>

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
              onClick={() => handleMenuAction(label)}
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

      {/* View Details popup (opens from the "View Details" menu item or the live dots button) */}
      <ViewVisitorDetailsModal
        visitor={viewVisitor}
        onClose={() => setViewVisitor(null)}
      />

      {/* ADDED: Filter Visitor & Security modal (opens when filterOpen is true) */}
      <FilterVisitorSecurityModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />
    </div>
  );
}