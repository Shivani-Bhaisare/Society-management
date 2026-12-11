"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, MoreVertical, Pencil, Plus, Search } from "lucide-react";
import PricingModal from "@/Components/PricingModal";
// Edit pricing modal
import EditPricingDetails, { type PricingEditData } from "@/Components/EditPricingDetails";

/* ---------- Types ---------- */

type PricingStatus = "Active" | "Scheduled";

export type Pricing = {
  id: number; // unique row key
  amenity: string;
  residentPrice: string;
  guestPrice: string;
  pricingType: string;
  slots: string;
  effectiveDate: string;
  status: PricingStatus;
};

/* ---------- Data (replace with API data later) ---------- */

export const INITIAL_PRICING: Pricing[] = [
  { id: 1, amenity: "Clubhouse", residentPrice: "₹1000", guestPrice: "₹50 / Guest", pricingType: "Per Slot", slots: "1 Hour Slots", effectiveDate: "10 Nov 2026", status: "Active" },
  { id: 2, amenity: "Badminton Court", residentPrice: "₹1000", guestPrice: "₹500 / Guest", pricingType: "Per Slot", slots: "All slots", effectiveDate: "10 Nov 2026", status: "Active" },
  { id: 3, amenity: "Community Hall", residentPrice: "₹1000", guestPrice: "--", pricingType: "Per Slot", slots: "Morning & evening", effectiveDate: "10 Nov 2026", status: "Scheduled" },
  { id: 4, amenity: "Gymnasium", residentPrice: "Free", guestPrice: "--", pricingType: "Free", slots: "Open access", effectiveDate: "10 Nov 2026", status: "Active" },
  { id: 5, amenity: "Party Lawn", residentPrice: "₹1000", guestPrice: "--", pricingType: "Per Slot", slots: "1 Hour Slots", effectiveDate: "10 Nov 2026", status: "Active" },
  { id: 6, amenity: "Swimming Pool", residentPrice: "Free", guestPrice: "₹50 / Guest", pricingType: "Per Person", slots: "1 Hour Slots", effectiveDate: "10 Nov 2026", status: "Active" },
];

const COLUMNS = ["Amenity", "Resident Price", "Guest Price", "Pricing Type", "Applicable Slots", "Effective Date", "Status", "Action"];

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Converters (table row <-> edit modal data) ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "₹1000" -> 1000, "₹50 / Guest" -> 50, "Free" / "--" -> 0
const priceToNumber = (text: string) => Number(text.replace(/[^\d.]/g, "")) || 0;

