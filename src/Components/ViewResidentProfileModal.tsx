// File: Components/ViewResidentProfileModal.tsx
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, UserRound, BadgeCheck, Pencil } from "lucide-react";

/* ---------- Types ---------- */

// Resident data received from the Residents page (same fields as the table row)
export type ResidentProfile = {
  id: number;
  name: string;
  sub?: string; // e.g. "Owner • RES-1284"
  type: string; // Owner / Tenant / Co-Owner / Family Member
  status: string; // Active / Pending / Blocked
  unit: string;
  tower: string; // e.g. "Tower A • 12th"
  phone: string;
  email: string;
  family: number;
  vehicles: number;
};

/* ---------- Data (replace with API data later) ---------- */

// Sample values from the design (fields the table does not have yet)
const SAMPLE = {
  residentId: "RES-002311",
  parking: "A - 45",
  moveIn: "12-10-2026",
  gender: "Male",
  dob: "01 Jan 1976",
  occupation: "Software Architect",
  possession: "15 January 2022",
  emergency: "Aditya Mehta (+91 94251 11000)",
};

// Household members
const HOUSEHOLD = [
  { name: "Priya Mehta", value: "+91 98261 10000" },
  { name: "Nikhil Mehta", value: "Dependent" },
];

// Registered vehicles
const VEHICLES = [
  { number: "MP 04 AB 1000", value: "Hyundai Creta SX · 4-Wheeler · Bay A-42" },
  { number: "MP 04 CD 1113", value: "Honda Activa 6G · 2-Wheeler · Bay A-43" },
];

// Maintenance and payments (amount color shows paid / due)
const PAYMENTS = [
  { label: "December 2026 Maintenance", date: "Due 20 Dec 2026", amount: "₹4,850 Due", tone: "text-red-500" },
  { label: "November 2026 Maintenance", date: "04 Nov 2026", amount: "₹4,850 Paid", tone: "text-emerald-400" },
];

// Activity timeline
const ACTIVITY = [
  { title: "Synced resident profile & unit access", time: "28 Sep 2026" },
  { title: "Moved into Tower E (E-0901)", time: "03 March 2023" },
];

/* ---------- Styles (same as ViewBookingDetailsModal) ---------- */
/* bg: #10131A | card bg: #0B0E14 | border: #272D39 | accent: #6C63FF / #4DA3FF */

const noScrollbar =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

// Badge color for the resident status
const STATUS_TONE: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-400",
  Pending: "bg-amber-500/15 text-amber-400",
  Blocked: "bg-red-500/15 text-red-400",
};

type RowData = { label: string; value: string; tone?: string };

// Section title with the blue bar on the left
function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="mb-2 border-l-2 border-blue-500 pl-2 text-xs font-bold sm:text-sm">
      {title}
    </h3>
  );
}

