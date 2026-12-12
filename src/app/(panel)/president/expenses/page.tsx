"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  // ADDED: arrows for the pagination buttons
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  FileText,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
import { Badge } from "@/Components/ui";
// Add expense form (drawer)
import AddExpenseModal, {
  type ExpensePayload,
} from "@/Components/AddExpenseModal";
// ADDED: view expense details popup
import ViewExpenseDetailsModal from "@/Components/ViewExpenseDetailsModal";
// ADDED: Filter modal
import FilterExpenseModal, {
  EMPTY_EXPENSE_FILTERS,
} from "@/Components/FilterExpenseModal";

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

// ADDED: 10 expenses per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type ExpenseStatus = "Approved" | "Awaiting" | "Paid" | "Rejected";

type Expense = {
  id: number;
  expense: string;
  date: string;
  vendor: string;
  category: string;
  amount: string;
  requestedBy: string;
  status: ExpenseStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Starting list (the real list lives in state inside the page)
const initialExpenses: Expense[] = [
  { id: 1, expense: "EXP-3202", date: "09 Oct 2026", vendor: "Guardian Security Services", category: "Security", amount: "₹1,58,589", requestedBy: "Sandra Gupta", status: "Approved" },
  { id: 2, expense: "EXP-3203", date: "09 Oct 2026", vendor: "MPEB - Common Area Power", category: "Utilities", amount: "₹1,58,589", requestedBy: "Amit Khanna", status: "Paid" },
  { id: 3, expense: "EXP-3204", date: "09 Oct 2026", vendor: "Otis Elevators - Q3 AMC", category: "Repairs & AMC", amount: "₹2,58,589", requestedBy: "Ayushmann", status: "Awaiting" },
  { id: 4, expense: "EXP-3205", date: "09 Oct 2026", vendor: "Clean Pro Housekeeping", category: "Housekeeping", amount: "₹3,58,589", requestedBy: "Karan Rao", status: "Approved" },
  { id: 5, expense: "EXP-3206", date: "09 Oct 2026", vendor: "Green Eat Gardening", category: "Gardening", amount: "₹1,58,589", requestedBy: "Pooja Gupta", status: "Approved" },
];

// Categories shown in the Add Expense form (same names as the table and budgets)
const expenseCategories = [
  "Security",
  "Utilities",
  "Repairs & AMC",
  "Housekeeping",
  "Gardening",
  "Events",
];

// Stat cards (same card design as residents master)
const stats = [
  { label: "Spent This Month", value: "₹4.67L", sub: "Of ₹5.20L Budget", subC: "text-blue-400", icon: Wallet, c: "#6C63FF" },
  { label: "Awaiting Approval", value: "₹3.35L", sub: "3 Expenses", subC: "text-orange-400", icon: Clock, c: "#F59E0B" },
  { label: "Approved Unpaid", value: "₹2.41L", sub: "Vendor Bills", subC: "text-blue-400", icon: FileText, c: "#3B82F6" },
  { label: "Paid", value: "₹2.55L", sub: "3 Bills", subC: "text-emerald-400", icon: CheckCircle2, c: "#10B981" },
  { label: "Over Budget", value: "1", sub: "Repairs & AMC", subC: "text-red-400", icon: AlertTriangle, c: "#EF4444" },
  { label: "Top Category", value: "Security", sub: "34% Of Spend", subC: "text-slate-400", icon: Tag, c: "#94A3B8" },
];

// Budget vs actual (values in thousands, bar color is set per row)
const budgets = [
  { name: "Security", actual: 198, budget: 280, color: "#F59E0B" },
  { name: "Utilities", actual: 128, budget: 150, color: "#F59E0B" },
  { name: "Repairs & AMC", actual: 240, budget: 190, color: "#EF4444" },
  { name: "Housekeeping", actual: 78, budget: 80, color: "#F59E0B" },
  { name: "Gardening", actual: 25, budget: 30, color: "#10B981" },
  { name: "Events", actual: 7, budget: 180, color: "#3B82F6" },
];

// Who approves what, based on the expense amount
const approvalFlow = [
  { range: "Up to ₹50,000", who: "Any Committee member" },
  { range: "₹ 50,000 - 2,00,000", who: "Treasurer + Secretary" },
  { range: "Above ₹2,00,000", who: "President + Treasurer + 1 Member" },
];

// Top vendors by spend this financial year
const topVendors = [
  { name: "Guardian Security Services", amount: "₹ 40,62,005" },
  { name: "CleanPro Housekeeping", amount: "₹ 40,62,005" },
  { name: "Otis Elevators", amount: "₹ 5,62,005" },
  { name: "MPEB", amount: "₹ 7,82,005" },
];

/* ---------- Badge tones (same Badge component) ---------- */

const statusTone: Record<ExpenseStatus, "green" | "orange" | "blue" | "red"> = {
  Approved: "green",
  Awaiting: "orange",
  Paid: "blue",
  Rejected: "red",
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

// Row action menu items (danger: true shows the item in red, with a red hover)
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Mark As Approved", icon: CheckCircle2, danger: false },
  // CHANGED: danger is true, so "Mark As Rejected" shows red text and a red hover
  { label: "Mark As Rejected", icon: XCircle, danger: true },
  { label: "Mark As Paid", icon: CreditCard, danger: false },
  { label: "View Bill", icon: FileText, danger: false },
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

export default function ExpensesPage() {
  const [query, setQuery] = useState("");
  // ADDED: current page of the expenses table
  const [page, setPage] = useState(1);
  // Expenses list in state, so a new expense can be added to the table
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  // Add form open / close (true = form is visible)
  const [open, setOpen] = useState(false);
  // ADDED: Filter modal open / closed and applied filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_EXPENSE_FILTERS);
  // ADDED: expense shown in the View Details popup (null = popup closed)
  const [viewing, setViewing] = useState<Expense | null>(null);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by expense id, vendor, category, requester or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter((r) =>
      [r.expense, r.vendor, r.category, r.requestedBy, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, expenses]);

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

  // Form Save -> new expense appears at the top of the table
  const handleSave = (data: ExpensePayload) => {
    setExpenses((prev) => {
      // Next expense number = highest existing number + 1 (example: EXP-3207)
      const last = prev.reduce(
        (max, r) => Math.max(max, Number(r.expense.split("-").pop()) || 0),
        3000,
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
          expense: `EXP-${last + 1}`,
          date,
          vendor: data.vendor,
          category: data.category,
          amount: `₹${Number(data.amount).toLocaleString("en-IN")}`,
          requestedBy: data.requestedBy,
          // New expenses wait for committee approval
          status: "Awaiting",
        },
        ...prev,
      ];
    });
    // TODO: add the API call here
  };

  // ADDED: change the status of one expense (used by the popup chips and the menu)
  const updateStatus = (id: number, status: string) => {
    setExpenses((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: status as ExpenseStatus } : r,
      ),
    );
    // TODO: add the API call here
  };

  // ADDED: runs when an action menu item is clicked
  const handleMenuAction = (label: string) => {
    const selected = expenses.find((r) => r.id === menu?.id);
    setMenu(null);
    if (!selected) return;

    // "View Details" opens the details popup for the selected row
    if (label === "View Details") setViewing(selected);
    else if (label === "Mark As Approved") updateStatus(selected.id, "Approved");
    else if (label === "Mark As Rejected") updateStatus(selected.id, "Rejected");
    else if (label === "Mark As Paid") updateStatus(selected.id, "Paid");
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
    // Menu is ~170px wide and ~190px tall; flip up if there is no room below
    const top =
      rect.bottom + 190 > window.innerHeight ? rect.top - 190 : rect.bottom + 6;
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
          <h1 className="text-xl font-bold sm:text-2xl">Expenses</h1>
          <p className="text-xs text-slate-400">
            Record vendor bills and society expenses, route them for committee
            approval and track spending against budgets.
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              October 2026
            </span>
            <span>•</span>
            <span>Approval limit ₹50,000 per committee member</span>
          </p>
        </motion.div>

        {/* Add Expenses first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Add Expenses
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
            placeholder="Search by, Expense, Vendor, Category..."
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

      {/* Expenses table (no title, same as the screenshot) */}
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
                <th className={th}>Expense</th>
                <th className={`${th} text-center`}>Vendor / Description</th>
                <th className={`${th} text-center`}>Category</th>
                <th className={`${th} text-center`}>Amount</th>
                <th className={`${th} text-center`}>Requested By</th>
                <th className={`${th} text-center`}>Status</th>
                <th className={`${th} text-center`}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* CHANGED: only the 10 rows of the current page */}
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Expense id + date */}
                  <td className={td}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.expense}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.date}
                      </span>
                    </span>
                  </td>

                  {/* Vendor / description */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.vendor}
                  </td>

                  {/* Category */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.category}
                  </td>

                  {/* Amount */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.amount}
                  </td>

                  {/* Requested by */}
                  <td className={`${td} text-center text-slate-300`}>
                    {r.requestedBy}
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
                    No expenses found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ADDED: Pagination: 10 rows per page, pages grow with the data */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {list.length} expenses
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

      {/* Budget vs actual + approval workflow + top vendors */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {/* ---------- Budget vs actual ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Budget vs Actual"
            sub="October 2026 (₹ Thousands)"
          />

          <div className={`${CARD} flex flex-1 flex-col gap-4 p-4`}>
            {budgets.map((b) => (
              <div key={b.name}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">{b.name}</span>
                  <span
                    className={`font-medium ${
                      b.actual > b.budget ? "text-red-400" : ""
                    }`}
                  >
                    {String(b.actual).padStart(2, "0")}/{b.budget}
                  </span>
                </div>
                {/* Progress bar: colored fill on a white track (capped at 100%) */}
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (b.actual / b.budget) * 100)}%`,
                      background: b.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Approval workflow ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Approval Workflow" sub="Who Approves What" />

          <div className={`${CARD} flex flex-1 flex-col gap-3 p-4`}>
            {approvalFlow.map((a) => (
              <div
                key={a.range}
                className="rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <p className="text-xs font-semibold">{a.range}</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{a.who}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Top vendors ---------- */}
        <motion.section
          variants={item}
          className="flex min-w-0 flex-col gap-3 md:col-span-2 lg:col-span-1"
        >
          <SectionTitle title="Top Vendors" sub="Spend This Financial Year" />

          <div className={`${CARD} flex flex-1 flex-col overflow-hidden`}>
            {topVendors.map((v) => (
              <div
                key={v.name}
                className="flex items-center justify-between gap-3 border-b border-[#272D39] px-4 py-3 text-xs last:border-b-0"
              >
                <span className="min-w-0 truncate text-slate-300">
                  {v.name}
                </span>
                <span className="shrink-0 font-semibold">{v.amount}</span>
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
              // CHANGED: runs the clicked action (View Details, Mark As Paid...)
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

      {/* Add Expense form (opens when open = true) */}
      <AddExpenseModal
        open={open}
        onClose={() => setOpen(false)}
        onSave={handleSave}
        categories={expenseCategories}
      />

      {/* ADDED: Filter modal (opens when filterOpen = true) */}
      <FilterExpenseModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />

      {/* ADDED: View Details popup (opens when viewing has an expense) */}
      <ViewExpenseDetailsModal
        expense={viewing}
        onClose={() => setViewing(null)}
        onStatusChange={updateStatus}
      />
    </div>
  );
}