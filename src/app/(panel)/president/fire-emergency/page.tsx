"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Siren,
  Flame,
  CheckCircle2,
  Phone,
  MapPin,
  User,
  CalendarDays,
  Search,
  Plus,
  MoreVertical,
  Eye,
  ClipboardCheck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  XCircle, // ADDED: icon for the Cancel Drill button
} from "lucide-react";
// ADDED: import the Log Emergency drawer (change the path to match your folder)
import AddEmergencyLogModal from "@/Components/AddEmergencyLogModal";
// ADDED: import the View Details modal
import ViewFireDetailsModal from "@/Components/ViewFireDetailsModal";
// ADDED: import the Add Equipment popup
import AddEquipmentModal from "@/Components/AddEquipmentModal";
// ADDED: import the Add Emergency Contact drawer
import AddEmergencyContactModal from "@/Components/AddEmergencyContactModal";
// ADDED: import the Add Schedule Fire Drill modal
import AddScheduleFireDrillModal from "@/Components/AddScheduleFireDrillModal";
// ADDED: import the Cancel Drill confirm popup
import CancelDrillModal from "@/Components/CancelDrillModal";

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

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 incidents per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type IncidentStatus = "Resolved" | "In Progress";
type EquipmentStatus = "Operational" | "Inspection Due" | "Attention Required";
type ContactStatus = "Available" | "On Duty" | "24/7";

type Incident = {
  id: number;
  code: string;
  type: string;
  location: string;
  reportedAt: string;
  reportedBy: string;
  team: string;
  status: IncidentStatus;
};

type Equipment = {
  id: number;
  code: string;
  name: string;
  location: string;
  lastInspection: string;
  nextInspection: string;
  status: EquipmentStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as accounting)
const stats = [
  {
    label: "Active Emergency",
    value: "00",
    sub: "All Clear",
    subC: "text-red-400",
    icon: Siren,
    c: "#EF4444",
  },
  {
    label: "Fire Safety Equipment",
    value: "20",
    sub: "20 Operational",
    subC: "text-blue-400",
    icon: Flame,
    c: "#3B82F6",
  },
  {
    label: "Drills Completed",
    value: "03",
    sub: "This Year",
    subC: "text-emerald-400",
    icon: CheckCircle2,
    c: "#10B981",
  },
  {
    label: "Emergency Contact",
    value: "10",
    sub: "10 Available Now",
    subC: "text-violet-400",
    icon: Phone,
    c: "#6C63FF",
  },
];

// Emergency alert form options
const emergencyTypes = [
  "Fire",
  "Medical",
  "Gas Leak",
  "Lift Emergency",
  "Security",
  "Water Leakage",
];
const audiences = [
  "Security Teams",
  "All Residents",
  "Committee Members",
  "Maintenance Team",
  "Tower A Residents",
];

// Emergency incident rows
const incidents: Incident[] = [
  {
    id: 1,
    code: "EM-2026-014",
    type: "Water Leakage",
    location: "Tower A Floor 4",
    reportedAt: "22-Oct-2026 10:42 AM",
    reportedBy: "Resident - B-420",
    team: "Maintenance",
    status: "Resolved",
  },
  {
    id: 2,
    code: "EM-2026-013",
    type: "Medical",
    location: "Clubhouse Ground Floor",
    reportedAt: "22-Oct-2026 10:42 AM",
    reportedBy: "Staff Clubhouse",
    team: "Security Team",
    status: "Resolved",
  },
  {
    id: 3,
    code: "EM-2026-012",
    type: "Lift Emergency",
    location: "Tower A Lift 4",
    reportedAt: "22-Oct-2026 10:42 AM",
    reportedBy: "Security Desk",
    team: "First Response",
    status: "In Progress",
  },
  {
    id: 4,
    code: "EM-2026-011",
    type: "Security",
    location: "Main Gate",
    reportedAt: "22-Oct-2026 10:42 AM",
    reportedBy: "Security Supervisor",
    team: "Security Team",
    status: "Resolved",
  },
  {
    id: 5,
    code: "EM-2026-010",
    type: "Gas Leak",
    location: "Gate 2",
    reportedAt: "22-Oct-2026 10:42 AM",
    reportedBy: "Guard on Duty",
    team: "Fire Response Team",
    status: "Resolved",
  },
];

