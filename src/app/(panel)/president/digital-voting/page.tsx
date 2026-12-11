"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Vote,
  Radio,
  CheckCircle2,
  Users,
  Search,
  SlidersHorizontal,
  Plus,
  MoreVertical,
  Eye,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
// Create Poll modal
import AddCreatePollModal, {
  type PollPayload,
} from "@/Components/AddCreatePollModal";
// Filter modal
import FilterPollsModal from "@/Components/FilterPollsModal";
// View Details modal
import ViewPollDetailsModal, {
  type PollDetails,
} from "@/Components/ViewPollDetailsModal";
// ADDED: Voting History drawer (opens from "View Details" in the History tab)
import ViewVotingHistoryModal from "@/Components/ViewVotingHistoryModal";

/* ---------- Animation (same as complaints page) ---------- */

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

/* ---------- Pagination (same as committee page) ---------- */

const PAGE_SIZE = 10; // 10 polls per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Types ---------- */

type PollStatus = "Active" | "Completed" | "Cancelled" | "Draft";
type Audience = "Entire Society" | "Owners" | "Committee";
type PollCategory =
  | "Society Poll"
  | "Committee Voting"
  | "Resolution Voting"
  | "AGM Voting"
  | "Opinion Poll";
type RoleKey =
  | "president"
  | "secretary"
  | "treasurer"
  | "committee"
  | "owner"
  | "tenant";

type Poll = {
  id: number;
  title: string;
  question: string;
  votingType: string;
  category: string; // string so the Create Poll form categories also fit
  audience: string; // string so the Create Poll form audiences also fit
  period: string;
  responses: number;
  status: PollStatus;
  // Extra data coming from the Create Poll form (optional for the sample rows)
  startAt?: string;
  endAt?: string;
  options?: string[];
  anonymous?: boolean;
};

/* ---------- Role based permissions ---------- */

const roles: {
  key: RoleKey;
  label: string;
  canCreate: boolean; // can create a new poll
  canCancel: boolean; // can cancel a poll
  canInterim: boolean; // can see interim results
}[] = [
  { key: "president", label: "President", canCreate: true, canCancel: true, canInterim: true },
  { key: "secretary", label: "Secretary", canCreate: true, canCancel: true, canInterim: true },
  { key: "treasurer", label: "Treasurer", canCreate: false, canCancel: false, canInterim: true },
  { key: "committee", label: "Committee Member", canCreate: false, canCancel: false, canInterim: true },
  { key: "owner", label: "Owner", canCreate: false, canCancel: false, canInterim: false },
  { key: "tenant", label: "Tenant", canCreate: false, canCancel: false, canInterim: false },
];

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as complaints)
const stats = [
  { label: "Total Polls", value: "25", sub: "All Voting Records", subC: "text-blue-400", icon: Vote, c: "#3B82F6" },
  { label: "Active Polls", value: "10", sub: "Currently Open", subC: "text-orange-400", icon: Radio, c: "#F59E0B" },
  { label: "Completed Polls", value: "12", sub: "Final Results Available", subC: "text-emerald-400", icon: CheckCircle2, c: "#10B981" },
  { label: "Total Responses", value: "452", sub: "Across All Polls", subC: "text-violet-400", icon: Users, c: "#6C63FF" },
];

