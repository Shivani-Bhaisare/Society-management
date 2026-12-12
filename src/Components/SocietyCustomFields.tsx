"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import {
  Ban, Building, Building2, Car, ChevronLeft, ChevronRight, CircleCheck, FileText, Home,
  Layers, ListFilter, MapPin, MoreVertical, Pencil, Plus, Search, SlidersHorizontal,
  Trash2, Users, XCircle,
} from "lucide-react";
// Create Custom Field drawer
import AddCreateCustomFieldModal, { type CustomFieldPayload } from "@/Components/AddCreateCustomFieldModal";
// Edit Custom Field modal
import EditCustomFieldModal, { type EditableCustomField } from "@/Components/EditCustomFieldModal";
// Filter modal (opens from the Filters button)
import FilterCustomFieldModal, {
  EMPTY_CUSTOM_FIELD_FILTERS,
  type CustomFieldFilterValues,
} from "@/Components/FilterCustomFieldModal";

/* ---------- Types ---------- */

export type CustomFieldRow = {
  id: number; // unique row key
  name: string; // field label shown in cyan
  key: string; // small field key under the name (alternate_contact_number)
  fieldType: string; // "Text", "Number", "Dropdown" etc.
  entity: string; // record type the field belongs to (Society, Unit / Flat ...)
  required: boolean;
  active: boolean;
  updatedOn: string; // "28-Oct-2026"
};

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_FIELDS: CustomFieldRow[] = [
  { id: 1, name: "Alternate Contact Number", key: "alternate_contact_number", fieldType: "Text", entity: "Unit / Flat", required: false, active: true, updatedOn: "28-Oct-2026" },
  { id: 2, name: "Utility Meter Number", key: "utility_meter_number", fieldType: "Text", entity: "Unit / Flat", required: false, active: true, updatedOn: "28-Oct-2026" },
  { id: 3, name: "Additional Note", key: "additional_note", fieldType: "Text", entity: "Unit / Flat", required: false, active: true, updatedOn: "28-Oct-2026" },
  { id: 4, name: "Property Inspection", key: "property_inspection", fieldType: "Text", entity: "Unit / Flat", required: false, active: true, updatedOn: "28-Oct-2026" },
  { id: 5, name: "Society Registration Year", key: "society_registration_year", fieldType: "Number", entity: "Society", required: true, active: true, updatedOn: "20-Oct-2026" },
  { id: 6, name: "Lift Maintenance Vendor", key: "lift_maintenance_vendor", fieldType: "Dropdown", entity: "Tower / Block", required: false, active: true, updatedOn: "02-Oct-2026" },
  { id: 7, name: "Power Backup Available", key: "power_backup_available", fieldType: "Dropdown", entity: "Tower / Block", required: false, active: true, updatedOn: "25-Oct-2026" },
  { id: 8, name: "Sale Deed Registration No", key: "sale_deed_registration_no", fieldType: "Text", entity: "Ownership", required: true, active: true, updatedOn: "28-Oct-2026" },
  { id: 9, name: "Blood Group", key: "blood_group", fieldType: "Dropdown", entity: "Resident", required: false, active: false, updatedOn: "28-Oct-2026" },
];

// Supported record types (entity cards)
const ENTITIES = [
  { name: "Society", icon: Building2 },
  { name: "Tower / Block", icon: Building },
  { name: "Unit / Flat", icon: Home },
  { name: "Ownership", icon: FileText },
  { name: "Resident", icon: Users },
  { name: "Parking", icon: Car },
];

const COLUMNS = [
  "Field Name", "Field Type", "Entity", "Required", "Status", "Updated On", "Action",
];

// Same pagination rules as the Committee page
const PAGE_SIZE = 10; // 10 fields per page, the 11th goes to the next page
const MAX_PAGE_BUTTONS = 10; // at most 10 page number buttons at a time

// Today as "04-Dec-2026" (same format as the table dates)
const formatDate = () =>
  new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-");