// Section with a card of "label ........ value" rows
function Section({ title, rows }: { title: string; rows: RowData[] }) {
  return (
    <section>
      <SectionTitle title={title} />
      <dl className="divide-y divide-[#272D39] rounded-xl border border-[#272D39] bg-[#0B0E14] px-3">
        {rows.map(({ label, value, tone = "text-white" }) => (
          <div
            key={label}
            className="flex items-start justify-between gap-3 py-2.5 text-[11px] sm:text-xs"
          >
            <dt className="shrink-0 text-slate-300">{label}</dt>
            <dd className={`min-w-0 wrap-break-word text-right font-semibold ${tone}`}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- Modal wrapper (handles open / close animation) ---------- */

export default function ViewResidentProfileModal({
  resident,
  onClose,
  onEdit,
}: {
  resident: ResidentProfile | null; // null = modal closed
  onClose: () => void;
  // Called with the resident when "Edit Resident" is clicked
  onEdit?: (resident: ResidentProfile) => void;
}) {
  return (
    <AnimatePresence>
      {resident && (
        <Body key={resident.id} resident={resident} onClose={onClose} onEdit={onEdit} />
      )}
    </AnimatePresence>
  );
}

function Body({
  resident,
  onClose,
  onEdit,
}: {
  resident: ResidentProfile;
  onClose: () => void;
  onEdit?: (resident: ResidentProfile) => void;
}) {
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

  // "Owner • RES-1284" -> "RES-1284" (falls back to the sample id)
  const residentId = resident.sub?.split("•")[1]?.trim() || SAMPLE.residentId;
  // "Tower A • 12th" -> "Tower A"
  const tower = resident.tower.split("•")[0].trim();

  // Basic info rows (phone is blue and email is orange as in the design)
  const basicInfo: RowData[] = [
    { label: "Flat", value: resident.unit },
    { label: "Tower", value: tower },
    { label: "Mobile", value: resident.phone, tone: "text-sky-400" },
    { label: "Email", value: resident.email, tone: "text-orange-400" },
    { label: "Family", value: `${resident.family} Member` },
    { label: "Vehicles", value: String(resident.vehicles) },
    { label: "Parking", value: SAMPLE.parking },
    { label: "Move-in", value: SAMPLE.moveIn },
  ];

  // Overview rows
  const overview: RowData[] = [
    { label: "Gender", value: SAMPLE.gender },
    { label: "Date of Birth", value: SAMPLE.dob },
    { label: "Occupation", value: SAMPLE.occupation },
    { label: "Possession Date", value: SAMPLE.possession },
    { label: "Emergency Contact", value: SAMPLE.emergency, tone: "text-orange-400" },
  ];

  return createPortal(
    // Dark backdrop (fades in 0.25s). Content is centered. Click outside closes the modal
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-0 backdrop-blur-sm sm:p-5"
    >
      {/* Modal: full screen on mobile, centered max-w-md card from sm screens. Fades and scales in */}
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden border border-[#272D39] bg-[#10131A] text-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#272D39] p-3.5 sm:p-4 lg:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] sm:h-10 sm:w-10">
              <UserRound className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">View Profile</h2>
              <p className="truncate text-[10px] text-slate-400 sm:text-xs">
                Resident ID {residentId}
              </p>
            </div>
          </div>

          {/* CHANGED: close button same as ViewStaffAttendanceModal (plain X, soft hover background, no round border) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable body (scrollbar hidden) */}
        <div
          className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3.5 sm:p-4 lg:p-5 ${noScrollbar}`}
        >
          {/* Profile card: logo box, name, type, id and status badge */}
          <section>
            <SectionTitle title="Profile" />
            <div className="flex items-center gap-3 rounded-xl border border-[#272D39] bg-[#0B0E14] p-3">
              {/* Photo / logo placeholder */}
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#272D39] bg-[#10131A] text-[9px] font-semibold text-slate-300 sm:h-12 sm:w-12">
                LOGO
              </span>

              <div className="min-w-0 flex-1 leading-tight">
                <p className="flex items-center gap-1.5 text-xs font-bold sm:text-sm">
                  <span className="truncate">{resident.name}</span>
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                </p>
                <p className="mt-0.5 text-[10px] text-slate-300 sm:text-[11px]">{resident.type}</p>
                <p className="mt-0.5 truncate text-[10px] text-slate-400">
                  Resident ID {residentId}
                </p>
              </div>

              {/* Status badge */}
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  STATUS_TONE[resident.status] ?? "bg-white/10 text-slate-300"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {resident.status}
              </span>
            </div>
          </section>

          <Section title="Basic Info" rows={basicInfo} />
          <Section title="Overview (Personal & Residency Details)" rows={overview} />

          {/* Household members */}
          <Section
            title={`Household Members (${HOUSEHOLD.length})`}
            rows={HOUSEHOLD.map((m) => ({ label: m.name, value: m.value }))}
          />

          {/* Registered vehicles */}
          <Section
            title={`Registered Vehicles (${VEHICLES.length})`}
            rows={VEHICLES.map((v) => ({ label: v.number, value: v.value }))}
          />

          {/* Maintenance and payments: "date - amount" with a colored amount */}
          <section>
            <SectionTitle title="Maintenance & Payments" />
            <dl className="divide-y divide-[#272D39] rounded-xl border border-[#272D39] bg-[#0B0E14] px-3">
              {PAYMENTS.map((p) => (
                <div
                  key={p.label}
                  className="flex flex-col gap-1 py-2.5 text-[11px] min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between min-[420px]:gap-3 sm:text-xs"
                >
                  <dt className="shrink-0 text-slate-300">{p.label}</dt>
                  <dd className="min-w-0 wrap-break-word font-semibold min-[420px]:text-right">
                    {p.date} - <span className={p.tone}>{p.amount}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <Section
            title="Activity Timeline"
            rows={ACTIVITY.map((a) => ({ label: a.title, value: a.time }))}
          />
        </div>

        {/* Footer buttons (same size as ViewBookingDetailsModal):
            stacked on mobile, side by side from sm screens */}
        <div className="flex shrink-0 flex-col-reverse items-stretch justify-end gap-2 border-t border-[#272D39] p-3.5 sm:flex-row sm:items-center sm:p-4 lg:px-5">
          <button
            type="button"
            onClick={onClose}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#272D39] bg-[#10131A] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-white/5 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onEdit?.(resident);
              onClose();
            }}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-[11px] font-semibold text-white transition hover:opacity-90 active:scale-95 sm:py-1.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" />
            Edit Resident
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}