// Poll rows
const initialPolls: Poll[] = [
  { id: 1, title: "Water Conservation Initiative", question: "Should the Society Implement the Proposed Water...", votingType: "Yes / No", category: "Society Poll", audience: "Entire Society", period: "24-Oct-2026 To 30-Oct-2026", responses: 50, status: "Active" },
  { id: 2, title: "Common Area Renovation Proposal", question: "Which Renovation Approach Should Be Considered?", votingType: "Yes / No", category: "Resolution Voting", audience: "Owners", period: "14-Oct-2026 To 20-Oct-2026", responses: 20, status: "Active" },
  { id: 3, title: "Annual General Meeting Agenda", question: "Do you Approve the Proposed AGM Agenda?", votingType: "Yes / No", category: "AGM Voting", audience: "Committee", period: "24-Oct-2026 To 30-Oct-2026", responses: 10, status: "Active" },
  { id: 4, title: "Committee Maintenance Decision", question: "Should the Maintenance Forecast be Renewed?", votingType: "Yes / No", category: "Committee Voting", audience: "Entire Society", period: "14-Oct-2026 To 18-Oct-2026", responses: 60, status: "Active" },
  { id: 5, title: "Preferred Community Event", question: "Which Committee Event Would You Prefer This Year?", votingType: "Yes / No", category: "Opinion Poll", audience: "Owners", period: "24-Oct-2026 To 30-Oct-2026", responses: 40, status: "Completed" },
];

const categoryTabs: ("All" | PollCategory)[] = [
  "All",
  "Society Poll",
  "Committee Voting",
  "Resolution Voting",
  "AGM Voting",
  "Opinion Poll",
];

/* ---------- Date helpers (datetime-local value -> readable text) ---------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-10-24T10:14" -> "24-Oct-2026"
function fmtDate(v?: string) {
  if (!v) return "";
  const [y, m, d] = v.slice(0, 10).split("-");
  return `${d}-${MONTHS[Number(m) - 1]}-${y}`;
}

// "2026-10-24T22:14" -> "24-Oct-2026, 10:14 PM"
function fmtDateTime(v?: string) {
  if (!v) return "";
  const [h = "0", min = "00"] = (v.split("T")[1] ?? "").split(":");
  const hour = Number(h);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${fmtDate(v)}, ${String(hour12).padStart(2, "0")}:${min} ${ampm}`;
}

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "violet" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const statusTone: Record<PollStatus, Tone> = {
  Active: "green",
  Completed: "violet",
  Cancelled: "red",
  Draft: "gray",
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

/* ---------- Shared styles (same as complaints page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style (Filters)
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Section heading with the blue accent bar on the left (outside the card)
function SectionTitle({
  title,
  sub,
  right,
}: {
  title: string;
  sub: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 min-[480px]:flex-row min-[480px]:items-start min-[480px]:justify-between">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

// Small select dropdown (All Voting Type / All Status)
function FilterSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-3 pr-8 text-xs text-slate-300 outline-none transition-colors hover:bg-white/5 focus:border-[#A29CFF]/60"
      >
        {options.map((o) => (
          <option key={o} value={o} className="bg-[#10131A]">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ---------- Page ---------- */

