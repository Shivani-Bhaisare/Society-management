"use client";

import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Eye, ListFilter, MoreVertical, Plus, Search, X } from "lucide-react";
// View details drawer
import ViewBookingDetails from "@/Components/ViewBookingDetailsModal";
// Filter modal
import FilterAmenityModal, { EMPTY_AMENITY_FILTERS, type AmenityFilterValues } from "@/Components/FilterAmenityModal";
// New reservation form
import NewReservationAmenityModal from "@/Components/NewReservationAmenityModal";

/* ---------- Types ---------- */

type Status = "Pending" | "Approved" | "Rejected" | "Cancelled";

export type Booking = {
  id: number; // unique row key
  bookingId: string;
  amenity: string;
  resident: string;
  flat: string;
  date: string;
  slot: string;
  guests: number;
  amount: string;
  payment: "Paid" | "Pending";
  status: Status;
};

/* ---------- Data (replace with API data later) ---------- */

export const INITIAL_BOOKINGS: Booking[] = [
  { id: 1, bookingId: "AMB-2041", amenity: "Community Hall", resident: "Anil Kumar", flat: "A-204", date: "20-Nov-26", slot: "11:00 PM - 10:00 AM", guests: 40, amount: "₹5,000", payment: "Pending", status: "Pending" },
  { id: 2, bookingId: "AMB-2041", amenity: "Badminton Court", resident: "Priya Nair", flat: "B-105", date: "10-Nov-26", slot: "10:00 PM - 11:00 AM", guests: 10, amount: "₹3,000", payment: "Paid", status: "Pending" },
  { id: 3, bookingId: "AMB-2041", amenity: "Clubhouse", resident: "Karan Joshi", flat: "C-201", date: "21-Nov-26", slot: "11:00 PM - 10:00 AM", guests: 40, amount: "₹4,000", payment: "Pending", status: "Pending" },
  { id: 4, bookingId: "AMB-2041", amenity: "Swimming Pool", resident: "Deepa Rao", flat: "F-204", date: "10-Nov-26", slot: "11:00 PM - 10:00 AM", guests: 50, amount: "₹1,000", payment: "Paid", status: "Approved" },
  { id: 5, bookingId: "AMB-2041", amenity: "Party Lawn", resident: "Vikram Shah", flat: "G-204", date: "20-Nov-26", slot: "11:00 PM - 10:00 AM", guests: 40, amount: "₹5,000", payment: "Pending", status: "Pending" },
  { id: 6, bookingId: "AMB-2041", amenity: "Yoga-Meditation Room", resident: "Sunita Das", flat: "S-204", date: "20-Nov-26", slot: "11:00 PM - 10:00 AM", guests: 60, amount: "₹10,000", payment: "Pending", status: "Pending" },
];

const COLUMNS = ["Booking ID", "Amenity", "Resident", "Flat", "Date", "Time Slot", "Guests", "Amount", "Payment", "Status", "Action"];

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 bookings per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Animation and styles (same as accounting page) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const BADGE: Record<Status, string> = {
  Pending: "bg-amber-50 text-amber-600",
  Approved: "bg-emerald-50 text-emerald-600",
  Rejected: "bg-red-50 text-red-600",
  Cancelled: "bg-slate-100 text-slate-600",
};

const payColor = (p: Booking["payment"]) => (p === "Paid" ? "text-emerald-400" : "text-amber-400");

/* ---------- Date helper (for the date range filter) ---------- */

