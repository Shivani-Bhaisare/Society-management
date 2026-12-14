"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Calendar, Clock, CalendarPlus } from "lucide-react";
import type { Booking } from "@/Components/AmenityBookings";

/* ---------- Sample data (replace with API data later) ---------- */

// Amenity name -> booking amount in rupees
const AMENITY_PRICES: Record<string, number> = {
  Clubhouse: 1750,
  "Community Hall": 5000,
  "Badminton Court": 3000,
  "Swimming Pool": 1000,
  "Party Lawn": 5000,
  "Yoga-Meditation Room": 10000,
};

const RESIDENTS = [
  { name: "Neha Joshi", flat: "A-014" },
  { name: "Anil Kumar", flat: "A-204" },
  { name: "Priya Nair", flat: "B-105" },
  { name: "Karan Joshi", flat: "C-201" },
  { name: "Deepa Rao", flat: "F-204" },
  { name: "Vikram Shah", flat: "G-204" },
  { name: "Sunita Das", flat: "S-204" },
];

const EMPTY = { amenity: "", date: "", time: "", flat: "", guests: "" };

/* ---------- Format helpers ---------- */

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

// "2026-11-20" -> "20-Nov-26"
const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d}-${months[Number(m) - 1]}-${y.slice(2)}`;
};

// "23:00" -> "11:00 PM"
const formatTime = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

/* ---------- Styles (same as ViewAmcDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const inputCls = (error = false) =>
  `w-full rounded-md border bg-[#10131A] px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Hides the native date / time icon but keeps the whole right side clickable
const pickerCls =
  "min-h-9 pr-9 sm:min-h-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";

/* ---------- Small form parts ---------- */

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

// Dropdown with a placeholder and a chevron icon
function Select({
  value,
  options,
  placeholder,
  error,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  placeholder: string;
  error?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8 ${value ? "" : "font-normal text-slate-500"}`}
      >
        <option value="" disabled hidden>{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#10131A] text-white">
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

// Section heading with the blue accent bar on the left
function SectionTitle({ title, className = "" }: { title: string; className?: string }) {
  return (
    <div className={`mb-3 flex items-center gap-2 ${className}`}>
      <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
      <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

type Props = {
  open: boolean;
  onClose: () => void;
  // Called with the new booking (id and booking ID are added by the parent)
  onCreate: (data: Omit<Booking, "id" | "bookingId">) => void;
};

export default function NewReservationAmenityModal({ open, onClose, onCreate }: Props) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onCreate={onCreate} />}
    </AnimatePresence>
  );
}

function Body({ onClose, onCreate }: Omit<Props, "open">) {
  // Form starts blank every time the modal opens
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const amount = AMENITY_PRICES[form.amenity];

  // Update one field and clear its error
  const set = (key: keyof typeof EMPTY, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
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
    if (!form.time) err.time = "Time slot is required";
    if (!form.flat) err.flat = "Resident is required";
    if (!Number.isInteger(Number(form.guests)) || Number(form.guests) < 1) err.guests = "Enter a valid number";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    const resident = RESIDENTS.find((r) => r.flat === form.flat)!;

    // TODO: add the API call here
    onCreate({
      amenity: form.amenity,
      resident: resident.name,
      flat: resident.flat,
      date: formatDate(form.date),
      slot: formatTime(form.time),
      guests: Number(form.guests),
      amount: rupees(amount),
      payment: "Pending",
      status: "Pending",
    });
    onClose();
  };

  return createPortal(
    // Dark backdrop. Click outside closes the modal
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
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold sm:text-base">New Reservation</h2>
            <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs">Green Meadows Co-operative Housing Society</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pt-4 sm:px-4 lg:px-5 ${noScrollbar}`}>
          <SectionTitle title="Details" />
          <div className="flex flex-col gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <Field label="Amenity" error={errors.amenity}>
              <Select
                value={form.amenity}
                placeholder="Select Amenity"
                options={Object.keys(AMENITY_PRICES).map((a) => ({ value: a, label: a }))}
                error={!!errors.amenity}
                onChange={(v) => set("amenity", v)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Booking Date" error={errors.date}>
                <div className="relative">
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => set("date", e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    aria-label="Booking date"
                    className={`${inputCls(!!errors.date)} ${pickerCls}`}
                  />
                  <Calendar className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>

              <Field label="Available Time Slot" error={errors.time}>
                <div className="relative">
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => set("time", e.target.value)}
                    aria-label="Available time slot"
                    className={`${inputCls(!!errors.time)} ${pickerCls} ${form.time ? "" : "text-slate-500"}`}
                  />
                  <Clock className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident / Flat" error={errors.flat}>
                <Select
                  value={form.flat}
                  placeholder="Select Resident"
                  options={RESIDENTS.map((r) => ({ value: r.flat, label: `${r.name} ${r.flat}` }))}
                  error={!!errors.flat}
                  onChange={(v) => set("flat", v)}
                />
              </Field>
              <Field label="Number of Guests" error={errors.guests}>
                <input
                  type="number"
                  min={1}
                  value={form.guests}
                  onChange={(e) => set("guests", e.target.value)}
                  aria-label="Number of guests"
                  className={inputCls(!!errors.guests)}
                />
              </Field>
            </div>
          </div>

          <SectionTitle title="Total Payment" className="mt-5" />
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
            <span className="text-[10px] text-slate-400 sm:text-[11px]">Booking amount</span>
            <span className="text-[11px] font-semibold text-amber-400 sm:text-xs">{amount ? rupees(amount) : "₹0"}</span>
          </div>

          {/* Bottom spacing so the card does not touch the footer */}
          <div className="h-4 sm:h-5" />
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
            <CalendarPlus className="h-3 w-3" />
            Create Reservation
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}