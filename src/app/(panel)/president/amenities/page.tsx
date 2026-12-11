"use client";

import { useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  Clock,
  Dumbbell,
  Eye,
  Gamepad2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trophy,
  Users,
  Waves,
  type LucideIcon,
} from "lucide-react";
// View details modal
import ViewAmenityDetails from "@/Components/ViewAmenityDetails";
// Edit details modal
import EditAmenityDetails from "@/Components/EditAmenityDetails";
// Add amenity modal
import AddAmenityModal, { type AmenityPayload } from "@/Components/AddAmenityModal";
// Booking calendar (Calendar tab)
import AmenityCalender, {
  BookingCalendarHeader,
  type CalendarFilters,
} from "@/Components/AmenityCalender";
// Booking tab
import AmenityBookings, { INITIAL_BOOKINGS } from "@/Components/AmenityBookings";
// Slots tab
import AmenitySlots, { INITIAL_SLOTS } from "@/Components/AmenitySlots";
// Pricing tab
import AmenityPricing from "@/Components/AmenityPricing";
// CHANGED: Approvals tab (now also imports the Approval type)
import AmenityApprovals, {
  INITIAL_APPROVALS,
  type Approval,
} from "@/Components/AmenityApprovals";
// ADDED: View approval details modal
import ViewApprovalDetailsModal from "@/Components/ViewApprovalDetailsModal";
// Payments tab
import AmenityPayments from "@/Components/AmenityPayments";
// Booking History tab
import AmenityBookingHistory from "@/Components/AmenityBookingHistory";

/* ---------- Animation (same as accounting page) ---------- */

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

type Amenity = {
  id: number;
  name: string;
  category: string;
  bookingType: string;
  location: string;
  capacity: number;
  timing: string;
  status: string;
  image: string; // path inside the "public" folder
  description?: string;
  icon: LucideIcon;
};

/* ---------- Data (replace with API data later) ---------- */

// Stat cards
const stats = [
  { label: "Total Amenities", value: "240", sub: "7 Available · 1 Closed", subC: "text-blue-400", icon: Building2, c: "#3B82F6" },
  { label: "Active Bookings", value: "180", sub: "Confirmed upcoming reservations", subC: "text-emerald-400", icon: CalendarCheck, c: "#10B981" },
  { label: "Pending Approvals", value: "52", sub: "Awaiting your review", subC: "text-orange-400", icon: Clock, c: "#F59E0B" },
  { label: "Today's Reservations", value: "14", sub: "16 Nov 2026", subC: "text-slate-400", icon: CalendarDays, c: "#6C63FF" },
];

// Tabs above the amenity cards
const tabs = [
  "Amenities",
  "Calendar",
  "Booking",
  "Slots",
  "Pricing",
  "Approvals",
  "Payments",
  "Booking History",
];

// Amenity cards (starting list)
const amenities: Amenity[] = [
  { id: 1, name: "Clubhouse", category: "Clubhouse & Halls", bookingType: "Full Slot (Exclusive)", location: "Central Plaza · Ground Floor", capacity: 60, timing: "06:00 AM – 11:00 PM", status: "Available", image: "/img50.png", icon: Building2 },
  { id: 2, name: "Swimming Pool", category: "Sports", bookingType: "Slot Booking", location: "Podium Level, Tower B", capacity: 30, timing: "06:00 AM – 11:00 PM", status: "Available", image: "/img51.png", icon: Waves },
  { id: 3, name: "Gymnasium", category: "Fitness & Wellness", bookingType: "Open Access", location: "Clubhouse, First Floor", capacity: 25, timing: "05:30 AM – 10:00 PM", status: "Available", image: "/img52.png", icon: Dumbbell },
  { id: 4, name: "Tennis Court", category: "Sports", bookingType: "Slot Booking", location: "Clubhouse, Lower Ground", capacity: 16, timing: "06:00 AM – 11:00 PM", status: "Available", image: "/img53.png", icon: Trophy },
  { id: 5, name: "Community Hall", category: "Clubhouse & Halls", bookingType: "Full Slot (Exclusive)", location: "Tower C, Ground Floor", capacity: 150, timing: "06:00 AM – 11:00 PM", status: "Available", image: "/img54.png", icon: Building2 },
  { id: 6, name: "Indoor Games Room", category: "Recreation", bookingType: "Slot Booking", location: "Clubhouse, Lower Ground", capacity: 15, timing: "05:30 AM – 10:00 PM", status: "Available", image: "/img55.png", icon: Gamepad2 },
];

/* ---------- Helpers for the Add Amenity modal ---------- */

// Card icon picked from the category chosen in the add form
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Sports: Trophy,
  Wellness: Dumbbell,
  Recreation: Gamepad2,
  Social: Building2,
  Utility: Building2,
};

