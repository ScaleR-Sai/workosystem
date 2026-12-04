/**
 * DEVELOPMENT DATA ONLY. Fictional records for building the UI.
 * Never treated as live business data; replaced by the backend adapter (docs/API_CONTRACTS.md).
 */
import type * as T from "../domain/types";

/** Fixed development clock so server and browser render identical relative dates. */
export const DEV_NOW = "2026-12-04T09:00:00.000Z";

const z = (amount: number, currency: T.Money["currency"] = "ZAR"): T.Money => ({ amountMinor: Math.round(amount * 100), currency });

export const people: T.Person[] = [
  { id: "u1", name: "Avery Mokoena", initials: "AM", role: "c_suite", title: "Managing Director", email: "avery@dev.scale-r.test", status: "active", capacityHours: 40, allocatedHours: 36, timezone: "Africa/Johannesburg" },
  { id: "u2", name: "Jordan Pillay", initials: "JP", role: "finance_ops_director", title: "Finance & Ops Director", email: "jordan@dev.scale-r.test", status: "active", capacityHours: 40, allocatedHours: 31, timezone: "Africa/Johannesburg" },
  { id: "u3", name: "Riley Naidoo", initials: "RN", role: "technical_lead", title: "Technical Lead", email: "riley@dev.scale-r.test", status: "active", capacityHours: 40, allocatedHours: 47, timezone: "Europe/London" },
  { id: "u4", name: "Sam Dlamini", initials: "SD", role: "employee", title: "Automation Engineer", email: "sam@dev.scale-r.test", status: "active", capacityHours: 40, allocatedHours: 38, timezone: "Africa/Johannesburg" },
  { id: "u5", name: "Casey van Wyk", initials: "CW", role: "employee", title: "Client Success", email: "casey@dev.scale-r.test", status: "away", capacityHours: 32, allocatedHours: 12, timezone: "Africa/Johannesburg" },
  { id: "u6", name: "Morgan Botha", initials: "MB", role: "intern", title: "Automation Intern", email: "morgan@dev.scale-r.test", status: "active", capacityHours: 30, allocatedHours: 22, timezone: "Africa/Johannesburg" },
  { id: "u7", name: "Taylor Khumalo", initials: "TK", role: "employee", title: "Solutions Designer", email: "taylor@dev.scale-r.test", status: "offboarding", capacityHours: 40, allocatedHours: 18, timezone: "Africa/Johannesburg" },
];
export const CURRENT_USER_ID = "u1";

/** Placeholder stages: the verified 13 historical stage names must be supplied (docs/CHECKLIST.md). */
export const pipelineStages: T.PipelineStage[] = Array.from({ length: 13 }, (_, i) => ({
  id: `s${i + 1}`, order: i + 1, label: `Stage ${String(i + 1).padStart(2, "0")}`,
  probability: i === 11 ? 100 : i === 12 ? 0 : Math.round(((i + 1) / 12) * 90),
  isWon: i === 11, isLost: i === 12, verified: false,
}));

export const clients: T.Client[] = [
  { id: "c1", name: "Northwind Logistics", industry: "Logistics", status: "active", ownerId: "u5", health: 82, tags: ["retainer", "priority"], lifetimeValue: z(684000), outstanding: z(42000), lastActivity: "2026-12-03T15:20:00Z", nextFollowUp: "2026-12-05T09:00:00Z",
    contacts: [{ id: "k1", name: "Lerato Sithole", role: "COO", emails: ["lerato@northwind.test"], phone: "+27 21 000 0001", primary: true }, { id: "k2", name: "Pieter Smit", role: "IT Manager", emails: ["pieter@northwind.test", "it@northwind.test"], primary: false }] },
  { id: "c2", name: "Helios Health Group", industry: "Healthcare", status: "at_risk", ownerId: "u1", health: 48, tags: ["compliance"], lifetimeValue: z(412500), outstanding: z(118000), lastActivity: "2026-11-24T10:00:00Z", nextFollowUp: "2026-12-02T09:00:00Z",
    contacts: [{ id: "k3", name: "Dr. Nadia Patel", role: "Head of Ops", emails: ["nadia@helios.test"], primary: true }] },
  { id: "c3", name: "Kestrel Finance", industry: "Financial services", status: "onboarding", ownerId: "u5", health: 74, tags: ["new"], lifetimeValue: z(96000), outstanding: z(0), lastActivity: "2026-12-04T07:45:00Z", nextFollowUp: "2026-12-08T09:00:00Z",
    contacts: [{ id: "k4", name: "Thabo Mthembu", role: "CFO", emails: ["thabo@kestrel.test"], primary: true }] },
  { id: "c4", name: "Atlas Retail Co.", industry: "Retail", status: "active", ownerId: "u3", health: 91, tags: ["retainer"], lifetimeValue: z(1240000), outstanding: z(0), lastActivity: "2026-12-02T12:00:00Z", nextFollowUp: null,
    contacts: [{ id: "k5", name: "Mia Jacobs", role: "Digital Director", emails: ["mia@atlas.test"], primary: true }] },
  { id: "c5", name: "Atlas Retail Company", industry: "Retail", status: "paused", ownerId: "u7", health: 60, tags: [], lifetimeValue: z(18000), outstanding: z(0), lastActivity: "2026-08-14T12:00:00Z", nextFollowUp: null, possibleDuplicateOf: "c4",
    contacts: [{ id: "k6", name: "Mia Jacobs", role: "Digital Director", emails: ["m.jacobs@atlas.test"], primary: true }] },
  { id: "c6", name: "Blue Crane Hospitality", industry: "Hospitality", status: "archived", ownerId: "u2", health: 0, tags: ["former"], lifetimeValue: z(210000), outstanding: z(0), lastActivity: "2026-03-01T12:00:00Z", nextFollowUp: null,
    contacts: [{ id: "k7", name: "Ruan Pretorius", role: "GM", emails: ["ruan@bluecrane.test"], primary: true }] },
];

