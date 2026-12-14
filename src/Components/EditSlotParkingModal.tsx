"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, ParkingSquare } from "lucide-react";

/* ---------- Types ---------- */

export type SlotParkingEditData = {
  slotId: string; // e.g. "P-A-001"
  parkingType: string;
  parkingLevel: string;
  tower: string;
  slotSize: string;
  slotLocation: string;
  status: string;
  remarks: string;
};

/* ---------- Dropdown options (replace with API data later) ---------- */

const PARKING_TYPES = ["Covered", "Open", "Two-Wheeler", "Visitor"];
const PARKING_LEVELS = ["Ground Floor", "Basement 1", "Basement 2", "Podium"];
const TOWERS = ["Tower A", "Tower B", "Tower C", "Tower D"];
const STATUSES = ["Available", "Occupied", "Reserved", "Under Maintenance"];

/* ---------- Styles (same as EditStaffMemberModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const inputCls =
  "w-full rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs";

// Section heading with the blue accent bar on the left
function SectionTitle({ title, className = "" }: { title: string; className?: string }) {
  return (
    <div className={`mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
        <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
      </div>
    </div>
  );
}

// Bordered box that groups the fields of one section
function SectionCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
      {children}
    </div>
  );
}

// Label + input
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">{label}</label>
      {children}
    </div>
  );
}

// Dropdown with a chevron icon
function Select({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: string[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} cursor-pointer appearance-none pr-8 ${value ? "" : "font-normal text-slate-500"}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">
          {placeholder}
        </option>
        {options.map((o) => (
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

export default function EditSlotParkingModal({
  slot,
  onClose,
  onSave,
}: {
  slot: SlotParkingEditData | null; // null = modal closed
  onClose: () => void;
  onSave: (data: SlotParkingEditData) => void;
}) {
  return (
    <AnimatePresence>
      {slot && <Body key={slot.slotId} slot={slot} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  slot,
  onClose,
  onSave,
}: {
  slot: SlotParkingEditData;
  onClose: () => void;
  onSave: (data: SlotParkingEditData) => void;
}) {
  // Form state (all inputs start blank)
  const [form, setForm] = useState({
    slotId: "",
    parkingType: "",
    parkingLevel: "",
    tower: "",
    slotSize: "",
    slotLocation: "",
    status: "",
    remarks: "",
  });

  // Update one field
  const set = (key: keyof typeof form, value: string) => {
    setForm((p) => ({ ...p, [key]: value }));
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

    // TODO: add the API call here
    onSave({
      ...slot,
      ...form,
      slotId: form.slotId.trim().toUpperCase(),
      slotSize: form.slotSize.trim(),
      slotLocation: form.slotLocation.trim(),
      remarks: form.remarks.trim(),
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
              <ParkingSquare className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Edit Slot {slot.slotId}</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Link a slot to a flat, a resident and a registered vehicle from the Vehicle Master.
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
        <div className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 lg:px-5 ${noScrollbar}`}>
          {/* Section 1: Slot Information */}
          <SectionTitle title="Slot Information" />
          <SectionCard>
            <Field label="Parking Slot ID">
              <input
                value={form.slotId}
                onChange={(e) => set("slotId", e.target.value.toUpperCase())}
                placeholder="e.g. P-A-001"
                className={inputCls}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Parking Type">
                <Select
                  value={form.parkingType}
                  options={PARKING_TYPES}
                  placeholder="Select parking type"
                  onChange={(v) => set("parkingType", v)}
                />
              </Field>
              <Field label="Parking Level">
                <Select
                  value={form.parkingLevel}
                  options={PARKING_LEVELS}
                  placeholder="Select parking level"
                  onChange={(v) => set("parkingLevel", v)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Tower / Block">
                <Select
                  value={form.tower}
                  options={TOWERS}
                  placeholder="Select tower / block"
                  onChange={(v) => set("tower", v)}
                />
              </Field>
              <Field label="Slot Size (optional)">
                <input
                  value={form.slotSize}
                  maxLength={30}
                  onChange={(e) => set("slotSize", e.target.value)}
                  placeholder="e.g. 2.5m * 5.0m"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Slot Location">
              <input
                value={form.slotLocation}
                maxLength={60}
                onChange={(e) => set("slotLocation", e.target.value)}
                placeholder="e.g. Bay 3 Row B"
                className={inputCls}
              />
            </Field>
          </SectionCard>

          {/* Section 2: Initial Status */}
          <SectionTitle title="Initial Status" className="mt-5" />
          <SectionCard>
            <Field label="Status">
              <Select
                value={form.status}
                options={STATUSES}
                placeholder="Select status"
                onChange={(v) => set("status", v)}
              />
            </Field>

            <Field label="Remarks">
              <textarea
                rows={3}
                maxLength={250}
                value={form.remarks}
                onChange={(e) => set("remarks", e.target.value)}
                placeholder="Any Note about this Slot"
                className={`${inputCls} resize-none ${noScrollbar}`}
              />
            </Field>
          </SectionCard>
          <div className="h-3" />
        </div>

        {/* Footer buttons (same style as AddTowerModal footer, fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Cancel = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          {/* Save Changes = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}