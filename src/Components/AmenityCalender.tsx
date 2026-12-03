"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";

/* ---------- Types ---------- */
type Status = "Confirmed" | "Pending" | "Completed";
type View = "Month" | "Week" | "Day" | "List";

type Booking = {
  id: number;
  date: string; // format: YYYY-MM-DD
  amenity: string;
  resident: string;
  unit: string;
  time: string;
  status: Status;
};

export type CalendarFilters = { amenity: string; status: string };

/* ---------- Sample data (replace with API data) ---------- */
const BOOKINGS: Booking[] = [
  { id: 1, date: "2026-09-30", amenity: "Community Hall", resident: "Amit Verma", unit: "A-101", time: "10:00 AM - 1:00 PM", status: "Completed" },
  { id: 2, date: "2026-10-08", amenity: "Clubhouse", resident: "Neha Jain", unit: "B-204", time: "5:00 PM - 8:00 PM", status: "Confirmed" },
  { id: 3, date: "2026-10-17", amenity: "Yoga/Meditation", resident: "Priya Singh", unit: "C-302", time: "6:00 AM - 7:00 AM", status: "Pending" },
  { id: 4, date: "2026-10-24", amenity: "Swimming Pool", resident: "Rohit Gupta", unit: "A-405", time: "4:00 PM - 5:00 PM", status: "Confirmed" },
];

/* Colour of a booking chip depends on its status */
const STATUS_COLOR: Record<Status, string> = {
  Confirmed: "bg-[#00A63E]",
  Pending: "bg-[#F97316]",
  Completed: "bg-[#A8B3C2]",
};

const WEEK_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/* ---------- Date helpers ---------- */
const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* Returns the Monday of the week for a given date */
const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/* ---------- Dropdown used in the header ---------- */
function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative flex-1 sm:flex-none">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={options[0]}
        className="w-full appearance-none rounded-full border border-[#272D39] bg-[#10131A] py-2 pl-4 pr-9 text-xs text-gray-300 outline-none focus:border-[#A29CFF]"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
    </div>
  );
}

/* ---------- Section header (place it above the tabs) ---------- */
export function BookingCalendarHeader({
  filters,
  onChange,
}: {
  filters: CalendarFilters;
  onChange: (f: CalendarFilters) => void;
}) {
  const amenities = ["All Amenities", ...Array.from(new Set(BOOKINGS.map((b) => b.amenity)))];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="border-l-2 border-[#2B7FFF] pl-3">
        <h2 className="text-base font-semibold text-white">Booking Calendar</h2>
        <p className="text-xs text-gray-400">Click any booking to open its details</p>
      </div>
      <div className="flex gap-2">
        <Select value={filters.amenity} options={amenities} onChange={(amenity) => onChange({ ...filters, amenity })} />
        <Select
          value={filters.status}
          options={["All Statuses", "Confirmed", "Pending", "Completed"]}
          onChange={(status) => onChange({ ...filters, status })}
        />
      </div>
    </div>
  );
}

