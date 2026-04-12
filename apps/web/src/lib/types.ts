export type Subscription = {
  id?: string
  planName: string
  status: string
  featureFlags: string[]
}

export type CandidateProfile = {
  headline: string
  summary: string
  skills: string[]
  rateMin: number
  rateMax: number
  location: string
  visibility: string
  resumeText: string
  preferredRoles: string[]
}

export type SessionUser = {
  id: string
  email: string
  fullName: string
  role: 'candidate' | 'employer' | 'operator'
  tier: string
  aiMode: string
  consentEmbeddings: boolean
  organization: null | {
    id: string
    name: string
    summary: string
    industry: string
    location: string
  }
  profile: CandidateProfile
  subscription: Subscription
  csrfToken?: string
}

export type Capability = {
  personalizationMode: string
  degradedTier: string
  reasons: string[]
}

export type DiscoverItem = {
  retrievalRecordId: string
  correlationId: string
  jobId: string
  jobVersion: number
  currentJobVersion: number
  clusterId?: number | null
  myApplicationStatus?: string | null
  title: string
  organization: string
  summary: string
  location: string
  remote: boolean
  employmentType: string
  compensation: { min: number; max: number }
  skills: string[]
  placement: string
  indexing: {
    status: string
    matchVersion: number | null
    currentVersion: number
    closureLine: string
  }
  scores: {
    organic: number
    lexical: number
    semantic: number
    structured: number
    deterministicOrganic?: number | null
    llmFit?: number | null
  }
  capability: Capability
  why: {
    summary: Array<{ label: string; detail: string }>
    factors: Array<{ label: string; detail: string }>
    narrative?: { label: string; detail: string; kind?: string } | null
  }
  lineage: {
    retrievalPath: string
    rankerId: string
    embedderId: string
    vectorStore?: string
    jobVersion: number
    currentJobVersion: number
    deterministicOrganic?: number | null
    llmFit?: number | null
  }
}

export type JobRecord = {
  id: string
  title: string
  summary: string
  location: string
  remote: boolean
  employmentType: string
  compensation: { min: number; max: number }
  skills: string[]
  responsibilities: string[]
  requirements: string[]
  status: string
  placement: string
  organization: { id: string; name: string }
  indexing: {
    status: string
    currentVersion: number
    matchVersion: number | null
    closureLine: string
    failureReason?: string | null
  }
  versions: Array<{
    id: string
    versionNumber: number
    status: string
    queuedAt: string
    indexedAt: string | null
  }>
}

export type ApplicationRecord = {
  id: string
  jobId: string
  jobVersionId: string
  candidateId: string
  coverNote: string
  status: string
  sourceLabel: string
  createdAt: string
  withdrawnAt: string | null
  fitScore?: number
  fitFactors?: string[]
  aiFitScore?: number | null
  aiFitRationale?: string | null
  job?: { id: string; title: string; organization: string }
  candidate?: { id: string; fullName: string; headline: string; skills: string[] }
}

export type AssistPayload = {
  coachingSummary?: string
  recommendations?: unknown[]
  usedLiveLlm?: boolean
  model?: string | null
  headline?: string
  summary?: string
  suggestedBullets?: unknown[]
  visibilityNote?: string
  [key: string]: unknown
}

export type DisputeRecord = {
  id: string
  jobId?: string | null
  retrievalRecordId?: string | null
  category: string
  summary: string
  context: Record<string, unknown>
  status: string
  assignedTeam: string
  correlationId: string
  createdAt: string
  updatedAt: string
}

export type NotificationRecord = {
  id: string
  title: string
  body: string
  kind: string
  read: boolean
  createdAt: string
}

export type SavedSearchRecord = {
  id: string
  label: string
  query: Record<string, unknown>
  createdAt: string
}

export type BillingOverview = {
  subscription: Subscription
  invoices: InvoiceRecord[]
  mode: string
}

export type InvoiceRecord = {
  id: string
  planName: string
  amountCents: number
  status: string
  notes: string
  createdAt: string
}

export type ApiKeyRecord = {
  id: string
  label: string
  keyPrefix: string
  scopes: string[]
  createdAt: string
  secretPreview?: string
}

export type OpsDashboard = {
  queueDepth: number
  recentDisputes: DisputeRecord[]
  statusCards: Array<{ label: string; value: number }>
}

export type ConfigRecord = {
  lexicalWeight: number
  semanticWeight: number
  structuredWeight: number
  denseEnabled: boolean
  llmFitWeight: number
  explanationMode: string
}
