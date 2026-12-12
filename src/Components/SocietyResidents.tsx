"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Building2, ChevronLeft, ChevronRight, CircleCheck, Eye, KeyRound,
  MapPin, MoreVertical, Pencil, Plus, Search, SlidersHorizontal, Upload, UserRound,
  UserRoundCog, Users, UsersRound,
} from "lucide-react";
import AddSocietyResidentModal from "./AddSocietyResidentModal";
import ViewResidentDetailsModal, {
  type PersonItem,
  type ResidentDetails,
} from "./ViewResidentDetailsModal";
import EditSocietyResidentModal, {
  type ContactRow,
  type EditableResident,
} from "./EditResidentModal";
import FilterResidentModal, {
  EMPTY_RESIDENT_FILTERS,
  type ResidentFilterValues,
} from "./FilterResidentModal";
// NEW: Family Members modal
import FamilyMembersModal from "./FamilyMembersModal";

/* ---------- Types ---------- */

export type ResidentRecord = {
  id: number; // unique row key
  name: string;
  photo?: string; // image URL, initials are shown when not set
  unit: string; // unit / flat number
  tower: string;
  floor: string; // not a table column, used for filtering
  type: "Owned" | "Tenant";
  mobile: string;
  familyMembers: number;
  status: "Active" | "Inactive";
  // Optional details shown in the View Details modal
  email?: string;
  flatType?: string;
  family?: PersonItem[]; // family member list
  emergencyContacts?: PersonItem[];
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_RECORDS: ResidentRecord[] = [
  { id: 1, name: "Amit Sharma", photo: "/img22.jpg", unit: "A - 001", tower: "Tower A", floor: "Ground Floor", type: "Owned", mobile: "+91 8717895868", familyMembers: 7, status: "Active" },
  { id: 2, name: "Rahul Jain", photo: "/img23.jpg", unit: "A - 021", tower: "Tower A", floor: "Ground Floor", type: "Owned", mobile: "+91 6717895868", familyMembers: 6, status: "Active" },
  { id: 3, name: "Priya Mehta", photo: "/img26.jpg", unit: "A - 002", tower: "Tower C", floor: "Ground Floor", type: "Tenant", mobile: "+91 9717895868", familyMembers: 5, status: "Active" },
  { id: 4, name: "Neha Verma", photo: "/img14.png", unit: "A - 201", tower: "Tower B", floor: "Second Floor", type: "Owned", mobile: "+91 8717895868", familyMembers: 4, status: "Active" },
  { id: 5, name: "Mohit Gupta", photo: "/img24.jpg", unit: "A - 301", tower: "Tower A", floor: "Third Floor", type: "Owned", mobile: "+91 8717895868", familyMembers: 3, status: "Active" },
];

const STATS = [
  { label: "Total Residents", value: "06", sub: "Registered resident profiles", icon: Users, color: "#3B82F6" },
  { label: "Owners", value: "08", sub: "Residents linked as owners", icon: UserRound, color: "#A855F7" },
  { label: "Tenants", value: "02", sub: "Residents linked as tenants", icon: KeyRound, color: "#10B981" },
  { label: "Family Members", value: "01", sub: "Additional household members", icon: UsersRound, color: "#F97316" },
];

const COLUMNS = [
  "Resident Name", "Unit / Flat Number", "Tower / Block", "Resident Type",
  "Mobile Number", "Family Members", "Status", "Action",
];

// Dropdown options passed to the Filter modal
const TOWERS = ["Tower A", "Tower B", "Tower C"];
const FLOORS = ["Ground Floor", "First Floor", "Second Floor", "Third Floor"];
const PAGE_SIZE = 10; // 10 rows per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Helpers ---------- */

// 7 -> "07"
const twoDigits = (n: number) => String(n).padStart(2, "0");

// "Amit Sharma" -> "AS"
const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

// Converts a table row into the data shape used by the View Details modal
const toResidentDetails = (r: ResidentRecord): ResidentDetails => ({
  fullName: r.name,
  mobile: r.mobile,
  email: r.email ?? "",
  residentType: r.type === "Owned" ? "Owner" : "Tenant",
  status: r.status,
  unit: r.unit,
  flatType: r.flatType ?? "",
  tower: r.tower,
  familyMembers: r.family ?? [],
  emergencyContacts: r.emergencyContacts ?? [],
  ownershipType: r.type,
  owners: r.type === "Owned" ? r.name : "",
});

// Person list (family / emergency) -> rows used by the Edit Resident modal
const toContactRows = (list?: PersonItem[]): ContactRow[] =>
  (list ?? []).map((p) => {
    const x = p as unknown as Record<string, string | undefined>;
    return {
      name: x.name ?? x.fullName ?? "",
      relationship: x.relationship ?? x.relation ?? "",
      mobile: x.mobile ?? x.phone ?? "",
    };
  });

// Converts a table row into the data shape used by the Edit Resident modal
const toEditableResident = (r: ResidentRecord): EditableResident => ({
  id: r.id,
  tower: r.tower,
  floor: r.floor,
  unit: r.unit,
  fullName: r.name,
  mobile: r.mobile,
  email: r.email ?? "",
  residentType: r.type === "Owned" ? "Owner" : "Tenant",
  family: toContactRows(r.family),
  emergencyContacts: toContactRows(r.emergencyContacts),
});

// Applies the saved Edit Resident form data on top of the table row
const applyEdit = (r: ResidentRecord, d: EditableResident): ResidentRecord => ({
  ...r,
  name: d.fullName,
  unit: d.unit,
  tower: d.tower,
  floor: d.floor,
  mobile: d.mobile,
  email: d.email,
  type: d.residentType === "Owner" ? "Owned" : "Tenant",
  familyMembers: d.family.length || r.familyMembers,
  // Adjust this mapping if PersonItem has different field names
  family: d.family.length ? (d.family as unknown as PersonItem[]) : r.family,
  emergencyContacts: d.emergencyContacts.length
    ? (d.emergencyContacts as unknown as PersonItem[])
    : r.emergencyContacts,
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

function StatusBadge({ status }: { status: ResidentRecord["status"] }) {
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

function TypeBadge({ type }: { type: ResidentRecord["type"] }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        type === "Owned" ? "bg-blue-50 text-blue-600" : "bg-fuchsia-50 text-fuchsia-600"
      }`}
    >
      {type}
    </span>
  );
}

// Resident photo, or initials when there is no photo
function Avatar({ name, photo }: { name: string; photo?: string }) {
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo} alt="" className="h-7 w-7 shrink-0 rounded-md object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6C63FF]/20 text-[10px] font-bold text-[#A29CFF]"
    >
      {initials(name)}
    </span>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_HEIGHT = 118; // three items
const MENU_WIDTH = 176; // same as w-44

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white";

function ActionMenu({
  menu, onView, onEdit, onManageFamily, onClose,
}: {
  menu: MenuState;
  onView: () => void;
  onEdit: () => void;
  onManageFamily: () => void;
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
        <button type="button" onClick={onManageFamily} className={MENU_ITEM}>
          <UserRoundCog className="h-3.5 w-3.5" /> Manage Family
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Residents tab ---------- */

export default function SocietyResidents({
  tabs,
  activeTab,
  onTabChange,
  records = INITIAL_RECORDS,
  onExport,
  onAdd,
  onView,
  onEdit,
  onManageFamily,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  records?: ResidentRecord[];
  onExport?: () => void;
  onAdd?: () => void;
  onView?: (row: ResidentRecord) => void;
  onEdit?: (row: ResidentRecord) => void;
  onManageFamily?: (row: ResidentRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ResidentFilterValues>(EMPTY_RESIDENT_FILTERS); // applied filters
  const [filterOpen, setFilterOpen] = useState(false); // Filter modal
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [addOpen, setAddOpen] = useState(false); // Add Resident drawer
  const [viewOpen, setViewOpen] = useState(false); // View Details modal
  const [viewRow, setViewRow] = useState<ResidentRecord | null>(null); // row shown in the modal
  const [editRow, setEditRow] = useState<ResidentRecord | null>(null); // row being edited
  const [edited, setEdited] = useState<Record<number, ResidentRecord>>({}); // saved changes by id
  const [familyOpen, setFamilyOpen] = useState(false); // NEW: Family Members modal

  // Saved changes replace the old row
  const allRecords = records.map((r) => edited[r.id] ?? r);

  // Number of filters currently applied (shown on the Filter button)
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // Search by name, mobile number or unit number, then apply the Filter modal values
  const q = query.trim().toLowerCase();
  const compact = (v: string) => v.toLowerCase().replace(/\s/g, ""); // ignore spaces
  const list = allRecords.filter(
    (r) =>
      (!q || [r.name, r.mobile, r.unit].some((v) => compact(v).includes(compact(q)))) &&
      (!filters.tower || r.tower === filters.tower) &&
      (!filters.floor || r.floor === filters.floor) &&
      // Filter modal uses "Owner", table rows use "Owned"
      (!filters.residentType || r.type === (filters.residentType === "Owner" ? "Owned" : "Tenant")) &&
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
    const top =
      r.bottom + MENU_HEIGHT + 6 > window.innerHeight ? r.top - MENU_HEIGHT - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - MENU_WIDTH) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: ResidentRecord) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  // View Details: open the details modal for the selected row, then run the page callback
  const handleView = () => {
    if (menuRow) {
      setViewRow(menuRow);
      setViewOpen(true);
    }
    runAction(onView);
  };

  // Edit Ownership (menu): open the Edit Resident modal, then run the page callback
  const handleEdit = () =>
    runAction((row) => {
      setEditRow(row);
      onEdit?.(row);
    });

  // NEW: Manage Family (menu): open the Family Members modal, then run the page callback
  const handleManageFamily = () =>
    runAction((row) => {
      setFamilyOpen(true);
      onManageFamily?.(row);
    });

  // Edit Resident button inside the modal: close the modal, open the edit modal and run the page callback
  const handleEditFromModal = () => {
    setViewOpen(false);
    if (viewRow) {
      setEditRow(viewRow);
      onEdit?.(viewRow);
    }
  };

  // Save from the Edit Resident modal
  const handleSaveEdit = (data: EditableResident) => {
    // TODO: save to API here
    const base = allRecords.find((r) => r.id === data.id);
    if (!base) return;
    const next = applyEdit(base, data);
    setEdited((prev) => ({ ...prev, [data.id]: next }));
    setViewRow((prev) => (prev && prev.id === data.id ? next : prev));
  };

  // Apply Filters (or Reset Filters) from the Filter modal
  const handleApplyFilters = (data: ResidentFilterValues) => {
    setFilters(data);
    setPage(1);
  };

  const actionButton = (r: ResidentRecord) => (
    <button
      type="button"
      onClick={(e) => openMenu(r.id, e.currentTarget)}
      aria-label={`Actions for ${r.name}`}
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
          <h1 className="text-xl font-bold sm:text-2xl">Residents</h1>
          <p className="text-xs text-slate-400">
            Manage resident profiles, household members, and emergency contact information linked to society units.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAddOpen(true);
              onAdd?.();
            }}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Resident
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
          <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 sm:self-start">● Active</span>
        </div>
        <div className="flex flex-col gap-3 border-t border-[#272D39] bg-white/2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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
        <h2 className="text-sm font-semibold">All Residents Records</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Search, view, and manage resident profiles associated with society units.
        </p>
      </motion.div>

      {/* Search and filter button */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Resident Name Mobile Number or Unit Number.."
            aria-label="Search resident records"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        {/* Opens the Filter modal. The badge shows how many filters are applied */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label="Open filters"
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] bg-[#10131A] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filter
          {activeFilterCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6C63FF] px-1 text-[9px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No resident records found</div>
      ) : (
        <motion.div {...reveal} viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c, i) => (
                    <th key={c} className={`whitespace-nowrap px-3 py-3 font-semibold ${i === 0 ? "text-left" : ""}`}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="whitespace-nowrap px-3 py-2.5 text-left">
                      <span className="flex items-center gap-2">
                        <Avatar name={r.name} photo={r.photo} /> {r.name}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2">{r.unit}</td>
                    <td className="whitespace-nowrap px-2">{r.tower}</td>
                    <td className="px-2"><TypeBadge type={r.type} /></td>
                    <td className="whitespace-nowrap px-2">{r.mobile}</td>
                    <td className="px-2">{twoDigits(r.familyMembers)}</td>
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
                  <Avatar name={r.name} photo={r.photo} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold">{r.name}</h3>
                    <p className="text-[10px] text-slate-400">{r.unit} · {r.tower}</p>
                  </div>
                  <StatusBadge status={r.status} />
                  {actionButton(r)}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#272D39] pt-3 text-[11px] min-[360px]:grid-cols-2">
                  <p><span className="text-slate-400">Type: </span><TypeBadge type={r.type} /></p>
                  <p><span className="text-slate-400">Family: </span>{twoDigits(r.familyMembers)}</p>
                  <p><span className="text-slate-400">Mobile: </span>{r.mobile}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start + 1}-{start + rows.length} of {list.length} residents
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

      {/* Add resident drawer */}
      {addOpen && <AddSocietyResidentModal open={addOpen} onClose={() => setAddOpen(false)} />}

      {/* View resident details modal */}
      {viewOpen && (
        <ViewResidentDetailsModal
          open={viewOpen}
          onClose={() => setViewOpen(false)}
          resident={viewRow ? toResidentDetails(viewRow) : undefined}
          onEdit={handleEditFromModal}
        />
      )}

      {/* Edit resident modal */}
      <EditSocietyResidentModal
        resident={editRow ? toEditableResident(editRow) : null}
        onClose={() => setEditRow(null)}
        onSave={handleSaveEdit}
      />

      {/* Filter modal */}
      <FilterResidentModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={handleApplyFilters}
        towers={TOWERS}
        floors={FLOORS}
      />

      {/* NEW: Family Members modal (opens from the "Manage Family" menu item) */}
      <FamilyMembersModal
        open={familyOpen}
        onClose={() => setFamilyOpen(false)}
        onAdd={() => console.log("open add member form")}
        onEdit={(m) => console.log("edit", m)}
        onDelete={(m) => console.log("deleted", m)}
      />

      {/* Three dot menu */}
      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          onView={handleView}
          onEdit={handleEdit}
          onManageFamily={handleManageFamily} // NEW: was runAction(onManageFamily)
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}