/* ---------- Main calendar ---------- */
export default function AmenityCalender({ filters }: { filters: CalendarFilters }) {
  const [view, setView] = useState<View>("Month");
  const [current, setCurrent] = useState(new Date(2026, 9, 9)); // month is 0-based (9 = October)
  const [selected, setSelected] = useState("2026-10-09");
  const [active, setActive] = useState<Booking | null>(null);

  /* Close the drawer with the Escape key */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Apply header filters */
  const bookings = BOOKINGS.filter(
    (b) =>
      (filters.amenity === "All Amenities" || b.amenity === filters.amenity) &&
      (filters.status === "All Statuses" || b.status === filters.status)
  );
  const bookingsOn = (d: Date) => bookings.filter((b) => b.date === toKey(d));

  /* Build the month grid: full weeks starting on Monday */
  const year = current.getFullYear();
  const month = current.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const totalCells = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  const monthDays = Array.from({ length: totalCells }, (_, i) => addDays(startOfWeek(first), i));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(current), i));

  /* Previous / next button logic depends on the current view */
  const move = (step: number) => {
    if (view === "Week") setCurrent(addDays(current, step * 7));
    else if (view === "Day") setCurrent(addDays(current, step));
    else setCurrent(new Date(year, month + step, 1));
  };

  const title =
    view === "Day"
      ? current.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
      : current.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  /* Bookings shown in Day view (one day) or List view (whole month) */
  const listItems = bookings
    .filter((b) => (view === "Day" ? b.date === toKey(current) : b.date.startsWith(toKey(first).slice(0, 7))))
    .sort((a, b) => a.date.localeCompare(b.date));

  /* A single day cell for Month and Week views */
  const renderCell = (day: Date, index: number) => {
    const key = toKey(day);
    const outside = view === "Month" && day.getMonth() !== month;
    const isSelected = key === selected;

    return (
      <div
        key={key}
        onClick={() => {
          setSelected(key);
          setCurrent(day);
        }}
        className={`min-w-0 cursor-pointer border-t border-[#272D39] p-1 sm:p-2 ${
          view === "Week" ? "min-h-48" : "min-h-16 sm:min-h-24 lg:min-h-28"
        } ${index % 7 !== 0 ? "border-l" : ""} ${
          isSelected ? "bg-[#252A35] ring-1 ring-inset ring-[#4F46E5]" : "hover:bg-[#161A23]"
        }`}
      >
        <span
          className={`text-xs font-semibold sm:text-sm ${
            isSelected ? "text-[#2B7FFF]" : outside ? "text-gray-500" : "text-white"
          }`}
        >
          {day.getDate()}
        </span>

        <div className="mt-2 space-y-1 sm:mt-4">
          {bookingsOn(day).map((b) => (
            <button
              key={b.id}
              type="button"
              title={`${b.amenity} (${b.status})`}
              onClick={(e) => {
                e.stopPropagation();
                setActive(b);
              }}
              className={`block h-2 w-full truncate rounded text-left text-[11px] text-white sm:h-auto sm:px-2 sm:py-1 ${STATUS_COLOR[b.status]}`}
            >
              {/* Text is hidden on mobile, only a colour bar is shown */}
              <span className="sr-only sm:not-sr-only">{b.amenity}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-[#272D39] bg-[#10131A]">
        {/* Toolbar: month title and view switcher */}
        <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex items-center gap-2 text-white">
            <Calendar className="h-4 w-4 text-[#2B7FFF]" />
            <h3 className="text-sm font-semibold">{title}</h3>
            <button type="button" aria-label="Previous" onClick={() => move(-1)} className="ml-2 rounded p-1 text-gray-400 hover:bg-[#252A35] hover:text-white">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Next" onClick={() => move(1)} className="rounded p-1 text-gray-400 hover:bg-[#252A35] hover:text-white">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1 sm:flex">
            {(["Month", "Week", "Day", "List"] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  view === v ? "bg-[#155DFC] text-white" : "text-gray-300 hover:bg-[#252A35]"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* Month and Week views */}
        {(view === "Month" || view === "Week") && (
          <div>
            <div className="grid grid-cols-7 border-t border-[#272D39]">
              {WEEK_DAYS.map((d, i) => (
                <div key={d} className={`px-1 py-2 text-[10px] font-medium text-gray-300 sm:px-2 sm:text-xs ${i ? "border-l border-[#272D39]" : ""}`}>
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">{(view === "Month" ? monthDays : weekDays).map(renderCell)}</div>
          </div>
        )}

        {/* Day and List views */}
        {(view === "Day" || view === "List") && (
          <div className="divide-y divide-[#272D39] border-t border-[#272D39]">
            {listItems.length === 0 && <p className="p-8 text-center text-sm text-gray-400">No bookings found</p>}
            {listItems.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActive(b)}
                className="flex w-full flex-col gap-2 p-4 text-left hover:bg-[#161A23] sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{b.amenity}</p>
                  <p className="text-xs text-gray-400">
                    {b.date} · {b.time} · {b.resident} ({b.unit})
                  </p>
                </div>
                <span className={`w-fit rounded-full px-3 py-1 text-xs text-white ${STATUS_COLOR[b.status]}`}>{b.status}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right-side drawer with booking details */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            className="fixed inset-0 z-50 flex justify-end bg-black/60"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full max-w-md overflow-y-auto border-l border-[#272D39] bg-[#10131A] p-5"
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Booking Details</h3>
                <button type="button" aria-label="Close" onClick={() => setActive(null)} className="text-gray-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <dl className="space-y-4">
                {[
                  ["Amenity", active.amenity],
                  ["Resident", active.resident],
                  ["Unit", active.unit],
                  ["Date", active.date],
                  ["Time", active.time],
                  ["Status", active.status],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between border-b border-[#272D39] pb-3 text-sm">
                    <dt className="text-gray-400">{label}</dt>
                    <dd className="text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}