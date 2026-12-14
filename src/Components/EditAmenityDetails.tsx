"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronDown, Upload, Save, type LucideIcon } from "lucide-react";

/* ---------- Types ---------- */

export type AmenityEditData = {
  id: number;
  name: string;
  category: string;
  bookingType: string;
  location: string;
  capacity: number;
  timing: string; // example: "06:00 AM – 11:00 PM"
  status: string;
  image: string;
  description?: string;
  icon: LucideIcon;
};

/* ---------- Dropdown options (replace with API data later) ---------- */

const CATEGORIES = ["Clubhouse & Halls", "Sports", "Fitness & Wellness", "Recreation"];
const BOOKING_TYPES = ["Full Slot (Exclusive)", "Slot Booking", "Open Access"];
const STATUSES = ["Available", "Closed"];
const LOCATIONS = [
  "Central Block, Ground Floor",
  "Central Plaza · Ground Floor",
  "Podium Level, Tower B",
  "Clubhouse, First Floor",
  "Clubhouse, Lower Ground",
  "Tower C, Ground Floor",
];

/* ---------- Time helpers ---------- */

// "06:00 AM – 11:00 PM" -> ["06:00", "23:00"]
const parseTiming = (timing: string) =>
  Array.from(timing.matchAll(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi), (m) => {
    const hour = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
    return `${String(hour).padStart(2, "0")}:${m[2]}`;
  });

// "23:00" -> "11:00 PM"
const to12h = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  const hour = h % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

/* ---------- Styles (same as ViewAssetDetailsModal) ---------- */
/* bg: #10131A | input bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #A29CFF */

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

// Dropdown with a chevron icon
function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  // Keep the current value visible even if it is not in the list
  const all = options.includes(value) ? options : [value, ...options];

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls()} cursor-pointer appearance-none pr-8`}
      >
        {all.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function EditAmenityDetails({
  amenity,
  onClose,
  onSave,
}: {
  amenity: AmenityEditData | null; // null = modal closed
  onClose: () => void;
  onSave: (data: AmenityEditData) => void;
}) {
  return (
    <AnimatePresence>
      {amenity && <Body key={amenity.id} amenity={amenity} onClose={onClose} onSave={onSave} />}
    </AnimatePresence>
  );
}

function Body({
  amenity,
  onClose,
  onSave,
}: {
  amenity: AmenityEditData;
  onClose: () => void;
  onSave: (data: AmenityEditData) => void;
}) {
  const [opening, closing] = parseTiming(amenity.timing);

  // Form state, prefilled from the clicked amenity
  const [form, setForm] = useState({
    name: amenity.name,
    category: amenity.category,
    bookingType: amenity.bookingType,
    location: amenity.location,
    status: amenity.status,
    guests: String(amenity.capacity),
    opening: opening ?? "",
    closing: closing ?? "",
    description: amenity.description ?? "",
  });
  const [image, setImage] = useState(amenity.image);
  const [fileName, setFileName] = useState("");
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

  // Read the selected image and show a preview
  const pickImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((p) => ({ ...p, image: "Please select an image file" }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImage(String(reader.result));
      setFileName(file.name);
      setErrors((p) => ({ ...p, image: "" }));
    };
    reader.readAsDataURL(file);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    const err: Record<string, string> = {};
    if (!form.name.trim()) err.name = "Amenity name is required";
    if (!(Number(form.guests) > 0)) err.guests = "Enter a valid number";
    if (!form.opening) err.opening = "Opening time is required";
    if (!form.closing) err.closing = "Closing time is required";
    else if (form.opening && form.closing <= form.opening)
      err.closing = "Must be after opening time";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    // TODO: add the API call here
    onSave({
      ...amenity,
      name: form.name.trim(),
      category: form.category,
      bookingType: form.bookingType,
      location: form.location,
      status: form.status,
      capacity: Number(form.guests),
      timing: `${to12h(form.opening)} – ${to12h(form.closing)}`,
      description: form.description.trim(),
      image,
    });
    onClose();
  };

  const Icon = amenity.icon;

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
              <Icon className="h-4 w-4 text-white sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white sm:text-base">
                Edit {amenity.name}
              </h2>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Facility details shown to residents when they book.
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
          <div className="flex flex-col gap-3 rounded-xl border border-[#272D39] p-3 sm:p-3.5 lg:p-4">
            <Field label="Amenity Name" error={errors.name}>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className={inputCls(!!errors.name)}
              />
            </Field>

            <Field label="Category">
              <Select value={form.category} options={CATEGORIES} onChange={(v) => set("category", v)} />
            </Field>

            <Field label="Booking Type">
              <Select value={form.bookingType} options={BOOKING_TYPES} onChange={(v) => set("bookingType", v)} />
            </Field>

            <Field label="Location">
              <Select value={form.location} options={LOCATIONS} onChange={(v) => set("location", v)} />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Availability Status">
                <Select value={form.status} options={STATUSES} onChange={(v) => set("status", v)} />
              </Field>
              <Field label="Number of Guests" error={errors.guests}>
                <input
                  type="number"
                  min={1}
                  value={form.guests}
                  onChange={(e) => set("guests", e.target.value)}
                  className={inputCls(!!errors.guests)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Opening Time" error={errors.opening}>
                <input
                  type="time"
                  value={form.opening}
                  onChange={(e) => set("opening", e.target.value)}
                  className={inputCls(!!errors.opening)}
                />
              </Field>
              <Field label="Closing Time" error={errors.closing}>
                <input
                  type="time"
                  value={form.closing}
                  onChange={(e) => set("closing", e.target.value)}
                  className={inputCls(!!errors.closing)}
                />
              </Field>
            </div>

            <Field label="Description">
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Any Notes"
                className={`${inputCls()} resize-none`}
              />
            </Field>

            {/* Image upload: click or drag and drop */}
            <Field label="Amenity Image" error={errors.image}>
              <div className="rounded-lg border border-[#272D39] p-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    pickImage(e.dataTransfer.files[0]);
                  }}
                  className="flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-[#272D39] bg-[#0B0E14] px-3 py-4 text-center transition-colors hover:border-[#6C63FF]/60"
                >
                  {/* Preview of the current image */}
                  {image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image}
                      alt={form.name}
                      className="mb-1 aspect-455/210 w-full rounded-md object-cover"
                    />
                  )}
                  <Upload className="h-4 w-4 text-cyan-400" />
                  <span className="text-[10px] text-slate-400 sm:text-[11px]">
                    Drop a file here or <span className="text-cyan-400">browse files</span>
                  </span>
                  <span className="max-w-full truncate text-[9px] text-slate-500 sm:text-[10px]">
                    {fileName || "Supported file types follow workspace configuration"}
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    pickImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </Field>
          </div>
          <div className="h-3" />
        </div>

        {/* Footer buttons (button size same as ViewPaymentDetailsModal):
            Cancel (outline) + Save Changes (gradient), with a top border line */}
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
            Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>,
    document.body,
  );
}