// "10 Nov 2026" -> "2026-11-10"
const dateToIso = (text: string) => {
  const [d, mon, y] = text.split(" ");
  const m = MONTHS.indexOf(mon);
  if (!d || !y || m === -1) return "";
  return `${y}-${String(m + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
};

// "2026-11-10" -> "10 Nov 2026"
const isoToDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};

// Table row -> data for the edit modal
const toEditData = (p: Pricing): PricingEditData => ({
  id: p.id,
  amenity: p.amenity,
  pricingType: p.pricingType,
  timeSlot: p.slots,
  residentPrice: priceToNumber(p.residentPrice),
  guestPrice: priceToNumber(p.guestPrice),
  effectiveDate: dateToIso(p.effectiveDate),
  status: p.status,
});

// Edit modal data -> table row
const fromEditData = (d: PricingEditData): Pricing => ({
  id: d.id,
  amenity: d.amenity,
  pricingType: d.pricingType,
  slots: d.timeSlot,
  residentPrice: d.pricingType === "Free" || d.residentPrice === 0 ? "Free" : `₹${d.residentPrice}`,
  guestPrice: d.pricingType === "Free" || d.guestPrice === 0 ? "--" : `₹${d.guestPrice} / Guest`,
  effectiveDate: isoToDate(d.effectiveDate),
  status: d.status as PricingStatus,
});

/* ---------- Animation and styles (same as AmenityBookings) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const BADGE: Record<PricingStatus, string> = {
  Active: "bg-emerald-50 text-emerald-600",
  Scheduled: "bg-blue-50 text-blue-600",
};

function StatusBadge({ status }: { status: PricingStatus }) {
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

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        style={{ top: menu.top, left: menu.left }}
        className="fixed z-60 w-36 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        <button
          type="button"
          onClick={onEdit}
          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit Slot
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Pricing tab ---------- */

export default function AmenityPricing({
  tabs,
  pricing = INITIAL_PRICING,
  onAdd,
  onEdit,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and table)
  pricing?: Pricing[];
  onAdd?: () => void; // "Add Pricing" button
  onEdit?: (row: Pricing) => void; // "Edit Slot" menu item
}) {
  // Table rows are kept in state so new pricing can be added
  const [rows, setRows] = useState<Pricing[]>(pricing);
  const [adding, setAdding] = useState(false); // Add Pricing modal
  const [editing, setEditing] = useState<Pricing | null>(null); // Edit Pricing modal (null = closed)
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);

  // Search by amenity, pricing type or status
  const q = query.trim().toLowerCase();
  const list = rows.filter(
    (p) => !q || [p.amenity, p.pricingType, p.status].some((v) => v.toLowerCase().includes(q)),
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

  const menuRow = rows.find((p) => p.id === menu?.id);

  // Add the new pricing at the top and clear the search so it is visible
  const addPricing = (data: Omit<Pricing, "id">) => {
    setRows((prev) => [{ ...data, id: Math.max(0, ...prev.map((p) => p.id)) + 1 }, ...prev]);
    setQuery("");
    setPage(1);
  };

  // Save the edited pricing back into the same row
  const savePricing = (data: PricingEditData) => {
    // TODO: add API call here
    setRows((prev) => prev.map((p) => (p.id === data.id ? fromEditData(data) : p)));
  };

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 44; // one item
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 144) });
  };

  const actionButton = (p: Pricing) => (
    <button
      type="button"
      onClick={(e) => openMenu(p.id, e.currentTarget)}
      aria-label={`Actions for ${p.amenity}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Pricing Management</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Booking charges for residents and their guests. Booking amounts are calculated from the price active on the booking date.
        </p>
      </motion.div>

      {/* Search and add pricing */}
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
              setPage(1); // new search starts from page 1
            }}
            placeholder="Search by Booking ID Resident Flat..."
            aria-label="Search pricing"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setAdding(true);
            onAdd?.();
          }}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" /> Add Pricing
        </button>
      </motion.div>

      {tabs}

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No pricing found</div>
      ) : (
        <motion.div variants={item} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c, i) => (
                    <th key={c} className={`whitespace-nowrap py-3 font-semibold ${i === 0 ? "pl-5 pr-2 text-left" : "px-2"}`}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((p) => (
                  <tr key={p.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="py-3 pl-5 pr-2 text-left">{p.amenity}</td>
                    <td className="whitespace-nowrap px-2 text-amber-400">{p.residentPrice}</td>
                    <td className="whitespace-nowrap px-2">{p.guestPrice}</td>
                    <td className="whitespace-nowrap px-2">{p.pricingType}</td>
                    <td className="px-2">{p.slots}</td>
                    <td className="whitespace-nowrap px-2">{p.effectiveDate}</td>
                    <td className="px-2"><StatusBadge status={p.status} /></td>
                    <td className="px-2">{actionButton(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {pageRows.map((p) => (
              <article key={p.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{p.amenity}</h3>
                    <p className="text-[10px] text-slate-400">{p.pricingType}</p>
                  </div>
                  <StatusBadge status={p.status} />
                  {actionButton(p)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Resident: </span><span className="text-amber-400">{p.residentPrice}</span></p>
                  <p><span className="text-slate-400">Guest: </span>{p.guestPrice}</p>
                  <p className="col-span-2"><span className="text-slate-400">Slots: </span>{p.slots}</p>
                  <p className="col-span-2"><span className="text-slate-400">Effective: </span>{p.effectiveDate}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className={`${CARD} mt-3 flex flex-col items-center justify-between gap-3 p-3 text-[11px] text-slate-400 sm:flex-row`}>
            <span>
              Showing {start}-{end} of {list.length} records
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

      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          onEdit={() => {
            onEdit?.(menuRow);
            // Open the edit modal for the selected row
            setEditing(menuRow);
            setMenu(null);
          }}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Add Pricing form */}
      <PricingModal open={adding} onClose={() => setAdding(false)} onSave={addPricing} />

      {/* Edit Pricing form */}
      <EditPricingDetails
        pricing={editing ? toEditData(editing) : null}
        onClose={() => setEditing(null)}
        onSave={savePricing}
      />
    </>
  );
}