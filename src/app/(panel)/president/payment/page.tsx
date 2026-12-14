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
  CalendarDays,
  CheckCircle2,
  // ADDED: arrows for the pagination buttons
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Smartphone,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
// Add record payment form (drawer)
import AddRecordPaymentModal, {
  type RecordPaymentPayload,
} from "@/Components/AddRecordPaymentModal";
// ADDED: view payment details popup
import ViewPaymentDetailsModal from "@/Components/ViewPaymentDetailsModal";
// ADDED: Filter modal
import FilterPaymentModal, {
  EMPTY_PAYMENT_FILTERS,
} from "@/Components/FilterPaymentModal";

/* ---------- Animation (same as maintenance billing) ---------- */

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

// ADDED: 10 payments per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as maintenance billing)
const stats = [
  {
    label: "Received Today",
    value: "₹1.4L",
    sub: "42 Payments",
    subC: "text-blue-400",
    icon: Wallet,
    c: "#3B82F6",
  },
  {
    label: "This Month",
    value: "₹41.3L",
    sub: "+8.4% vs Sep",
    subC: "text-emerald-400",
    icon: CalendarDays,
    c: "#6C63FF",
  },
  {
    label: "UPI Share",
    value: "70%",
    sub: "Most Used Method",
    subC: "text-teal-400",
    icon: Smartphone,
    c: "#00C2B8",
  },
  {
    label: "Pending Settlement",
    value: "₹2.5L",
    sub: "T+1 Expected",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Failed Payments",
    value: "7",
    sub: "Last 7 Days",
    subC: "text-red-400",
    icon: AlertTriangle,
    c: "#EF4444",
  },
  {
    label: "Refunds",
    value: "₹12,400",
    sub: "6 This Month",
    subC: "text-slate-400",
    icon: RotateCcw,
    c: "#8B5CF6",
  },
];

// Payments table
// CHANGED: "Processing" added because the popup has this status chip too
type PaymentStatus =
  | "Settled"
  | "Processing"
  | "Pending"
  | "Refunded"
  | "Failed";

type Payment = {
  id: number;
  payment: string;
  time: string;
  payer: string;
  unit: string;
  amount: string;
  method: string;
  against: string;
  status: PaymentStatus;
};

