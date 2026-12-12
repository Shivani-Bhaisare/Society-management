"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Building2, ChevronLeft, ChevronRight, CircleCheck, ClipboardList, Eye, House,
  KeyRound, ListFilter, MapPin, MoreVertical, Pencil, Plus, Search, Upload, Warehouse,
} from "lucide-react";
import FilterOwnershipModal, {
  EMPTY_OWNERSHIP_FILTERS,
  type OwnershipFilterValues,
} from "./FilterOwnershipModal";
import AddOwnershipModal, { type OwnershipPayload } from "./AddOwnershipModal";
import ViewOwnershipDetailsModal from "./ViewOwnershipDetailsModal";
import EditOwnershipModal from "./EditOwnershipModal";

/* ---------- Types ---------- */

type RecordStatus = "Active" | "Inactive" | "No Record";

export type OwnershipRecord = {
  id: number; // unique row key
  number: string; // unit / flat number
  tower: string;
  floor: string; // not a table column, kept for filtering
  type: "Owned" | "Rented" | ""; // "" = not set
  owner: string;
  moreOwners?: number; // extra co-owners, shown as "+2 More"
  tenant: string; // "" = no tenant
  possessionDate: string; // "" = not set
  status: RecordStatus;
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_RECORDS: OwnershipRecord[] = [
  { id: 1, number: "A - 001", tower: "Tower A", floor: "Ground Floor", type: "Owned", owner: "Amit Sharma", tenant: "", possessionDate: "27-Oct-2025", status: "Active" },
  { id: 2, number: "A - 001", tower: "Tower A", floor: "Ground Floor", type: "Rented", owner: "Amit Sharma", tenant: "", possessionDate: "27-Oct-2025", status: "Active" },
  { id: 3, number: "B - 201", tower: "Tower A", floor: "Second Floor", type: "", owner: "Priya Mehta", moreOwners: 2, tenant: "", possessionDate: "", status: "No Record" },
  { id: 4, number: "B - 101", tower: "Tower A", floor: "First Floor", type: "Owned", owner: "Rohit Patel", tenant: "", possessionDate: "27-Oct-2025", status: "Active" },
  { id: 5, number: "C - 001", tower: "Tower A", floor: "Ground Floor", type: "Owned", owner: "Ankit Singh", tenant: "", possessionDate: "27-Oct-2025", status: "Active" },
];

const STATS = [
  { label: "Total Ownership Records", value: "73", sub: "Registered ownership records", icon: ClipboardList, color: "#3B82F6" },
  { label: "Rented Units", value: "8", sub: "Units with ownership type Rented", icon: KeyRound, color: "#A855F7" },
  { label: "Owned Units", value: "648", sub: "Units with ownership type Owned", icon: House, color: "#10B981" },
  { label: "Units Without Ownership", value: "20", sub: "Units without a linked ownership record", icon: Warehouse, color: "#F97316" },
];

const COLUMNS = [
  "Unit / Flat Number", "Tower / Block", "Ownership Type", "Owner Name",
  "Tenant Name", "Possession Date", "Status", "Action",
];
const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Helpers ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2025-10-27" -> "27-Oct-2025" ("" stays "")
const formatDate = (value: string) => {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}-${MONTHS[Number(month) - 1]}-${year}`;
};

// Convert the Add Ownership form data into a table row
const toRecord = (data: OwnershipPayload): OwnershipRecord => ({
  id: data.id,
  number: data.unit || "--",
  tower: data.tower,
  floor: data.floor,
  type: data.type,
  owner: data.owners[0] ?? "",
  moreOwners: data.owners.length > 1 ? data.owners.length - 1 : undefined,
  tenant: "",
  possessionDate: formatDate(data.possessionDate),
  status: data.status,
});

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

function StatusBadge({ status }: { status: RecordStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

// Ownership type pill ("--" when not set)
function TypeBadge({ type }: { type: OwnershipRecord["type"] }) {
  if (!type) return <span>--</span>;
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        type === "Owned" ? "bg-emerald-50 text-emerald-600" : "bg-fuchsia-50 text-fuchsia-600"
      }`}
    >
      {type}
    </span>
  );
}

