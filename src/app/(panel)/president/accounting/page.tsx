"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Landmark,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Wallet,
  FileText,
  Search,
  SlidersHorizontal,
  Plus,
  Upload,
  MoreVertical,
  Download,
  Eye,
  CheckCircle2,
  Copy,
  BookOpen,
  // ADDED: arrows for the pagination buttons
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/Components/ui";
// New journal entry form (drawer)
import AddJournalEntryModal, {
  type JournalEntryPayload,
} from "@/Components/AddJournalEntryModal";
// ADDED: view journal entry details drawer
import ViewJournalEntryDetailsModal from "@/Components/ViewJournalEntryDetailsModal";
// ADDED: Filter modal
import FilterAccountingModal, {
  EMPTY_ACCOUNTING_FILTERS,
} from "@/Components/FilterAccountingModal";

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

/* ---------- Pagination ---------- */

// ADDED: 10 entries per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

// CHANGED: "Draft" and "Awaiting Approval" added because the drawer has these status chips
type VoucherStatus = "Posted" | "Pending" | "Draft" | "Awaiting Approval";

type Voucher = {
  id: number;
  voucher: string;
  date: string;
  narration: string;
  debit: string;
  credit: string;
  amount: string;
  status: VoucherStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Starting list (the real list lives in state inside the page)
const initialVouchers: Voucher[] = [
  { id: 1, voucher: "JV-2026-0258", date: "09 Oct 2026", narration: "Maintenance Collections UPI", debit: "Bank-HDFC Current", credit: "Maintenance Income", amount: "₹ 3,85,257", status: "Posted" },
  { id: 2, voucher: "JV-2026-0259", date: "09 Oct 2026", narration: "Security Agency Invoice - Sep", debit: "Security Expenses", credit: "Accounts Payable", amount: "₹ 31,85,257", status: "Posted" },
  { id: 3, voucher: "JV-2026-0260", date: "09 Oct 2026", narration: "Transfer to Sinking Fund", debit: "Sinking Fund", credit: "Bank - HDFC Current", amount: "₹ 35,85,257", status: "Pending" },
  { id: 4, voucher: "JV-2026-0261", date: "09 Oct 2026", narration: "Lift AMC - Quarterly", debit: "Repairs & AMC", credit: "Interest Income", amount: "₹ 13,95,857", status: "Posted" },
  { id: 5, voucher: "JV-2026-0262", date: "09 Oct 2026", narration: "FD Interest Credited", debit: "Bank - SBI FD", credit: "Interest Income", amount: "₹ 3,85,257", status: "Posted" },
];

// Stat cards (same card design as residents master)
const stats = [
  { label: "Bank Balance", value: "₹84.6L", sub: "3 Accounts", subC: "text-blue-400", icon: Landmark, c: "#3B82F6" },
  { label: "Income (YTD)", value: "₹3.35Cr", sub: "Apr–Oct 2026", subC: "text-emerald-400", icon: TrendingUp, c: "#10B981" },
  { label: "Expenses (YTD)", value: "₹2.41Cr", sub: "Apr–Oct 2026", subC: "text-red-400", icon: TrendingDown, c: "#EF4444" },
  { label: "Sinking Fund", value: "₹1.55Cr", sub: "Reserve Balance", subC: "text-orange-400", icon: PiggyBank, c: "#F59E0B" },
  { label: "Surplus (YTD)", value: "₹70.2L", sub: "22.8% Margin", subC: "text-blue-400", icon: Wallet, c: "#6C63FF" },
  { label: "Unposted Vouchers", value: "8", sub: "Need review", subC: "text-slate-400", icon: FileText, c: "#94A3B8" },
];

// Bank balances as of today
const bankAccounts = [
  { name: "HDFC Current •• 4521", amount: "₹ 40,62,005" },
  { name: "SBI Fixed Deposit •• 0058", amount: "₹ 40,62,005" },
  { name: "ICICI Saving •• 7785", amount: "₹ 4,62,005" },
];

// Income and expenditure summary (positive = green, negative = red)
const incomeExpense = [
  { label: "Maintenance Income", amount: "₹ 2,40,62,005", color: "text-emerald-400" },
  { label: "Interest & Other Income", amount: "₹ 40,62,005", color: "text-emerald-400" },
  { label: "Staff & Security", amount: "-₹ 1,12,40,62,005", color: "text-red-400" },
  { label: "Utilities", amount: "-₹ 54,62,005", color: "text-red-400" },
  { label: "Repairs & AMC", amount: "-₹ 34,62,005", color: "text-red-400" },
];
const surplusAmount = "₹ 71,00,000";

// Downloadable financial reports
const reports = [
  "Trial Balance",
  "Balance Sheet",
  "Income & Expenditure",
  "Receipts & Payments",
  "GST Summary",
];

/* ---------- Badge tones (same Badge component) ---------- */

// CHANGED: new statuses added
const statusTone: Record<VoucherStatus, "green" | "orange"> = {
  Posted: "green",
  Pending: "orange",
  Draft: "orange",
  "Awaiting Approval": "orange",
};

/* ---------- Shared styles (same as residents master) ---------- */

// Dark card (same colors and border as the residents master Card)
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Row action menu items (the last one can be shown in red with danger: true)
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Mark As Posted", icon: CheckCircle2, danger: false },
  { label: "Duplicate Entry", icon: Copy, danger: false },
  { label: "View Ledger", icon: BookOpen, danger: false },
];

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

