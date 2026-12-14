"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Home,
  Landmark,
  Plus,
  ReceiptText,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  Wallet,
} from "lucide-react";
// ADDED: Record Transaction modal
import AddRecordTransactionModal, {
  type TransactionPayload,
} from "@/Components/AddRecordTransactionModal";
// ADDED: Filter modal
import FilterFinanceModal, {
  EMPTY_FINANCE_FILTERS,
} from "@/Components/FilterFinanceModal";

/* ---------- Animation (same as residents master) ---------- */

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

/* ---------- ADDED: Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 transactions per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as residents master)
const stats = [
  {
    label: "Total Collections",
    value: "₹8,42,000",
    sub: "+5.3% vs. Previous Month",
    subC: "text-emerald-400",
    icon: ReceiptText,
    c: "#6C63FF",
    trend: true,
  },
  {
    label: "Outstanding Dues",
    value: "₹1,22,000",
    sub: "84 units With Outstanding Balances",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
    trend: false,
  },
  {
    label: "Total Expenses",
    value: "₹5,16,000",
    sub: "61.3% Of Collections",
    subC: "text-red-400",
    icon: Wallet,
    c: "#EF4444",
    trend: false,
  },
  {
    label: "Available Bank Balance",
    value: "₹12,42,000",
    sub: "Across 2 Bank Accounts",
    subC: "text-sky-400",
    icon: Landmark,
    c: "#3B82F6",
    trend: false,
  },
];

// Chart data in lakhs (L). Max value on the Y axis is 10
const chartData = {
  "6M": [
    { month: "Apr", income: 7.2, expense: 4.4 },
    { month: "May", income: 7.5, expense: 4.8 },
    { month: "Jun", income: 8.06, expense: 5.0 },
    { month: "Jul", income: 7.8, expense: 4.9 },
    { month: "Aug", income: 8.0, expense: 5.0 },
    { month: "Sep", income: 8.5, expense: 5.3 },
  ],
  "12M": [
    { month: "Oct", income: 6.8, expense: 4.2 },
    { month: "Nov", income: 7.0, expense: 4.5 },
    { month: "Dec", income: 7.4, expense: 4.9 },
    { month: "Jan", income: 7.1, expense: 4.6 },
    { month: "Feb", income: 7.3, expense: 4.7 },
    { month: "Mar", income: 7.6, expense: 4.8 },
    { month: "Apr", income: 7.2, expense: 4.4 },
    { month: "May", income: 7.5, expense: 4.8 },
    { month: "Jun", income: 8.06, expense: 5.0 },
    { month: "Jul", income: 7.8, expense: 4.9 },
    { month: "Aug", income: 8.0, expense: 5.0 },
    { month: "Sep", income: 8.5, expense: 5.3 },
  ],
} as const;

type Range = keyof typeof chartData;

// Y axis labels (top to bottom)
const yTicks = [10, 7.5, 5, 2.5, 0];
const Y_MAX = 10;

// "Needs Attention" cards (change the links to your real pages)
const attention = [
  {
    title: "Vendor Payments",
    desc: "Payments awaiting approval.",
    meta: "3 pending · ₹1,28,400",
    action: "Review Payments",
    href: "/president/payments",
    icon: CreditCard,
    border: "border-l-amber-500",
    iconC: "text-amber-400",
  },
  {
    title: "Bank Reconciliation",
    desc: "Account Reconciliation Requires Attention",
    meta: "6 Unmatched Entries · HDFC Operating A/c",
    action: "Reconcile Account",
    href: "/president/finance",
    icon: FileText,
    border: "border-l-red-500",
    iconC: "text-red-400",
  },
  {
    title: "Overdue Maintenance",
    desc: "84 Units Have Outstanding Balance",
    meta: "₹1,28,400 Outstanding",
    action: "Review Dues",
    href: "/president/billing",
    icon: Home,
    border: "border-l-red-500",
    iconC: "text-red-400",
  },
];

// Recent transactions
type Transaction = {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: string;
  status: "Completed" | "Pending";
};

const transactions: Transaction[] = [
  { id: "TXN-20655-01", date: "18 Oct 2026", description: "Maintenance Collection", category: "Income", amount: "₹ 18,500", status: "Completed" },
  { id: "TXN-20655-02", date: "18 Oct 2026", description: "Electricity Bill", category: "Utilities", amount: "₹ 12,400", status: "Pending" },
  { id: "TXN-20655-03", date: "18 Oct 2026", description: "Security Services", category: "Vendor Payment", amount: "₹ 5,500", status: "Completed" },
  { id: "TXN-20655-04", date: "18 Oct 2026", description: "Parking Charges", category: "Repairs", amount: "₹ 3,200", status: "Pending" },
  { id: "TXN-20655-05", date: "18 Oct 2026", description: "Plumbing Repairs", category: "Income", amount: "₹ 7,500", status: "Completed" },
];

/* ---------- Shared styles ---------- */