// Starting list (the real list lives in state inside the page)
const initialPayments: Payment[] = [
  { id: 1, payment: "PAY-884585", time: "09 Oct 2026, 10:42", payer: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", method: "UPI", against: "INV-2026-1011", status: "Settled" },
  { id: 2, payment: "PAY-884586", time: "09 Oct 2026, 10:42", payer: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", method: "Credit Card", against: "INV-2026-1011", status: "Pending" },
  { id: 3, payment: "PAY-884587", time: "09 Oct 2026, 10:42", payer: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", method: "Cash", against: "Amenity Refund", status: "Refunded" },
  { id: 4, payment: "PAY-884588", time: "09 Oct 2026, 10:42", payer: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", method: "Net Banking", against: "INV-2026-1011", status: "Pending" },
  { id: 5, payment: "PAY-884589", time: "09 Oct 2026, 10:42", payer: "Aarav Mehta", unit: "A-1201", amount: "₹ 18,500", method: "Cheque", against: "Club Booking", status: "Failed" },
];

// Badge color for each payment status
const statusStyle: Record<PaymentStatus, string> = {
  Settled: "bg-emerald-500/10 text-emerald-400",
  Processing: "bg-purple-500/10 text-purple-400",
  Pending: "bg-orange-500/10 text-orange-400",
  Refunded: "bg-blue-500/10 text-blue-400",
  Failed: "bg-red-500/10 text-red-400",
};

// Row action menu items
const menuItems = [
  { label: "View Details", icon: Eye },
  { label: "Download Receipt", icon: Download },
  { label: "Mark as Settled", icon: CheckCircle2 },
  { label: "Mark as Refunded", icon: XCircle },
  { label: "Resend Receipt", icon: Send },
];

// Share of collections by payment method
const methods = [
  { name: "UPI", pct: 70 },
  { name: "Net Banking", pct: 40 },
  { name: "Credit Card", pct: 30 },
  { name: "Cash", pct: 60 },
  { name: "Cheque", pct: 10 },
];

// Gateway payouts to the society bank account
const settlements = [
  { date: "09 Oct", amount: "₹3,82,140", status: "Settled", color: "text-emerald-400" },
  { date: "08 Oct", amount: "₹9,82,140", status: "Settled", color: "text-emerald-400" },
  { date: "07 Oct", amount: "₹3,82,140", status: "Processing", color: "text-orange-400" },
  { date: "02 Oct", amount: "₹2,82,140", status: "Settled", color: "text-emerald-400" },
  { date: "01 Oct", amount: "₹8,82,140", status: "Settled", color: "text-emerald-400" },
];

// Payments that need follow-up
const attention = [
  "3 cheques awaiting bank clearance",
  "9 Failed Card Payments to Retry",
  "2 Payments Not Matched to an Invoice",
];

/* ---------- Shared styles (same as maintenance billing) ---------- */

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

export default function PaymentsPage() {
  // Search text for the payments table
  const [query, setQuery] = useState("");
  // ADDED: current page of the payments table
  const [page, setPage] = useState(1);
  // Payments list in state, so a new payment can be added to the table
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  // Add form open / close (true = form is visible)
  const [open, setOpen] = useState(false);
  // ADDED: Filter modal open / closed and applied filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_PAYMENT_FILTERS);
  // ADDED: payment shown in the View Details popup (null = popup closed)
  const [viewing, setViewing] = useState<Payment | null>(null);
  // ADDED: small message shown at the bottom (example: "Receipt sent")
  const [notice, setNotice] = useState("");
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Filter rows by payment id, payer, unit, method, invoice or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((r) =>
      [r.payment, r.payer, r.unit, r.method, r.against, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, payments]);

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

  // Form Save -> new payment appears at the top of the table
  const handleSave = (data: RecordPaymentPayload) => {
    setPayments((prev) => {
      // Next payment id = highest existing number + 1
      const last = prev.reduce(
        (max, r) => Math.max(max, Number(r.payment.split("-").pop()) || 0),
        884000,
      );

      // Current date and time, same format as the table ("09 Oct 2026, 10:42")
      const now = new Date();
      const date = now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const time = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });

      return [
        {
          id: Date.now(),
          payment: `PAY-${last + 1}`,
          time: `${date}, ${time}`,
          payer: data.payer,
          unit: data.unit,
          amount: `₹ ${Number(data.amount).toLocaleString("en-IN")}`,
          // The form uses "Card", the table shows "Credit Card"
          method: data.method === "Card" ? "Credit Card" : data.method,
          against: data.invoice,
          // Cheques wait for bank clearance, everything else is settled
          status: data.method === "Cheque" ? "Pending" : "Settled",
        },
        ...prev,
      ];
    });
    // TODO: add the API call here
  };

  // ADDED: show a message for 2.5 seconds
  const showNotice = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(""), 2500);
  };

  // ADDED: change the status of one payment (used by the popup and the menu)
  const updateStatus = (id: number, status: string) => {
    setPayments((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: status as PaymentStatus } : r,
      ),
    );
    // TODO: add the API call here
  };

  // ADDED: download receipt as a text file
  const downloadReceipt = (p: Payment) => {
    const text = [
      `Receipt: ${p.payment}`,
      `Payer: ${p.payer}`,
      `Unit: ${p.unit}`,
      `Method: ${p.method}`,
      `Amount: ${p.amount}`,
      `Reference: ${p.against}`,
      `Date: ${p.time}`,
      `Status: ${p.status}`,
    ].join("\n");

    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.payment}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // CHANGED: runs when an action menu item is clicked
  const handleMenuAction = (label: string) => {
    const selected = payments.find((r) => r.id === menu?.id);
    setMenu(null);
    if (!selected) return;

    // ADDED: "View Details" opens the details popup for the selected row
    if (label === "View Details") setViewing(selected);
    else if (label === "Download Receipt") downloadReceipt(selected);
    else if (label === "Mark as Settled") {
      updateStatus(selected.id, "Settled");
      showNotice(`${selected.payment} marked as Settled`);
    } else if (label === "Mark as Refunded") {
      updateStatus(selected.id, "Refunded");
      showNotice(`${selected.payment} marked as Refunded`);
    } else if (label === "Resend Receipt") {
      // TODO: add the API call here
      showNotice(`Receipt sent to ${selected.payer}`);
    }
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
          <h1 className="text-xl font-bold sm:text-2xl">Payments</h1>
          <p className="text-xs text-slate-400">
            Track every incoming payment across UPI, cards, net banking, cheque
            and cash, issue receipts and reconcile settlements.
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Payment gateway connected
            </span>
            <span>•</span>
            <span>Last settlement 09 Oct 2026, 06:00</span>
          </p>
        </motion.div>

        {/* Record Payment first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Record Payment
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (1 col mobile / 2 cols tablet / 4 cols desktop) */}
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
            placeholder="Search by Payer, Invoice, Unit..."
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        {/* ADDED: Filter button opens the Filter modal */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Filters</span>
        </button>
      </motion.div>

      {/* Payments table (scrolls sideways on small screens) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-215 text-[11px]">
            <thead className="text-[10px] text-slate-400">
              <tr>
                <th className={thL}>Payment ID</th>
                <th className={thL}>Payer</th>
                <th className={th}>Amount</th>
                <th className={th}>Method</th>
                <th className={th}>Against</th>
                <th className={th}>Status</th>
                <th className={th}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* CHANGED: only the 10 rows of the current page */}
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Payment id + date and time */}
                  <td className={tdL}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.payment}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.time}
                      </span>
                    </span>
                  </td>

                  {/* Payer name + unit */}
                  <td className={tdL}>
                    <span className="block leading-tight">
                      <span className="block font-medium">{r.payer}</span>
                      <span className="block text-[10px] text-slate-400">
                        {r.unit}
                      </span>
                    </span>
                  </td>

                  <td className={td}>{r.amount}</td>
                  <td className={td}>{r.method}</td>
                  <td className={td}>{r.against}</td>

                  {/* Status badge */}
                  <td className={td}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] ${statusStyle[r.status]}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {r.status}
                    </span>
                  </td>

                  {/* Action menu button */}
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
                    No payments found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ADDED: Pagination: 10 rows per page, pages grow with the data */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {list.length} payments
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

      {/* Payment methods + settlements + needs attention */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {/* ---------- Payment methods ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Payment Methods"
            sub="Share of collections this month"
          />

          <div className={`${CARD} flex flex-1 flex-col gap-4 p-4`}>
            {methods.map((m) => (
              <div key={m.name}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">{m.name}</span>
                  <span className="font-medium">{m.pct}%</span>
                </div>
                {/* Progress bar: blue fill on a white track */}
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                  <span
                    className="block h-full rounded-full bg-blue-500"
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Settlements ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle
            title="Settlements"
            sub="Gateway payouts to society bank account"
          />

          <div className={`${CARD} flex flex-1 flex-col overflow-hidden`}>
            {settlements.map((s, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-[#272D39] px-4 py-3 text-[11px] last:border-b-0"
              >
                <span className="w-14 shrink-0 text-slate-400">{s.date}</span>
                <span className="font-medium">{s.amount}</span>
                <span className={`w-16 text-right ${s.color}`}>{s.status}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Needs attention ---------- */}
        <motion.section
          variants={item}
          className="flex min-w-0 flex-col gap-3 md:col-span-2 xl:col-span-1"
        >
          <SectionTitle
            title="Needs Attention"
            sub="Payments requiring follow-up"
          />

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {attention.map((text) => (
              <div
                key={text}
                className="flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5 text-[11px] text-slate-300"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="min-w-0 flex-1 text-amber-400">{text}</span>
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
          {menuItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleMenuAction(label)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Add Record Payment form (opens when open = true) */}
      <AddRecordPaymentModal
        open={open}
        onClose={() => setOpen(false)}
        onSave={handleSave}
      />

      {/* ADDED: Filter modal (opens when filterOpen = true) */}
      <FilterPaymentModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />

      {/* ADDED: View Details popup (opens when viewing has a payment) */}
      <ViewPaymentDetailsModal
        payment={viewing}
        onClose={() => setViewing(null)}
        onStatusChange={updateStatus}
        onDownload={downloadReceipt}
      />

      {/* ADDED: small message at the bottom */}
      {notice && (
        <div className="fixed bottom-5 left-1/2 z-110 -translate-x-1/2 rounded-lg border border-[#272D39] bg-[#161A23] px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
          {notice}
        </div>
      )}
    </div>
  );
}