"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Wallet,
  TriangleAlert,
  IndianRupee,
  Percent,
  Building2,
  Search,
  SlidersHorizontal,
  Plus,
  Upload,
  MoreVertical,
  Eye,
  Bell,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
// Send Reminder drawer (opens from the row menu)
import SendReminderModal, {
  type ReminderRecipient,
} from "@/Components/SendReminderModal";
// View Details popup (opens from the row menu -> "View Details")
import ViewReceivableDetailsModal, {
  type ResidentAccount,
} from "@/Components/ViewReceivableDetailsModal";
// Record Payment drawer (opens from the "Record Payment" button in the header)
import RecordPaymentDrawer from "@/Components/RecordPaymentDrawer";
// ADDED: Filter modal + its types (change the path if your file is in another folder)
import FilterCollectionReceivablesModal, {
  type CollectionReceivablesFilterValues,
  EMPTY_COLLECTION_RECEIVABLES_FILTERS,
} from "@/Components/FilterCollectionReceivablesModal";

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

// ADDED: 10 rows per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type DueStatus = "Overdue" | "Not Yet Due";

type Receivable = {
  id: number;
  resident: string;
  unit: string;
  tower: string;
  invoice: string;
  amount: string;
  paid: string;
  outstanding: string;
  dueDate: string;
  daysOverdue: string;
  status: DueStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as accounting)
const stats = [
  { label: "Total Outstanding", value: "₹1,30,000", sub: "Unpaid Resident Balances", subC: "text-blue-400", icon: Wallet, c: "#3B82F6" },
  { label: "Overdue Amount", value: "₹80,589", sub: "Amount Past Its Due Date", subC: "text-red-400", icon: TriangleAlert, c: "#EF4444" },
  { label: "Collected This Month", value: "₹8,41,000", sub: "Payments Received", subC: "text-emerald-400", icon: IndianRupee, c: "#10B981" },
  { label: "Collection Rate", value: "86.8%", sub: "Collected Divided By Billed", subC: "text-cyan-400", icon: Percent, c: "#06B6D4" },
  { label: "Units With Dues", value: "100 Units", sub: "Units With Outstanding Balances", subC: "text-orange-400", icon: Building2, c: "#F59E0B" },
];

// Monthly billed vs collected (values in ₹ Lakhs, max scale = 10L)
const trend = [
  { month: "Oct", billed: 5.4, collected: 4.9 },
  { month: "Nov", billed: 5.5, collected: 5.0 },
  { month: "Dec", billed: 5.6, collected: 5.1 },
  { month: "Jan", billed: 5.5, collected: 5.0 },
  { month: "Feb", billed: 5.7, collected: 5.2 },
  { month: "Mar", billed: 5.9, collected: 5.4 },
  { month: "Apr", billed: 5.6, collected: 5.0 },
  { month: "May", billed: 5.8, collected: 5.3 },
  { month: "Jun", billed: 6.2, collected: 5.8 },
  { month: "Jul", billed: 5.9, collected: 5.4 },
  { month: "Aug", billed: 5.8, collected: 5.2 },
  { month: "Sep", billed: 7.0, collected: 6.3 },
];
const CHART_MAX = 10; // chart top value in Lakhs

// Chart range options (number of latest months to show)
const ranges = [
  { label: "3 months", value: 3 },
  { label: "6 months", value: 6 },
  { label: "12 months", value: 12 },
];

// Outstanding receivable rows
const receivables: Receivable[] = [
  { id: 1, resident: "Amit Sharma", unit: "Unit A-101", tower: "Tower A", invoice: "INV-202555", amount: "₹18,589", paid: "₹0", outstanding: "₹1,589", dueDate: "Sep 10 2026", daysOverdue: "10", status: "Overdue" },
  { id: 2, resident: "Amit Sharma", unit: "Unit B-102", tower: "Tower B", invoice: "INV-202598", amount: "₹18,589", paid: "₹0", outstanding: "₹589", dueDate: "Sep 10 2026", daysOverdue: "10", status: "Overdue" },
  { id: 3, resident: "Amit Sharma", unit: "Unit C-103", tower: "Tower C", invoice: "INV-202588", amount: "₹18,589", paid: "₹870", outstanding: "₹1,889", dueDate: "Sep 10 2026", daysOverdue: "10", status: "Overdue" },
  { id: 4, resident: "Amit Sharma", unit: "Unit D-104", tower: "Tower D", invoice: "INV-202568", amount: "₹18,589", paid: "₹0", outstanding: "₹589", dueDate: "Sep 28 2026", daysOverdue: "--", status: "Not Yet Due" },
  { id: 5, resident: "Amit Sharma", unit: "Unit E-105", tower: "Tower E", invoice: "INV-202598", amount: "₹18,589", paid: "₹780", outstanding: "₹8,589", dueDate: "Sep 15 2026", daysOverdue: "--", status: "Not Yet Due" },
];

