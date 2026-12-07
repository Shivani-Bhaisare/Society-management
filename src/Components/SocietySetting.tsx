"use client";

import { motion, type Variants } from "framer-motion";
import { ChevronDown } from "lucide-react";

/* ---------- Types ---------- */

export type SocietySettingData = {
  timeZone: string;
  currency: string;
  dateFormat: string;
  financialYear: string;
  language: string; // default language
  notificationPreference: string;
};

// Empty values (dropdowns start blank, replace with API data later)
export const EMPTY_SOCIETY_SETTING: SocietySettingData = {
  timeZone: "",
  currency: "",
  dateFormat: "",
  financialYear: "",
  language: "",
  notificationPreference: "",
};

// Dropdown options (replace with API data later)
const TIME_ZONES = ["Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York", "Australia/Sydney"];
const CURRENCIES = ["INR - ₹", "USD - $", "EUR - €", "GBP - £", "AED - د.إ"];
const DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY/MM/DD"];
const FINANCIAL_YEARS = ["April - March", "January - December"];
const LANGUAGES = ["English", "Hindi"];
const NOTIFICATION_PREFERENCES = [
  "Email+WhatsApp+App",
  "Email+App",
  "WhatsApp+App",
  "Email only",
  "App only",
];

// Master data cards (replace with API data later)
const MASTER_DATA = [
  { label: "Unit Naming", value: "Tower + Floor + Unit", hint: "e.g. A-204" },
  { label: "Unit Naming", value: "Tower + Floor + Unit", hint: "e.g. A-204" },
  { label: "Unit Naming", value: "Tower + Floor + Unit", hint: "e.g. A-204" },
  { label: "Unit Naming", value: "Tower + Floor + Unit", hint: "e.g. A-204" },
];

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
        {/* Empty option so the select stays blank until a value is picked */}
        <option value="" disabled hidden></option>
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ---------- Society Setting sub tab ---------- */

// 1 column on mobile, 2 on tablet, 3 on desktop
export default function SocietySetting({
  data,
  onChange,
}: {
  data: SocietySettingData; // values shown in the dropdowns
  onChange: (key: keyof SocietySettingData, value: string) => void;
}) {
  return (
    <>
      {/* Section: Society Settings */}
      <SectionHeading
        title="Society Settings"
        sub="Regional and communication defaults applied across every module."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Time Zone">
            <SelectBox value={data.timeZone} onChange={(v) => onChange("timeZone", v)} options={TIME_ZONES} />
          </Field>
          <Field label="Currency">
            <SelectBox value={data.currency} onChange={(v) => onChange("currency", v)} options={CURRENCIES} />
          </Field>
          <Field label="Date Format">
            <SelectBox value={data.dateFormat} onChange={(v) => onChange("dateFormat", v)} options={DATE_FORMATS} />
          </Field>

          <Field label="Financial Year">
            <SelectBox
              value={data.financialYear}
              onChange={(v) => onChange("financialYear", v)}
              options={FINANCIAL_YEARS}
            />
          </Field>
          <Field label="Default Language">
            <SelectBox value={data.language} onChange={(v) => onChange("language", v)} options={LANGUAGES} />
          </Field>
          <Field label="Notification Preference">
            <SelectBox
              value={data.notificationPreference}
              onChange={(v) => onChange("notificationPreference", v)}
              options={NOTIFICATION_PREFERENCES}
            />
          </Field>
        </div>
      </motion.div>

      {/* Section: Master Data Configuration */}
      <SectionHeading
        title="Master Data Configuration"
        sub="How units, residents, vehicles and parking are identified across SocietyOS."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        {/* 1 column on mobile, 2 on tablet, 4 on desktop */}
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-4">
          {MASTER_DATA.map((m, i) => (
            <div
              key={`${m.label}-${i}`}
              className="min-w-0 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5"
            >
              <p className="text-[9px] uppercase text-slate-500">{m.label}</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-white">{m.value}</p>
              <p className="mt-1 text-[9px] text-slate-500">{m.hint}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </>
  );
}