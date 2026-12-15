"use client";

import { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

/* ---------- Types ---------- */
type Status = "Compliant" | "Due Soon" | "Under Review" | "Overdue";
type View = "Month" | "Week" | "Day" | "List";

export type ComplianceEvent = {
  id: number;
  date: string; // format: YYYY-MM-DD
  title: string; // text shown on the calendar chip
  status: Status;
};

/* ---------- Sample data (replace with API data) ---------- */
const EVENTS: ComplianceEvent[] = [
  { id: 1, date: "2026-09-30", title: "13:00 (60 min)", status: "Under Review" },
  { id: 2, date: "2026-10-08", title: "GST Filing Report", status: "Compliant" },
  { id: 3, date: "2026-10-17", title: "TDS Filing Record", status: "Due Soon" },
  { id: 4, date: "2026-10-24", title: "Annual Audit Report", status: "Compliant" },
];

/* Colour of an event chip depends on its status */
const STATUS_COLOR: Record<Status, string> = {
  Compliant: "bg-[#00A63E] text-white",
  "Due Soon": "bg-[#F97316] text-white",
  "Under Review": "bg-[#A8B3C2] text-slate-800",
  Overdue: "bg-[#EF4444] text-white",
};

const WEEK_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/* ---------- Date helpers ---------- */
const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* Returns the Monday of the week for a given date */
const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/* ---------- Compliance calendar ---------- */
export default function ComplianceCalendar({
  events = EVENTS,
  onEventClick,
}: {
  events?: ComplianceEvent[];
  // Called when an event chip / list row is clicked (use it to open a detail modal)
  onEventClick?: (event: ComplianceEvent) => void;
}) {
  const [view, setView] = useState<View>("Month");
  const [current, setCurrent] = useState(new Date(2026, 9, 9)); // month is 0-based (9 = October)
  const [selected, setSelected] = useState("2026-10-09");

  const eventsOn = (d: Date) => events.filter((e) => e.date === toKey(d));

  /* Build the month grid: full weeks starting on Monday */
  const year = current.getFullYear();
  const month = current.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const totalCells =
    Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  const monthDays = Array.from({ length: totalCells }, (_, i) =>
    addDays(startOfWeek(first), i),
  );
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(startOfWeek(current), i),
  );

  /* Previous / next button logic depends on the current view */
  const move = (step: number) => {
    if (view === "Week") setCurrent(addDays(current, step * 7));
    else if (view === "Day") setCurrent(addDays(current, step));
    else setCurrent(new Date(year, month + step, 1));
  };

  const title =
    view === "Day"
      ? current.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : current.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  /* Events shown in Day view (one day) or List view (whole month) */
  const listItems = events
    .filter((e) =>
      view === "Day"
        ? e.date === toKey(current)
        : e.date.startsWith(toKey(first).slice(0, 7)),
    )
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
          isSelected
            ? "bg-[#252A35] ring-1 ring-inset ring-[#4F46E5]"
            : "hover:bg-[#161A23]"
        }`}
      >
        {/* Day number (same size as the amenity calendar) */}
        <span
          className={`text-xs font-semibold sm:text-sm ${
            isSelected
              ? "text-[#2B7FFF]"
              : outside
                ? "text-gray-500"
                : "text-white"
          }`}
        >
          {day.getDate()}
        </span>

        {/* Event chips */}
        <div className="mt-2 space-y-1 sm:mt-4">
          {eventsOn(day).map((e) => (
            <button
              key={e.id}
              type="button"
              title={`${e.title} (${e.status})`}
              onClick={(ev) => {
                ev.stopPropagation();
                onEventClick?.(e);
              }}
              className={`block h-2 w-full truncate rounded text-left text-[11px] sm:h-auto sm:px-2 sm:py-1 ${STATUS_COLOR[e.status]}`}
            >
              {/* Text is hidden on mobile, only a colour bar is shown */}
              <span className="sr-only sm:not-sr-only">{e.title}</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#272D39] bg-[#10131A]">
      {/* Toolbar: month title and view switcher */}
      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-2 text-white">
          <Calendar className="h-4 w-4 text-[#2B7FFF]" />
          <h3 className="text-sm font-semibold">{title}</h3>
          <button
            type="button"
            aria-label="Previous"
            onClick={() => move(-1)}
            className="ml-2 rounded p-1 text-gray-400 hover:bg-[#252A35] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => move(1)}
            className="rounded p-1 text-gray-400 hover:bg-[#252A35] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* View switcher with full border */}
        <div className="grid grid-cols-4 gap-1 rounded-full border border-[#272D39] bg-[#10131A] p-1 sm:flex">
          {(["Month", "Week", "Day", "List"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                view === v
                  ? "bg-[#155DFC] text-white"
                  : "text-gray-300 hover:bg-[#252A35]"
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
              <div
                key={d}
                className={`px-1 py-2 text-[10px] font-medium text-gray-300 sm:px-2 sm:text-xs ${
                  i ? "border-l border-[#272D39]" : ""
                }`}
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {(view === "Month" ? monthDays : weekDays).map(renderCell)}
          </div>
        </div>
      )}

      {/* Day and List views */}
      {(view === "Day" || view === "List") && (
        <div className="divide-y divide-[#272D39] border-t border-[#272D39]">
          {listItems.length === 0 && (
            <p className="p-8 text-center text-sm text-gray-400">
              No compliance events found
            </p>
          )}
          {listItems.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onEventClick?.(e)}
              className="flex w-full flex-col gap-2 p-4 text-left hover:bg-[#161A23] sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-white">{e.title}</p>
                <p className="text-xs text-gray-400">{e.date}</p>
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs ${STATUS_COLOR[e.status]}`}
              >
                {e.status}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}