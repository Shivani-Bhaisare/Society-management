"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Building2, ClipboardList, ChevronDown } from "lucide-react";

/* ---------- Types ---------- */

// Tower data that comes from the clicked table row
export type TowerEditData = {
  id: number;
  code: string;
  name: string;
  floors: string; // "created/planned Planned" e.g. "4/4 Planned"
  totalUnits: number;
  occupied: number;
  vacant: number;
  status: "Active" | "Inactive";
  description?: string; // optional extra data
  notes?: string; // optional extra data
};

// Data sent back when "Save Change" is clicked
export type TowerEditPayload = {
  id: number;
  name: string;
  code: string;
  floors: number; // planned floors
  status: "Active" | "Inactive";
  description: string;
  notes: string;
};

// Form values (all inputs are strings)
type Vals = {
  name: string;
  code: string;
  floors: string;
  status: string;
  description: string;
  notes: string;
};

/* ---------- Config ---------- */

const STATUSES = ["Active", "Inactive"];

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/* ---------- Styles (same as EditProfileModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const inputCls = (err?: string) =>
  `w-full rounded-md border bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] ${
    err ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Label + input + error text wrapper
function Field({
  label,
  error,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="mb-1 block text-[10px] text-slate-400">{label}</label>
      {children}
      {error && <p className="mt-1 text-[9px] text-red-400">{error}</p>}
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditTowerModal({
  tower,
  onClose,
  onSave,
}: {
  tower: TowerEditData | null; // null = modal closed
  onClose: () => void;
  onSave?: (data: TowerEditPayload) => void;
}) {
  return (
    <AnimatePresence>
      {tower && (
        <Body key={tower.id} tower={tower} onClose={onClose} onSave={onSave} />
      )}
    </AnimatePresence>
  );
}

function Body({
  tower,
  onClose,
  onSave,
}: {
  tower: TowerEditData;
  onClose: () => void;
  onSave?: (data: TowerEditPayload) => void;
}) {
  // Inputs start blank (status keeps the current value because a dropdown always needs one)
  const [v, setV] = useState<Vals>({
    name: "",
    code: "",
    floors: "",
    status: tower.status,
    description: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Vals, string>>>({});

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

  // Connects an input to the form state and clears its error on change
  const bind = (k: keyof Vals) => ({
    value: v[k],
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      const val = e.target.value;
      setV((p) => ({ ...p, [k]: val }));
      if (errors[k]) setErrors((p) => ({ ...p, [k]: "" }));
    },
  });

  // Required fields and floors must be a whole number (1 or more)
  function validate() {
    const err: Partial<Record<keyof Vals, string>> = {};
    if (!v.name.trim()) err.name = "Tower / Block name is required";
    if (!v.code.trim()) err.code = "Tower / Block code is required";
    if (!v.floors.trim()) err.floors = "Number of floors is required";
    else if (!Number.isInteger(Number(v.floors)) || Number(v.floors) < 1)
      err.floors = "Enter a valid number";
    setErrors(err);
    return Object.keys(err).length === 0;
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!validate()) return;
    // TODO: add API call here
    onSave?.({
      id: tower.id,
      name: v.name.trim(),
      code: v.code.trim(),
      floors: Number(v.floors),
      status: v.status as "Active" | "Inactive",
      description: v.description.trim(),
      notes: v.notes.trim(),
    });
    onClose();
  }

  return (
    // Dark backdrop (fades in 0.25s) with the modal centered on screen.
    // Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: centered, full width on mobile, max-w-md from sm screens.
          Fades and scales in from the center in 0.4s */}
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
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF]">
              <Building2 className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">
                Edit {tower.name}
              </h2>
              <p className="text-[10px] text-slate-400">
                Tower-level details only. Floors, Flats and residents are
                managed in their own screens.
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

        {/* Body: scrolls without a visible scrollbar */}
        <div
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3.5">
            {/* Section heading */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ClipboardList className="h-3.5 w-3.5" />
              </span>
              <h3 className="text-xs font-bold">Basic Information</h3>
            </div>

            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field
                label="Tower / Block Name"
                error={errors.name}
                className="min-[480px]:col-span-2"
              >
                <input
                  {...bind("name")}
                  placeholder="e.g. Block A"
                  className={inputCls(errors.name)}
                />
              </Field>

              <Field
                label="Tower / Block Code"
                error={errors.code}
                className="min-[480px]:col-span-2"
              >
                <input
                  {...bind("code")}
                  placeholder="e.g. BLK-A"
                  className={inputCls(errors.code)}
                />
              </Field>

              <Field label="Number of Floors (planned)" error={errors.floors}>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  {...bind("floors")}
                  placeholder="e.g. 12"
                  className={`${inputCls(errors.floors)} scheme-dark`}
                />
              </Field>

              <Field label="Status">
                <div className="relative">
                  <select
                    {...bind("status")}
                    className={`${inputCls()} cursor-pointer appearance-none pr-7`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s} className="bg-[#10131A] text-white">
                        {s}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
              </Field>

              <Field label="Description" className="min-[480px]:col-span-2">
                <textarea
                  rows={3}
                  maxLength={500}
                  {...bind("description")}
                  placeholder="Write a short description"
                  className={`${inputCls()} resize-none ${noScrollbar}`}
                />
              </Field>

              <Field label="Notes" className="min-[480px]:col-span-2">
                <textarea
                  rows={3}
                  maxLength={500}
                  {...bind("notes")}
                  placeholder="Write notes"
                  className={`${inputCls()} resize-none ${noScrollbar}`}
                />
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (same style as AddTowerModal footer, buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          {/* Cancel = outline button (same as Cancel in AddTowerModal) */}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          {/* Save Change = gradient button (same as Save in AddTowerModal) */}
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            Save Change
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}