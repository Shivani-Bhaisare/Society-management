"use client";

import { useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";

/* ---------- Types ---------- */

type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";

export type Payment = {
  id: number; // unique row key
  transactionId: string;
  bookingId: string;
  resident: string;
  flat: string;
  amenity: string;
  amount: number;
  paymentDate: string; // empty string = not paid yet
  method: string; // empty string = not available yet
  status: PaymentStatus;
};

/* ---------- Data (replace with API data later) ---------- */

export const INITIAL_PAYMENTS: Payment[] = [
  { id: 1, transactionId: "TXN-88356", bookingId: "AMB-2030", resident: "Kavita Menon", flat: "A-101", amenity: "Party Lawn", amount: 6000, paymentDate: "24 Nov 2026, 10:18 AM", method: "Net Banking", status: "Paid" },
  { id: 2, transactionId: "TXN-88356", bookingId: "AMB-2030", resident: "Vikram Shah", flat: "B-102", amenity: "Community Hall", amount: 100, paymentDate: "", method: "", status: "Pending" },
  { id: 3, transactionId: "TXN-88356", bookingId: "AMB-2030", resident: "Anil Mehta", flat: "A-204", amenity: "Badminton Court", amount: 250, paymentDate: "", method: "", status: "Pending" },
  { id: 4, transactionId: "TXN-88356", bookingId: "AMB-2030", resident: "Vikram Shah", flat: "B-102", amenity: "Clubhouse", amount: 10000, paymentDate: "", method: "", status: "Pending" },
  { id: 5, transactionId: "TXN-88356", bookingId: "AMB-2030", resident: "Vikram Shah", flat: "B-102", amenity: "Swimming Pool", amount: 1000, paymentDate: "", method: "", status: "Pending" },
];

// Summary cards above the table (replace with API totals later)
const SUMMARY: { label: string; value: string; status: PaymentStatus }[] = [
  { label: "Collected", value: "₹37,000", status: "Paid" },
  { label: "Awaiting payment", value: "₹19,000", status: "Pending" },
  { label: "Payment failed", value: "₹3,000", status: "Failed" },
  { label: "Returned to residents", value: "₹300", status: "Refunded" },
];

const COLUMNS = ["Transaction ID", "Booking ID", "Resident", "Amenity", "Amount", "Payment Date", "Method", "Status"];

// Rows shown on one page
const PAGE_SIZE = 5;

/* ---------- Animation and styles (same as AmenityApprovals) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const BADGE: Record<PaymentStatus, string> = {
  Paid: "bg-emerald-50 text-emerald-600",
  Pending: "bg-amber-50 text-amber-600",
  Failed: "bg-red-50 text-red-600",
  Refunded: "bg-violet-50 text-violet-600",
};

function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${BADGE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

// Money with Indian number grouping: 10000 -> "₹10,000"
const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

// Empty values are shown as "--"
const dash = (v: string) => v || "--";

/* ---------- Pagination ---------- */

// Builds page numbers like: 1 2 3 4 5 … 74
function pageList(current: number, total: number): (number | "…")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, 5, "…", total];
  if (current >= total - 2) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
}) {
  const nav =
    "flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-white text-black transition hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex items-center gap-1.5">
      <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onChange(page - 1)} className={nav}>
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      {pageList(page, pages).map((p, i) =>
        p === "…" ? (
          <span key={`dots-${i}`} className="px-1 text-[11px] text-slate-500">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 text-[11px] font-semibold transition ${
              p === page ? "bg-[#3B82F6] text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => onChange(page + 1)} className={nav}>
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/* ---------- Payments tab ---------- */

export default function AmenityPayments({
  tabs,
  payments = INITIAL_PAYMENTS,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and summary cards)
  payments?: Payment[];
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Search by transaction ID, booking ID, resident, flat or amenity
  const q = query.trim().toLowerCase();
  const list = payments.filter(
    (p) =>
      !q ||
      [p.transactionId, p.bookingId, p.resident, p.flat, p.amenity].some((v) => v.toLowerCase().includes(q)),
  );

  // Pagination values (page is clamped in case the list gets shorter)
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = list.slice(start, start + PAGE_SIZE);

  // "Showing 1–5 of 5 payments"
  const showing =
    list.length === 0 ? "No payments" : `Showing ${start + 1}–${start + visible.length} of ${list.length} payments`;

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Booking Payment</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Payment tracking for amenity reservations only. Each payment stays linked to its booking.
        </p>
      </motion.div>

      {/* Search bar */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} relative z-10 flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by txt, booking, resident..."
            aria-label="Search payments"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        {/* Greyed out button, same as the design */}
        <button
          type="button"
          disabled
          className="flex shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Add Pricing
        </button>
      </motion.div>

      {tabs}

      {/* Summary cards */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4"
      >
        {SUMMARY.map((s) => (
          <div key={s.status} className={`${CARD} flex items-center justify-between gap-2 px-4 py-3`}>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{s.value}</p>
              <p className="truncate text-[10px] text-slate-400">{s.label}</p>
            </div>
            <StatusBadge status={s.status} />
          </div>
        ))}
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No payments found</div>
      ) : (
        <motion.div variants={item} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c) => (
                    <th key={c} className="whitespace-nowrap px-2 py-3 font-semibold">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-2 py-3">{p.transactionId}</td>
                    <td className="whitespace-nowrap px-2">{p.bookingId}</td>
                    <td className="px-2">
                      <span className="block whitespace-nowrap">{p.resident}</span>
                      <span className="block whitespace-nowrap text-[10px] text-slate-400">({p.flat})</span>
                    </td>
                    <td className="max-w-28 px-2 text-cyan-400">{p.amenity}</td>
                    <td className="whitespace-nowrap px-2">{money(p.amount)}</td>
                    <td className="max-w-28 px-2">{dash(p.paymentDate)}</td>
                    <td className="whitespace-nowrap px-2">{dash(p.method)}</td>
                    <td className="px-2"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {visible.map((p) => (
              <article key={p.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{p.transactionId}</h3>
                    <p className="truncate text-[11px] text-cyan-400">{p.amenity}</p>
                    <p className="text-[10px] text-slate-400">{p.bookingId}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p className="col-span-2"><span className="text-slate-400">Resident: </span>{p.resident} ({p.flat})</p>
                  <p><span className="text-slate-400">Amount: </span>{money(p.amount)}</p>
                  <p><span className="text-slate-400">Method: </span>{dash(p.method)}</p>
                  <p className="col-span-2"><span className="text-slate-400">Payment date: </span>{dash(p.paymentDate)}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Footer: count text + pagination */}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-slate-400">{showing}</p>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        </motion.div>
      )}
    </>
  );
}