"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Building2, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Eye, House,
  ListFilter, MapPin, MoreVertical, Pencil, Plus, Search, Upload, Users, Warehouse,
} from "lucide-react";
// Filter form (tower, floor, flat type, ownership, status)
import FilterUnitModal, { EMPTY_UNIT_FILTERS, type UnitFilterValues } from "@/Components/FilterUnitModal";
// Add Unit / Flat form
import AddUnitModal, { type UnitPayload } from "@/Components/AddUnitModal";
// View Details popup
import ViewUnitDetailsModal from "@/Components/ViewUnitDetailsModal";
// Edit Unit / Flat drawer
import EditUnitModal, { type EditableUnit } from "@/Components/EditUnitModal";

/* ---------- Types ---------- */

type OccupancyStatus = "Occupied" | "Vacant";

export type Unit = {
  id: number; // unique row key
  number: string; // unit / flat number
  tower: string;
  floor: string;
  flatType: string;
  carpetArea: number; // in sq.ft
  builtUpArea: number; // in sq.ft
  ownership: string; // "Owned" | "Rented" | "" (not set)
  status: OccupancyStatus;
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_UNITS: Unit[] = [
  { id: 1, number: "A - 001", tower: "Tower A", floor: "Ground Floor", flatType: "2 BHK", carpetArea: 850, builtUpArea: 1050, ownership: "Owned", status: "Occupied" },
  { id: 2, number: "A - 001", tower: "Tower A", floor: "Ground Floor", flatType: "3 BHK", carpetArea: 1150, builtUpArea: 1050, ownership: "Rented", status: "Occupied" },
  { id: 3, number: "A - 001", tower: "Tower A", floor: "First Floor", flatType: "2 BHK", carpetArea: 850, builtUpArea: 1050, ownership: "Owned", status: "Occupied" },
  { id: 4, number: "A - 001", tower: "Tower A", floor: "Second Floor", flatType: "3 BHK", carpetArea: 1550, builtUpArea: 1350, ownership: "Owned", status: "Occupied" },
  { id: 5, number: "A - 001", tower: "Tower A", floor: "Ground Floor", flatType: "2 BHK", carpetArea: 850, builtUpArea: 1050, ownership: "", status: "Vacant" },
];

const STATS = [
  { label: "Total Units", value: "665", sub: "Total registered residential units", icon: House, color: "#3B82F6" },
  { label: "Occupied Units", value: "520", sub: "Units with active occupancy", icon: Users, color: "#F97316" },
  { label: "Vacant Units", value: "148", sub: "Units without active occupancy", icon: Warehouse, color: "#F97316" },
  { label: "Total Towers / Blocks", value: "08", sub: "Towers and blocks with registered units", icon: Building2, color: "#A855F7" },
];

const COLUMNS = [
  "Unit / Flat Number", "Tower / Block", "Floor", "Flat Type", "Carpet Area",
  "Built-Up Area", "Ownership Type", "Occupancy Status", "Action",
];
const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time
const ALL_TOWERS = "All Tower / Blocks";
const ALL_FLOORS = "All Floors";

// 1050 -> "1,050 Sq.ft"
const area = (n: number) => `${n.toLocaleString("en-IN")} Sq.ft`;

/* ---------- Animation and styles ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

// Shared props for the "appear on scroll" animation
const reveal = { variants: item, initial: "hidden", whileInView: "show", viewport: VIEWPORT };

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";
const OUTLINE_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";
const GRADIENT_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

/* ---------- Small pieces ---------- */

function StatusBadge({ status }: { status: OccupancyStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        status === "Occupied" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

// White square with a blue house icon, shown before the unit number
function UnitIcon() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-blue-600">
      <House className="h-3.5 w-3.5" />
    </span>
  );
}

// Dropdown used in the search bar
function FilterSelect({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-full w-full cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-2.5 pl-3 pr-8 text-xs text-slate-300 outline-none focus:border-[#A29CFF]/60"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white";

function ActionMenu({
  menu, onView, onEdit, onClose,
}: {
  menu: MenuState;
  onView: () => void;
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
        className="fixed z-60 w-44 rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        <button type="button" onClick={onView} className={MENU_ITEM}>
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
        <button type="button" onClick={onEdit} className={MENU_ITEM}>
          <Pencil className="h-3.5 w-3.5" /> Edit Unit
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Units / Flats tab ---------- */

export default function SocietyUnits({
  tabs,
  activeTab,
  onTabChange,
  units: unitsProp = INITIAL_UNITS,
  onExport,
  onAdd,
  onFilters,
  onView,
  onEdit,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  units?: Unit[];
  onExport?: () => void;
  onAdd?: () => void;
  onEditProfile?: () => void;
  onFilters?: () => void;
  onView?: (row: Unit) => void;
  onEdit?: (row: Unit) => void;
}) {
  // Units are kept in state so a newly added unit can show up in the table
  const [units, setUnits] = useState<Unit[]>(unitsProp);
  const [adding, setAdding] = useState(false); // Add Unit form open / closed
  const [viewing, setViewing] = useState<Unit | null>(null); // Unit shown in View Details popup (null = closed)
  const [editing, setEditing] = useState<Unit | null>(null); // Unit shown in Edit drawer (null = closed)
  const [query, setQuery] = useState("");
  const [tower, setTower] = useState(ALL_TOWERS);
  const [floor, setFloor] = useState(ALL_FLOORS);
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [filterOpen, setFilterOpen] = useState(false); // Filter form open / closed
  const [filters, setFilters] = useState<UnitFilterValues>(EMPTY_UNIT_FILTERS); // Applied filters

  // Dropdown options are built from the unit data
  const towerNames = [...new Set(units.map((u) => u.tower))];
  const floorNames = [...new Set(units.map((u) => u.floor))];
  const towerOptions = [ALL_TOWERS, ...towerNames];
  const floorOptions = [ALL_FLOORS, ...floorNames];

  // Search by unit number, tower or floor + both dropdowns + filter form
  const q = query.trim().toLowerCase();
  const list = units.filter(
    (u) =>
      (tower === ALL_TOWERS || u.tower === tower) &&
      (floor === ALL_FLOORS || u.floor === floor) &&
      (!filters.tower || u.tower === filters.tower) &&
      (!filters.floor || u.floor === filters.floor) &&
      (!filters.flatType || u.flatType === filters.flatType) &&
      (!filters.ownership || u.ownership === filters.ownership) &&
      (!filters.status || u.status === filters.status) &&
      (!q || [u.number, u.tower, u.floor].some((v) => v.toLowerCase().includes(q))),
  );

  // Pagination
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = list.slice(start, start + PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(current - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i);

  const menuRow = units.find((u) => u.id === menu?.id);

  // Add the new unit at the top (no owner yet, so it starts as Vacant) and clear search / filters so it is visible
  const addUnit = (data: UnitPayload) => {
    setUnits((prev) => [
      {
        id: Math.max(0, ...prev.map((u) => u.id)) + 1,
        number: data.number,
        tower: data.tower,
        floor: data.floor,
        flatType: data.flatType,
        carpetArea: data.carpetArea,
        builtUpArea: data.builtUpArea,
        ownership: "",
        status: "Vacant",
      },
      ...prev,
    ]);
    setQuery("");
    setTower(ALL_TOWERS);
    setFloor(ALL_FLOORS);
    setFilters(EMPTY_UNIT_FILTERS);
    setPage(1);
  };

  // Save the filters chosen in the filter form and go back to the first page
  const applyFilters = (data: UnitFilterValues) => {
    setFilters(data);
    setPage(1);
  };

  // Open the View Details popup for the selected row (and notify the parent page)
  const viewUnit = (row: Unit) => {
    setViewing(row);
    onView?.(row);
  };

  // Open the Edit drawer for the selected row (and notify the parent page)
  const editUnit = (row: Unit) => {
    setEditing(row);
    onEdit?.(row);
  };

  // Replace the edited unit in the list (ownership and status stay the same)
  const updateUnit = (data: EditableUnit) =>
    setUnits((prev) => prev.map((u) => (u.id === data.id ? { ...u, ...data } : u)));

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 82; // two items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 176) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: Unit) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  const actionButton = (u: Unit) => (
    <button
      type="button"
      onClick={(e) => openMenu(u.id, e.currentTarget)}
      aria-label={`Actions for unit ${u.number}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Header */}
      <motion.div {...reveal} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Units &amp; Flats</h1>
          <p className="text-xs text-slate-400">
            Manage residential units, flat details, area information, and their association with towers and floors
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAdding(true);
              onAdd?.();
            }}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Units
          </button>
          <button type="button" onClick={onExport} className={OUTLINE_BTN}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </motion.div>

      {/* Society card */}
      <motion.div {...reveal} className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
            <Building2 className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">Green Valley Residency</h2>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span>Registered Residential Welfare Association</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Bhopal, Madhya Pradesh
              </span>
            </p>
          </div>
          <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">● Active</span>
        </div>
        <div className="border-t border-[#272D39] bg-white/2 px-4 py-3">
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap sm:gap-8">
            <div>
              <p className="text-[9px] uppercase text-slate-500">Registration No.</p>
              <p className="flex items-center gap-1 text-xs font-semibold">
                <CircleCheck className="h-3 w-3 text-emerald-400" /> Verified
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated</p>
              <p className="text-xs font-semibold">10 Sep 2026</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated By</p>
              <p className="text-xs font-semibold">Rahul Sharma</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs (scroll sideways on small screens) */}
      <motion.div
        {...reveal}
        className="overflow-x-auto border-b border-[#272D39] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max gap-5">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onTabChange(t)}
              className={`cursor-pointer whitespace-nowrap border-b-2 pb-2 text-[11px] transition-colors ${
                activeTab === t
                  ? "border-blue-500 font-semibold text-blue-500"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ label, value, sub, icon: Icon, color }) => (
          <motion.div key={label} {...reveal} className={`${CARD} relative overflow-hidden p-4`}>
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${color}26`, color }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">{sub}</p>
            <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color }} />
          </motion.div>
        ))}
      </div>

      {/* Section heading */}
      <motion.div {...reveal} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">All Units &amp; Flats</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          View, search, filter, and manage residential units registered in your society.
        </p>
      </motion.div>

      {/* Search, dropdowns and filters */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 lg:flex-row lg:items-center lg:justify-between`}>
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Units number Tower or Floor"
            aria-label="Search units"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 sm:flex sm:shrink-0">
          <FilterSelect
            label="Filter by tower or block"
            value={tower}
            options={towerOptions}
            onChange={(v) => {
              setTower(v);
              setPage(1);
            }}
          />
          <FilterSelect
            label="Filter by floor"
            value={floor}
            options={floorOptions}
            onChange={(v) => {
              setFloor(v);
              setPage(1);
            }}
          />
          <button
            type="button"
            onClick={() => {
              setFilterOpen(true);
              onFilters?.();
            }}
            className={OUTLINE_BTN}
          >
            <ListFilter className="h-3.5 w-3.5" /> Filters
          </button>
        </div>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No units found</div>
      ) : (
        <motion.div {...reveal} viewport={{ once: false, amount: 0.05 }}>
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
                {rows.map((u) => (
                  <tr key={u.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="flex items-center gap-2 text-cyan-400">
                        <UnitIcon /> {u.number}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2">{u.tower}</td>
                    <td className="whitespace-nowrap px-2">{u.floor}</td>
                    <td className="whitespace-nowrap px-2">{u.flatType}</td>
                    <td className="whitespace-nowrap px-2">{area(u.carpetArea)}</td>
                    <td className="whitespace-nowrap px-2">{area(u.builtUpArea)}</td>
                    <td className="px-2">{u.ownership || "--"}</td>
                    <td className="px-2"><StatusBadge status={u.status} /></td>
                    <td className="px-2">{actionButton(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((u) => (
              <article key={u.id} className={`${CARD} p-3`}>
                <div className="flex items-center gap-2.5">
                  <UnitIcon />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold text-cyan-400">{u.number}</h3>
                    <p className="text-[10px] text-slate-400">{u.tower} · {u.floor}</p>
                  </div>
                  <StatusBadge status={u.status} />
                  {actionButton(u)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Flat Type: </span>{u.flatType}</p>
                  <p><span className="text-slate-400">Ownership: </span>{u.ownership || "--"}</p>
                  <p><span className="text-slate-400">Carpet: </span>{area(u.carpetArea)}</p>
                  <p><span className="text-slate-400">Built-Up: </span>{area(u.builtUpArea)}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start + 1}-{start + rows.length} of {list.length} units
            </span>
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, current - 1))}
                disabled={current === 1}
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
                  aria-current={p === current ? "page" : undefined}
                  className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                    p === current
                      ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                      : "border-[#272D39] hover:bg-white/5"
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, current + 1))}
                disabled={current === totalPages}
                aria-label="Next page"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Three dot menu */}
      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          onView={() => runAction(viewUnit)}
          onEdit={() => runAction(editUnit)}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Filter form */}
      <FilterUnitModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={applyFilters}
        initial={filters}
        towers={towerNames}
        floors={floorNames}
      />

      {/* Add Unit / Flat form */}
      <AddUnitModal
        open={adding}
        onClose={() => setAdding(false)}
        onSave={addUnit}
        towers={towerNames}
        floors={floorNames}
      />

      {/* View Details popup (Edit Unit button closes it and opens the Edit drawer) */}
      <ViewUnitDetailsModal
        unit={viewing}
        onClose={() => setViewing(null)}
        onEdit={(row) => {
          setViewing(null);
          editUnit(row);
        }}
      />

      {/* Edit Unit / Flat drawer */}
      <EditUnitModal
        unit={editing}
        towers={towerNames}
        floors={floorNames}
        onClose={() => setEditing(null)}
        onSave={updateUnit}
      />
    </div>
  );
}