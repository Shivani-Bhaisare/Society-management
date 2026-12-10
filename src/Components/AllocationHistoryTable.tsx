"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";

/* ---------- Types ---------- */

type AllocationStatus = "Active" | "Released";

type Allocation = {
  id: number;
  slotId: string;
  flat: string;
  name: string; // owner / resident name
  role: "Owner" | "Tenant";
  vehicle: string;
  startDate: string;
  releaseDate: string; // "--" while still active
  status: AllocationStatus;
  remark: string; // "--" when empty
};

/* ---------- Data (replace with API data later) ---------- */

// TODO: load this from the API, e.g.
// GET /api/parking/allocations?search=...&status=...&page=1
const initialAllocations: Allocation[] = [
  {
    id: 1,
    slotId: "P-A-001",
    flat: "C-601",
    name: "Divya Sharma",
    role: "Owner",
    vehicle: "MP 40 SG 4455",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
  {
    id: 2,
    slotId: "P-A-001",
    flat: "C-603",
    name: "Suresh Patel",
    role: "Tenant",
    vehicle: "UK 90 SG 4095",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
  {
    id: 3,
    slotId: "P-A-001",
    flat: "C-501",
    name: "Meera Agarwal",
    role: "Owner",
    vehicle: "TS 80 AG 4455",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
  {
    id: 4,
    slotId: "P-A-001",
    flat: "C-681",
    name: "Kavita Rao",
    role: "Tenant",
    vehicle: "MP 40 SG 4455",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
  {
    id: 5,
    slotId: "P-A-001",
    flat: "C-801",
    name: "Neha Iyer",
    role: "Owner",
    vehicle: "MP 40 SG 4455",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
  {
    id: 6,
    slotId: "P-A-001",
    flat: "C-101",
    name: "Amit Shetty",
    role: "Owner",
    vehicle: "MP 40 SG 4455",
    startDate: "27 November 2026",
    releaseDate: "--",
    status: "Active",
    remark: "--",
  },
];

// Options of the "All Allocations" dropdown
const statusFilters = ["All Allocations", "Active", "Released"] as const;
type StatusFilter = (typeof statusFilters)[number];

/* ---------- Shared styles (same as parking page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

/* ---------- Status badge ---------- */

const statusClass: Record<AllocationStatus, string> = {
  Active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  Released: "border-slate-500/30 bg-slate-500/10 text-slate-400",
};

function StatusBadge({
  status,
  children,
}: {
  status: AllocationStatus;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusClass[status]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Allocation History (search + filter + table + pagination) ---------- */

export default function AllocationHistoryTable() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All Allocations");
  const [page, setPage] = useState(1);
  // Rows kept in state so they can be replaced with API data later
  const [rows] = useState<Allocation[]>(initialAllocations);

  // Search by slot id, flat, name or vehicle number + filter by status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const matchStatus = status === "All Allocations" || r.status === status;
      const matchQuery =
        !q ||
        [r.slotId, r.flat, r.name, r.vehicle].some((v) =>
          v.toLowerCase().includes(q),
        );
      return matchStatus && matchQuery;
    });
  }, [query, status, rows]);

  const pages = [1, 2, 3, 4, 5];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* Search + "All Allocations" dropdown */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Slots ID, Flat Number or Vehicle Number"
            className={`${field} pl-9`}
          />
        </div>

        <div className="relative">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="w-full cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-4 pr-9 text-xs text-slate-300 outline-none hover:bg-white/5 focus:border-[#A29CFF]/60"
          >
            {statusFilters.map((s) => (
              <option key={s} value={s} className="bg-[#10131A]">
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Allocation history table (scrolls sideways on small screens) */}
      <div className={`${CARD} p-4`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-250 text-left text-[11px]">
            <thead className="text-slate-400">
              <tr>
                <th className={th}>Slot ID</th>
                <th className={`${th} text-center`}>Flat</th>
                <th className={`${th} text-center`}>Owner / Resident</th>
                <th className={`${th} text-center`}>Vehicle Number</th>
                <th className={`${th} text-center`}>Start Date</th>
                <th className={`${th} text-center`}>Release Date</th>
                <th className={`${th} text-center`}>Status</th>
                <th className={`${th} text-center`}>Remark</th>
              </tr>
            </thead>

            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Slot id (cyan accent) */}
                  <td className={`${td} font-semibold text-sky-400`}>
                    {r.slotId}
                  </td>

                  <td className={`${td} text-center text-slate-300`}>
                    {r.flat}
                  </td>

                  {/* Name + role in small grey text */}
                  <td className={`${td} text-center font-medium`}>
                    {r.name}{" "}
                    <span className="text-[9px] font-normal text-slate-500">
                      ({r.role})
                    </span>
                  </td>

                  {/* Vehicle number (orange accent) */}
                  <td className={`${td} text-center font-semibold text-orange-400`}>
                    {r.vehicle}
                  </td>

                  <td className={`${td} text-center font-medium`}>
                    {r.startDate}
                  </td>
                  <td className={`${td} text-center text-slate-300`}>
                    {r.releaseDate}
                  </td>

                  {/* Status */}
                  <td className={`${td} text-center`}>
                    <StatusBadge status={r.status}>{r.status}</StatusBadge>
                  </td>

                  <td className={`${td} text-center text-slate-300`}>
                    {r.remark}
                  </td>
                </tr>
              ))}

              {list.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className={`${td} py-8 text-center text-slate-500`}
                  >
                    No allocation history found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
          <span>Showing 1-{list.length} of 1,842 residents</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {pages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`h-7 w-7 cursor-pointer rounded-md border text-[11px] ${
                  p === page
                    ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                    : "border-[#272D39] hover:bg-white/5"
                }`}
              >
                {p}
              </button>
            ))}

            <span className="px-1 text-slate-500">..</span>

            <button
              type="button"
              onClick={() => setPage(74)}
              className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                page === 74
                  ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                  : "border-[#272D39] hover:bg-white/5"
              }`}
            >
              74
            </button>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(74, p + 1))}
              aria-label="Next page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}