export default function DigitalVotingPage() {
  // Fixed role for this page (replace with the logged in user's role later)
  const role = "president" as RoleKey;

  const [polls, setPolls] = useState<Poll[]>(initialPolls);
  const [view, setView] = useState<"records" | "history">("records");
  const [category, setCategory] = useState<"All" | PollCategory>("All");
  const [typeFilter, setTypeFilter] = useState("All Voting Type");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [query, setQuery] = useState("");
  // Current page of the polls table
  const [page, setPage] = useState(1);
  // Create Poll modal open / close state
  const [pollOpen, setPollOpen] = useState(false);
  // Filter modal open / close state
  const [filterOpen, setFilterOpen] = useState(false);
  // View Details modal state (stores the poll id)
  const [detailsId, setDetailsId] = useState<number | null>(null);
  // ADDED: Voting History drawer open / close state (stores the poll id)
  const [historyId, setHistoryId] = useState<number | null>(null);
  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // Current role permissions
  const me = roles.find((r) => r.key === role)!;

  // Filter polls by view, category, type, status and search text
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return polls.filter((p) => {
      if (view === "history" && p.status === "Active") return false;
      if (category !== "All" && p.category !== category) return false;
      if (typeFilter !== "All Voting Type" && p.votingType !== typeFilter)
        return false;
      if (statusFilter !== "All Status" && p.status !== statusFilter)
        return false;
      if (!q) return true;
      return [p.title, p.question, p.audience, p.category, p.status].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [polls, view, category, typeFilter, statusFilter, query]);

  const historyCount = polls.filter((p) => p.status !== "Active").length;

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the 10 rows of the current page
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
    // Menu is ~170px wide and ~80px tall; flip up if there is no room below
    const top =
      rect.bottom + 80 > window.innerHeight ? rect.top - 80 : rect.bottom + 6;
    setMenu({ id, top, left: rect.right - 170 });
  };

  // Cancel a poll (president / secretary only)
  const cancelPoll = (id: number) =>
    setPolls((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "Cancelled" } : p)),
    );

  // Add the poll filled in the Create Poll form to the table
  const addPoll = (d: PollPayload) =>
    setPolls((prev) => [
      {
        id: d.id,
        title: d.title,
        question: d.question,
        votingType: d.votingType,
        category: d.category,
        audience: d.audience,
        period:
          d.startAt && d.endAt
            ? `${fmtDate(d.startAt)} To ${fmtDate(d.endAt)}`
            : "-",
        responses: 0,
        status: d.action === "draft" ? "Draft" : "Active",
        startAt: d.startAt,
        endAt: d.endAt,
        options: d.options,
        anonymous: d.anonymous,
      },
      ...prev,
    ]);

  const menuPoll = polls.find((p) => p.id === menu?.id);

  // Build the View Details data from the selected poll
  const detailsPoll = useMemo<PollDetails | undefined>(() => {
    const p = polls.find((x) => x.id === detailsId);
    if (!p) return undefined;
    // Yes / No polls show two bars, multiple choice polls show one bar per option
    const labels =
      p.votingType === "Multiple Choice" && p.options?.length
        ? p.options
        : ["Yes", "No"];
    return {
      title: p.title,
      category: p.category,
      configuration: p.votingType,
      audience: p.audience,
      responses: p.responses,
      status: p.status,
      votingPeriod:
        p.startAt && p.endAt
          ? `${fmtDateTime(p.startAt)} → ${fmtDateTime(p.endAt)}`
          : p.period,
      question: p.question,
      results: labels.map((label) => ({ label, votes: 0, percent: 0 })),
      totalResponses: p.responses,
      anonymous: p.anonymous,
      records: [],
    };
  }, [polls, detailsId]);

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
            Digital Voting & Polls
          </h1>
          <p className="text-xs text-slate-400">
            Create and Manage Society Polls, Committee Decisions and Voting
            Records.
          </p>
        </motion.div>

        {/* Create Poll button (only for roles that can create) */}
        {me.canCreate && (
          <motion.div variants={item} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPollOpen(true)}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" /> Create Poll
            </button>
          </motion.div>
        )}
      </motion.div>

      {/* Stat cards (same grid and card size as complaints) */}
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

      {/* ---------- Polls & voting records ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title="Polls & voting records"
          sub={`${list.length} Illustrative Records Shown`}
          right={
            // Records / History tabs
            <div className="flex shrink-0 items-center gap-4 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setView("records");
                  setPage(1);
                }}
                className={`flex cursor-pointer items-center gap-1.5 border-b-2 pb-1 transition ${
                  view === "records"
                    ? "border-blue-500 text-blue-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                Polls & Voting Records
                <span className="rounded bg-blue-500/15 px-1.5 text-[9px] text-blue-400">
                  {polls.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("history");
                  setPage(1);
                }}
                className={`flex cursor-pointer items-center gap-1.5 border-b-2 pb-1 transition ${
                  view === "history"
                    ? "border-blue-500 text-blue-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                Voting History
                <span className="rounded bg-white/10 px-1.5 text-[9px] text-slate-300">
                  {historyCount}
                </span>
              </button>
            </div>
          }
        />

        {/* Search + filters */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 md:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1); // new search starts from page 1
              }}
              placeholder="Search Polls or Questions"
              className={`${field} pl-9`}
            />
          </div>
          <FilterSelect
            value={typeFilter}
            onChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
            options={["All Voting Type", "Yes / No"]}
          />
          <FilterSelect
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={["All Status", "Active", "Completed", "Cancelled"]}
          />
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className={outlineBtn}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Table card */}
        <div className={`${CARD} p-4`}>
          {/* Category tabs */}
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {categoryTabs.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setCategory(t);
                  setPage(1);
                }}
                className={`shrink-0 cursor-pointer rounded-md border px-3 py-1 text-[11px] transition ${
                  category === t
                    ? "border-blue-600 bg-blue-600/15 text-blue-400"
                    : "border-[#272D39] text-slate-400 hover:bg-white/5"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-225 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Poll / Voting Title</th>
                  <th className={`${th} text-center`}>Voting Type</th>
                  <th className={`${th} text-center`}>Audience</th>
                  <th className={`${th} text-center`}>Voting Period</th>
                  <th className={`${th} text-center`}>Responses</th>
                  <th className={`${th} text-center`}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>

              <tbody>
                {pageRows.map((p) => (
                  <tr key={p.id} className="hover:bg-white/2">
                    {/* Title + question */}
                    <td className={td}>
                      <span className="block leading-tight">
                        <span className="block font-medium text-cyan-400">
                          {p.title}
                        </span>
                        <span className="block max-w-65 truncate text-[10px] text-slate-400">
                          {p.question}
                        </span>
                      </span>
                    </td>

                    {/* Voting type */}
                    <td className={`${td} text-center text-slate-300`}>
                      {p.votingType}
                    </td>

                    {/* Audience */}
                    <td className={`${td} text-center text-slate-300`}>
                      {p.audience}
                    </td>

                    {/* Voting period */}
                    <td className={`${td} text-center text-slate-300`}>
                      {p.period}
                    </td>

                    {/* Responses */}
                    <td className={`${td} text-center text-slate-300`}>
                      {p.responses}
                    </td>

                    {/* Status */}
                    <td className={`${td} text-center`}>
                      <StatusBadge tone={statusTone[p.status]}>
                        {p.status}
                      </StatusBadge>
                    </td>

                    {/* Actions */}
                    <td className={`${td} text-center`}>
                      <button
                        type="button"
                        onClick={(e) => openMenu(e, p.id)}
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
                      No polls found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} polls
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

      {/* Action dropdown (fixed, outside the scroll area) */}
      {menu && menuPoll && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {/* View Details - every role */}
          {/* CHANGED: in the History tab it opens the Voting History drawer */}
          <button
            type="button"
            onClick={() => {
              if (view === "history") setHistoryId(menuPoll.id);
              else setDetailsId(menuPoll.id);
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </button>

          {/* Cancel Poll - president / secretary only, active polls only */}
          {me.canCancel && menuPoll.status === "Active" && (
            <button
              type="button"
              onClick={() => {
                cancelPoll(menuPoll.id);
                setMenu(null);
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-red-400 transition hover:bg-red-500/10"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Poll
            </button>
          )}
        </div>
      )}

      {/* Create Poll modal */}
      <AddCreatePollModal
        open={pollOpen}
        onClose={() => setPollOpen(false)}
        onSave={addPoll}
      />

      {/* Filter modal */}
      <FilterPollsModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(data) => console.log(data)}
        onReset={() => console.log("filters reset")}
      />

      {/* View Details modal */}
      <ViewPollDetailsModal
        open={detailsId !== null}
        onClose={() => setDetailsId(null)}
        poll={detailsPoll}
      />

      {/* ADDED: Voting History drawer (opens when historyId is set) */}
      <ViewVotingHistoryModal
        open={historyId !== null}
        onClose={() => setHistoryId(null)}
      />
    </div>
  );
}