// ADDED: tower options for the Filter modal, taken from the table data
const TOWER_OPTIONS = Array.from(new Set(receivables.map((r) => r.tower)));

// Outstanding aging buckets (amount in rupees, used for the segmented bar)
const aging = [
  { label: "Not yet due", amount: 54000, c: "#3B82F6" },
  { label: "1 - 30 Days Overdue", amount: 42000, c: "#F59E0B" },
  { label: "31 - 60 Days Overdue", amount: 20000, c: "#F97316" },
  { label: "More Than 60 Days Overdue", amount: 12000, c: "#EF4444" },
];

// Recent collection activity feed
const activity = [
  { title: "Payment Received", who: "Arjun Singh · E-410", meta: "₹9,525 · 15 Min Ago", icon: CheckCircle2, c: "#10B981" },
  { title: "Partial Payment Recorded", who: "Priya Verma · E-510", meta: "₹1,500 · 1 Hr Ago", icon: IndianRupee, c: "#3B82F6" },
  { title: "Payment Reminder Issued", who: "Rohit Jain · E-918", meta: "SMS · 2 Hrs Ago", icon: Bell, c: "#F59E0B" },
  { title: "Reference Needs Verification", who: "Neha Patel · D-110", meta: "UPI-9871 · 3 Hrs Ago", icon: AlertCircle, c: "#EF4444" },
];

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const statusTone: Record<DueStatus, Tone> = {
  Overdue: "red",
  "Not Yet Due": "gray",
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

// Row action menu items ("Record Payment" removed)
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Send Reminder", icon: Bell, danger: false },
];

// Format a rupee number as ₹1,28,000 (Indian grouping)
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

// Convert a rupee string like "₹1,589" to a number (1589)
const toNumber = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;

// ADDED: collection status of a row (used by the "Collection Status" filter)
const collectionStatusOf = (r: Receivable) => {
  if (r.status === "Overdue") return "Overdue";
  const paid = toNumber(r.paid);
  const outstanding = toNumber(r.outstanding);
  if (outstanding === 0) return "Paid";
  if (paid > 0) return "Partially Paid";
  return "Unpaid";
};

// ADDED: receivable (aging) status of a row (used by the "Receivable Status" filter)
const receivableStatusOf = (r: Receivable) => {
  const days = Number(r.daysOverdue);
  if (r.status !== "Overdue" || !days) return "Current";
  if (days <= 30) return "0-30 Days";
  if (days <= 60) return "31-60 Days";
  if (days <= 90) return "61-90 Days";
  return "90+ Days";
};