export const leads: T.Lead[] = [
  { id: "l1", name: "Zanele Ndlovu", company: "Orbit Mining", email: "zanele@orbit.test", source: "Referral", status: "qualifying", ownerId: "u1", createdAt: "2026-11-29T10:00:00Z" },
  { id: "l2", name: "Chris Adams", company: "Vantage Legal", email: "chris@vantage.test", source: "Website form", status: "new", ownerId: "u5", createdAt: "2026-12-03T18:30:00Z" },
  { id: "l3", name: "Lerato Sithole", company: "Northwind Logistics", email: "lerato@northwind.test", source: "Event", status: "new", ownerId: "u5", createdAt: "2026-12-01T08:00:00Z", possibleDuplicateOf: "c1" },
];

export const deals: T.Deal[] = [
  { id: "d1", title: "Orbit Mining — ops automation audit", clientId: null, leadId: "l1", stageId: "s3", ownerId: "u1", value: z(145000), probability: 22, nextFollowUp: "2026-12-04T13:00:00Z", updatedAt: "2026-12-02T10:00:00Z", source: "Referral" },
  { id: "d2", title: "Kestrel — AP workflow automation", clientId: "c3", leadId: null, stageId: "s7", ownerId: "u5", value: z(320000), probability: 52, nextFollowUp: "2026-12-08T09:00:00Z", updatedAt: "2026-12-03T14:00:00Z", source: "Outbound" },
  { id: "d3", title: "Northwind — fleet data platform phase 2", clientId: "c1", leadId: null, stageId: "s9", ownerId: "u5", value: z(560000), probability: 67, nextFollowUp: "2026-12-01T09:00:00Z", updatedAt: "2026-11-27T09:00:00Z", source: "Expansion" },
  { id: "d4", title: "Helios — patient intake AI agent", clientId: "c2", leadId: null, stageId: "s5", ownerId: "u1", value: z(275000), probability: 37, nextFollowUp: "2026-11-30T09:00:00Z", updatedAt: "2026-11-20T09:00:00Z", source: "Expansion" },
  { id: "d5", title: "Atlas — retention automation retainer", clientId: "c4", leadId: null, stageId: "s12", ownerId: "u3", value: z(480000), probability: 100, nextFollowUp: null, updatedAt: "2026-11-28T09:00:00Z", source: "Renewal" },
  { id: "d6", title: "Vantage Legal — document AI pilot", clientId: null, leadId: "l2", stageId: "s1", ownerId: "u5", value: z(60000), probability: 7, nextFollowUp: "2026-12-05T09:00:00Z", updatedAt: "2026-12-03T18:30:00Z", source: "Website form" },
  { id: "d7", title: "Blue Crane — booking bot", clientId: "c6", leadId: null, stageId: "s13", ownerId: "u2", value: z(90000), probability: 0, nextFollowUp: null, updatedAt: "2026-10-10T09:00:00Z", source: "Inbound" },
  { id: "d8", title: "Kestrel — reporting infrastructure", clientId: "c3", leadId: null, stageId: "s2", ownerId: "u7", value: z(130000), probability: 15, nextFollowUp: "2026-12-04T15:00:00Z", updatedAt: "2026-11-30T09:00:00Z", source: "Expansion" },
];

