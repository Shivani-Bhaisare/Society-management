"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Calendar, Save } from "lucide-react";
import type { Pricing } from "@/Components/AmenityPricing";

/* ---------- Dropdown options (replace with API data later) ---------- */

const DEFAULT_AMENITIES = ["Clubhouse", "Badminton Court", "Community Hall", "Gymnasium", "Party Lawn", "Swimming Pool"];
const PRICING_TYPES = ["Per Slot", "Per Person", "Free"];
const STATUSES: Pricing["status"][] = ["Active", "Scheduled"];

const EMPTY = {
  amenity: "",
  pricingType: "",
  slots: "",
  residentPrice: "",
  guestPrice: "",
  effectiveDate: "",
  status: "",
};

/* ---------- Format helpers ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-10" -> "10 Nov 2026"
const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};

// "10 Nov 2026" -> "2026-11-10" (prefills the date input in edit mode)
const parseDate = (text: string) => {
  const [d, mon, y] = text.split(" ");
  const m = MONTHS.indexOf(mon);
  if (!d || !y || m === -1) return "";
  return `${y}-${String(m + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
};

// "₹120" -> "120", "₹50 / Guest" -> "50", "Free" / "--" -> "" (edit mode)
const parsePrice = (text: string) => text.replace(/[^\d.]/g, "");

// Convert a saved pricing row into form values (edit mode)
const toForm = (p: Pricing): typeof EMPTY => ({
  amenity: p.amenity,
  pricingType: p.pricingType,
  slots: p.slots,
  residentPrice: parsePrice(p.residentPrice),
  guestPrice: parsePrice(p.guestPrice),
  effectiveDate: parseDate(p.effectiveDate),
  status: p.status,
});

/* ---------- Styles (same as NewReservationAmenityModal) ---------- */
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
  amenities?: string[]; // amenity names for the dropdown
  pricing?: Pricing | null; // pass a row to open in edit mode (prefilled), leave empty for add mode
  onClose: () => void;
  // Called with the new / updated pricing row (the id is handled by the parent)
  onSave: (data: Omit<Pricing, "id">) => void;
};

export default function PricingModal({ open, amenities = DEFAULT_AMENITIES, pricing = null, onClose, onSave }: Props) {
  return (
    <AnimatePresence>
      {open && <Body amenities={amenities} pricing={pricing} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({ amenities, pricing, onClose, onSave }: Required<Omit<Props, "open">>) {
  // Edit mode when a pricing row is passed
  const isEdit = !!pricing;

  // Form starts blank in add mode, prefilled in edit mode
  const [form, setForm] = useState(pricing ? toForm(pricing) : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // "Free" pricing does not need any amount
  const isFree = form.pricingType === "Free";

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

    const resident = Number(form.residentPrice);
    const guest = Number(form.guestPrice);

    const err: Record<string, string> = {};
    if (!form.amenity) err.amenity = "Amenity is required";
    if (!form.pricingType) err.pricingType = "Pricing type is required";
    if (!form.slots.trim()) err.slots = "Time slot is required";
    if (!isFree && (form.residentPrice === "" || resident < 0)) err.residentPrice = "Enter a valid price";
    if (!isFree && guest < 0) err.guestPrice = "Enter a valid price";
    if (!form.effectiveDate) err.effectiveDate = "Effective date is required";
    if (!form.status) err.status = "Status is required";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    // TODO: add the API call here
    onSave({
      amenity: form.amenity,
      pricingType: form.pricingType,
      slots: form.slots.trim(),
      residentPrice: isFree || resident === 0 ? "Free" : `₹${resident}`,
      guestPrice: isFree || guest === 0 ? "--" : `₹${guest} / Guest`,
      effectiveDate: formatDate(form.effectiveDate),
      status: form.status as Pricing["status"],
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
            <h2 className="truncate text-sm font-bold sm:text-base">{isEdit ? "Edit Pricing" : "Add Pricing"}</h2>
            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">New prices apply to bookings on or after the effective date.</p>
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
                options={amenities.map((a) => ({ value: a, label: a }))}
                error={!!errors.amenity}
                onChange={(v) => set("amenity", v)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Pricing Type" error={errors.pricingType}>
                <Select
                  value={form.pricingType}
                  placeholder="Pricing Slot"
                  options={PRICING_TYPES.map((t) => ({ value: t, label: t }))}
                  error={!!errors.pricingType}
                  onChange={(v) => set("pricingType", v)}
                />
              </Field>
              <Field label="Applicable Time Slot" error={errors.slots}>
                <input
                  type="text"
                  value={form.slots}
                  onChange={(e) => set("slots", e.target.value)}
                  placeholder="All Slot"
                  aria-label="Applicable time slot"
                  className={inputCls(!!errors.slots)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Resident Price (₹)" error={errors.residentPrice}>
                <input
                  type="number"
                  min={0}
                  value={isFree ? "" : form.residentPrice}
                  onChange={(e) => set("residentPrice", e.target.value)}
                  disabled={isFree}
                  placeholder="00"
                  aria-label="Resident price"
                  className={`${inputCls(!!errors.residentPrice)} disabled:cursor-not-allowed disabled:opacity-50`}
                />
              </Field>
              <Field label="Guest Price (₹ per guest)" error={errors.guestPrice}>
                <input
                  type="number"
                  min={0}
                  value={isFree ? "" : form.guestPrice}
                  onChange={(e) => set("guestPrice", e.target.value)}
                  disabled={isFree}
                  placeholder="00"
                  aria-label="Guest price"
                  className={`${inputCls(!!errors.guestPrice)} disabled:cursor-not-allowed disabled:opacity-50`}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Effective Date" error={errors.effectiveDate}>
                <div className="relative">
                  <input
                    type="date"
                    value={form.effectiveDate}
                    onChange={(e) => set("effectiveDate", e.target.value)}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    aria-label="Effective date"
                    className={`${inputCls(!!errors.effectiveDate)} ${pickerCls}`}
                  />
                  <Calendar className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>
              <Field label="Status" error={errors.status}>
                <Select
                  value={form.status}
                  placeholder="Select Status"
                  options={STATUSES.map((s) => ({ value: s, label: s }))}
                  error={!!errors.status}
                  onChange={(v) => set("status", v)}
                />
              </Field>
            </div>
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
            <Save className="h-3 w-3" />
            {isEdit ? "Save Slot" : "Save Pricing"}
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}