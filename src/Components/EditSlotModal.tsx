"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Calendar, Clock, Save } from "lucide-react";
import type { Slot } from "@/Components/AmenitySlots";

/* ---------- Dropdown options (replace with API data later) ---------- */

const DEFAULT_AMENITIES = ["Clubhouse", "Swimming Pool", "Badminton Court", "Indoor Games Room", "Party Lawn", "Tennis Court"];
const AVAILABILITY: Slot["status"][] = ["Available", "Full", "Closed"];

/* ---------- Time helpers ---------- */

// "14:00" -> 840 (minutes from midnight)
const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

// 900 -> "15:00" (capped at 23:59)
const fromMinutes = (total: number) => {
  const t = Math.min(Math.max(total, 0), 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/* ---------- Styles (same as EditAmenityDetails) ---------- */
/* bg: #10131A | input bg: black | border: #272D39 | accent: #6C63FF / #A29CFF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Input style (black background)
const inputCls = (error = false) =>
  `w-full rounded-lg border bg-black px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Hides the native date / time icon but keeps the whole right side clickable
const pickerCls =
  "pr-9 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";

// Label + input + error text
function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  );
}

// Dropdown with a chevron icon
function Select({
  value,
  options,
  onChange,
  error,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  error?: boolean;
}) {
  // Keep the current value visible even if it is not in the list
  const all = !value || options.includes(value) ? options : [value, ...options];

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8`}
      >
        {/* Empty option: keeps the dropdown blank until the user picks one */}
        <option value="" disabled hidden></option>
        {all.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

// Date / time input with a custom icon on the right
function IconInput({
  type,
  value,
  onChange,
  error,
  placeholder,
}: {
  type: "date" | "time";
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  placeholder?: string;
}) {
  const Icon = type === "date" ? Calendar : Clock;

  return (
    <div className="relative">
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} ${pickerCls}`}
      />
      <Icon className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditSlotModal({
  slot,
  amenities = DEFAULT_AMENITIES,
  onClose,
  onSave,
}: {
  slot: Slot | null; // null = modal closed
  amenities?: string[]; // amenity names for the dropdown
  onClose: () => void;
  onSave: (data: Slot) => void;
}) {
  return (
    <AnimatePresence>
      {slot && <Body key={slot.id} slot={slot} amenities={amenities} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  slot,
  amenities,
  onClose,
  onSave,
}: {
  slot: Slot;
  amenities: string[];
  onClose: () => void;
  onSave: (data: Slot) => void;
}) {
  // Form state, starts blank so the user fills every field
  const [form, setForm] = useState({
    amenity: "",
    date: "",
    duration: "",
    startTime: "",
    endTime: "",
    capacity: "",
    status: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Update one field and clear its error
  const set = (key: keyof typeof form, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };

  // Start time or duration changed: end time follows (start + duration)
  const changeStart = (value: string) => {
    setForm((p) => ({
      ...p,
      startTime: value,
      endTime: value && Number(p.duration) > 0 ? fromMinutes(toMinutes(value) + Number(p.duration)) : p.endTime,
    }));
    setErrors((p) => ({ ...p, startTime: "", endTime: "" }));
  };

  const changeDuration = (value: string) => {
    setForm((p) => ({
      ...p,
      duration: value,
      endTime: p.startTime && Number(value) > 0 ? fromMinutes(toMinutes(p.startTime) + Number(value)) : p.endTime,
    }));
    setErrors((p) => ({ ...p, duration: "", endTime: "" }));
  };

  // End time changed: duration follows (end - start)
  const changeEnd = (value: string) => {
    setForm((p) => {
      const diff = p.startTime && value ? toMinutes(value) - toMinutes(p.startTime) : 0;
      return { ...p, endTime: value, duration: diff > 0 ? String(diff) : p.duration };
    });
    setErrors((p) => ({ ...p, endTime: "", duration: "" }));
  };

  // Lock background page scroll while the modal is open + close on Esc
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    const err: Record<string, string> = {};
    if (!form.amenity) err.amenity = "Amenity is required";
    if (!form.date) err.date = "Booking date is required";
    if (!(Number(form.duration) > 0)) err.duration = "Enter a valid duration";
    if (!form.startTime) err.startTime = "Start time is required";
    if (!form.endTime) err.endTime = "End time is required";
    else if (form.startTime && form.endTime <= form.startTime) err.endTime = "Must be after start time";
    if (!(Number(form.capacity) > 0)) err.capacity = "Enter a valid number";
    else if (Number(form.capacity) < slot.booked) err.capacity = `Cannot be less than booked count (${slot.booked})`;
    if (!form.status) err.status = "Slot availability is required";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    const capacity = Number(form.capacity);

    // TODO: add the API call here
    onSave({
      ...slot,
      amenity: form.amenity,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      capacity,
      // Remaining is recalculated only when the capacity was changed
      remaining: capacity !== slot.capacity ? Math.max(capacity - slot.booked, 0) : slot.remaining,
      status: form.status as Slot["status"],
    });
    onClose();
  };

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full width on mobile, max-w-md from sm screens */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white sm:text-base">Edit Slot</h2>
            <p className="text-[10px] text-slate-400 sm:text-xs">Green Meadows Co-operative Housing Society</p>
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

        {/* Scrollable body */}
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          {/* Section heading with the blue accent bar */}
          <div className="mb-2 border-l-2 border-blue-500 pl-2">
            <h3 className="text-xs font-semibold text-white">Details</h3>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            <Field label="Amenity" error={errors.amenity}>
              <Select value={form.amenity} options={amenities} error={!!errors.amenity} onChange={(v) => set("amenity", v)} />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Booking Date" error={errors.date}>
                <IconInput type="date" value={form.date} placeholder="Pick A Date" error={!!errors.date} onChange={(v) => set("date", v)} />
              </Field>
              <Field label="Slot Duration (minutes)" error={errors.duration}>
                <input
                  type="number"
                  min={1}
                  value={form.duration}
                  onChange={(e) => changeDuration(e.target.value)}
                  className={inputCls(!!errors.duration)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Start Time" error={errors.startTime}>
                <IconInput type="time" value={form.startTime} error={!!errors.startTime} onChange={changeStart} />
              </Field>
              <Field label="End Time" error={errors.endTime}>
                <IconInput type="time" value={form.endTime} error={!!errors.endTime} onChange={changeEnd} />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Maximum Booking Capacity" error={errors.capacity}>
                <input
                  type="number"
                  min={1}
                  value={form.capacity}
                  onChange={(e) => set("capacity", e.target.value)}
                  className={inputCls(!!errors.capacity)}
                />
              </Field>
              <Field label="Slot Availability" error={errors.status}>
                <Select value={form.status} options={AVAILABILITY} error={!!errors.status} onChange={(v) => set("status", v)} />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same size as ViewPaymentDetailsModal):
            stacked on mobile, side by side from sm screens */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" />
            Save Slot
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}