// Fire safety equipment rows
const equipment: Equipment[] = [
  {
    id: 1,
    code: "FE-A-021",
    name: "Fire Extinguisher (ABC, 6kg)",
    location: "Tower A Floor 1",
    lastInspection: "22-Oct-2026",
    nextInspection: "22-Oct-2027",
    status: "Operational",
  },
  {
    id: 2,
    code: "FE-A-022",
    name: "Fire Alarm Panel",
    location: "Main Security Room",
    lastInspection: "22-Oct-2026",
    nextInspection: "22-Oct-2027",
    status: "Operational",
  },
  {
    id: 3,
    code: "FE-A-023",
    name: "Smoke Detector",
    location: "Tower A Floor 5",
    lastInspection: "22-Oct-2026",
    nextInspection: "22-Oct-2027",
    status: "Inspection Due",
  },
  {
    id: 4,
    code: "FE-A-024",
    name: "Fire Hose Reel",
    location: "Tower A Ground Floor",
    lastInspection: "22-Oct-2026",
    nextInspection: "22-Oct-2027",
    status: "Attention Required",
  },
  {
    id: 5,
    code: "FE-A-025",
    name: "Sprinkler Pump System",
    location: "Tower A Floor 1",
    lastInspection: "22-Oct-2026",
    nextInspection: "22-Oct-2027",
    status: "Operational",
  },
];

// Emergency contacts
const contacts: { name: string; meta: string; badge: ContactStatus }[] = [
  {
    name: "Society Emergency Coordinator Vikram Rao",
    meta: "Internal Response · +91 25689 5555",
    badge: "Available",
  },
  {
    name: "Security Supervisor Suresh Patil",
    meta: "On-Site Security · +91 25689 5556",
    badge: "On Duty",
  },
  {
    name: "Society Emergency Coordinator Vikram Rao",
    meta: "Internal Response · +91 25689 5555",
    badge: "Available",
  },
  {
    name: "Fire Department Fire Service (Local Station)",
    meta: "Emergency Service · 101",
    badge: "24/7",
  },
  {
    name: "Partner Hospital Ambulance Service",
    meta: "Emergency Service · 108",
    badge: "24/7",
  },
];

// Upcoming drill
const upcomingDrill = {
  date: "14 Nov 2026 10:00AM",
  place: "Tower A & Tower B",
  coordinator: "Vikram Rao",
};

