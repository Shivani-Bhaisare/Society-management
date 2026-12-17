"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  FileText,
  Clock,
  CheckCircle2,
  Wallet,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  Pencil,
  BadgeCheck,
  Trash2,
  EllipsisVertical,
  X,
} from "lucide-react";
import { Card, Badge } from "@/Components/ui";
import AddVendorBillModal, { type AddVendorBillPayload } from "@/Components/AddVendorBillModal";

/* ---------- Animation ---------- */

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

const PAGE_SIZE = 10; // 10 invoices per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

/* ---------- Data (replace with API data later) ---------- */

const stats = [
  {
    label: "Total Bills",
    value: "18",
    sub: "All vendor invoices",
    subC: "text-slate-400",
    icon: FileText,
    c: "#3B82F6",
  },
  {
    label: "Pending Approval",
    value: "6",
    sub: "Waiting for review",
    subC: "text-orange-400",
    icon: Clock,
    c: "#F59E0B",
  },
  {
    label: "Approved",
    value: "9",
    sub: "Ready for payment",
    subC: "text-emerald-400",
    icon: CheckCircle2,
    c: "#00C2B8",
  },
  {
    label: "Paid",
    value: "3",
    sub: "Payments completed",
    subC: "text-slate-400",
    icon: Wallet,
    c: "#8B5CF6",
  },
];

type Status = "Pending" | "Approved" | "Under Review" | "Paid" | "Draft";

type VendorBill = {
  id: number;
  invoiceNo: string;
  vendor: string;
  category: string;
  amount: string;
  status: Status;
};

// State of the three-dot dropdown (which row is open and where to draw it)
type RowMenu = { id: number; top: number; left: number };

// Dropdown size used for positioning (View + Edit + Status option + Delete)
const MENU_WIDTH = 184;
const MENU_HEIGHT = 190;

const initialBills: VendorBill[] = [
  { id: 1, invoiceNo: "INV-001", vendor: "ABC Elevator Services", category: "Maintenance", amount: "₹ 12,000", status: "Pending" },
  { id: 2, invoiceNo: "INV-002", vendor: "SkyLine Plumbing", category: "Plumbing", amount: "₹ 8,500", status: "Approved" },
  { id: 3, invoiceNo: "INV-003", vendor: "Power Solutions", category: "Electricity", amount: "₹ 6,800", status: "Under Review" },
  { id: 4, invoiceNo: "INV-004", vendor: "Garden Care", category: "Gardening", amount: "₹ 4,500", status: "Approved" },
  { id: 5, invoiceNo: "INV-005", vendor: "Security Services", category: "Security", amount: "₹ 7,200", status: "Paid" },
];

const statusOptions = ["All Status", "Pending", "Approved", "Under Review", "Paid", "Draft"];

// Status choices inside the Edit popup (without "All Status")
const editStatusOptions: Status[] = ["Pending", "Approved", "Under Review", "Paid", "Draft"];

const toneFor = (s: Status) =>
  s === "Paid" || s === "Approved"
    ? "green"
    : s === "Pending"
      ? "orange"
      : "blue";

/* ---------- Money helpers ---------- */

// "₹ 12,000" -> 12000
const toNumber = (v: string) => Number(v.replace(/[^\d.]/g, "")) || 0;

// 12000 -> "₹ 12,000" (Indian number format)
const toMoney = (n: number) => `₹ ${n.toLocaleString("en-IN")}`;

/* ---------- Shared styles (same as Residents) ---------- */

const th =
  "bg-white/4 px-2 py-2 font-medium first:rounded-l-md last:rounded-r-md";
const td = "border-t border-[#272D39] px-2 py-2.5";
const field =
  "w-full rounded-lg border border-[#272D39] bg-[#10131A] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60";

// Shared style of every plain item inside the 3-dot action menu (with hover colour)
const menuBtn =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-slate-300 transition-colors hover:bg-white/5 hover:text-white";

/* ---------- Small helpers ---------- */

