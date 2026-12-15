"use client";

import { useEffect, useMemo, useState } from "react";
// ADDED: Next.js image component for the activity avatars
import Image from "next/image";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  Users,
  Home,
  KeyRound,
  UserCheck,
  Clock,
  LogOut,
  Search,
  SlidersHorizontal,
  Plus,
  Upload,
  MoreVertical,
  Car,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  User,
  Pencil,
  // CHANGED: CreditCard and DoorOpen imports removed (View Payment and Move Out are gone)
  Archive,
  X,
} from "lucide-react";
import { Card, Progress, Badge, LinkBtn } from "@/Components/ui";
// ADDED: Add New Resident drawer
import AddNewResidentModal, {
  type NewResidentPayload,
} from "@/Components/AddNewResidentModal";
// ADDED: Filter Resident modal
import FilterResidentModal, {
  EMPTY_RESIDENT_FILTERS,
  type ResidentFilterValues,
} from "@/Components/FilterResident";
// ADDED: View Profile popup (opens from the "View Profile" action)
import ViewResidentProfileModal from "@/Components/ViewResidentProfileModal";
// ADDED: Archive Resident confirmation popup (opens from the "Archive" action)
import ArchiveResidentModal from "@/Components/ArchiveResidentModal";

/* ---------- Animation (same as dashboard) ---------- */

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

const PAGE_SIZE = 10; // 10 residents per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type ResidentType = "Owner" | "Tenant" | "Co-Owner" | "Family Member";
type Verification = "Verified" | "Pending" | "Rejected";
type Status = "Active" | "Pending" | "Blocked";

type Resident = {
  id: number;
  name: string;
  sub: string;
  unit: string;
  tower: string;
  type: ResidentType;
  phone: string;
  email: string;
  family: number;
  vehicles: number;
  verification: Verification;
  status: Status;
  lastActivity: string;
};

// One parking slot allocated to a resident
type ParkingSlot = {
  slot: string; // parking slot number, e.g. "P- 001"
  parkingType: "Four Wheeler" | "Two Wheeler";
  area: string; // parking area / location
  vehicle: string; // linked vehicle number
};

/* ---------- Data (replace with API data later) ---------- */

const residents: Resident[] = [
  {
    id: 1,
    name: "Priya Sharma",
    sub: "Owner • RES-1284",
    unit: "A-1245",
    tower: "Tower A • 12th",
    type: "Owner",
    phone: "+91 8789598980",
    email: "priya.sharma@email.com",
    family: 4,
    vehicles: 2,
    verification: "Verified",
    status: "Active",
    lastActivity: "2 hours ago",
  },
  {
    id: 2,
    name: "Aarav Mehta",
    sub: "Tenant • RES-1285",
    unit: "A-1245",
    tower: "Tower A • 12th",
    type: "Tenant",
    phone: "+91 8789598980",
    email: "priya.sharma@email.com",
    family: 6,
    vehicles: 6,
    verification: "Pending",
    status: "Pending",
    lastActivity: "2 hours ago",
  },
  {
    id: 3,
    name: "Roshan Verma",
    sub: "Owner • RES-1286",
    unit: "A-1245",
    tower: "Tower A • 12th",
    type: "Co-Owner",
    phone: "+91 8789598980",
    email: "priya.sharma@email.com",
    family: 3,
    vehicles: 9,
    verification: "Rejected",
    status: "Blocked",
    lastActivity: "2 hours ago",
  },
  {
    id: 4,
    name: "Vikram Patel",
    sub: "Owner • RES-1287",
    unit: "A-1245",
    tower: "Tower A • 12th",
    type: "Family Member",
    phone: "+91 8789598980",
    email: "priya.sharma@email.com",
    family: 8,
    vehicles: 6,
    verification: "Verified",
    status: "Active",
    lastActivity: "2 hours ago",
  },
  {
    id: 5,
    name: "Ananya Singh",
    sub: "Owner • RES-1288",
    unit: "A-1245",
    tower: "Tower A • 12th",
    type: "Owner",
    phone: "+91 8789598980",
    email: "priya.sharma@email.com",
    family: 2,
    vehicles: 2,
    verification: "Verified",
    status: "Active",
    lastActivity: "2 hours ago",
  },
];