/* ---------- Page ---------- */

export default function AccountingPage() {
  const [query, setQuery] = useState("");
  // ADDED: current page of the journal entries table
  const [page, setPage] = useState(1);
  // Vouchers list in state, so a new journal entry can be added to the table
  const [vouchers, setVouchers] = useState<Voucher[]>(initialVouchers);
  // Add form open / close (true = form is visible)
  const [open, setOpen] = useState(false);
  // ADDED: Filter modal open / closed and applied filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_ACCOUNTING_FILTERS);
  // ADDED: entry shown in the View Details drawer (null = drawer closed)
  const [viewing, setViewing] = useState<Voucher | null>(null);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by voucher, narration, debit, credit or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vouchers;
    return vouchers.filter((r) =>
      [r.voucher, r.narration, r.debit, r.credit, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, vouchers]);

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

  // Form Save -> new journal entry appears at the top of the table
  const handleSave = (data: JournalEntryPayload) => {
    setVouchers((prev) => {
      // Next voucher number = highest existing number + 1 (example: JV-2026-0263)
      const last = prev.reduce(
        (max, r) => Math.max(max, Number(r.voucher.split("-").pop()) || 0),
        0,
      );

      // Today's date, same format as the table ("09 Oct 2026")
      const date = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      return [
        {
          id: Date.now(),
          voucher: `JV-2026-${String(last + 1).padStart(4, "0")}`,
          date,
          narration: data.narration,
          debit: data.debitLedger,
          credit: data.creditLedger,
          amount: `₹ ${Number(data.amount).toLocaleString("en-IN")}`,
          // New entries wait for review until they are marked as posted
          status: "Pending",
        },
        ...prev,
      ];
    });
    // TODO: add the API call here
  };

  // ADDED: change the status of one entry (used by the drawer chips and the menu)
  const updateStatus = (id: number, status: string) => {
    setVouchers((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: status as VoucherStatus } : r,
      ),
    );
    // TODO: add the API call here
  };

  // ADDED: runs when an action menu item is clicked
  const handleMenuAction = (label: string) => {
    const selected = vouchers.find((r) => r.id === menu?.id);
    setMenu(null);
    if (!selected) return;

    // "View Details" opens the details drawer for the selected row
    if (label === "View Details") setViewing(selected);
    else if (label === "Mark As Posted") updateStatus(selected.id, "Posted");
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
          <h1 className="text-xl font-bold sm:text-2xl">Accounting</h1>
          <p className="text-xs text-slate-400">
            Maintain the society&apos;s books — journal entries, ledgers, bank
            balances, funds and financial statements.
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Financial year 2026-27
            </span>
            <span>•</span>
            <span>Books closed till 30 Sep 2026</span>
          </p>
        </motion.div>

        {/* New Journal Entry first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> New Journal Entry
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

      {/* Search + filters */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            // CHANGED: a new search starts from page 1
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by: Voucher, Ledger, Narration..."
            className={`${field} pl-9`}
          />
        </div>

        {/* ADDED: Filter button opens the Filter modal */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
        </button>
      </motion.div>

      {/* Journal entries table (no title, same as the screenshot) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} p-4`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left text-[11px]">
            <thead className="text-slate-400">
              <tr>
                <th className={th}>Voucher</th>
                <th className={`${th} text-center`}>Narration</th>
                <th className={`${th} text-center`}>Debit</th>
                <th className={`${th} text-center`}>Credit</th>
                <th className={`${th} text-center`}>Amount</th>
                <th className={`${th} text-center`}>Status</th>
                <th className={`${th} text-center`}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* CHANGED: only the 10 rows of the current page */}
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Voucher number + date */}
                  <td className={td}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.voucher}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.date}
                      </span>
                    </span>
                  </td>

                  {/* Narration */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.narration}
                  </td>

                  {/* Debit ledger */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.debit}
                  </td>

                  {/* Credit ledger */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.credit}
                  </td>

                  {/* Amount */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.amount}
                  </td>

                  {/* Status */}
                  <td className={`${td} text-center`}>
                    <Badge tone={statusTone[r.status]}>{r.status}</Badge>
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
                    No journal entries found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ADDED: Pagination: 10 rows per page, pages grow with the data */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {list.length} entries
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

      {/* Bank accounts + income & expenditure + settlements */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {/* ---------- Bank accounts ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Bank Accounts" sub="Balance as of Today" />

          <div className={`${CARD} flex flex-1 flex-col overflow-hidden`}>
            {bankAccounts.map((b) => (
              <div
                key={b.name}
                className="flex items-center justify-between gap-3 border-b border-[#272D39] px-4 py-3 text-xs last:border-b-0"
              >
                <span className="min-w-0 truncate text-slate-300">
                  {b.name}
                </span>
                <span className="shrink-0 font-semibold">{b.amount}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Income & expenditure ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Income & Expenditure" sub="Apr–Oct 2026" />

          <div className={`${CARD} flex flex-1 flex-col overflow-hidden`}>
            {incomeExpense.map((r) => (
              <div
                key={r.label}
                className="flex items-center justify-between gap-3 border-b border-[#272D39] px-4 py-3 text-xs"
              >
                <span className="min-w-0 truncate text-slate-300">
                  {r.label}
                </span>
                <span className={`shrink-0 font-semibold ${r.color}`}>
                  {r.amount}
                </span>
              </div>
            ))}

            {/* Surplus row */}
            <div className="mt-auto flex items-center justify-between gap-3 px-4 py-3 text-xs font-bold">
              <span>Surplus</span>
              <span>{surplusAmount}</span>
            </div>
          </div>
        </motion.section>

        {/* ---------- Settlements (downloadable reports) ---------- */}
        <motion.section
          variants={item}
          className="flex min-w-0 flex-col gap-3 md:col-span-2 lg:col-span-1"
        >
          <SectionTitle title="Settlements" sub="Download Financial Reports" />

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {reports.map((name) => (
              <button
                key={name}
                type="button"
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2 text-left transition hover:bg-white/5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate text-xs text-slate-300">
                    {name}
                  </span>
                </span>
                <span className="shrink-0 text-[10px] text-amber-400">
                  PDF · XLSX
                </span>
              </button>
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
              // CHANGED: runs the clicked action (View Details, Mark As Posted...)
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

      {/* New Journal Entry form (opens when open = true) */}
      <AddJournalEntryModal
        open={open}
        onClose={() => setOpen(false)}
        onSave={handleSave}
      />

      {/* ADDED: Filter modal (opens when filterOpen = true) */}
      <FilterAccountingModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />

      {/* ADDED: View Details drawer (opens when viewing has an entry) */}
      <ViewJournalEntryDetailsModal
        voucher={viewing}
        onClose={() => setViewing(null)}
        onStatusChange={updateStatus}
      />
    </div>
  );
}