// 6 -> "06"
const pad = (n: number) => String(n).padStart(2, "0");

/* ---------- Animation and styles (same as SocietyDocuments) ---------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: false, amount: 0.15 };

const item: Variants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE } },
};

// Shared props for the "appear on scroll" animation
const reveal = { variants: item, initial: "hidden", whileInView: "show", viewport: VIEWPORT };

const CARD = "rounded-xl border border-[#272D39] bg-[#10131A]";
const OUTLINE_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#272D39] px-4 py-2.5 text-xs text-slate-300 transition-colors hover:bg-white/5 active:scale-95";
const GRADIENT_BTN =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-[#6C63FF] to-[#4DA3FF] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95";

/* ---------- Small pieces ---------- */

// White pill used for the field type
function TypePill({ text }: { text: string }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
      {text}
    </span>
  );
}

// White pill with a coloured dot for Active / Inactive
function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold ${
        active ? "text-emerald-600" : "text-slate-500"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* ---------- Three dot menu (same colours as SocietyTowersBlocks) ---------- */

type MenuState = { id: number; top: number; left: number };

const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium hover:bg-white/5";

function ActionMenu({
  menu, active, onEdit, onToggle, onDelete, onClose,
}: {
  menu: MenuState;
  active: boolean; // current status of the row (changes the toggle label)
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  // Close the menu on scroll, resize or Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Portal is used so the table scroll area does not cut the menu
  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        style={{ top: menu.top, left: menu.left }}
        className="fixed z-60 w-44 rounded-lg border border-[#272D39] bg-[#161A23] p-1 shadow-2xl"
      >
        {/* Normal item: grey text, white text + light white background on hover */}
        <button type="button" onClick={onEdit} className={`${MENU_ITEM} text-slate-300 hover:text-white`}>
          <Pencil className="h-3.5 w-3.5" /> Edit Field
        </button>
        {/* Deactivate = red text + red hover, Activate = green text */}
        <button type="button" onClick={onToggle} className={`${MENU_ITEM} ${active ? "text-red-500 hover:bg-red-500/15!" : "text-emerald-400"}`}>
          {active ? <Ban className="h-3.5 w-3.5" /> : <CircleCheck className="h-3.5 w-3.5" />}
          {active ? "Deactivate Field" : "Activate Field"}
        </button>
        {/* Delete: red text + red hover */}
        <button type="button" onClick={onDelete} className={`${MENU_ITEM} text-red-500 hover:bg-red-500/15!`}>
          <Trash2 className="h-3.5 w-3.5" /> Delete Field
        </button>
      </div>
    </>,
    document.body,
  );
}

/* ---------- Custom Fields tab ---------- */

export default function SocietyCustomFields({
  tabs,
  activeTab,
  onTabChange,
  fields: fieldsProp = INITIAL_FIELDS,
  onCreate,
  onFilters,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  fields?: CustomFieldRow[];
  onCreate?: () => void;
  onFilters?: () => void;
  onEdit?: (row: CustomFieldRow) => void;
  onToggleStatus?: (row: CustomFieldRow) => void;
  onDelete?: (row: CustomFieldRow) => void;
}) {
  // Fields are kept in state so status change and delete can update the table
  const [fields, setFields] = useState<CustomFieldRow[]>(fieldsProp);
  const [entity, setEntity] = useState(""); // selected entity card ("" = all entities)
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [creating, setCreating] = useState(false); // Create Custom Field drawer open / closed
  const [editing, setEditing] = useState<EditableCustomField | null>(null); // field opened in the Edit modal
  // Filter modal open / closed + the filters that are currently applied
  const [filtering, setFiltering] = useState(false);
  const [filters, setFilters] = useState<CustomFieldFilterValues>(EMPTY_CUSTOM_FIELD_FILTERS);

  // Stat cards (calculated from the data)
  const activeCount = fields.filter((f) => f.active).length;
  const configured = ENTITIES.filter((e) => fields.some((f) => f.entity === e.name)).length;
  const stats = [
    { label: "Total Custom Fields", value: pad(fields.length), sub: "Total configured custom fields", icon: SlidersHorizontal, color: "#3B82F6" },
    { label: "Active Fields", value: pad(activeCount), sub: "Fields currently enabled", icon: CircleCheck, color: "#10B981" },
    { label: "Inactive Fields", value: pad(fields.length - activeCount), sub: "Fields currently disabled", icon: XCircle, color: "#F59E0B" },
    { label: "Entities Configured", value: pad(configured), sub: `Of ${ENTITIES.length} supported record types`, icon: Layers, color: "#A855F7" },
  ];

  // Filter by selected entity + search by field name or key + the Filter modal values
  const q = query.trim().toLowerCase();
  const list = fields.filter(
    (f) =>
      (!entity || f.entity === entity) &&
      (!q || [f.name, f.key].some((v) => v.toLowerCase().includes(q))) &&
      (!filters.entity || f.entity === filters.entity) &&
      (!filters.fieldType || f.fieldType === filters.fieldType) &&
      (!filters.status || (filters.status === "Active") === f.active) &&
      (!filters.required || (filters.required === "Yes") === f.required),
  );

  // Total pages from the data: 10 rows fill one page, the rest moves to the next page
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  // Keep the current page valid when the list gets shorter (search / delete / filter)
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Only the 10 rows of the current page
  const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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

  const menuRow = fields.find((f) => f.id === menu?.id);

  // Place the menu near the clicked button (opens upward near the screen bottom)
  const openMenu = (id: number, button: HTMLElement) => {
    const r = button.getBoundingClientRect();
    const height = 112; // three items
    const top = r.bottom + height + 6 > window.innerHeight ? r.top - height - 6 : r.bottom + 6;
    setMenu({ id, top, left: Math.max(8, r.right - 176) });
  };

  // Run a menu action for the selected row, then close the menu
  const runAction = (action?: (row: CustomFieldRow) => void) => {
    if (menuRow) action?.(menuRow);
    setMenu(null);
  };

  // Switch Active <-> Inactive (and notify the parent page)
  const toggleStatus = (row: CustomFieldRow) => {
    setFields((prev) =>
      prev.map((f) => (f.id === row.id ? { ...f, active: !f.active, updatedOn: formatDate() } : f)),
    );
    onToggleStatus?.(row);
  };

  // Remove the field from the table (and notify the parent page)
  const deleteField = (row: CustomFieldRow) => {
    setFields((prev) => prev.filter((f) => f.id !== row.id));
    onDelete?.(row);
  };

  // Add a new field coming from the Create Custom Field drawer
  // NOTE: adjust the payload property names if your CustomFieldPayload type is different
  const addField = (payload: CustomFieldPayload) => {
    setFields((prev) => {
      const nextId = prev.reduce((max, f) => Math.max(max, f.id), 0) + 1;
      const row: CustomFieldRow = {
        id: nextId,
        name: payload.name,
        key: payload.key,
        fieldType: payload.fieldType,
        entity: payload.entity,
        required: payload.required,
        active: payload.active,
        updatedOn: formatDate(),
      };
      return [row, ...prev]; // newest field on top
    });
    setPage(1);
    setCreating(false);
  };

  // Select an entity card (click again to show all entities)
  const selectEntity = (name: string) => {
    setEntity((prev) => (prev === name ? "" : name));
    setPage(1);
  };

  // Apply Filters from the modal -> save the filters and go back to page 1
  const applyFilters = (data: CustomFieldFilterValues) => {
    setFilters(data);
    setPage(1);
  };

  const actionButton = (f: CustomFieldRow) => (
    <button
      type="button"
      onClick={(e) => openMenu(f.id, e.currentTarget)}
      aria-label={`Actions for field ${f.name}`}
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#272D39] text-slate-300 transition hover:bg-white/5 hover:text-white"
    >
      <MoreVertical className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Header */}
      <motion.div {...reveal} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Custom Fields</h1>
          <p className="text-xs text-slate-400">
            Configure additional information fields for society records based on your operational requirements.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCreating(true); // open the Create Custom Field drawer
              onCreate?.();
            }}
            className={GRADIENT_BTN}
          >
            <Plus className="h-3.5 w-3.5" /> Create Custom Fields
          </button>
        </div>
      </motion.div>

      {/* Society card */}
      <motion.div {...reveal} className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
            <Building2 className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">Green Valley Residency</h2>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span>Registered Residential Welfare Association</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Bhopal, Madhya Pradesh
              </span>
            </p>
          </div>
          <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">● Active</span>
        </div>
        <div className="border-t border-[#272D39] bg-white/2 px-4 py-3">
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:flex-wrap sm:gap-8">
            <div>
              <p className="text-[9px] uppercase text-slate-500">Registration No.</p>
              <p className="flex items-center gap-1 text-xs font-semibold">
                <CircleCheck className="h-3 w-3 text-emerald-400" /> Verified
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated</p>
              <p className="text-xs font-semibold">10 Sep 2026</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-slate-500">Last Updated By</p>
              <p className="text-xs font-semibold">Rahul Sharma</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Tabs (scroll sideways on small screens) */}
      <motion.div
        {...reveal}
        className="overflow-x-auto border-b border-[#272D39] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max gap-5">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onTabChange(t)}
              className={`cursor-pointer whitespace-nowrap border-b-2 pb-2 text-[11px] transition-colors ${
                activeTab === t
                  ? "border-blue-500 font-semibold text-blue-500"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon, color }) => (
          <motion.div key={label} {...reveal} className={`${CARD} relative overflow-hidden p-4`}>
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `${color}26`, color }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-semibold">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">{sub}</p>
            <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: color }} />
          </motion.div>
        ))}
      </div>

      {/* Section heading: entities */}
      <motion.div {...reveal} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Manage Fields by Entity</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Select a record type to view and manage its additional fields.
        </p>
      </motion.div>

      {/* Entity cards: 2 columns on mobile, 3 on tablet, 6 on desktop */}
      <motion.div {...reveal} className={`${CARD} grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-6`}>
        {ENTITIES.map(({ name, icon: Icon }) => {
          const count = fields.filter((f) => f.entity === name).length;
          const selected = entity === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => selectEntity(name)}
              aria-pressed={selected}
              className={`flex cursor-pointer flex-col items-start gap-2 rounded-lg border p-3 text-left transition-colors ${
                selected
                  ? "border-[#6C63FF] bg-[#6C63FF]/10"
                  : "border-[#272D39] bg-[#0B0E14] hover:border-[#6C63FF]/50"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-md ${
                  selected ? "bg-[#6C63FF]/25 text-[#A29CFF]" : "bg-white/5 text-slate-400"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold text-white">{name}</span>
                <span className="block text-[9px] text-slate-500">{count} Fields</span>
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* Section heading: fields */}
      <motion.div {...reveal} className="border-l-2 border-blue-500 pl-3">
        <h2 className="text-sm font-semibold">Configured Fields · {entity || "All Entities"}</h2>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Manage additional fields associated with the selected record type.
        </p>
      </motion.div>

      {/* Search and filters */}
      <motion.div {...reveal} className={`${CARD} flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Fields Name"
            aria-label="Search custom fields"
            className="w-full rounded-lg border border-[#272D39] bg-[#10131A] py-2 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-500 focus:border-[#A29CFF]/60"
          />
        </div>
        {/* Filters button opens the Filter modal (and still calls onFilters) */}
        <button
          type="button"
          onClick={() => {
            setFiltering(true); // open the Filter modal
            onFilters?.();
          }}
          className={`${OUTLINE_BTN} sm:shrink-0`}
        >
          <ListFilter className="h-3.5 w-3.5" /> Filters
        </button>
      </motion.div>

      {list.length === 0 ? (
        <div className={`${CARD} p-8 text-center text-xs text-slate-500`}>No custom fields found</div>
      ) : (
        <motion.div {...reveal} viewport={{ once: false, amount: 0.05 }}>
          {/* Table: tablet and desktop */}
          <div className={`${CARD} hidden overflow-x-auto md:block`}>
            <table className="w-full min-w-225 text-center text-[11px]">
              <thead>
                <tr className="border-b border-[#272D39] text-[10px] uppercase text-slate-400">
                  {COLUMNS.map((c) => (
                    <th
                      key={c}
                      className={`whitespace-nowrap py-3 font-semibold ${
                        // Field Name header is left aligned to match its cells
                        c === "Field Name" ? "px-3 text-left" : "px-2"
                      }`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f.id} className="border-b border-[#272D39] font-semibold transition-colors last:border-0 hover:bg-white/3">
                    <td className="px-3 py-3 text-left">
                      <span className="block max-w-52 truncate text-cyan-400">{f.name}</span>
                      <span className="block max-w-52 truncate text-[9px] font-normal text-slate-500">{f.key}</span>
                    </td>
                    <td className="px-2"><TypePill text={f.fieldType} /></td>
                    <td className="whitespace-nowrap px-2 text-orange-400">{f.entity}</td>
                    <td className="px-2">{f.required ? "Yes" : "No"}</td>
                    <td className="px-2"><StatusPill active={f.active} /></td>
                    <td className="whitespace-nowrap px-2">{f.updatedOn}</td>
                    <td className="px-2">{actionButton(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {rows.map((f) => (
              <article key={f.id} className={`${CARD} p-3`}>
                <div className="flex items-center gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-semibold text-cyan-400">{f.name}</h3>
                    <p className="truncate text-[10px] text-slate-400">{f.key}</p>
                  </div>
                  <StatusPill active={f.active} />
                  {actionButton(f)}
                </div>
                <div className="mt-3 flex flex-col gap-2 border-t border-[#272D39] pt-3 text-[11px]">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-400">Field Type: </span>
                    <TypePill text={f.fieldType} />
                  </p>
                  <p>
                    <span className="text-slate-400">Entity: </span>
                    <span className="font-semibold text-orange-400">{f.entity}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <p><span className="text-slate-400">Required: </span>{f.required ? "Yes" : "No"}</p>
                    <p><span className="text-slate-400">Updated: </span>{f.updatedOn}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination (same as Committee page): 10 rows per page, pages grow with the data */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-[11px] text-slate-400 sm:flex-row">
            <span>
              Showing {start}-{end} of {list.length} fields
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
                  aria-current={p === page ? "page" : undefined}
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
        </motion.div>
      )}

      {/* Three dot menu */}
      {menu && menuRow && (
        <ActionMenu
          menu={menu}
          active={menuRow.active}
          onEdit={() =>
            runAction((row) => {
              setEditing(row); // open the Edit Custom Field modal
              onEdit?.(row);
            })
          }
          onToggle={() => runAction(toggleStatus)}
          onDelete={() => runAction(deleteField)}
          onClose={() => setMenu(null)}
        />
      )}

      {/* Edit Custom Field modal */}
      <EditCustomFieldModal
        field={editing}
        lockedRecords={42} // will come from the API later, 0 hides the warning banner
        onClose={() => setEditing(null)}
        onSave={(data) => setFields((prev) => prev.map((f) => (f.id === data.id ? { ...f, ...data } : f)))}
      />

      {/* Create Custom Field drawer (selected entity card is pre-selected) */}
      <AddCreateCustomFieldModal
        open={creating}
        defaultEntity={entity}
        onClose={() => setCreating(false)}
        onSave={addField}
      />

      {/* Filter modal (opens when the Filters button is clicked) */}
      <FilterCustomFieldModal
        open={filtering}
        initial={filters}
        onClose={() => setFiltering(false)}
        onApply={applyFilters}
      />
    </div>
  );
}