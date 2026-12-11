"use client";

// CHANGED: useRef removed (it was only used by the "View Parcel Records" button)
import { useEffect, useMemo, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  Eye,
  MoreVertical,
  Package,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import ViewParcelDetailsModal, { type ParcelDetails } from "@/Components/ViewParcelDetailsModal";
import UndeliveryParcelDetailsModal, {
  type UndeliveryParcelDetails,
  type UndeliveryExceptionPayload,
} from "@/Components/UndeliveryParcelDetailsModal";
// ADDED: Filter modal (opens from the "Filters" button)
import FilterParcelsModal, { type ParcelFilterValues } from "@/Components/FilterParcelsModal";

/* ---------- Animation (same as Staff Management page) ---------- */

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

/* ---------- Types ---------- */

type ParcelStatus = "Received" | "Awaiting Pickup" | "Delivered" | "Undelivered";
type NotificationStatus = "Sent" | "Failed" | "Pending";

type Parcel = {
  id: string; // internal row id
  trackingRef: string; // parcel / tracking reference
  parcelType: string; // Package, Food Delivery...
  courier: string;
  resident: string;
  flat: string; // tower + flat
  receivedAt: string;
  receivedBy: string;
  notification: NotificationStatus;
  status: ParcelStatus;
};

type ParcelAlert = {
  id: string;
  title: string; // parcel name + flat
  receivedBy: string; // "Meera Joshi Received · 27 Oct 2026, 08:25 AM"
  message: string; // red alert line
};

/* ---------- Data (replace with API data later) ---------- */

// Stat cards
const stats = [
  { label: "Parcels Received Today", value: "250", sub: "Recorded By The Guard App", subC: "text-blue-400", icon: Package, c: "#3B82F6" },
  { label: "Awaiting Pickup", value: "10", sub: "Received Not Yet Handed Over", subC: "text-orange-400", icon: Clock, c: "#F59E0B" },
  { label: "Delivery Today", value: "12", sub: "Successful Verified Handover", subC: "text-emerald-400", icon: CircleCheck, c: "#10B981" },
  { label: "Undelivered / Exception", value: "4", sub: "Required Administrative reviews.", subC: "text-red-400", icon: TriangleAlert, c: "#EF4444" },
];

// Parcel list (starting data)
const INITIAL_PARCELS: Parcel[] = [
  { id: "P-001", trackingRef: "ZMT-73109822", parcelType: "Package", courier: "Amazon", resident: "Priya Nair", flat: "Tower A, A-204", receivedAt: "28-Oct-2026, 09:25 AM", receivedBy: "Ramesh Kumar", notification: "Sent", status: "Awaiting Pickup" },
  { id: "P-002", trackingRef: "ZMT-73109822", parcelType: "Food Delivery", courier: "Zomato", resident: "Arjun Shah", flat: "Tower B, B-204", receivedAt: "28-Oct-2026, 09:25 AM", receivedBy: "Sanjay Patil", notification: "Sent", status: "Received" },
  { id: "P-003", trackingRef: "BD-55120943", parcelType: "Courier Envelope", courier: "Blue Dart", resident: "Meera Joshi", flat: "Tower A, A-204", receivedAt: "28-Oct-2026, 09:25 AM", receivedBy: "Ramesh Kumar", notification: "Failed", status: "Undelivered" },
  { id: "P-004", trackingRef: "ZMT-73109822", parcelType: "Food Delivery", courier: "Zomato", resident: "Arjun Shah", flat: "Tower B, B-204", receivedAt: "28-Oct-2026, 09:25 AM", receivedBy: "Sanjay Patil", notification: "Sent", status: "Delivered" },
  { id: "P-005", trackingRef: "BD-55120943", parcelType: "Courier Envelope", courier: "Blue Dart", resident: "Meera Joshi", flat: "Tower A, A-204", receivedAt: "28-Oct-2026, 09:25 AM", receivedBy: "Ramesh Kumar", notification: "Pending", status: "Undelivered" },
];

// Undelivered parcel alert cards
const INITIAL_ALERTS: ParcelAlert[] = [
  { id: "A-001", title: "Courier Envelope - C-320", receivedBy: "Meera Joshi Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 17h 343 - Resident Notification Failed" },
  { id: "A-002", title: "Medicine Parcel - B-208", receivedBy: "Vikram Rao Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 17h 343 - Pickup Reminder not Configured" },
  { id: "A-003", title: "Courier Envelope - C-320", receivedBy: "Meera Joshi Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 18h 343 - Resident Notification Failed" },
  { id: "A-004", title: "Courier Envelope - C-320", receivedBy: "Meera Joshi Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 17h 343 - Resident Notification Failed" },
  { id: "A-005", title: "Medicine Parcel - B-208", receivedBy: "Vikram Rao Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 17h 343 - Pickup Reminder not Configured" },
  { id: "A-006", title: "Courier Envelope - C-320", receivedBy: "Meera Joshi Received · 27 Oct 2026, 08:25 AM", message: "Awaiting Pickup: 18h 343 - Resident Notification Failed" },
];

// Tabs above the table ("All" shows every parcel)
const TABS: { label: string; value: "All" | ParcelStatus }[] = [
  { label: "All Parcel", value: "All" },
  { label: "Received", value: "Received" },
  { label: "Awaiting Pickup", value: "Awaiting Pickup" },
  { label: "Delivered", value: "Delivered" },
  { label: "Undelivered", value: "Undelivered" },
];

// Table columns (label + text alignment)
const COLUMNS: { label: string; center?: boolean }[] = [
  { label: "Parcel / Tracking Ref" },
  { label: "Courier", center: true },
  { label: "Resident / Flat", center: true },
  { label: "Received At", center: true },
  { label: "Received By", center: true },
  { label: "Notification", center: true },
  { label: "Status", center: true },
  { label: "Action", center: true },
];

/* ---------- Pagination (same as committee page) ---------- */

// CHANGED: 10 parcels per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;
// REMOVED: ROWS_PER_PAGE, PREVIEW_TOTAL_RECORDS and PREVIEW_TOTAL_PAGES (pages now come from the real data)

// Size of the action menu (px), used to keep it inside the screen
const MENU_WIDTH = 170;
const MENU_HEIGHT = 84;

// Badge colors for each parcel status (white pill, coloured dot + text)
const STATUS_STYLES: Record<ParcelStatus, { text: string; dot: string }> = {
  Received: { text: "text-blue-600", dot: "bg-blue-500" },
  "Awaiting Pickup": { text: "text-orange-600", dot: "bg-orange-500" },
  Delivered: { text: "text-emerald-600", dot: "bg-emerald-500" },
  Undelivered: { text: "text-red-600", dot: "bg-red-500" },
};

// Text colour for the notification column
const NOTIFICATION_STYLES: Record<NotificationStatus, string> = {
  Sent: "text-emerald-400",
  Failed: "text-red-500",
  Pending: "text-red-500",
};

/* ---------- Shared styles (same as Staff Management page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outlined button
const OUTLINE_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// REMOVED: GRADIENT_BTN (it was only used by the "View Parcel Records" button)

/* ---------- Small pieces ---------- */

// Section heading with the blue accent bar on the left
function SectionTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

// Status badge (Received / Awaiting Pickup / Delivered / Undelivered)
function StatusBadge({ status }: { status: ParcelStatus }) {
  const { text, dot } = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[9px] font-semibold ${text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// Small square icon used in front of the parcel reference
function ParcelIcon() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-300/60 bg-[#10131A] text-blue-400">
      <Package className="h-3.5 w-3.5" />
    </span>
  );
}

// REMOVED: getPages (the "1 2 3 4 5 … 74" helper), replaced by the committee style page buttons below

// ADDED: "28-Oct-2026, 09:25 AM" -> "2026-10-28" (used by the From / To date filter)
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const toIsoDate = (receivedAt: string) => {
  const [d = "", m = "", y = ""] = receivedAt.split(",")[0].trim().split("-");
  const monthIndex = MONTHS.indexOf(m);
  if (monthIndex < 0) return "";
  return `${y}-${String(monthIndex + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
};

// Convert a table row into the data the view modal needs
// (fields that are not in the table are filled from the status until the API gives them)
const toParcelDetails = (p: Parcel): ParcelDetails => {
  const flatNo = p.flat.split(",").pop()?.trim() ?? p.flat;
  const delivered = p.status === "Delivered";
  const guardMeta = `${p.receivedAt} · ${p.receivedBy} (Guard App)`;

  // Status history, oldest first (reversed below so the newest shows on top)
  const steps = [
    { title: "Parcel Received", meta: guardMeta },
    { title: `Flat Selected — ${flatNo}`, meta: guardMeta },
  ];
  if (p.status !== "Received") {
    steps.push({
      title: p.notification === "Sent" ? "Resident Notification Sent" : `Resident Notification ${p.notification}`,
      meta: `${p.receivedAt} · System`,
    });
  }
  if (delivered) steps.push({ title: "OTP Verified — Delivered", meta: guardMeta });

  return {
    id: p.id,
    trackingRef: p.trackingRef,
    courier: p.courier,
    parcelType: p.parcelType,
    receivedAt: p.receivedAt,
    receivingGuard: p.receivedBy,
    status: p.status,
    photoUrl: "",
    resident: p.resident,
    flat: p.flat,
    notification: p.notification,
    handover: delivered ? "Handed over" : "Not handed over",
    pickupAt: delivered ? p.receivedAt : "",
    verification: delivered ? "OTP verified" : "Not verified",
    verifiedBy: delivered ? p.receivedBy : "",
    history: steps.reverse(),
  };
};

/* ---------- Page ---------- */

export default function DeliveryParcelManagementPage() {
  const [parcels, setParcels] = useState<Parcel[]>(INITIAL_PARCELS);
  const [alerts] = useState<ParcelAlert[]>(INITIAL_ALERTS);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"All" | ParcelStatus>("All"); // shared by the tabs, the dropdown and the filter modal
  const [courierFilter, setCourierFilter] = useState("All Couriers"); // "Delivery Service" in the filter modal
  const [notificationFilter, setNotificationFilter] = useState("All Notifications");
  // ADDED: extra filters coming from the filter modal
  const [towerFilter, setTowerFilter] = useState(""); // "" = all towers
  const [fromDate, setFromDate] = useState(""); // YYYY-MM-DD
  const [toDate, setToDate] = useState(""); // YYYY-MM-DD
  // ADDED: filter modal open / close state
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [viewParcel, setViewParcel] = useState<ParcelDetails | null>(null); // view details modal
  // Undelivery modal (opens from the "Undelivery" action, and from "View Details" of an undelivered parcel)
  const [undeliveryParcel, setUndeliveryParcel] = useState<UndeliveryParcelDetails | null>(null);
  // Saved exception reason + notes for each parcel id (kept in state until an API is connected)
  const [exceptions, setExceptions] = useState<Record<string, { reason: string; notes: string }>>({});
  // Row action menu: which parcel, and where to show it on the screen
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);

  // REMOVED: recordsRef (it was only used by the "View Parcel Records" button)

  // Courier dropdown options (built from the data)
  const couriers = useMemo(
    () => ["All Couriers", ...Array.from(new Set(parcels.map((p) => p.courier)))],
    [parcels],
  );

  // Filter by search text, status, courier, notification, tower and date range
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parcels.filter((p) => {
      const receivedDate = toIsoDate(p.receivedAt);
      return (
        (status === "All" || p.status === status) &&
        (courierFilter === "All Couriers" || p.courier === courierFilter) &&
        (notificationFilter === "All Notifications" || p.notification === notificationFilter) &&
        (!towerFilter || p.flat.split(",")[0].trim() === towerFilter) &&
        (!fromDate || (receivedDate !== "" && receivedDate >= fromDate)) &&
        (!toDate || (receivedDate !== "" && receivedDate <= toDate)) &&
        (!q ||
          [p.trackingRef, p.parcelType, p.courier, p.resident, p.flat].some((v) =>
            v.toLowerCase().includes(q),
          ))
      );
    });
  }, [parcels, query, status, courierFilter, notificationFilter, towerFilter, fromDate, toDate]);

  // CHANGED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / filter / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // CHANGED: only the 10 rows of the current page
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
  const start = filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, filtered.length);

  // The parcel whose action menu is open
  const menuParcel = menu ? parcels.find((p) => p.id === menu.id) : undefined;

  // Close the action menu on outside click, scroll or resize (same as Digital Voting)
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

  // Open (or close) the row action menu next to the clicked button (same as Digital Voting)
  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    e.stopPropagation();
    if (menu?.id === id) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Flip the menu up if there is no room below the button
    const top =
      rect.bottom + MENU_HEIGHT > window.innerHeight ? rect.top - MENU_HEIGHT : rect.bottom + 6;
    setMenu({ id, top, left: Math.max(8, rect.right - MENU_WIDTH) });
  };

  // Mark a parcel as undelivered (the table, tabs and filters update right away)
  const markUndelivered = (id: string) => {
    // TODO: add API call here
    setParcels((prev) => prev.map((p) => (p.id === id ? { ...p, status: "Undelivered" } : p)));
    setMenu(null);
  };

  // Open the undelivery modal with the Delivery Exception form
  const openUndelivery = (p: Parcel) => {
    const saved = exceptions[p.id];
    setUndeliveryParcel({
      ...toParcelDetails(p),
      status: "Undelivered", // the modal shows this parcel as undelivered
      exceptionReason: saved?.reason, // empty = modal shows its default text
      exceptionNotes: saved?.notes,
    });
    setMenu(null);
  };

  // "View Details": undelivered parcels open the undelivery modal, other parcels open the normal view modal
  const openDetails = (p: Parcel) => {
    if (p.status === "Undelivered") {
      openUndelivery(p);
      return;
    }
    setViewParcel(toParcelDetails(p));
    setMenu(null);
  };

  // "Save Notes" in the undelivery modal: keep the reason + notes and mark the parcel as undelivered
  const saveException = (data: UndeliveryExceptionPayload) => {
    // TODO: add API call here
    setExceptions((prev) => ({ ...prev, [data.id]: { reason: data.reason, notes: data.notes } }));
    markUndelivered(data.id);
  };

  // ADDED: "Apply Filters" in the filter modal (empty value = all)
  const applyFilters = (d: ParcelFilterValues) => {
    // TODO: add API call here
    setStatus((d.status || "All") as "All" | ParcelStatus);
    setTowerFilter(d.tower);
    setCourierFilter(d.service || "All Couriers");
    setNotificationFilter(d.notification || "All Notifications");
    setFromDate(d.fromDate);
    setToDate(d.toDate);
    setPage(1);
  };

  // ADDED: current filter values shown inside the filter modal when it opens
  const filterInitial: ParcelFilterValues = {
    status: status === "All" ? "" : status,
    tower: towerFilter,
    service: courierFilter === "All Couriers" ? "" : courierFilter,
    notification: notificationFilter === "All Notifications" ? "" : notificationFilter,
    fromDate,
    toDate,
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
          <h1 className="text-xl font-bold sm:text-2xl">Delivery &amp; Parcel Management</h1>
          <p className="text-xs text-slate-400">
            Monitor parcel arrivals, resident notifications, pickups, and delivery records across the society.
          </p>
        </motion.div>

        {/* REMOVED: the "View Parcel Records" button */}
      </motion.div>

      {/* Stat cards */}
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${c}26`, color: c }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className={`mt-1 text-[10px] ${subC}`}>{sub}</p>
            <span className="absolute inset-x-0 bottom-0 h-0.75" style={{ background: c }} />
          </motion.div>
        ))}
      </motion.div>

      {/* Section heading: Parcel Records */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT}>
        <SectionTitle title="Parcel Records" sub="5 Illustrative Records Shown" />
      </motion.div>

      {/* Search + status dropdown + filters button */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} flex flex-col gap-3 p-3`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Parcel Resident Flat or Courier"
              aria-label="Search parcels"
              className={`${field} pl-9`}
            />
          </div>

          <div className="flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-center">
            {/* Status dropdown (same value as the tabs below) */}
            <div className="relative w-full min-[480px]:w-36">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as "All" | ParcelStatus);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className={`${field} cursor-pointer appearance-none pr-8`}
              >
                <option value="All" className="bg-[#10131A]">
                  All Status
                </option>
                {TABS.filter((t) => t.value !== "All").map((t) => (
                  <option key={t.value} value={t.value} className="bg-[#10131A]">
                    {t.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>

            {/* CHANGED: opens the filter modal */}
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className={`${OUTLINE_BTN} w-full min-[480px]:w-auto`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
          </div>
        </div>
      </motion.div>

      {/* Parcel table card: tabs + table + pagination */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} overflow-hidden`}
      >
        {/* Tabs (scroll sideways on small screens) */}
        <div className="overflow-x-auto border-b border-[#272D39] px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex min-w-max gap-5">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setStatus(t.value);
                  setPage(1);
                }}
                className={`cursor-pointer whitespace-nowrap border-b-2 py-3 text-[10px] transition-colors ${
                  status === t.value
                    ? "border-blue-500 font-semibold text-blue-500"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table (scrolls sideways on small screens) */}
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-225 border-collapse text-left">
            <thead>
              <tr className="border-b border-[#272D39] bg-white/3">
                {COLUMNS.map(({ label, center }) => (
                  <th
                    key={label}
                    className={`whitespace-nowrap px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400 ${
                      center ? "text-center" : ""
                    }`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-10 text-center text-xs text-slate-500">
                    No parcels found
                  </td>
                </tr>
              ) : (
                // CHANGED: only the 10 rows of the current page
                pageRows.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-[#272D39] transition-colors last:border-0 hover:bg-white/2"
                  >
                    {/* Parcel icon + tracking reference + parcel type */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ParcelIcon />
                        <div className="min-w-0">
                          <p className="whitespace-nowrap text-[10px] font-semibold text-amber-400">
                            {p.trackingRef}
                          </p>
                          <p className="whitespace-nowrap text-[9px] text-white">{p.parcelType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center text-[10px] text-white">{p.courier}</td>
                    {/* Resident name + tower / flat */}
                    <td className="px-4 py-3 text-center">
                      <p className="whitespace-nowrap text-[10px] font-semibold text-cyan-400">{p.resident}</p>
                      <p className="whitespace-nowrap text-[9px] text-white">{p.flat}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center text-[10px] text-white">{p.receivedAt}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-center text-[10px] text-white">{p.receivedBy}</td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-center text-[10px] font-medium ${NOTIFICATION_STYLES[p.notification]}`}
                    >
                      {p.notification}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <StatusBadge status={p.status} />
                    </td>
                    {/* Action button */}
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => toggleMenu(e, p.id)}
                        aria-label="Open actions menu"
                        aria-haspopup="menu"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* CHANGED: Footer (same as committee page): result count + 10 rows per page, pages grow with the data */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#272D39] px-4 py-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {filtered.length} parcels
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
                aria-current={p === page ? "page" : undefined}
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

      {/* Section heading: Undelivered Parcel Alerts */}
      <motion.div variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT}>
        <SectionTitle
          title="Undelivered Parcel Alerts"
          sub="Older uncollected parcels and recorded delivery exceptions"
        />
      </motion.div>

      {/* Alert cards: 1 column on mobile, 2 on tablet, 3 on desktop */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className={`${CARD} grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3`}
      >
        {alerts.map((a) => (
          <motion.div
            key={a.id}
            variants={item}
            className="overflow-hidden rounded-lg border border-white/90 bg-[#10131A]"
          >
            <div className="flex items-start gap-2.5 p-2.5">
              {/* Clock icon box */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-orange-500">
                <Clock className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-white">{a.title}</p>
                <p className="mt-0.5 truncate text-[9px] text-slate-400">{a.receivedBy}</p>
              </div>
              {/* Red "Undelivered" badge */}
              <span className="shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[8px] font-semibold text-white">
                Undelivered
              </span>
            </div>
            <div className="border-t border-[#272D39] px-2.5 py-2">
              <p className="text-[9px] font-medium text-red-500">{a.message}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Row action dropdown (fixed, so the table scroll area never clips it) */}
      {menu && menuParcel && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
          className="fixed z-60 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {/* View Details - undelivered parcels open the undelivery modal, others the normal view modal */}
          <button
            type="button"
            role="menuitem"
            onClick={() => openDetails(menuParcel)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" /> View Details
          </button>

          {/* Undelivery - only for parcels that are not delivered / undelivered yet (hidden otherwise, like Cancel Poll) */}
          {menuParcel.status !== "Undelivered" && menuParcel.status !== "Delivered" && (
            <button
              type="button"
              role="menuitem"
              onClick={() => openUndelivery(menuParcel)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-red-400 transition hover:bg-red-500/10"
            >
              <XCircle className="h-3.5 w-3.5" /> Undelivery
            </button>
          )}
        </div>
      )}

      {/* View parcel details modal */}
      <ViewParcelDetailsModal parcel={viewParcel} onClose={() => setViewParcel(null)} />

      {/* Undelivery parcel modal (with the Delivery Exception form) */}
      <UndeliveryParcelDetailsModal
        parcel={undeliveryParcel}
        onClose={() => setUndeliveryParcel(null)}
        onSave={saveException}
      />

      {/* ADDED: Filter modal (Parcel Status, Tower, Delivery Service, Notification, From / To Date) */}
      <FilterParcelsModal
        key={filterOpen ? "open" : "closed"} // reset the draft with the latest applied filters each time it opens
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={applyFilters}
        initial={filterInitial}
        services={couriers.filter((c) => c !== "All Couriers")}
      />
    </div>
  );
}