// Dark card used everywhere (same colors as residents master)
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell (centered like the Figma design)
const th = "px-3 py-3 text-center font-medium uppercase tracking-wider";
const td = "whitespace-nowrap border-t border-[#272D39] px-3 py-3 text-center";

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

export default function FinanceOverviewPage() {
  // Chart range toggle (6 months / 12 months)
  const [range, setRange] = useState<Range>("6M");
  // Search text for the transactions table
  const [query, setQuery] = useState("");
  // ADDED: Pagination - current page number
  const [page, setPage] = useState(1);
  // ADDED: Record Transaction modal open / closed
  const [recordOpen, setRecordOpen] = useState(false);
  // ADDED: Filter modal open / closed and applied filters
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FINANCE_FILTERS);

  const data = chartData[range];

  // Net surplus = total income - total expenses for the selected range
  const surplus = useMemo(
    () => data.reduce((sum, d) => sum + d.income - d.expense, 0).toFixed(2),
    [data],
  );

  // Filter table rows by ID, description, category or date
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter((t) =>
      [t.id, t.description, t.category, t.date].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query]);

  // ADDED: Pagination - total pages from the data
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: Pagination - keep the current page valid when the list gets shorter
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: Pagination - only the rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ADDED: Pagination - page number buttons, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // ADDED: Pagination - "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  // ADDED: runs when the Record Transaction form is saved
  const handleSaveTransaction = (data: TransactionPayload) => {
    // TODO: call the API here to save the transaction
    console.log("New transaction:", data);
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
          <h1 className="text-xl font-bold sm:text-2xl">Finance Overview</h1>
          <p className="text-xs text-slate-400">
            Monitor society collections, expenses, account balances, and
            financial performance in one place.
          </p>
        </motion.div>

        {/* Record Transaction first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          {/* CHANGED: button now opens the Record Transaction modal */}
          <button
            type="button"
            onClick={() => setRecordOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Record Transaction
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as residents master) */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map(({ label, value, sub, subC, icon: Icon, c, trend }) => (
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
              {trend && <TrendingUp className="h-3 w-3" />}
              {sub}
            </p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Income vs. Expenses chart */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3"
      >
        <div className="flex items-start justify-between gap-3">
          <SectionTitle
            title="Income vs. Expenses"
            sub={
              <>
                Net surplus of{" "}
                <span className="text-emerald-400">₹{surplus}L</span> over the
                last {range === "6M" ? "6" : "12"} months
              </>
            }
          />

          {/* 6M / 12M toggle */}
          <div className="flex shrink-0 rounded-md border border-[#272D39] bg-[#10131A] p-0.5">
            {(["6M", "12M"] as Range[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`cursor-pointer rounded px-3 py-1 text-[11px] font-medium transition-colors ${
                  range === r
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className={`${CARD} p-4`}>
          {/* Horizontal scroll on small screens so the bars never get squeezed */}
          <div className="overflow-x-auto">
            <div className={range === "12M" ? "min-w-160" : "min-w-90"}>
              {/* Legend */}
              <div className="mb-4 flex items-center justify-center gap-4 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-slate-400" />
                  Expenses
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm bg-blue-500" />
                  Income
                </span>
              </div>

              {/* Plot area (left margin is reserved for the Y axis labels) */}
              <div className="relative ml-12 h-55">
                {/* Dashed grid lines + Y axis labels */}
                <div className="absolute inset-0 flex flex-col justify-between">
                  {yTicks.map((t) => (
                    <div
                      key={t}
                      className="relative border-t border-dashed border-[#272D39]"
                    >
                      <span className="absolute -left-12 w-9 -translate-y-1/2 text-right text-[10px] text-slate-500">
                        ₹{t}L
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bars: income (blue) first, expenses (grey) second */}
                <div className="absolute inset-0 flex">
                  {data.map((d) => (
                    <div
                      key={d.month}
                      className="flex h-full flex-1 items-end justify-center gap-1.5"
                    >
                      <div
                        className="w-3 rounded-t-sm bg-blue-600 sm:w-5"
                        style={{ height: `${(d.income / Y_MAX) * 100}%` }}
                        title={`Income ₹${d.income}L`}
                      />
                      <div
                        className="w-3 rounded-t-sm bg-slate-400/70 sm:w-5"
                        style={{ height: `${(d.expense / Y_MAX) * 100}%` }}
                        title={`Expenses ₹${d.expense}L`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Month labels */}
              <div className="ml-12 mt-2 flex">
                {data.map((d) => (
                  <span
                    key={d.month}
                    className="flex-1 text-center text-[10px] text-slate-500"
                  >
                    {d.month}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Collection summary + needs attention */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 xl:grid-cols-2"
      >
        {/* ---------- Collection summary ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Collection Summary"
            sub="September 2026 maintenance billing"
          />

          <div className={`${CARD} flex flex-1 flex-col`}>
            <div className="p-4">
              <div className="flex items-start justify-between text-[11px]">
                <span className="text-slate-400">Collection rate</span>
                <span className="text-slate-500">Target 95%</span>
              </div>

              <p className="mt-1 text-2xl font-bold">86.8%</p>

              {/* Progress bar: green = collected, amber = outstanding */}
              <div className="mt-3 flex h-2 w-full gap-0.75 overflow-hidden rounded-full">
                <span
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: "86.8%" }}
                />
                <span className="h-full flex-1 rounded-full bg-amber-500" />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>0%</span>
                <span>100%</span>
              </div>

              <p className="mt-4 border-b border-[#272D39] pb-2 text-[11px] text-slate-400">
                Total Billed
              </p>

              <ul className="mt-3 flex flex-col gap-2.5 text-xs">
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Collected
                  </span>
                  <span className="font-semibold text-emerald-400">
                    ₹8,42,000
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Outstanding
                  </span>
                  <span className="font-semibold text-amber-400">
                    ₹1,28,000
                  </span>
                </li>
              </ul>
            </div>

            {/* Card footer */}
            <div className="mt-auto flex items-center justify-between border-t border-[#272D39] px-4 py-3 text-[11px]">
              <span className="text-slate-500">84 of 640 units pending</span>
              <Link
                href="/president/billing"
                className="flex items-center gap-1 font-medium text-white hover:text-blue-400"
              >
                View Receivables <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* ---------- Needs attention (3 separate cards) ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Needs Attention"
            sub="Items that need a treasurer or committee action."
          />

          <div className="flex flex-col gap-2">
            {attention.map(
              ({ title, desc, meta, action, href, icon: Icon, border, iconC }) => (
                <div
                  key={title}
                  className={`flex items-start gap-3 rounded-xl border border-l-2 border-[#272D39] bg-[#10131A] p-3 ${border}`}
                >
                  {/* Icon box */}
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#272D39] bg-white/3 ${iconC}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{title}</p>
                    <p className="truncate text-[10px] text-slate-500">
                      {desc}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="text-[10px] text-slate-300">{meta}</p>
                      <Link
                        href={href}
                        className="flex items-center gap-1 text-[10px] font-medium text-blue-500 hover:text-blue-400"
                      >
                        {action} <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </motion.section>
      </motion.div>

      {/* Recent transactions */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3"
      >
        <SectionTitle
          title="Recent Transactions"
          sub="Latest financial activity across the society."
        />

        {/* Search + filters bar */}
        <div className={`${CARD} flex items-center justify-between gap-2 p-3`}>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1); // ADDED: new search starts from page 1
              }}
              placeholder="Search by ID, Description, Category..."
              className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
            />
          </div>

          {/* ADDED: Filter button opens the Filter modal */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {/* Table (scrolls sideways on small screens) */}
        <div className={`${CARD} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-175 text-[11px]">
              <thead className="text-[10px] text-slate-400">
                <tr>
                  <th className={th}>Transaction ID</th>
                  <th className={th}>Date</th>
                  <th className={th}>Description</th>
                  <th className={th}>Category</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>

              <tbody>
                {pageRows.map((t) => (
                  <tr key={t.id} className="hover:bg-white/2">
                    <td className={td}>{t.id}</td>
                    <td className={td}>{t.date}</td>
                    <td className={td}>{t.description}</td>
                    <td className={td}>{t.category}</td>
                    <td className={td}>{t.amount}</td>
                    <td className={td}>
                      {t.status === "Completed" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] text-emerald-400">
                          <Check className="h-3 w-3" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] text-amber-400">
                          <Clock className="h-3 w-3" />
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

                {/* Empty state when search finds nothing */}
                {list.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className={`${td} py-8 text-slate-500`}
                    >
                      No transactions found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* ADDED: Pagination (same as committee page) */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} transactions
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

      {/* ADDED: Record Transaction modal (opens when recordOpen = true) */}
      <AddRecordTransactionModal
        open={recordOpen}
        period="September 2026"
        onClose={() => setRecordOpen(false)}
        onSave={handleSaveTransaction}
      />

      {/* ADDED: Filter modal (opens when open = true) */}
      <FilterFinanceModal
        open={open}
        onClose={() => setOpen(false)}
        initial={filters}
        onApply={setFilters}
      />
    </div>
  );
}