export const projects: T.Project[] = [
  { id: "p1", name: "Fleet Data Platform", clientId: "c1", ownerId: "u3", status: "active", health: "on_track", progress: 64, start: "2026-09-01", due: "2027-01-30", budget: z(420000), spent: z(251000), teamIds: ["u3", "u4", "u6"], risks: ["Telematics API rate limits"],
    milestones: [{ id: "m1", title: "Ingestion pipeline live", due: "2026-11-15", done: true }, { id: "m2", title: "Dispatcher dashboard UAT", due: "2026-12-12", done: false }, { id: "m3", title: "Handover & training", due: "2027-01-28", done: false }] },
  { id: "p2", name: "Patient Intake Automation", clientId: "c2", ownerId: "u4", status: "active", health: "off_track", progress: 38, start: "2026-08-15", due: "2026-12-10", budget: z(260000), spent: z(238000), teamIds: ["u4", "u7"], risks: ["POPIA review outstanding", "Budget 92% consumed", "Owner offboarding"],
    milestones: [{ id: "m4", title: "Data processing agreement", due: "2026-10-01", done: true }, { id: "m5", title: "Pilot clinic go-live", due: "2026-12-10", done: false }] },
  { id: "p3", name: "Kestrel Onboarding", clientId: "c3", ownerId: "u5", status: "planning", health: "at_risk", progress: 12, start: "2026-11-25", due: "2027-02-15", budget: z(96000), spent: z(8000), teamIds: ["u5", "u6"], risks: ["Access credentials not yet provided"],
    milestones: [{ id: "m6", title: "Discovery workshop", due: "2026-12-09", done: false }] },
  { id: "p4", name: "Atlas Retention Engine", clientId: "c4", ownerId: "u3", status: "handover", health: "done", progress: 96, start: "2026-05-01", due: "2026-12-06", budget: z(380000), spent: z(352000), teamIds: ["u3", "u4"], risks: [],
    milestones: [{ id: "m7", title: "Runbook signed off", due: "2026-12-06", done: false }] },
];

export const tasks: T.Task[] = [
  { id: "t1", title: "Send revised SOW to Helios", projectId: "p2", assigneeId: "u1", state: "todo", priority: "urgent", due: "2026-12-03", estimateH: 1, actualH: 0, subtasks: { done: 1, total: 3 } },
  { id: "t2", title: "Approve November contractor invoices", projectId: null, assigneeId: "u1", state: "todo", priority: "high", due: "2026-12-04", estimateH: 0.5, actualH: 0, requiresApproval: true, subtasks: { done: 0, total: 0 } },
  { id: "t3", title: "Dispatcher dashboard UAT script", projectId: "p1", assigneeId: "u3", state: "in_progress", priority: "high", due: "2026-12-09", estimateH: 6, actualH: 3.5, subtasks: { done: 4, total: 7 } },
  { id: "t4", title: "Clinic EHR sandbox credentials", projectId: "p2", assigneeId: "u4", state: "awaiting_external", priority: "urgent", due: "2026-12-02", estimateH: null, actualH: 0.5, awaitingFrom: "Helios IT", subtasks: { done: 0, total: 0 } },
  { id: "t5", title: "Intake agent prompt evaluation", projectId: "p2", assigneeId: "u4", state: "blocked", priority: "high", due: "2026-12-05", estimateH: 8, actualH: 2, blockedReason: "Waiting on t4 — sandbox credentials", subtasks: { done: 2, total: 5 } },
  { id: "t6", title: "Weekly pipeline review", projectId: null, assigneeId: "u1", state: "todo", priority: "medium", due: "2026-12-04", estimateH: 1, actualH: 0, recurring: "Weekly · Fri", subtasks: { done: 0, total: 0 } },
  { id: "t7", title: "Kestrel discovery agenda", projectId: "p3", assigneeId: "u5", state: "in_review", priority: "medium", due: "2026-12-07", estimateH: 2, actualH: 2.5, subtasks: { done: 3, total: 3 } },
  { id: "t8", title: "Atlas runbook final review", projectId: "p4", assigneeId: "u3", state: "in_progress", priority: "high", due: "2026-12-06", estimateH: 3, actualH: 1, subtasks: { done: 5, total: 8 } },
  { id: "t9", title: "Hand over Helios solution docs", projectId: "p2", assigneeId: "u7", state: "todo", priority: "high", due: "2026-12-08", estimateH: 4, actualH: 0, subtasks: { done: 0, total: 4 } },
  { id: "t10", title: "Update automation catalogue descriptions", projectId: null, assigneeId: "u6", state: "done", priority: "low", due: "2026-12-01", estimateH: 2, actualH: 1.5, subtasks: { done: 2, total: 2 } },
];

