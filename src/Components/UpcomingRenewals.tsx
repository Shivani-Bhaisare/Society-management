"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
// ADDED: View modal opened by the "View record" link
import ViewRenewalDeadlineModal, {
  type ViewRenewalDeadlineData,
} from "@/Components/ViewRenewalDeadlineModal";

/* ---------- Types ---------- */

type RenewalStatus =
  | "Overdue"
  | "Due Soon"
  | "Pending"
  | "Under Review"
  | "Not Applicable";

type Range = "Month" | "30 Days" | "60 Days" | "90 Days";

export type Renewal = {
  id: number;
  title: string;
  detail: string; // category + date line
  status: RenewalStatus;
  note: string; // e.g. "27 days overdue"
  // ADDED: optional extra details shown in the View modal
  responsible?: string;
  lastUpdate?: string;
  documents?: string[]; // linked document names (empty = "Document missing")
};

/* ---------- Data (replace with API data later) ---------- */

const RANGES: Range[] = ["Month", "30 Days", "60 Days", "90 Days"];

export const INITIAL_RENEWALS: Renewal[] = [
  { id: 1, title: "Annual Audit Report", detail: "Audit · 30 Sep 2026", status: "Overdue", note: "27 days overdue" },
  { id: 2, title: "GST Filing Record", detail: "GST - 20 - Oct - 2026", status: "Due Soon", note: "7 days overdue" },
  { id: 3, title: "RWA Registration Records", detail: "RWA Documents 12 - Nov - 2026", status: "Pending", note: "7 days overdue" },
  { id: 4, title: "Committee Important Date", detail: "Important Date 15 - Nov - 2026", status: "Not Applicable", note: "17 days overdue" },
  { id: 5, title: "Legal Notice Record", detail: "Audit · 30 Sep 2026", status: "Overdue", note: "27 days overdue" },
  { id: 6, title: "Vendor Compliance Documents", detail: "GST - 20 - Oct - 2026", status: "Due Soon", note: "7 days overdue" },
  { id: 7, title: "Committee Election Date", detail: "RWA Documents 12 - Nov - 2026", status: "Pending", note: "7 days overdue" },
  { id: 8, title: "Fire Safety Compliance Records", detail: "Important Date 15 - Nov - 2026", status: "Not Applicable", note: "17 days overdue" },
  { id: 9, title: "Annual Audit Report", detail: "Audit · 30 Sep 2026", status: "Overdue", note: "27 days overdue" },
  { id: 10, title: "Building Insurance Renewal", detail: "GST - 20 - Oct - 2026", status: "Under Review", note: "7 days overdue" },
  { id: 11, title: "DG Set Pollution Certificate", detail: "RWA Documents 12 - Nov - 2026", status: "Pending", note: "7 days overdue" },
  { id: 12, title: "Committee Important Date", detail: "Important Date 15 - Nov - 2026", status: "Not Applicable", note: "17 days overdue" },
];

/* ---------- Animation and styles (same as AmenityPricing) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Badge colour depends on the status
const BADGE: Record<RenewalStatus, string> = {
  Overdue: "bg-white text-red-600",
  "Due Soon": "bg-white text-orange-500",
  Pending: "bg-white text-slate-600",
  "Under Review": "bg-white text-blue-600",
  "Not Applicable": "bg-white text-slate-700",
};

/* ---------- ADDED: Renewal card -> View modal data ---------- */

const toViewData = (r: Renewal): ViewRenewalDeadlineData => {
  // "RWA Documents 12 - Nov - 2026" -> category "RWA Documents", date "12 - Nov - 2026"
  const category = r.detail.split(/\s*·\s*|\s+(?:-\s+)?\d/)[0];
  const date = r.detail.replace(category, "").replace(/^[\s·-]+/, "");
  return {
    title: r.title,
    category,
    referenceNo: r.detail,
    status: r.status,
    dueDate: date,
    responsible: r.responsible ?? "-",
    lastUpdate: r.lastUpdate ?? "-",
    // Empty list => red "Document missing" box inside the modal
    documents: (r.documents ?? []).map((name) => ({ name })),
  };
};

/* ---------- Upcoming renewals tab ---------- */

export default function UpcomingRenewals({
  renewals = INITIAL_RENEWALS,
  onViewRecord,
  onRangeChange,
  onEdit,
  onDelete,
}: {
  renewals?: Renewal[];
  onViewRecord?: (renewal: Renewal) => void; // "View record" link
  onRangeChange?: (range: Range) => void; // Month / 30 / 60 / 90 days switcher
  onEdit?: (renewal: Renewal) => void; // "Edit Records" button of the View modal
  onDelete?: (renewal: Renewal) => void; // "Delete" button of the View modal
}) {
  // Selected time range of the switcher
  const [range, setRange] = useState<Range>("Month");
  // ADDED: renewal shown in the View modal (null = modal closed)
  const [viewing, setViewing] = useState<Renewal | null>(null);

  // Change the range (filter the data here or in the parent / API later)
  const changeRange = (r: Range) => {
    setRange(r);
    onRangeChange?.(r);
  };

  return (
    <>
      {/* Header: section heading on the left, range switcher on the right */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="border-l-2 border-blue-500 pl-3">
          <h2 className="text-sm font-semibold">Upcoming Renewals &amp; Deadlines</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Only dates recorded in compliance records are shown.
          </p>
        </div>

        {/* Range switcher (4 equal buttons on mobile) */}
        <div className="grid w-full grid-cols-4 gap-1 rounded-full border border-[#272D39] bg-[#10131A] p-1 sm:flex sm:w-auto">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => changeRange(r)}
              className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                range === r
                  ? "bg-[#155DFC] text-white"
                  : "text-gray-300 hover:bg-[#252A35]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Cards container */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={{ once: false, amount: 0.05 }}
        className={`${CARD} p-3 sm:p-4`}
      >
        {renewals.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No upcoming renewals found
          </p>
        ) : (
          // 1 column on mobile, 2 on small screens, 4 on laptop
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {renewals.map((r) => (
              <article
                key={r.id}
                className="flex min-w-0 flex-col rounded-lg border border-slate-200/80 bg-[#0B0E14] p-3 transition-colors hover:bg-white/3"
              >
                {/* Title + status badge */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="min-w-0 truncate text-[11px] font-semibold text-white">
                    {r.title}
                  </h3>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[8px] font-semibold ${BADGE[r.status]}`}
                  >
                    {r.status}
                  </span>
                </div>

                {/* Category and date */}
                <p className="mt-1.5 truncate text-[9px] text-slate-300">
                  {r.detail}
                </p>

                {/* Days info + view record link */}
                <div className="mt-3 border-t border-[#272D39] pt-2 text-[9px] text-teal-400">
                  {r.note} ·{" "}
                  <button
                    type="button"
                    // CHANGED: also opens the View modal (parent callback still works)
                    onClick={() => {
                      setViewing(r);
                      onViewRecord?.(r);
                    }}
                    className="cursor-pointer hover:underline"
                  >
                    View record
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </motion.div>

      {/* ADDED: View modal (opens when `viewing` has a renewal) */}
      <ViewRenewalDeadlineModal
        open={viewing !== null}
        data={viewing ? toViewData(viewing) : null}
        onClose={() => setViewing(null)}
        onEdit={() => {
          if (viewing) onEdit?.(viewing);
        }}
        onDelete={() => {
          if (viewing) onDelete?.(viewing);
        }}
      />
    </>
  );
}