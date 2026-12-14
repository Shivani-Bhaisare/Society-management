"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Dumbbell,
  Eye,
  Home,
  MoreVertical,
  Plus,
  ReceiptText,
  Search,
  Settings,
  SlidersHorizontal,
  Upload,
  Wallet,
  Zap,
} from "lucide-react";
import { Badge } from "@/Components/ui";
import InvoiceDetailsModal from "@/Components/InvoiceDetailsModal";
import AddGenerateBillModal from "@/Components/AddGenerateBillModal";
import BillingSettingModal, {
  type ChargeRule,
} from "@/Components/BillingSettingModal";
// ADDED: Filter modal
import FilterMaintenanceModal, {
  EMPTY_MAINTENANCE_FILTERS,
} from "@/Components/FilterMaintenanceModal";

/* ---------- Animation (same as residents master) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease: EASE },
  },
};

/* ---------- Pagination ---------- */

// ADDED: 10 invoices per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type PaymentStatus = "Paid" | "Overdue" | "Partially Paid";

type Invoice = {
  id: number;
  invoice: string;
  unit: string;
  tower: string;
  resident: string;
  period: string;
  base: string;
  additional: string;
  total: string;
  due: string;
  status: PaymentStatus;
};

// One row of the Charge Components list
type ChargeItem = {
  id: string;
  name: string;
  note: string;
  rate: string;
  icon: React.ElementType;
  active: boolean;
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as residents master)
const stats = [
  {
    label: "Total Units",
    value: "646",
    sub: "Active billing units",
    subC: "text-blue-400",
    icon: Building2,
    c: "#6C63FF",
  },
  {
    label: "Total Billed",
    value: "₹9,80,589",
    sub: "September 2026 cycle",
    subC: "text-slate-400",
    icon: ReceiptText,
    c: "#3B82F6",
  },
  {
    label: "Collected",
    value: "₹2.41L",
    sub: "Received so far",
    subC: "text-emerald-400",
    icon: Wallet,
    c: "#10B981",
  },
  {
    label: "Outstanding",
    value: "₹2.55L",
    sub: "Pending collection",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Overdue Invoices",
    value: "1",
    sub: "Needs follow-up",
    subC: "text-red-400",
    icon: AlertTriangle,
    c: "#EF4444",
  },
];

// Mini summary boxes inside the billing cycle card
const cycleSummary = [
  { label: "Units Billed", value: "634/703" },
  { label: "Total Billed", value: "₹9,78,855" },
  { label: "Collected", value: "₹8,41,000" },
  { label: "Remaining", value: "₹1,58,000" },
];

// Collection progress legend
const collectionLegend = [
  { label: "Paid 603", color: "bg-emerald-500" },
  { label: "Partially Paid 21", color: "bg-amber-500" },
  { label: "Unpaid 10", color: "bg-red-500" },
];
const collectionPct = 86.4;

// Invoice table rows
const invoices: Invoice[] = [
  {
    id: 1,
    invoice: "INV-48978",
    unit: "B-804",
    tower: "Tower B",
    resident: "Amit Sharma",
    period: "September 2026",
    base: "₹8,589",
    additional: "₹589",
    total: "₹9,178",
    due: "Sep 10 2026",
    status: "Paid",
  },
  {
    id: 2,
    invoice: "INV-48979",
    unit: "B-806",
    tower: "Tower B",
    resident: "Priya Nair",
    period: "September 2026",
    base: "₹8,589",
    additional: "₹589",
    total: "₹9,178",
    due: "Sep 10 2026",
    status: "Paid",
  },
  {
    id: 3,
    invoice: "INV-48980",
    unit: "T-304",
    tower: "Tower T",
    resident: "Rohan Verma",
    period: "September 2026",
    base: "₹8,589",
    additional: "₹589",
    total: "₹9,178",
    due: "Sep 10 2026",
    status: "Overdue",
  },
  {
    id: 4,
    invoice: "INV-48981",
    unit: "B-304",
    tower: "Tower B",
    resident: "Neha Kapoor",
    period: "September 2026",
    base: "₹8,589",
    additional: "₹589",
    total: "₹9,178",
    due: "Sep 10 2026",
    status: "Partially Paid",
  },
  {
    id: 5,
    invoice: "INV-48982",
    unit: "E-401",
    tower: "Tower E",
    resident: "Vikram Patel",
    period: "September 2026",
    base: "₹8,589",
    additional: "₹589",
    total: "₹9,178",
    due: "Sep 10 2026",
    status: "Paid",
  },
];

