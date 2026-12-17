"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, CalendarClock, Save } from "lucide-react";
import { configureSlotSchema } from "@/lib/validations/configureSlot.schema";

/* ---------- Types ---------- */

export type NewSlotData = {
  amenity: string;
  date: string; // yyyy-mm-dd
  duration: number; // minutes
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  capacity: number;
  status: "Available" | "Full" | "Closed";
};

/* ---------- Dropdown options (replace with API data later) ---------- */

const DEFAULT_AMENITIES = ["Clubhouse", "Swimming Pool", "Badminton Court", "Indoor Games Room", "Party Lawn", "Tennis Court"];
const AVAILABILITY: NewSlotData["status"][] = ["Available", "Full", "Closed"];

const EMPTY = {
  amenity: "",
  date: "",
  duration: "",
  startTime: "",
  endTime: "",
  capacity: "",
  status: "",
};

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
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const inputCls = (error = false) =>
  `w-full rounded-lg border bg-[#0B0E14] min-h-9 px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:min-h-10 sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Label + input + error text
function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    // data-invalid is used to scroll to the first error on submit
    <div className="min-w-0" data-invalid={error ? "true" : undefined}>
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>}
    </div>
  );
}

// Dropdown with a chevron icon (blank until the user picks a value)
function Select({
  value,
  options,
  placeholder,
  error,
  onChange,
}: {
  value: string;
  options: string[];
  placeholder: string;
  error?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8`}
      >
        <option value="" disabled hidden>{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

type Props = {
  open: boolean;
  amenities?: string[]; // amenity names for the dropdown
  onClose: () => void;
  onSave: (data: NewSlotData) => void;
};

export default function ConfigureSlotModal({ open, amenities = DEFAULT_AMENITIES, onClose, onSave }: Props) {
  return (
    <AnimatePresence>
      {open && <Body amenities={amenities} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({ amenities, onClose, onSave }: Required<Omit<Props, "open">>) {
  // Form starts blank every time the modal opens
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null);

  // Update one field and clear its error
  const set = (key: keyof typeof EMPTY, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };

  // Start time or duration changed: end time follows (start + duration)
  const setStartOrDuration = (key: "startTime" | "duration", value: string) => {
    setForm((p) => {
      const next = { ...p, [key]: value };
      if (next.startTime && Number(next.duration) > 0) {
        next.endTime = fromMinutes(toMinutes(next.startTime) + Number(next.duration));
      }
      return next;
    });
    setErrors((p) => ({ ...p, [key]: "", endTime: "" }));
  };

  // End time changed: duration follows (end - start)
  const setEnd = (value: string) => {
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

    // Validate the form using the zod schema
    const err: Record<string, string> = {};
    const result = configureSlotSchema.safeParse(form);
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !err[key]) err[key] = issue.message;
      }
    }
    setErrors(err);

    if (Object.keys(err).length > 0) {
      // Scroll to the first field with an error
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    // TODO: add the API call here
    onSave({
      amenity: form.amenity,
      date: form.date,
      duration: Number(form.duration),
      startTime: form.startTime,
      endTime: form.endTime,
      capacity: Number(form.capacity),
      status: form.status as NewSlotData["status"],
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
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <CalendarClock className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Configure slot</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">Green Meadows Co-operative Housing Society</p>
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

        {/* Scrollable body */}
        <div
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          {/* Section heading with the blue accent bar */}
          <div className="mb-2 border-l-2 border-blue-500 pl-2">
            <h3 className="text-xs font-semibold text-white">Details</h3>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            <Field label="Amenity" error={errors.amenity}>
              <Select
                value={form.amenity}
                options={amenities}
                placeholder="Select Amenity"
                error={!!errors.amenity}
                onChange={(v) => set("amenity", v)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Booking Date" error={errors.date}>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => set("date", e.target.value)}
                  className={inputCls(!!errors.date)}
                />
              </Field>
              <Field label="Slot Duration (minutes)" error={errors.duration}>
                <input
                  type="number"
                  min={1}
                  value={form.duration}
                  onChange={(e) => setStartOrDuration("duration", e.target.value)}
                  className={inputCls(!!errors.duration)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Start Time" error={errors.startTime}>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setStartOrDuration("startTime", e.target.value)}
                  className={inputCls(!!errors.startTime)}
                />
              </Field>
              <Field label="End Time" error={errors.endTime}>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setEnd(e.target.value)}
                  className={inputCls(!!errors.endTime)}
                />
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
                <Select
                  value={form.status}
                  options={AVAILABILITY}
                  placeholder="Select Availability"
                  error={!!errors.status}
                  onChange={(v) => set("status", v)}
                />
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