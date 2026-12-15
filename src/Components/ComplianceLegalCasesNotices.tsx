// File: src/Components/ComplianceLegalCasesNotices.tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
// ADDED: View Records modal (Legal Compliance design)
import ViewLegalComplianceModal from "@/Components/ViewLegalComplianceModal";
// ADDED: Edit Records modal (Legal Compliance design)
import EditLegalComplianceModal, {
  type EditableComplianceRecord,
  type EditCompliancePayload,
} from "@/Components/EditLegalComplianceModal";

/* ---------- Animation (same as legal-compliance page) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: EASE },
  },
};

/* ---------- Types ---------- */

type CaseStatus = "Under Review" | "Pending" | "Open" | "Closed" | "Resolved";

type LegalCase = {
  id: number;
  // Case / notice title shown in orange
  title: string;
  // Reference number
  refNo: string;
  // Empty string = missing document, "Not required" = no document needed
  document: string;
  responsible: string;
  dateRecorded: string;
  status: CaseStatus;
  // ADDED: optional description (filled from the Edit Records modal)
  description?: string;
};

/* ---------- Data (replace with API data later) ---------- */

const initialCases: LegalCase[] = [
  {
    id: 1,
    title: "Legal notice Record",
    refNo: "NOTICE-2026-07",
    document: "",
    responsible: "Anita Deshmukh",
    dateRecorded: "23-Oct-2026",
    status: "Under Review",
  },
  {
    id: 2,
    title: "Consumer Forum Case",
    refNo: "CF/PNE/2025/331",
    document: "",
    responsible: "Anita Deshmukh",
    dateRecorded: "23-Oct-2026",
    status: "Pending",
  },
  {
    id: 3,
    title: "Municipal Water Notice",
    refNo: "PMC/W/772",
    document: "Water Supply Notice — Nov 2026",
    responsible: "Anita Deshmukh",
    dateRecorded: "23-Oct-2026",
    status: "Under Review",
  },
  {
    id: 4,
    title: "Water Tank Cleaning",
    refNo: "WAT/26/TC07",
    document: "Not required",
    responsible: "Anita Deshmukh",
    dateRecorded: "23-Oct-2026",
    status: "Under Review",
  },
  {
    id: 5,
    title: "Legal notice Record",
    refNo: "NOTICE-2026-07",
    document: "",
    responsible: "Anita Deshmukh",
    dateRecorded: "23-Oct-2026",
    status: "Under Review",
  },
];

// 10 records per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// At most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- ADDED: Edit modal helpers ---------- */

// All status values a case can have (shown in the Status dropdown of the Edit modal)
const STATUS_OPTIONS: CaseStatus[] = [
  "Under Review",
  "Pending",
  "Open",
  "Closed",
  "Resolved",
];

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "23-Oct-2026" -> "2026-10-23" (format needed by the date input)
const toIsoDate = (text: string) => {
  const [d, m, y] = text.split("-");
  const idx = MONTHS.indexOf(m);
  if (!d || idx < 0 || !y) return "";
  return `${y}-${String(idx + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
};

// "2026-10-23" -> "23-Oct-2026" (format shown in the table)
const fromIsoDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d}-${MONTHS[Number(m) - 1]}-${y}`;
};

// Table row -> data used by the Edit modal
const toEditable = (r: LegalCase): EditableComplianceRecord => ({
  id: r.id,
  name: r.title,
  category: "Legal Cases",
  responsiblePerson: r.responsible,
  description: r.description ?? "",
  effectiveDate: toIsoDate(r.dateRecorded),
  status: r.status,
  referenceNumber: r.refNo,
  requiresDocument: r.document !== "Not required",
  linkedDocuments:
    r.document && r.document !== "Not required" ? [r.document] : [],
});

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "blue" | "red" | "slate";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  slate: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const statusTone: Record<CaseStatus, Tone> = {
  "Under Review": "blue",
  Pending: "slate",
  Open: "orange",
  Closed: "red",
  Resolved: "green",
};