export const invoices: T.Invoice[] = [
  { id: "i1", number: "INV-2026-118", clientId: "c2", issued: "2026-10-31", due: "2026-11-30", total: z(118000), paid: z(0), status: "overdue" },
  { id: "i2", number: "INV-2026-121", clientId: "c1", issued: "2026-11-15", due: "2026-12-15", total: z(84000), paid: z(42000), status: "partially_paid" },
  { id: "i3", number: "INV-2026-124", clientId: "c4", issued: "2026-11-30", due: "2026-12-30", total: z(96000), paid: z(96000), status: "paid" },
  { id: "i4", number: "INV-2026-125", clientId: "c3", issued: "2026-12-01", due: "2026-12-31", total: z(48000), paid: z(0), status: "pending" },
  { id: "i5", number: "INV-2026-126", clientId: "c1", issued: "2026-12-04", due: "2027-01-03", total: z(62000), paid: z(0), status: "draft" },
  { id: "i6", number: "INV-2026-109", clientId: "c6", issued: "2026-02-10", due: "2026-03-10", total: z(12000), paid: z(12000), status: "refunded" },
];
export const expenses: T.Expense[] = [
  { id: "e1", description: "Contractor — data engineering (Nov)", category: "Contractors", amount: z(64000), date: "2026-11-30", status: "pending_approval", submittedBy: "u3" },
  { id: "e2", description: "Cloud infrastructure (Nov)", category: "Infrastructure", amount: z(18450), date: "2026-11-30", status: "approved", submittedBy: "u2" },
  { id: "e3", description: "LLM API usage (Nov)", category: "AI services", amount: z(9120), date: "2026-11-30", status: "paid", submittedBy: "u2" },
  { id: "e4", description: "Client workshop travel", category: "Travel", amount: z(3400), date: "2026-12-02", status: "pending_approval", submittedBy: "u5" },
];
export const ledgerAccounts: T.LedgerAccount[] = [
  { code: "1000", name: "Bank — operating", type: "asset", balance: z(812400) },
  { code: "1100", name: "Accounts receivable", type: "asset", balance: z(208000) },
  { code: "2000", name: "Accounts payable", type: "liability", balance: z(82450) },
  { code: "2100", name: "VAT payable", type: "liability", balance: z(31200) },
  { code: "3000", name: "Owner's equity", type: "equity", balance: z(600000) },
  { code: "4000", name: "Service revenue", type: "income", balance: z(1684000) },
  { code: "5000", name: "Contractors", type: "expense", balance: z(712000) },
  { code: "5100", name: "Infrastructure & AI services", type: "expense", balance: z(326250) },
  { code: "5200", name: "Salaries", type: "expense", balance: z(1059000) },
];
export const journal: T.JournalEntry[] = [
  { id: "j1", date: "2026-12-01", memo: "Payment received INV-2026-121 (partial)", postedBy: "u2", source: "payment", lines: [{ account: "1000", debitMinor: 4200000, creditMinor: 0 }, { account: "1100", debitMinor: 0, creditMinor: 4200000 }] },
  { id: "j2", date: "2026-11-30", memo: "Invoice INV-2026-124 Atlas", postedBy: "u2", source: "invoice", lines: [{ account: "1100", debitMinor: 9600000, creditMinor: 0 }, { account: "4000", debitMinor: 0, creditMinor: 9600000 }] },
  { id: "j3", date: "2026-11-30", memo: "Cloud infrastructure accrual", postedBy: "u2", source: "expense", lines: [{ account: "5100", debitMinor: 1845000, creditMinor: 0 }, { account: "2000", debitMinor: 0, creditMinor: 1845000 }] },
];
export const cashSeries = [
  { month: "Jul", inflow: 310, outflow: 248 }, { month: "Aug", inflow: 284, outflow: 262 }, { month: "Sep", inflow: 356, outflow: 271 },
  { month: "Oct", inflow: 298, outflow: 289 }, { month: "Nov", inflow: 402, outflow: 301 }, { month: "Dec", inflow: 138, outflow: 92 },
];

