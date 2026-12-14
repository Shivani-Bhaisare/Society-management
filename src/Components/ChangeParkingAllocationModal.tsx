// File: ChangeParkingAllocationModal.tsx
"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowLeftRight, ClipboardList, Building2, Car, ChevronDown } from "lucide-react";
import type { ParkingRecord } from "./SocietyParking";

/* ---------- Types ---------- */

// Data sent to onConfirm when the form is saved
export type ChangeAllocationPayload = {
  slotId: number; // parking slot that is being changed
  tower: string;
  floor: string;
  unit: string;
  vehicle: string; // empty = no vehicle linked
  endCurrent: boolean; // end the current allocation today (kept in the allocation history)
};

type FormValues = {
  tower: string;
  floor: string;
  unit: string;
  vehicle: string;
};

/* ---------- Data (replace with API data later) ---------- */

const DEFAULT_TOWERS = ["Tower A", "Tower B", "Tower C"];
const DEFAULT_FLOORS = ["Ground Floor", "First Floor", "Second Floor", "Third Floor"];
const DEFAULT_UNITS = ["A - 001", "A - 002", "A - 021", "A - 201", "A - 301"];
const DEFAULT_VEHICLES = ["MP 04 SG 4486", "MH 12 AB 4521"];

// "MP-04-SG-4486" -> "MP 04 SG 4486"
const formatVehicle = (v?: string) => (v ? v.replace(/-/g, " ") : "");

// "P- 001" -> "P-001"
const formatSlot = (s: string) => s.replace(/\s+/g, "");

