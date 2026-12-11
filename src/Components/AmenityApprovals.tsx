"use client";

import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Eye,
  MoreVertical,
  Search,
  X,
} from "lucide-react";

/* ---------- Types ---------- */

type ApprovalStatus = "Pending" | "Paid" | "Approved" | "Rejected";

export type Approval = {
  id: number; // unique row key
  bookingId: string;
  resident: string;
  flat: string;
  amenity: string;
  bookingDate: string; // example: "20 Nov 2026"
  timeSlot: string; // example: "06:00 AM - 10:00 PM"
  guests: number;
  amount: number;
  status: ApprovalStatus;
  requestedAt: string; // example: "18 Nov 2026, 10:45 PM"
};

/* ---------- Data (replace with API data later) ---------- */

export const INITIAL_APPROVALS: Approval[] = [
  { id: 1, bookingId: "AMB-2035", resident: "Rahul Gupta", flat: "A-301", amenity: "Badminton Court", bookingDate: "20 Nov 2026", timeSlot: "06:00 AM - 10:00 PM", guests: 4, amount: 4000, status: "Pending", requestedAt: "18 Nov 2026, 10:45 PM" },
  { id: 2, bookingId: "AMB-2035", resident: "Arjun Reddy", flat: "A-301", amenity: "Swimming Pool", bookingDate: "20 Nov 2026", timeSlot: "01:00 AM - 10:00 PM", guests: 4, amount: 4000, status: "Pending", requestedAt: "18 Nov 2026, 10:45 PM" },
  { id: 3, bookingId: "AMB-2035", resident: "Kabir Singh", flat: "A-301", amenity: "Party Lawn", bookingDate: "20 Nov 2026", timeSlot: "10:00 AM - 11:00 PM", guests: 4, amount: 4000, status: "Pending", requestedAt: "18 Nov 2026, 10:45 PM" },
  { id: 4, bookingId: "AMB-2035", resident: "Rahul Gupta", flat: "A-301", amenity: "Clubhouse", bookingDate: "20 Nov 2026", timeSlot: "06:00 AM - 10:00 PM", guests: 3, amount: 4000, status: "Paid", requestedAt: "18 Nov 2026, 10:45 PM" },
  { id: 5, bookingId: "AMB-2035", resident: "Karan Joshi", flat: "A-301", amenity: "Community Hall", bookingDate: "20 Nov 2026", timeSlot: "06:00 AM - 10:00 PM", guests: 10, amount: 4000, status: "Pending", requestedAt: "18 Nov 2026, 10:45 PM" },
];

const COLUMNS = ["Booking ID", "Resident", "Flat", "Amenity", "Booking Date", "Time Slot", "Guests", "Amount", "Status", "Requested", "Action"];

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 requests per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Animation and styles (same as AmenityBookings) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

const BADGE: Record<ApprovalStatus, string> = {
  Pending: "bg-amber-50 text-amber-600",
  Paid: "bg-cyan-50 text-cyan-600",
  Approved: "bg-emerald-50 text-emerald-600",
  Rejected: "bg-red-50 text-red-600",
};

function StatusBadge({ status }: { status: ApprovalStatus }) {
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
  canDecide,
  onView,
  onApprove,
  onReject,
  onClose,
}: {
  menu: MenuState;
  canDecide: boolean; // approve / reject only work on pending requests
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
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
        {/* View Details: eye icon with the normal (grey) colour */}
        <button type="button" onClick={onView} className={`${row} ${normal}`}>
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
        <button type="button" disabled={!canDecide} onClick={onApprove} className={`${row} ${normal}`}>
          <CircleCheck className="h-3.5 w-3.5" /> Approved
        </button>
        <button type="button" disabled={!canDecide} onClick={onReject} className={`${row} ${danger}`}>
          <X className="h-3.5 w-3.5" /> Rejected
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Approvals tab ---------- */

export default function AmenityApprovals({
  tabs,
  approvals,
  setApprovals,
  onView,
}: {
  tabs: ReactNode; // tab bar from the page (shown between search and table)
  approvals: Approval[];
  setApprovals: Dispatch<SetStateAction<Approval[]>>;
  onView?: (row: Approval) => void; // "View Details" menu item / resident name click
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);

  // Search by booking ID, resident, flat or amenity
  const q = query.trim().toLowerCase();
  const list = approvals.filter(
    (a) => !q || [a.bookingId, a.resident, a.flat, a.amenity].some((v) => v.toLowerCase().includes(q)),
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

  // Row used by the open menu
  const menuRow = approvals.find((a) => a.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 110; // three items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 170) });
  };

  // Change the status of one row (approve / reject)
  const decide = (id: number, status: "Approved" | "Rejected") => {
    // TODO: add the API call here
    setApprovals((p) => p.map((a) => (a.id === id ? { ...a, status } : a)));
    setMenu(null);
  };

  const actionButton = (a: Approval) => (
    <button
      type="button"
      onClick={(e) => openMenu(a.id, e.currentTarget)}
      aria-label={`Actions for ${a.resident}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <>
      {/* Section heading */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Pending Approval</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Review reservation requests. Nothing is approved until you confirm.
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
            placeholder="Search by Booking ID Resident Flat..."
            aria-label="Search approvals"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>
      </motion.div>

      {tabs}

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No approvals found</div>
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
                {pageRows.map((a) => (
                  <tr key={a.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-2 py-3">{a.bookingId}</td>
                    <td className="px-2">
                      <button type="button" onClick={() => onView?.(a)} className="cursor-pointer whitespace-nowrap text-cyan-400 hover:underline">
                        {a.resident}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-2">{a.flat}</td>
                    <td className="max-w-28 px-2">{a.amenity}</td>
                    <td className="whitespace-nowrap px-2 text-amber-400">{a.bookingDate}</td>
                    <td className="max-w-28 px-2">{a.timeSlot}</td>
                    <td className="px-2">{a.guests}</td>
                    <td className="whitespace-nowrap px-2">₹{a.amount}</td>
                    <td className="px-2"><StatusBadge status={a.status} /></td>
                    <td className="max-w-24 px-2">{a.requestedAt}</td>
                    <td className="px-2">{actionButton(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {pageRows.map((a) => (
              <article key={a.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{a.amenity}</h3>
                    <button type="button" onClick={() => onView?.(a)} className="cursor-pointer text-[11px] text-cyan-400">
                      {a.resident}
                    </button>
                    <p className="text-[10px] text-slate-400">{a.bookingId} · Flat {a.flat}</p>
                  </div>
                  <StatusBadge status={a.status} />
                  {actionButton(a)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Date: </span><span className="text-amber-400">{a.bookingDate}</span></p>
                  <p><span className="text-slate-400">Guests: </span>{a.guests}</p>
                  <p className="col-span-2"><span className="text-slate-400">Time: </span>{a.timeSlot}</p>
                  <p><span className="text-slate-400">Amount: </span>₹{a.amount}</p>
                  <p className="col-span-2"><span className="text-slate-400">Requested: </span>{a.requestedAt}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className={`${CARD} mt-3 flex flex-col items-center justify-between gap-3 p-3 text-[11px] text-slate-400 sm:flex-row`}>
            <span>
              Showing {start}-{end} of {list.length} requests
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
          canDecide={menuRow.status === "Pending"}
          onView={() => {
            onView?.(menuRow);
            setMenu(null);
          }}
          onApprove={() => decide(menuRow.id, "Approved")}
          onReject={() => decide(menuRow.id, "Rejected")}
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}