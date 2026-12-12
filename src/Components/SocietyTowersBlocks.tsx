"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Building2, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Eye, House, Layers,
  LifeBuoy, ListFilter, MapPin, MoreVertical, Pencil, Plus, Power, Search, Upload,
} from "lucide-react";
// Add Tower / Block form
import AddTowerModal, { type TowerPayload } from "@/Components/AddTowerModal";
// Filter form (status, availability, floors)
import FilterTowerModal, { EMPTY_TOWER_FILTERS, type TowerFilterValues } from "@/Components/FilterTowerModal";
// View Details popup
import ViewTowerDetailsModal from "@/Components/ViewTowerDetailsModal";
// Edit Tower / Block drawer
import EditTowerModal, { type TowerEditPayload } from "@/Components/EditTowerModal";

/* ---------- Types ---------- */

type TowerStatus = "Active" | "Inactive";

export type Tower = {
  id: number; // unique row key
  code: string;
  name: string;
  floors: string;
  totalUnits: number;
  occupied: number;
  vacant: number;
  status: TowerStatus;
  description?: string; // optional, filled from the Edit form
  notes?: string; // optional, filled from the Edit form
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_TOWERS: Tower[] = [
  { id: 1, code: "BLK -D", name: "Block D", floors: "4/4 Planned", totalUnits: 8, occupied: 6, vacant: 2, status: "Active" },
  { id: 2, code: "BLK - E", name: "Block E", floors: "3/2 Planned", totalUnits: 6, occupied: 6, vacant: 2, status: "Active" },
  { id: 3, code: "BLK - B", name: "Block B", floors: "12/13 Planned", totalUnits: 2, occupied: 22, vacant: 33, status: "Active" },
  { id: 4, code: "TWR - A", name: "Block A", floors: "14/14 Planned", totalUnits: 48, occupied: 32, vacant: 22, status: "Active" },
  { id: 5, code: "BLK -D", name: "Block D", floors: "4/4 Planned", totalUnits: 2, occupied: 1, vacant: 2, status: "Active" },
];

const STATS = [
  { label: "Total Tower / Blocks", value: "155", sub: "In This Society", icon: Building2, color: "#3B82F6" },
  { label: "Active Tower / Blocks", value: "8", sub: "1 inactive", icon: LifeBuoy, color: "#F97316" },
  { label: "Total Floors", value: "25", sub: "Floor records created · 54 planned", icon: Layers, color: "#A855F7" },
  { label: "Total Units", value: "100", sub: "72 occupied · 28 vacant", icon: House, color: "#10B981" },
];

const COLUMNS = ["Tower / Blocks Code", "Tower / Block Name", "Floors", "Total Units", "Occupied", "Vacant Units", "Status", "Action"];
const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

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

/* ---------- Status badge ---------- */

function StatusBadge({ status }: { status: TowerStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium hover:bg-white/5";

function ActionMenu({
  menu, active, onView, onEdit, onViewFloor, onToggle, onClose,
}: {
  menu: MenuState;
  active: boolean;
  onView: () => void;
  onEdit: () => void;
  onViewFloor: () => void;
  onToggle: () => void;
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
        <button type="button" onClick={onView} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Eye className="h-3.5 w-3.5" /> View Details
        </button>
        <button type="button" onClick={onEdit} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Pencil className="h-3.5 w-3.5" /> Edit Tower / Block
        </button>
        <button type="button" onClick={onViewFloor} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Layers className="h-3.5 w-3.5" /> View Floor
        </button>
        <button type="button" onClick={onToggle} className={`${MENU_ITEM} ${active ? "text-red-500 hover:bg-red-500/15!" : "text-emerald-400"}`}>
          <Power className="h-3.5 w-3.5" /> {active ? "Deactivate" : "Activate"}
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Towers & Blocks tab ---------- */

export default function SocietyTowersBlocks({
  tabs,
  activeTab,
  onTabChange,
  onExport,
  onFilters,
  onView,
  onEdit,
  onViewFloor,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  onExport?: () => void;
  onAdd?: () => void;
  onEditProfile?: () => void;
  onFilters?: () => void;
  onView?: (row: Tower) => void;
  onEdit?: (row: Tower) => void;
  onViewFloor?: (row: Tower) => void;
}) {
  const [towers, setTowers] = useState<Tower[]>(INITIAL_TOWERS);
  const [adding, setAdding] = useState(false); // Add Tower form open / closed
  const [filterOpen, setFilterOpen] = useState(false); // Filter form open / closed
  const [filters, setFilters] = useState<TowerFilterValues>(EMPTY_TOWER_FILTERS); // Applied filters
  const [viewing, setViewing] = useState<Tower | null>(null); // Tower shown in View Details popup (null = closed)
  const [editing, setEditing] = useState<Tower | null>(null); // Tower shown in Edit drawer (null = closed)
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Status");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);

  // Planned floors are stored as "created/planned Planned" (e.g. "4/4 Planned"), read the planned number
  const plannedFloors = (t: Tower) => parseInt(t.floors.split("/")[1] ?? "", 10) || 0;

  // Search by name or code + status dropdown + filter form (status, availability, floors)
  const q = query.trim().toLowerCase();
  const list = towers.filter((t) => {
    const floorsCount = plannedFloors(t);
    const availabilityOk =
      !filters.availability ||
      (filters.availability === "Fully Occupied" && t.vacant === 0) ||
      (filters.availability === "Partially Occupied" && t.occupied > 0 && t.vacant > 0) ||
      (filters.availability === "Fully Vacant" && t.occupied === 0);

    return (
      (status === "All Status" || t.status === status) &&
      (!filters.status || t.status === filters.status) &&
      availabilityOk &&
      (!filters.minFloors || floorsCount >= Number(filters.minFloors)) &&
      (!filters.maxFloors || floorsCount <= Number(filters.maxFloors)) &&
      (!q || [t.name, t.code].some((v) => v.toLowerCase().includes(q)))
    );
  });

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

  const menuRow = towers.find((t) => t.id === menu?.id);

  // Add the new tower at the top and clear search / status so it is visible
  const addTower = (data: TowerPayload) => {
    setTowers((prev) => [
      {
        id: Math.max(0, ...prev.map((t) => t.id)) + 1,
        code: data.code,
        name: data.name,
        floors: `0/${data.floors} Planned`,
        totalUnits: 0,
        occupied: 0,
        vacant: 0,
        status: data.status,
      },
      ...prev,
    ]);
    setQuery("");
    setStatus("All Status");
    setFilters(EMPTY_TOWER_FILTERS);
    setPage(1);
  };

  // Save the filters chosen in the filter form and go back to the first page
  const applyFilters = (data: TowerFilterValues) => {
    setFilters(data);
    setPage(1);
  };

  // Open the View Details popup for the selected row (and notify the parent page)
  const viewTower = (row: Tower) => {
    setViewing(row);
    onView?.(row);
  };

  // Open the Edit drawer for the selected row (and notify the parent page)
  const editTower = (row: Tower) => {
    setEditing(row);
    onEdit?.(row);
  };

  // Save the edited values into the table row (created floors count stays the same)
  const updateTower = (data: TowerEditPayload) =>
    setTowers((prev) =>
      prev.map((t) => {
        if (t.id !== data.id) return t;
        const created = parseInt(t.floors.split("/")[0] ?? "", 10) || 0;
        return {
          ...t,
          name: data.name,
          code: data.code,
          floors: `${created}/${data.floors} Planned`,
          status: data.status,
          description: data.description,
          notes: data.notes,
        };
      }),
    );

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 154; // four items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 176) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: Tower) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  const toggleStatus = (row: Tower) =>
    setTowers((prev) =>
      prev.map((t) => (t.id === row.id ? { ...t, status: t.status === "Active" ? "Inactive" : "Active" } : t)),
    );

  const actionButton = (t: Tower) => (
    <button
      type="button"
      onClick={(e) => openMenu(t.id, e.currentTarget)}
      aria-label={`Actions for ${t.name}`}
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
          <h1 className="text-xl font-bold sm:text-2xl">Tower / Block Management</h1>
          <p className="text-xs text-slate-400">Manage Resident Tower and Blocks within the Selected Society</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setAdding(true)} className={GRADIENT_BTN}>
            <Plus className="h-3.5 w-3.5" /> Add tower / Blocks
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
        <h2 className="text-sm font-semibold">All Towers &amp; Blocks</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">View and manage the registered towers and blocks in your society.</p>
      </motion.div>

      {/* Search, status and filters */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Tower Name or Code."
            aria-label="Search towers and blocks"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <div className="relative">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-full w-full cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-2.5 pl-3 pr-8 text-xs text-slate-300 outline-none focus:border-[#A29CFF]/60"
            >
              {["All Status", "Active", "Inactive"].map((s) => (
                <option key={s} value={s} className="bg-[#10131A]">
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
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
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No towers or blocks found</div>
      ) : (
        <motion.div {...reveal} viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-200 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] text-slate-400">
                  {COLUMNS.map((c) => (
                    <th key={c} className="whitespace-nowrap px-2 py-3 font-semibold">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-2 py-3 text-amber-500">{t.code}</td>
                    <td className="px-2">{t.name}</td>
                    <td className="whitespace-nowrap px-2">{t.floors}</td>
                    <td className="px-2">{t.totalUnits}</td>
                    <td className="px-2">{t.occupied}</td>
                    <td className="px-2">{t.vacant}</td>
                    <td className="px-2"><StatusBadge status={t.status} /></td>
                    <td className="px-2">{actionButton(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((t) => (
              <article key={t.id} className={`${CARD} p-3`}>
                <div className="flex items-start gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{t.name}</h3>
                    <p className="text-[10px] font-semibold text-amber-500">{t.code}</p>
                  </div>
                  <StatusBadge status={t.status} />
                  {actionButton(t)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Floors: </span>{t.floors}</p>
                  <p><span className="text-slate-400">Total Units: </span>{t.totalUnits}</p>
                  <p><span className="text-slate-400">Occupied: </span>{t.occupied}</p>
                  <p><span className="text-slate-400">Vacant Units: </span>{t.vacant}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start + 1}-{start + rows.length} of {list.length} towers / blocks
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

      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          active={menuRow.status === "Active"}
          onView={() => runAction(viewTower)}
          onEdit={() => runAction(editTower)}
          onViewFloor={() => runAction(onViewFloor)}
          onToggle={() => runAction(toggleStatus)}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Add Tower / Block form */}
      <AddTowerModal open={adding} onClose={() => setAdding(false)} onSave={addTower} />

      {/* Filter form */}
      <FilterTowerModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={applyFilters}
        initial={filters}
      />

      {/* View Details popup (Edit / View Floors buttons close it and call the page handlers) */}
      <ViewTowerDetailsModal
        tower={viewing}
        onClose={() => setViewing(null)}
        onEdit={(row) => {
          setViewing(null);
          editTower(row);
        }}
        onViewFloors={(row) => {
          setViewing(null);
          onViewFloor?.(row);
        }}
      />

      {/* Edit Tower / Block drawer */}
      <EditTowerModal tower={editing} onClose={() => setEditing(null)} onSave={updateTower} />
    </div>
  );
}