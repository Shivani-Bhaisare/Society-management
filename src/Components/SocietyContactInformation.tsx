"use client";

import { motion, type Variants } from "framer-motion";
import { ArrowRight, Mail, Phone } from "lucide-react";

/* ---------- Types ---------- */

export type ContactInformationData = {
  officeNumber: string; // society office number
  officialEmail: string;
  website: string;
  openDays: string; // official open days
  workingHours: string; // office working hours
  emergencyNumber: string; // emergency contact number
  securityGateNumber: string;
  maintenanceNumber: string; // maintenance helpline number
};

// Empty values (inputs start blank, replace with API data later)
export const EMPTY_CONTACT_INFORMATION: ContactInformationData = {
  officeNumber: "",
  officialEmail: "",
  website: "",
  openDays: "",
  workingHours: "",
  emergencyNumber: "",
  securityGateNumber: "",
  maintenanceNumber: "",
};

// Primary society administrator (replace with API data later)
// photo: image path like "/img13.png", leave "" to show the initials
const ADMIN = {
  name: "Rahul Sharma",
  role: "Society Administrator",
  roleLabel: "Society Admin",
  email: "rahul@example.com",
  phone: "+91 98XXX XXXXX",
  photo: "",
};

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

/* ---------- Contact Information sub tab ---------- */

// 1 column on mobile, 2 on tablet, 3 on desktop
export default function SocietyContactInformation({
  data,
  onChange,
  onManagePermissions,
}: {
  data: ContactInformationData; // values shown in the inputs
  onChange: (key: keyof ContactInformationData, value: string) => void;
  onManagePermissions?: () => void;
}) {
  // Text input for one field, stays blank
  const textInput = (
    key: keyof ContactInformationData,
    opts: { type?: string; phone?: boolean; maxLength?: number } = {},
  ) => (
    <input
      type={opts.type ?? "text"}
      value={data[key]}
      maxLength={opts.maxLength}
      inputMode={opts.phone ? "tel" : undefined}
      // Phone fields allow only digits, +, - and spaces
      onChange={(e) => onChange(key, opts.phone ? e.target.value.replace(/[^\d+\s-]/g, "") : e.target.value)}
      className={INPUT_CLS}
    />
  );

  return (
    <>
      {/* Section: Official Contact Information */}
      <SectionHeading
        title="Official Contact Information"
        sub="Shown to residents in the app and used for official communication."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Society Office Number">
            {textInput("officeNumber", { phone: true, maxLength: 16 })}
          </Field>
          <Field label="Official Email">{textInput("officialEmail", { type: "email" })}</Field>
          <Field label="Website">{textInput("website", { type: "url" })}</Field>

          <Field label="Official Open Days">{textInput("openDays")}</Field>
          <Field label="Office Working Hours">{textInput("workingHours")}</Field>
          <Field label="Emergency Contact Number">
            {textInput("emergencyNumber", { phone: true, maxLength: 16 })}
          </Field>

          <Field label="Security Gate Number">
            {textInput("securityGateNumber", { phone: true, maxLength: 16 })}
          </Field>
          <Field label="Maintenance Helpline Number">
            {textInput("maintenanceNumber", { phone: true, maxLength: 16 })}
          </Field>
        </div>
      </motion.div>

      {/* Section: Primary Society Administrator */}
      <SectionHeading
        title="Primary Society Administrator"
        sub="The account accountable for this society's records."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        <div className="rounded-lg border border-[#272D39] bg-[#0B0E14] p-3">
          {/* Top row: photo, name, role and the Active badge */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {ADMIN.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ADMIN.photo}
                  alt={ADMIN.name}
                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#8B85FF] text-xs font-bold text-white">
                  {ADMIN.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="truncate text-xs font-bold">{ADMIN.name}</h3>
                <p className="flex flex-wrap items-center gap-x-1.5 text-[10px] text-slate-300">
                  <span>{ADMIN.role}</span>
                  <span className="text-slate-500">●</span>
                  <span>Role: {ADMIN.roleLabel}</span>
                </p>
              </div>
            </div>
            <span className="w-fit shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
              ● Active
            </span>
          </div>

          {/* Bottom row: email, phone and the Manage Permissions link */}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Mail className="h-3 w-3 shrink-0" /> {ADMIN.email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="h-3 w-3 shrink-0" /> {ADMIN.phone}
              </span>
            </p>
            <button
              type="button"
              onClick={onManagePermissions}
              className="flex w-fit cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-500 transition hover:text-blue-400"
            >
              Manage Permissions <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}