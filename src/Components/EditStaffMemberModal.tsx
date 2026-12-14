"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Camera, UploadCloud, UserCog, Save } from "lucide-react";
import { staffMemberSchema, cleanStaffPhone } from "@/lib/validations/staffMember.schema";

/* ---------- Types ---------- */

export type StaffEditData = {
  staffId: string; // e.g. "ST-001"
  photoUrl?: string;
  fullName: string;
  dob: string; // YYYY-MM-DD
  gender: string;
  mobile: string;
  email: string;
  address: string;
  department: string;
  designation: string;
  joiningDate: string; // YYYY-MM-DD
  employmentType: string;
  employmentStatus: string;
  contactName: string;
  relationship: string;
  emergencyNumber: string;
};

/* ---------- Dropdown options (replace with API data later) ---------- */

const EXISTING_STAFF_IDS = ["ST-001", "ST-002", "ST-003", "ST-004", "ST-005"];
const GENDERS = ["Male", "Female", "Other"];
const DEPARTMENTS = ["Security", "Housekeeping", "Maintenance", "Electrical", "Plumbing", "Gardening", "Administration"];
const DESIGNATIONS = ["Security Guard", "Security Supervisor", "Housekeeping Staff", "Electrician", "Plumber", "Gardener", "Lift Operator", "Office Assistant"];
const EMPLOYMENT_TYPES = ["Full Time", "Part Time", "Contract", "Temporary"];
const EMPLOYMENT_STATUSES = ["Active", "On Leave", "Inactive"];
const RELATIONSHIPS = ["Parent", "Spouse", "Sibling", "Child", "Friend", "Other"];

const MAX_PHOTO_MB = 2;

const toISO = (d: Date) => d.toISOString().split("T")[0];