// Row actions: a single 3-dot button that opens the action menu
function Actions({
  bill,
  menuOpen,
  onMore,
}: {
  bill: VendorBill;
  menuOpen: boolean;
  onMore: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      data-menu-btn
      title="More actions"
      aria-label={`Open actions menu for ${bill.invoiceNo}`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={onMore}
      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white active:scale-90 ${
        menuOpen ? "bg-white/5 text-white" : ""
      }`}
    >
      <EllipsisVertical className="h-3.5 w-3.5" />
    </button>
  );
}

/* ---------- View Details popup ---------- */

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#272D39] py-2 text-[11px] first:border-t-0">
      <span className="text-slate-400">{label}</span>
      <span className="text-right font-medium text-slate-200">{value}</span>
    </div>
  );
}

type ViewBillModalProps = {
  record: VendorBill;
  onClose: () => void;
};

function ViewBillModal({ record, onClose }: ViewBillModalProps) {
  // Close on Esc + lock page scroll while the popup is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-xl border border-[#272D39] bg-[#10131A] p-4 text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-bold">Invoice Details</h2>
            <p className="truncate text-[11px] text-slate-400">
              {record.vendor} · {record.invoiceNo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Status */}
        <div className="mt-3 flex items-center justify-between rounded-lg border border-[#272D39] bg-white/3 px-3 py-2">
          <span className="text-[11px] text-slate-400">Status</span>
          <Badge tone={toneFor(record.status)}>{record.status}</Badge>
        </div>

        {/* Amount */}
        <div className="mt-2 rounded-lg border border-[#272D39] bg-white/3 px-3 py-2.5">
          <p className="text-[11px] text-slate-400">Invoice Amount</p>
          <p className="mt-0.5 text-lg font-bold">{record.amount}</p>
        </div>

        {/* Invoice details */}
        <div className="mt-2 rounded-lg border border-[#272D39] bg-white/3 px-3">
          <DetailRow label="Invoice No." value={record.invoiceNo} />
          <DetailRow label="Vendor" value={record.vendor} />
          <DetailRow label="Category" value={record.category} />
        </div>

        {/* Actions */}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 active:scale-95"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- Edit Vendor Bill popup ---------- */

type EditBillModalProps = {
  record: VendorBill;
  onClose: () => void;
  onSubmit: (updated: VendorBill) => void;
};

function EditBillModal({ record, onClose, onSubmit }: EditBillModalProps) {
  const [invoiceNo, setInvoiceNo] = useState(record.invoiceNo);
  const [vendor, setVendor] = useState(record.vendor);
  const [category, setCategory] = useState(record.category === "-" ? "" : record.category);
  const [amount, setAmount] = useState(String(toNumber(record.amount)));
  const [status, setStatus] = useState<Status>(record.status);
  const [error, setError] = useState("");

  // Close on Esc + lock page scroll while the popup is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);

    if (!invoiceNo.trim()) {
      setError("Please enter the invoice number.");
      return;
    }
    if (!vendor.trim()) {
      setError("Please enter the vendor name.");
      return;
    }
    if (!num || num <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    onSubmit({
      ...record,
      invoiceNo: invoiceNo.trim(),
      vendor: vendor.trim(),
      category: category.trim() || "-",
      amount: toMoney(num),
      status,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <motion.form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-[#272D39] bg-[#10131A] p-5 text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Edit Vendor Bill</h2>
            <p className="text-[11px] text-slate-400">
              Update the details of {record.invoiceNo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form fields */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[11px] text-slate-400">
              Invoice No.
              <input
                value={invoiceNo}
                onChange={(e) => {
                  setInvoiceNo(e.target.value);
                  setError("");
                }}
                className={field}
                autoFocus
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] text-slate-400">
              Amount (₹)
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
                className={field}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-[11px] text-slate-400">
            Vendor
            <input
              value={vendor}
              onChange={(e) => {
                setVendor(e.target.value);
                setError("");
              }}
              className={field}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[11px] text-slate-400">
              Category
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Plumbing"
                className={field}
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] text-slate-400">
              Status
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Status)}
                  className={`${field} cursor-pointer appearance-none pr-8`}
                >
                  {editStatusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              </div>
            </label>
          </div>

          {error && <p className="text-[11px] text-red-400">{error}</p>}
        </div>

        {/* Actions */}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 active:scale-95"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            Save Changes
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

/* ---------- Delete confirm popup ---------- */

type DeleteConfirmProps = {
  record: VendorBill;
  onClose: () => void;
  onConfirm: () => void;
};

function DeleteConfirm({ record, onClose, onConfirm }: DeleteConfirmProps) {
  // Close on Esc + lock page scroll while the popup is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.96 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="w-full max-w-sm rounded-xl border border-[#272D39] bg-[#10131A] p-5 text-white shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-red-400">
            <Trash2 className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold">Delete Vendor Bill</h2>
            <p className="text-[11px] text-slate-400">
              This action cannot be undone.
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-300">
          Are you sure you want to delete invoice{" "}
          <span className="font-semibold text-white">{record.invoiceNo}</span>{" "}
          of {record.vendor}?
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#272D39] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/5 active:scale-95"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-600 active:scale-95"
          >
            Delete
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- Page ---------- */
export default function VendorBillsPage() {
  const [bills, setBills] = useState<VendorBill[]>(initialBills);
  const [open, setOpen] = useState(false); // Add Vendor Bill drawer open / close
  const [status, setStatus] = useState(statusOptions[0]);
  const [q, setQ] = useState("");

  // Bill open in the View / Edit / Delete popup (null = closed)
  const [viewing, setViewing] = useState<VendorBill | null>(null);
  const [editing, setEditing] = useState<VendorBill | null>(null);
  const [deleting, setDeleting] = useState<VendorBill | null>(null);
  // Small success message after an action
  const [toast, setToast] = useState("");

  // Three-dot dropdown state
  const [menu, setMenu] = useState<RowMenu | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Hide the success message after 3 seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Close the dropdown on outside click, Escape key or page scroll
  useEffect(() => {
    if (!menu) return;

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Ignore clicks on the dropdown itself and on the three-dot buttons (they toggle on their own)
      if (
        menuRef.current?.contains(target) ||
        target.closest("[data-menu-btn]")
      )
        return;
      setMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    const onScroll = () => setMenu(null);

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [menu]);

  // Filter rows by status and search text
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return bills.filter(
      (b) =>
        (status === "All Status" || b.status === status) &&
        (!s || `${b.invoiceNo} ${b.vendor} ${b.category}`.toLowerCase().includes(s)),
    );
  }, [bills, status, q]);

  // Pagination (on the filtered list)
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Back to page 1 when a filter or the search changes
  useEffect(() => {
    setPage(1);
  }, [status, q]);

  // Keep the current page valid when the list gets shorter (e.g. API refresh)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the rows of the current page
  const pageRows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Page number buttons, at most 10 at a time, moving with the current page
  const firstBtn = Math.max(
    1,
    Math.min(page - Math.floor(MAX_PAGE_BUTTONS / 2), totalPages - MAX_PAGE_BUTTONS + 1),
  );
  const lastBtn = Math.min(totalPages, firstBtn + MAX_PAGE_BUTTONS - 1);
  const pages = Array.from({ length: lastBtn - firstBtn + 1 }, (_, i) => firstBtn + i);

  // "Showing X-Y of Z" numbers
  const start = list.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, list.length);

  // Add the saved bill to the table (replace with an API call later)
  const handleSave = (data: AddVendorBillPayload) => {
    setBills((prev) => [
      ...prev,
      {
        id: data.id,
        invoiceNo: data.invoiceNo || `INV-${String(prev.length + 1).padStart(3, "0")}`,
        vendor: data.vendor,
        category: data.category || "-",
        amount: `₹ ${data.totalPayable.toLocaleString("en-IN")}`,
        status: data.status,
      },
    ]);
    setStatus("All Status");
  };

  // Edit: save the changed details (replace with an API call later)
  const handleEdit = (updated: VendorBill) => {
    setBills((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setToast(`${updated.invoiceNo} updated`);
    setEditing(null);
  };

  // Approve / Mark as Paid: changes only the status (replace with an API call later)
  const changeStatus = (b: VendorBill, next: Status) => {
    setMenu(null);
    setBills((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: next } : x)));
    setToast(`${b.invoiceNo} is now ${next}`);
  };

  // Delete: removes the bill (replace with an API call later)
  const handleDelete = () => {
    if (!deleting) return;
    setBills((prev) => prev.filter((b) => b.id !== deleting.id));
    setToast(`${deleting.invoiceNo} deleted`);
    setDeleting(null);
  };

  // Three-dot click: toggle the dropdown under the clicked button (flips up near the bottom of the screen)
  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    if (menu?.id === id) {
      setMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const openUp = rect.bottom + MENU_HEIGHT + 8 > window.innerHeight;
    setMenu({
      id,
      top: openUp ? rect.top - MENU_HEIGHT - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - MENU_WIDTH),
    });
  };

  // The bill the open dropdown belongs to
  const menuBill = menu ? bills.find((b) => b.id === menu.id) : null;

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
          <h1 className="text-xl font-bold sm:text-2xl">Vendor Bills</h1>
          <p className="text-xs text-slate-400">
            Upload, verify and approve vendor invoices
          </p>
        </motion.div>

        {/* Add button: opens the drawer on click */}
        <motion.div variants={item}>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Add Vendor Bill
          </button>
        </motion.div>
      </motion.div>

      {/* Stat cards (same card size as Residents) */}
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
            {/* Coloured accent line at the bottom of the card */}
            <span
              className="absolute inset-x-0 bottom-0 h-0.75"
              style={{ background: c }}
            />
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="grid grid-cols-1 gap-2 rounded-xl border border-[#272D39] bg-[#10131A] p-3 min-[480px]:grid-cols-2 lg:grid-cols-[180px_1fr]"
      >
        <div className="relative">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`${field} cursor-pointer appearance-none pr-8`}
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by invoice, vendor, category..."
            className={`${field} pl-9`}
          />
        </div>
      </motion.div>

      {/* Vendor bills table */}
      <motion.div
        variants={item}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
      >
        <Card title="Vendor Invoices" sub={`Total ${list.length} invoices`}>
          {/* Table scrolls sideways on small screens */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-left text-[11px]">
              <thead className="text-slate-400">
                <tr>
                  <th className={th}>Invoice No.</th>
                  <th className={th}>Vendor</th>
                  <th className={th}>Category</th>
                  <th className={th}>Amount</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-center`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((b, i) => (
                  <motion.tr
                    key={b.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
                    className="hover:bg-white/2"
                  >
                    <td className={`${td} font-medium`}>{b.invoiceNo}</td>
                    <td className={`${td} text-slate-300`}>{b.vendor}</td>
                    <td className={`${td} text-slate-400`}>{b.category}</td>
                    <td className={`${td} whitespace-nowrap text-slate-300`}>
                      {b.amount}
                    </td>
                    <td className={td}>
                      <Badge tone={toneFor(b.status)}>{b.status}</Badge>
                    </td>

                    {/* Actions: single 3-dot button (same as Vendors) */}
                    <td className={`${td} text-center`}>
                      <Actions
                        bill={b}
                        menuOpen={menu?.id === b.id}
                        onMore={(e) => toggleMenu(e, b.id)}
                      />
                    </td>
                  </motion.tr>
                ))}

                {list.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className={`${td} py-8 text-center text-slate-500`}
                    >
                      No invoices found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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
        </Card>
      </motion.div>

      {/* Three-dot dropdown: fixed position so the table's overflow does not clip it */}
      {menu && menuBill && (
        <div
          ref={menuRef}
          role="menu"
          style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
          className="fixed z-50 overflow-hidden rounded-lg border border-[#272D39] bg-[#10131A] p-1 text-[11px] shadow-xl shadow-black/40"
        >
          {/* View Details: opens the details popup */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setViewing(menuBill);
              setMenu(null);
            }}
            className={menuBtn}
          >
            <Eye className="h-3.5 w-3.5" /> View Details
          </button>

          {/* Edit: opens the edit popup */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setEditing(menuBill);
              setMenu(null);
            }}
            className={menuBtn}
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>

          {/* Status options: only shown when a next step is available */}
          {menuBill.status !== "Paid" && (
            <>
              {/* Approve: only for bills that are not approved / paid yet */}
              {(menuBill.status === "Pending" ||
                menuBill.status === "Under Review" ||
                menuBill.status === "Draft") && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => changeStatus(menuBill, "Approved")}
                  className={menuBtn}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
              )}

              {/* Mark as Paid: only for approved bills */}
              {menuBill.status === "Approved" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => changeStatus(menuBill, "Paid")}
                  className={menuBtn}
                >
                  <BadgeCheck className="h-3.5 w-3.5" /> Mark as Paid
                </button>
              )}
            </>
          )}

          {/* Delete: opens the confirm popup (unchanged) */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDeleting(menuBill);
              setMenu(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-red-400 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      )}

      {/* Add Vendor Bill drawer */}
      <AddVendorBillModal
        open={open}
        onClose={() => setOpen(false)}
        onSave={handleSave}
      />

      {/* View Details popup */}
      <AnimatePresence>
        {viewing && (
          <ViewBillModal
            key={viewing.id}
            record={viewing}
            onClose={() => setViewing(null)}
          />
        )}
      </AnimatePresence>

      {/* Edit popup */}
      <AnimatePresence>
        {editing && (
          <EditBillModal
            key={editing.id}
            record={editing}
            onClose={() => setEditing(null)}
            onSubmit={handleEdit}
          />
        )}
      </AnimatePresence>

      {/* Delete confirm popup */}
      <AnimatePresence>
        {deleting && (
          <DeleteConfirm
            key={deleting.id}
            record={deleting}
            onClose={() => setDeleting(null)}
            onConfirm={handleDelete}
          />
        )}
      </AnimatePresence>

      {/* Success message */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="fixed right-4 top-20 z-80 flex max-w-[90vw] items-center gap-2 rounded-lg border border-emerald-500/30 bg-[#10131A] px-4 py-3 text-xs text-emerald-400 shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}