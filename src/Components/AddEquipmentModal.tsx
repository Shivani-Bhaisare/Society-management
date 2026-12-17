// File: Components/AddEquipmentModal.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import type { ElementType, ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Flame, Hash, MapPin, CalendarDays } from "lucide-react";
import { fireEquipmentSchema } from "@/lib/validations/fireEquipment.schema";

/* ---------- Types ---------- */

export type EquipmentFormData = {
  equipmentId: string;
  name: string;
  location: string;
  nextInspection: string; // yyyy-mm-dd
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSave?: (data: EquipmentFormData) => void;
};

// Hide the scrollbar but keep scrolling
const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/* ---------- Styles ---------- */
// bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF

const inputCls = (icon = false, error = false) =>
  `w-full rounded-md border bg-[#0B0E14] py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  } ${icon ? "pl-8 pr-2.5" : "px-2.5"}`;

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
  children: ReactNode;
}) {
  return (
    // data-invalid is used to scroll to the first error on submit
    <div
      className={`min-w-0 ${className}`}
      data-invalid={error ? "true" : undefined}
    >
      <label className="mb-1 block text-[10px] text-slate-400 sm:text-[11px]">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-[9px] text-red-400 sm:text-[10px]">{error}</p>
      )}
    </div>
  );
}

// Input with a small icon on the left
function IconInput({
  icon: Icon,
  error,
  ...props
}: {
  icon: ElementType;
  error?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  );
}

/* ---------- Drawer wrapper (handles open / close animation) ---------- */

export default function AddEquipmentModal({ open, onClose, onSave }: Props) {
  return (
    <AnimatePresence>
      {open && <Body onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave?: (data: EquipmentFormData) => void;
}) {
  // Form state (the Body is mounted fresh each time the drawer opens)
  const [equipmentId, setEquipmentId] = useState("");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [nextInspection, setNextInspection] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Scroll container ref (used to jump to the first error)
  const bodyRef = useRef<HTMLDivElement>(null);

  // Lock background page scroll while the drawer is open + close on Esc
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

  // Clears the error of a field when the user types in it
  const clearErr = (k: string) => setErrors((p) => ({ ...p, [k]: "" }));

  // Validate the form using the zod schema
  function validate() {
    const err: Record<string, string> = {};

    const result = fireEquipmentSchema.safeParse({
      equipmentId,
      name,
      location,
      nextInspection,
    });
    if (!result.success) {
      // Keep only the first error message for each field
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !err[key]) err[key] = issue.message;
      }
    }

    setErrors(err);

    // Scroll to the first field with an error
    if (Object.keys(err).length > 0) {
      requestAnimationFrame(() => {
        bodyRef.current
          ?.querySelector('[data-invalid="true"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }

    return Object.keys(err).length === 0;
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    onSave?.({
      equipmentId: equipmentId.trim(),
      name: name.trim(),
      location: location.trim(),
      nextInspection,
    });
    onClose();
  };

  return createPortal(
    // Dark backdrop (fades in 0.25s). Click outside closes the drawer
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex justify-end bg-black/70 py-0 pl-0 backdrop-blur-sm sm:py-5 sm:pl-3"
    >
      {/* Drawer: full screen on mobile, 448px (max-w-md) wide from sm screens.
          Slides in from the right in 0.4s */}
      <motion.form
        role="dialog"
        aria-modal="true"
        aria-label="Add fire-safety equipment"
        onSubmit={submit}
        noValidate
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-r-0 border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md sm:rounded-l-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Flame className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Add fire-safety equipment
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">New Assets</p>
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
          ref={bodyRef}
          className={`mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 text-white sm:px-4 lg:px-5 ${noScrollbar}`}
        >
          <div className="rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            {/* Equipment ID + Equipment / System */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Equipment ID" error={errors.equipmentId}>
                {/* CHANGED: placeholder removed (input is blank) */}
                <IconInput
                  icon={Hash}
                  value={equipmentId}
                  onChange={(e) => {
                    setEquipmentId(e.target.value);
                    clearErr("equipmentId");
                  }}
                  error={!!errors.equipmentId}
                />
              </Field>

              <Field label="Equipment / System" error={errors.name}>
                {/* CHANGED: placeholder removed (input is blank) */}
                <IconInput
                  icon={Flame}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearErr("name");
                  }}
                  error={!!errors.name}
                />
              </Field>
            </div>

            {/* Location + Next inspection */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Location" error={errors.location}>
                {/* CHANGED: placeholder removed (input is blank) */}
                <IconInput
                  icon={MapPin}
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    clearErr("location");
                  }}
                  error={!!errors.location}
                />
              </Field>

              <Field label="Next inspection" error={errors.nextInspection}>
                {/* CHANGED: "Pick A Date" text removed; native date input shows as is */}
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    value={nextInspection}
                    onChange={(e) => {
                      setNextInspection(e.target.value);
                      clearErr("nextInspection");
                    }}
                    aria-label="Next inspection date"
                    className={`${inputCls(true, !!errors.nextInspection)} cursor-pointer scheme-dark [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0`}
                  />
                </div>
              </Field>
            </div>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer (buttons stay fixed at the bottom) */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:p-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#272D39] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-white/5 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white hover:opacity-90 sm:py-1.5 sm:text-xs"
          >
            <Flame className="h-3 w-3" /> Add Equipment
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}