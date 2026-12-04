import {
  Sun,
  KanbanSquare,
  Building2,
  FolderKanban,
  CheckSquare,
  Landmark,
  Target,
  Package,
  FileSignature,
  Megaphone,
  Users,
  CalendarClock,
  Library,
  ServerCog,
  LifeBuoy,
  DoorOpen,
  BarChart3,
  Workflow,
  Plug,
  Settings,
  Bell,
  type LucideIcon,
} from "lucide-react";
import { controlCentreLinks, type Permission } from "@/contracts";
import { env } from "./env";

/** `permission` decides visibility from the live permission map; the database still enforces access. */
export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
  keywords?: string;
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: "Work",
    items: [
      { to: "/", label: "Today", icon: Sun, keywords: "home priorities" },
      { to: "/tasks", label: "Tasks", icon: CheckSquare, permission: "tasks.read" },
      {
        to: "/meetings",
        label: "Meetings & messages",
        icon: CalendarClock,
        permission: "meetings.use",
        keywords: "calendar inbox chat",
      },
      { to: "/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Revenue",
    items: [
      {
        to: "/pipeline",
        label: "Pipeline",
        icon: KanbanSquare,
        permission: "pipeline.read",
        keywords: "deals leads kanban",
      },
      {
        to: "/clients",
        label: "Clients",
        icon: Building2,
        permission: "clients.read",
        keywords: "crm contacts",
      },
      { to: "/proposals", label: "Proposals", icon: FileSignature, permission: "proposals.read" },
      {
        to: "/services",
        label: "Services & plans",
        icon: Package,
        permission: "commercial.read",
        keywords: "subscriptions packages pricing",
      },
      {
        to: "/marketing",
        label: "Marketing",
        icon: Megaphone,
        permission: "marketing.read",
        keywords: "campaigns content",
      },
    ],
  },
  {
    label: "Delivery",
    items: [
      { to: "/projects", label: "Projects", icon: FolderKanban, permission: "projects.read" },
      {
        to: "/operations",
        label: "Systems & QA",
        icon: ServerCog,
        permission: "operations.read",
        keywords: "incidents deployments monitoring",
      },
      {
        to: "/support",
        label: "Support",
        icon: LifeBuoy,
        permission: "support.read",
        keywords: "tickets feedback",
      },
      {
        to: "/automations",
        label: "Automations",
        icon: Workflow,
        permission: "automations.read",
        keywords: "workflows ai agents",
      },
    ],
  },
  {
    label: "Company",
    items: [
      {
        to: "/finance",
        label: "Finance",
        icon: Landmark,
        permission: "finance.read",
        keywords: "invoices ledger expenses accounting",
      },
      {
        to: "/planning",
        label: "Planning",
        icon: Target,
        permission: "planning.read",
        keywords: "objectives okr strategy",
      },
      {
        to: "/team",
        label: "Team",
        icon: Users,
        permission: "team.read",
        keywords: "people workload",
      },
      {
        to: "/documents",
        label: "Documents",
        icon: Library,
        permission: "documents.read",
        keywords: "knowledge files",
      },
      { to: "/reports", label: "Reports", icon: BarChart3, permission: "reports.read" },
    ],
  },
  {
    label: "Connect",
    items: [
      {
        to: "/portal",
        label: "Client portal",
        icon: DoorOpen,
        permission: "portal.access",
        keywords: "client view",
      },
      { to: "/integrations", label: "Integrations", icon: Plug, permission: "integrations.read" },
      {
        to: "/settings",
        label: "Settings & identities",
        icon: Settings,
        keywords: "email account security",
      },
    ],
  },
];

export const canSee = (item: NavItem, can: (p: Permission) => boolean) =>
  !item.permission || can(item.permission);

/** Control Centre deep links; null until VITE_CONTROL_CENTRE_URL is configured. */
export const controlCentre = env.controlCentreUrl ? controlCentreLinks(env.controlCentreUrl) : null;
