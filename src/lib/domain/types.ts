/**
 * Typed domain models shared by WorkOSystem and the Control Centre.
 * These are frontend contracts; the backend (planned: Supabase, Scale-R-controlled) is authoritative.
 * See docs/API_CONTRACTS.md.
 */
export type ID = string;
export type ISODate = string;
/** Money is always integer minor units + ISO currency to avoid float drift. */
export interface Money { amountMinor: number; currency: "ZAR" | "USD" | "EUR" | "GBP" }

/** Provisional roles from the legacy system — pending final permission model. */
export type Role = "admin" | "c_suite" | "finance_ops_director" | "technical_lead" | "employee" | "intern" | "client";

export interface Person { id: ID; name: string; initials: string; role: Role; title: string; email: string; status: "active" | "away" | "offboarding" | "inactive"; capacityHours: number; allocatedHours: number; timezone: string }

export interface PipelineStage { id: ID; order: number; label: string; probability: number | null; isWon?: boolean; isLost?: boolean; verified: boolean }
export interface Deal { id: ID; title: string; clientId: ID | null; leadId: ID | null; stageId: ID; ownerId: ID; value: Money; probability: number | null; nextFollowUp: ISODate | null; updatedAt: ISODate; source: string }
export interface Lead { id: ID; name: string; company: string; email: string; source: string; status: "new" | "qualifying" | "converted" | "disqualified"; ownerId: ID; createdAt: ISODate; convertedClientId?: ID; possibleDuplicateOf?: ID }

export interface Contact { id: ID; name: string; role: string; emails: string[]; phone?: string; primary: boolean }
export interface Client { id: ID; name: string; industry: string; status: "active" | "onboarding" | "at_risk" | "paused" | "archived"; ownerId: ID; contacts: Contact[]; lifetimeValue: Money; outstanding: Money; lastActivity: ISODate; nextFollowUp: ISODate | null; health: number; tags: string[]; possibleDuplicateOf?: ID }

export type Health = "on_track" | "at_risk" | "off_track" | "done";
export interface Milestone { id: ID; title: string; due: ISODate; done: boolean }
export interface Project { id: ID; name: string; clientId: ID; ownerId: ID; status: "planning" | "active" | "on_hold" | "completed" | "handover"; health: Health; progress: number; start: ISODate; due: ISODate; budget: Money; spent: Money; teamIds: ID[]; milestones: Milestone[]; risks: string[] }

export type TaskState = "todo" | "in_progress" | "blocked" | "awaiting_external" | "in_review" | "done";
export interface Task { id: ID; title: string; projectId: ID | null; assigneeId: ID; state: TaskState; priority: "urgent" | "high" | "medium" | "low"; due: ISODate | null; estimateH: number | null; actualH: number; blockedReason?: string; awaitingFrom?: string; recurring?: string; requiresApproval?: boolean; subtasks: { done: number; total: number } }

export type TxnStatus = "draft" | "pending" | "partially_paid" | "paid" | "overdue" | "void" | "refunded";
export interface Invoice { id: ID; number: string; clientId: ID; issued: ISODate; due: ISODate; total: Money; paid: Money; status: TxnStatus }
export interface Expense { id: ID; description: string; category: string; amount: Money; date: ISODate; status: "pending_approval" | "approved" | "paid" | "rejected"; submittedBy: ID }
export interface LedgerAccount { code: string; name: string; type: "asset" | "liability" | "equity" | "income" | "expense"; balance: Money }
export interface JournalEntry { id: ID; date: ISODate; memo: string; lines: { account: string; debitMinor: number; creditMinor: number }[]; postedBy: ID; source: "manual" | "invoice" | "payment" | "expense" }

