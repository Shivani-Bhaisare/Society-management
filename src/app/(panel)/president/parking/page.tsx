"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  Car,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  ParkingCircle,
  ParkingSquare,
  Pencil,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Unlock,
  Upload,
  UserCheck,
} from "lucide-react";
// ADDED: import the Add Parking Slot drawer (change the path to where you saved the file)
import AddNewParkingSlotModal from "@/Components/AddNewParkingSlotModal";
// ADDED: import the Filter Parking Slot modal (change the path to where you saved the file)
import FilterParkingSlotModal from "@/Components/FilterParkingSlotModal";
// ADDED: import the View Parking Slot modal (change the path to where you saved the file)
import ViewParkingSlotModal from "@/Components/ViewParkingSlotModal";
// ADDED: import the Edit Slot Parking modal (change the path to where you saved the file)
import EditSlotParkingModal, {
  type SlotParkingEditData,
} from "@/Components/EditSlotParkingModal";
// ADDED: import the Edit Allocated Parking modal (change the path to where you saved the file)
import EditAllocatedParkingModal, {
  type AllocatedParkingEditData,
} from "@/Components/EditAllocatedParkingModal";
// ADDED: import the Allocate Parking drawer (change the path to where you saved the file)
import AllocateParkingModal from "@/Components/AllocateParkingModal";
// ADDED: import the Allocation History table (change the path to where you saved the file)
import AllocationHistoryTable from "@/Components/AllocationHistoryTable";
// ADDED: import the Occupancy Overview grid (change the path to where you saved the file)
import OccupancyOverview from "@/Components/OccupancyOverview";

/* ---------- Animation (same as vehicle management / billing) ---------- */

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

// ADDED: 10 slots per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type ParkingType = "Covered" | "Open" | "Two-Wheeler";
type SlotStatus = "Occupied" | "Reserved" | "Available";

type ParkingSlot = {
  id: number;
  slotId: string;
  type: ParkingType;
  level: string;
  tower: string;
  flat: string;
  // Assigned owner / resident (e.g. "Ramesh Kumar (Owner)")
  assigned: string;
  // true for society vehicles (shown in blue)
  special?: boolean;
  vehicle: string;
  date: string;
  status: SlotStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as vehicle management)
const stats = [
  {
    label: "Total Parking Slots",
    value: "240",
    sub: "Includes 4 maintenance-blocked",
    subC: "text-slate-400",
    icon: ParkingSquare,
    c: "#6C63FF",
  },
  {
    label: "Occupied Slots",
    value: "180",
    sub: "78% of total capacity",
    subC: "text-slate-400",
    icon: Car,
    c: "#F59E0B",
  },
  {
    label: "Available Slots",
    value: "52",
    sub: "Ready for allocation",
    subC: "text-slate-400",
    icon: ParkingCircle,
    c: "#10B981",
  },
  {
    label: "Reserved Slots",
    value: "14",
    sub: "Held for society use",
    subC: "text-slate-400",
    icon: AlertTriangle,
    c: "#EF4444",
  },
];

// Tabs shown on the right of the section title
const tabs = ["Parking Slots", "Occupancy Overview", "Allocate History"];

