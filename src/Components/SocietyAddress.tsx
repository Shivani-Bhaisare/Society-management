"use client";

import { motion, type Variants } from "framer-motion";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";

/* ---------- Types ---------- */

export type AddressData = {
  addressLine1: string;
  addressLine2: string;
  city: string;
  country: string;
  state: string;
  pinCode: string;
  landmark: string;
};

// Empty values (inputs start blank, replace with API data later)
export const EMPTY_ADDRESS: AddressData = {
  addressLine1: "",
  addressLine2: "",
  city: "",
  country: "",
  state: "",
  pinCode: "",
  landmark: "",
};

// Dropdown options (replace with API data later)
const COUNTRIES = ["India", "United States", "United Kingdom", "United Arab Emirates", "Italy"];
const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Chandigarh", "Puducherry",
];

// Map preview (OpenStreetMap embed around Bhopal, replace with your own map later)
const MAP_SRC =
  "https://www.openstreetmap.org/export/embed.html?bbox=77.30%2C23.18%2C77.55%2C23.32&layer=mapnik";

/* ---------- Animation and styles (same as SocietyProfile) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

// Shared props for the "appear on scroll" animation
const reveal = { variants: item, initial: "hidden", whileInView: "show", viewport: VIEWPORT };

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Input style: purple border line when the input is clicked / focused
const INPUT_CLS =
  "w-full rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF]";

/* ---------- Small pieces ---------- */

// Section heading with the blue bar on the left
function SectionHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <motion.div {...reveal} className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </motion.div>
  );
}

// Label + input wrapper
function Field({
  label, children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-semibold text-slate-300">
        {label}
      </label>
      {children}
    </div>
  );
}

// Select with a chevron on the right (stays blank until a value is picked)
function SelectBox({
  value, onChange, options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT_CLS} cursor-pointer appearance-none pr-8`}
      >
        <option value="" disabled hidden></option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ---------- Address sub tab ---------- */

// Address form + Geolocation map (1 column on mobile, 2 on tablet, 3 on desktop)
export default function SocietyAddress({
  data,
  onChange,
}: {
  data: AddressData; // values shown in the inputs
  onChange: (key: keyof AddressData, value: string) => void;
}) {
  // Text input for one field, stays blank
  const textInput = (key: keyof AddressData, opts: { maxLength?: number; numeric?: boolean } = {}) => (
    <input
      value={data[key]}
      maxLength={opts.maxLength}
      inputMode={opts.numeric ? "numeric" : undefined}
      onChange={(e) => onChange(key, opts.numeric ? e.target.value.replace(/\D/g, "") : e.target.value)}
      className={INPUT_CLS}
    />
  );

  // Google Maps link built from the typed address (falls back to Bhopal)
  const mapQuery =
    [data.addressLine1, data.addressLine2, data.city, data.state, data.pinCode]
      .filter(Boolean)
      .join(", ") || "Bhopal, Madhya Pradesh";
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  return (
    <>
      {/* Section: Society Address */}
      <SectionHeading
        title="Society Address"
        sub="The registered address used for correspondence and official records."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Address Line 1">
            {textInput("addressLine1")}
          </Field>
          <Field label="Address Line 2">{textInput("addressLine2")}</Field>
          <Field label="City">
            {textInput("city")}
          </Field>

          <Field label="Country">
            <SelectBox value={data.country} onChange={(v) => onChange("country", v)} options={COUNTRIES} />
          </Field>
          <Field label="State">
            <SelectBox value={data.state} onChange={(v) => onChange("state", v)} options={STATES} />
          </Field>
          <Field label="PIN Code">{textInput("pinCode", { maxLength: 6, numeric: true })}</Field>

          <Field label="Landmark">{textInput("landmark")}</Field>
        </div>
      </motion.div>

      {/* Section: Geolocation */}
      <SectionHeading
        title="Geolocation"
        sub="Used for fire-safety mapping, emergency routing and municipal compliance records."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="relative h-48 overflow-hidden rounded-lg border border-[#272D39] sm:h-60 lg:h-70">
          {/* Map (not clickable, the pin and the button open Google Maps) */}
          <iframe
            title="Society location map"
            src={MAP_SRC}
            loading="lazy"
            className="pointer-events-none h-full w-full border-0"
          />

          {/* Red pin in the center */}
          <a
            href={mapLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in Maps"
            className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-[85%] cursor-pointer flex-col items-center transition hover:scale-105"
          >
            <MapPin className="h-9 w-9 fill-red-500 text-red-600 drop-shadow-lg" />
            <span className="mt-0.5 rounded bg-white/90 px-1.5 py-0.5 text-[8px] font-medium text-slate-700 shadow">
              Open in Maps
            </span>
          </a>

          {/* White info card (bottom left) */}
          <div className="absolute bottom-3 left-3 w-[calc(100%-1.5rem)] max-w-56 rounded-lg bg-white p-2.5 text-slate-800 shadow-lg">
            <p className="flex items-center gap-1 text-[10px] font-semibold">
              <MapPin className="h-3 w-3 shrink-0 text-blue-600" /> Green Valley Residency
            </p>
            <p className="mt-0.5 text-[9px] text-slate-500">Sector 12 Bhopal, Madhya Pradesh 462016</p>
            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex cursor-pointer items-center justify-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-[9px] font-medium text-slate-700 transition hover:bg-slate-100 active:scale-95"
            >
              View on Map <ArrowRight className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>
      </motion.div>
    </>
  );
}