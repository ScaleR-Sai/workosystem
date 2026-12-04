import {
  Sun, KanbanSquare, Building2, FolderKanban, CheckSquare, Landmark, Target, Package, FileSignature,
  Megaphone, Users, CalendarClock, Library, ServerCog, LifeBuoy, DoorOpen, BarChart3, Workflow, Plug, Settings, Bell,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "./domain/types";

export interface NavItem { to: string; label: string; icon: LucideIcon; roles?: Role[]; keywords?: string }
export interface NavGroup { label: string; items: NavItem[] }

const internal: Role[] = ["admin", "c_suite", "finance_ops_director", "technical_lead", "employee", "intern"];
const leadership: Role[] = ["admin", "c_suite", "finance_ops_director"];

export const navGroups: NavGroup[] = [
  { label: "Work", items: [
    { to: "/", label: "Today", icon: Sun, keywords: "home priorities" },
    { to: "/tasks", label: "Tasks", icon: CheckSquare },
    { to: "/meetings", label: "Meetings & messages", icon: CalendarClock, keywords: "calendar inbox chat" },
    { to: "/notifications", label: "Notifications", icon: Bell },
  ]},
  { label: "Revenue", items: [
    { to: "/pipeline", label: "Pipeline", icon: KanbanSquare, roles: internal, keywords: "deals leads kanban" },
    { to: "/clients", label: "Clients", icon: Building2, roles: internal, keywords: "crm contacts" },
    { to: "/proposals", label: "Proposals", icon: FileSignature, roles: internal },
    { to: "/services", label: "Services & plans", icon: Package, roles: internal, keywords: "subscriptions packages pricing" },
    { to: "/marketing", label: "Marketing", icon: Megaphone, roles: internal, keywords: "campaigns content" },
  ]},
  { label: "Delivery", items: [
    { to: "/projects", label: "Projects", icon: FolderKanban, roles: internal },
    { to: "/operations", label: "Systems & QA", icon: ServerCog, roles: internal, keywords: "incidents deployments monitoring" },
    { to: "/support", label: "Support", icon: LifeBuoy, roles: internal, keywords: "tickets feedback" },
    { to: "/automations", label: "Automations", icon: Workflow, roles: internal, keywords: "workflows ai agents" },
  ]},
  { label: "Company", items: [
    { to: "/finance", label: "Finance", icon: Landmark, roles: leadership, keywords: "invoices ledger expenses accounting" },
    { to: "/planning", label: "Planning", icon: Target, roles: ["admin", "c_suite", "finance_ops_director", "technical_lead"], keywords: "objectives okr strategy" },
    { to: "/team", label: "Team", icon: Users, roles: internal, keywords: "people workload" },
    { to: "/documents", label: "Documents", icon: Library, keywords: "knowledge files" },
    { to: "/reports", label: "Reports", icon: BarChart3, roles: leadership },
  ]},
  { label: "Connect", items: [
    { to: "/portal", label: "Client portal preview", icon: DoorOpen, keywords: "client view" },
    { to: "/integrations", label: "Integrations", icon: Plug },
    { to: "/settings", label: "Settings & identities", icon: Settings, keywords: "email account security" },
  ]},
];

export const canSee = (item: NavItem, role: Role) => !item.roles || item.roles.includes(role);

/** Control Centre URL is configured per environment; unset means "not yet deployed". */
export const CONTROL_CENTRE_URL: string | undefined = import.meta.env["VITE_CONTROL_CENTRE_URL"] as string | undefined;
export const canOpenControlCentre = (role: Role) => role === "admin" || role === "c_suite" || role === "technical_lead";