// Parking slot rows
const initialSlots: ParkingSlot[] = [
  {
    id: 1,
    slotId: "P-A-001",
    type: "Covered",
    level: "Basement 1",
    tower: "Tower A",
    flat: "A-101",
    assigned: "Ramesh Kumar (Owner)",
    vehicle: "MP 40 SG 4455",
    date: "30-Oct-2026",
    status: "Occupied",
  },
  {
    id: 2,
    slotId: "P-A-002",
    type: "Open",
    level: "Ground Floor",
    tower: "Tower A",
    flat: "A-101",
    assigned: "Rahul Kumar (Owner)",
    vehicle: "MP 40 WH 4005",
    date: "25-Oct-2026",
    status: "Occupied",
  },
  {
    id: 3,
    slotId: "P-A-003",
    type: "Two-Wheeler",
    level: "Basement 2",
    tower: "Tower A",
    flat: "A-102",
    assigned: "Amit Sharma (Owner)",
    vehicle: "MP 40 AB 1472",
    date: "22-Oct-2026",
    status: "Occupied",
  },
  {
    id: 4,
    slotId: "P-A-004",
    type: "Covered",
    level: "Basement 1",
    tower: "Tower A",
    flat: "A-102",
    assigned: "Neha Sharma (Owner)",
    vehicle: "MP 40 ZY 3485",
    date: "10-Oct-2026",
    status: "Occupied",
  },
  {
    id: 5,
    slotId: "P-A-005",
    type: "Open",
    level: "Ground Floor",
    tower: "Tower A",
    flat: "--",
    assigned: "Security Patrol Vehicle",
    special: true,
    vehicle: "--",
    date: "--",
    status: "Reserved",
  },
  {
    id: 6,
    slotId: "P-A-006",
    type: "Open",
    level: "Ground Floor",
    tower: "Tower A",
    flat: "A-104",
    assigned: "Vikram Reddy (Owner)",
    vehicle: "MP 40 UX 0001",
    date: "20-Oct-2026",
    status: "Available",
  },
];

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "blue";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
};

const statusTone: Record<SlotStatus, Tone> = {
  Occupied: "blue",
  Reserved: "orange",
  Available: "green",
};