// Parking slots by resident id (sample data, replace with API data later)
const parkingByResident: Record<number, ParkingSlot[]> = {
  1: [
    {
      slot: "P- 001",
      parkingType: "Four Wheeler",
      area: "Basement 1",
      vehicle: "MP-04-SG-4486",
    },
    {
      slot: "P- 002",
      parkingType: "Two Wheeler",
      area: "Basement 1",
      vehicle: "MP-04-AB-1234",
    },
  ],
  2: [
    {
      slot: "P- 003",
      parkingType: "Four Wheeler",
      area: "Basement 2",
      vehicle: "MP-04-SG-4486",
    },
  ],
  4: [
    {
      slot: "P- 005",
      parkingType: "Four Wheeler",
      area: "Basement 1",
      vehicle: "MP-04-CD-5678",
    },
  ],
  5: [
    {
      slot: "P- 006",
      parkingType: "Four Wheeler",
      area: "Basement 2",
      vehicle: "MP-04-EF-9012",
    },
    {
      slot: "P- 007",
      parkingType: "Two Wheeler",
      area: "Basement 2",
      vehicle: "MP-04-GH-3456",
    },
  ],
};

// Stat cards (same card design as the dashboard)
const stats = [
  {
    label: "Total Residents",
    value: "2,469",
    sub: "+25 This Month",
    subC: "text-emerald-400",
    icon: Users,
    c: "#6C63FF",
  },
  {
    label: "Owners",
    value: "1,469",
    sub: "60.1% Of Residents",
    subC: "text-emerald-400",
    icon: Home,
    c: "#3B82F6",
  },
  {
    label: "Tenants",
    value: "869",
    sub: "40.5% Of Residents",
    subC: "text-emerald-400",
    icon: KeyRound,
    c: "#00C2B8",
  },
  {
    label: "Active Residents",
    value: "1,869",
    sub: "95.5% Active",
    subC: "text-emerald-400",
    icon: UserCheck,
    c: "#10B981",
  },
  {
    label: "Pending Verify",
    value: "469",
    sub: "Needs Attention",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Moved Out",
    value: "69",
    sub: "This Month",
    subC: "text-slate-400",
    icon: LogOut,
    c: "#94A3B8",
  },
];

// Data health bars (label, value, color)
const dataHealth = [
  ["Profile Completion", 94, "#00C2B8"],
  ["Verified Residents", 90, "#00C2B8"],
  ["Missing Documents", 24, "#00C2B8"],
  ["Missing Emergency contact", 14, "#00C2B8"],
] as const;

// CHANGED: each activity now has a profile image from the public folder (img21 - img24)
const recentActivity = [
  {
    name: "Priya Sharma",
    text: "Update Mobile Number",
    time: "5 min Ago",
    img: "/img16.png",
  },
  {
    name: "Aarav Mehta",
    text: "Added New Vehicle",
    time: "5 min Ago",
    img: "/img22.jpg",
  },
  {
    name: "Neha Kapoor",
    text: "Resident Verification Completed",
    time: "5 min Ago",
    img: "/img14.png",
  },
  {
    name: "Rohan Verma",
    text: "Moved Into Tower C",
    time: "1 Hour Ago",
    img: "/img24.jpg",
  },
];

/* ---------- Badge tones (same Badge component) ---------- */

const typeTone: Record<ResidentType, "blue" | "orange" | "purple" | "gray"> = {
  Owner: "blue",
  Tenant: "orange",
  "Co-Owner": "purple",
  "Family Member": "gray",
};

const verificationTone: Record<Verification, "green" | "orange" | "red"> = {
  Verified: "green",
  Pending: "orange",
  Rejected: "red",
};

const statusTone: Record<Status, "green" | "orange" | "red"> = {
  Active: "green",
  Pending: "orange",
  Blocked: "red",
};

/* ---------- Shared styles ---------- */

// Avatar colors and initials
const avatarColors = ["#3B82F6", "#8B5CF6", "#00C2B8", "#F59E0B", "#EF4444"];
const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// CHANGED: action menu items (View Payment and Move Out removed, the last one is shown in red)
const menuItems = [
  { label: "View Profile", icon: User, danger: false },
  { label: "Edit Resident", icon: Pencil, danger: false },
  { label: "Archive", icon: Archive, danger: true },
];

// Hide the scrollbar (content still scrolls)
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Round avatar
function Avatar({ name, index = 0 }: { name: string; index?: number }) {
  const c = avatarColors[index % avatarColors.length];
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
      style={{ background: `${c}26`, color: c }}
    >
      {initials(name)}
    </span>
  );
}

/* ---------- ADDED: Edit Resident helpers ---------- */