export const objectives: T.Objective[] = [
  { id: "o1", title: "Become the default automation partner for mid-market logistics", level: "company", ownerId: "u1", progress: 41, period: "FY2027", nextReview: "2026-12-15", measures: [{ label: "Logistics clients", current: 3, target: 8, unit: "" }, { label: "Recurring revenue share", current: 34, target: 55, unit: "%" }] },
  { id: "o2", title: "Productise three repeatable automation packages", level: "department", ownerId: "u3", progress: 66, period: "H1 FY2027", nextReview: "2026-12-10", parentId: "o1", measures: [{ label: "Packages launched", current: 2, target: 3, unit: "" }] },
  { id: "o3", title: "Cut project budget overruns", level: "initiative", ownerId: "u2", progress: 25, period: "Q4 2026", nextReview: "2026-12-05", measures: [{ label: "Projects within 10% of budget", current: 2, target: 4, unit: "" }] },
];
export const packages: T.ServicePackage[] = [
  { id: "sp1", name: "Automation Discovery Audit", kind: "service", price: null, interval: "once", entitlements: ["Process mapping", "Opportunity report"], activeClients: 1, pricingVerified: false },
  { id: "sp2", name: "Managed Automation Retainer", kind: "subscription", price: null, interval: "month", entitlements: ["Monitored workflows", "Monthly optimisation", "Support SLA"], activeClients: 2, pricingVerified: false },
  { id: "sp3", name: "AI Agent Build", kind: "package", price: null, interval: "once", entitlements: ["Solution design", "Build & evaluation", "Handover"], activeClients: 1, pricingVerified: false },
];
export const subscriptions: T.Subscription[] = [
  { id: "sub1", clientId: "c1", packageId: "sp2", status: "active", renews: "2027-01-01", mrr: z(42000) },
  { id: "sub2", clientId: "c4", packageId: "sp2", status: "active", renews: "2026-12-14", mrr: z(40000) },
  { id: "sub3", clientId: "c2", packageId: "sp2", status: "past_due", renews: "2026-12-01", mrr: z(29500) },
];
export const proposals: T.Proposal[] = [
  { id: "pr1", title: "AP workflow automation", clientId: "c3", version: 3, status: "internal_review", value: z(320000), updatedAt: "2026-12-03T14:00:00Z", ownerId: "u7", expires: "2026-12-20" },
  { id: "pr2", title: "Fleet data platform — phase 2", clientId: "c1", version: 2, status: "sent", value: z(560000), updatedAt: "2026-11-27T09:00:00Z", ownerId: "u5", expires: "2026-12-11" },
  { id: "pr3", title: "Retention automation retainer", clientId: "c4", version: 1, status: "converted", value: z(480000), updatedAt: "2026-11-28T09:00:00Z", ownerId: "u3", expires: "2026-12-28" },
  { id: "pr4", title: "Patient intake AI agent — scope change", clientId: "c2", version: 4, status: "draft", value: z(275000), updatedAt: "2026-11-20T09:00:00Z", ownerId: "u1", expires: "2026-12-04" },
];
export const campaigns: T.Campaign[] = [
  { id: "cm1", name: "Logistics automation playbook", channel: "LinkedIn + email", status: "live", budget: z(25000), spent: z(11200), ownerId: "u5", start: "2026-11-15", end: "2026-12-31", performanceSource: "manual" },
  { id: "cm2", name: "AI readiness webinar", channel: "Event", status: "in_approval", budget: z(15000), spent: z(0), ownerId: "u1", start: "2027-01-20", end: "2027-01-20", performanceSource: "none" },
];
export const content: T.ContentItem[] = [
  { id: "ct1", title: "Case study: Atlas retention engine", type: "Case study", status: "in_review", ownerId: "u5", publishOn: "2026-12-09", campaignId: "cm1" },
  { id: "ct2", title: "5 dispatch workflows to automate first", type: "Article", status: "scheduled", ownerId: "u6", publishOn: "2026-12-05", campaignId: "cm1" },
  { id: "ct3", title: "Webinar landing page", type: "Web page", status: "drafting", ownerId: "u7", publishOn: null, campaignId: "cm2" },
  { id: "ct4", title: "Founder note: honest AI", type: "Post", status: "idea", ownerId: "u1", publishOn: null },
];
export const meetings: T.Meeting[] = [
  { id: "mt1", title: "Daily stand-up", start: "2026-12-04T07:30:00Z", end: "2026-12-04T07:45:00Z", participantIds: ["u1", "u3", "u4", "u5", "u6"], externalParticipants: [], agendaReady: true, actionItems: 2, location: "Video" },
  { id: "mt2", title: "Helios escalation call", start: "2026-12-04T11:00:00Z", end: "2026-12-04T11:45:00Z", participantIds: ["u1", "u4"], externalParticipants: ["Dr. Nadia Patel"], clientId: "c2", projectId: "p2", agendaReady: false, actionItems: 0, location: "Video" },
  { id: "mt3", title: "Orbit Mining discovery", start: "2026-12-04T13:00:00Z", end: "2026-12-04T14:00:00Z", participantIds: ["u1", "u7"], externalParticipants: ["Zanele Ndlovu"], agendaReady: true, actionItems: 0, location: "Orbit HQ, Sandton" },
  { id: "mt4", title: "Kestrel discovery workshop", start: "2026-12-09T08:00:00Z", end: "2026-12-09T11:00:00Z", participantIds: ["u5", "u6"], externalParticipants: ["Thabo Mthembu"], clientId: "c3", projectId: "p3", agendaReady: false, actionItems: 0, location: "Kestrel offices" },
];
export const threads: T.MessageThread[] = [
  { id: "th1", subject: "Helios — budget conversation prep", participants: ["u1", "u2", "u4"], lastMessage: "Jordan: burn is at 92%, suggest we pause non-critical work.", lastAt: "2026-12-04T08:12:00Z", unread: 2, relatedTo: "Patient Intake Automation" },
  { id: "th2", subject: "Taylor's handover", participants: ["u1", "u7", "u3"], lastMessage: "Taylor: Helios docs ready by Tuesday.", lastAt: "2026-12-03T16:40:00Z", unread: 1 },
  { id: "th3", subject: "#delivery", participants: ["u3", "u4", "u6"], lastMessage: "Morgan: catalogue descriptions updated.", lastAt: "2026-12-03T12:05:00Z", unread: 0 },
];
export const documents: T.DocumentRecord[] = [
  { id: "doc1", title: "Master Services Agreement — Northwind", category: "Contracts", tags: ["legal", "client"], version: "v2.1", ownerId: "u2", updatedAt: "2026-09-02", status: "approved", expires: "2027-08-31", access: "restricted", relatedTo: "Northwind Logistics" },
  { id: "doc2", title: "Data Processing Agreement — Helios", category: "Compliance", tags: ["POPIA"], version: "v1.0", ownerId: "u1", updatedAt: "2026-10-01", status: "approved", expires: "2026-12-31", access: "restricted", relatedTo: "Helios Health Group" },
  { id: "doc3", title: "Automation delivery playbook", category: "Knowledge", tags: ["process"], version: "v5", ownerId: "u3", updatedAt: "2026-11-20", status: "approved", access: "company" },
  { id: "doc4", title: "Fleet dashboard UAT plan", category: "Project", tags: ["QA"], version: "v0.3", ownerId: "u3", updatedAt: "2026-12-02", status: "in_approval", access: "client_shared", relatedTo: "Fleet Data Platform" },
  { id: "doc5", title: "Information security policy", category: "Policy", tags: ["security"], version: "v1.4", ownerId: "u2", updatedAt: "2025-11-30", status: "expired", expires: "2026-11-30", access: "company" },
];
export const systems: T.SystemRecord[] = [
  { id: "sys1", name: "Northwind ingestion pipeline", clientId: "c1", environment: "production", statusSource: "manual", status: "operational", lastChecked: "2026-12-04T06:00:00Z" },
  { id: "sys2", name: "Atlas retention engine", clientId: "c4", environment: "production", statusSource: "manual", status: "degraded", lastChecked: "2026-12-03T21:00:00Z" },
  { id: "sys3", name: "Helios intake agent (pilot)", clientId: "c2", environment: "staging", statusSource: "manual", status: "unknown", lastChecked: null },
  { id: "sys4", name: "Internal automation runner", environment: "internal", statusSource: "manual", status: "operational", lastChecked: "2026-12-04T08:00:00Z" },
];
export const incidents: T.Incident[] = [
  { id: "in1", title: "Atlas — delayed retention emails", systemId: "sys2", severity: "sev3", status: "investigating", openedAt: "2026-12-03T20:40:00Z", assigneeId: "u3" },
  { id: "in2", title: "Northwind — duplicate trip records", systemId: "sys1", severity: "sev4", status: "resolved", openedAt: "2026-11-28T09:00:00Z", assigneeId: "u4" },
];
export const deployments: T.Deployment[] = [
  { id: "dp1", systemId: "sys1", version: "1.8.0", at: "2026-12-02T17:00:00Z", by: "u4", result: "succeeded", notes: "Dedup on trip_id" },
  { id: "dp2", systemId: "sys2", version: "3.2.1", at: "2026-12-03T19:30:00Z", by: "u3", result: "rolled_back", notes: "Queue worker regression" },
];
export const qaSessions: T.QASession[] = [
  { id: "qa1", title: "Dispatcher dashboard — round 1", projectId: "p1", passed: 34, failed: 5, blocked: 2, at: "2026-12-02T10:00:00Z" },
  { id: "qa2", title: "Atlas runbook dry-run", projectId: "p4", passed: 18, failed: 0, blocked: 1, at: "2026-12-03T10:00:00Z" },
];
export const tickets: T.Ticket[] = [
  { id: "tk1", subject: "Retention emails arriving late", clientId: "c4", priority: "high", status: "escalated", assigneeId: "u3", respondBy: "2026-12-04T10:00:00Z", openedAt: "2026-12-03T20:10:00Z" },
  { id: "tk2", subject: "Add new depot to dashboard", clientId: "c1", priority: "normal", status: "open", assigneeId: "u4", respondBy: "2026-12-05T12:00:00Z", openedAt: "2026-12-02T09:00:00Z" },
  { id: "tk3", subject: "Invoice query INV-2026-118", clientId: "c2", priority: "normal", status: "new", assigneeId: null, respondBy: "2026-12-04T08:00:00Z", openedAt: "2026-12-03T15:00:00Z" },
  { id: "tk4", subject: "Access for new IT staff", clientId: "c1", priority: "low", status: "waiting_client", assigneeId: "u5", respondBy: "2026-12-08T12:00:00Z", openedAt: "2026-11-30T09:00:00Z" },
];
export const feedback: T.Feedback[] = [
  { id: "f1", clientId: "c4", score: 9, comment: "Responsive team, clear handover plan.", at: "2026-11-29" },
  { id: "f2", clientId: "c2", score: 5, comment: "Timelines slipped; need better visibility.", at: "2026-11-21" },
];
export const workflows: T.Workflow[] = [
  { id: "w1", name: "Lead intake → qualification task", trigger: "Lead created", module: "Pipeline", ownerId: "u5", version: 4, enabled: true, requiresApproval: false, lastRun: "2026-12-03T18:31:00Z", runs7d: 12, failures7d: 0, engine: "not_connected" },
  { id: "w2", name: "Overdue invoice reminder", trigger: "Invoice overdue by 3 days", module: "Finance", ownerId: "u2", version: 2, enabled: true, requiresApproval: true, lastRun: "2026-12-03T06:00:00Z", runs7d: 4, failures7d: 1, engine: "not_connected" },
  { id: "w3", name: "Project budget threshold alert", trigger: "Spend ≥ 85% of budget", module: "Projects", ownerId: "u2", version: 1, enabled: true, requiresApproval: false, lastRun: "2026-12-02T09:00:00Z", runs7d: 2, failures7d: 0, engine: "not_connected" },
  { id: "w4", name: "Offboarding work reassignment", trigger: "Person status → offboarding", module: "Team", ownerId: "u1", version: 1, enabled: false, requiresApproval: true, lastRun: null, runs7d: 0, failures7d: 0, engine: "not_connected" },
];
export const workflowRuns: T.WorkflowRun[] = [
  { id: "r1", workflowId: "w2", at: "2026-12-03T06:00:00Z", status: "awaiting_approval", idempotencyKey: "inv-118:reminder:2", detail: "Reminder to Helios drafted; needs finance approval" },
  { id: "r2", workflowId: "w2", at: "2026-12-03T06:00:04Z", status: "skipped_duplicate", idempotencyKey: "inv-118:reminder:2", detail: "Duplicate trigger ignored (same key)" },
  { id: "r3", workflowId: "w1", at: "2026-12-03T18:31:00Z", status: "succeeded", idempotencyKey: "lead-l2:qualify", detail: "Task created for Casey" },
  { id: "r4", workflowId: "w2", at: "2026-11-30T06:00:00Z", status: "failed", idempotencyKey: "inv-118:reminder:1", detail: "Email provider not connected" },
];
export const integrations: T.Integration[] = [
  { id: "gws", name: "Google Workspace", category: "Email & calendar", status: "not_connected", description: "Mail, calendar and contacts for connected identities.", scopesRequired: ["Calendar read", "Send as (optional)", "Mailbox read (explicit opt-in)"], adminOnly: false },
  { id: "m365", name: "Microsoft 365", category: "Email & calendar", status: "not_connected", description: "Outlook mail and calendar.", scopesRequired: ["Calendar read", "Mailbox read (explicit opt-in)"], adminOnly: false },
  { id: "acct", name: "Accounting system", category: "Finance", status: "not_connected", description: "Provider to be selected. Sync invoices, payments and ledger.", scopesRequired: ["Invoices", "Payments", "Chart of accounts"], adminOnly: true },
  { id: "bill", name: "Billing provider", category: "Finance", status: "not_connected", description: "Provider to be selected. Subscriptions and card payments.", scopesRequired: ["Customers", "Subscriptions"], adminOnly: true },
  { id: "slack", name: "Slack", category: "Messaging", status: "not_connected", description: "Notification delivery and channel alerts.", scopesRequired: ["Post messages"], adminOnly: true },
  { id: "github", name: "GitHub", category: "Engineering", status: "not_connected", description: "Deployments and release notes.", scopesRequired: ["Repo metadata", "Deployments"], adminOnly: true },
  { id: "monitor", name: "Uptime monitoring", category: "Operations", status: "not_connected", description: "Provider to be selected. Replaces manual system status.", scopesRequired: ["Read checks"], adminOnly: true },
];
export const notifications: T.AppNotification[] = [
  { id: "n1", title: "Helios invoice 4 days overdue", body: "INV-2026-118 · R 118,000 outstanding", module: "Finance", priority: "high", at: "2026-12-04T06:00:00Z", read: false, href: "/finance", groupKey: "inv-118", resolved: false },
  { id: "n2", title: "Approval needed: contractor invoices", body: "R 64,000 submitted by Riley Naidoo", module: "Finance", priority: "high", at: "2026-12-04T07:10:00Z", read: false, href: "/finance", groupKey: "exp-e1", resolved: false },
  { id: "n3", title: "Deployment rolled back — Atlas 3.2.1", body: "Incident opened, Riley investigating", module: "Operations", priority: "critical", at: "2026-12-03T20:41:00Z", read: false, href: "/operations", groupKey: "in1", resolved: false },
  { id: "n4", title: "Patient Intake budget at 92%", body: "Automation: budget threshold alert", module: "Projects", priority: "normal", at: "2026-12-02T09:00:00Z", read: true, href: "/projects", groupKey: "p2-budget", resolved: false },
  { id: "n5", title: "Kestrel agenda ready for review", body: "Casey requested your review", module: "Tasks", priority: "normal", at: "2026-12-03T17:00:00Z", read: true, href: "/tasks", groupKey: "t7", resolved: false },
];
export const approvals: T.Approval[] = [
  { id: "a1", title: "Contractor — data engineering (Nov)", module: "Finance", requestedBy: "u3", at: "2026-12-04T07:10:00Z", amount: z(64000), href: "/finance" },
  { id: "a2", title: "Overdue reminder to Helios", module: "Automations", requestedBy: "u2", at: "2026-12-03T06:00:00Z", href: "/automations" },
  { id: "a3", title: "Webinar campaign budget", module: "Marketing", requestedBy: "u1", at: "2026-12-02T12:00:00Z", amount: z(15000), href: "/marketing" },
];
export const identities: T.Identity[] = [
  { id: "id1", address: "avery@dev.scale-r.test", kind: "scale_r", verified: true, canSignIn: true, mailbox: "not_connected", sendAs: true, primary: true },
  { id: "id2", address: "avery@legacy.scale-r.test", kind: "legacy_scale_r", verified: true, canSignIn: false, mailbox: "not_connected", sendAs: false, primary: false },
  { id: "id3", address: "hello@scale-r-site.test", kind: "domain", verified: false, canSignIn: false, mailbox: "none", sendAs: false, primary: false },
  { id: "id4", address: "avery.personal@mail.test", kind: "personal", verified: true, canSignIn: false, mailbox: "none", sendAs: false, primary: false },
  { id: "id5", address: "avery.recovery@mail.test", kind: "recovery", verified: true, canSignIn: false, mailbox: "none", sendAs: false, primary: false },
];
export const activity: T.ActivityEvent[] = [
  { id: "ac1", at: "2026-12-04T07:45:00Z", actorId: "u5", verb: "logged a call with", target: "Kestrel Finance", module: "Clients" },
  { id: "ac2", at: "2026-12-04T07:10:00Z", actorId: "u3", verb: "submitted for approval", target: "Contractor invoice R 64,000", module: "Finance" },
  { id: "ac3", at: "2026-12-03T20:41:00Z", actorId: "automation", verb: "opened incident", target: "Atlas — delayed retention emails", module: "Operations" },
  { id: "ac4", at: "2026-12-03T18:31:00Z", actorId: "automation", verb: "created qualification task for", target: "Vantage Legal lead", module: "Pipeline" },
  { id: "ac5", at: "2026-12-03T14:00:00Z", actorId: "u7", verb: "uploaded v3 of", target: "AP workflow automation proposal", module: "Proposals" },
];
