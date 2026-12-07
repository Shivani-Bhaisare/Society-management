"use client";

import { useRef, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight, Building2, CalendarClock, Camera, ChevronDown, CircleCheck, Download, FileText,
  History, MapPin, Save, Trash2, Upload, X,
} from "lucide-react";
// Registration & Legal sub tab
import SocietyRegistrationLegal, {
  EMPTY_REGISTRATION_LEGAL,
  type RegistrationLegalData,
} from "@/Components/SocietyRegistrationLegal";
// Address sub tab
import SocietyAddress, { EMPTY_ADDRESS, type AddressData } from "@/Components/SocietyAddress";
// Contact Information sub tab
import SocietyContactInformation, {
  EMPTY_CONTACT_INFORMATION,
  type ContactInformationData,
} from "@/Components/SocietyContactInformation";
// Society Setting sub tab
import SocietySetting, {
  EMPTY_SOCIETY_SETTING,
  type SocietySettingData,
} from "@/Components/SocietySetting";

/* ---------- Types ---------- */

export type SocietyProfileData = {
  name: string; // society name
  legalName: string; // registered / legal name
  societyType: string;
  managementType: string;
  category: string;
  establishedYear: string;
  totalTowers: string;
  totalFlats: string;
  totalResidents: string;
};

// Official documents linked from the Documents module
type OfficialDocument = { name: string; verified: boolean };

/* ---------- Data (replace with API data later) ---------- */

const INITIAL_PROFILE: SocietyProfileData = {
  name: "",
  legalName: "",
  societyType: "",
  managementType: "",
  category: "",
  establishedYear: "",
  totalTowers: "",
  totalFlats: "",
  totalResidents: "",
};

const DOCUMENTS: OfficialDocument[] = [
  { name: "Society Registration Certificate", verified: true },
  { name: "RWA Certificate", verified: true },
  { name: "Society Bye-Laws", verified: true },
  { name: "Insurance Certificate", verified: true },
];

// Sub tabs shown under the main tab bar
const PROFILE_TABS = [
  "Basic Information",
  "Registration & Legal",
  "Address",
  "Contact Information",
  "Society Setting",
];

// Dropdown options (replace with API data later)
const SOCIETY_TYPES = ["Residential Society", "Commercial Society", "Mixed Use Society"];
const MANAGEMENT_TYPES = ["Resident Welfare association", "Builder Managed", "Professional Agency"];
const CATEGORIES = ["Gated Residential Community", "Apartment Complex", "Row Houses", "Villas"];

/* ---------- Animation and styles (same as SocietyOwnership) ---------- */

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

// Input style (same as AddResidentModal): purple border line when the input is clicked / focused
const INPUT_CLS =
  "w-full rounded-md border border-[#272D39] bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-[#6C63FF]";

// Max logo size: 2 MB
const MAX_LOGO_SIZE = 2 * 1024 * 1024;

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
function Field({
  label, children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-[10px] font-semibold text-slate-300">
        {label}
      </label>
      {children}
    </div>
  );
}

