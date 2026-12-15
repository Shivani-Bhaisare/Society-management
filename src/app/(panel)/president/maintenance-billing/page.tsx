"use client";

import {
  useEffect,
  useMemo,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  // ADDED: arrows for the pagination buttons
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  LayoutTemplate,
  MoreVertical,
  Percent,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
  Wallet,
} from "lucide-react";
// Add invoice form (drawer)
import AddGenerateInvoiceModal, {
  type GenerateInvoicePayload,
} from "@/Components/AddGenerateInvoiceModal";
// ADDED: view invoice details popup
import ViewInvoiceDetailsModal from "@/Components/ViewInvoiceDetailsModal";
// ADDED: filter popup (Billing Period, Invoice Status, Due Date, Amount Range)
import FilterMaintenanceModal, {
  EMPTY_MAINTENANCE_FILTERS,
  type MaintenanceFilterValues,
} from "@/Components/FilterMaintenanceModal";

/* ---------- Animation (same as finance overview) ---------- */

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

// ADDED: 10 invoices per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as finance overview)
const stats = [
  {
    label: "Billed This Cycle",
    value: "₹58.4L",
    sub: "1,334 Invoices",
    subC: "text-blue-400",
    icon: FileText,
    c: "#3B82F6",
  },
  {
    label: "Collected",
    value: "₹41.3L",
    sub: "70.5% Collected",
    subC: "text-emerald-400",
    icon: Wallet,
    c: "#10B981",
  },
  {
    label: "Outstanding",
    value: "₹14.21L",
    sub: "312 Units Pending",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Overdue (>30 Days)",
    value: "₹3.5L",
    sub: "58 Units",
    subC: "text-red-400",
    icon: AlertTriangle,
    c: "#EF4444",
  },
  {
    label: "Late Fee Applied",
    value: "₹28,4000",
    sub: "This Cycle",
    subC: "text-slate-400",
    icon: Percent,
    c: "#00C2B8",
  },
  {
    label: "Billing Templates",
    value: "4",
    sub: "Standard, Penthouse, Shop",
    subC: "text-slate-400",
    icon: LayoutTemplate,
    c: "#6C63FF",
  },
];

// Invoices table
type InvoiceStatus = "Paid" | "Overdue" | "Partial" | "Pending";

type Invoice = {
  id: number;
  invoice: string;
  cycle: string;
  resident: string;
  unit: string;
  amount: string;
  paid: string;
  due: string;
  status: InvoiceStatus;
};

// Starting list (the real list lives in state inside the page)
const initialInvoices: Invoice[] = [
  { id: 1, invoice: "INV-2026-1002", cycle: "Oct 2026", resident: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", paid: "₹ 8,500", due: "15 Oct 2026", status: "Paid" },
  { id: 2, invoice: "INV-2026-1003", cycle: "Oct 2026", resident: "Priya Sharma", unit: "B-1202", amount: "₹ 11,500", paid: "₹ 0", due: "15 Oct 2026", status: "Overdue" },
  { id: 3, invoice: "INV-2026-1004", cycle: "Oct 2026", resident: "Rohan Mehta", unit: "C-1203", amount: "₹ 8,500", paid: "₹ 2,500", due: "15 Oct 2026", status: "Partial" },
  { id: 4, invoice: "INV-2026-1005", cycle: "Oct 2026", resident: "Vikram Patel", unit: "A-1204", amount: "₹ 1,500", paid: "₹ 0", due: "15 Oct 2026", status: "Paid" },
  { id: 5, invoice: "INV-2026-1006", cycle: "Oct 2026", resident: "Neha Kapoor", unit: "D-1205", amount: "₹ 7,500", paid: "₹ 0", due: "15 Oct 2026", status: "Pending" },
];

// Badge color for each invoice status
const statusStyle: Record<InvoiceStatus, string> = {
  Paid: "bg-emerald-500/10 text-emerald-400",
  Overdue: "bg-red-500/10 text-red-400",
  Partial: "bg-amber-500/10 text-amber-400",
  Pending: "bg-orange-500/10 text-orange-400",
};

// Row action menu items (the last one is shown in red)
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Send Reminder", icon: Bell, danger: false },
  { label: "Download PDF", icon: Download, danger: true },
];

