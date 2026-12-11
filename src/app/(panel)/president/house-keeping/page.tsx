"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  Users,
  ClipboardList,
  CheckCircle2,
  TriangleAlert,
  Search,
  SlidersHorizontal,
  Plus,
  Download,
  MoreVertical,
  Eye,
  ImageIcon,
  Pencil,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  X,
} from "lucide-react";
// ADDED: Assign Cleaning Task modal (keep this file next to page.tsx)
import AddAssignCleaningTaskModal from "@/Components/AddAssignCleaningTaskModal";
// ADDED: Filter modal + its types (change the path if your file is in another folder)
import FilterHouseKeepingModal, {
  type HouseKeepingFilterValues,
  EMPTY_HOUSEKEEPING_FILTERS,
} from "@/Components/FilterHouseKeepingModal";
// ADDED: View Details modal + its type (change the path if your file is in another folder)
import ViewCleaningTaskDetailsModal, {
  type CleaningTaskDetails,
} from "@/Components/ViewCleaningTaskDetailsModal";
// ADDED: View Photo modal + its type (change the path if your file is in another folder)
import ViewCleaningPhotoModal, {
  type CleaningPhotoDetails,
} from "@/Components/ViewCleaningPhotoModal";
// ADDED: View Staff Attendance modal + its type (change the path if your file is in another folder)
import ViewStaffAttendanceModal, {
  type StaffAttendanceDetails,
} from "@/Components/ViewStaffAttendanceModal";
// ADDED: Edit Staff Attendance modal + its type (change the path if your file is in another folder)
import EditStaffAttendanceModal, {
  type EditAttendanceDetails,
} from "@/Components/EditStaffAttendanceModal";

/* ---------- Animation (same as Digital Voting page) ---------- */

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

// ADDED: 10 rows per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type TaskStatus = "Completed" | "In Progress" | "Assigned" | "Pending";
// ADDED: attendance status of a staff member
type AttendanceStatus = "Present" | "Not Marked" | "On Leave";

type CleaningTask = {
  id: string; // task id, example: HK-1024
  title: string; // cleaning task name
  area: string; // small text under the title
  tower: string; // tower / block
  floor: string; // floor / area
  staff: string; // assigned staff
  date: string; // scheduled date
  time: string; // scheduled time
  status: TaskStatus;
  hasPhoto: boolean; // completion photo available or not
};

// ADDED: one row of the Housekeeping Staff Attendance table
type AttendanceRecord = {
  id: string; // internal row id
  staff: string; // staff name
  area: string; // assigned area / tower
  date: string; // attendance date
  checkIn: string; // "" = not checked in
  checkOut: string; // "" = not checked out
  status: AttendanceStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as Digital Voting)
const stats = [
  { label: "Staff Present", value: "25", sub: "Of 5 Scheduled", subC: "text-blue-400", icon: Users, c: "#6C63FF" },
  { label: "Tasks Assigned", value: "10", sub: "for 28 Oct 2026", subC: "text-blue-400", icon: ClipboardList, c: "#3B82F6" },
  { label: "Tasks Completed", value: "2", sub: "Explicitly Marked Complete", subC: "text-emerald-400", icon: CheckCircle2, c: "#10B981" },
  { label: "Pending Tasks", value: "4", sub: "Required Follow-up", subC: "text-red-400", icon: TriangleAlert, c: "#EF4444" },
];

// Cleaning task rows
const initialTasks: CleaningTask[] = [
  { id: "HK-1024", title: "Lobby Cleaning", area: "Lobby", tower: "Tower A", floor: "Ground Floor Lobby", staff: "Ramesh Kumar", date: "28-Oct-2026", time: "07:30", status: "Completed", hasPhoto: true },
  { id: "HK-1025", title: "Staircase Cleaning", area: "Staircase", tower: "Tower B", floor: "Floor 1-10", staff: "Sanjay Patil", date: "28-Oct-2026", time: "08:30", status: "In Progress", hasPhoto: false },
  { id: "HK-1026", title: "Corridor Cleaning", area: "Corridor", tower: "Tower C", floor: "Floor 3-9", staff: "Meena Shah", date: "28-Oct-2026", time: "09:30", status: "Assigned", hasPhoto: false },
  { id: "HK-1027", title: "Common Area Cleaning", area: "Club House", tower: "Club House", floor: "Gym & Lounge", staff: "Kavita Shah", date: "28-Oct-2026", time: "09:30", status: "Pending", hasPhoto: false },
  { id: "HK-1028", title: "Common Area Cleaning", area: "Club House", tower: "Club House", floor: "Gym & Lounge", staff: "Kavita Shah", date: "28-Oct-2026", time: "09:30", status: "Pending", hasPhoto: false },
];

