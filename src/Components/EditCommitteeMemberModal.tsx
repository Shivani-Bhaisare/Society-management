"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  User,
  Home,
  Building2,
  Phone,
  Mail,
  Briefcase,
  CalendarDays,
  Pencil,
  ListChecks,
  CircleCheck,
  Save,
} from "lucide-react";

/* ---------- Config ---------- */

// TODO: fetch from API later
const TOWERS = ["Tower A", "Tower B", "Tower C", "Tower D"];

const DESIGNATIONS = [
  "Committee Member",
  "President",
  "Vice President",
  "Secretary",
  "Treasurer",
];

// Responsibility chips (multi select)
const RESPONSIBILITIES = [
  "Governance",
  "Security",
  "Maintenance",
  "Amenities",
  "Events",
  "Communication",
  "Compliance",
  "Legal",
  "Vendors",
  "Parking",
  "Housekeeping",
];

// Status chips (single select)
const STATUSES = ["Active", "Term Ending", "Inactive"];

// Member data that this form needs (the Committee page member fits this type)
export type EditableMember = {
  id: number;
  name: string;
  designation: string;
  unit: string;
  tower: string; // example: "Tower A • 12th"
  phone: string;
  email: string;
  responsibilities: string[]; // may contain "+2 more"
  termRange: string; // example: "15 Apr 2025 - 14 Apr 2026"
  status: string;
};

// Form value types
type EditValues = {
  name: string;
  unit: string;
  tower: string;
  phone: string;
  email: string;
  designation: string;
  termStart: string; // yyyy-mm-dd
  termEnd: string; // yyyy-mm-dd
  status: string;
};

// Data sent back to the page on Save
export type EditMemberPayload = EditValues & {
  id: number;
  responsibilities: string[];
};

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/* ---------- Helpers ---------- */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "15 Apr 2025" -> "2025-04-15" (the format a date input needs)
function toInputDate(text: string) {
  const [d, m, y] = text.trim().split(" ");
  const month = MONTHS.indexOf(m);
  if (!d || month < 0 || !y) return "";
  return `${y}-${String(month + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
}

// Builds the starting form values from the selected member
function buildInitial(m: EditableMember): EditValues {
  const [start = "", end = ""] = m.termRange.split(" - ");
  return {
    name: m.name,
    unit: m.unit,
    tower: m.tower.split(" • ")[0] ?? "",
    phone: m.phone,
    email: m.email === "-" ? "" : m.email,
    designation: m.designation,
    termStart: toInputDate(start),
    termEnd: toInputDate(end),
    status: m.status,
  };
}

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
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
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
  icon: React.ElementType;
  error?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <input {...props} className={inputCls(true, error)} />
    </div>
  );
}

// Select with a small icon on the left and a chevron on the right
function IconSelect({
  icon: Icon,
  placeholder,
  options,
  error,
  ...props
}: {
  icon: React.ElementType;
  placeholder?: string;
  options: string[];
  error?: boolean;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const empty = !props.value;
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
      <select
        {...props}
        className={`${inputCls(true, error)} appearance-none pr-7 ${empty ? "text-slate-500" : ""}`}
      >
        {placeholder && (
          <option value="" className="bg-[#10131A] text-slate-400">
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">
            {o}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}

// Small rounded chip button (used for responsibilities and status)
function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-md border px-2.5 py-1 text-[10px] transition-colors sm:text-[11px] ${
        active
          ? "border-[#6C63FF] bg-[#6C63FF]/20 text-[#A29CFF]"
          : "border-[#272D39] bg-[#0B0E14] text-slate-300 hover:border-[#6C63FF]/60"
      }`}
    >
      {label}
    </button>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditCommitteeMemberModal({
  member,
  onClose,
  onSave,
  towers = TOWERS,
}: {
  member: EditableMember | null; // null = modal closed
  onClose: () => void;
  onSave?: (data: EditMemberPayload) => void;
  towers?: string[];
}) {
  return (
    <AnimatePresence>
      {member && (
        // key makes the form reset when another member is selected
        <Body
          key={member.id}
          member={member}
          onClose={onClose}
          onSave={onSave}
          towers={towers}
        />
      )}
    </AnimatePresence>
  );
}