// Previous drills
const previousDrills = [
  { date: "09-Aug-2026", detail: "Tower C & Clubhouse · 184 participants" },
  { date: "17 May 2026", detail: "Entire Society · 412 participants" },
  { date: "08 Feb 2026", detail: "Tower A · 138 participants" },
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

const incidentTone: Record<IncidentStatus, Tone> = {
  Resolved: "green",
  "In Progress": "blue",
};

const equipmentTone: Record<EquipmentStatus, Tone> = {
  Operational: "green",
  "Inspection Due": "orange",
  "Attention Required": "red",
};

const contactTone: Record<ContactStatus, Tone> = {
  Available: "green",
  "On Duty": "blue",
  "24/7": "green",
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

// Search input / textarea style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Gradient primary button style
const primaryBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Row action menu items (per table)
const menus = {
  incident: [
    { label: "View Details", icon: Eye, danger: false },
  ],
  equipment: [
    { label: "Log Inspection", icon: ClipboardCheck, danger: false },
  ],
};

type MenuKind = keyof typeof menus;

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
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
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

// Pagination bar: 10 rows per page, pages grow with the data
function Pagination({
  page,
  total,
  label,
  onChange,
}: {
  page: number;
  total: number;
  label: string;
  onChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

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
  const start = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
      <span>
        Showing {start}-{end} of {total} {label}
      </span>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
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
            onClick={() => onChange(p)}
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
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

export default function FireEmergencyPage() {
  // ADDED: controls whether the Log Emergency drawer is open
  const [logOpen, setLogOpen] = useState(false);

  // ADDED: controls whether the Add Equipment popup is open
  const [equipOpen, setEquipOpen] = useState(false);

  // ADDED: controls whether the Add Emergency Contact drawer is open
  const [contactsOpen, setContactsOpen] = useState(false);

  // ADDED (FIX): controls whether the Schedule Fire Drill drawer is open
  const [drillOpen, setDrillOpen] = useState(false);

  // ADDED: controls whether the Cancel Drill confirm popup is open
  const [cancelOpen, setCancelOpen] = useState(false);

  // ADDED: the upcoming drill (null = it was cancelled)
  const [drill, setDrill] = useState<typeof upcomingDrill | null>(
    upcomingDrill,
  );

  // ADDED: holds the incident whose View Details modal is open (null = closed)
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(
    null,
  );

  // Emergency alert form state
  const [emergencyType, setEmergencyType] = useState(emergencyTypes[0]);
  const [audience, setAudience] = useState(audiences[0]);
  const [message, setMessage] = useState("");
  const messageValid = message.trim().length >= 10;

  // Incident filters
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Incidents");
  const [typeFilter, setTypeFilter] = useState("All Types");

  // Current page of the incidents table
  const [page, setPage] = useState(1);

  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    key: string;
    kind: MenuKind;
    top: number;
    left: number;
  } | null>(null);

  // Filter incidents by search, status and type
  const incidentList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((r) => {
      const matchQuery =
        !q ||
        [r.code, r.type, r.location, r.reportedBy, r.team, r.status].some((v) =>
          v.toLowerCase().includes(q),
        );
      const matchStatus =
        statusFilter === "All Incidents" || r.status === statusFilter;
      const matchType = typeFilter === "All Types" || r.type === typeFilter;
      return matchQuery && matchStatus && matchType;
    });
  }, [query, statusFilter, typeFilter]);

  // Total pages from the data
  const totalPages = Math.max(1, Math.ceil(incidentList.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the rows of the current page
  const pageRows = incidentList.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  // Current page of the equipment table
  const [equipPage, setEquipPage] = useState(1);
  const equipTotalPages = Math.max(1, Math.ceil(equipment.length / PAGE_SIZE));

  // Keep the equipment page valid when the list gets shorter
  useEffect(() => {
    if (equipPage > equipTotalPages) setEquipPage(equipTotalPages);
  }, [equipPage, equipTotalPages]);

  // Only the equipment rows of the current page
  const equipRows = equipment.slice(
    (equipPage - 1) * PAGE_SIZE,
    equipPage * PAGE_SIZE,
  );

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

  const openMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    key: string,
    kind: MenuKind,
  ) => {
    e.stopPropagation();
    if (menu?.key === key) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Menu is ~170px wide and ~45px tall; flip up if there is no room below
    const top =
      rect.bottom + 45 > window.innerHeight ? rect.top - 45 : rect.bottom + 6;
    setMenu({ key, kind, top, left: rect.right - 170 });
  };

  // Send the emergency alert (replace with API call later)
  const sendAlert = () => {
    if (!messageValid) return;
    setMessage("");
  };

  // ADDED: confirm cancel -> remove the upcoming drill and close the popup
  // (replace with API call later)
  const confirmCancelDrill = () => {
    setDrill(null);
    setCancelOpen(false);
  };

  // Reusable action button for both tables
  const ActionButton = ({ k, kind }: { k: string; kind: MenuKind }) => (
    <button
      type="button"
      onClick={(e) => openMenu(e, k, kind)}
      aria-label="Open actions menu"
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
        className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">
            Fire & Emergency Management
          </h1>
          <p className="text-xs text-slate-400">
            Monitor emergency readiness, fire safety equipment, drills and
            society-wide alerts.
          </p>
        </motion.div>

        {/* CHANGED: Log Emergency now comes first, then Emergency Contact, then Schedule Fire Drill */}
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-2"
        >
          {/* onClick opens the Log Emergency drawer */}
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className={primaryBtn}
          >
            <Plus className="h-3.5 w-3.5" /> Log Emergency
          </button>
          {/* ADDED: onClick opens the Add Emergency Contact drawer */}
          <button
            type="button"
            onClick={() => setContactsOpen(true)}
            className={outlineBtn + " py-2.5"}
          >
            <Phone className="h-3.5 w-3.5" /> Emergency Contact
          </button>
          {/* CHANGED (FIX): onClick opens the Schedule Fire Drill drawer */}
          <button
            type="button"
            onClick={() => setDrillOpen(true)}
            className={outlineBtn + " py-2.5"}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Schedule Fire Drill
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

      {/* ---------- Emergency alert ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Emergency Alert"
          sub="Notify Resident and Relevant Society Teams"
        />

        {/* Red bordered form card */}
        <div className="rounded-xl border border-red-500/70 bg-[#10131A] p-4">
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-slate-300">
                Emergency Type
              </span>
              <Select
                value={emergencyType}
                onChange={setEmergencyType}
                options={emergencyTypes}
                label="Emergency type"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-slate-300">
                Target Audience
              </span>
              <Select
                value={audience}
                onChange={setAudience}
                options={audiences}
                label="Target audience"
              />
            </label>
          </div>

          <label className="mt-3 flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-slate-300">
              Message
            </span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Describe the emergency and any immediate action..."
              className={`${field} resize-none`}
            />
          </label>

          <div className="mt-3 flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
            {/* Validation hint (hidden once the message is long enough) */}
            <p
              className={`text-[10px] text-red-400 ${
                messageValid ? "invisible" : ""
              }`}
            >
              Message must be at least 10 characters.
            </p>
            <button
              type="button"
              onClick={sendAlert}
              disabled={!messageValid}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Siren className="h-3.5 w-3.5" /> Send Alert
            </button>
          </div>
        </div>
      </motion.section>

      {/* ---------- Emergency incidents ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Emergency Incidents"
          sub="Track and Resolve reported emergencies across the society"
        />

        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-2 lg:grid-cols-[1fr_170px_170px]">
          <div className="relative min-[480px]:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1); // new search starts from page 1
              }}
              placeholder="Search Incidents"
              className={`${field} pl-9`}
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={["All Incidents", "In Progress", "Resolved"]}
            label="Filter by incident status"
          />
          <Select
            value={typeFilter}
            onChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
            options={[
              "All Types",
              ...Array.from(new Set(incidents.map((i) => i.type))),
            ]}
            label="Filter by emergency type"
          />
        </div>

        {/* Table */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-275 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Incident ID</th>
                  <th className={`${th} text-center`}>Emergency Type</th>
                  <th className={`${th} text-center`}>Location</th>
                  <th className={`${th} text-center`}>Reported At</th>
                  <th className={`${th} text-center`}>Reported By</th>
                  <th className={`${th} text-center`}>Assigned Team</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    <td className={`${td} font-medium text-amber-400`}>
                      {r.code}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.type}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.location}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.reportedAt}
                    </td>
                    <td
                      className={`${td} text-center font-medium text-sky-400`}
                    >
                      {r.reportedBy}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.team}
                    </td>
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={incidentTone[r.status]}>
                        {r.status}
                      </StatusBadge>
                    </td>
                    <td className={`${td} text-center`}>
                      <ActionButton k={`inc-${r.id}`} kind="incident" />
                    </td>
                  </tr>
                ))}

                {incidentList.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No incidents found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            total={incidentList.length}
            label="incidents"
            onChange={setPage}
          />
        </div>
      </motion.section>

      {/* ---------- Fire safety equipment ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Fire Safety Equipment"
          sub="Readiness Status for Critical Fire - Safety Assets"
          right={
            // CHANGED: onClick opens the Add Equipment popup
            <button
              type="button"
              onClick={() => setEquipOpen(true)}
              className={primaryBtn + " shrink-0 py-2"}
            >
              <Plus className="h-3.5 w-3.5" /> Add Equipment
            </button>
          }
        />

        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-225 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Equipment ID</th>
                  <th className={`${th} text-center`}>Equipment / System</th>
                  <th className={`${th} text-center`}>Location</th>
                  <th className={`${th} text-center`}>Last Inspection</th>
                  <th className={`${th} text-center`}>Next Inspection</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {equipRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    <td className={`${td} font-medium text-amber-400`}>
                      {r.code}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.name}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.location}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.lastInspection}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.nextInspection}
                    </td>
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={equipmentTone[r.status]}>
                        {r.status}
                      </StatusBadge>
                    </td>
                    <td className={`${td} text-center`}>
                      <ActionButton k={`eq-${r.id}`} kind="equipment" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={equipPage}
            total={equipment.length}
            label="equipment"
            onChange={setEquipPage}
          />
        </div>
      </motion.section>

      {/* ---------- Emergency contacts + fire drill ---------- */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {/* Emergency contacts */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Emergency Contacts"
            sub="Important Response Contact"
            right={
              // ADDED: onClick opens the Add Emergency Contact drawer
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setContactsOpen(true);
                }}
                className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
              >
                Manage Contacts <ArrowRight className="h-3 w-3" />
              </a>
            }
          />

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {contacts.map((c, i) => (
              <div
                key={`${c.name}-${i}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-500/15 text-blue-400">
                    <Phone className="h-3.5 w-3.5" />
                  </span>
                  <span className="block min-w-0 leading-tight">
                    <span className="block truncate text-xs font-medium">
                      {c.name}
                    </span>
                    <span className="block truncate text-[10px] text-slate-400">
                      {c.meta}
                    </span>
                  </span>
                </span>
                <StatusBadge tone={contactTone[c.badge]}>{c.badge}</StatusBadge>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Fire drill & preparedness */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Fire Drill & Emergency Preparedness"
            sub="Keep Resident and Response Teams ready for emergency"
            right={
              // CHANGED (FIX): onClick opens the Schedule Fire Drill drawer
              <button
                type="button"
                onClick={() => setDrillOpen(true)}
                className={primaryBtn + " shrink-0 py-2"}
              >
                <Plus className="h-3.5 w-3.5" /> Schedule Drill
              </button>
            }
          />

          <div className={`${CARD} flex flex-1 flex-col gap-3 p-3`}>
            {/* Upcoming drill */}
            <div className="rounded-lg border border-[#272D39] bg-white/3 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Upcoming Drill
              </p>

              {/* CHANGED: shows the drill, or an empty message after it is cancelled */}
              {drill ? (
                <>
                  <p className="mt-1.5 text-sm font-semibold">{drill.date}</p>

                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {drill.place}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <User className="h-3 w-3 text-slate-400" />
                    Coordinator : {drill.coordinator}
                  </p>

                  {/* CHANGED: icon added + onClick opens the Cancel Drill popup */}
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="mt-2 flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-red-400 transition hover:text-red-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel Drill
                  </button>
                </>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  No upcoming drill scheduled.
                </p>
              )}
            </div>

            {/* Previous drills */}
            <div className="rounded-lg border border-[#272D39] bg-white/3 p-3">
              <p className="text-xs font-semibold">Previous drills</p>
              <div className="mt-2 flex flex-col">
                {previousDrills.map((d) => (
                  <div
                    key={d.date}
                    className="flex flex-col gap-0.5 border-t border-[#272D39] py-2 text-[11px] first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  >
                    <span className="text-slate-300">{d.date}</span>
                    <span className="text-slate-400">{d.detail}</span>
                  </div>
                ))}
              </div>
            </div>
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
          {menus[menu.kind].map(({ label, icon: Icon, danger }) => (
            <button
              key={label}
              type="button"
              // CHANGED: "View Details" on an incident row opens the ViewFireDetailsModal
              onClick={() => {
                if (menu.kind === "incident" && label === "View Details") {
                  const id = Number(menu.key.replace("inc-", ""));
                  setSelectedIncident(
                    incidents.find((i) => i.id === id) ?? null,
                  );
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

      {/* ADDED: Log Emergency drawer (opens when logOpen is true) */}
      <AddEmergencyLogModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: View Details modal (opens when selectedIncident is set) */}
      <ViewFireDetailsModal
        open={selectedIncident !== null}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />

      {/* ADDED: Add Equipment popup (opens when equipOpen is true) */}
      <AddEquipmentModal
        open={equipOpen}
        onClose={() => setEquipOpen(false)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: Add Emergency Contact drawer (opens when contactsOpen is true) */}
      <AddEmergencyContactModal
        open={contactsOpen}
        onClose={() => setContactsOpen(false)}
        onChange={(list) => console.log(list)}
      />

      {/* CHANGED (FIX): Schedule Fire Drill drawer (opens when drillOpen is true) */}
      <AddScheduleFireDrillModal
        open={drillOpen}
        onClose={() => setDrillOpen(false)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: Cancel Drill confirm popup (opens when cancelOpen is true) */}
      <CancelDrillModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={confirmCancelDrill}
        date={drill ? drill.date.split(" ").slice(0, 3).join(" ") : ""}
      />
    </div>
  );
}