// ADDED: Housekeeping Staff Attendance rows
const initialAttendance: AttendanceRecord[] = [
  { id: "AT-001", staff: "Ramesh Kumar", area: "Tower A / Parking", date: "28-Oct-2026", checkIn: "08:55", checkOut: "07:55", status: "Present" },
  { id: "AT-002", staff: "Sanjay Patil", area: "Tower B", date: "28-Oct-2026", checkIn: "08:55", checkOut: "", status: "Present" },
  { id: "AT-003", staff: "Meena Shah", area: "Tower C / Garden", date: "28-Oct-2026", checkIn: "", checkOut: "", status: "Not Marked" },
  { id: "AT-004", staff: "Kavita Shah", area: "Club House", date: "28-Oct-2026", checkIn: "", checkOut: "", status: "On Leave" },
];

// Tabs on the right side of the section heading
const TABS = [
  { key: "tasks", label: "Daily Cleaning Task" },
  { key: "attendance", label: "Housekeeping Staff Attendance" },
] as const;

// Status dropdown options
const STATUS_OPTIONS = ["All Status", "Completed", "In Progress", "Assigned", "Pending"];

// Table columns (label + text alignment)
const COLUMNS: { label: string; center?: boolean }[] = [
  { label: "Task ID" },
  { label: "Cleaning Task" },
  { label: "Tower / Block", center: true },
  { label: "Floor / Area", center: true },
  { label: "Assigned Staff", center: true },
  { label: "Scheduled Date", center: true },
  { label: "Status", center: true },
  { label: "Completion Photo", center: true },
  { label: "Action", center: true },
];

// ADDED: attendance table columns
const ATTENDANCE_COLUMNS: { label: string; center?: boolean }[] = [
  { label: "Staff Name" },
  { label: "Assigned Area / Tower", center: true },
  { label: "Attendance Date", center: true },
  { label: "Check-In", center: true },
  { label: "Check-Out", center: true },
  { label: "Attendance Status", center: true },
  { label: "Action", center: true },
];

// ADDED: permission flag for "Edit Attendance" (replace with the real permission later)
// CHANGED: true = "Edit Attendance" looks and works like "View Details"
const CAN_EDIT_ATTENDANCE = true;

// Size of the action menu (px), used to keep it inside the screen
const MENU_WIDTH = 170;
const MENU_HEIGHT = 84;

// Badge colors for each task status (white pill, coloured dot + text)
const STATUS_STYLES: Record<TaskStatus, { text: string; dot: string }> = {
  Completed: { text: "text-emerald-600", dot: "bg-emerald-500" },
  "In Progress": { text: "text-orange-600", dot: "bg-orange-500" },
  Assigned: { text: "text-blue-600", dot: "bg-blue-500" },
  Pending: { text: "text-red-600", dot: "bg-red-500" },
};

// ADDED: badge colors for each attendance status
const ATTENDANCE_STYLES: Record<AttendanceStatus, { text: string; dot: string }> = {
  Present: { text: "text-emerald-600", dot: "bg-emerald-500" },
  "Not Marked": { text: "text-slate-500", dot: "bg-slate-400" },
  "On Leave": { text: "text-red-600", dot: "bg-red-500" },
};

// ADDED: "2026-10-28" (calendar value) -> "28-Oct-2026" (same format as the table)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const toTableDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${MONTHS[Number(m) - 1]}-${y}`;
};

// ADDED: helpers for the custom calendar
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEK_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const pad = (n: number) => String(n).padStart(2, "0");
// (year, month 0-11, day) -> "YYYY-MM-DD"
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/* ---------- Shared styles (same as Digital Voting page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "whitespace-nowrap bg-white/4 px-2 py-2 text-[9px] font-medium uppercase tracking-wide first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style (Export / Filters)
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Gradient button style (Assign Cleaning Task)
const gradientBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

/* ---------- Small pieces ---------- */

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
    <div className="flex flex-col gap-3 min-[480px]:flex-row min-[480px]:items-start min-[480px]:justify-between">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