function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${toneClass[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Shared styles (same as vehicle management) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Gradient button used for the main action
const gradientBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Outlined button used for the secondary actions
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Row action menu items
const menuItems = [
  { key: "view", label: "View Details", icon: Eye, danger: false },
  { key: "allocation", label: "Edit Allocation", icon: UserCheck, danger: false },
  { key: "edit", label: "Edit Slot Details", icon: Pencil, danger: false },
  { key: "release", label: "Release Slot", icon: Unlock, danger: true },
] as const;

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({
  title,
  sub,
  right,
}: {
  title: string;
  sub: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

/* ---------- Page ---------- */

export default function ParkingManagementPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Active tab above the table
  const [tab, setTab] = useState(tabs[0]);
  // ADDED: controls the Add Parking Slot drawer (open / close)
  const [addOpen, setAddOpen] = useState(false);
  // ADDED: controls the Filter Parking Slot modal (open / close)
  const [filterOpen, setFilterOpen] = useState(false);
  // ADDED: controls the View Parking Slot modal (open / close)
  const [viewOpen, setViewOpen] = useState(false);
  // ADDED: holds the slot being edited (null = Edit Slot Parking modal closed)
  const [editSlot, setEditSlot] = useState<SlotParkingEditData | null>(null);
  // ADDED: holds the allocation being edited (null = Edit Allocated Parking modal closed)
  const [editAlloc, setEditAlloc] = useState<AllocatedParkingEditData | null>(null);
  // ADDED: controls the Allocate Parking drawer (open / close)
  const [allocateOpen, setAllocateOpen] = useState(false);
  // Parking slot rows (kept in state so Release Slot can update the row)
  const [slots, setSlots] = useState<ParkingSlot[]>(initialSlots);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by slot id, flat, owner, vehicle number, tower, level or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return slots;
    return slots.filter((s) =>
      [
        s.slotId,
        s.flat,
        s.assigned,
        s.vehicle,
        s.tower,
        s.level,
        s.type,
        s.status,
      ].some((v) => v.toLowerCase().includes(q)),
    );
  }, [query, slots]);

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
    // Menu is ~170px wide and ~160px tall; flip up if there is no room below
    const top =
      rect.bottom + 160 > window.innerHeight ? rect.top - 160 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Handle a click on one of the row menu items
  const onMenuAction = (key: (typeof menuItems)[number]["key"], id: number) => {
    if (key === "release") {
      // Free the slot: clear the allocation and mark it Available
      setSlots((prev) =>
        prev.map((s) =>
          s.id === id
            ? {
                ...s,
                flat: "--",
                assigned: "--",
                special: false,
                vehicle: "--",
                date: "--",
                status: "Available",
              }
            : s,
        ),
      );
    }
    // ADDED: "View Details" opens the View Parking Slot modal
    if (key === "view") setViewOpen(true);
    // ADDED: "Edit Slot Details" opens the Edit Slot Parking modal for this row
    if (key === "edit") {
      const row = slots.find((s) => s.id === id);
      if (row) {
        setEditSlot({
          slotId: row.slotId,
          parkingType: "",
          parkingLevel: "",
          tower: "",
          slotSize: "",
          slotLocation: "",
          status: "",
          remarks: "",
        });
      }
    }
    // ADDED: "Edit Allocation" opens the Edit Allocated Parking modal for this row
    if (key === "allocation") {
      const row = slots.find((s) => s.id === id);
      if (row) {
        setEditAlloc({
          slotId: row.slotId,
          flat: row.flat === "--" ? "" : row.flat,
          // Remove the "(Owner)" / "(Tenant)" part from the name
          resident:
            row.assigned === "--" ? "" : row.assigned.replace(/\s*\(.*\)$/, ""),
          vehicle: row.vehicle === "--" ? "" : row.vehicle,
          allocatedDate: "",
          remarks: "",
        });
      }
    }
    setMenu(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Heading */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">Parking Management</h1>
          <p className="text-xs text-slate-400">
            Manage parking spaces, allocations, vehicle assignments, and parking
            availability across your society.
          </p>
        </motion.div>

        {/* Add Parking Slot first, then Allocate Parking, then Export */}
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-2"
        >
          {/* ADDED: onClick opens the Add Parking Slot drawer ("View Parcel Records" on the Allocate History tab) */}
          <button
            type="button"
            className={gradientBtn}
            onClick={() =>
              tab === "Allocate History"
                ? console.log("view parcel records") // TODO: open parcel records here
                : setAddOpen(true)
            }
          >
            {tab === "Allocate History" ? (
              <>
                <Eye className="h-3.5 w-3.5" /> View Parcel Records
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Add Parking Slot
              </>
            )}
          </button>
          {/* ADDED: onClick opens the Allocate Parking drawer */}
          <button
            type="button"
            className={outlineBtn}
            onClick={() => setAllocateOpen(true)}
          >
            <Settings2 className="h-3.5 w-3.5" /> Allocate Parking
          </button>
          <button type="button" className={outlineBtn}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (1 col mobile, 2 cols small, 4 cols laptop) */}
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

      {/* All parking slots */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          // ADDED: title changes to "Allocation History" on that tab
          title={
            tab === "Allocate History"
              ? "Allocation History"
              : tab === "Occupancy Overview" // ADDED: title for the Occupancy Overview tab
                ? "Occupancy Overview"
                : "All Parking Slots"
          }
          // ADDED: sub text for the Occupancy Overview tab
          sub={
            tab === "Occupancy Overview"
              ? "250 Slots in View · Click a cell to open"
              : "View, allocate, and manage registered parking spaces across your society."
          }
          right={
            // Tabs (scroll sideways on very small screens)
            <div className="flex items-center gap-4 overflow-x-auto text-[10px] font-medium [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 pb-1 transition-colors ${
                    tab === t
                      ? "border-blue-500 text-blue-400"
                      : "border-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        />

        {/* ADDED: "Allocate History" tab shows its own table, other tabs show the parking slots */}
        {tab === "Allocate History" ? (
          <AllocationHistoryTable />
        ) : (
        <>
        {/* ADDED: "Occupancy Overview" tab shows the slot grid in place of the search bar */}
        {tab === "Occupancy Overview" ? (
          <OccupancyOverview />
        ) : (
        <>
        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              // CHANGED: a new search starts from page 1
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Slots ID, Flat Number or Vehicle Number"
              className={`${field} pl-9`}
            />
          </div>

          {/* ADDED: onClick opens the Filter Parking Slot modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>
        </>
        )}

        {/* Parking slots table (scrolls sideways on small screens) */}
        <div className={`${CARD} p-4`}>
          {/* ADDED: the slots table also shows on the Occupancy Overview tab */}
          {tab === "Parking Slots" || tab === "Occupancy Overview" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-300 text-left text-[11px]">
                <thead className="text-slate-400">
                  <tr>
                    <th className={th}>Slot ID</th>
                    <th className={`${th} text-center`}>Parking Type</th>
                    <th className={`${th} text-center`}>Parking Level</th>
                    <th className={`${th} text-center`}>Tower / Block</th>
                    <th className={`${th} text-center`}>Linked Flat</th>
                    <th className={`${th} text-center`}>
                      Assigned Owner / Resident
                    </th>
                    <th className={`${th} text-center`}>Vehicle Number</th>
                    <th className={`${th} text-center`}>Allocation Date</th>
                    <th className={`${th} text-center`}>Status</th>
                    <th className={`${th} text-center`}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* CHANGED: only the 10 rows of the current page */}
                  {pageRows.map((s) => (
                    <tr key={s.id} className="hover:bg-white/2">
                      {/* Slot id (cyan accent) */}
                      <td className={`${td} font-semibold text-sky-400`}>
                        {s.slotId}
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {s.type}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {s.level}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {s.tower}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {s.flat}
                      </td>

                      {/* Assigned owner / resident (society vehicles in blue) */}
                      <td
                        className={`${td} text-center font-medium ${
                          s.special ? "text-blue-400" : ""
                        }`}
                      >
                        {s.assigned}
                      </td>

                      {/* Vehicle number (orange accent) */}
                      <td
                        className={`${td} text-center font-semibold ${
                          s.vehicle === "--"
                            ? "text-slate-300"
                            : "text-orange-400"
                        }`}
                      >
                        {s.vehicle}
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {s.date}
                      </td>

                      {/* Status */}
                      <td className={`${td} text-center`}>
                        <StatusBadge tone={statusTone[s.status]}>
                          {s.status}
                        </StatusBadge>
                      </td>

                      {/* Actions */}
                      <td className={`${td} text-center`}>
                        <button
                          type="button"
                          onClick={(e) => openMenu(e, s.id)}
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
                        colSpan={10}
                        className={`${td} py-8 text-center text-slate-500`}
                      >
                        No parking slots found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            // Placeholder for the other tabs (add their content here later)
            <p className="py-10 text-center text-xs text-slate-500">
              {tab} will appear here.
            </p>
          )}

          {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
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
        </div>
        </>
        )}
      </motion.section>

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ key, label, icon: Icon, danger }) => (
            <button
              key={key}
              type="button"
              onClick={() => onMenuAction(key, menu.id)}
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

      {/* ADDED: Add Parking Slot drawer (opens when addOpen is true) */}
      <AddNewParkingSlotModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(d) => console.log(d)}
      />

      {/* ADDED: Filter Parking Slot modal (opens when filterOpen is true) */}
      <FilterParkingSlotModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />

      {/* ADDED: View Parking Slot modal (opens from the "View Details" menu item) */}
      <ViewParkingSlotModal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        onEdit={(s) => console.log("edit", s)}
        onRelease={(s) => console.log("release", s)}
      />

      {/* ADDED: Edit Slot Parking modal (opens from the "Edit Slot Details" menu item) */}
      <EditSlotParkingModal
        slot={editSlot}
        onClose={() => setEditSlot(null)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: Edit Allocated Parking modal (opens from the "Edit Allocation" menu item) */}
      <EditAllocatedParkingModal
        allocation={editAlloc}
        onClose={() => setEditAlloc(null)}
        onSave={(data) => console.log(data)}
      />

      {/* ADDED: Allocate Parking drawer (opens from the "Allocate Parking" button) */}
      <AllocateParkingModal
        open={allocateOpen}
        onClose={() => setAllocateOpen(false)}
        onSave={(d) => console.log(d)}
      />
    </div>
  );
}