export interface Objective { id: ID; title: string; level: "company" | "department" | "initiative"; ownerId: ID; progress: number; period: string; measures: { label: string; current: number; target: number; unit: string }[]; nextReview: ISODate; parentId?: ID }
export interface ServicePackage { id: ID; name: string; kind: "service" | "package" | "subscription"; price: Money | null; interval: "once" | "month" | "year" | null; entitlements: string[]; activeClients: number; pricingVerified: boolean }
export interface Subscription { id: ID; clientId: ID; packageId: ID; status: "active" | "trial" | "past_due" | "cancelling" | "cancelled"; renews: ISODate; mrr: Money }
export interface Proposal { id: ID; title: string; clientId: ID; version: number; status: "draft" | "internal_review" | "sent" | "approved" | "declined" | "converted"; value: Money; updatedAt: ISODate; ownerId: ID; expires: ISODate }
export interface Campaign { id: ID; name: string; channel: string; status: "planning" | "in_approval" | "scheduled" | "live" | "completed"; budget: Money; spent: Money; ownerId: ID; start: ISODate; end: ISODate; performanceSource: "manual" | "none" }
export interface ContentItem { id: ID; title: string; type: string; status: "idea" | "drafting" | "in_review" | "approved" | "scheduled" | "published"; ownerId: ID; publishOn: ISODate | null; campaignId?: ID }
export interface Meeting { id: ID; title: string; start: ISODate; end: ISODate; participantIds: ID[]; externalParticipants: string[]; clientId?: ID; projectId?: ID; agendaReady: boolean; actionItems: number; location: string }
export interface MessageThread { id: ID; subject: string; participants: ID[]; lastMessage: string; lastAt: ISODate; unread: number; relatedTo?: string }
export interface DocumentRecord { id: ID; title: string; category: string; tags: string[]; version: string; ownerId: ID; updatedAt: ISODate; status: "draft" | "in_approval" | "approved" | "expired" | "archived"; expires?: ISODate; access: "company" | "restricted" | "client_shared"; relatedTo?: string }
export interface SystemRecord { id: ID; name: string; clientId?: ID; environment: "production" | "staging" | "internal"; statusSource: "manual" | "monitoring"; status: "operational" | "degraded" | "down" | "unknown"; lastChecked: ISODate | null }
export interface Incident { id: ID; title: string; systemId: ID; severity: "sev1" | "sev2" | "sev3" | "sev4"; status: "open" | "investigating" | "mitigated" | "resolved"; openedAt: ISODate; assigneeId: ID }
export interface Deployment { id: ID; systemId: ID; version: string; at: ISODate; by: ID; result: "succeeded" | "failed" | "rolled_back"; notes: string }
export interface QASession { id: ID; title: string; projectId: ID; passed: number; failed: number; blocked: number; at: ISODate }
export interface Ticket { id: ID; subject: string; clientId: ID; priority: "urgent" | "high" | "normal" | "low"; status: "new" | "open" | "waiting_client" | "escalated" | "resolved"; assigneeId: ID | null; respondBy: ISODate; openedAt: ISODate }
export interface Feedback { id: ID; clientId: ID; score: number; comment: string; at: ISODate }
export interface Workflow { id: ID; name: string; trigger: string; module: string; ownerId: ID; version: number; enabled: boolean; requiresApproval: boolean; lastRun: ISODate | null; runs7d: number; failures7d: number; engine: "not_connected" }
export interface WorkflowRun { id: ID; workflowId: ID; at: ISODate; status: "succeeded" | "failed" | "awaiting_approval" | "skipped_duplicate"; idempotencyKey: string; detail: string }
export interface Integration { id: ID; name: string; category: string; status: "not_connected"; description: string; scopesRequired: string[]; adminOnly: boolean }

export type NotificationPriority = "critical" | "high" | "normal" | "low";
export interface AppNotification { id: ID; title: string; body: string; module: string; priority: NotificationPriority; at: ISODate; read: boolean; href: string; groupKey: string; resolved: boolean }

export interface Identity { id: ID; address: string; kind: "personal" | "scale_r" | "legacy_scale_r" | "domain" | "recovery"; verified: boolean; canSignIn: boolean; mailbox: "none" | "not_connected"; sendAs: boolean; primary: boolean }
export interface Approval { id: ID; title: string; module: string; requestedBy: ID; at: ISODate; amount?: Money; href: string }
export interface ActivityEvent { id: ID; at: ISODate; actorId: ID | "automation"; verb: string; target: string; module: string }
