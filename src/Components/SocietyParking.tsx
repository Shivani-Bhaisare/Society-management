// File: SocietyParking.tsx
"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  ArrowLeftRight, Building2, Car, ChevronLeft, ChevronRight,
  CircleCheck, ClipboardCheck, Eye, House, MapPin, MoreVertical, Pencil, Plus, Search,
  SlidersHorizontal, Upload,
} from "lucide-react";
import FilterParkingModal from "./FilterParkingModal";
import AddParkingSlotModal from "./AddParkingSlotModal";
import ViewParkingDetailsModal from "./ViewParkingDetailsModal";
import EditParkingSlotModal from "./EditParkingSlotModal";
import ParkingAllocationDetailsModal from "./ParkingAllocationDetailsModal";
import ChangeParkingAllocationModal from "./ChangeParkingAllocationModal";
import VehicleDetailsModal from "./VehicleDetailsModal";
// Unit Details popup (same file that the Units tab uses)
import ViewUnitDetailsModal, { type UnitViewData } from "@/Components/ViewUnitDetailsModal";
// Resident Details popup (same file that the Residents tab uses)
import ViewResidentDetailsModal, {
  EMPTY_RESIDENT,
  type ResidentDetails,
} from "./ViewResidentDetailsModal";

/* ---------- Types ---------- */

export type ParkingRecord = {
  id: number; // unique row key
  slot: string; // parking slot number, e.g. "P- 001"
  parkingType: "Four Wheeler" | "Two Wheeler";
  area: string; // parking area / location
  tower: string;
  floor: string; // not a table column, used for filtering
  unit?: string; // allocated unit, empty when not allocated
  vehicle?: string; // linked vehicle number, empty when not linked
  status: "Allocated" | "Available";
};

// Filters saved by the Filter Parking modal (type is taken from the modal itself)
type ParkingFilters = ComponentProps<typeof FilterParkingModal>["initial"];

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_RECORDS: ParkingRecord[] = [
  { id: 1, slot: "P- 001", parkingType: "Four Wheeler", area: "Basement 1", tower: "Tower A", floor: "Ground Floor", unit: "A-001", vehicle: "MP-04-SG-4486", status: "Allocated" },
  { id: 2, slot: "P- 002", parkingType: "Two Wheeler", area: "Basement 1", tower: "Tower A", floor: "Ground Floor", unit: "A-001", vehicle: "MP-04-SG-4486", status: "Allocated" },
  { id: 3, slot: "P- 003", parkingType: "Four Wheeler", area: "Basement 2", tower: "Tower B", floor: "First Floor", unit: "A-001", vehicle: "MP-04-SG-4486", status: "Allocated" },
  { id: 4, slot: "P- 004", parkingType: "Two Wheeler", area: "Basement 2", tower: "Tower B", floor: "First Floor", status: "Available" },
  { id: 5, slot: "P- 005", parkingType: "Four Wheeler", area: "Basement 1", tower: "Tower A", floor: "Ground Floor", status: "Available" },
];

// Unit info that the parking row does not have (key = unit number, replace with API data later)
// "id" is the unit id from the Units table, so the owner / tenant / resident rows of the modal are found
type UnitInfo = Pick<UnitViewData, "id" | "flatType" | "carpetArea" | "builtUpArea" | "ownership" | "status">;

const UNIT_DETAILS: Record<string, UnitInfo> = {
  "A-001": { id: 2, flatType: "3 BHK", carpetArea: 1150, builtUpArea: 1050, ownership: "Rented", status: "Occupied" },
};

// Shown when a unit has no entry in UNIT_DETAILS
const EMPTY_UNIT_INFO: Omit<UnitInfo, "id"> = { flatType: "", carpetArea: 0, builtUpArea: 0, ownership: "", status: "Occupied" };