// Owner name; units with co-owners are highlighted with "+N More"
function OwnerName({ record }: { record: OwnershipRecord }) {
  return record.moreOwners ? (
    <span className="text-violet-400">
      {record.owner} +{record.moreOwners} More
    </span>
  ) : (
    <span>{record.owner || "--"}</span>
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
          <Pencil className="h-3.5 w-3.5" /> Edit Ownership
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Ownership tab ---------- */

export default function SocietyOwnership({
  tabs,
  activeTab,
  onTabChange,
  records = INITIAL_RECORDS,
  onExport,
  onAdd,
  onFilters,
  onView,
  onEdit,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  records?: OwnershipRecord[];
  onExport?: () => void;
  onAdd?: () => void;
  onEditProfile?: () => void;
  onFilters?: () => void;
  onView?: (row: OwnershipRecord) => void;
  onEdit?: (row: OwnershipRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<OwnershipFilterValues>(EMPTY_OWNERSHIP_FILTERS);

  const [addOpen, setAddOpen] = useState(false);
  const [added, setAdded] = useState<OwnershipRecord[]>([]); // saved from the Add form
  const [viewRow, setViewRow] = useState<OwnershipRecord | null>(null); // row shown in View Details

  const [editRow, setEditRow] = useState<OwnershipRecord | null>(null); // row being edited
  const [edited, setEdited] = useState<Record<number, OwnershipRecord>>({}); // saved changes by id

  // Newly added records are shown first, saved changes replace the old row
  const allRecords = [...added, ...records].map((r) => edited[r.id] ?? r);

  // Search by unit number, owner or tenant name, then apply the modal filters
  const q = query.trim().toLowerCase();
  const list = allRecords.filter(
    (r) =>
      (!q || [r.number, r.owner, r.tenant].some((v) => v.toLowerCase().includes(q))) &&
      (!filters.tower || r.tower === filters.tower) &&
      (!filters.floor || r.floor === filters.floor) &&
      (!filters.ownership || r.type === filters.ownership) &&
      (!filters.status || r.status === filters.status),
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

  const menuRow = allRecords.find((r) => r.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 82; // two items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 176) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: OwnershipRecord) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  const actionButton = (r: OwnershipRecord) => (
    <button
      type="button"
      onClick={(e) => openMenu(r.id, e.currentTarget)}
      aria-label={`Actions for unit ${r.number}`}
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
          <h1 className="text-xl font-bold sm:text-2xl">Ownership</h1>
          <p className="text-xs text-slate-400">
            Manage unit ownership records, owner and tenant associations, possession dates, and related agreements.
          </p>
        </div>
        {/* CHANGED: Add Ownership first, then Export */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAddOpen(true);
              onAdd?.();
            }}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Ownership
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
        <h2 className="text-sm font-semibold">All Ownership Records</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          View and manage ownership details linked to registered units and flats.
        </p>
      </motion.div>

      {/* Search and filters */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Units Number Owners Name or Tenant Name.."
            aria-label="Search ownership records"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setFilterOpen(true);
            onFilters?.();
          }}
          className={`${OUTLINE_BTN} shrink-0`}
        >
          <ListFilter className="h-3.5 w-3.5" /> Filters
        </button>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No ownership records found</div>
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
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="flex items-center gap-2 text-cyan-400">
                        <UnitIcon /> {r.number}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2">{r.tower}</td>
                    <td className="px-2"><TypeBadge type={r.type} /></td>
                    <td className="whitespace-nowrap px-2"><OwnerName record={r} /></td>
                    <td className="whitespace-nowrap px-2">{r.tenant || "----"}</td>
                    <td className="whitespace-nowrap px-2">{r.possessionDate || "--"}</td>
                    <td className="px-2"><StatusBadge status={r.status} /></td>
                    <td className="px-2">{actionButton(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((r) => (
              <article key={r.id} className={`${CARD} p-3`}>
                <div className="flex items-center gap-2.5">
                  <UnitIcon />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold text-cyan-400">{r.number}</h3>
                    <p className="text-[10px] text-slate-400">{r.tower}</p>
                  </div>
                  <StatusBadge status={r.status} />
                  {actionButton(r)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p><span className="text-slate-400">Type: </span><TypeBadge type={r.type} /></p>
                  <p><span className="text-slate-400">Owner: </span><OwnerName record={r} /></p>
                  <p><span className="text-slate-400">Tenant: </span>{r.tenant || "----"}</p>
                  <p><span className="text-slate-400">Possession: </span>{r.possessionDate || "--"}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start + 1}-{start + rows.length} of {list.length} records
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
          onView={() =>
            runAction((row) => {
              setViewRow(row);
              onView?.(row);
            })
          }
          onEdit={() =>
            runAction((row) => {
              setEditRow(row);
              onEdit?.(row);
            })
          }
          onClose={() => setMenu(null)}
        />
      )}

      {/* Filter modal */}
      <FilterOwnershipModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={(data) => {
          setFilters(data);
          setPage(1);
        }}
      />

      {/* Add ownership drawer */}
      <AddOwnershipModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(data) => {
          // TODO: save to API here
          setAdded((prev) => [toRecord(data), ...prev]);
          setPage(1);
        }}
      />

      {/* View details modal */}
      <ViewOwnershipDetailsModal
        record={viewRow}
        onClose={() => setViewRow(null)}
        onEdit={(row) => {
          setViewRow(null);
          setEditRow(row);
          onEdit?.(row);
        }}
      />

      {/* Edit ownership modal */}
      <EditOwnershipModal
        record={editRow}
        onClose={() => setEditRow(null)}
        onSave={(data) => {
          // TODO: save to API here
          setEdited((prev) => ({ ...prev, [data.id]: data }));
        }}
      />
    </div>
  );
}