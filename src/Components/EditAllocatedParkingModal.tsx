"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronsUpDown, ParkingSquare, Search, Check, CalendarDays } from "lucide-react";

/* ---------- Types ---------- */

export type AllocatedParkingEditData = {
  slotId: string; // e.g. "P-A-001"
  flat: string; // e.g. "A-001"
  resident: string; // e.g. "Priya Joshi"
  vehicle: string; // e.g. "MP 04 GS 4455"
  allocatedDate: string; // yyyy-mm-dd
  remarks: string;
};

// One row inside a search list (left = value, right = extra info)
type ListOption = { value: string; meta: string };

/* ---------- Dropdown options (replace with API data later) ---------- */

const PARKING_SLOTS = ["P-A-001", "P-A-002", "P-A-003", "P-A-004", "P-A-005", "P-A-006"];
const FLATS = ["A-001", "A-002", "A-101", "A-102", "A-103", "A-104"];

const RESIDENTS: ListOption[] = [
  { value: "Priya Joshi", meta: "Owner" },
  { value: "Amit Shetty", meta: "Tenant" },
];

const VEHICLES: ListOption[] = [
  { value: "MP 04 GS 4455", meta: "Car - Maruti Swift" },
  { value: "DL 50 AB 4458", meta: "Parking At P-A 005" },
];

/* ---------- Styles (same as EditSlotParkingModal) ---------- */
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

// Dropdown with the up / down chevron icon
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
      <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

// Dropdown with a search box + checkbox rows (list opens when the dropdown is clicked)
function SearchSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string;
  options: ListOption[];
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // Close the dropdown when clicking outside of it
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Filter rows by value or meta text
  const q = query.trim().toLowerCase();
  const filtered = options.filter((o) => `${o.value} ${o.meta}`.toLowerCase().includes(q));

  return (
    <div ref={ref} className="relative">
      {/* Dropdown button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${inputCls} relative cursor-pointer truncate pr-8 text-left ${
          open ? "border-[#6C63FF]" : ""
        } ${value ? "" : "font-normal text-slate-500"}`}
      >
        {value || placeholder}
        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </button>

      {/* Dropdown list (opens below the button) */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full z-20 mt-1.5 rounded-lg border border-[#272D39] bg-[#0B0E14] p-1.5 shadow-2xl"
          >
            {/* Search box */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-md border border-[#272D39] bg-[#10131A] py-1.5 pl-7 pr-2 text-[10px] text-white outline-none placeholder:text-slate-500 focus:border-[#6C63FF] sm:text-[11px]"
              />
            </div>

            {/* Option rows */}
            <ul className={`mt-1 max-h-28 overflow-y-auto ${noScrollbar}`}>
              {filtered.length === 0 && (
                <li className="px-2 py-2 text-center text-[10px] text-slate-500">No results found</li>
              )}
              {filtered.map((o) => {
                const checked = o.value === value;
                return (
                  <li key={o.value} className="border-t border-[#272D39] first:border-t-0">
                    <button
                      type="button"
                      onClick={() => {
                        onChange(checked ? "" : o.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-left hover:bg-white/5"
                    >
                      <span className="flex shrink-0 items-center gap-2">
                        {/* Checkbox */}
                        <span
                          className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-[3px] border ${
                            checked ? "border-[#6C63FF] bg-[#6C63FF]" : "border-slate-500"
                          }`}
                        >
                          {checked && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                        </span>
                        <span className="whitespace-nowrap text-[10px] text-white sm:text-[11px]">{o.value}</span>
                      </span>
                      <span className="min-w-0 truncate text-[9px] text-slate-400 sm:text-[10px]">{o.meta}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Date input with a calendar icon (shows dd-mm-yyyy)
function DateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // Open the native date picker on click (where supported)
          try {
            e.currentTarget.showPicker?.();
          } catch {}
        }}
        className={`${inputCls} relative cursor-pointer pr-9 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`}
      />
      <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditAllocatedParkingModal({
  allocation,
  onClose,
  onSave,
}: {
  allocation: AllocatedParkingEditData | null; // null = modal closed
  onClose: () => void;
  onSave: (data: AllocatedParkingEditData) => void;
}) {
  return (
    <AnimatePresence>
      {allocation && (
        <Body key={allocation.slotId} allocation={allocation} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  );
}

function Body({
  allocation,
  onClose,
  onSave,
}: {
  allocation: AllocatedParkingEditData;
  onClose: () => void;
  onSave: (data: AllocatedParkingEditData) => void;
}) {
  // Form state (all inputs start blank)
  const [form, setForm] = useState({
    slotId: "",
    flat: "",
    resident: "",
    vehicle: "",
    allocatedDate: "",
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
      ...allocation,
      ...form,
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
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Edit Allocated · {allocation.slotId}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Link a slot to a flat, its resident and a registered vehicle from the Vehicle Master.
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
          {/* Section: Slot Information */}
          <SectionTitle title="Slot Information" />
          <SectionCard>
            {/* Row 1: Parking Slot + Flat / Unit */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Parking Slot">
                <Select
                  value={form.slotId}
                  options={PARKING_SLOTS}
                  placeholder="Select parking slot"
                  onChange={(v) => set("slotId", v)}
                />
              </Field>
              <Field label="Flat / Unit">
                <Select
                  value={form.flat}
                  options={FLATS}
                  placeholder="Select flat / unit"
                  onChange={(v) => set("flat", v)}
                />
              </Field>
            </div>

            {/* Row 2: Owner / Resident + Registered Vehicle (dropdown with search) */}
            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
              <Field label="Owner / Resident">
                <SearchSelect
                  value={form.resident}
                  options={RESIDENTS}
                  placeholder="Select owner / resident"
                  onChange={(v) => set("resident", v)}
                />
              </Field>
              <Field label="Registered Vehicle">
                <SearchSelect
                  value={form.vehicle}
                  options={VEHICLES}
                  placeholder="Select vehicle"
                  onChange={(v) => set("vehicle", v)}
                />
              </Field>
            </div>

            {/* Allocated Date */}
            <Field label="Allocated Date">
              <DateInput value={form.allocatedDate} onChange={(v) => set("allocatedDate", v)} />
            </Field>

            {/* Remarks */}
            <Field label="Remarks (optional)">
              <textarea
                rows={3}
                maxLength={250}
                value={form.remarks}
                onChange={(e) => set("remarks", e.target.value)}
                placeholder="e.g. Second Car. Approved by Committee"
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
          {/* Save Allocated = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Save Allocated
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}