// Select with a chevron on the right
function SelectBox({
  value, onChange, options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  // Keep the current value in the list even if it is not in the options
  const list = Array.from(new Set([...options, value])).filter(Boolean);
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT_CLS} cursor-pointer appearance-none pr-8`}
      >
        {/* Empty option so the select stays blank until a value is picked */}
        <option value="" disabled hidden></option>
        {list.map((o) => (
          <option key={o} value={o} className="bg-[#10131A] text-white">{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/* ---------- Society Profile tab ---------- */

export default function SocietyProfile({
  tabs,
  activeTab,
  onTabChange,
  profile: profileProp = INITIAL_PROFILE,
  onExport,
  onAuditHistory,
  onSave,
  onViewDocuments,
}: {
  tabs: string[]; // tab names from the page
  activeTab: string;
  onTabChange: (tab: string) => void;
  profile?: SocietyProfileData;
  onExport?: () => void;
  onAuditHistory?: () => void;
  onSave?: (data: SocietyProfileData) => void;
  onViewDocuments?: () => void;
}) {
  const [profile, setProfile] = useState<SocietyProfileData>(profileProp); // saved values
  const [draft, setDraft] = useState<SocietyProfileData>(profileProp); // values while editing
  const [editing, setEditing] = useState(false);
  const [updatedOn, setUpdatedOn] = useState("18 September 2026");
  const [profileTab, setProfileTab] = useState(PROFILE_TABS[0]); // active sub tab

  // Registration & Legal: saved values + values while editing
  const [legal, setLegal] = useState<RegistrationLegalData>(EMPTY_REGISTRATION_LEGAL);
  const [legalDraft, setLegalDraft] = useState<RegistrationLegalData>(EMPTY_REGISTRATION_LEGAL);

  // Address: saved values + values while editing
  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [addressDraft, setAddressDraft] = useState<AddressData>(EMPTY_ADDRESS);

  // Contact Information: saved values + values while editing
  const [contact, setContact] = useState<ContactInformationData>(EMPTY_CONTACT_INFORMATION);
  const [contactDraft, setContactDraft] = useState<ContactInformationData>(EMPTY_CONTACT_INFORMATION);

  // Society Setting: saved values + values while editing
  const [setting, setSetting] = useState<SocietySettingData>(EMPTY_SOCIETY_SETTING);
  const [settingDraft, setSettingDraft] = useState<SocietySettingData>(EMPTY_SOCIETY_SETTING);

  // Logo: local preview URL ("" = no logo uploaded) + error text
  const [logo, setLogo] = useState("");
  const [logoError, setLogoError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Values shown in the inputs
  const data = editing ? draft : profile;
  const legalData = editing ? legalDraft : legal; // Registration & Legal values
  const addressData = editing ? addressDraft : address; // Address values
  const contactData = editing ? contactDraft : contact; // Contact Information values
  const settingData = editing ? settingDraft : setting; // Society Setting values

  // Update one field of the draft (typing starts edit mode, so Save / Cancel show up)
  const setField = (key: keyof SocietyProfileData, value: string) => {
    if (!editing) {
      setDraft({ ...profile, [key]: value });
      setLegalDraft(legal);
      setAddressDraft(address);
      setContactDraft(contact);
      setSettingDraft(setting);
    } else setDraft((prev) => ({ ...prev, [key]: value }));
    setEditing(true);
  };

  // Registration & Legal: update one field (typing starts edit mode too)
  const setLegalField = (key: keyof RegistrationLegalData, value: string) => {
    if (!editing) {
      setDraft(profile);
      setLegalDraft({ ...legal, [key]: value });
      setAddressDraft(address);
      setContactDraft(contact);
      setSettingDraft(setting);
    } else setLegalDraft((prev) => ({ ...prev, [key]: value }));
    setEditing(true);
  };

  // Address: update one field (typing starts edit mode too)
  const setAddressField = (key: keyof AddressData, value: string) => {
    if (!editing) {
      setDraft(profile);
      setLegalDraft(legal);
      setAddressDraft({ ...address, [key]: value });
      setContactDraft(contact);
      setSettingDraft(setting);
    } else setAddressDraft((prev) => ({ ...prev, [key]: value }));
    setEditing(true);
  };

  // Contact Information: update one field (typing starts edit mode too)
  const setContactField = (key: keyof ContactInformationData, value: string) => {
    if (!editing) {
      setDraft(profile);
      setLegalDraft(legal);
      setAddressDraft(address);
      setContactDraft({ ...contact, [key]: value });
      setSettingDraft(setting);
    } else setContactDraft((prev) => ({ ...prev, [key]: value }));
    setEditing(true);
  };

  // Society Setting: update one field (picking a value starts edit mode too)
  const setSettingField = (key: keyof SocietySettingData, value: string) => {
    if (!editing) {
      setDraft(profile);
      setLegalDraft(legal);
      setAddressDraft(address);
      setContactDraft(contact);
      setSettingDraft({ ...setting, [key]: value });
    } else setSettingDraft((prev) => ({ ...prev, [key]: value }));
    setEditing(true);
  };

  // Start editing from the saved values
  const startEdit = () => {
    setDraft(profile);
    setLegalDraft(legal);
    setAddressDraft(address);
    setContactDraft(contact);
    setSettingDraft(setting);
    setEditing(true);
  };

  // Cancel: throw away the changes
  const cancelEdit = () => {
    setDraft(profile);
    setLegalDraft(legal);
    setAddressDraft(address);
    setContactDraft(contact);
    setSettingDraft(setting);
    setEditing(false);
  };

  // Save: keep the changes and update the audit date
  const saveEdit = () => {
    // TODO: save to API here
    setProfile(draft);
    setLegal(legalDraft);
    setAddress(addressDraft);
    setContact(contactDraft);
    setSetting(settingDraft);
    setUpdatedOn(
      new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }),
    );
    setEditing(false);
    onSave?.(draft);
  };

  // Logo picked: check type and size, then show a local preview
  const pickLogo = (file?: File) => {
    if (!file) return;
    const okType = /\.(png|jpe?g|svg)$/i.test(file.name);
    if (!okType) return setLogoError("Only PNG, JPG or SVG files are allowed");
    if (file.size > MAX_LOGO_SIZE) return setLogoError("Logo size must be 2 MB or less");
    setLogoError("");
    setLogo(URL.createObjectURL(file));
  };

  // Remove the logo
  const removeLogo = () => {
    setLogo("");
    setLogoError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
      {/* Header */}
      <motion.div {...reveal} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Society Profile</h1>
          <p className="text-xs text-slate-400">
            Manage your society&apos;s official identity, registration, contact information and administrative details.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={onExport} className={GRADIENT_BTN}>
            <Download className="h-3.5 w-3.5" /> Export Profile
          </button>
          <button type="button" onClick={onAuditHistory} className={OUTLINE_BTN}>
            <History className="h-3.5 w-3.5" /> Audit History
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
        <div className="flex flex-col gap-3 border-t border-[#272D39] bg-white/2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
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

          {/* Edit / Save / Cancel */}
          {editing ? (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={cancelEdit} className={OUTLINE_BTN}>
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
              <button type="button" onClick={saveEdit} className={GRADIENT_BTN}>
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          ) : (
            <button type="button" onClick={startEdit} className={`${GRADIENT_BTN} w-full sm:w-fit`}>
              Edit Society Profile <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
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

      {/* Sub tabs: Basic Information, Registration & Legal, Address, Contact Information, Society Setting */}
      <motion.div
        {...reveal}
        className="overflow-x-auto border-b border-[#272D39] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex min-w-max gap-5">
          {PROFILE_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setProfileTab(t)}
              className={`cursor-pointer whitespace-nowrap border-b-2 pb-2 text-[11px] transition-colors ${
                profileTab === t
                  ? "border-blue-500 font-semibold text-blue-500"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </motion.div>

      {profileTab === "Basic Information" && (
        <>
          {/* Section: Society Logo */}
          <SectionHeading title="Society Logo" sub="Appears on notices, invoices and the resident app." />
          <motion.div {...reveal} className={`${CARD} p-3`}>
            <input
              ref={fileRef}
              type="file"
              accept=".png,.jpg,.jpeg,.svg"
              className="hidden"
              onChange={(e) => pickLogo(e.target.files?.[0])}
            />
            <div className="flex flex-col gap-3 rounded-lg border border-[#272D39] bg-[#0B0E14] p-3 sm:flex-row sm:items-center">
              {/* Logo box: shows a camera icon, click it to pick an image, the picked image shows here */}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload society logo"
                title="Upload logo"
                className="group relative flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-teal-500/15 text-teal-300 transition-colors hover:bg-teal-500/25"
              >
                {logo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logo} alt="Society logo" className="h-full w-full object-cover" />
                    {/* Camera shows on hover so the logo can be changed */}
                    <span className="absolute inset-0 hidden items-center justify-center bg-black/50 group-hover:flex">
                      <Camera className="h-4 w-4 text-white" />
                    </span>
                  </>
                ) : (
                  <Camera className="h-5 w-5" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <h3 className="text-xs font-bold">Green Valley Residency</h3>
                <p className="text-[10px] text-slate-400">
                  PNG, JPG or SVG · 96×96 recommended · maximum 2 MB
                  <span className="mx-1.5 text-slate-600">|</span>
                  {editing ? "Choose a new image to change the logo." : "Switch to edit mode to change the logo."}
                </p>
                {logoError && <p className="mt-1 text-[10px] text-red-400">{logoError}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={!editing}
                  onClick={() => fileRef.current?.click()}
                  className={`${GRADIENT_BTN} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <Upload className="h-3.5 w-3.5" /> Upload Image
                </button>
                <button
                  type="button"
                  disabled={!editing}
                  onClick={removeLogo}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-500/40 px-4 py-2.5 text-xs font-semibold text-red-400 transition hover:bg-red-500/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          </motion.div>

          {/* Section: Basic Information */}
          <SectionHeading
            title="Basic Information"
            sub="Keep the primary identity and classification of your society up to date."
          />
          <motion.div {...reveal} className={`${CARD} p-3`}>
            {/* 1 column on mobile, 2 on tablet, 3 on desktop */}
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#272D39] p-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Society Name" required>
                <input
                  value={data.name}
                  onChange={(e) => setField("name", e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Registered / Legal Name" required>
                <input
                  value={data.legalName}
                  onChange={(e) => setField("legalName", e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Society Type" required>
                <SelectBox
                  value={data.societyType}
                  onChange={(v) => setField("societyType", v)}
                  options={SOCIETY_TYPES}
                />
              </Field>

              <Field label="Management Type" required>
                <SelectBox
                  value={data.managementType}
                  onChange={(v) => setField("managementType", v)}
                  options={MANAGEMENT_TYPES}
                />
              </Field>
              <Field label="Society Category" required>
                <SelectBox
                  value={data.category}
                  onChange={(v) => setField("category", v)}
                  options={CATEGORIES}
                />
              </Field>
              <Field label="Established Year">
                <input
                  value={data.establishedYear}
                  inputMode="numeric"
                  maxLength={4}
                  onChange={(e) => setField("establishedYear", e.target.value.replace(/\D/g, ""))}
                  className={INPUT_CLS}
                />
              </Field>

              <Field label="Total Towers">
                <input
                  value={data.totalTowers}
                  inputMode="numeric"
                  onChange={(e) => setField("totalTowers", e.target.value.replace(/\D/g, ""))}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Total Flats">
                <input
                  value={data.totalFlats}
                  inputMode="numeric"
                  onChange={(e) => setField("totalFlats", e.target.value.replace(/\D/g, ""))}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Total Residents">
                <input
                  value={data.totalResidents}
                  onChange={(e) => setField("totalResidents", e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
            </div>
          </motion.div>
        </>
      )}

      {/* Sub tab: Registration & Legal */}
      {profileTab === "Registration & Legal" && (
        <SocietyRegistrationLegal data={legalData} onChange={setLegalField} />
      )}

      {/* Sub tab: Address */}
      {profileTab === "Address" && <SocietyAddress data={addressData} onChange={setAddressField} />}

      {/* Sub tab: Contact Information */}
      {profileTab === "Contact Information" && (
        <SocietyContactInformation data={contactData} onChange={setContactField} />
      )}

      {/* Sub tab: Society Setting */}
      {profileTab === "Society Setting" && (
        <SocietySetting data={settingData} onChange={setSettingField} />
      )}

      {/* Section: Official society Documents */}
      <SectionHeading
        title="Official Society Documents"
        sub="Status of documents linked to this profile from the Documents module."
      />
      <motion.div {...reveal} className={`${CARD} p-3`}>
        {/* 1 column on mobile, 2 on tablet, 3 on desktop */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DOCUMENTS.map((d) => (
            <div
              key={d.name}
              className="flex items-center gap-2.5 rounded-lg border border-[#272D39] bg-[#0B0E14] px-3 py-2.5"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-200">{d.name}</span>
              <CircleCheck
                className={`h-3.5 w-3.5 shrink-0 ${d.verified ? "text-emerald-400" : "text-slate-600"}`}
                aria-label={d.verified ? "Verified" : "Not verified"}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onViewDocuments}
            className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-500 transition hover:text-blue-400"
          >
            View Documents <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </motion.div>

      {/* Section: Profile Audit */}
      <SectionHeading title="Profile Audit" sub="Track when this profile was created and last changed." />
      <motion.div
        {...reveal}
        className={`${CARD} flex flex-col gap-2 px-4 py-3 text-[11px] sm:flex-row sm:items-center sm:justify-between`}
      >
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-300">
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>Created: 18 March 2019</span>
          <span className="text-slate-600">•</span>
          <span>Last Updated: {updatedOn}</span>
          <span className="text-slate-600">•</span>
          <span>
            Last Updated By: <b className="font-semibold text-white">Rahul Sharma</b>
          </span>
        </p>
        <button
          type="button"
          onClick={onAuditHistory}
          className="flex w-fit cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-500 transition hover:text-blue-400"
        >
          View Audit History <ArrowRight className="h-3 w-3" />
        </button>
      </motion.div>
    </div>
  );
}