// Charge components (rate list)
// The ids match the default rules in the Billing Setting drawer
const charges = [
  {
    id: "base",
    name: "Base Maintenance",
    note: "Base society charge per unit",
    rate: "₹1,200 / Month",
    icon: Home,
  },
  {
    id: "parking",
    name: "Parking Charges",
    note: "Per allotted parking slot",
    rate: "₹200 / slot",
    icon: Car,
  },
  {
    id: "clubhouse",
    name: "Clubhouse Charges",
    note: "As per subscription",
    rate: "₹250 - ₹450",
    icon: Dumbbell,
  },
  {
    id: "water",
    name: "Water Charges",
    note: "Slab based, 4 tiers",
    rate: "₹8.5 / sq.ft",
    icon: Droplets,
  },
  {
    id: "generator",
    name: "Generator / Backup",
    note: "Based on usage",
    rate: "₹200 / month",
    icon: Zap,
  },
];

// Unit text shown after the amount of a newly added charge
const RATE_UNITS: Record<string, string> = {
  "Fixed Amount Per Unit": "/ unit",
  "Per Sq.Ft": "/ sq.ft",
  "Per Slot": "/ slot",
  "Based On Usage": "/ usage",
  "Slab Based": "/ slab",
};

// Billing alerts (each has its own action button)
const alerts = [
  {
    text: "94 overdue invoices",
    action: "Send Reminders",
    icon: Bell,
    iconC: "bg-blue-500/15 text-blue-400",
  },
  {
    text: "Charge rates need review",
    action: "Review Rates",
    icon: Settings,
    iconC: "bg-emerald-500/15 text-emerald-400",
  },
  {
    text: "2 failed generation attempts",
    action: "Retry Now",
    icon: AlertTriangle,
    iconC: "bg-red-500/15 text-red-400",
  },
];

/* ---------- Badge tones (same Badge component) ---------- */

const statusTone: Record<PaymentStatus, "green" | "red" | "orange"> = {
  Paid: "green",
  Overdue: "red",
  "Partially Paid": "orange",
};

/* ---------- Shared styles (same as residents master) ---------- */

// Dark card (same colors and border as the residents master Card)
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "whitespace-nowrap border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Gradient button used for the main actions
const gradientBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Outlined button used for the secondary actions
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Row action menu items (only View Details)
const menuItems = [{ label: "View Details", icon: Eye }];

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="border-l-2 border-blue-500 pl-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

/* ---------- Page ---------- */