function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium ${toneClass[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Shared styles (same as legal-compliance page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Row action menu items
const menuItems = [
  { key: "view", label: "View Records", icon: Eye, danger: false },
  { key: "edit", label: "Edit Records", icon: Pencil, danger: false },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
] as const;

/* ---------- Props ---------- */

type Props = {
  // Optional callbacks so the parent page can open its own modals
  onView?: (row: LegalCase) => void;
  onEdit?: (row: LegalCase) => void;
};

/* ---------- Component ---------- */

export default function ComplianceLegalCasesNotices({ onView, onEdit }: Props) {
  const [page, setPage] = useState(1);
  // Case rows (kept in state so Delete can update the table)
  const [cases, setCases] = useState<LegalCase[]>(initialCases);
  // ADDED: case shown in the View Records modal (null = modal closed)
  const [viewing, setViewing] = useState<LegalCase | null>(null);
  // ADDED: case shown in the Edit Records modal (null = modal closed)
  const [editing, setEditing] = useState<LegalCase | null>(null);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // All rows (search and filters removed)
  const list = cases;

  // Close the action menu on outside click, scroll or resize
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  const openMenu = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    e.stopPropagation();
    if (menu?.id === id) return setMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    // Menu is ~170px wide and ~120px tall; flip up if there is no room below
    const top =
      rect.bottom + 120 > window.innerHeight ? rect.top - 120 : rect.bottom + 6;
    setMenu({ id, top, left: Math.max(8, rect.right - 170) });
  };

  // Handle a click on one of the row menu items
  const onMenuAction = (key: (typeof menuItems)[number]["key"], id: number) => {
    const row = cases.find((r) => r.id === id);
    if (key === "delete") setCases((prev) => prev.filter((r) => r.id !== id));
    // CHANGED: View Records also opens the modal below (parent callback still works)
    if (key === "view" && row) {
      setViewing(row);
      onView?.(row);
    }
    // CHANGED: Edit Records also opens the Edit modal below (parent callback still works)
    if (key === "edit" && row) {
      setEditing(row);
      onEdit?.(row);
    }
    setMenu(null);
  };

  // ADDED: Save from the Edit modal -> update the row in the table
  const onEditSave = (data: EditCompliancePayload) => {
    setCases((prev) =>
      prev.map((r) =>
        r.id === data.id
          ? {
              ...r,
              title: data.name,
              refNo: data.referenceNumber ?? "",
              responsible: data.responsiblePerson ?? "",
              status: data.status as CaseStatus,
              description: data.description,
              // Keep the old date when no effective date is chosen
              dateRecorded: data.effectiveDate
                ? fromIsoDate(data.effectiveDate)
                : r.dateRecorded,
              // No document needed -> "Not required"; otherwise linked / uploaded file name ("" = missing)
              document: !data.requiresDocument
                ? "Not required"
                : (data.linkedDocuments?.[0] ?? data.file?.name ?? ""),
            }
          : r,
      ),
    );
  };

  /* ---------- Pagination ---------- */

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (delete)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Page number buttons: at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(
      page - Math.floor(MAX_PAGE_BUTTONS / 2),
      totalPages - MAX_PAGE_BUTTONS + 1,
    ),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from(
    { length: lastBtn - firstBtn + 1 },
    (_, i) => firstBtn + i,
  );

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  return (
    <motion.div
      variants={item}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      className="flex min-w-0 flex-col gap-3"
    >
      {/* Section heading with the blue accent bar on the left */}
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Legal Cases &amp; Notices</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Neutral record tracking only; no legal advice or case outcome is
          inferred.
        </p>
      </div>

      {/* Cases table (scrolls sideways on small screens) */}
      <div className={`${CARD} p-4`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left text-[11px]">
            <thead className="uppercase text-slate-400">
              <tr>
                <th className={th}>Case / Notice Title</th>
                <th className={`${th} text-center`}>Reference No</th>
                <th className={`${th} text-center`}>Related Document</th>
                <th className={`${th} text-center`}>Responsible</th>
                <th className={`${th} text-center`}>Date Recorded</th>
                <th className={`${th} text-center`}>Status</th>
                <th className={`${th} text-center`}>Action</th>
              </tr>
            </thead>

            <tbody>
              {pageRows.map((r) => (
                <tr key={r.id} className="hover:bg-white/2">
                  {/* Case / notice title (orange) */}
                  <td className={`${td} font-semibold text-orange-400`}>
                    {r.title}
                  </td>

                  <td className={`${td} text-center text-slate-300`}>
                    {r.refNo}
                  </td>

                  {/* Related document: missing (red), not required (orange) or file name */}
                  <td className={`${td} text-center font-medium`}>
                    {!r.document ? (
                      <span className="text-red-400">Missing Document</span>
                    ) : r.document === "Not required" ? (
                      <span className="text-orange-400">Not required</span>
                    ) : (
                      <span className="inline-block max-w-40 whitespace-normal text-slate-300">
                        {r.document}
                      </span>
                    )}
                  </td>

                  <td className={`${td} text-center text-slate-300`}>
                    {r.responsible}
                  </td>
                  <td className={`${td} text-center text-slate-300`}>
                    {r.dateRecorded}
                  </td>

                  {/* Status */}
                  <td className={`${td} text-center`}>
                    <StatusBadge tone={statusTone[r.status]}>
                      {r.status}
                    </StatusBadge>
                  </td>

                  {/* Actions */}
                  <td className={`${td} text-center`}>
                    <button
                      type="button"
                      onClick={(e) => openMenu(e, r.id)}
                      aria-label="Open actions menu"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                    >
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}

              {list.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className={`${td} py-8 text-center text-slate-500`}
                  >
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
          <span>
            Showing {start}-{end} of {list.length} records
          </span>
          <div className="flex flex-wrap items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              aria-label="Previous page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {pages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`h-7 min-w-7 cursor-pointer rounded-md border px-1.5 text-[11px] ${
                  p === page
                    ? "border-transparent bg-linear-to-br from-[#6C63FF] to-[#4DA3FF] font-semibold text-white"
                    : "border-[#272D39] hover:bg-white/5"
                }`}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              aria-label="Next page"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ key, label, icon: Icon, danger }) => (
            <button
              key={key}
              type="button"
              onClick={() => onMenuAction(key, menu.id)}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${
                danger
                  ? "text-red-400 hover:bg-red-500/10"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ADDED: View Records modal (opens when `viewing` has a case).
          The case row is mapped to the modal data */}
      <ViewLegalComplianceModal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        data={
          viewing
            ? {
                title: viewing.title,
                category: "Legal Cases",
                referenceNo: viewing.refNo,
                status: viewing.status,
                effectiveDate: viewing.dateRecorded,
                responsible: viewing.responsible,
                lastUpdate: viewing.dateRecorded,
                // Empty list => red "Document missing" box inside the modal
                documents: viewing.document
                  ? [{ name: viewing.document }]
                  : [],
              }
            : null
        }
        // CHANGED: Edit Records: close the view modal, open the Edit modal and call the parent callback
        onEdit={() => {
          if (viewing) {
            setEditing(viewing);
            onEdit?.(viewing);
          }
          setViewing(null);
        }}
        // Delete: remove the row from the table and close the modal
        onDelete={() => {
          if (viewing) {
            setCases((prev) => prev.filter((r) => r.id !== viewing.id));
          }
          setViewing(null);
        }}
      />

      {/* ADDED: Edit Records modal (opens when `editing` has a case).
          The case row is mapped to the modal data */}
      <EditLegalComplianceModal
        record={editing ? toEditable(editing) : null}
        statuses={STATUS_OPTIONS}
        onClose={() => setEditing(null)}
        onSave={onEditSave}
      />
    </motion.div>
  );
}