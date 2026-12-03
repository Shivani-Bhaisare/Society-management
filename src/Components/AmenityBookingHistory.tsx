"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, Eye, ListFilter, MoreVertical, Plus, Search } from "lucide-react";
import ViewBookingHistoryModal, { SAMPLE_BOOKING_HISTORY, type BookingHistoryDetails } from "@/Components/ViewBookingHistoryModal";
import FilterBookingHistoryModal from "@/Components/FilterBookingHistoryModal";

/* ---------- Types ---------- */

export type HistoryStatus = "Completed" | "Rejected" | "Cancelled";
export type PaymentStatus = "Paid" | "Refunded" | "Failed";

export type HistoryBooking = {
  id: number; // unique row key
  bookingId: string;
  amenity: string;
  resident: string;
  flat: string;
  date: string; // ISO format: yyyy-mm-dd
  slot: string;
  amount: string;
  payment: PaymentStatus;
  status: HistoryStatus;
};

export type HistoryFilters = {
  amenity: string;
  status: string;
  payment: string;
  fromDate: string;
  toDate: string;
};

export const EMPTY_HISTORY_FILTERS: HistoryFilters = { amenity: "", status: "", payment: "", fromDate: "", toDate: "" };

/* ---------- Data (replace with API data later) ---------- */

const HISTORY: HistoryBooking[] = [
  { id: 1, bookingId: "AMB-2019", amenity: "Badminton Court", resident: "Ananya Bose", flat: "C-301", date: "2026-11-20", slot: "06:00 AM - 10:00 PM", amount: "₹400", payment: "Paid", status: "Completed" },
  { id: 2, bookingId: "AMB-2019", amenity: "Clubhouse", resident: "Vikram Shah", flat: "C-301", date: "2026-11-20", slot: "06:00 AM - 10:00 PM", amount: "₹400", payment: "Paid", status: "Completed" },
  { id: 3, bookingId: "AMB-2019", amenity: "Community Hall", resident: "Rahul Gupta", flat: "C-301", date: "2026-11-20", slot: "06:00 AM - 10:00 PM", amount: "₹400", payment: "Refunded", status: "Rejected" },
  { id: 4, bookingId: "AMB-2019", amenity: "Swimming Pool", resident: "Karan Joshi", flat: "C-301", date: "2026-11-20", slot: "06:00 AM - 10:00 PM", amount: "₹400", payment: "Paid", status: "Completed" },
  { id: 5, bookingId: "AMB-2019", amenity: "Party Lawn", resident: "Priya Nair", flat: "C-301", date: "2026-11-20", slot: "06:00 AM - 10:00 PM", amount: "₹400", payment: "Failed", status: "Cancelled" },
];

const COLUMNS = ["Booking ID", "Amenity", "Resident", "Flat", "Date", "Time Slot", "Amount", "Payment", "Status", "Action"];
const PAGE_SIZE = 8;

/* ---------- Animation and styles ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const STATUS_BADGE: Record<HistoryStatus, string> = {
  Completed: "bg-emerald-50 text-emerald-600",
  Rejected: "bg-red-50 text-red-600",
  Cancelled: "bg-violet-50 text-violet-500",
};

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  Paid: "bg-amber-50 text-amber-500",
  Refunded: "bg-blue-50 text-blue-600",
  Failed: "bg-red-50 text-red-600",
};

// "2026-11-20" -> "20 Nov 2026"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

// Table row -> data for the View Details modal
// Location, guests, payment and activity are sample values until the API is added
function toDetails(b: HistoryBooking): BookingHistoryDetails {
  return {
    ...SAMPLE_BOOKING_HISTORY,
    amenity: b.amenity,
    resident: b.resident,
    flat: b.flat,
    bookingDate: formatDate(b.date),
    timeSlot: b.slot,
    status: b.status,
    amount: b.payment,
  };
}

/* ---------- Badges ---------- */