/* ---------- Styles (same as ViewTowerDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Divider and spacing above every section except the first
const NEXT_SECTION = "mt-5 border-t border-[#272D39] pt-4";

// Section heading (small icon box + title)
function SectionHead({
  icon: Icon,
  title,
  className = "",
}: {
  icon: React.ElementType;
  title: string;
  className?: string;
}) {
  return (
    <div className={`mb-3 flex items-center gap-2.5 ${className}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h3 className="text-xs font-bold sm:text-sm">{title}</h3>
    </div>
  );
}

// Dark card that holds the rows of the summary
function RowsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-3 sm:px-3.5">
      {children}
    </div>
  );
}

// One "label ........ value" row inside a card
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2.5 first:border-t-0 first:pt-0 last:pb-0 sm:py-3 sm:last:pb-0">
      <span className="shrink-0 text-[10px] text-slate-400 sm:text-[11px]">{label}</span>
      <span className="min-w-0 break-words text-right text-[11px] font-semibold text-white sm:text-xs">
        {value || "--"}
      </span>
    </div>
  );
}

// Card that holds the form fields of one section
function FormCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#272D39] p-3 sm:p-3.5">{children}</div>
  );
}

// Select box (blank until the user chooses a value)
const selectCls = (err?: string) =>
  `w-full cursor-pointer appearance-none rounded-md border bg-[#0B0E14] py-2 pl-2.5 pr-8 text-[11px] outline-none transition-colors focus:border-[#6C63FF] sm:text-xs ${
    err ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Label + select + error text
function SelectField({
  label,
  value,
  onChange,
  placeholder,
  options,
  error,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  options: string[];
  error?: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] font-semibold text-white sm:text-[11px]">
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${selectCls(error)} ${value ? "text-white" : "text-slate-500"}`}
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
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ChangeParkingAllocationModal({
  record,
  onClose,
  onConfirm,
  towers = DEFAULT_TOWERS,
  floors = DEFAULT_FLOORS,
  units = DEFAULT_UNITS,
  vehicles = DEFAULT_VEHICLES,
}: {
  record: ParkingRecord | null; // null = modal closed
  onClose: () => void;
  onConfirm?: (data: ChangeAllocationPayload) => void;
  towers?: string[];
  floors?: string[];
  units?: string[];
  vehicles?: string[];
}) {
  return (
    <AnimatePresence>
      {record && (
        <Body
          key={record.id}
          record={record}
          onClose={onClose}
          onConfirm={onConfirm}
          towers={towers}
          floors={floors}
          units={units}
          vehicles={vehicles}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  record,
  onClose,
  onConfirm,
  towers,
  floors,
  units,
  vehicles,
}: {
  record: ParkingRecord;
  onClose: () => void;
  onConfirm?: (data: ChangeAllocationPayload) => void;
  towers: string[];
  floors: string[];
  units: string[];
  vehicles: string[];
}) {
  // All inputs start blank. The "end current allocation" box starts ticked (same as the design)
  const [v, setV] = useState<FormValues>({ tower: "", floor: "", unit: "", vehicle: "" });
  const [endCurrent, setEndCurrent] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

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

  // Update one field and clear its error
  const setField = (key: keyof FormValues) => (value: string) => {
    setV((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };

  // Tower, floor and unit are required. Vehicle is optional
  function validate() {
    const err: Record<string, string> = {};
    if (!v.tower) err.tower = "Select a tower or block";
    if (!v.floor) err.floor = "Select a floor";
    if (!v.unit) err.unit = "Select a flat / unit";
    setErrors(err);
    return Object.keys(err).length === 0;
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!validate()) return;
    // TODO: add the API call here
    onConfirm?.({ slotId: record.id, ...v, endCurrent });
    onClose();
  }

  const currentUnit = record.unit ?? "";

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
      {/* Modal: centered, full width on mobile, max-w-md from sm screens */}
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
              <ArrowLeftRight className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Change Parking Allocation
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                {currentUnit
                  ? `This parking slot is currently assigned to ${currentUnit}. Confirm whether you want to change its allocation.`
                  : "This parking slot is not allocated yet. Choose where you want to allocate it."}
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

        {/* Scrollable body (scrollbar hidden) */}
        <div
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Section: current allocation (read-only) */}
            <SectionHead icon={ClipboardList} title="Current Allocation" />
            <RowsCard>
              <Row label="Parking Slot" value={formatSlot(record.slot)} />
              <Row label="Current Unit" value={currentUnit} />
              <Row label="Current Vehicle" value={formatVehicle(record.vehicle)} />
            </RowsCard>

            {/* Section: New Allocation */}
            <SectionHead icon={Building2} title="New Allocation" className={NEXT_SECTION} />
            <FormCard>
              <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
                <SelectField
                  label="Tower / Block"
                  value={v.tower}
                  onChange={setField("tower")}
                  placeholder="Select Tower or Block"
                  options={towers}
                  error={errors.tower}
                />
                <SelectField
                  label="Floor"
                  value={v.floor}
                  onChange={setField("floor")}
                  placeholder="Select Floor"
                  options={floors}
                  error={errors.floor}
                />
                <SelectField
                  label="Unit / Flat Number"
                  value={v.unit}
                  onChange={setField("unit")}
                  placeholder="Select Flat / Unit"
                  options={units}
                  error={errors.unit}
                  className="min-[400px]:col-span-2"
                />
              </div>
            </FormCard>

            {/* Section: Vehicle Association */}
            <SectionHead icon={Car} title="Vehicle Association" className={NEXT_SECTION} />
            <FormCard>
              <SelectField
                label="Vehicle"
                value={v.vehicle}
                onChange={setField("vehicle")}
                placeholder="No Vehicle Linked"
                options={vehicles}
              />
            </FormCard>

            {/* End the current allocation (dashed box) */}
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-dashed border-[#272D39] px-3 py-2.5 sm:px-3.5">
              <input
                type="checkbox"
                checked={endCurrent}
                onChange={(e) => setEndCurrent(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#6C63FF]"
              />
              <span className="text-[10px] text-slate-300 sm:text-[11px]">
                {currentUnit
                  ? `End the current allocation to ${currentUnit} today. It will be kept in the allocation history.`
                  : "End the current allocation today. It will be kept in the allocation history."}
              </span>
            </label>
          </div>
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
          {/* Confirm Change = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Confirm Change
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}