// Resident info that the parking row does not have (key = unit number, replace with API data later)
type ResidentInfo = Pick<
  ResidentDetails,
  | "fullName" | "mobile" | "email" | "residentType" | "status" | "flatType"
  | "familyMembers" | "emergencyContacts" | "ownershipType" | "owners"
>;

const RESIDENT_DETAILS: Record<string, ResidentInfo> = {
  "A-001": {
    fullName: "Amit Sharma",
    mobile: "+91 8717895868",
    email: "amit.sharma@example.com",
    residentType: "Owner",
    status: "Active",
    flatType: "2 BHK",
    familyMembers: [{ name: "Neha Sharma", relationship: "Spouse", mobile: "+91 9876543210" }],
    emergencyContacts: [{ name: "Rohan Sharma", relationship: "Brother", mobile: "+91 9123456780" }],
    ownershipType: "Owned",
    owners: "Amit Sharma",
  },
};

// Pagination numbers shown in the design (used only with the sample data)
const SAMPLE_TOTAL_RECORDS = 1842;
const SAMPLE_TOTAL_PAGES = 74;

const STATS = [
  { label: "Total Parking Slots", value: "06", sub: "Total registered parking spaces", icon: Car, color: "#3B82F6" },
  { label: "Allocated Slots", value: "08", sub: "Parking spaces assigned to units", icon: ClipboardCheck, color: "#A855F7" },
  { label: "Available Slots", value: "10", sub: "Parking spaces not currently allocated", icon: CircleCheck, color: "#10B981" },
  { label: "Units with Parking", value: "05", sub: "Units with at least one active parking allocation", icon: House, color: "#F97316" },
];

const COLUMNS = [
  "Parking Slot", "Parking Type", "Parking Area / Location", "Tower / Block",
  "Allocated Unit", "Linked Vehicle", "Status", "Action",
];

const PAGE_SIZE = 8;

// Record fields that the Filter modal can narrow down
const FILTER_KEYS = ["tower", "floor", "status", "parkingType", "area"] as const;

/* ---------- Helpers ---------- */

// First page, last page and nearby pages, with a gap marker in between
const pageList = (current: number, total: number): (number | string)[] => {
  const near = (n: number) =>
    current <= 3 ? n <= 5 : current >= total - 2 ? n >= total - 4 : Math.abs(n - current) <= 1;

  return Array.from({ length: total }, (_, i) => i + 1)
    .filter((n) => n === 1 || n === total || near(n))
    .flatMap((n, i, arr) => (i > 0 && n - arr[i - 1] > 1 ? ["gap-" + n, n] : [n]));
};

// Selected values of one filter (a text or a list of texts). "All ..." means no filter
const filterValues = (filters: unknown, key: string): string[] => {
  const v = (filters as Record<string, unknown> | null | undefined)?.[key];
  return (Array.isArray(v) ? v : [v]).filter(
    (x): x is string => typeof x === "string" && x !== "" && !/^all(\s|$)/i.test(x),
  );
};

// A row passes when every active filter matches
const matchesFilters = (r: ParkingRecord, filters: unknown) =>
  FILTER_KEYS.every((k) => {
    const wanted = filterValues(filters, k);
    return wanted.length === 0 || wanted.includes(r[k]);
  });

// Build the data of the Unit Details modal from a parking row (null when no unit is allocated)
const toUnitData = (r: ParkingRecord | null): UnitViewData | null => {
  if (!r || !r.unit) return null;
  // Unit not in the sample list: negative id, so no owner / tenant rows are shown
  const info: UnitInfo = UNIT_DETAILS[r.unit] ?? { id: -r.id, ...EMPTY_UNIT_INFO };
  return {
    number: r.unit,
    tower: r.tower,
    floor: r.floor,
    ...info,
  };
};

// Build the data of the Resident Details modal from a parking row
const toResidentData = (r: ParkingRecord | null): ResidentDetails => {
  if (!r || !r.unit) return EMPTY_RESIDENT;
  const info: Partial<ResidentInfo> = RESIDENT_DETAILS[r.unit] ?? {};
  return {
    ...EMPTY_RESIDENT,
    ...info,
    unit: r.unit,
    tower: r.tower,
  };
};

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

