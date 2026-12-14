"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Calendar, IndianRupee, Save } from "lucide-react";

/* ---------- Types ---------- */

export type PricingEditData = {
  id: number;
  amenity: string;
  pricingType: string;
  timeSlot: string; // example: "1 House Slot"
  residentPrice: number;
  guestPrice: number;
  effectiveDate: string; // format: "YYYY-MM-DD"
  status: string;
};

/* ---------- Dropdown options (replace with API data later) ---------- */

const AMENITIES = ["Clubhouse", "Swimming Pool", "Gym", "Tennis Court", "Banquet Hall"];
const PRICING_TYPES = ["Pricing Slot", "Per Hour", "Per Day", "Flat Rate"];
const STATUSES = ["Active", "Inactive"];

/* ---------- Blank form (every field starts empty) ---------- */

const EMPTY = {
  amenity: "",
  pricingType: "",
  timeSlot: "",
  residentPrice: "",
  guestPrice: "",
  effectiveDate: "",
  status: "",
};

/* ---------- Helpers ---------- */

// "2026-11-28" -> "28 Nov 2026" (empty string if no date)
const formatDate = (date: string) => {
  if (!date) return "";
  const d = new Date(`${date}T00:00:00`);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

/* ---------- Styles (same as EditAmenityDetails) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const inputCls = (error = false) =>
  `w-full rounded-lg border bg-[#0B0E14] px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  }`;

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
  options: string[];
  placeholder: string;
  error?: boolean;
  onChange: (value: string) => void;
}) {
  // Keep the current value visible even if it is not in the list
  const all = value && !options.includes(value) ? [value, ...options] : options;

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8 ${
          value ? "" : "font-normal text-slate-500"
        }`}
      >
        <option value="" disabled hidden>
          {placeholder}
        </option>
        {all.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditPricingDetails({
  pricing,
  onClose,
  onSave,
}: {
  pricing: PricingEditData | null; // null = modal closed
  onClose: () => void;
  onSave: (data: PricingEditData) => void;
}) {
  return (
    <AnimatePresence>
      {pricing && <Body key={pricing.id} pricing={pricing} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  pricing,
  onClose,
  onSave,
}: {
  pricing: PricingEditData;
  onClose: () => void;
  onSave: (data: PricingEditData) => void;
}) {
  // Form starts blank every time the modal opens
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Update one field and clear its error
  const set = (key: keyof typeof form, value: string) => {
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

    // Basic validation
    const err: Record<string, string> = {};
    if (!form.amenity) err.amenity = "Amenity is required";
    if (!form.pricingType) err.pricingType = "Pricing type is required";
    if (!form.timeSlot.trim()) err.timeSlot = "Time slot is required";
    if (form.residentPrice === "" || Number(form.residentPrice) < 0)
      err.residentPrice = "Enter a valid price";
    if (form.guestPrice === "" || Number(form.guestPrice) < 0)
      err.guestPrice = "Enter a valid price";
    if (!form.effectiveDate) err.effectiveDate = "Effective date is required";
    if (!form.status) err.status = "Status is required";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    // TODO: add the API call here
    onSave({
      ...pricing, // keeps the row id
      amenity: form.amenity,
      pricingType: form.pricingType,
      timeSlot: form.timeSlot.trim(),
      residentPrice: Number(form.residentPrice),
      guestPrice: Number(form.guestPrice),
      effectiveDate: form.effectiveDate,
      status: form.status,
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
        {/* Header (same layout as EditAmenityDetails) */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <IndianRupee className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Edit Pricing</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                New prices apply to bookings on or after the effective date.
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

        {/* Scrollable body */}
        <div
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          {/* Section title with left accent bar */}
          <div className="mb-3 border-l-2 border-[#6C63FF] pl-2">
            <h3 className="text-xs font-semibold text-white sm:text-sm">Details</h3>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Amenity */}
            <Field label="Amenity" error={errors.amenity}>
              <Select
                value={form.amenity}
                options={AMENITIES}
                placeholder="Select Amenity"
                error={!!errors.amenity}
                onChange={(v) => set("amenity", v)}
              />
            </Field>

            {/* Pricing Type + Applicable Time Slot */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Pricing Type" error={errors.pricingType}>
                <Select
                  value={form.pricingType}
                  options={PRICING_TYPES}
                  placeholder="Pricing Slot"
                  error={!!errors.pricingType}
                  onChange={(v) => set("pricingType", v)}
                />
              </Field>
              <Field label="Applicable Time Slot" error={errors.timeSlot}>
                <input
                  value={form.timeSlot}
                  onChange={(e) => set("timeSlot", e.target.value)}
                  placeholder="1 House Slot"
                  className={inputCls(!!errors.timeSlot)}
                />
              </Field>
            </div>

            {/* Resident Price + Guest Price */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident Price (₹)" error={errors.residentPrice}>
                <input
                  type="number"
                  min={0}
                  value={form.residentPrice}
                  onChange={(e) => set("residentPrice", e.target.value)}
                  placeholder="00"
                  className={inputCls(!!errors.residentPrice)}
                />
              </Field>
              <Field label="Guest Price (₹ per guest)" error={errors.guestPrice}>
                <input
                  type="number"
                  min={0}
                  value={form.guestPrice}
                  onChange={(e) => set("guestPrice", e.target.value)}
                  placeholder="00"
                  className={inputCls(!!errors.guestPrice)}
                />
              </Field>
            </div>

            {/* Effective Date + Status */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Effective Date" error={errors.effectiveDate}>
                <div className="relative">
                  {/* Visible text: formatted date or placeholder */}
                  <div
                    className={`${inputCls(!!errors.effectiveDate)} flex items-center justify-between pr-3 ${
                      form.effectiveDate ? "text-white" : "font-normal text-slate-300"
                    }`}
                  >
                    <span className="truncate">{formatDate(form.effectiveDate) || "Pick A Date"}</span>
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </div>
                  {/* Transparent native date input on top (opens the picker on click) */}
                  <input
                    type="date"
                    value={form.effectiveDate}
                    onChange={(e) => set("effectiveDate", e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    aria-label="Effective Date"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0 scheme-dark"
                  />
                </div>
              </Field>
              <Field label="Status" error={errors.status}>
                <Select
                  value={form.status}
                  options={STATUSES}
                  placeholder="Select Status"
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