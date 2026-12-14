"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import AddStaffMemberModal from "@/Components/AddStaffMemberModal";
import ViewStaffDetailsModal, { type StaffDetails } from "@/Components/ViewStaffDetailsModal";
import EditStaffMemberModal, { type StaffEditData } from "@/Components/EditStaffMemberModal";
import FilterStaffModal, { type StaffFilterValues } from "@/Components/FilterStaffModal";

/* ---------- Animation (same as amenities page) ---------- */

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

const PAGE_SIZE = 10; // 10 staff per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type StaffStatus = "Active" | "On Leave" | "Inactive";

type Staff = {
  id: string; // staff id like ST-001
  name: string;
  employmentType: string; // Full-Time, Part-Time...
  designation: string;
  department: string;
  mobile: string;
  joiningDate: string;
  status: StaffStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Stat cards
const stats = [
  { label: "Total Staff", value: "240", sub: "7 Available · 1 Closed", subC: "text-blue-400", icon: Users, c: "#3B82F6" },
  { label: "Active Staff", value: "180", sub: "Confirmed upcoming reservations", subC: "text-emerald-400", icon: UserCheck, c: "#10B981" },
  { label: "On Leave", value: "52", sub: "Awaiting your review", subC: "text-orange-400", icon: CalendarDays, c: "#F59E0B" },
  { label: "Inactive Staff", value: "14", sub: "Archived Historical Records", subC: "text-[#A29CFF]", icon: UserX, c: "#6C63FF" },
];

// Staff list (starting data)
const INITIAL_STAFF: Staff[] = [
  { id: "ST-001", name: "Amit Sharma", employmentType: "Full-Time", designation: "Security Guard", department: "Security", mobile: "+91 87178 96845", joiningDate: "14 Nov 2026", status: "Active" },
  { id: "ST-002", name: "Ramesh Verma", employmentType: "Full-Time", designation: "Electrician", department: "Maintenance", mobile: "+91 97654 23810", joiningDate: "14 Nov 2026", status: "Active" },
  { id: "ST-003", name: "Sunil Patel", employmentType: "Full-Time", designation: "Gardener", department: "Gardening", mobile: "+91 99210 77645", joiningDate: "14 Nov 2026", status: "On Leave" },
  { id: "ST-004", name: "Mohan Yadav", employmentType: "Full-Time", designation: "Plumber", department: "Maintenance", mobile: "+91 98603 52198", joiningDate: "14 Nov 2026", status: "Active" },
  { id: "ST-005", name: "Sunita Devi", employmentType: "Full-Time", designation: "Office Assistant", department: "Office Staff", mobile: "+91 98112 64507", joiningDate: "14 Nov 2026", status: "Active" },
];

// Table columns (label + text alignment)
const COLUMNS: { label: string; center?: boolean }[] = [
  { label: "Staff ID" },
  { label: "Staff Member" },
  { label: "Designation" },
  { label: "Departments" },
  { label: "Mobile Number" },
  { label: "Joining Date" },
  { label: "Employment Status", center: true },
  { label: "Action", center: true },
];

// Size of the action menu (px), used to keep it inside the screen
const MENU_WIDTH = 170;
const MENU_HEIGHT = 120;

// Badge colors for each status (same look as the amenities status badge)
const STATUS_STYLES: Record<StaffStatus, { badge: string; dot: string }> = {
  Active: { badge: "bg-emerald-50 text-emerald-600", dot: "bg-emerald-500" },
  "On Leave": { badge: "bg-orange-50 text-orange-600", dot: "bg-orange-500" },
  Inactive: { badge: "bg-red-50 text-red-600", dot: "bg-red-500" },
};

/* ---------- Shared styles (same as amenities page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outlined button
const OUTLINE_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Gradient button
const GRADIENT_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

/* ---------- Small pieces ---------- */

// Section heading with the blue accent bar on the left
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

// Status badge (Active / On Leave / Inactive)
function StatusBadge({ status }: { status: StaffStatus }) {
  const { badge, dot } = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// Convert a table row into the data the view modal needs
// (fields not in the table stay empty and show "-" until the API gives them)
const toStaffDetails = (s: Staff): StaffDetails => ({
  staffId: s.id,
  name: s.name,
  photoUrl: "",
  designation: s.designation,
  department: s.department,
  status: s.status,
  dob: "",
  gender: "",
  mobile: s.mobile,
  alternateContact: "",
  address: "",
  employmentType: s.employmentType,
  joiningDate: s.joiningDate,
  serviceTenure: "",
  lastUpdated: "",
  contactPerson: "",
  relationship: "",
  emergencyNumber: "",
});

// "14 Nov 2026" -> "2026-11-14" (the date input needs YYYY-MM-DD)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const toInputDate = (value: string) => {
  const [day, mon, year] = value.trim().split(/\s+/);
  const m = MONTHS.indexOf(mon?.slice(0, 3));
  if (!day || m < 0 || !year) return "";
  return `${year}-${String(m + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
};

// Convert a table row into the data the edit modal needs
// (fields not in the table stay empty until the API gives them)
const toStaffEditData = (s: Staff): StaffEditData => ({
  staffId: s.id,
  photoUrl: "",
  fullName: s.name,
  dob: "",
  gender: "",
  mobile: s.mobile,
  email: "",
  address: "",
  department: s.department,
  designation: s.designation,
  joiningDate: toInputDate(s.joiningDate),
  employmentType: s.employmentType,
  employmentStatus: s.status,
  contactName: "",
  relationship: "",
  emergencyNumber: "",
});

/* ---------- Page ---------- */

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<Staff[]>(INITIAL_STAFF);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [filtersOpen, setFiltersOpen] = useState(false); // filter panel under the search bar
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false); // export dropdown
  const [addOpen, setAddOpen] = useState(false); // add staff drawer
  const [viewStaff, setViewStaff] = useState<StaffDetails | null>(null); // view details modal
  const [editStaff, setEditStaff] = useState<StaffEditData | null>(null); // edit staff modal
  const [filterOpen, setFilterOpen] = useState(false); // filter modal
  // Row action menu: which staff, and where to show it on the screen
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);

  // Department dropdown options (built from the data)
  const departments = useMemo(
    () => ["All Departments", ...Array.from(new Set(staff.map((s) => s.department)))],
    [staff],
  );

  // Filter by name, staff id or mobile number, then by status and department
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff.filter(
      (s) =>
        (statusFilter === "All Statuses" || s.status === statusFilter) &&
        (departmentFilter === "All Departments" || s.department === departmentFilter) &&
        (!q || [s.name, s.id, s.mobile].some((v) => v.toLowerCase().includes(q))),
    );
  }, [staff, query, statusFilter, departmentFilter]);

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / filter / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the 10 rows of the current page
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // "Showing X-Y of Z" numbers
  const start = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, filtered.length);

  // The staff member whose action menu is open
  const menuStaff = menu ? staff.find((s) => s.id === menu.id) : undefined;

  // Close menus when clicking outside, scrolling or resizing the window
  useEffect(() => {
    const closeAll = () => {
      setMenu(null);
      setExportOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      // Clicks inside a menu or its button are handled by the elements themselves
      if (!(e.target as HTMLElement).closest("[data-staff-menu]")) closeAll();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", closeAll, true);
    window.addEventListener("resize", closeAll);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", closeAll, true);
      window.removeEventListener("resize", closeAll);
    };
  }, []);

  // Open (or close) the row action menu next to the clicked button
  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // Flip the menu up if there is no room below the button
    const top =
      rect.bottom + MENU_HEIGHT > window.innerHeight ? rect.top - MENU_HEIGHT : rect.bottom + 6;
    setMenu((prev) =>
      prev?.id === id ? null : { id, top, left: Math.max(8, rect.right - MENU_WIDTH) },
    );
  };

  // Deactivate an active / on leave staff member, or activate an inactive one
  const toggleStatus = (id: string) => {
    // TODO: add API call here
    setStaff((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: s.status === "Inactive" ? "Active" : "Inactive" } : s)),
    );
    setMenu(null);
  };

  // Download the filtered list as a CSV file
  const exportCsv = () => {
    const header = ["Staff ID", "Name", "Employment Type", "Designation", "Department", "Mobile", "Joining Date", "Status"];
    const lines = filtered.map((s) => [s.id, s.name, s.employmentType, s.designation, s.department, s.mobile, s.joiningDate, s.status]);
    const csv = [header, ...lines]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "staff-members.csv";
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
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
          <h1 className="text-xl font-bold sm:text-2xl">Staff Management</h1>
          <p className="text-xs text-slate-400">
            Manage society employees, staff profiles, employment information, and workforce records.
          </p>
        </motion.div>

        {/* Add Staff first, then Export */}
        <motion.div variants={item} className="flex flex-wrap items-center gap-2">
          {/* Open the add staff form */}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Staff
          </button>

          {/* Export dropdown */}
          <div className="relative" data-staff-menu>
            <button
              type="button"
              onClick={() => setExportOpen((o) => !o)}
              className={OUTLINE_BTN}
              aria-haspopup="menu"
              aria-expanded={exportOpen}
            >
              <Download className="h-3.5 w-3.5" /> Export <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {exportOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-40 mt-1 w-40 overflow-hidden rounded-lg border border-[#272D39] bg-[#10131A] py-1 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={exportCsv}
                  className="block w-full cursor-pointer px-3 py-2 text-left text-[11px] text-slate-300 transition-colors hover:bg-white/5"
                >
                  Export as CSV
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    // TODO: replace with a real PDF export if needed
                    setExportOpen(false);
                    window.print();
                  }}
                  className="block w-full cursor-pointer px-3 py-2 text-left text-[11px] text-slate-300 transition-colors hover:bg-white/5"
                >
                  Export as PDF
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* Stat cards */}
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
            <span className="absolute inset-x-0 bottom-0 h-0.75" style={{ background: c }} />
          </motion.div>
        ))}
      </motion.div>

      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT}>
        <SectionTitle
          title="All Staff Members"
          sub="Past and closed reservations are retained for record — they cannot be deleted."
        />
      </motion.div>

      {/* Search + filters button */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} flex flex-col gap-3 p-3`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1); // new search starts from page 1
              }}
              placeholder="Search by Name Staff ID or Mobile Number..."
              aria-label="Search staff"
              className={`${field} pl-9`}
            />
          </div>
          {/* Open the filter modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-expanded={filterOpen}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95 sm:w-auto"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Filter panel (opens under the search bar) */}
        {filtersOpen && (
          <div className="grid grid-cols-1 gap-2 border-t border-[#272D39] pt-3 sm:grid-cols-2">
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className={`${field} cursor-pointer appearance-none pr-8`}
              >
                {["All Statuses", "Active", "On Leave", "Inactive"].map((s) => (
                  <option key={s} value={s} className="bg-[#10131A]">
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
            <div className="relative">
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by department"
                className={`${field} cursor-pointer appearance-none pr-8`}
              >
                {departments.map((d) => (
                  <option key={d} value={d} className="bg-[#10131A]">
                    {d}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        )}
      </motion.div>

      {/* Staff table (scrolls sideways on small screens) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} overflow-hidden`}
      >
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-225 border-collapse text-left">
            <thead>
              <tr className="border-b border-[#272D39] bg-white/3">
                {COLUMNS.map(({ label, center }) => (
                  <th
                    key={label}
                    className={`whitespace-nowrap px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400 ${
                      center ? "text-center" : ""
                    }`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Only the 10 rows of the current page */}
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-10 text-center text-xs text-slate-500">
                    No staff members found
                  </td>
                </tr>
              ) : (
                pageRows.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-[#272D39] transition-colors last:border-0 hover:bg-white/2"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{s.id}</td>
                    {/* Staff member: name + employment type (no avatar) */}
                    <td className="px-4 py-3">
                      <div className="min-w-0">
                        <p className="whitespace-nowrap text-[10px] font-semibold text-amber-400">{s.name}</p>
                        <p className="whitespace-nowrap text-[9px] text-white">{s.employmentType}</p>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] font-medium text-cyan-400">
                      {s.designation}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{s.department}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{s.mobile}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{s.joiningDate}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <StatusBadge status={s.status} />
                    </td>
                    {/* Action button (same style as Assets & AMC page) */}
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        data-staff-menu
                        onClick={(e) => toggleMenu(e, s.id)}
                        aria-label="Open actions menu"
                        aria-haspopup="menu"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (same as committee page): 10 rows per page, pages grow with the data */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {filtered.length} staff members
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
      </motion.div>

      {/* Row action dropdown (fixed, same style as Assets & AMC page, so the table scroll area never clips it) */}
      {menu && menuStaff && (
        <div
          role="menu"
          data-staff-menu
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              // Open the staff details modal
              setViewStaff(toStaffDetails(menuStaff));
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" /> View Profile
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              // Open the edit staff modal
              setEditStaff(toStaffEditData(menuStaff));
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Staff
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => toggleStatus(menuStaff.id)}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${
              menuStaff.status === "Inactive"
                ? "text-emerald-400 hover:bg-emerald-500/10"
                : "text-red-400 hover:bg-red-500/10"
            }`}
          >
            {menuStaff.status === "Inactive" ? (
              <>
                <UserCheck className="h-3.5 w-3.5" /> Activate Staff
              </>
            ) : (
              <>
                <UserX className="h-3.5 w-3.5" /> Deactivate Staff
              </>
            )}
          </button>
        </div>
      )}

      {/* Add staff drawer */}
      <AddStaffMemberModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(staff) => console.log(staff)}
      />

      {/* View staff details modal */}
      <ViewStaffDetailsModal
        open={!!viewStaff}
        onClose={() => setViewStaff(null)}
        staff={viewStaff ?? undefined}
        onEdit={(s) => console.log(s)}
      />

      {/* Edit staff modal */}
      <EditStaffMemberModal
        staff={editStaff}
        onClose={() => setEditStaff(null)}
        onSave={(s) => console.log(s)}
      />

      {/* Filter modal */}
      <FilterStaffModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f: StaffFilterValues) => console.log(f)}
      />
    </div>
  );
}