function StatusBadge({ status }: { status: ParkingRecord["status"] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
        status === "Allocated" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

// Parking slot icon box and slot number
function SlotCell({ slot }: { slot: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-amber-500"
      >
        <Car className="h-3.5 w-3.5" />
      </span>
      <span className="whitespace-nowrap text-amber-500">{slot}</span>
    </span>
  );
}

/* ---------- Three dot menu ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_HEIGHT = 154; // four items
const MENU_WIDTH = 176; // same as w-44

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white";

function ActionMenu({
  menu, onView, onEdit, onViewAllocated, onChangeAllocated, onClose,
}: {
  menu: MenuState;
  onView: () => void;
  onEdit: () => void;
  onViewAllocated: () => void;
  onChangeAllocated: () => void;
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
          <Pencil className="h-3.5 w-3.5" /> Edit Parking Slot
        </button>
        <button type="button" onClick={onViewAllocated} className={MENU_ITEM}>
          <House className="h-3.5 w-3.5" /> View Allocated
        </button>
        <button type="button" onClick={onChangeAllocated} className={MENU_ITEM}>
          <ArrowLeftRight className="h-3.5 w-3.5" /> Change Allocated
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Parking tab ---------- */

export default function SocietyParking({
  tabs,
  activeTab,
  onTabChange,
  records = INITIAL_RECORDS,
  onExport,
  onAdd,
  onView,
  onEdit,
  onViewAllocated,
  onChangeAllocated,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  records?: ParkingRecord[];
  onExport?: () => void;
  onAdd?: () => void;
  onEditProfile?: () => void; // not used any more, kept so the page can still pass it
  onView?: (row: ParkingRecord) => void;
  onEdit?: (row: ParkingRecord) => void;
  onViewAllocated?: (row: ParkingRecord) => void;
  onChangeAllocated?: (row: ParkingRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [filterOpen, setFilterOpen] = useState(false); // Filter Parking modal
  const [filters, setFilters] = useState<ParkingFilters>({} as ParkingFilters); // saved modal filters
  const [addOpen, setAddOpen] = useState(false); // Add Parking Slot drawer
  const [viewRow, setViewRow] = useState<ParkingRecord | null>(null); // row shown in the View Details modal
  const [editRow, setEditRow] = useState<ParkingRecord | null>(null); // row shown in the Edit Parking Slot drawer
  const [allocRow, setAllocRow] = useState<ParkingRecord | null>(null); // row shown in the Parking Allocation Details modal
  const [changeRow, setChangeRow] = useState<ParkingRecord | null>(null); // row shown in the Change Parking Allocation modal
  const [vehicleRow, setVehicleRow] = useState<ParkingRecord | null>(null); // row shown in the Vehicle Details modal
  const [unitRow, setUnitRow] = useState<ParkingRecord | null>(null); // row shown in the Unit Details modal
  const [residentRow, setResidentRow] = useState<ParkingRecord | null>(null); // row shown in the Resident Details modal

  // Number of filters chosen in the modal (shown on the Filters button)
  const filterCount = FILTER_KEYS.filter((k) => filterValues(filters, k).length > 0).length;

  // Search by slot number, unit number or vehicle number, then apply the modal filters
  const q = query.trim().toLowerCase();
  const compact = (v: string) => v.toLowerCase().replace(/\s/g, ""); // ignore spaces
  const list = records.filter(
    (r) =>
      (!q || [r.slot, r.unit ?? "", r.vehicle ?? ""].some((v) => compact(v).includes(compact(q)))) &&
      matchesFilters(r, filters),
  );

  // Pagination. The unfiltered sample data shows the same numbers as the design
  const isDesignPreview = records === INITIAL_RECORDS && !q && !filterCount;
  const totalRecords = isDesignPreview ? SAMPLE_TOTAL_RECORDS : list.length;
  const totalPages = isDesignPreview ? SAMPLE_TOTAL_PAGES : Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = isDesignPreview ? list : list.slice(start, start + PAGE_SIZE);
  const end = isDesignPreview ? Math.min(start + PAGE_SIZE, totalRecords) : start + rows.length;
  const pages = pageList(current, totalPages);

  const menuRow = records.find((r) => r.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const top =
      r.bottom + MENU_HEIGHT + 6 > window.innerHeight ? r.top - MENU_HEIGHT - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - MENU_WIDTH) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: ParkingRecord) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  // View Details: open the details modal for the selected row, then run the page callback
  const handleView = () => {
    if (menuRow) setViewRow(menuRow);
    runAction(onView);
  };

  // Edit Parking Slot (three dot menu): open the edit drawer for the selected row, then run the page callback
  const handleEdit = () => {
    if (menuRow) setEditRow(menuRow);
    runAction(onEdit);
  };

  // Edit Parking Slot button inside the details modal: close the modal, open the edit drawer, then run the page callback
  const handleEditFromModal = (row: ParkingRecord) => {
    setViewRow(null);
    setEditRow(row);
    onEdit?.(row);
  };

  // View Allocated (three dot menu): open the allocation details modal for the selected row, then run the page callback
  const handleViewAllocated = () => {
    if (menuRow) setAllocRow(menuRow);
    runAction(onViewAllocated);
  };

  // Change Allocated (three dot menu): open the change allocation modal for the selected row, then run the page callback
  const handleChangeAllocated = () => {
    if (menuRow) setChangeRow(menuRow);
    runAction(onChangeAllocated);
  };

  // Change Allocated button inside the allocation details modal: close that modal, open the change allocation modal
  const handleChangeAllocatedFromModal = (row: ParkingRecord) => {
    setAllocRow(null);
    setChangeRow(row);
    onChangeAllocated?.(row);
  };

  // View Vehicle Details link inside the details / allocation modals: close that modal, open the vehicle modal
  const handleViewVehicle = (row: ParkingRecord) => {
    setViewRow(null);
    setAllocRow(null);
    setVehicleRow(row);
  };

  // View Unit Details link inside the details / allocation / resident modals: close that modal, open the unit modal
  const handleViewUnit = (row: ParkingRecord) => {
    setViewRow(null);
    setAllocRow(null);
    setResidentRow(null);
    setUnitRow(row);
  };

  // View Residents Details link inside the details / allocation modals: close that modal, open the resident modal
  const handleViewResident = (row: ParkingRecord) => {
    setViewRow(null);
    setAllocRow(null);
    setResidentRow(row);
  };

  const actionButton = (r: ParkingRecord) => (
    <button
      type="button"
      onClick={(e) => openMenu(r.id, e.currentTarget)}
      aria-label={`Actions for ${r.slot}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  const pageButton =
    "inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md px-2 text-[11px] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Header */}
      <motion.div {...reveal} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Parking</h1>
          <p className="text-xs text-slate-400">
            Manage society parking spaces, track slot availability, and manage parking allocations linked to residential units.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={onExport} className={OUTLINE_BTN}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
          <button
            type="button"
            onClick={() => {
              setAddOpen(true);
              onAdd?.();
            }}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Add Parking Slots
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
        <h2 className="text-sm font-semibold">All Parking Slots</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          View and manage registered parking spaces across your society.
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
            placeholder="Search by Parking Slots Number Unit Number"
            aria-label="Search parking slots"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>

        <div className="flex shrink-0 gap-2">
          {/* Opens the Filter Parking modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-label="Open filters"
            className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
            {filterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6C63FF] px-1 text-[9px] font-semibold text-white">
                {filterCount}
              </span>
            )}
          </button>
        </div>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No parking slots found</div>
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
                      <SlotCell slot={r.slot} />
                    </td>
                    <td className="whitespace-nowrap px-2">{r.parkingType}</td>
                    <td className="whitespace-nowrap px-2">{r.area}</td>
                    <td className="whitespace-nowrap px-2">{r.tower}</td>
                    <td className="whitespace-nowrap px-2">{r.unit || "----"}</td>
                    <td className="whitespace-nowrap px-2">{r.vehicle || "Not Linked"}</td>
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
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-amber-500"
                  >
                    <Car className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold text-amber-500">{r.slot}</h3>
                    <p className="text-[10px] text-slate-400">{r.parkingType} · {r.tower}</p>
                  </div>
                  <StatusBadge status={r.status} />
                  {actionButton(r)}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#272D39] pt-3 text-[11px] min-[360px]:grid-cols-2">
                  <p><span className="text-slate-400">Area: </span>{r.area}</p>
                  <p><span className="text-slate-400">Unit: </span>{r.unit || "----"}</p>
                  <p className="min-[360px]:col-span-2">
                    <span className="text-slate-400">Vehicle: </span>{r.vehicle || "Not Linked"}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <p className="text-[11px] text-slate-400">
              Showing <b className="text-slate-200">{start + 1}–{end}</b> of{" "}
              <b className="text-slate-200">{totalRecords.toLocaleString("en-US")}</b> parking slots
            </p>
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
              <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)} className={`${pageButton} bg-white text-slate-700`}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {pages.map((n) =>
                typeof n === "number" ? (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === current ? "page" : undefined}
                    onClick={() => setPage(n)}
                    className={`${pageButton} ${n === current ? "bg-[#155DFC] text-white" : "text-slate-400 hover:bg-white/5"}`}
                  >
                    {n}
                  </button>
                ) : (
                  <span key={n} className="px-1 text-[11px] text-slate-500">…</span>
                ),
              )}
              <button type="button" aria-label="Next page" disabled={current === totalPages} onClick={() => setPage(current + 1)} className={`${pageButton} bg-white text-slate-700`}>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </nav>
          </div>
        </motion.div>
      )}

      {/* Add parking slot drawer */}
      <AddParkingSlotModal open={addOpen} onClose={() => setAddOpen(false)} />

      {/* View parking slot details modal */}
      <ViewParkingDetailsModal
        record={viewRow}
        onClose={() => setViewRow(null)}
        onEdit={handleEditFromModal}
        onViewUnit={handleViewUnit}
        onViewResident={handleViewResident}
        onViewVehicle={handleViewVehicle}
      />

      {/* Edit parking slot drawer */}
      <EditParkingSlotModal record={editRow} onClose={() => setEditRow(null)} />

      {/* Parking allocation details modal */}
      <ParkingAllocationDetailsModal
        record={allocRow}
        onClose={() => setAllocRow(null)}
        onChangeAllocated={handleChangeAllocatedFromModal}
        onViewUnit={handleViewUnit}
        onViewResident={handleViewResident}
        onViewVehicle={handleViewVehicle}
      />

      {/* Change parking allocation modal */}
      <ChangeParkingAllocationModal record={changeRow} onClose={() => setChangeRow(null)} />

      {/* Vehicle details modal */}
      <VehicleDetailsModal record={vehicleRow} onClose={() => setVehicleRow(null)} />

      {/* Unit details modal */}
      <ViewUnitDetailsModal unit={toUnitData(unitRow)} onClose={() => setUnitRow(null)} />

      {/* Resident details modal (its "View Unit Details" link opens the unit modal) */}
      {residentRow && (
        <ViewResidentDetailsModal
          open
          onClose={() => setResidentRow(null)}
          resident={toResidentData(residentRow)}
          onViewUnit={() => handleViewUnit(residentRow)}
        />
      )}

      {/* Filter parking modal */}
      <FilterParkingModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />

      {/* Three dot menu */}
      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          onView={handleView}
          onEdit={handleEdit}
          onViewAllocated={handleViewAllocated}
          onChangeAllocated={handleChangeAllocated}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}