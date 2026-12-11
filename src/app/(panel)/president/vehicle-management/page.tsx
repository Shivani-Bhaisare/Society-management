"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Bike,
  Car,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserX,
  Upload,
} from "lucide-react";
import { Badge } from "@/Components/ui";
// ADDED: import the Add Vehicle drawer (change the path to where you saved the file)
import AddVehicleModal from "@/Components/AddVehicleModal";
// ADDED: import the View Vehicle modal (change the path to where you saved the file)
import ViewVehicleModal from "@/Components/ViewVehicleModal";
// ADDED: import the Edit Vehicle modal (change the path to where you saved the file)
import EditVehicleModal from "@/Components/EditVehicleModal";
// ADDED: import the Filter Vehicle modal (change the path to where you saved the file)
import FilterVehicleModal from "@/Components/FilterVehicleModal";

/* ---------- Animation (same as billing / residents master) ---------- */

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

const PAGE_SIZE = 10; // 10 vehicles per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type VehicleType = "Two Wheeler" | "Four Wheeler";
type VehicleStatus = "Active" | "Inactive";

type Vehicle = {
  id: number;
  number: string;
  model: string;
  color: string;
  type: VehicleType;
  resident: string;
  unit: string;
  tower: string;
  slot: string;
  date: string;
  status: VehicleStatus;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as billing page)
const stats = [
  {
    label: "Total Vehicle",
    value: "25",
    sub: "Registered Across All Towers",
    subC: "text-slate-400",
    icon: Car,
    c: "#6C63FF",
  },
  {
    label: "Two Wheelers",
    value: "20",
    sub: "Scooters & Motorcycles",
    subC: "text-slate-400",
    icon: Bike,
    c: "#10B981",
  },
  {
    label: "Four Wheelers",
    value: "03",
    sub: "Cars, SUVs & EVs",
    subC: "text-slate-400",
    icon: Car,
    c: "#F97316",
  },
  {
    label: "Active Vehicles",
    value: "02",
    sub: "88% Currently Active",
    subC: "text-slate-400",
    icon: ShieldCheck,
    c: "#F59E0B",
  },
];

// Vehicle table rows
const initialVehicles: Vehicle[] = [
  {
    id: 1,
    number: "MH 12 AB 4521",
    model: "Hyundai Creta SX",
    color: "White",
    type: "Four Wheeler",
    resident: "Rajeet Iyer",
    unit: "A - 101",
    tower: "Tower A",
    slot: "A1 - 841",
    date: "15 Jun 2026",
    status: "Active",
  },
  {
    id: 2,
    number: "MH 12 AB 4521",
    model: "Honda Active 5G",
    color: "Grey",
    type: "Two Wheeler",
    resident: "Kunal Verma",
    unit: "A - 101",
    tower: "Tower A",
    slot: "A1 - 841",
    date: "15 Jun 2026",
    status: "Active",
  },
  {
    id: 3,
    number: "MH 12 AB 4521",
    model: "Tata Nexon EV Max",
    color: "Blue",
    type: "Four Wheeler",
    resident: "Priya Nair",
    unit: "A - 101",
    tower: "Tower A",
    slot: "A1 - 841",
    date: "15 Jun 2026",
    status: "Active",
  },
  {
    id: 4,
    number: "MH 12 AB 4521",
    model: "TVS iQube Electric",
    color: "White",
    type: "Two Wheeler",
    resident: "Rohan Kulkarni",
    unit: "A - 101",
    tower: "Tower A",
    slot: "A1 - 841",
    date: "15 Jun 2026",
    status: "Active",
  },
  {
    id: 5,
    number: "MH 12 AB 4521",
    model: "Kia Seltos HTX",
    color: "Black",
    type: "Four Wheeler",
    resident: "Devika Mohan",
    unit: "A - 101",
    tower: "Tower A",
    slot: "A1 - 841",
    date: "15 Jun 2026",
    status: "Active",
  },
];

/* ---------- Badge tones (same Badge component) ---------- */

const statusTone: Record<VehicleStatus, "green" | "red"> = {
  Active: "green",
  Inactive: "red",
};

/* ---------- Shared styles (same as billing page) ---------- */

// Dark card (same colors and border as the billing Card)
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
  { key: "view", label: "View Profile", icon: Eye, danger: false },
  { key: "edit", label: "Edit Vehicle", icon: Pencil, danger: false },
  { key: "deactivate", label: "Deactivate Vehicle", icon: UserX, danger: true },
] as const;

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

/* ---------- Page ---------- */

