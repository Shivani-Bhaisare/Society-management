"use client";

import { motion, type Variants } from "framer-motion";
import { ChevronDown } from "lucide-react";

/* ---------- Types ---------- */

export type RegistrationLegalData = {
  registrationType: string;
  registrationNumber: string;
  registrationDate: string; // yyyy-mm-dd (value of the date input)
  panNumber: string;
  gstin: string;
  authority: string; // society registration authority
  legalEntityName: string;
};

// Empty values (inputs start blank, replace with API data later)
export const EMPTY_REGISTRATION_LEGAL: RegistrationLegalData = {
  registrationType: "",
  registrationNumber: "",
  registrationDate: "",
  panNumber: "",
  gstin: "",
  authority: "",
  legalEntityName: "",
};

// Dropdown options for Registration Type (replace with API data later)
const REGISTRATION_TYPES = ["RWA", "Cooperative Housing Society", "Section 8 Company", "Trust"];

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
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-semibold text-slate-300">{label}</label>
      {children}
    </div>
  );
}

/* ---------- Registration & Legal sub tab ---------- */

// 1 column on mobile, 2 on tablet, 3 on desktop
export default function SocietyRegistrationLegal({
  data,
  onChange,
}: {
  data: RegistrationLegalData; // values shown in the inputs
  onChange: (key: keyof RegistrationLegalData, value: string) => void;
}) {
  // Text input for one field, stays blank (upper = turn the text into capital letters)
  const textInput = (
    key: keyof RegistrationLegalData,
    opts: { maxLength?: number; upper?: boolean } = {},
  ) => (
    <input
      value={data[key]}
      maxLength={opts.maxLength}
      onChange={(e) => onChange(key, opts.upper ? e.target.value.toUpperCase() : e.target.value)}
      className={INPUT_CLS}
    />
  );

  return (
    <>
      {/* Section: Registration & Legal Information */}
      <SectionHeading
        title="Registration & Legal Information"
        sub="Verified Registration in Used Across Billing, Accounting and Official Documents"
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Registration Type">
            <div className="relative">
              <select
                value={data.registrationType}
                onChange={(e) => onChange("registrationType", e.target.value)}
                className={`${INPUT_CLS} cursor-pointer appearance-none pr-8 ${data.registrationType ? "" : "text-slate-500"}`}
              >
                {/* Empty option so the select stays blank until a value is picked */}
                <option value="" disabled hidden></option>
                {REGISTRATION_TYPES.map((o) => (
                  <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            </div>
          </Field>

          <Field label="Registration Number">
            {textInput("registrationNumber", { upper: true })}
          </Field>

          <Field label="Registration Date">
            <input
              type="date"
              value={data.registrationDate}
              onChange={(e) => onChange("registrationDate", e.target.value)}
              className={`${INPUT_CLS} scheme-dark ${data.registrationDate ? "" : "text-slate-500"}`}
            />
          </Field>

          <Field label="PAN Number">
            {textInput("panNumber", { maxLength: 10, upper: true })}
          </Field>

          <Field label="GSTIN">
            {textInput("gstin", { maxLength: 15, upper: true })}
          </Field>

          <Field label="Society Registration Authority">
            {textInput("authority")}
          </Field>

          <Field label="Legal Entity Name">
            {textInput("legalEntityName")}
          </Field>
        </div>
      </motion.div>
    </>
  );
}