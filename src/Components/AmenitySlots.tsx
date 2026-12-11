"use client";

// CHANGED: useRef is now used for the calendar outside click check
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, ListFilter, MoreVertical, Pencil, Plus, Search, X } from "lucide-react";
// Edit slot modal
import EditSlotModal from "@/Components/EditSlotModal";
// Configure slot modal
import ConfigureSlotModal, { type NewSlotData } from "@/Components/ConfigureSlotModal";

/* ---------- Types ---------- */

type SlotStatus = "Available" | "Full" | "Closed";

export type Slot = {
  id: number; // unique row key
  amenity: string;
  date: string; // format: YYYY-MM-DD
  startTime: string;
  endTime: string;
  capacity: number;
  booked: number;
  remaining: number;
  status: SlotStatus;
};

/* ---------- Data (replace with API data later) ---------- */

export const INITIAL_SLOTS: Slot[] = [
  { id: 1, amenity: "Clubhouse", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
  { id: 2, amenity: "Swimming Pool", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
  { id: 3, amenity: "Badminton Court", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
  { id: 4, amenity: "Indoor Games Room", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
  { id: 5, amenity: "Party Lawn", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
  { id: 6, amenity: "Tennis Court", date: "2026-11-20", startTime: "05:00", endTime: "06:00", capacity: 40, booked: 2, remaining: 10, status: "Available" },
];

const COLUMNS = ["Amenity", "Date", "Start Time", "End Time", "Capacity", "Booked Count", "Remaining", "Slot Status", "Action"];

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 slots per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Animation and styles (same as accounting page) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const BADGE: Record<SlotStatus, string> = {
  Available: "bg-emerald-50 text-emerald-600",
  Full: "bg-amber-50 text-amber-600",
  Closed: "bg-red-50 text-red-600",
};

/* ---------- Helpers ---------- */

// "2026-11-20" -> "20-Nov-26"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}-${MONTHS[Number(m) - 1]}-${y.slice(2)}`;
}

// Booked count is shown with two digits (2 -> "02")
const pad = (n: number) => String(n).padStart(2, "0");

function StatusBadge({ status }: { status: SlotStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${BADGE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

/* ---------- ADDED: custom dark calendar for the Date filter ---------- */

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEK_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// Build "YYYY-MM-DD" from numbers (no timezone shift)
const toIso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function DatePicker({
  value,
  onChange,
  marked,
}: {
  value: string; // YYYY-MM-DD, empty = no date
  onChange: (iso: string) => void;
  marked: Set<string>; // dates that have slots (shown with a small dot)
}) {
  const [open, setOpen] = useState(false);
  // Month shown in the calendar
  const [view, setView] = useState(() => {
    const base = value ? new Date(`${value}T00:00:00`) : new Date();
    return { y: base.getFullYear(), m: base.getMonth() };
  });
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Open the calendar on the selected month (or this month)
  const toggle = () => {
    if (!open) {
      const base = value ? new Date(`${value}T00:00:00`) : new Date();
      setView({ y: base.getFullYear(), m: base.getMonth() });
    }
    setOpen((o) => !o);
  };

  // Move to the previous / next month
  const shift = (step: number) =>
    setView(({ y, m }) => {
      const d = new Date(y, m + step, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const now = new Date();
  const todayIso = toIso(now.getFullYear(), now.getMonth(), now.getDate());

  // Empty cells before day 1 (week starts on Monday) + all days of the month
  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" /> {value ? formatDate(value) : "Date"}
        {value && (
          <span
            role="button"
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="ml-1 rounded text-slate-400 hover:text-white"
          >
            <X className="h-3 w-3" />
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="absolute left-1/2 top-full z-30 mt-1 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 shadow-2xl lg:left-auto lg:right-0 lg:translate-x-0"
        >
          {/* Month title + previous / next arrows */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Previous month"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <p className="text-xs font-semibold text-white">
              {MONTH_NAMES[view.m]} {view.y}
            </p>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Next month"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Week day names */}
          <div className="grid grid-cols-7 text-center text-[10px] font-medium text-slate-500">
            {WEEK_DAYS.map((d) => (
              <span key={d} className="py-1.5">{d}</span>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-y-0.5 text-center">
            {cells.map((d, i) => {
              if (d === null) return <span key={`e-${i}`} />;
              const iso = toIso(view.y, view.m, d);
              const selected = iso === value;
              const today = iso === todayIso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => pick(iso)}
                  className={`relative mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[11px] transition ${
                    selected
                      ? "bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                      : today
                        ? "border border-[#6C63FF] font-semibold text-[#A29CFF] hover:bg-white/5"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {d}
                  {/* Small dot under dates that have slots */}
                  {marked.has(iso) && (
                    <span
                      className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-white" : "bg-emerald-400"}`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Clear + Today */}
          <div className="mt-2 flex items-center justify-between border-t border-[#272D39] pt-2 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => pick("")}
              className="cursor-pointer text-slate-400 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pick(todayIso)}
              className="cursor-pointer text-[#A29CFF] hover:text-white"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

function ActionMenu({
  menu,
  onEdit,
  onClose,
}: {
  menu: MenuState;
  onEdit: () => void;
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

  // Same item style as the booking action menu
  const row =
    "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white";

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        style={{ top: menu.top, left: menu.left }}
        className="fixed z-60 w-36 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        <button type="button" onClick={onEdit} className={row}>
          <Pencil className="h-3.5 w-3.5" /> Edit Slot
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Slots tab ---------- */

export default function AmenitySlots({
  tabs,
  slots,
  setSlots,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and table)
  slots: Slot[];
  setSlots: Dispatch<SetStateAction<Slot[]>>;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [amenity, setAmenity] = useState("All Amenities");
  const [date, setDate] = useState(""); // YYYY-MM-DD, empty = all dates
  const [showFilters, setShowFilters] = useState(false);
  const [menu, setMenu] = useState<MenuState | null>(null);
  // REMOVED: dateRef (the native date input is replaced by the custom calendar)
  // Slot shown in the edit modal (null = closed)
  const [editingId, setEditingId] = useState<number | null>(null);
  const editing = slots.find((s) => s.id === editingId) ?? null;
  // Configure slot modal (true = open)
  const [configuring, setConfiguring] = useState(false);

  // Amenity filter options (built from the data)
  const amenities = ["All Amenities", ...Array.from(new Set(slots.map((s) => s.amenity)))];

  // ADDED: dates that have slots (the calendar shows a dot under them)
  const slotDates = new Set(slots.map((s) => s.date));

  // Search by amenity name or date + amenity filter + date filter
  const q = query.trim().toLowerCase();
  const list = slots.filter(
    (s) =>
      (amenity === "All Amenities" || s.amenity === amenity) &&
      (!date || s.date === date) &&
      (!q || [s.amenity, formatDate(s.date)].some((v) => v.toLowerCase().includes(q))),
  );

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

  // Slot used by the open menu
  const menuSlot = slots.find((s) => s.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 44; // one item
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 144) });
  };

  const actionButton = (s: Slot) => (
    <button
      type="button"
      onClick={(e) => openMenu(s.id, e.currentTarget)}
      aria-label={`Actions for ${s.amenity}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  // Open the edit slot modal
  const editSlot = (id: number) => {
    setEditingId(id);
    setMenu(null);
  };

  // Save changes from the edit slot modal
  const saveSlot = (updated: Slot) => {
    // TODO: add the API call here
    setSlots((p) => p.map((s) => (s.id === updated.id ? updated : s)));
  };

  // Add the new slot on top and clear search / filters so it is visible
  const addSlot = (data: NewSlotData) => {
    // TODO: add the API call here
    setSlots((p) => [
      {
        id: Math.max(0, ...p.map((s) => s.id)) + 1,
        amenity: data.amenity,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        capacity: data.capacity,
        booked: 0,
        remaining: data.capacity,
        status: data.status,
      },
      ...p,
    ]);
    setQuery("");
    setAmenity("All Amenities");
    setDate("");
    setPage(1);
  };

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Slot Management</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Configure bookable time slots. Slots must sit within operating hours and cannot overlap.
        </p>
      </motion.div>

      {/* Search, amenity filter, date filter and configure slot */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} relative z-10 flex flex-col gap-2 p-3 lg:flex-row lg:items-center lg:justify-between`}
      >
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1); // new search starts from page 1
            }}
            placeholder="Search by Booking ID Resident Flat..."
            aria-label="Search slots"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 lg:flex lg:shrink-0">
          {/* Amenity filter */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
              className="flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
            >
              <ListFilter className="h-3.5 w-3.5 shrink-0" /> {amenity}
            </button>
            {showFilters && (
              <div className="absolute left-0 top-full mt-1 w-full min-w-40 overflow-hidden rounded-lg border border-[#272D39] bg-[#0B0E14] shadow-2xl lg:left-auto lg:right-0">
                {amenities.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAmenity(a);
                      setShowFilters(false);
                      setPage(1);
                    }}
                    className={`block w-full cursor-pointer px-3 py-2 text-left text-[11px] hover:bg-white/5 ${amenity === a ? "font-semibold text-[#A29CFF]" : "text-slate-300"}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* CHANGED: Date filter now uses the custom dark calendar instead of the native date picker */}
          <DatePicker
            value={date}
            onChange={(iso) => {
              setDate(iso);
              setPage(1);
            }}
            marked={slotDates}
          />

          {/* Opens the configure slot form */}
          <button
            type="button"
            onClick={() => setConfiguring(true)}
            className="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" /> Configure Slot
          </button>
        </div>
      </motion.div>

      {tabs}

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No slots found</div>
      ) : (
        <motion.div variants={item} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c, i) => (
                    <th
                      key={c}
                      // First column (Amenity) is aligned to the start
                      className={`whitespace-nowrap py-3 font-semibold ${i === 0 ? "pl-5 pr-2 text-left" : "px-2"}`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((s) => (
                  <tr key={s.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    {/* Amenity text is aligned to the start */}
                    <td className="max-w-28 py-3 pl-5 pr-2 text-left">{s.amenity}</td>
                    <td className="whitespace-nowrap px-2">{formatDate(s.date)}</td>
                    <td className="px-2">{s.startTime}</td>
                    <td className="px-2">{s.endTime}</td>
                    <td className="px-2">{s.capacity}</td>
                    <td className="px-2">{pad(s.booked)}</td>
                    <td className="px-2">{s.remaining}</td>
                    <td className="px-2"><StatusBadge status={s.status} /></td>
                    <td className="px-2">{actionButton(s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {pageRows.map((s) => (
              <article key={s.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{s.amenity}</h3>
                    <p className="text-[10px] text-slate-400">{formatDate(s.date)}</p>
                  </div>
                  <StatusBadge status={s.status} />
                  {actionButton(s)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Start: </span>{s.startTime}</p>
                  <p><span className="text-slate-400">End: </span>{s.endTime}</p>
                  <p><span className="text-slate-400">Capacity: </span>{s.capacity}</p>
                  <p><span className="text-slate-400">Booked: </span>{pad(s.booked)}</p>
                  <p className="col-span-2"><span className="text-slate-400">Remaining: </span>{s.remaining}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className={`${CARD} mt-3 flex flex-col items-center justify-between gap-3 p-3 text-[11px] text-slate-400 sm:flex-row`}>
            <span>
              Showing {start}-{end} of {list.length} slots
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

      {menu && menuSlot && (
        <ActionMenu menu={menu} onEdit={() => editSlot(menu.id)} onClose={() => setMenu(null)} />
      )}

      {/* Edit slot modal */}
      <EditSlotModal
        slot={editing}
        amenities={amenities.filter((a) => a !== "All Amenities")}
        onClose={() => setEditingId(null)}
        onSave={saveSlot}
      />

      {/* Configure slot modal */}
      <ConfigureSlotModal
        open={configuring}
        amenities={amenities.filter((a) => a !== "All Amenities")}
        onClose={() => setConfiguring(false)}
        onSave={addSlot}
      />
    </>
  );
}