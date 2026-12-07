import {
  LayoutDashboard,
  Building2,
  Users,
  UsersRound,
  Landmark,
  Receipt,
  CreditCard,
  ShieldCheck,
  ParkingCircle,
  MessageSquareWarning,
  Sparkles,
  UserCheck,
  Megaphone,
  CalendarDays,
  FileText,
  Wallet,
  ListChecks,
  Gavel,
  Vote,
  Send,
  Dumbbell,
  Store,
  BarChart3,
  Bot,
  Wrench,
  ReceiptText,
  Calculator,
  HandCoins,
  Flame,
  Boxes,
  // Icons used by the treasurer menu
  BookOpen,
  PiggyBank,
  // New icons used by the president menu (as per Figma)
  Car,
  Brush,
  FolderOpen,
  Scale,
  Package,
  type LucideIcon,
} from "lucide-react";

export type Role = "president" | "secretary" | "treasurer";

// Sub menu item (no icon)
type SubLink = {
  href: string;
  label: string;
};

type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  // Optional small text shown under the label (used by the treasurer menu)
  desc?: string;
  // Optional sub menu items (shown under the parent, without icons)
  children?: SubLink[];
};

export const roleMenus: Record<Role, NavLink[]> = {
  // =========================
  // PRESIDENT (order and names as per the Figma sidebar)
  // =========================
  president: [
    {
      href: "/president/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/president/society-management",
      label: "Society Management",
      icon: Building2,
      children: [
        { href: "/president/society-master", label: "Society Master" },
        { href: "/president/residents-master", label: "Residents" },
        { href: "/president/committee", label: "Committee" },
      ],
    },
    {
      href: "/president/parking",
      label: "Parking Management",
      icon: ParkingCircle,
    },
    {
      href: "/president/finance",
      label: "Finance & Accounting",
      icon: Landmark,
      children: [
        { href: "/president/finance-overview", label: "Finance Overview" },
        { href: "/president/maintenance-billing", label: "Maintenance & Billing" },
        { href: "/president/payment", label: "Payment" },
        { href: "/president/accounting", label: "Accounting" },
        { href: "/president/expenses", label: "Expenses" },
      ],
    },
    {
      href: "/president/billing",
      label: "Maintenance & Billing",
      icon: ReceiptText,
    },
    {
      href: "/president/visitors-security",
      label: "Visitors & Security",
      icon: ShieldCheck,
    },
    {
      href: "/president/assets-amc",
      label: "Assets And AMC Management",
      icon: Boxes,
    },
    {
      href: "/president/house-keeping",
      label: "House Keeping Management",
      icon: Brush,
    },
    {
      href: "/president/complaints",
      label: "Complaints & Helpdesk",
      icon: MessageSquareWarning,
    },
    {
      href: "/president/collections-receivables",
      label: "Collection & Receivables",
      icon: HandCoins,
    },
    {
      href: "/president/vehicle-management",
      label: "Vehicle Management",
      icon: Car,
    },
    {
      href: "/president/fire-emergency",
      label: "Fire & Emergency Management",
      icon: Flame,
    },
    {
      href: "/president/communication-center",
      label: "Communication",
      icon: Megaphone,
    },
    {
      href: "/president/digital-voting",
      label: "Digital Voting & Poll",
      icon: BarChart3,
    },
    {
      href: "/president/document-management",
      label: "Document Management",
      icon: FolderOpen,
    },
    {
      href: "/president/legal-compliance",
      label: "Legal & Compliance",
      icon: Scale,
    },
    {
      href: "/president/delivery-management",
      label: "Delivery Management",
      icon: Package,
    },
    {
      href: "/president/amenities",
      label: "Amenities Management",
      icon: Sparkles,
    },
    {
      href: "/president/staff-management",
      label: "Staff Management",
      icon: UserCheck,
    },
    {
      href: "/president/vendor-management",
      label: "Vendor Management",
      icon: Store,
    },
  ],

  // =========================
  // SECRETARY
  // =========================
  secretary: [
    { href: "/secretary/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/secretary/society", label: "Society", icon: Building2 },
    { href: "/secretary/residents", label: "Residents", icon: Users },
    { href: "/secretary/committee", label: "Committee", icon: UsersRound },
    { href: "/secretary/meetings", label: "Meetings", icon: CalendarDays },
    { href: "/secretary/agenda", label: "Agenda", icon: ListChecks },
    { href: "/secretary/resolutions", label: "Resolutions", icon: Gavel },
    { href: "/secretary/voting", label: "Voting", icon: Vote },
    { href: "/secretary/notices", label: "Notices", icon: Megaphone },
    { href: "/secretary/communication", label: "Communication", icon: Send },
    { href: "/secretary/complaints", label: "Complaints", icon: MessageSquareWarning },
    { href: "/secretary/facilities", label: "Facilities", icon: Dumbbell },
    { href: "/secretary/assets-maintenance", label: "Assets & Maintenance", icon: Wrench },
    { href: "/secretary/staff", label: "Staff", icon: UserCheck },
    { href: "/secretary/vendors", label: "Vendors", icon: Store },
    { href: "/secretary/security-gate", label: "Security / Gate", icon: ShieldCheck },
    { href: "/secretary/maintenance-billing", label: "Maintenance & Billing", icon: ReceiptText },
    { href: "/secretary/accounting", label: "Accounting", icon: Calculator },
    { href: "/secretary/documents", label: "Documents", icon: FileText },
    { href: "/secretary/reports", label: "Reports", icon: BarChart3 },
    { href: "/secretary/ai-assistant", label: "AI Assistant", icon: Bot },
  ],

  // =========================
  // TREASURER (names as per the design screens 30 to 42)
  // =========================
  treasurer: [
    { href: "/treasurer/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/treasurer/maintenance-bills", label: "Maintenance-bills", icon: Wrench },
    { href: "/treasurer/multiple-charge-heads", label: "Multiple Charge Heads", icon: ReceiptText },
    { href: "/treasurer/general-ledger", label: "General Ledger", icon: BookOpen },
    { href: "/treasurer/accounts-receivable", label: "Accounts Receivable", icon: Wallet },
    { href: "/treasurer/accounts-payable", label: "Accounts Payable", icon: CreditCard },
    { href: "/treasurer/vendor-bills", label: "Vendor Bill Management", icon: Store },
    { href: "/treasurer/late-fee-rules", label: "Late Fee Rules", icon: Gavel },
    { href: "/treasurer/bank-reconciliation", label: "Bank Reconciliation", icon: Landmark },
    { href: "/treasurer/income-expense", label: "Income / Expense", icon: BarChart3 },
    { href: "/treasurer/audit-reports", label: "Audit Reports", icon: FileText },
    { href: "/treasurer/gst-tax", label: "GST / Tax Support", icon: Calculator },
    { href: "/treasurer/sinking-fund", label: "Sinking / Reserve Funds", icon: PiggyBank },
  ],
};