// Convert a table row into the shape the View Details popup needs.
// Email, phone, history and reminders are demo values until the API provides them.
const toAccount = (r: Receivable): ResidentAccount => {
  const outstanding = toNumber(r.outstanding);
  const isOverdue = r.status === "Overdue";
  const paid = toNumber(r.paid);

  return {
    id: r.id,
    name: r.resident,
    unit: r.unit.replace(/^Unit\s+/i, ""), // "Unit A-101" -> "A-101"
    tower: r.tower,
    email: `${r.resident.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
    phone: "+91 98765 43210",
    totalOutstanding: outstanding,
    overdueAmount: isOverdue ? outstanding : 0,
    latestInvoice: r.invoice,
    invoices: [
      {
        title: r.invoice,
        due: r.dueDate,
        amount: outstanding,
        status: isOverdue ? "Overdue" : "Active",
      },
    ],
    history: [
      // Show a payment entry only if something was paid
      ...(paid > 0
        ? [
            {
              title: `${inr(paid)} Payment Recorded`,
              meta: "8 Sep 2026 · UPI",
              type: "payment" as const,
            },
          ]
        : []),
      {
        title: `${r.invoice} Generated`,
        meta: "1 Sep 2026 · Monthly Maintenance",
        type: "invoice" as const,
      },
    ],
    reminders: isOverdue
      ? [
          {
            title: "Payment Reminder Queued",
            meta: "1 Sep 2026 · Monthly Maintenance",
            status: "Queued",
          },
        ]
      : [],
  };
};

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

export default function CollectionsReceivablesPage() {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState(6);
  // ADDED: current page of the receivables table
  const [page, setPage] = useState(1);
  // ADDED: open / close state + applied values of the Filter modal
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<CollectionReceivablesFilterValues>(
    EMPTY_COLLECTION_RECEIVABLES_FILTERS,
  );
  // Row selected for the Send Reminder drawer (null = closed)
  const [reminderRow, setReminderRow] = useState<Receivable | null>(null);
  // Row selected for the View Details popup (null = closed)
  const [viewRow, setViewRow] = useState<Receivable | null>(null);
  // Record Payment drawer open / closed
  const [recordOpen, setRecordOpen] = useState(false);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // CHANGED: filter by the Filter modal values, then search by resident, unit, tower, invoice or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return receivables.filter((r) => {
      if (filters.tower && r.tower !== filters.tower) return false;
      if (filters.collectionStatus && collectionStatusOf(r) !== filters.collectionStatus) return false;
      if (filters.receivableStatus && receivableStatusOf(r) !== filters.receivableStatus) return false;
      // TODO: filter by filters.billingPeriod when the API sends the billing date
      if (!q) return true;
      return [r.resident, r.unit, r.tower, r.invoice, r.status].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [query, filters]);

  // ADDED: total pages (10 rows fill one page)
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / filter / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ADDED: page number buttons, at most 10 at a time, moving with the current page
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

  // Latest N months for the chart
  const chartData = useMemo(() => trend.slice(-range), [range]);

  // Aging totals
  const agingTotal = aging.reduce((sum, a) => sum + a.amount, 0);

  // Recipients passed to the Send Reminder drawer
  const reminderRecipients = useMemo<ReminderRecipient[]>(
    () =>
      reminderRow
        ? [
            {
              id: reminderRow.id,
              name: reminderRow.resident,
              unit: reminderRow.unit,
              outstanding: toNumber(reminderRow.outstanding),
            },
          ]
        : [],
    [reminderRow],
  );

  // Account data passed to the View Details popup (null = closed)
  const viewAccount = useMemo<ResidentAccount | null>(
    () => (viewRow ? toAccount(viewRow) : null),
    [viewRow],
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
            Collections & Receivables
          </h1>
          <p className="text-xs text-slate-400">
            Track resident dues, monitor overdue invoices, and improve society
            collection performance.
          </p>
        </motion.div>

        {/* Record Payment, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRecordOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Record Payment
          </button>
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

      {/* ---------- Monthly collection trend ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Monthly Collection Trend"
          sub="Billed Versus Collected - ₹ Lakhs"
          right={
            // Range dropdown
            <div className="relative shrink-0">
              <select
                value={range}
                onChange={(e) => setRange(Number(e.target.value))}
                aria-label="Chart range"
                className="cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-1.5 pl-3 pr-8 text-[11px] text-slate-300 outline-none transition-colors hover:bg-white/5 focus:border-[#A29CFF]/60"
              >
                {ranges.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          }
        />

        <div className={`${CARD} p-4`}>
          <div className="flex gap-3">
            {/* Y axis labels */}
            <div className="flex h-44 flex-col justify-between pb-0 text-[10px] text-slate-500">
              <span>10L</span>
              <span>5L</span>
              <span>0</span>
            </div>

            {/* Plot area */}
            <div className="min-w-0 flex-1">
              <div className="relative h-44">
                {/* Horizontal grid lines */}
                <span className="absolute inset-x-0 top-0 border-t border-[#272D39]" />
                <span className="absolute inset-x-0 top-1/2 border-t border-[#272D39]" />
                <span className="absolute inset-x-0 bottom-0 border-t border-[#272D39]" />

                {/* Bars */}
                <div className="absolute inset-0 flex items-end justify-around gap-1">
                  {chartData.map((d) => (
                    <div
                      key={d.month}
                      className="flex h-full items-end gap-1 sm:gap-1.5"
                    >
                      <span
                        title={`Billed: ₹${d.billed}L`}
                        className="w-2.5 rounded-t-sm bg-slate-200 sm:w-3.5"
                        style={{ height: `${(d.billed / CHART_MAX) * 100}%` }}
                      />
                      <span
                        title={`Collected: ₹${d.collected}L`}
                        className="w-2.5 rounded-t-sm bg-blue-600 sm:w-3.5"
                        style={{
                          height: `${(d.collected / CHART_MAX) * 100}%`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* X axis labels */}
              <div className="mt-2 flex justify-around text-[10px] text-slate-500">
                {chartData.map((d) => (
                  <span key={d.month}>{d.month}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 flex items-center gap-4 text-[10px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-200" /> Billed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />{" "}
              Collected
            </span>
          </div>
        </div>
      </motion.section>

      {/* ---------- Outstanding receivables ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Outstanding Receivables"
          sub="Review Resident Balances, Due Dates, and Collection Status"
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
              placeholder="Search by: Resident, Invoice, Tower..."
              className={`${field} pl-9`}
            />
          </div>
          <button
            type="button"
            // CHANGED: opens the Filter modal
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
                  <th className={th}>Resident / Unit</th>
                  <th className={`${th} text-center`}>Tower</th>
                  <th className={`${th} text-center`}>Invoice ID</th>
                  <th className={`${th} text-center`}>Invoice Amount</th>
                  <th className={`${th} text-center`}>Paid</th>
                  <th className={`${th} text-center`}>Outstanding</th>
                  <th className={`${th} text-center`}>Due Date</th>
                  <th className={`${th} text-center`}>Days Overdue</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {/* CHANGED: only the 10 rows of the current page */}
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Resident + unit */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium">{r.resident}</span>
                        <span className="block text-[10px] text-slate-400">
                          {r.unit}
                        </span>
                      </span>
                    </td>

                    <td className={`${td} text-center text-slate-300`}>
                      {r.tower}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.invoice}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.amount}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.paid}
                    </td>
                    <td className={`${td} text-center font-medium`}>
                      {r.outstanding}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.dueDate}
                    </td>
                    <td className={`${td} text-center text-slate-300`}>
                      {r.daysOverdue}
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
                      colSpan={10}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No receivables found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination (same as the parking page): 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} residents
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

      {/* ---------- Outstanding aging + recent collection activity ---------- */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        {/* Outstanding aging */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Outstanding Aging"
            sub="Balance by Days Past Due"
            right={
              <a
                href="#"
                className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
              >
                View Overdue Accounts <ArrowRight className="h-3 w-3" />
              </a>
            }
          />

          <div className={`${CARD} flex flex-1 flex-col gap-3 p-4`}>
            {/* Segmented aging bar */}
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/5">
              {aging.map((a) => (
                <span
                  key={a.label}
                  title={`${a.label}: ${inr(a.amount)}`}
                  style={{
                    width: `${(a.amount / agingTotal) * 100}%`,
                    background: a.c,
                  }}
                />
              ))}
            </div>

            {/* Aging rows */}
            <div className="flex flex-col">
              {aging.map((a) => (
                <div
                  key={a.label}
                  className="flex items-center justify-between gap-3 border-b border-[#272D39] py-2.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2 text-slate-300">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: a.c }}
                    />
                    <span className="truncate">{a.label}</span>
                  </span>
                  <span className="shrink-0 font-semibold">
                    {inr(a.amount)}
                  </span>
                </div>
              ))}
            </div>

            {/* Total row */}
            <div className="mt-auto flex items-center justify-between gap-3 rounded-lg bg-white/3 px-3 py-2.5 text-xs font-bold">
              <span>Total Outstanding</span>
              <span>{inr(agingTotal)}</span>
            </div>
          </div>
        </motion.section>

        {/* Recent collection activity */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Recent Collection Activity"
            sub="Latest Updates From Your Receivables Workspace"
            right={
              <a
                href="#"
                className="flex shrink-0 items-center gap-1 text-[10px] text-blue-400 hover:underline"
              >
                View All Activity <ArrowRight className="h-3 w-3" />
              </a>
            }
          />

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {activity.map(({ title, who, meta, icon: Icon, c }) => (
              <div
                key={title}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                    style={{ background: `${c}26`, color: c }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-xs font-medium">{title}</span>
                </span>

                <span className="block shrink-0 text-right leading-tight">
                  <span className="block text-[11px] text-slate-300">
                    {who}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {meta}
                  </span>
                </span>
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
              onClick={() => {
                const row = receivables.find((r) => r.id === menu.id) ?? null;
                // "Send Reminder" opens its drawer
                if (label === "Send Reminder") setReminderRow(row);
                // "View Details" opens the details popup
                if (label === "View Details") setViewRow(row);
                // Every item closes the menu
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

      {/* View details popup */}
      <ViewReceivableDetailsModal
        account={viewAccount}
        onClose={() => setViewRow(null)}
        onAccountLedger={(acc) => console.log("Open ledger:", acc.name)}
        onSendReminder={() => {
          // Close this popup and open the Send Reminder drawer for the same row
          const row = viewRow;
          setViewRow(null);
          setReminderRow(row);
        }}
        onRecordPayment={() => {
          // Close this popup and open the Record Payment drawer
          setViewRow(null);
          setRecordOpen(true);
        }}
      />

      {/* Send reminder drawer */}
      <SendReminderModal
        open={!!reminderRow}
        recipients={reminderRecipients}
        onClose={() => setReminderRow(null)}
        onSend={(data) => console.log("Reminder queued:", data)}
      />

      {/* Record payment drawer */}
      <RecordPaymentDrawer
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        onRecord={(data) => console.log("Payment recorded:", data)}
        onSaveDraft={(data) => console.log("Payment draft saved:", data)}
      />

      {/* ADDED: Filter modal */}
      <FilterCollectionReceivablesModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        towers={TOWER_OPTIONS}
        onApply={(data) => {
          // TODO: call the API with these filters here
          setFilters(data);
          setPage(1);
        }}
      />
    </div>
  );
}