// Charge heads (per-unit monthly charges)
const chargeHeads = [
  { label: "Maintenance", amount: "₹3,200" },
  { label: "Maintenance", amount: "₹3,200" },
  { label: "Maintenance", amount: "₹3,200" },
  { label: "Maintenance", amount: "₹3,200" },
];
const chargeTotal = "₹4,850";

// Collection progress by tower
const towers = [
  { name: "Tower A", pct: 75, color: "#10B981" },
  { name: "Tower B", pct: 69, color: "#10B981" },
  { name: "Tower E", pct: 58, color: "#F59E0B" },
  { name: "Tower D", pct: 77, color: "#10B981" },
  { name: "Tower C", pct: 63, color: "#10B981" },
  { name: "Tower B", pct: 82, color: "#F59E0B" },
];

// Automated billing schedule
const billingCycle = [
  { date: "01 Oct", text: "Invoices generated" },
  { date: "66 Oct", text: "Invoices Emailed & Sent on WhatsApp" },
  { date: "55 Oct", text: "First Reminder" },
  { date: "40 Oct", text: "Due Date" },
  { date: "01 Oct", text: "Last Fee (2%) applied" },
  { date: "11 Oct", text: "Invoices generated" },
  { date: "10 Oct", text: "Invoices generated" },
];

/* ---------- Shared styles (same as finance overview) ---------- */

// Dark card used everywhere
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell (centered, "L" versions are left aligned)
const th = "px-3 py-3 text-center font-medium uppercase tracking-wider";
const thL = "px-3 py-3 text-left font-medium uppercase tracking-wider";
const td = "whitespace-nowrap border-t border-[#272D39] px-3 py-3 text-center";
const tdL = "whitespace-nowrap border-t border-[#272D39] px-3 py-3 text-left";

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}

/* ---------- Page ---------- */