function StatusBadge({ status }: { status: HistoryStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function PaymentBadge({ payment }: { payment: PaymentStatus }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${PAYMENT_BADGE[payment]}`}>
      {payment}
    </span>
  );
}

/* ---------- Three dot menu (history is read only, so only View Details) ---------- */

type MenuState = { id: number; top: number; left: number };

function ActionMenu({ menu, onView, onClose }: { menu: MenuState; onView: () => void; onClose: () => void }) {
  // Close the menu on scroll, resize or Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div style={{ top: menu.top, left: menu.left }} className="fixed z-60 w-36 rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl">
        <button type="button" onClick={onView} className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white">
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Booking History tab ---------- */

export default function AmenityBookingHistory({
  tabs,
  bookings = HISTORY,
  onAddPricing,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and table)
  bookings?: HistoryBooking[];
  onAddPricing?: () => void; // opens the pricing form from the page
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<HistoryFilters>(EMPTY_HISTORY_FILTERS);
  const [showFilters, setShowFilters] = useState(false); // Filter modal open / closed
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null); // booking shown in View Details

  // Search by booking ID, resident or flat + applied filters
  const q = query.trim().toLowerCase();
  const list = bookings.filter(
    (b) =>
      (!q || [b.bookingId, b.resident, b.flat].some((v) => v.toLowerCase().includes(q))) &&
      (!filters.amenity || b.amenity === filters.amenity) &&
      (!filters.status || b.status === filters.status) &&
      (!filters.payment || b.payment === filters.payment) &&
      (!filters.fromDate || b.date >= filters.fromDate) &&
      (!filters.toDate || b.date <= filters.toDate),
  );

  // Pagination
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = list.slice(start, start + PAGE_SIZE);

  // Page numbers: first, last and neighbours of the current page, with "..." in gaps
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((n) => n === 1 || n === totalPages || Math.abs(n - current) <= 1)
    .flatMap((n, i, arr) => (i > 0 && n - arr[i - 1] > 1 ? ["gap-" + n, n] : [n]));

  const activeFilters = Object.values(filters).filter(Boolean).length;
  const viewing = bookings.find((b) => b.id === viewingId);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 42;
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 144) });
  };

  const actionButton = (b: HistoryBooking) => (
    <button
      type="button"
      onClick={(e) => openMenu(b.id, e.currentTarget)}
      aria-label={`Actions for ${b.resident}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  const pageButton = "inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md px-2 text-[11px] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Booking History</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">Past and closed reservations are retained for record — they cannot be deleted.</p>
      </motion.div>

      {/* Search, add pricing and filters */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search booking ID Resident Flat"
            aria-label="Search booking history"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <button
            type="button"
            onClick={onAddPricing}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Add Pricing
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            aria-expanded={showFilters}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <ListFilter className="h-3.5 w-3.5" /> Filters{activeFilters > 0 && ` (${activeFilters})`}
          </button>
        </div>
      </motion.div>

      {tabs}

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No bookings found</div>
      ) : (
        <motion.div variants={item} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-200 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c) => (
                    <th key={c} className="whitespace-nowrap px-2 py-3 font-semibold">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-2 py-3">{b.bookingId}</td>
                    <td className="px-2">{b.amenity}</td>
                    <td className="px-2">
                      <button type="button" onClick={() => setViewingId(b.id)} className="cursor-pointer text-cyan-400 hover:underline">
                        {b.resident}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-2">{b.flat}</td>
                    <td className="whitespace-nowrap px-2 text-amber-500">{formatDate(b.date)}</td>
                    <td className="max-w-24 px-2">{b.slot}</td>
                    <td className="px-2">{b.amount}</td>
                    <td className="px-2"><PaymentBadge payment={b.payment} /></td>
                    <td className="px-2"><StatusBadge status={b.status} /></td>
                    <td className="px-2">{actionButton(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((b) => (
              <article key={b.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{b.amenity}</h3>
                    <button type="button" onClick={() => setViewingId(b.id)} className="cursor-pointer text-[11px] text-cyan-400">
                      {b.resident}
                    </button>
                    <p className="text-[10px] text-slate-400">{b.bookingId} · Flat {b.flat}</p>
                  </div>
                  <StatusBadge status={b.status} />
                  {actionButton(b)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Date: </span><span className="text-amber-500">{formatDate(b.date)}</span></p>
                  <p><span className="text-slate-400">Amount: </span>{b.amount}</p>
                  <p className="col-span-2"><span className="text-slate-400">Time: </span>{b.slot}</p>
                  <p className="col-span-2"><span className="text-slate-400">Payment: </span><PaymentBadge payment={b.payment} /></p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <p className="text-[11px] text-slate-400">
              Showing <b className="text-slate-200">{start + 1}–{start + rows.length}</b> of <b className="text-slate-200">{list.length.toLocaleString("en-IN")}</b> bookings
            </p>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)} className={`${pageButton} bg-white text-slate-700`}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {pages.map((n) =>
                typeof n === "number" ? (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === current ? "page" : undefined}
                    onClick={() => setPage(n)}
                    className={`${pageButton} ${n === current ? "bg-[#155DFC] text-white" : "text-slate-400 hover:bg-white/5"}`}
                  >
                    {n}
                  </button>
                ) : (
                  <span key={n} className="px-1 text-[11px] text-slate-500">…</span>
                ),
              )}
              <button type="button" aria-label="Next page" disabled={current === totalPages} onClick={() => setPage(current + 1)} className={`${pageButton} bg-white text-slate-700`}>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </nav>
          </div>
        </motion.div>
      )}

      {menu && (
        <ActionMenu
          menu={menu}
          onView={() => {
            setViewingId(menu.id);
            setMenu(null);
          }}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Filter modal */}
      <FilterBookingHistoryModal
        open={showFilters}
        initial={filters}
        onClose={() => setShowFilters(false)}
        onApply={(f) => {
          setFilters(f);
          setPage(1);
        }}
      />

      {/* View Details modal */}
      <ViewBookingHistoryModal
        open={!!viewing}
        booking={viewing && toDetails(viewing)}
        onClose={() => setViewingId(null)}
      />
    </>
  );
}