function Body({
  member,
  onClose,
  onSave,
  towers,
}: {
  member: EditableMember;
  onClose: () => void;
  onSave?: (data: EditMemberPayload) => void;
  towers: string[];
}) {
  // Form starts with the member's current data
  const [v, setV] = useState<EditValues>(() => buildInitial(member));
  const [resp, setResp] = useState<string[]>(() =>
    member.responsibilities.filter((r) => !r.startsWith("+")),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Chip list = default chips + any extra responsibility the member already has
  const respOptions = Array.from(new Set([...RESPONSIBILITIES, ...resp]));
  // Tower list also includes the member's current tower if it is not in the list
  const towerOptions =
    v.tower && !towers.includes(v.tower) ? [...towers, v.tower] : towers;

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

  // Connects an input to the form state and clears its error on typing
  const bind = (k: keyof EditValues) => ({
    value: v[k] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const val = e.target.value;
      setV((p) => ({ ...p, [k]: val }));
      setErrors((p) => ({ ...p, [k]: "" }));
    },
  });

  // Select or unselect a responsibility chip
  const toggleResp = (r: string) =>
    setResp((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));

  // Simple validation (same rules as the Add form)
  function validate() {
    const err: Record<string, string> = {};
    if (!v.name.trim()) err.name = "Name is required";
    if (!v.unit.trim()) err.unit = "Unit is required";
    if (!v.phone.trim()) err.phone = "Phone number is required";
    else if (!/^\+?\d[\d\s]{8,14}$/.test(v.phone.trim()))
      err.phone = "Enter a valid phone number";
    if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim()))
      err.email = "Enter a valid email";
    if (!v.designation) err.designation = "Select a designation";
    if (v.termStart && v.termEnd && v.termEnd < v.termStart)
      err.termEnd = "End date must be after start date";
    setErrors(err);
    return Object.keys(err).length === 0;
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!validate()) return;
    // TODO: add API call here
    onSave?.({ ...v, id: member.id, responsibilities: resp });
    onClose();
  }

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
      {/* Modal: centered on screen, max 448px wide, scales + fades in from the center */}
      <motion.form
        onSubmit={submit}
        noValidate
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 p-3.5 pb-2 sm:p-4 sm:pb-2 lg:p-5 lg:pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <Pencil className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Edit {member.name}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Update designation, responsibilities and tenure.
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
            {/* Section 1: member details */}
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <User className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Member Details</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">
                  Resident, contact and designation
                </p>
              </div>
            </div>

            {/* Name: full width */}
            <Field label="Name" error={errors.name}>
              <IconInput
                icon={User}
                {...bind("name")}
                error={!!errors.name}
                placeholder="Enter name"
              />
            </Field>

            {/* Unit + Tower */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Unit" error={errors.unit}>
                <IconInput
                  icon={Home}
                  {...bind("unit")}
                  error={!!errors.unit}
                  placeholder="A - 120"
                />
              </Field>

              <Field label="Tower" error={errors.tower}>
                <IconSelect
                  icon={Building2}
                  {...bind("tower")}
                  error={!!errors.tower}
                  placeholder="Select Tower"
                  options={towerOptions}
                />
              </Field>
            </div>

            {/* Phone + Email */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Phone Number" error={errors.phone}>
                <IconInput
                  icon={Phone}
                  type="tel"
                  {...bind("phone")}
                  error={!!errors.phone}
                  placeholder="+91"
                />
              </Field>

              <Field label="Email" error={errors.email}>
                <IconInput
                  icon={Mail}
                  type="email"
                  {...bind("email")}
                  error={!!errors.email}
                  placeholder="example@gmail.com"
                />
              </Field>
            </div>

            {/* Designation: full width */}
            <div className="mt-3">
              <Field label="Designation" error={errors.designation}>
                <IconSelect
                  icon={Briefcase}
                  {...bind("designation")}
                  error={!!errors.designation}
                  placeholder="Select designation"
                  options={DESIGNATIONS}
                />
              </Field>
            </div>

            {/* Term start + Term end */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Term Start" error={errors.termStart}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind("termStart")}
                    className={`${inputCls(true, !!errors.termStart)} scheme-dark ${v.termStart ? "" : "text-slate-500"}`}
                  />
                </div>
              </Field>

              <Field label="Term end" error={errors.termEnd}>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                  <input
                    type="date"
                    {...bind("termEnd")}
                    className={`${inputCls(true, !!errors.termEnd)} scheme-dark ${v.termEnd ? "" : "text-slate-500"}`}
                  />
                </div>
              </Field>
            </div>

            {/* Section 2: responsibilities */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <ListChecks className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">
                  Responsibilities
                </h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">
                  Select one or more areas
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {respOptions.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  active={resp.includes(r)}
                  onClick={() => toggleResp(r)}
                />
              ))}
            </div>

            {/* Section 3: status */}
            <div className="mb-3 mt-5 flex items-center gap-2.5 border-t border-[#272D39] pt-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/20 text-[#A29CFF]">
                <CircleCheck className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs font-bold sm:text-sm">Status</h3>
                <p className="text-[9px] text-slate-400 sm:text-[11px]">
                  Current state of the member
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  active={v.status === s}
                  onClick={() => setV((p) => ({ ...p, status: s }))}
                />
              ))}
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
            <Save className="h-3 w-3" /> Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}