// 1 -> "1st", 12 -> "12th" (same format as the Unit column: "Tower A • 12th")
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// Table row -> data used to pre-fill the Add / Edit Resident form
const toPayload = (r: Resident): NewResidentPayload => {
  const [tower = "", floorText = ""] = r.tower.split(" • ");
  return {
    id: r.id,
    name: r.name,
    gender: "",
    mobile: r.phone,
    email: r.email,
    occupation: "",
    tower,
    floor: floorText.replace(/\D/g, ""),
    unit: r.unit,
    moveIn: "",
    possession: "",
    type: r.type,
    household: String(r.family),
    emergencyName: "",
    emergencyPhone: "",
    // Allocated parking slots become the vehicle rows
    vehicles: (parkingByResident[r.id] ?? []).map((s) => ({
      registration: s.vehicle,
      model: "",
      parkingSlot: s.slot,
    })),
  };
};

/* ---------- Parking modal ---------- */

// Shows the parking slots and linked vehicles of one resident
function ParkingModal({
  resident,
  slots,
  onClose,
}: {
  resident: Resident;
  slots: ParkingSlot[];
  onClose: () => void;
}) {
  // Lock the page scroll behind the modal + close on Esc
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    // Dark backdrop with the modal centered on screen. Click outside closes it
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full width on mobile, max-w-md from sm screens */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Car className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white">Parking Details</h2>
              <p className="truncate text-[10px] text-slate-400">
                {resident.name} • {resident.unit}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: scrolls without a visible scrollbar */}
        <div
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3.5">
            <p className="mb-3 text-[11px] text-slate-400">
              Total allocated slots:{" "}
              <b className="text-slate-200">{slots.length}</b>
            </p>

            {slots.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No parking allocated
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {slots.map((s) => (
                  <div
                    key={s.slot}
                    className="rounded-lg border border-[#272D39] bg-white/3 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-amber-500">
                          <Car className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate text-xs font-semibold text-amber-500">
                          {s.slot}
                        </span>
                      </span>
                      <Badge tone="green">Allocated</Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#272D39] pt-3 text-[11px] min-[360px]:grid-cols-2">
                      <p>
                        <span className="text-slate-400">Type: </span>
                        {s.parkingType}
                      </p>
                      <p>
                        <span className="text-slate-400">Area: </span>
                        {s.area}
                      </p>
                      <p className="min-[360px]:col-span-2">
                        <span className="text-slate-400">Vehicle: </span>
                        {s.vehicle}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="h-3" />
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5 max-sm:flex-1"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

/* ---------- Page ---------- */

export default function ResidentsPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [parkingId, setParkingId] = useState<number | null>(null); // resident shown in the Parking modal
  // ADDED: resident shown in the View Profile popup (null = popup closed)
  const [viewing, setViewing] = useState<Resident | null>(null);
  // ADDED: Add New Resident drawer open / closed
  const [adding, setAdding] = useState(false);
  // ADDED: resident rows kept in state so Edit Resident can update the table
  const [rows, setRows] = useState<Resident[]>(residents);
  // ADDED: resident shown in the Edit Resident form (null = form closed)
  const [editing, setEditing] = useState<Resident | null>(null);
  // ADDED: resident shown in the Archive popup (null = popup closed)
  const [archiving, setArchiving] = useState<Resident | null>(null);
  // ADDED: Filter modal open / closed + the filters currently applied
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] =
    useState<ResidentFilterValues>(EMPTY_RESIDENT_FILTERS);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // CHANGED: search by name, unit, phone, email or resident id, then apply the Filter modal values
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const unitQ = filters.unit.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!q ||
          [r.name, r.unit, r.phone, r.email, r.sub].some((v) =>
            v.toLowerCase().includes(q),
          )) &&
        // Tower text in the table is like "Tower A • 12th"
        (!filters.tower || r.tower.startsWith(filters.tower)) &&
        (!unitQ || r.unit.toLowerCase().includes(unitQ)) &&
        (!filters.residentType || r.type === filters.residentType) &&
        (!filters.verification || r.verification === filters.verification) &&
        (!filters.status || r.status === filters.status) &&
        (!filters.family ||
          (filters.family === "Single Resident"
            ? r.family <= 1
            : r.family > 1)) &&
        (!filters.vehicles ||
          (filters.vehicles === "Has Vehicles"
            ? r.vehicles > 0
            : r.vehicles === 0)),
      // Documents filter is not applied yet because residents have no documents field
    );
  }, [query, filters, rows]);

  // ADDED: number of filters currently applied (shown on the Filters button)
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // ADDED: Apply Filters (or Reset Filters) from the Filter modal
  const handleApplyFilters = (data: ResidentFilterValues) => {
    setFilters(data);
    setPage(1); // new filters start from page 1
  };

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
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  // Resident selected for the Parking modal
  const parkingResident = rows.find((r) => r.id === parkingId) ?? null;

  // ADDED: runs when the Add New Resident form is saved
  const handleAddResident = (data: NewResidentPayload) => {
    // TODO: call the API here to save the new resident
    console.log("New resident:", data);
  };

  // ADDED: runs when the Edit Resident form is saved -> updates the row in the table
  const handleEditResident = (data: NewResidentPayload) => {
    // TODO: call the API here to update the resident
    setRows((prev) =>
      prev.map((r) =>
        r.id === data.id
          ? {
              ...r,
              name: data.name,
              phone: data.mobile,
              email: data.email,
              unit: data.unit,
              tower: `${data.tower} \u2022 ${ordinal(Number(data.floor))}`,
              type: (data.type || r.type) as ResidentType,
              // Keep the resident id part of "Owner • RES-1284" and show the new type
              sub:
                data.type && data.type !== r.type
                  ? `${data.type} \u2022 ${r.sub.split(" \u2022 ")[1] ?? ""}`
                  : r.sub,
              family: Number(data.household) || r.family,
              vehicles: data.vehicles.length,
            }
          : r,
      ),
    );
  };

  // ADDED: runs when "Archive" is confirmed -> the resident is hidden from the directory
  const handleArchiveResident = () => {
    if (!archiving) return;
    // TODO: call the API here to archive the resident
    setRows((prev) => prev.filter((r) => r.id !== archiving.id));
  };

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
    // CHANGED: menu is ~170px wide and ~110px tall (3 items); flip up if there is no room below
    const top =
      rect.bottom + 110 > window.innerHeight ? rect.top - 110 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // CHANGED: Menu item click: View Parking opens the Parking modal, View Profile opens the Profile popup, then the menu closes
  const handleMenuAction = (label: string) => {
    if (label === "View Parking" && menu) setParkingId(menu.id);
    // ADDED: "View Profile" opens the profile popup for the selected row
    if (label === "View Profile" && menu) {
      setViewing(rows.find((r) => r.id === menu.id) ?? null);
    }
    // ADDED: "Edit Resident" opens the same form as Add Resident, pre-filled with the selected row
    if (label === "Edit Resident" && menu) {
      setEditing(rows.find((r) => r.id === menu.id) ?? null);
    }
    // ADDED: "Archive" opens the confirmation popup for the selected row
    if (label === "Archive" && menu) {
      setArchiving(rows.find((r) => r.id === menu.id) ?? null);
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
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">Residents</h1>
          <p className="text-xs text-slate-400">
            Manage residents, owners, tenants, family members and their
            connected society information
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Green Valley Residency
            </span>
            <span>•</span>
            <span>1,842 registered residents</span>
          </p>
        </motion.div>

        {/* Add Resident first, then Export */}
        <motion.div variants={item} className="flex items-center gap-2">
          {/* CHANGED: button now opens the Add New Resident drawer */}
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Add Resident
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as the dashboard) */}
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

      {/* Search + filters */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1); // new search starts from page 1
            }}
            placeholder="Search by Name, Flat Number, Phone, Email, Resident ID..."
            className={`${field} pl-9`}
          />
        </div>

        {/* CHANGED: opens the Filter modal. The badge shows how many filters are applied */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          {activeFilterCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6C63FF] px-1 text-[9px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </motion.div>

      {/* Residents table (no checkboxes) */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
      >
        <Card title="Residents List" sub={`Total ${list.length} residents`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-250 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Resident</th>
                  <th className={th}>Unit</th>
                  <th className={th}>Type</th>
                  <th className={th}>Contact</th>
                  <th className={th}>Family</th>
                  <th className={th}>Vehicles</th>
                  <th className={th}>Verification</th>
                  <th className={th}>Status</th>
                  <th className={th}>Last Activity</th>
                  <th className={`${th} text-center`}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {pageRows.map((r, i) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Resident */}
                    <td className={td}>
                      <span className="flex items-center gap-2">
                        <Avatar name={r.name} index={i} />
                        <span className="leading-tight">
                          <span className="block font-medium">{r.name}</span>
                          <span className="block text-[10px] text-slate-400">
                            {r.sub}
                          </span>
                        </span>
                      </span>
                    </td>

                    {/* Unit */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block text-slate-300">{r.unit}</span>
                        <span className="block text-[10px] text-slate-400">
                          {r.tower}
                        </span>
                      </span>
                    </td>

                    {/* Type */}
                    <td className={td}>
                      <Badge tone={typeTone[r.type]}>{r.type}</Badge>
                    </td>

                    {/* Contact */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block text-slate-300">{r.phone}</span>
                        <span className="block max-w-35 break-all text-[10px] text-slate-400">
                          {r.email}
                        </span>
                      </span>
                    </td>

                    {/* Family */}
                    <td className={`${td} text-slate-300`}>
                      {r.family} Members
                    </td>

                    {/* Vehicles */}
                    <td className={`${td} text-slate-300`}>
                      <span className="flex items-center gap-1.5">
                        <Car className="h-3.5 w-3.5 text-slate-400" />
                        {r.vehicles} Vehicles
                      </span>
                    </td>

                    {/* Verification */}
                    <td className={td}>
                      <Badge tone={verificationTone[r.verification]}>
                        {r.verification}
                      </Badge>
                    </td>

                    {/* Status */}
                    <td className={td}>
                      <Badge tone={statusTone[r.status]}>{r.status}</Badge>
                    </td>

                    {/* Last activity */}
                    <td className={`${td} text-slate-400`}>{r.lastActivity}</td>

                    {/* Actions */}
                    <td className={`${td} text-center`}>
                      <button
                        type="button"
                        onClick={(e) => openMenu(e, r.id)}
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
                      No residents found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} residents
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
        </Card>
      </motion.div>

      {/* Data health + recent activity */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 xl:grid-cols-2"
      >
        {/* Resident data health */}
        <motion.div variants={item} className="min-w-0 [&>*]:h-full">
          <Card
            title="Resident Data Health"
            sub="Completeness and accuracy across the directory"
          >
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              {dataHealth.map(([l, v, c]) => (
                <Progress key={l} label={l} value={v} color={c} />
              ))}
            </div>
            <div className="mt-4">
              <LinkBtn>Review Data Quality →</LinkBtn>
            </div>
          </Card>
        </motion.div>

        {/* Recent resident activity */}
        <motion.div variants={item} className="min-w-0 [&>*]:h-full">
          <Card
            title="Recent Resident Activity"
            sub="Latest Updates Across Resident Records"
            action={
              <button className="flex items-center gap-1 text-[11px] text-slate-300">
                View All Activity <ArrowRight className="h-3 w-3" />
              </button>
            }
          >
            <div className="flex flex-col gap-2">
              {/* CHANGED: index removed because the avatar is now a photo */}
              {recentActivity.map((a) => (
                <div
                  key={a.name}
                  className="flex items-center gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2"
                >
                  {/* CHANGED: round profile photo from the public folder instead of initials */}
                  <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full">
                    <Image
                      src={a.img}
                      alt={a.name}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{a.name}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {a.text}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {a.time}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </motion.div>

      {/* Parking modal */}
      <AnimatePresence>
        {parkingResident && (
          <ParkingModal
            key={parkingResident.id}
            resident={parkingResident}
            slots={parkingByResident[parkingResident.id] ?? []}
            onClose={() => setParkingId(null)}
          />
        )}
      </AnimatePresence>

      {/* ADDED: Add New Resident drawer (opens when adding = true) */}
      {/* CHANGED: the same form is used for Add (blank) and Edit Resident (pre-filled) */}
      <AddNewResidentModal
        open={adding || editing !== null}
        resident={editing ? toPayload(editing) : null}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSave={editing ? handleEditResident : handleAddResident}
      />

      {/* ADDED: Filter Resident modal (opens from the Filters button) */}
      <FilterResidentModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={handleApplyFilters}
      />

      {/* ADDED: View Profile popup (opens when viewing has a resident) */}
      <ViewResidentProfileModal
        resident={viewing}
        onClose={() => setViewing(null)}
      />

      {/* ADDED: Archive Resident popup (opens when archiving has a resident) */}
      <ArchiveResidentModal
        open={archiving !== null}
        residentName={archiving?.name}
        onClose={() => setArchiving(null)}
        onConfirm={handleArchiveResident}
      />

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ label, icon: Icon, danger }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleMenuAction(label)}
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
    </div>
  );
}