/* ---------- Styles (same as EditAmenityDetails) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

const inputCls = (error = false) =>
  `w-full rounded-lg border bg-[#0B0E14] px-3 py-2 text-[11px] font-semibold text-white outline-none transition-colors scheme-dark placeholder:font-normal placeholder:text-slate-500 focus:border-[#6C63FF] sm:py-2.5 sm:text-xs ${
    error ? "border-red-500/60" : "border-[#272D39]"
  }`;

// Section heading with the blue accent bar on the left (like the Figma design)
function SectionTitle({ title, note, className = "" }: { title: string; note?: string; className?: string }) {
  return (
    <div className={`mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="h-4 w-0.5 shrink-0 rounded-full bg-blue-500" />
        <h3 className="text-xs font-semibold sm:text-sm">{title}</h3>
      </div>
      {note && <p className="min-w-0 text-[9px] text-slate-400 sm:text-[10px]">{note}</p>}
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

// Dropdown with a chevron icon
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
  const all = !value || options.includes(value) ? options : [value, ...options];

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls(error)} cursor-pointer appearance-none pr-8 ${value ? "" : "font-normal text-slate-500"}`}
      >
        <option value="" className="bg-[#10131A] text-slate-400">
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

export default function EditStaffMemberModal({
  staff,
  onClose,
  onSave,
}: {
  staff: StaffEditData | null; // null = modal closed
  onClose: () => void;
  onSave: (data: StaffEditData) => void;
}) {
  return (
    <AnimatePresence>
      {staff && <Body key={staff.staffId} staff={staff} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  staff,
  onClose,
  onSave,
}: {
  staff: StaffEditData;
  onClose: () => void;
  onSave: (data: StaffEditData) => void;
}) {
  // Form state (all inputs start blank)
  const [form, setForm] = useState({
    fullName: "",
    dob: "",
    gender: "",
    mobile: "",
    email: "",
    address: "",
    staffId: "",
    department: "",
    designation: "",
    joiningDate: "",
    employmentType: "",
    employmentStatus: "",
    contactName: "",
    relationship: "",
    emergencyNumber: "",
  });
  const [photo, setPhoto] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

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

  // Read the selected photo and show a preview
  const pickPhoto = (file?: File) => {
    if (!file) return;
    if (!/\.(jpe?g|png)$/i.test(file.name) || file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setErrors((p) => ({ ...p, photo: `Only JPG or PNG up to ${MAX_PHOTO_MB} MB is allowed` }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      setErrors((p) => ({ ...p, photo: "" }));
    };
    reader.readAsDataURL(file);
  };

  // Validation runs through the zod schema, plus extra checks
  const validate = () => {
    const result = staffMemberSchema.safeParse(form);
    const err: Record<string, string> = {};

    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0]);
        if (!err[key]) err[key] = issue.message;
      }
    }

    // Block duplicate staff IDs (the staff member's own ID is allowed)
    const id = form.staffId.trim().toUpperCase();
    if (!err.staffId && id !== staff.staffId.toUpperCase() && EXISTING_STAFF_IDS.includes(id)) {
      err.staffId = "This Staff ID already exists";
    }

    // Joining date must be after date of birth
    if (!err.joiningDate && form.dob && form.joiningDate && form.joiningDate <= form.dob) {
      err.joiningDate = "Joining date must be after date of birth";
    }

    // Emergency number should be different from the staff's own number
    if (
      !err.emergencyNumber &&
      cleanStaffPhone(form.mobile).slice(-10) === cleanStaffPhone(form.emergencyNumber).slice(-10)
    ) {
      err.emergencyNumber = "Use a number different from the staff mobile";
    }

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // TODO: add the API call here
    onSave({
      ...staff,
      ...form,
      fullName: form.fullName.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      staffId: form.staffId.trim().toUpperCase(),
      designation: form.designation.trim(),
      contactName: form.contactName.trim(),
      emergencyNumber: form.emergencyNumber.trim(),
      photoUrl: photo,
    });
    onClose();
  };

  // Only digits, +, spaces and dashes in phone fields
  const phoneOnly = (v: string) => v.replace(/[^\d+\s-]/g, "");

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
              <UserCog className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">Edit Staff Record</h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Update personal, employment, and emergency details for {staff.staffId}.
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
          {/* Section 1: Personal Information */}
          <SectionTitle title="Personal Information" />
          <SectionCard>
            {/* Profile photo row */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-2.5 sm:p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-slate-500 sm:h-11 sm:w-11">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={form.fullName} className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[10px] font-semibold text-white sm:text-[11px]">
                    Staff ID - {form.staffId.trim().toUpperCase() || "-"}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold text-white sm:text-[11px]">
                    Staff Name - {form.fullName.trim() || "-"}
                  </p>
                  <p className="mt-1 text-[9px] text-slate-500 sm:text-[10px]">JPG or PNG, square works best.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90 active:scale-95"
              >
                <UploadCloud className="h-3 w-3" /> Upload Profile
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => {
                  pickPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {errors.photo && <p className="w-full text-[9px] text-red-400 sm:text-[10px]">{errors.photo}</p>}
            </div>

            <Field label="Full Name" error={errors.fullName}>
              <input
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                placeholder="e.g. Amit Sharma"
                className={inputCls(!!errors.fullName)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Date of Birth" error={errors.dob}>
                <input
                  type="date"
                  value={form.dob}
                  max={toISO(new Date())}
                  onChange={(e) => set("dob", e.target.value)}
                  className={inputCls(!!errors.dob)}
                />
              </Field>
              <Field label="Gender" error={errors.gender}>
                <Select
                  value={form.gender}
                  options={GENDERS}
                  placeholder="Select a gender"
                  error={!!errors.gender}
                  onChange={(v) => set("gender", v)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Mobile Number" error={errors.mobile}>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={form.mobile}
                  onChange={(e) => set("mobile", phoneOnly(e.target.value))}
                  placeholder="+91 98765 43210"
                  className={inputCls(!!errors.mobile)}
                />
              </Field>
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="example@gmail.com"
                  className={inputCls(!!errors.email)}
                />
              </Field>
            </div>

            <Field label="Address" error={errors.address}>
              <textarea
                rows={3}
                maxLength={250}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="Flat / House No, Street, Locality, City, PIN"
                className={`${inputCls(!!errors.address)} resize-none ${noScrollbar}`}
              />
            </Field>
          </SectionCard>

          {/* Section 2: Employee Information */}
          <SectionTitle
            title="Employees Information"
            note="System-generated sequential ID (duplicate IDs blocked)."
            className="mt-5"
          />
          <SectionCard>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Staff ID" error={errors.staffId}>
                <input
                  value={form.staffId}
                  onChange={(e) => set("staffId", e.target.value.toUpperCase())}
                  placeholder="e.g. ST-006"
                  className={inputCls(!!errors.staffId)}
                />
              </Field>
              <Field label="Department" error={errors.department}>
                <Select
                  value={form.department}
                  options={DEPARTMENTS}
                  placeholder="Select department"
                  error={!!errors.department}
                  onChange={(v) => set("department", v)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Designation" error={errors.designation}>
                <Select
                  value={form.designation}
                  options={DESIGNATIONS}
                  placeholder="Select designation"
                  error={!!errors.designation}
                  onChange={(v) => set("designation", v)}
                />
              </Field>
              <Field label="Joining Date" error={errors.joiningDate}>
                <input
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => set("joiningDate", e.target.value)}
                  className={inputCls(!!errors.joiningDate)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Employment Type" error={errors.employmentType}>
                <Select
                  value={form.employmentType}
                  options={EMPLOYMENT_TYPES}
                  placeholder="Select employment type"
                  error={!!errors.employmentType}
                  onChange={(v) => set("employmentType", v)}
                />
              </Field>
              <Field label="Employment Status" error={errors.employmentStatus}>
                <Select
                  value={form.employmentStatus}
                  options={EMPLOYMENT_STATUSES}
                  placeholder="Select status"
                  error={!!errors.employmentStatus}
                  onChange={(v) => set("employmentStatus", v)}
                />
              </Field>
            </div>
          </SectionCard>

          {/* Section 3: Emergency Contact */}
          <SectionTitle title="Emergency Contact" className="mt-5" />
          <SectionCard>
            <Field label="Contact Person Name" error={errors.contactName}>
              <input
                value={form.contactName}
                onChange={(e) => set("contactName", e.target.value)}
                placeholder="Contact person name"
                className={inputCls(!!errors.contactName)}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Relationship" error={errors.relationship}>
                <Select
                  value={form.relationship}
                  options={RELATIONSHIPS}
                  placeholder="Select relationship"
                  error={!!errors.relationship}
                  onChange={(v) => set("relationship", v)}
                />
              </Field>
              <Field label="Emergency Contact Number" error={errors.emergencyNumber}>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={form.emergencyNumber}
                  onChange={(e) => set("emergencyNumber", phoneOnly(e.target.value))}
                  placeholder="+91 98765 43210"
                  className={inputCls(!!errors.emergencyNumber)}
                />
              </Field>
            </div>
          </SectionCard>
          <div className="h-3" />
        </div>

        {/* Footer buttons (button size same as ViewPaymentDetailsModal):
            Cancel (outline) + Update Staff (gradient), with a top border line */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#272D39] p-3.5 sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:flex-none sm:py-1.5 sm:text-xs"
          >
            <Save className="h-3 w-3" />
            Update Staff
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}