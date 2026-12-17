"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import AddNewVendorModal from "@/Components/AddNewVendorModal"; // add vendor drawer
// ADDED: filter modal
import FilterVendorModal, {
  EMPTY_VENDOR_FILTERS,
  type VendorFilterValues,
} from "@/Components/FilterVendorModal";

import ViewVendorModal, { toVendorDetails, type VendorDetails } from "@/Components/ViewVendorModal"; // view vendor modal

/* ---------- Animation (same as staff page) ---------- */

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

const PAGE_SIZE = 10; // 10 vendors per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type VendorStatus = "Active" | "Inactive";
type ContractState = "Active Contract" | "Inactive Contract" | "Expiring Soon";

type Vendor = {
  id: string; // vendor id like VED-001
  name: string; // company name
  contactPerson: string;
  category: string;
  contactNumber: string;
  gstin: string; // two parts separated by a space, shown on two lines
  contractPeriod: string;
  contractState: ContractState;
  amc: boolean; // true = With AMC, false = Without AMC
  rating: number;
  status: VendorStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Stat cards (c = icon color, bar = bottom line color)
const stats = [
  { label: "Total Vendors", value: "40", sub: "Registered service providers", subC: "text-slate-400", icon: Users, c: "#3B82F6", bar: "#14B8A6" },
  { label: "Active Vendors", value: "20", sub: "Currently engaged", subC: "text-slate-400", icon: ShieldCheck, c: "#10B981", bar: "#10B981" },
  { label: "Contracts Expiring Soon", value: "05", sub: "Ending within 30 days", subC: "text-slate-400", icon: CalendarDays, c: "#F59E0B", bar: "#F59E0B" },
  { label: "AMC Vendors", value: "14", sub: "With maintenance contracts", subC: "text-slate-400", icon: FileText, c: "#A855F7", bar: "#A855F7" },
];

// Vendor list (starting data)
const INITIAL_VENDORS: Vendor[] = [
  { id: "VED-001", name: "Secure Tech Services", contactPerson: "Amit Sharma", category: "Security", contactNumber: "8717896845", gstin: "27AABCM CBSDK341", contractPeriod: "01-Jun-26 - 31-Dec-26", contractState: "Active Contract", amc: true, rating: 4.8, status: "Active" },
  { id: "VED-002", name: "CleanPro Facility Services", contactPerson: "Rajesh Verma", category: "Housekeeping", contactNumber: "7717896845", gstin: "67AABCM CBSDK341", contractPeriod: "01-Jun-26 - 31-Dec-26", contractState: "Inactive Contract", amc: false, rating: 4.8, status: "Inactive" },
  { id: "VED-003", name: "LiftCare Solutions", contactPerson: "Sandeep Patel", category: "Lift Maintenance", contactNumber: "6717896845", gstin: "97AABCM CBSDK341", contractPeriod: "01-Jun-26 - 31-Dec-26", contractState: "Expiring Soon", amc: true, rating: 4.8, status: "Active" },
  { id: "VED-004", name: "AquaFlow Services", contactPerson: "Mohan Singh", category: "Plumbing & Water", contactNumber: "8717896845", gstin: "37AABCM CBSDK341", contractPeriod: "01-Jun-26 - 31-Dec-26", contractState: "Active Contract", amc: false, rating: 4.8, status: "Active" },
  { id: "VED-005", name: "GreenScape HortiCare", contactPerson: "Nitin Pawar", category: "Gardening & Landscaping", contactNumber: "8717896845", gstin: "17AABCM CBSDK341", contractPeriod: "01-Jun-26 - 31-Dec-26", contractState: "Active Contract", amc: true, rating: 4.8, status: "Active" },
];

// Table columns (label + text alignment)
const COLUMNS: { label: string; left?: boolean }[] = [
  { label: "Vendor ID" },
  { label: "Vendor & Contact", left: true },
  { label: "Category" },
  { label: "Contact Number" },
  { label: "GSTIN" },
  { label: "Contract Period" },
  { label: "AMC Status" },
  { label: "Rating" },
  { label: "Status" },
  { label: "Action" },
];

// Size of the action menu (px), used to keep it inside the screen
const MENU_WIDTH = 170;
const MENU_HEIGHT = 120;

// Badge colors for each vendor status
const STATUS_STYLES: Record<VendorStatus, { badge: string; dot: string }> = {
  Active: { badge: "bg-emerald-50 text-emerald-600", dot: "bg-emerald-500" },
  Inactive: { badge: "bg-red-50 text-red-600", dot: "bg-red-500" },
};

// Contract period colors for each contract state
const CONTRACT_STYLES: Record<ContractState, { date: string; label: string }> = {
  "Active Contract": { date: "text-emerald-400", label: "text-emerald-500" },
  "Inactive Contract": { date: "text-red-500", label: "text-red-500" },
  "Expiring Soon": { date: "text-orange-400", label: "text-orange-500" },
};

// ADDED: filter modal contract option -> vendor contract state
const CONTRACT_FILTER_MAP: Record<string, ContractState> = {
  Active: "Active Contract",
  "Expiring Soon": "Expiring Soon",
  Inactive: "Inactive Contract",
};

/* ---------- Shared styles (same as staff page) ---------- */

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

// Status badge (Active / Inactive)
function StatusBadge({ status }: { status: VendorStatus }) {
  const { badge, dot } = STATUS_STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// AMC pill (With AMC / Without AMC)
function AmcBadge({ amc }: { amc: boolean }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold ${
        amc ? "text-amber-700" : "text-slate-700"
      }`}
    >
      {amc ? "With AMC" : "Without AMC"}
    </span>
  );
}

/* ---------- Page ---------- */

export default function VendorManagementPage() {
  const [vendors, setVendors] = useState<Vendor[]>(INITIAL_VENDORS);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [viewVendor, setViewVendor] = useState<VendorDetails | null>(null); // view vendor modal
  const closeViewVendor = useCallback(() => setViewVendor(null), []);
  const [exportOpen, setExportOpen] = useState(false); // export dropdown
  const [addOpen, setAddOpen] = useState(false); // add vendor drawer
  // ADDED: filter modal open / close + the applied filters
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState<VendorFilterValues>(EMPTY_VENDOR_FILTERS);
  // Row action menu: which vendor, and where to show it on the screen
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);

  // REMOVED: status / category filter inputs and the filter panel under the search bar

  // CHANGED: filter by search + the filters chosen in the filter modal
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vendors.filter(
      (v) =>
        (!q ||
          [v.name, v.id, v.contactPerson, v.contactNumber, v.category].some((x) =>
            x.toLowerCase().includes(q),
          )) &&
        (!filters.category || v.category === filters.category) &&
        (!filters.contract || v.contractState === CONTRACT_FILTER_MAP[filters.contract]) &&
        (!filters.amc || v.amc === (filters.amc === "With AMC")) &&
        (!filters.status || v.status === filters.status),
    );
  }, [vendors, query, filters]);

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / API refresh)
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
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i);

  // "Showing X-Y of Z" numbers
  const start = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, filtered.length);

  // The vendor whose action menu is open
  const menuVendor = menu ? vendors.find((v) => v.id === menu.id) : undefined;

  // Close menus when clicking outside, scrolling or resizing the window
  useEffect(() => {
    const closeAll = () => {
      setMenu(null);
      setExportOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      // Clicks inside a menu or its button are handled by the elements themselves
      if (!(e.target as HTMLElement).closest("[data-vendor-menu]")) closeAll();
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

  // Deactivate an active vendor, or activate an inactive one
  const toggleStatus = (id: string) => {
    // TODO: add API call here
    setVendors((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: v.status === "Inactive" ? "Active" : "Inactive" } : v)),
    );
    setMenu(null);
  };

  // Download the filtered list as a CSV file
  const exportCsv = () => {
    const header = ["Vendor ID", "Vendor", "Contact Person", "Category", "Contact Number", "GSTIN", "Contract Period", "Contract State", "AMC", "Rating", "Status"];
    const lines = filtered.map((v) => [
      v.id,
      v.name,
      v.contactPerson,
      v.category,
      v.contactNumber,
      v.gstin,
      v.contractPeriod,
      v.contractState,
      v.amc ? "With AMC" : "Without AMC",
      v.rating,
      v.status,
    ]);
    const csv = [header, ...lines]
      .map((r) => r.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "vendors.csv";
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
          <h1 className="text-xl font-bold sm:text-2xl">Vendor Management</h1>
          <p className="text-xs text-slate-400">
            Manage service providers, vendor contracts, compliance details, and performance.
          </p>
        </motion.div>

        {/* Add Vendor first, then Export */}
        <motion.div variants={item} className="flex flex-wrap items-center gap-2">
          {/* Open the add vendor form */}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Vendor
          </button>

          {/* Export dropdown */}
          <div className="relative" data-vendor-menu>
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
        {stats.map(({ label, value, sub, subC, icon: Icon, c, bar }) => (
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
            <span className="absolute inset-x-0 bottom-0 h-0.75" style={{ background: bar }} />
          </motion.div>
        ))}
      </motion.div>

      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT}>
        <SectionTitle
          title="All Vendor"
          sub="View and manage registered society service providers."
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
              placeholder="Search by Vendor Name & Contact Number Vendor ID..."
              aria-label="Search vendors"
              className={`${field} pl-9`}
            />
          </div>
          {/* CHANGED: Filters button opens the filter modal */}
          <button
            type="button"
            onClick={() => setShowFilter(true)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95 sm:w-auto"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>
      </motion.div>

      {/* Vendor table (scrolls sideways on small screens) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} overflow-hidden`}
      >
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-275 border-collapse text-center">
            <thead>
              <tr className="border-b border-[#272D39] bg-white/3">
                {COLUMNS.map(({ label, left }) => (
                  <th
                    key={label}
                    className={`whitespace-nowrap px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400 ${
                      left ? "text-left" : "text-center"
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
                    No vendors found
                  </td>
                </tr>
              ) : (
                pageRows.map((v) => {
                  const contract = CONTRACT_STYLES[v.contractState];
                  return (
                    <tr
                      key={v.id}
                      className="border-b border-[#272D39] transition-colors last:border-0 hover:bg-white/2"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{v.id}</td>

                      {/* Vendor: company name + contact person */}
                      <td className="px-4 py-3 text-left">
                        <p className="whitespace-nowrap text-[10px] font-semibold text-cyan-400">{v.name}</p>
                        <p className="whitespace-nowrap text-[9px] text-white">{v.contactPerson}</p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{v.category}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">{v.contactNumber}</td>

                      {/* GSTIN shown on two lines */}
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">
                        {v.gstin.split(" ").map((part) => (
                          <p key={part}>{part}</p>
                        ))}
                      </td>

                      {/* Contract period + contract state */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className={`text-[10px] font-medium ${contract.date}`}>{v.contractPeriod}</p>
                        <p className={`text-[8px] ${contract.label}`}>{v.contractState}</p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <AmcBadge amc={v.amc} />
                      </td>

                      {/* Rating */}
                      <td className="whitespace-nowrap px-4 py-3 text-[10px] text-white">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {v.rating.toFixed(1)}/5
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={v.status} />
                      </td>

                      {/* Action button */}
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          data-vendor-menu
                          onClick={(e) => toggleMenu(e, v.id)}
                          aria-label="Open actions menu"
                          aria-haspopup="menu"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination: 10 rows per page, pages grow with the data */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {filtered.length} vendors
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

      {/* Row action dropdown (fixed, so the table scroll area never clips it) */}
      {menu && menuVendor && (
        <div
          role="menu"
          data-vendor-menu
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {/* CHANGED: View Profile now has the same color as Edit Vendor */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setViewVendor(
                toVendorDetails({
                  ...menuVendor,
                  mobile: menuVendor.contactNumber,
                  contractStatus: menuVendor.contractState,
                  amc: menuVendor.amc ? "With AMC" : "Without AMC",
                }),
              );
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" /> View Profile
          </button>
          {/* CHANGED: Edit Vendor opens the Add Vendor form */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAddOpen(true);
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Vendor
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => toggleStatus(menuVendor.id)}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${
              menuVendor.status === "Inactive"
                ? "text-emerald-400 hover:bg-emerald-500/10"
                : "text-red-400 hover:bg-red-500/10"
            }`}
          >
            {menuVendor.status === "Inactive" ? (
              <>
                <UserCheck className="h-3.5 w-3.5" /> Activate Vendor
              </>
            ) : (
              <>
                <UserX className="h-3.5 w-3.5" /> Deactivate Vendor
              </>
            )}
          </button>
        </div>
      )}

      {/* Add vendor drawer (also used by Edit Vendor) */}
      <AddNewVendorModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(vendor) => console.log(vendor)}
      />

      {/* View vendor modal */}
      <ViewVendorModal open={!!viewVendor} vendor={viewVendor} onClose={closeViewVendor} />

      {/* ADDED: Filter modal (applied filters go back to page 1) */}
      <FilterVendorModal
        open={showFilter}
        onClose={() => setShowFilter(false)}
        initial={filters}
        onApply={(f) => {
          setFilters(f);
          setPage(1);
        }}
      />
    </div>
  );
}