// Small select dropdown (All Status)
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
        aria-label="Filter by status"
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

// CHANGED: Date button with a custom dark calendar popup (used on the attendance tab)
// value is "YYYY-MM-DD" ("" = no date selected)
function DateFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Today's date (used for the "Today" ring and button)
  const today = new Date();
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate());

  // Month shown in the calendar (year + month 0-11)
  const [view, setView] = useState({ y: today.getFullYear(), m: today.getMonth() });

  // Close the calendar on outside click or Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Open / close the calendar; on open, jump to the selected month (or this month)
  const toggle = () => {
    if (!open) {
      if (value) {
        const [y, m] = value.split("-").map(Number);
        setView({ y, m: m - 1 });
      } else {
        setView({ y: today.getFullYear(), m: today.getMonth() });
      }
    }
    setOpen((o) => !o);
  };

  // Go to the previous (-1) or next (+1) month
  const moveMonth = (step: number) =>
    setView(({ y, m }) => {
      const d = new Date(y, m + step, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  // Pick a day, then close the calendar
  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  // Calendar cells: empty slots before day 1, then 1..last day of the month
  const firstDay = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div ref={wrapRef} className="relative">
      {/* Date button: the whole button (icon + date text) opens the calendar */}
      <button
        type="button"
        onClick={toggle}
        aria-label="Select date"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex w-full min-w-36 cursor-pointer items-center justify-center gap-2 rounded-lg border py-2 text-xs transition-colors hover:bg-white/5 ${
          open ? "border-[#A29CFF]/60" : "border-[#272D39]"
        } ${value ? "pl-4 pr-8 text-slate-200" : "px-4 text-slate-400"}`}
      >
        <CalendarDays className="h-3.5 w-3.5" />
        {value ? toTableDate(value) : "Date"}
      </button>

      {/* Clear button (only when a date is selected) */}
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear date"
          className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      {/* Calendar popup */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose a date"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-xl border border-[#272D39] bg-[#161A23] p-3 shadow-2xl"
          >
            {/* Header: previous month / month name / next month */}
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="Previous month"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 hover:bg-white/5 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-white">
                {MONTH_NAMES[view.m]} {view.y}
              </span>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="Next month"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 hover:bg-white/5 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Week day names */}
            <div className="mb-1 grid grid-cols-7 gap-1">
              {WEEK_DAYS.map((d) => (
                <span
                  key={d}
                  className="text-center text-[9px] font-medium uppercase tracking-wide text-slate-500"
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Days of the month */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                if (!day) return <span key={`empty-${i}`} className="h-8" />;
                const iso = toISO(view.y, view.m, day);
                const isSelected = iso === value;
                const isToday = iso === todayISO;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => pick(iso)}
                    aria-label={toTableDate(iso)}
                    aria-pressed={isSelected}
                    className={`flex h-8 cursor-pointer items-center justify-center rounded-md text-[11px] transition ${
                      isSelected
                        ? "bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                        : isToday
                          ? "border border-[#6C63FF]/60 font-semibold text-[#A29CFF] hover:bg-white/5"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Footer: Clear / Today */}
            <div className="mt-3 flex items-center justify-between border-t border-[#272D39] pt-3">
              <button
                type="button"
                onClick={() => pick("")}
                className="cursor-pointer rounded-md px-2 py-1 text-[11px] text-slate-400 hover:bg-white/5 hover:text-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => pick(todayISO)}
                className="cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold text-[#A29CFF] hover:bg-[#6C63FF]/10"
              >
                Today
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Status badge (Completed / In Progress / Assigned / Pending)
function StatusBadge({ status }: { status: TaskStatus }) {
  const { text, dot } = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold ${text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// ADDED: attendance badge (Present / Not Marked / On Leave)
function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const { text, dot } = ATTENDANCE_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold ${text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// CHANGED: pagination footer (same as the parking page), used by both tables
// 10 rows per page, pages grow with the data
function Pagination({
  page,
  total,
  label,
  onPageChange,
}: {
  page: number;
  total: number;
  label: string;
  onPageChange: (p: number) => void;
}) {
  // Total pages from the data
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
          onClick={() => onPageChange(Math.max(1, page - 1))}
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
            onClick={() => onPageChange(p)}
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
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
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

export default function HouseKeepingManagementPage() {
  const [tasks] = useState<CleaningTask[]>(initialTasks);
  // ADDED: attendance rows
  const [attendance] = useState<AttendanceRecord[]>(initialAttendance);
  const [tab, setTab] = useState<"tasks" | "attendance">("tasks");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [query, setQuery] = useState("");
  // CHANGED: search + date filter of the attendance tab ("" = all dates)
  const [attDate, setAttDate] = useState("");
  const [attQuery, setAttQuery] = useState("");
  // ADDED: current page of the tasks table and of the attendance table
  const [page, setPage] = useState(1);
  const [attPage, setAttPage] = useState(1);
  // ADDED: open / close state of the Assign Cleaning Task modal
  const [assignOpen, setAssignOpen] = useState(false);
  // ADDED: open / close state + applied values of the Filter modal
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<HouseKeepingFilterValues>(EMPTY_HOUSEKEEPING_FILTERS);
  // ADDED: task shown in the View Details modal (null = closed)
  const [viewTask, setViewTask] = useState<CleaningTaskDetails | null>(null);
  // ADDED: photo shown in the View Photo modal (null = closed)
  const [viewPhoto, setViewPhoto] = useState<CleaningPhotoDetails | null>(null);
  // ADDED: attendance record shown in the View Staff Attendance modal + open / close state
  // (record is kept on close so the modal does not go blank during the exit animation)
  const [attViewOpen, setAttViewOpen] = useState(false);
  const [attViewRecord, setAttViewRecord] = useState<StaffAttendanceDetails | undefined>(undefined);
  // ADDED: attendance record shown in the Edit Staff Attendance modal + open / close state
  // (record is kept on close so the modal does not go blank during the exit animation)
  const [editOpen, setEditOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<EditAttendanceDetails | undefined>(undefined);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);

  // Filter tasks by status and search text (task id, title, tower, staff)
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== "All Status" && t.status !== statusFilter) return false;
      if (!q) return true;
      return [t.id, t.title, t.area, t.tower, t.staff].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [tasks, statusFilter, query]);

  // CHANGED: filter attendance rows by the selected date and search text (staff, area)
  const attList = useMemo(() => {
    const q = attQuery.trim().toLowerCase();
    const day = toTableDate(attDate);
    return attendance.filter((a) => {
      if (day && a.date !== day) return false;
      if (!q) return true;
      return [a.staff, a.area, a.date, a.status].some((v) => v.toLowerCase().includes(q));
    });
  }, [attendance, attDate, attQuery]);

  // ADDED: total pages of each table (10 rows fill one page)
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const attTotalPages = Math.max(1, Math.ceil(attList.length / PAGE_SIZE));

  // ADDED: keep the current page valid when a list gets shorter (search / filter / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  useEffect(() => {
    if (attPage > attTotalPages) setAttPage(attTotalPages);
  }, [attPage, attTotalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const attPageRows = attList.slice((attPage - 1) * PAGE_SIZE, attPage * PAGE_SIZE);

  // The task / attendance row whose action menu is open
  const menuTask = tasks.find((t) => t.id === menu?.id);
  const menuAttendance = attendance.find((a) => a.id === menu?.id);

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

  // Open (or close) the row action menu next to the clicked button
  const openMenu = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    e.stopPropagation();
    if (menu?.id === id) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Flip the menu up if there is no room below the button
    const top =
      rect.bottom + MENU_HEIGHT > window.innerHeight
        ? rect.top - MENU_HEIGHT
        : rect.bottom + 6;
    setMenu({ id, top, left: Math.max(8, rect.right - MENU_WIDTH) });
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
          <h1 className="text-xl font-bold sm:text-2xl">House Keeping Managment</h1>
          <p className="text-xs text-slate-400">
            Monitor daily cleaning activities, staff attendance, and task completion across your society.
          </p>
        </motion.div>

        {/* CHANGED: Assign Cleaning Task button first, then Export button */}
        <motion.div variants={item} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            // CHANGED: opens the Assign Cleaning Task modal
            onClick={() => setAssignOpen(true)}
            className={gradientBtn}
          >
            <Plus className="h-3.5 w-3.5" /> Assign Cleaning Task
          </button>
          <button
            type="button"
            onClick={() => {
              // TODO: add export logic here
            }}
            className={outlineBtn}
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as Digital Voting) */}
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${c}26`, color: c }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className={`mt-1 text-[10px] ${subC}`}>{sub}</p>
            <span
              className="absolute inset-x-0 bottom-0 h-0.75"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* ---------- Daily Cleaning Tasks / Staff Attendance ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        {/* CHANGED: heading text follows the selected tab */}
        <SectionTitle
          title={tab === "tasks" ? "Daily Cleaning Tasks" : "House Keeping Staff Attendance"}
          sub={
            tab === "tasks"
              ? "Tracked independently of attendance — task completion never creates or changes attendance."
              : "Review attendance for a particular day. Editing follows configured permissions."
          }
          right={
            // Daily Cleaning Task / Housekeeping Staff Attendance tabs
            <div className="flex shrink-0 flex-wrap items-center gap-4 text-[11px]">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`cursor-pointer whitespace-nowrap border-b-2 pb-1 transition ${
                    tab === t.key
                      ? "border-blue-500 text-blue-400"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          }
        />

        {tab === "tasks" ? (
          <>
            {/* Search + status dropdown + filters button */}
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 md:grid-cols-[1fr_auto_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={query}
                  // CHANGED: a new search starts from page 1
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by task ID Title Tower or Staff"
                  aria-label="Search cleaning tasks"
                  className={`${field} pl-9`}
                />
              </div>
              <FilterSelect
                value={statusFilter}
                // CHANGED: a new status filter starts from page 1
                onChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
                options={STATUS_OPTIONS}
              />
              <button
                type="button"
                // CHANGED: opens the Filter modal
                onClick={() => setFilterOpen(true)}
                className={outlineBtn}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </button>
            </div>

            {/* Table card */}
            <div className={`${CARD} p-4`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-250 text-left text-[11px]">
                  <thead className="text-slate-400">
                    <tr>
                      {COLUMNS.map(({ label, center }) => (
                        <th key={label} className={`${th} ${center ? "text-center" : ""}`}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {/* CHANGED: only the 10 rows of the current page */}
                    {pageRows.map((t) => (
                      <tr key={t.id} className="hover:bg-white/2">
                        {/* Task id */}
                        <td className={`${td} whitespace-nowrap text-[10px] font-semibold text-emerald-400`}>
                          {t.id}
                        </td>

                        {/* Cleaning task + area */}
                        <td className={td}>
                          <span className="block leading-tight">
                            <span className="block whitespace-nowrap text-[10px] font-semibold text-amber-400">
                              {t.title}
                            </span>
                            <span className="block whitespace-nowrap text-[9px] text-white">
                              {t.area}
                            </span>
                          </span>
                        </td>

                        {/* Tower / block */}
                        <td className={`${td} whitespace-nowrap text-center text-[10px] text-white`}>
                          {t.tower}
                        </td>

                        {/* Floor / area */}
                        <td className={`${td} whitespace-nowrap text-center text-[10px] text-white`}>
                          {t.floor}
                        </td>

                        {/* Assigned staff */}
                        <td className={`${td} whitespace-nowrap text-center text-[10px] text-white`}>
                          {t.staff}
                        </td>

                        {/* Scheduled date + time */}
                        <td className={`${td} text-center`}>
                          <span className="block leading-tight">
                            <span className="block whitespace-nowrap text-[10px] font-semibold text-amber-400">
                              {t.date}
                            </span>
                            <span className="block whitespace-nowrap text-[9px] text-white">
                              {t.time}
                            </span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className={`${td} whitespace-nowrap text-center`}>
                          <StatusBadge status={t.status} />
                        </td>

                        {/* Completion photo */}
                        <td
                          className={`${td} whitespace-nowrap text-center text-[10px] ${
                            t.hasPhoto ? "font-semibold text-emerald-400" : "text-white"
                          }`}
                        >
                          {t.hasPhoto ? "Photo Available" : "No Photo"}
                        </td>

                        {/* Actions */}
                        <td className={`${td} text-center`}>
                          <button
                            type="button"
                            onClick={(e) => openMenu(e, t.id)}
                            aria-label="Open actions menu"
                            aria-haspopup="menu"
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
                          colSpan={COLUMNS.length}
                          className={`${td} py-8 text-center text-slate-500`}
                        >
                          No cleaning tasks found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
              <Pagination
                page={page}
                total={list.length}
                label="tasks"
                onPageChange={setPage}
              />
            </div>
          </>
        ) : (
          // ADDED: Housekeeping Staff Attendance tab
          <>
            {/* CHANGED: Search + Date (calendar) — All Status and Filters removed */}
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={attQuery}
                  // CHANGED: a new search starts from page 1
                  onChange={(e) => {
                    setAttQuery(e.target.value);
                    setAttPage(1);
                  }}
                  placeholder="Search by task ID Title Tower or Staff"
                  aria-label="Search attendance"
                  className={`${field} pl-9`}
                />
              </div>
              {/* ADDED: Date button, opens a calendar; a new date starts from page 1 */}
              <DateFilter
                value={attDate}
                onChange={(v) => {
                  setAttDate(v);
                  setAttPage(1);
                }}
              />
            </div>

            {/* Table card */}
            <div className={`${CARD} p-4`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-225 text-left text-[11px]">
                  <thead className="text-slate-400">
                    <tr>
                      {ATTENDANCE_COLUMNS.map(({ label, center }) => (
                        <th key={label} className={`${th} ${center ? "text-center" : ""}`}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {/* CHANGED: only the 10 rows of the current page */}
                    {attPageRows.map((a) => (
                      <tr key={a.id} className="hover:bg-white/2">
                        {/* Staff name */}
                        <td className={`${td} whitespace-nowrap text-[10px] font-semibold text-emerald-400`}>
                          {a.staff}
                        </td>

                        {/* Assigned area / tower */}
                        <td className={`${td} whitespace-nowrap text-center text-[10px] text-white`}>
                          {a.area}
                        </td>

                        {/* Attendance date */}
                        <td className={`${td} whitespace-nowrap text-center text-[10px] text-white`}>
                          {a.date}
                        </td>

                        {/* Check-in */}
                        <td
                          className={`${td} whitespace-nowrap text-center text-[10px] ${
                            a.checkIn ? "font-semibold text-amber-400" : "text-white"
                          }`}
                        >
                          {a.checkIn || "--"}
                        </td>

                        {/* Check-out */}
                        <td
                          className={`${td} whitespace-nowrap text-center text-[10px] ${
                            a.checkOut ? "font-semibold text-amber-400" : "text-white"
                          }`}
                        >
                          {a.checkOut || "--"}
                        </td>

                        {/* Attendance status */}
                        <td className={`${td} whitespace-nowrap text-center`}>
                          <AttendanceBadge status={a.status} />
                        </td>

                        {/* Actions */}
                        <td className={`${td} text-center`}>
                          <button
                            type="button"
                            onClick={(e) => openMenu(e, a.id)}
                            aria-label="Open actions menu"
                            aria-haspopup="menu"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {attList.length === 0 && (
                      <tr>
                        <td
                          colSpan={ATTENDANCE_COLUMNS.length}
                          className={`${td} py-8 text-center text-slate-500`}
                        >
                          No attendance records found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
              <Pagination
                page={attPage}
                total={attList.length}
                label="staff"
                onPageChange={setAttPage}
              />
            </div>
          </>
        )}
      </motion.section>

      {/* Action dropdown for the cleaning task rows (fixed, outside the scroll area) */}
      {tab === "tasks" && menu && menuTask && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
          className="fixed z-60 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {/* View Details - every task */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              // CHANGED: opens the View Details modal with this task's data
              setViewTask({
                id: menuTask.id,
                taskCode: menuTask.id,
                title: menuTask.title,
                category: menuTask.title,
                tower: menuTask.tower,
                floor: menuTask.floor,
                status: menuTask.status,
                staff: menuTask.staff,
                date: menuTask.date,
                timeWindow: menuTask.time,
                photoEvidence: menuTask.hasPhoto ? "Uploaded Photo" : "No Photo",
                instruction: "", // TODO: add the instruction text from the API
                photoUrl: menuTask.hasPhoto ? undefined : "", // undefined = default photo, "" = no photo
                history: [], // TODO: add the activity history from the API
              });
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </button>

          {/* View Photo - disabled when no completion photo */}
          <button
            type="button"
            role="menuitem"
            disabled={!menuTask.hasPhoto}
            onClick={() => {
              // CHANGED: opens the View Photo modal with this task's data
              setViewPhoto({
                id: menuTask.id,
                taskCode: menuTask.id,
                category: menuTask.title,
                tower: menuTask.tower,
                floor: menuTask.floor,
                uploadedBy: menuTask.staff,
                uploadedAt: `${menuTask.date}, ${menuTask.time}`,
                // undefined = default photo (/img57.png), replace with the real photo url from the API
              });
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:text-slate-600 disabled:hover:bg-transparent disabled:hover:text-slate-600"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            View Photo
          </button>
        </div>
      )}

      {/* ADDED: Action dropdown for the attendance rows */}
      {tab === "attendance" && menu && menuAttendance && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
          className="fixed z-60 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {/* View Details - every row */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              // CHANGED: opens the View Staff Attendance modal with this row's data
              setAttViewRecord({
                staffName: menuAttendance.staff,
                staffMeta: `${menuAttendance.id} · ${menuAttendance.area}`,
                attendanceDate: menuAttendance.date,
                status: menuAttendance.status,
                checkIn: menuAttendance.checkIn || "--",
                source: "Supervisor Entry", // TODO: add the source from the API
                instruction: menuAttendance.checkIn
                  ? `${menuAttendance.date} ${menuAttendance.checkIn}`
                  : "", // TODO: add the instruction text from the API
                history: menuAttendance.checkIn
                  ? [
                      {
                        title: `Recorded as ${menuAttendance.status}`,
                        meta: `${menuAttendance.date}, ${menuAttendance.checkIn} · Supervisor`,
                      },
                    ]
                  : [], // TODO: add the record history from the API
              });
              setAttViewOpen(true);
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </button>

          {/* Edit Attendance - disabled when the role has no edit permission */}
          <button
            type="button"
            role="menuitem"
            disabled={!CAN_EDIT_ATTENDANCE}
            onClick={() => {
              // CHANGED: opens the Edit Staff Attendance modal with this row's data
              setEditRecord({
                staffName: menuAttendance.staff,
                previousStatus: menuAttendance.status,
                previousCheckIn: menuAttendance.checkIn,
                previousCheckOut: menuAttendance.checkOut,
                status: menuAttendance.status,
                checkIn: menuAttendance.checkIn,
                checkOut: menuAttendance.checkOut,
              });
              setEditOpen(true);
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:text-slate-600 disabled:hover:bg-transparent disabled:hover:text-slate-600"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Attendance
          </button>
        </div>
      )}

      {/* ADDED: Assign Cleaning Task modal */}
      <AddAssignCleaningTaskModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        onSave={(task) => {
          // TODO: add the new task to the table / call the API here
          console.log(task);
        }}
      />

      {/* ADDED: Filter modal */}
      <FilterHouseKeepingModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={(data) => {
          // TODO: use these values to filter the tables / call the API here
          setFilters(data);
        }}
      />

      {/* ADDED: View Details modal */}
      <ViewCleaningTaskDetailsModal
        task={viewTask}
        onClose={() => setViewTask(null)}
        onSaveCorrection={(task, values) => console.log("save", task.id, values)}
        onUpdateStatus={(task, values) => console.log("update", task.id, values)}
      />

      {/* ADDED: View Photo modal */}
      <ViewCleaningPhotoModal photo={viewPhoto} onClose={() => setViewPhoto(null)} />

      {/* ADDED: View Staff Attendance modal */}
      <ViewStaffAttendanceModal
        open={attViewOpen}
        onClose={() => setAttViewOpen(false)}
        record={attViewRecord}
      />

      {/* ADDED: Edit Staff Attendance modal */}
      <EditStaffAttendanceModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        record={editRecord}
        onSave={(values) => {
          // TODO: update the attendance row / call the API here
          console.log(values);
        }}
      />
    </div>
  );
}