export default function MaintenanceBillingPage() {
  // Search text for the invoices table
  const [query, setQuery] = useState("");
  // ADDED: current page of the invoices table
  const [page, setPage] = useState(1);
  // Invoices list in state, so a new invoice can be added to the table
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  // Add form open / close (true = form is visible)
  const [open, setOpen] = useState(false);
  // ADDED: invoice shown in the View Details popup (null = popup closed)
  const [viewing, setViewing] = useState<Invoice | null>(null);
  // ADDED: filter popup open / close (true = popup is visible)
  const [filterOpen, setFilterOpen] = useState(false);
  // ADDED: currently applied filters (used to pre-fill the filter popup)
  const [filters, setFilters] = useState<MaintenanceFilterValues>(
    EMPTY_MAINTENANCE_FILTERS,
  );
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Filter rows by invoice number, resident, unit or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((r) =>
      [r.invoice, r.resident, r.unit, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, invoices]);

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

  // Form Save -> new invoice appears at the top of the table
  const handleSave = (data: GenerateInvoicePayload) => {
    setInvoices((prev) => {
      // Next invoice number = highest existing number + 1
      const last = prev.reduce(
        (max, r) => Math.max(max, Number(r.invoice.split("-").pop()) || 0),
        1000,
      );

      return [
        {
          id: Date.now(),
          invoice: `INV-2026-${last + 1}`,
          cycle: data.billingPeriod,
          resident: data.resident,
          unit: data.unit,
          amount: `₹ ${Number(data.amount).toLocaleString("en-IN")}`,
          paid: "₹ 0",
          due: `15 ${data.billingPeriod}`,
          status: "Pending",
        },
        ...prev,
      ];
    });
    // TODO: add the API call here
  };

  // CHANGED: runs when an action menu item is clicked
  const handleMenuAction = (label: string) => {
    const selected = invoices.find((r) => r.id === menu?.id);
    // ADDED: "View Details" opens the details popup for the selected row
    if (label === "View Details" && selected) setViewing(selected);
    setMenu(null);
  };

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

  const openMenu = (e: ReactMouseEvent<HTMLButtonElement>, id: number) => {
    e.stopPropagation();
    if (menu?.id === id) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Menu is ~170px wide and ~110px tall (3 items); flip up if there is no room below
    const top =
      rect.bottom + 110 > window.innerHeight ? rect.top - 110 : rect.bottom + 6;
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
          <h1 className="text-xl font-bold sm:text-2xl">Maintenance & Billing</h1>
          <p className="text-xs text-slate-400">
            Generate maintenance bills, track unit-wise dues and manage billing
            cycles, charges and late fees.
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              October 2026 cycle
            </span>
            <span>•</span>
            <span>Generated 01 Oct 2026</span>
            <span>•</span>
            <span>1,248 units</span>
          </p>
        </motion.div>

        {/* Generate Invoice first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Generate Invoice
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as finance overview) */}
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
            <p className={`mt-1 flex items-center gap-1 text-[10px] ${subC}`}>
              {sub}
            </p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Search + filters bar */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} flex items-center justify-between gap-2 p-3`}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            // CHANGED: a new search starts from page 1
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by invoice, resident, Unit..."
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        {/* CHANGED: Filters button now opens the filter popup */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Filters</span>
        </button>
      </motion.div>

      {/* Invoices table (scrolls sideways on small screens) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-200 text-[11px]">
            <thead className="text-[10px] text-slate-400">
              <tr>
                <th className={thL}>Invoice</th>
                <th className={thL}>Resident</th>
                <th className={th}>Amount</th>
                <th className={th}>Paid</th>
                <th className={th}>Due Date</th>
                <th className={th}>Status</th>
                <th className={th}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* CHANGED: only the 10 rows of the current page */}
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Invoice number + cycle */}
                  <td className={tdL}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.invoice}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.cycle}
                      </span>
                    </span>
                  </td>

                  {/* Resident name + unit */}
                  <td className={tdL}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.resident}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.unit}
                      </span>
                    </span>
                  </td>

                  <td className={td}>{r.amount}</td>
                  <td className={td}>{r.paid}</td>
                  <td className={td}>{r.due}</td>

                  {/* Status badge */}
                  <td className={td}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] ${statusStyle[r.status]}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {r.status}
                    </span>
                  </td>

                  {/* Action menu button (same bordered button as residents master) */}
                  <td className={td}>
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

              {/* Empty state when search finds nothing */}
              {list.length === 0 && (
                <tr>
                  <td colSpan={7} className={`${td} py-8 text-slate-500`}>
                    No invoices found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ADDED: Pagination: 10 rows per page, pages grow with the data */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {list.length} invoices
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

      {/* Charge heads + collection by tower + billing cycle */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {/* ---------- Charge heads ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Charge Heads"
            sub="Per-unit monthly charges (standard 2BHK)"
          />

          <div className={`${CARD} flex flex-1 flex-col overflow-hidden`}>
            {chargeHeads.map((c, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-[#272D39] px-4 py-3 text-[11px]"
              >
                <span className="text-slate-300">{c.label}</span>
                <span className="font-medium">{c.amount}</span>
              </div>
            ))}

            {/* Total row */}
            <div className="mt-auto flex items-center justify-between px-4 py-3 text-xs font-bold">
              <span>Total</span>
              <span>{chargeTotal}</span>
            </div>
          </div>
        </motion.section>

        {/* ---------- Collection by tower ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Collection By Tower" sub="October 2026 cycle" />

          <div className={`${CARD} flex flex-1 flex-col gap-4 p-4`}>
            {towers.map((t, i) => (
              <div key={i}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">{t.name}</span>
                  <span className="font-medium">{t.pct}%</span>
                </div>
                {/* Progress bar: colored fill on a white track */}
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${t.pct}%`, background: t.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Billing cycle ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Billing Cycle" sub="Automated schedule" />

          <ul className={`${CARD} flex flex-1 flex-col gap-3 p-4 text-[11px]`}>
            {billingCycle.map((b, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span className="w-12 shrink-0 text-slate-400">{b.date}</span>
                <span className="text-slate-300">{b.text}</span>
              </li>
            ))}
          </ul>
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

      {/* Add Generate Invoice form (opens when open = true) */}
      <AddGenerateInvoiceModal
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={handleSave}
      />

      {/* ADDED: View Details popup (opens when viewing has an invoice) */}
      <ViewInvoiceDetailsModal
        invoice={viewing}
        onClose={() => setViewing(null)}
      />

      {/* ADDED: Filter popup (opens when filterOpen = true) */}
      <FilterMaintenanceModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />
    </div>
  );
}