"use client";

import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { Calendar, ListFilter, MoreVertical, Pencil, Plus, Search, X } from "lucide-react";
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
  const [amenity, setAmenity] = useState("All Amenities");
  const [date, setDate] = useState(""); // YYYY-MM-DD, empty = all dates
  const [showFilters, setShowFilters] = useState(false);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  // Slot shown in the edit modal (null = closed)
  const [editingId, setEditingId] = useState<number | null>(null);
  const editing = slots.find((s) => s.id === editingId) ?? null;
  // Configure slot modal (true = open)
  const [configuring, setConfiguring] = useState(false);

  // Amenity filter options (built from the data)
  const amenities = ["All Amenities", ...Array.from(new Set(slots.map((s) => s.amenity)))];

  // Search by amenity name or date + amenity filter + date filter
  const q = query.trim().toLowerCase();
  const list = slots.filter(
    (s) =>
      (amenity === "All Amenities" || s.amenity === amenity) &&
      (!date || s.date === date) &&
      (!q || [s.amenity, formatDate(s.date)].some((v) => v.toLowerCase().includes(q))),
  );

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
            onChange={(e) => setQuery(e.target.value)}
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
                    }}
                    className={`block w-full cursor-pointer px-3 py-2 text-left text-[11px] hover:bg-white/5 ${amenity === a ? "font-semibold text-[#A29CFF]" : "text-slate-300"}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Date filter (opens the browser date picker) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => dateRef.current?.showPicker?.()}
              className="flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" /> {date ? formatDate(date) : "Date"}
              {date && (
                <span
                  role="button"
                  aria-label="Clear date"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDate("");
                  }}
                  className="ml-1 rounded text-slate-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </span>
              )}
            </button>
            {/* Hidden native date input, only used for the picker */}
            <input
              ref={dateRef}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Filter by date"
              tabIndex={-1}
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0 scheme-dark"
            />
          </div>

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
                {list.map((s) => (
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
            {list.map((s) => (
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