// Image used when no photo is uploaded in the add form
const DEFAULT_AMENITY_IMAGE = "/img50.png";

// "18:30" -> "06:30 PM"
function formatTime(t: string) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

// Convert the add form data into the card shape used by this page
function toAmenity(data: AmenityPayload): Amenity {
  const { id, name, category, location, capacity, openingTime, closingTime, availability, booking, description, image } = data;

  return {
    id,
    name: name.trim(),
    category,
    bookingType: booking,
    location: location.trim(),
    capacity: Number(capacity),
    timing:
      openingTime && closingTime
        ? `${formatTime(openingTime)} – ${formatTime(closingTime)}`
        : "Timing not set",
    // The card shows the red badge only for "Closed", so anything not available maps to it
    status: availability === "Available" ? "Available" : "Closed",
    // Temporary preview URL of the uploaded file (replace with the uploaded image URL from your API later)
    image: image ? URL.createObjectURL(image) : DEFAULT_AMENITY_IMAGE,
    description: description.trim() || undefined,
    icon: CATEGORY_ICONS[category] ?? Building2,
  };
}

/* ---------- Shared styles (same as accounting page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Section heading with the blue accent bar on the left
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

// One "icon + text" line inside an amenity card
function Info({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <p className="flex items-center gap-2 text-[11px] text-slate-300">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span className="min-w-0 truncate">{text}</span>
    </p>
  );
}

// Single amenity card
function AmenityCard({
  amenity,
  onView,
  onEdit,
}: {
  amenity: Amenity;
  onView: () => void;
  onEdit: () => void;
}) {
  const { name, category, bookingType, location, capacity, timing, status, image, icon: Icon } = amenity;
  const closed = status === "Closed";

  return (
    <motion.article
      variants={item}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      className={`${CARD} flex min-w-0 flex-col overflow-hidden`}
    >
      {/* Photo with status badge (same ratio as the design: 334 x 189) */}
      <div className="relative aspect-334/189 w-full bg-[#161A23]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={name} className="h-full w-full object-cover" />
        <span
          className={`absolute right-0 top-0 flex items-center gap-1.5 rounded-bl-lg px-2.5 py-1 text-[10px] font-semibold ${
            closed ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${closed ? "bg-red-500" : "bg-emerald-500"}`} />
          {status}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {/* Name, category and booking type */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#3B82F6]">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-semibold">{name}</h3>
              <p className="truncate text-[10px] text-slate-400">{category}</p>
            </div>
          </div>
          <span className="shrink-0 text-[10px] text-amber-400">{bookingType}</span>
        </div>

        {/* Location, capacity and timing */}
        <div className="mt-3 flex flex-col gap-2 border-t border-[#272D39] pt-3">
          <Info icon={MapPin} text={location} />
          <Info icon={Users} text={`Up to ${capacity} people`} />
          <Info icon={Clock} text={timing} />
        </div>

        {/* Edit and View buttons (same shape and size as Add Amenity) */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {/* Open the edit form */}
          <button
            type="button"
            onClick={onEdit}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:opacity-90 active:scale-95"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
          {/* Open the details view */}
          <button
            type="button"
            onClick={onView}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Eye className="h-3.5 w-3.5" /> View
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/* ---------- Page ---------- */

export default function AmenitiesManagementPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [activeTab, setActiveTab] = useState("Amenities");
  // Amenities in state, so edits show on the cards
  const [items, setItems] = useState<Amenity[]>(amenities);
  // Amenity shown in the details modal (null = closed)
  const [viewing, setViewing] = useState<Amenity | null>(null);
  // Amenity shown in the edit modal (null = closed)
  const [editing, setEditing] = useState<Amenity | null>(null);
  // Controls the Add Amenity drawer
  const [addOpen, setAddOpen] = useState(false);
  // Filters used by the booking calendar
  const [filters, setFilters] = useState<CalendarFilters>({
    amenity: "All Amenities",
    status: "All Statuses",
  });
  // Bookings are kept here so changes stay when switching tabs
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  // Slots are kept here so changes stay when switching tabs
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  // Approvals are kept here so approve / reject stays when switching tabs
  const [approvals, setApprovals] = useState(INITIAL_APPROVALS);
  // ADDED: approval shown in the View Approval Details modal (null = closed)
  const [viewingApproval, setViewingApproval] = useState<Approval | null>(null);

  // Category dropdown options (built from the data)
  const categories = useMemo(
    () => ["All Categories", ...Array.from(new Set(items.map((a) => a.category)))],
    [items],
  );

  // Filter by name or location, and by category
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (a) =>
        (category === "All Categories" || a.category === category) &&
        (!q || [a.name, a.location].some((v) => v.toLowerCase().includes(q))),
    );
  }, [items, query, category]);

  // Save changes from the edit modal
  const handleSave = (updated: Amenity) => {
    setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  // Add a new amenity from the add modal (new card shows first)
  const handleAdd = (data: AmenityPayload) => {
    // TODO: add API call here
    setItems((prev) => [toAmenity(data), ...prev]);
    // Make sure the new card is visible in the Amenities tab
    setActiveTab("Amenities");
    // Clear search and category filter, otherwise they can hide the new card
    setQuery("");
    setCategory("All Categories");
  };

  // "Edit Amenity" inside the view modal: close it first, then open the edit modal
  const editFromView = (id: number) => {
    const selected = items.find((a) => a.id === id) ?? null;
    setViewing(null);
    // Wait for the close animation so the page scroll lock stays correct
    setTimeout(() => setEditing(selected), 450);
  };

  // Tab bar (scrolls sideways on small screens)
  const tabsBar = (
    <motion.div
      variants={item}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      className={`${CARD} flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
    >
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => setActiveTab(tab)}
          className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 py-3 text-xs transition-colors ${
            activeTab === tab
              ? "border-blue-500 font-semibold text-blue-500"
              : "border-transparent text-slate-400 hover:text-white"
          }`}
        >
          {tab}
        </button>
      ))}
    </motion.div>
  );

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
          <h1 className="text-xl font-bold sm:text-2xl">Amenities Management</h1>
          <p className="text-xs text-slate-400">
            Manage society facilities, availability, bookings, pricing, and
            resident reservations from one place
          </p>
        </motion.div>

        <motion.div variants={item} className="flex flex-wrap items-center gap-2">
          {/* CHANGED: Add Amenity button first, then View Calendar */}
          {/* Open the add amenity form */}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Add Amenity
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("Calendar")}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95"
          >
            <CalendarDays className="h-3.5 w-3.5" /> View Calendar
          </button>
        </motion.div>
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
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Booking, Slots, Pricing, Approvals and Payments tabs have their own heading, search and table */}
      {activeTab === "Booking" ? (
        <AmenityBookings tabs={tabsBar} bookings={bookings} setBookings={setBookings} />
      ) : activeTab === "Slots" ? (
        <AmenitySlots tabs={tabsBar} slots={slots} setSlots={setSlots} />
      ) : activeTab === "Pricing" ? (
        <AmenityPricing tabs={tabsBar} />
      ) : activeTab === "Approvals" ? (
        // CHANGED: onView opens the View Approval Details modal
        <AmenityApprovals
          tabs={tabsBar}
          approvals={approvals}
          setApprovals={setApprovals}
          onView={setViewingApproval}
        />
      ) : activeTab === "Payments" ? (
        <AmenityPayments tabs={tabsBar} />
      ) : activeTab === "Booking History" ? (
        <AmenityBookingHistory tabs={tabsBar} />
      ) : (
        <>
          {/* Section heading */}
          <motion.div
            variants={item}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
          >
            <SectionTitle
              title="Society Amenities"
              sub="12 Common Facilities Green Meadows Co-Operative Housing Society"
            />
          </motion.div>

          {/* Search + category filter */}
          <motion.div
            variants={item}
            initial="hidden"
            whileInView="show"
            viewport={VIEWPORT}
            className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by amenities name or location..."
                aria-label="Search amenities"
                className={`${field} pl-9`}
              />
            </div>

            <div className="relative w-full sm:w-48">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className={`${field} cursor-pointer appearance-none pr-8`}
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-[#10131A]">
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </motion.div>

          {tabsBar}

          {/* Tab content */}
          {activeTab === "Calendar" ? (
            <div className="flex flex-col gap-4">
              <BookingCalendarHeader filters={filters} onChange={setFilters} />
              <AmenityCalender filters={filters} />
            </div>
          ) : activeTab !== "Amenities" ? (
            <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>
              {activeTab} section is coming soon
            </div>
          ) : list.length === 0 ? (
            <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>
              No amenities found
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((a) => (
                <AmenityCard
                  key={a.id}
                  amenity={a}
                  onView={() => setViewing(a)}
                  onEdit={() => setEditing(a)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* View details modal */}
      <ViewAmenityDetails
        amenity={viewing}
        onClose={() => setViewing(null)}
        onEdit={(a) => editFromView(a.id)}
      />

      {/* Edit details modal */}
      <EditAmenityDetails
        amenity={editing}
        onClose={() => setEditing(null)}
        onSave={handleSave}
      />

      {/* Add amenity modal */}
      <AddAmenityModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={handleAdd}
      />

      {/* ADDED: View Approval Details modal (opens when viewingApproval has an approval) */}
      <ViewApprovalDetailsModal
        approval={viewingApproval}
        onClose={() => setViewingApproval(null)}
      />
    </div>
  );
}