export default function VehicleManagementPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // ADDED: controls the Add Vehicle drawer (open / close)
  const [open, setOpen] = useState(false);
  // ADDED: controls the View Vehicle modal (open / close)
  const [viewOpen, setViewOpen] = useState(false);
  // ADDED: controls the Edit Vehicle modal (open / close)
  const [editOpen, setEditOpen] = useState(false);
  // ADDED: controls the Filter Vehicle modal (open / close)
  const [filterOpen, setFilterOpen] = useState(false);
  // Vehicle rows (kept in state so Deactivate can update the status)
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by vehicle number, model, resident, unit or slot
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v) =>
      [v.number, v.model, v.resident, v.unit, v.tower, v.slot].some((s) =>
        s.toLowerCase().includes(q),
      ),
    );
  }, [query, vehicles]);

  // CHANGED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // CHANGED: page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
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
    // Menu is ~170px wide and ~125px tall; flip up if there is no room below
    const top =
      rect.bottom + 125 > window.innerHeight ? rect.top - 125 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Handle a click on one of the row menu items
  const onMenuAction = (key: (typeof menuItems)[number]["key"], id: number) => {
    if (key === "deactivate") {
      setVehicles((prev) =>
        prev.map((v) => (v.id === id ? { ...v, status: "Inactive" } : v)),
      );
    }
    // ADDED: "View Profile" opens the View Vehicle modal
    if (key === "view") setViewOpen(true);
    // ADDED: "Edit Vehicle" opens the Edit Vehicle modal
    if (key === "edit") setEditOpen(true);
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
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">Vehicle Management</h1>
          <p className="text-xs text-slate-400">
            Manage registered resident vehicles and their association with
            society units.
          </p>
        </motion.div>

        {/* Add Vehicle first, then Export */}
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-2"
        >
          {/* ADDED: onClick opens the Add Vehicle drawer */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={gradientBtn}
          >
            <Plus className="h-3.5 w-3.5" /> Add Vehicle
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

      {/* Vehicle registry */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3"
      >
        <SectionTitle
          title="Vehicle Registry"
          sub="Search and filter resident vehicles linked to society towers and units."
        />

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
              placeholder="Search by Vehicle Number, Resident Name, Flat..."
              className={`${field} pl-9`}
            />
          </div>

          {/* ADDED: onClick opens the Filter Vehicle modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Vehicles table (scrolls sideways on small screens) */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-250 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Vehicle Number</th>
                  <th className={th}>Vehicle Details</th>
                  <th className={th}>Vehicle Type</th>
                  <th className={th}>Resident Name</th>
                  <th className={th}>Unit / Flat</th>
                  <th className={th}>Parking Slot</th>
                  <th className={th}>Registration Date</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {/* CHANGED: only the 10 rows of the current page */}
                {pageRows.map((v) => (
                  <tr key={v.id} className="hover:bg-white/2">
                    {/* Vehicle number (orange accent) */}
                    <td className={`${td} font-semibold text-orange-400`}>
                      {v.number}
                    </td>

                    {/* Model + color */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium text-slate-200">
                          {v.model}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {v.color}
                        </span>
                      </span>
                    </td>

                    <td className={`${td} text-slate-300`}>{v.type}</td>
                    <td className={`${td} font-medium`}>{v.resident}</td>

                    {/* Unit (blue) + tower */}
                    <td className={td}>
                      <span className="font-medium text-blue-400">
                        {v.unit}
                      </span>
                      <span className="text-slate-400"> · {v.tower}</span>
                    </td>

                    <td className={`${td} text-slate-300`}>{v.slot}</td>
                    <td className={`${td} text-slate-300`}>{v.date}</td>

                    {/* Status */}
                    <td className={td}>
                      <Badge tone={statusTone[v.status]}>{v.status}</Badge>
                    </td>

                    {/* Actions */}
                    <td className={`${td} text-center`}>
                      <button
                        type="button"
                        onClick={(e) => openMenu(e, v.id)}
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
                      colSpan={9}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No vehicles found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination (same as committee page): 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} vehicles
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

      {/* ADDED: Add Vehicle drawer (opens from the "Add Vehicle" button) */}
      <AddVehicleModal
        open={open}
        onClose={() => setOpen(false)}
        onSave={(d) => console.log(d)}
      />

      {/* ADDED: View Vehicle modal (opens from the "View Profile" menu item) */}
      <ViewVehicleModal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        onEdit={(v) => console.log("edit", v)}
        onViewDocument={(v) => console.log("view RC", v)}
      />

      {/* ADDED: Edit Vehicle modal (opens from the "Edit Vehicle" menu item) */}
      <EditVehicleModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={(d) => console.log(d)}
        vehicle={{
          vehicleNumber: "MH 12 AB 4521",
          documentName: "RC_MH12AB4521_Creta.pdf",
          documentSize: "640 KB",
        }}
      />

      {/* ADDED: Filter Vehicle modal (opens from the "Filters" button) */}
      <FilterVehicleModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />
    </div>
  );
}