// "20-Nov-26" -> "2026-11-20" (same format as the date inputs, so strings can be compared)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function toIso(display: string) {
  const [d, m, y] = display.split("-");
  const month = MONTHS.indexOf(m) + 1;
  return `20${y}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${BADGE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

/* ---------- Custom checkbox (Figma style: blue #155DFC box with white tick) ---------- */

function Checkbox({
  checked,
  onChange,
  label,
  className = "",
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  className?: string;
}) {
  return (
    <label className={`relative inline-flex h-3.5 w-3.5 shrink-0 cursor-pointer items-center justify-center ${className}`}>
      {/* Real input stays in the DOM for accessibility and keyboard support */}
      <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} className="peer sr-only" />
      {/* Box: outline when unchecked, blue fill when checked */}
      <span className="absolute inset-0 rounded-[3px] border border-slate-500 bg-transparent transition-colors peer-checked:border-[#155DFC] peer-checked:bg-[#155DFC] peer-focus-visible:ring-2 peer-focus-visible:ring-[#155DFC]/50" />
      {/* White tick, visible only when checked */}
      <Check strokeWidth={3.5} className="pointer-events-none relative h-2.5 w-2.5 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
    </label>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

function ActionMenu({
  menu,
  status,
  onView,
  onStatus,
  onClose,
}: {
  menu: MenuState;
  status: Status;
  onView: () => void;
  onStatus: (status: Status) => void;
  onClose: () => void;
}) {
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

  // Same item style as the Assets & AMC action menu
  const row =
    "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";
  const normal = "text-slate-300 hover:bg-white/5 hover:text-white";
  const danger = "text-red-400 hover:bg-red-500/10";

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        style={{ top: menu.top, left: menu.left }}
        className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        <button type="button" onClick={onView} className={`${row} ${normal}`}>
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
        <button type="button" disabled={status === "Approved" || status === "Cancelled"} onClick={() => onStatus("Approved")} className={`${row} ${normal}`}>
          <CircleCheck className="h-3.5 w-3.5" /> Approved
        </button>
        <button type="button" disabled={status === "Rejected" || status === "Cancelled"} onClick={() => onStatus("Rejected")} className={`${row} ${danger}`}>
          <X className="h-3.5 w-3.5" /> Rejected
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Booking tab ---------- */

export default function AmenityBookings({
  tabs,
  bookings,
  setBookings,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and table)
  bookings: Booking[];
  setBookings: Dispatch<SetStateAction<Booking[]>>;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  // Filters applied from the filter modal
  const [appliedFilters, setAppliedFilters] = useState<AmenityFilterValues>(EMPTY_AMENITY_FILTERS);
  const [selected, setSelected] = useState<number[]>([]);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  // Amenity names for the filter modal dropdown (built from the data)
  const amenityNames = Array.from(new Set(bookings.map((b) => b.amenity)));

  // Search by booking ID, resident or flat + filters from the filter modal
  const q = query.trim().toLowerCase();
  const list = bookings.filter((b) => {
    const iso = toIso(b.date);
    return (
      (!q || [b.bookingId, b.resident, b.flat].some((v) => v.toLowerCase().includes(q))) &&
      (!appliedFilters.amenity || b.amenity === appliedFilters.amenity) &&
      (!appliedFilters.status || b.status === appliedFilters.status) &&
      (!appliedFilters.payment || b.payment === appliedFilters.payment) &&
      (!appliedFilters.fromDate || iso >= appliedFilters.fromDate) &&
      (!appliedFilters.toDate || iso <= appliedFilters.toDate)
    );
  });

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i);

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  const allSelected = list.length > 0 && list.every((b) => selected.includes(b.id));
  const toggleAll = () => setSelected(allSelected ? [] : list.map((b) => b.id));
  const toggle = (id: number) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const menuBooking = bookings.find((b) => b.id === menu?.id);
  const viewing = bookings.find((b) => b.id === viewingId) ?? null;

  const changeStatus = (id: number, status: Status) => {
    // TODO: add the API call here
    setBookings((p) => p.map((b) => (b.id === id ? { ...b, status } : b)));
    setMenu(null);
  };

  // Add the new booking on top and clear search / filters so it is visible
  const createBooking = (data: Omit<Booking, "id" | "bookingId">) => {
    setBookings((p) => {
      const id = Math.max(0, ...p.map((b) => b.id)) + 1;
      return [{ ...data, id, bookingId: `AMB-${2041 + id}` }, ...p];
    });
    setQuery("");
    setAppliedFilters(EMPTY_AMENITY_FILTERS);
    setPage(1);
  };

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 110; // three items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 170) });
  };

  const actionButton = (b: Booking) => (
    <button
      type="button"
      onClick={(e) => openMenu(b.id, e.currentTarget)}
      aria-label={`Actions for ${b.resident}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Booking Calendar</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">Click any booking to open its details</p>
      </motion.div>

      {/* Search, filters and new reservation */}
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
              setPage(1); // new search starts from page 1
            }}
            placeholder="Search by Booking ID Resident Flat..."
            aria-label="Search bookings"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <div className="relative">
            {/* Filters button (opens the filter modal) */}
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              aria-expanded={showFilters}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
            >
              <ListFilter className="h-3.5 w-3.5" /> Filters
            </button>
          </div>
          {/* Opens the new reservation form */}
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> New Reservation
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
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  <th className="px-3 py-3">
                    <Checkbox checked={allSelected} onChange={toggleAll} label="Select all bookings" />
                  </th>
                  {COLUMNS.map((c) => (
                    <th key={c} className="whitespace-nowrap px-2 py-3 font-semibold">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((b) => (
                  <tr key={b.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="px-3 py-3">
                      <Checkbox checked={selected.includes(b.id)} onChange={() => toggle(b.id)} label={`Select ${b.resident}`} />
                    </td>
                    <td className="whitespace-nowrap px-2">{b.bookingId}</td>
                    <td className="max-w-28 px-2">{b.amenity}</td>
                    <td className="px-2">
                      <button type="button" onClick={() => setViewingId(b.id)} className="cursor-pointer text-cyan-400 hover:underline">
                        {b.resident}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-2">{b.flat}</td>
                    <td className="whitespace-nowrap px-2">{b.date}</td>
                    <td className="max-w-24 px-2">{b.slot}</td>
                    <td className="px-2">{b.guests}</td>
                    <td className="px-2">{b.amount}</td>
                    <td className={`px-2 ${payColor(b.payment)}`}>{b.payment}</td>
                    <td className="px-2"><StatusBadge status={b.status} /></td>
                    <td className="px-2">{actionButton(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {pageRows.map((b) => (
              <article key={b.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <Checkbox checked={selected.includes(b.id)} onChange={() => toggle(b.id)} label={`Select ${b.resident}`} className="mt-0.5" />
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
                  <p><span className="text-slate-400">Date: </span>{b.date}</p>
                  <p><span className="text-slate-400">Guests: </span>{b.guests}</p>
                  <p className="col-span-2"><span className="text-slate-400">Time: </span>{b.slot}</p>
                  <p><span className="text-slate-400">Amount: </span>{b.amount}</p>
                  <p><span className="text-slate-400">Payment: </span><span className={payColor(b.payment)}>{b.payment}</span></p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className={`${CARD} mt-3 flex flex-col items-center justify-between gap-3 p-3 text-[11px] text-slate-400 sm:flex-row`}>
            <span>
              Showing {start}-{end} of {list.length} bookings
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
      )}

      {menu && menuBooking && (
        <ActionMenu
          menu={menu}
          status={menuBooking.status}
          onView={() => {
            setViewingId(menu.id);
            setMenu(null);
          }}
          onStatus={(status) => changeStatus(menu.id, status)}
          onClose={() => setMenu(null)}
        />
      )}

      {/* View details drawer */}
      <ViewBookingDetails
        booking={viewing}
        onClose={() => setViewingId(null)}
        onCancelBooking={(id) => changeStatus(id, "Cancelled")}
      />

      {/* New reservation form */}
      <NewReservationAmenityModal open={creating} onClose={() => setCreating(false)} onCreate={createBooking} />

      {/* Filter modal */}
      <FilterAmenityModal
        open={showFilters}
        onClose={() => setShowFilters(false)}
        initial={appliedFilters}
        amenities={amenityNames}
        onApply={(data) => {
          setAppliedFilters(data);
          setSelected([]);
          setPage(1);
        }}
      />
    </>
  );
}