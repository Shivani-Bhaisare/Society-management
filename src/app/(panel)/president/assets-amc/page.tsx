"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, type Variants } from "framer-motion";
import {
  Package,
  FileCheck2,
  CalendarClock,
  TriangleAlert,
  Search,
  SlidersHorizontal,
  Plus,
  Upload,
  MoreVertical,
  Eye,
  Pencil,
  RefreshCw,
  Wrench,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
// NEW: Add Assets drawer (change the path to where you saved the file)
import AddAssetsModal, { type AddAssetPayload } from '@/Components/AddAssetsModal';
// NEW: View Asset Details modal (change the path to where you saved the file)
import ViewAssetDetailsModal, { type AssetDetails } from '@/Components/ViewAssetDetailsModal';
// NEW: Add AMC Contract drawer (change the path to where you saved the file)
import AddAmcContractModal, { type AddAmcPayload } from '@/Components/AddAmcContractModal';
// NEW: View AMC Details modal (change the path to where you saved the file)
import ViewAmcDetailsModal, { type AmcDetails } from '@/Components/ViewAmcDetailsModal';
// NEW: Renew AMC / Renew Contract drawer (change the path to where you saved the file)
import RenewAmcModal, { type RenewAmcPayload } from '@/Components/RenewAmcModal';
// ADDED: import the Filter Assets & AMC modal (change the path to where you saved the file)
import FilterAssetsAMCModal from "@/Components/FilterAssetsAMCModal";
// ADDED: import the Filter AMC Contracts modal (change the path to where you saved the file)
import FilterAmcContractsModal from "@/Components/FilterAmcContractsModal";

/* ---------- Animation (same as accounting page) ---------- */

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

// ADDED: 10 rows per page, the 11th goes to the next page
const PAGE_SIZE = 10;
// ADDED: at most 10 page number buttons at a time
const MAX_PAGE_BUTTONS = 10;

/* ---------- Types ---------- */

type AmcStatus = "Active" | "Expiring Soon" | "No AMC" | "Expired";

type Asset = {
  id: number;
  code: string;
  name: string;
  category: string;
  location: string;
  vendor: string;
  phone: string;
  amc: AmcStatus;
  lastService: string;
};

// NEW: one row of the AMC Contracts table
type Contract = {
  id: number;
  code: string; // asset code shown in the "Contract ID" column
  assetName: string;
  assetMeta: string; // e.g. "AST-00124 · Lift & Elevator · Tower A"
  vendor: string;
  phone: string;
  startDate: string; // e.g. "22-Oct-2026"
  endDate: string; // e.g. "22-Oct-2027"
  value: string; // already formatted, e.g. "₹1,48,000"
  status: Exclude<AmcStatus, "No AMC">; // renewal status
  reminder: string;
  duration: string;
};

type Tab = "assets" | "amc";

// NEW: data used to open the Renew drawer (null = drawer closed)
type RenewTarget = {
  contractId: string; // shown in the drawer header: "Renew {contractId}"
  asset: string; // e.g. "AST-00124 Passenger Lift - Tower A"
  vendor: string; // prefilled service provider ("" if none)
};

/* ---------- Data (replace with API data later) ---------- */

// Top stat cards (same card design as accounting)
const stats = [
  {
    label: "Total Assets",
    value: "25",
    sub: "Registered Society Assets",
    subC: "text-blue-400",
    icon: Package,
    c: "#3B82F6",
  },
  {
    label: "Active AMC Contracts",
    value: "20",
    sub: "Currently in Effect",
    subC: "text-emerald-400",
    icon: FileCheck2,
    c: "#10B981",
  },
  {
    label: "Upcoming Renewals",
    value: "03",
    sub: "Within Next 30 Days",
    subC: "text-orange-400",
    icon: CalendarClock,
    c: "#F59E0B",
  },
  {
    label: "Expired Contracts",
    value: "02",
    sub: "Require Attention",
    subC: "text-red-400",
    icon: TriangleAlert,
    c: "#EF4444",
  },
];

// Asset register rows (initial data, new assets are added to state below)
const initialAssets: Asset[] = [
  {
    id: 1,
    code: "AST-00124",
    name: "Passenger Lift - Tower A",
    category: "Lift & Elevator",
    location: "Tower A",
    vendor: "Otis India Co.",
    phone: "+91 2579856895",
    amc: "Active",
    lastService: "22-Oct-2026",
  },
  {
    id: 2,
    code: "AST-00125",
    name: "DG Set 500 KVA",
    category: "Power Backup",
    location: "Basement",
    vendor: "Cummins India Co.",
    phone: "+91 2579856895",
    amc: "Expiring Soon",
    lastService: "10-Oct-2026",
  },
  {
    id: 3,
    code: "AST-00126",
    name: "Water Pump - Main",
    category: "Water Systems",
    location: "Utility Block",
    vendor: "Kirloskar India Co.",
    phone: "+91 2579856895",
    amc: "Active",
    lastService: "15-Oct-2026",
  },
  {
    id: 4,
    code: "AST-00127",
    name: "Fire Extinguisher System",
    category: "Fire & Safety",
    location: "All Towers",
    vendor: "Safe Guard Services",
    phone: "+91 2579856895",
    amc: "No AMC",
    lastService: "20-Oct-2026",
  },
  {
    id: 5,
    code: "AST-00128",
    name: "Water Treatment Plant",
    category: "Water Systems",
    location: "Terrace Block",
    vendor: "Aqua Pure Solutions",
    phone: "+91 2579856895",
    amc: "Expired",
    lastService: "23-Oct-2026",
  },
];

// NEW: AMC contract rows (initial data, new contracts are added to state below)
const initialContracts: Contract[] = [
  {
    id: 1,
    code: "AST-00124",
    assetName: "Passenger Lift - Tower A",
    assetMeta: "AST-00124 · Lift & Elevator · Tower A",
    vendor: "Otis India Co.",
    phone: "+91 2579856895",
    startDate: "22-Oct-2026",
    endDate: "22-Oct-2027",
    value: "₹1,48,000",
    status: "Active",
    reminder: "30 Days Before",
    duration: "1 Year",
  },
  {
    id: 2,
    code: "AST-00125",
    assetName: "DG Set 500 KVA",
    assetMeta: "AST-00125 · Power Backup · Basement",
    vendor: "Cummins India Co.",
    phone: "+91 2579856895",
    startDate: "10-Oct-2026",
    endDate: "10-Oct-2027",
    value: "₹1,50,000",
    status: "Expiring Soon",
    reminder: "30 Days Before",
    duration: "1 Year",
  },
  {
    id: 3,
    code: "AST-00126",
    assetName: "Water Pump - Main",
    assetMeta: "AST-00126 · Water Systems · Utility Block",
    vendor: "Kirloskar India Co.",
    phone: "+91 2579856895",
    startDate: "15-Oct-2026",
    endDate: "15-Oct-2027",
    value: "₹2,25,000",
    status: "Active",
    reminder: "30 Days Before",
    duration: "1 Year",
  },
  {
    id: 4,
    code: "AST-00128",
    assetName: "Water Treatment Plant",
    assetMeta: "AST-00128 · Water Systems · Terrace Block",
    vendor: "Aqua Pure Solutions",
    phone: "+91 2579856895",
    startDate: "23-Oct-2026",
    endDate: "23-Oct-2027",
    value: "₹1,22,000",
    status: "Expired",
    reminder: "30 Days Before",
    duration: "1 Year",
  },
];

/* ---------- Date / money helpers (used when a new contract is saved) ---------- */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2026-10-22" -> "22-Oct-2026"
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}-${MONTHS[Number(m) - 1]}-${y}`;
};

// "22-Oct-2026" -> "22 Oct 2026" (format used inside the AMC details modal)
const spaced = (s: string) => s.replace(/-/g, " ");

// Contract length from start / end date (yyyy-mm-dd)
const getDuration = (start: string, end: string) => {
  const s = new Date(start);
  const e = new Date(end);
  const months = Math.max(
    1,
    Math.round(
      (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()),
    ),
  );
  if (months % 12 === 0) {
    const y = months / 12;
    return `${y} Year${y > 1 ? "s" : ""}`;
  }
  return `${months} Months`;
};

// Renewal status from the end date: past = Expired, within 30 days = Expiring Soon
const getRenewalStatus = (end: string): Contract["status"] => {
  const days = (new Date(end).getTime() - Date.now()) / 86400000;
  if (days < 0) return "Expired";
  if (days <= 30) return "Expiring Soon";
  return "Active";
};

/* ---------- Badge tones ---------- */

type Tone = "green" | "orange" | "red" | "blue" | "gray";

const toneClass: Record<Tone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  orange: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-400",
  blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
  gray: "border-slate-500/30 bg-slate-500/10 text-slate-300",
};

const amcTone: Record<AmcStatus, Tone> = {
  Active: "green",
  "Expiring Soon": "orange",
  "No AMC": "gray",
  Expired: "red",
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

/* ---------- Shared styles (same as accounting page) ---------- */

// Dark card
const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";

// Table header cell / body cell
const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";

// Search input style
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Outline button style (Export / Filters / Add AMC Contract)
const outlineBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";

// Gradient primary button style
const primaryBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

// Row action menu items (Assets Register tab) - only View Details and Renew AMC
const menuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Renew AMC", icon: RefreshCw, danger: false },
];

// NEW: Row action menu items (AMC Contracts tab, same as the Figma design)
const amcMenuItems = [
  { label: "View Details", icon: Eye, danger: false },
  { label: "Renew Contract", icon: RefreshCw, danger: false },
];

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
    <div className="flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-start min-[480px]:justify-between min-[480px]:gap-3">
      <div className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
      </div>
      {right}
    </div>
  );
}

/* ---------- Page ---------- */

export default function AssetsAmcPage() {
  const [query, setQuery] = useState("");
  // ADDED: current page of the active table (resets when the tab or search changes)
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<Tab>("assets");

  // NEW: assets list is now state so a newly added asset shows in the table
  const [assets, setAssets] = useState<Asset[]>(initialAssets);

  // NEW: contracts list is state so a newly added contract shows in the AMC tab
  const [contracts, setContracts] = useState<Contract[]>(initialContracts);

  // NEW: Add Assets drawer open / close
  const [addOpen, setAddOpen] = useState(false);

  // NEW: Add AMC Contract drawer open / close
  const [amcOpen, setAmcOpen] = useState(false);

  // ADDED: controls the Filter Assets & AMC modal (open / close)
  const [filterOpen, setFilterOpen] = useState(false);

  // ADDED: controls the Filter AMC Contracts modal (open / close)
  const [amcFilterOpen, setAmcFilterOpen] = useState(false);

  // NEW: asset shown in the View Details modal (null = modal closed)
  const [viewAsset, setViewAsset] = useState<AssetDetails | null>(null);

  // NEW: contract shown in the View AMC Details modal (null = modal closed)
  const [viewAmc, setViewAmc] = useState<AmcDetails | null>(null);

  // NEW: row shown in the Renew drawer (null = drawer closed)
  const [renew, setRenew] = useState<RenewTarget | null>(null);

  // Open action menu (fixed position so the table scroll area never clips it)
  const [menu, setMenu] = useState<{
    id: number;
    top: number;
    left: number;
  } | null>(null);

  // NEW: add the saved asset at the top of the register
  const handleSaveAsset = (data: AddAssetPayload) => {
    // TODO: call the API here
    setAssets((prev) => [
      {
        id: data.id,
        code: data.assetId,
        name: data.name,
        category: data.category,
        location: data.location,
        vendor: "-",
        phone: "-",
        amc: "No AMC",
        lastService: "-",
      },
      ...prev,
    ]);
  };

  // NEW: save a new AMC contract and show it at the top of the AMC Contracts table
  const handleSaveAmc = (data: AddAmcPayload) => {
    // TODO: call the API here (create the contract and upload the document)
    // The dropdown value looks like "AST-00124 Passenger Lift - Tower A"
    const [code, ...rest] = data.asset.split(" ");
    const linked = assets.find((a) => a.code === code);

    setContracts((prev) => [
      {
        id: data.id,
        code,
        assetName: rest.join(" "),
        assetMeta: linked
          ? `${linked.code} · ${linked.category} · ${linked.location}`
          : code,
        vendor: data.vendor,
        phone: "-",
        startDate: fmtDate(data.startDate),
        endDate: fmtDate(data.endDate),
        value: `₹${data.value.toLocaleString("en-IN")}`,
        status: getRenewalStatus(data.endDate),
        reminder: data.reminder || "-",
        duration: getDuration(data.startDate, data.endDate),
      },
      ...prev,
    ]);
  };

  // NEW: save a renewed contract (updates the existing contract row of that asset,
  // or adds a new row if the asset had no contract), and refresh the asset's AMC status
  const handleSaveRenew = (data: RenewAmcPayload) => {
    // TODO: call the API here (renew the contract and upload the document)
    // The dropdown value looks like "AST-00124 Passenger Lift - Tower A"
    const [code, ...rest] = data.asset.split(" ");
    const linked = assets.find((a) => a.code === code);
    const status = getRenewalStatus(data.endDate);

    setContracts((prev) => {
      const old = prev.find((c) => c.code === code);
      const row: Contract = {
        id: old?.id ?? data.id,
        code,
        assetName: rest.join(" "),
        assetMeta: linked
          ? `${linked.code} · ${linked.category} · ${linked.location}`
          : code,
        vendor: data.vendor,
        phone: old?.phone ?? "-",
        startDate: fmtDate(data.startDate),
        endDate: fmtDate(data.endDate),
        value: `₹${data.valueNumber.toLocaleString("en-IN")}`,
        status,
        reminder: data.reminder || "-",
        duration: getDuration(data.startDate, data.endDate),
      };
      return old
        ? prev.map((c) => (c.code === code ? row : c))
        : [row, ...prev];
    });

    // Keep the Assets Register AMC status in sync with the renewed contract
    setAssets((prev) =>
      prev.map((a) => (a.code === code ? { ...a, amc: status } : a)),
    );
  };

  // NEW: open the AMC details modal from the "Current AMC Association" card
  const handleOpenAmc = () => {
    if (!viewAsset) return;
    // TODO: contract data will come from the API
    setViewAmc({
      vendor: viewAsset.vendor,
      assetName: viewAsset.name,
      assetMeta: `${viewAsset.code} · ${viewAsset.category} · ${viewAsset.location}`,
      statusLabel: viewAsset.statusLabel,
      amcStatus: viewAsset.amcStatus,
      serviceProvider: viewAsset.vendor,
      contractValue: "₹1,85,000",
      startDate: "01 Apr 2026",
      endDate: "31 Mar 2027",
      duration: "1 Year",
      reminder: "30 days before",
      document: null,
    });
  };

  // NEW: handle a click on a row action menu item
  const handleMenuAction = (label: string) => {
    if (label === "View Details") {
      if (tab === "assets") {
        const a = assets.find((x) => x.id === menu?.id);
        if (a) {
          setViewAsset({
            name: a.name,
            code: a.code,
            category: a.category,
            statusLabel: a.amc === "Active" ? "Active Assets" : a.amc,
            location: a.location,
            vendor: a.vendor,
            amcStatus: a.amc,
            lastService: a.lastService,
            // TODO: AMC contract and service history will come from the API
            amc:
              a.amc === "No AMC"
                ? null
                : {
                    id: "AMC-2025-048",
                    meta: `${a.vendor} · Valid Until 31 Dec 2026`,
                  },
            history: [
              {
                title: "Quarterly preventive maintenance",
                meta: `12-Oct-2026 · ${a.vendor}`,
              },
              {
                // done: true shows the check mark in the timeline
                title: "Door sensor replaced",
                meta: `${a.lastService} · ${a.vendor}`,
                done: true,
              },
            ],
          });
        }
      } else {
        // NEW: AMC Contracts tab opens the AMC details modal directly
        const c = contracts.find((x) => x.id === menu?.id);
        if (c) {
          setViewAmc({
            vendor: c.vendor,
            assetName: c.assetName,
            assetMeta: c.assetMeta,
            statusLabel: c.status === "Active" ? "Active Assets" : c.status,
            amcStatus: c.status,
            serviceProvider: c.vendor,
            contractValue: c.value,
            startDate: spaced(c.startDate),
            endDate: spaced(c.endDate),
            duration: c.duration,
            reminder: c.reminder,
            document: null,
          });
        }
      }
    }

    // NEW: "Renew AMC" (assets tab) and "Renew Contract" (AMC tab) open the same drawer
    if (label === "Renew AMC" || label === "Renew Contract") {
      if (tab === "assets") {
        const a = assets.find((x) => x.id === menu?.id);
        if (a) {
          setRenew({
            contractId: a.code,
            asset: `${a.code} ${a.name}`,
            vendor: a.vendor === "-" ? "" : a.vendor,
          });
        }
      } else {
        const c = contracts.find((x) => x.id === menu?.id);
        if (c) {
          setRenew({
            contractId: c.code,
            asset: `${c.code} ${c.assetName}`,
            vendor: c.vendor === "-" ? "" : c.vendor,
          });
        }
      }
    }
    setMenu(null);
  };

  // Search assets by id, name, category, location, vendor or AMC status
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter((r) =>
      [r.code, r.name, r.category, r.location, r.vendor, r.amc].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, assets]);

  // NEW: search contracts by id, asset name, vendor, value or renewal status
  const contractList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contracts;
    return contracts.filter((c) =>
      [c.code, c.assetName, c.vendor, c.value, c.status].some((v) =>
        v.toLowerCase().includes(q),
      ),
    );
  }, [query, contracts]);

  // ADDED: number of rows in the table that is currently shown
  const activeCount = tab === "assets" ? list.length : contractList.length;

  // ADDED: total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(activeCount / PAGE_SIZE));

  // ADDED: keep the current page valid when the list gets shorter (search / API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // ADDED: only the 10 rows of the current page (one slice for each table)
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const contractPageRows = contractList.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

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
  const start = activeCount ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, activeCount);

  // Tab definitions (badge numbers come from the stat cards)
  const tabs: { key: Tab; label: string; count: string }[] = [
    { key: "assets", label: "Assets Register", count: "25" },
    { key: "amc", label: "AMC Contracts", count: "20" },
  ];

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
    // Menu is ~170px wide and ~160px tall; flip up if there is no room below
    const top =
      rect.bottom + 160 > window.innerHeight ? rect.top - 160 : rect.bottom + 6;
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
        className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      >
        <motion.div variants={item}>
          <h1 className="text-xl font-bold sm:text-2xl">
            Assets & AMC Management
          </h1>
          <p className="text-xs text-slate-400">
            Manage society assets, maintenance contracts, service providers, and
            renewal schedules.
          </p>
        </motion.div>

        {/* Export, Add AMC Contract, then Add Assets */}
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-2"
        >
          {/* NEW: opens the Add Assets drawer */}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className={primaryBtn}
          >
            <Plus className="h-3.5 w-3.5" /> Add Assets
          </button>

          {/* NEW: opens the Add AMC Contract drawer */}
          <button
            type="button"
            onClick={() => setAmcOpen(true)}
            className={outlineBtn + " py-2.5"}
          >
            <Plus className="h-3.5 w-3.5" /> Add AMC Contract
          </button>
          <button type="button" className={outlineBtn + " py-2.5"}>
            <Upload className="h-3.5 w-3.5" /> Export
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same grid and card size as accounting) */}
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

      {/* ---------- Assets register / AMC contracts (switches with the tab) ---------- */}
      <motion.section
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="flex min-w-0 flex-col gap-3"
      >
        <SectionTitle
          title={tab === "assets" ? "Assets Register" : "AMC Contracts"}
          sub={
            tab === "assets"
              ? "Search and Manage All Registered Society Assets."
              : "Track Service Agreements, Values, and Renewal Dates."
          }
          right={
            // Tabs with count badges
            <div className="flex shrink-0 items-center gap-4 text-[11px]">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTab(t.key);
                    setQuery("");
                    setMenu(null);
                    // ADDED: a new tab starts from page 1
                    setPage(1);
                  }}
                  className={`flex cursor-pointer items-center gap-1.5 border-b pb-1 transition-colors ${
                    tab === t.key
                      ? "border-blue-500 font-medium text-blue-400"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.label}
                  <span
                    className={`rounded px-1.5 py-px text-[9px] font-semibold ${
                      tab === t.key
                        ? "bg-blue-500/20 text-blue-400"
                        : "bg-white/5 text-slate-400"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          }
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
              placeholder={
                tab === "assets"
                  ? "Search by Assets ID, Name or Vendor..."
                  : "Search Contracts..."
              }
              className={`${field} pl-9`}
            />
          </div>
          {/* CHANGED: Assets Register tab opens the Assets & AMC filter, AMC Contracts tab opens the AMC Contracts filter */}
          <button
            type="button"
            className={outlineBtn}
            onClick={() =>
              tab === "assets" ? setFilterOpen(true) : setAmcFilterOpen(true)
            }
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {/* Table */}
        <div className={`${CARD} p-4`}>
          <div className="overflow-x-auto">
            {tab === "assets" ? (
              /* ---------- Assets Register table ---------- */
              <table className="w-full min-w-250 text-left text-[11px]">
                <thead className="text-slate-400">
                  <tr>
                    <th className={th}>Assets ID</th>
                    <th className={`${th} text-center`}>Assets Name</th>
                    <th className={`${th} text-center`}>Category</th>
                    <th className={`${th} text-center`}>Location</th>
                    <th className={`${th} text-center`}>Assigned Vendor</th>
                    <th className={`${th} text-center`}>AMC Status</th>
                    <th className={`${th} text-center`}>Last Service</th>
                    <th className={`${th} text-center`}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* CHANGED: only the 10 rows of the current page */}
                  {pageRows.map((r) => (
                    <tr key={r.id} className="hover:bg-white/2">
                      <td className={`${td} font-medium text-amber-400`}>
                        {r.code}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {r.name}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {r.category}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {r.location}
                      </td>

                      {/* Vendor name + phone */}
                      <td className={`${td} text-center`}>
                        <span className="block leading-tight">
                          <span className="block font-medium text-slate-300">
                            {r.vendor}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {r.phone}
                          </span>
                        </span>
                      </td>

                      {/* AMC status */}
                      <td className={`${td} text-center`}>
                        <StatusBadge tone={amcTone[r.amc]}>{r.amc}</StatusBadge>
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {r.lastService}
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
                        colSpan={8}
                        className={`${td} py-8 text-center text-slate-500`}
                      >
                        No assets found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              /* ---------- NEW: AMC Contracts table (Figma design) ---------- */
              <table className="w-full min-w-250 text-left text-[11px]">
                <thead className="text-slate-400">
                  <tr>
                    <th className={th}>Contract ID</th>
                    <th className={`${th} text-center`}>Assets Name</th>
                    <th className={`${th} text-center`}>Service Provider</th>
                    <th className={`${th} text-center`}>Start Date</th>
                    <th className={`${th} text-center`}>End Date</th>
                    <th className={`${th} text-center`}>Contract Value</th>
                    <th className={`${th} text-center`}>Renewal Status</th>
                    <th className={`${th} text-center`}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* CHANGED: only the 10 rows of the current page */}
                  {contractPageRows.map((c) => (
                    <tr key={c.id} className="hover:bg-white/2">
                      <td className={`${td} font-medium text-amber-400`}>
                        {c.code}
                      </td>
                      <td className={`${td} text-center text-slate-300`}>
                        {c.assetName}
                      </td>

                      {/* Service provider name + phone */}
                      <td className={`${td} text-center`}>
                        <span className="block leading-tight">
                          <span className="block font-medium text-slate-300">
                            {c.vendor}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {c.phone}
                          </span>
                        </span>
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {c.startDate}
                      </td>

                      {/* End date (cyan like the Figma design) */}
                      <td className={`${td} text-center font-medium text-cyan-400`}>
                        {c.endDate}
                      </td>

                      <td className={`${td} text-center text-slate-300`}>
                        {c.value}
                      </td>

                      {/* Renewal status */}
                      <td className={`${td} text-center`}>
                        <StatusBadge tone={amcTone[c.status]}>
                          {c.status}
                        </StatusBadge>
                      </td>

                      {/* Actions */}
                      <td className={`${td} text-center`}>
                        <button
                          type="button"
                          onClick={(e) => openMenu(e, c.id)}
                          aria-label="Open actions menu"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {contractList.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className={`${td} py-8 text-center text-slate-500`}
                      >
                        No contracts found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* CHANGED: Pagination: 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {activeCount}{" "}
              {tab === "assets" ? "assets" : "contracts"}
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
      {menu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: menu.top, left: menu.left }}
          className="fixed z-60 w-42.5 overflow-hidden rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
        >
          {(tab === "assets" ? menuItems : amcMenuItems).map(
            ({ label, icon: Icon, danger }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleMenuAction(label)}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition ${
                  danger
                    ? "text-red-400 hover:bg-red-500/10"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ),
          )}
        </div>
      )}

      {/* NEW: Add Assets drawer */}
      <AddAssetsModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={handleSaveAsset}
      />

      {/* NEW: View Asset Details modal (AMC card click opens the AMC details) */}
      <ViewAssetDetailsModal
        open={viewAsset !== null}
        onClose={() => setViewAsset(null)}
        asset={viewAsset ?? undefined}
        onAmcClick={handleOpenAmc}
      />

      {/* NEW: View AMC Details modal (opens on top of the asset modal) */}
      <ViewAmcDetailsModal
        open={viewAmc !== null}
        onClose={() => setViewAmc(null)}
        amc={viewAmc ?? undefined}
      />

      {/* NEW: Add AMC Contract drawer (asset dropdown comes from the assets list) */}
      <AddAmcContractModal
        open={amcOpen}
        onClose={() => setAmcOpen(false)}
        assetOptions={assets.map((a) => `${a.code} ${a.name}`)}
        onSave={handleSaveAmc}
      />

      {/* NEW: Renew drawer (used by both "Renew AMC" and "Renew Contract") */}
      <RenewAmcModal
        open={renew !== null}
        onClose={() => setRenew(null)}
        contractId={renew?.contractId}
        initial={renew ? { asset: renew.asset, vendor: renew.vendor } : undefined}
        assetOptions={assets.map((a) => `${a.code} ${a.name}`)}
        onSave={handleSaveRenew}
      />

      {/* ADDED: Filter Assets & AMC modal (opens when filterOpen is true) */}
      <FilterAssetsAMCModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />

      {/* ADDED: Filter AMC Contracts modal (opens when amcFilterOpen is true) */}
      <FilterAmcContractsModal
        open={amcFilterOpen}
        onClose={() => setAmcFilterOpen(false)}
        onApply={(f) => console.log(f)}
      />
    </div>
  );
}