export default function MaintenanceBillingPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // Invoice selected for the details drawer
  const [selected, setSelected] = useState<Invoice | null>(null);
  // Generate Bills popup open / close
  const [generateOpen, setGenerateOpen] = useState(false);
  // Billing Setting popup (manage charge rules) open / close
  const [billingSettingOpen, setBillingSettingOpen] = useState(false);
  // ADDED: Filter modal open / closed and applied filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_MAINTENANCE_FILTERS);
  // Charge rules saved from the Billing Setting drawer
  const [savedRules, setSavedRules] = useState<ChargeRule[] | undefined>();
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Search by invoice, unit, resident or status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((r) =>
      [r.invoice, r.unit, r.resident, r.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query]);

  // ADDED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ADDED: page number buttons: at most 10 at a time, moving with the current page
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

  // ADDED: "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  // Charge Components list = default charges + charges added in Billing Setting
  const chargeList = useMemo<ChargeItem[]>(() => {
    const rules = savedRules ?? [];
    // On / off switches from the drawer decide Active / Inactive
    const enabledById = new Map(rules.map((r) => [r.id, r.enabled]));

    const defaults = charges.map((c) => ({
      ...c,
      active: enabledById.get(c.id) ?? true,
    }));

    // Newly added charges (saved from the Charge Rules form)
    const added = rules
      .filter((r) => r.id.startsWith("custom-"))
      .map((r) => ({
        id: r.id,
        name: r.name,
        note: `${r.method} · ${r.appliesTo}`,
        rate: `₹${(r.amount ?? 0).toLocaleString("en-IN")} ${
          RATE_UNITS[r.method ?? ""] ?? ""
        }`,
        icon: ReceiptText,
        active: r.enabled,
      }));

    return [...defaults, ...added];
  }, [savedRules]);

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
    // Menu is ~170px wide and ~55px tall; flip up if there is no room below
    const top =
      rect.bottom + 55 > window.innerHeight ? rect.top - 55 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Heading */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">
            Maintenance & Billing
          </h1>
          <p className="text-xs text-slate-400">
            Manage maintenance charges, generate invoices and track society-wide
            billing and collections.
          </p>
        </motion.div>

        {/* Billing Setting, Export, then Generate Bills (main action last) */}
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            className={gradientBtn}
            onClick={() => setGenerateOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Generate Bills
          </button>
          <button
            type="button"
            className={outlineBtn}
            onClick={() => setBillingSettingOpen(true)}
          >
            <Settings className="h-3.5 w-3.5" /> Billing Setting
          </button>
          <button type="button" className={outlineBtn}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as residents master) */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map(({ label, value, sub, subC, icon: Icon, c }) => (
          <motion.div
            key={label}
            variants={item}
            className="relative overflow-hidden rounded-xl border border-[#272D39] bg-[#10131A] p-4"
          >
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: `${c}26`, color: c }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className={`mt-1 text-[10px] ${subC}`}>{sub}</p>
            <span
              className="absolute inset-x-0 bottom-0 h-[3px]"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Billing cycle */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitle
            title="Billing Cycle September 2026"
            sub="Billing Period: September 1–30, 2026"
          />

          <div className="flex items-center gap-2">
            {/* Generated pill (mint green, same as Figma) */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-[11px] font-medium text-emerald-700">
              <Check className="h-3 w-3" strokeWidth={3} />
              Generated
            </span>

            {/* View billing summary (white button, same as Figma) */}
            <button
              type="button"
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-[11px] font-medium text-slate-800 transition hover:bg-slate-100 active:scale-95"
            >
              View billing summary <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className={`${CARD} p-4`}>
          {/* Mini summary boxes (2 cols on mobile, 4 cols from tablet) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cycleSummary.map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <p className="text-[10px] text-slate-400">{s.label}</p>
                <p className="mt-1 text-sm font-bold">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Collection progress */}
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Collection progress</span>
            <span className="font-medium">{collectionPct}% collected</span>
          </div>
          {/* Progress bar: green fill on a white track */}
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
            <span
              className="block h-full rounded-full bg-emerald-500"
              style={{ width: `${collectionPct}%` }}
            />
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
            {collectionLegend.map((l) => (
              <span key={l.label} className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${l.color}`} />
                {l.label}
              </span>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Invoice management */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex flex-col gap-3"
      >
        <SectionTitle
          title="Invoice Management"
          sub="Review Monthly Invoices, Payment Status, and Outstanding Balances"
        />

        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              // CHANGED: a new search starts from page 1
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Invoice, Resident, Unit..."
              className={`${field} pl-9`}
            />
          </div>

          {/* ADDED: Filter button opens the Filter modal */}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 hover:bg-white/5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Invoices table (scrolls sideways on small screens) */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-250 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Invoice ID</th>
                  <th className={th}>Unit / Flat</th>
                  <th className={th}>Resident Name</th>
                  <th className={th}>Billing Period</th>
                  <th className={th}>Base Maintenance</th>
                  <th className={th}>Additional</th>
                  <th className={th}>Total Amount</th>
                  <th className={th}>Due Date</th>
                  <th className={th}>Payment Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {/* CHANGED: only the 10 rows of the current page */}
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/2">
                    {/* Invoice id */}
                    <td className={`${td} font-medium`}>{r.invoice}</td>

                    {/* Unit + tower */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block text-slate-300">{r.unit}</span>
                        <span className="block text-[10px] text-slate-400">
                          {r.tower}
                        </span>
                      </span>
                    </td>

                    <td className={`${td} text-slate-300`}>{r.resident}</td>
                    <td className={`${td} text-slate-300`}>{r.period}</td>
                    <td className={`${td} text-slate-300`}>{r.base}</td>
                    <td className={`${td} text-slate-300`}>{r.additional}</td>
                    <td className={`${td} font-medium`}>{r.total}</td>
                    <td className={`${td} text-slate-300`}>{r.due}</td>

                    {/* Payment status */}
                    <td className={td}>
                      <Badge tone={statusTone[r.status]}>{r.status}</Badge>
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
                      colSpan={10}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No invoices found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} invoices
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
      </motion.section>

      {/* Charge components + billing alerts */}
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        {/* ---------- Charge components (2/3 width on laptop) ---------- */}
        <motion.section
          variants={item}
          className="flex min-w-0 flex-col gap-3 lg:col-span-2"
        >
          <div className="flex items-start justify-between gap-3">
            <SectionTitle title="Charge Components" sub="Configured rates" />
            <button
              type="button"
              onClick={() => setBillingSettingOpen(true)}
              className="flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-500 hover:text-blue-400"
            >
              Manage Charge Rates <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {chargeList.map(({ id, name, note, rate, icon: Icon, active }) => (
              <div
                key={id}
                className="flex items-center gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2"
              >
                {/* Icon box */}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6C63FF]/15 text-[#8B85FF]">
                  <Icon className="h-4 w-4" />
                </span>

                {/* Name + note */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{name}</p>
                  <p className="truncate text-[10px] text-slate-400">{note}</p>
                </div>

                {/* Rate + status */}
                <span className="shrink-0 text-[11px] font-medium">{rate}</span>
                <span className="hidden shrink-0 sm:block">
                  <Badge tone={active ? "green" : "orange"}>
                    {active ? "Active" : "Inactive"}
                  </Badge>
                </span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* ---------- Billing alerts ---------- */}
        <motion.section variants={item} className="flex min-w-0 flex-col gap-3">
          <SectionTitle title="Billing Alerts" sub="Needs your attention" />

          <div className={`${CARD} flex flex-1 flex-col gap-2 p-3`}>
            {alerts.map(({ text, action, icon: Icon, iconC }) => (
              <div
                key={text}
                className="flex items-center gap-3 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconC}`}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <p className="min-w-0 flex-1 text-[11px] text-slate-300">
                  {text}
                </p>

                <button
                  type="button"
                  className="shrink-0 cursor-pointer rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:opacity-90 active:scale-95"
                >
                  {action}
                </button>
              </div>
            ))}
          </div>
        </motion.section>
      </motion.div>

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {menuItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                // Open the details drawer for the invoice whose menu is open
                setSelected(invoices.find((i) => i.id === menu.id) ?? null);
                setMenu(null);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Invoice details drawer */}
      <InvoiceDetailsModal
        open={!!selected}
        invoice={selected}
        onClose={() => setSelected(null)}
      />

      {/* Generate bills popup */}
      <AddGenerateBillModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
      />

      {/* Billing setting popup (manage charge rules) */}
      <BillingSettingModal
        open={billingSettingOpen}
        rules={savedRules}
        onClose={() => setBillingSettingOpen(false)}
        onSave={(rules) => setSavedRules(rules)}
      />

      {/* ADDED: Filter modal (opens when filterOpen = true) */}
      <FilterMaintenanceModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        initial={filters}
        onApply={setFilters}
      />
    </div>
  );
}