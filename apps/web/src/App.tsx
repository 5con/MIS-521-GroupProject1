import { type ReactElement, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch, ApiError, formatDate, formatMoneyRange } from './lib/api'
import { useAuth } from './lib/auth'
import type {
  ApiKeyRecord,
  ApplicationRecord,
  AssistPayload,
  BillingOverview,
  ConfigRecord,
  DiscoverItem,
  DisputeRecord,
  JobRecord,
  NotificationRecord,
  OpsDashboard,
  SavedSearchRecord,
  SessionUser,
} from './lib/types'
import { AiResponsePanel, Banner, Button, Chip, EmptyState, Field, MetricCard, Section, cx } from './components/ui'

type JobForm = {
  title: string
  summary: string
  location: string
  remote: boolean
  employmentType: string
  compensationMin: number
  compensationMax: number
  skills: string
  responsibilities: string
  requirements: string
  placementType: string
}

function applicationStatusLabel(status: string): string {
  const map: Record<string, string> = {
    not_applied: 'Not applied',
    submitted: 'Applied',
    accepted: 'Accepted',
    denied: 'Denied',
    withdrawn: 'Withdrawn',
  }
  return map[status] || status
}

function formatSavedSearchQuery(query: Record<string, unknown>): string {
  const bits: string[] = []
  if (typeof query.query === 'string' && query.query.trim()) {
    bits.push(`Keywords: ${query.query.trim()}`)
  }
  if (typeof query.location === 'string' && query.location.trim()) {
    bits.push(`Location: ${query.location.trim()}`)
  }
  if (query.remoteOnly === true) {
    bits.push('Remote only')
  }
  return bits.length ? bits.join(' · ') : 'All published roles'
}

const emptyJobForm = (): JobForm => ({
  title: '',
  summary: '',
  location: 'Remote',
  remote: true,
  employmentType: 'Contract',
  compensationMin: 80,
  compensationMax: 120,
  skills: 'React, TypeScript, Product Thinking',
  responsibilities: 'Ship product features\nPartner with design\nDocument tradeoffs',
  requirements: 'Strong communication\nExperience shipping web apps\nComfort with iteration',
  placementType: 'organic',
})

function demoRoleLabel(role: string) {
  const labels: Record<string, string> = { candidate: 'Candidate', employer: 'Employer', operator: 'Operator' }
  return labels[role] ?? role.replace(/_/g, ' ')
}

const toJobPayload = (form: JobForm) => ({
  title: form.title,
  summary: form.summary,
  location: form.location,
  remote: form.remote,
  employmentType: form.employmentType,
  compensationMin: Number(form.compensationMin),
  compensationMax: Number(form.compensationMax),
  skills: form.skills.split(',').map((item) => item.trim()).filter(Boolean),
  responsibilities: form.responsibilities.split('\n').map((item) => item.trim()).filter(Boolean),
  requirements: form.requirements.split('\n').map((item) => item.trim()).filter(Boolean),
  placementType: form.placementType,
})

function App() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <div className="page-shell"><div className="loading-card">Loading Clearlane…</div></div>
  }

  const navItems = [
    { to: '/', label: 'Overview' },
    { to: '/discover', label: 'Discover' },
    ...(user?.role === 'candidate' ? [{ to: '/applications', label: 'Applications' }] : []),
    ...(user?.role === 'employer' || user?.role === 'operator' ? [{ to: '/employer/jobs', label: 'Employer' }] : []),
    ...(user?.role === 'operator' ? [{ to: '/ops', label: 'Ops' }] : []),
    ...(user ? [{ to: '/settings', label: 'Settings' }, { to: '/billing', label: 'Billing' }] : []),
    { to: '/trust', label: 'Trust' },
    { to: '/help', label: 'Help' },
  ]

  return (
    <div className="page-shell">
      <header className="topbar">
        <Link to="/" className="brand-mark">
          <span>CL</span>
          <div>
            <strong>Clearlane</strong>
            <small>Legible matching for freelance work</small>
          </div>
        </Link>
        <nav className="topnav">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => cx('nav-link', isActive && 'nav-link-active')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-actions">
          {user ? (
            <Button tone="secondary" onClick={() => logout().then(() => navigate('/'))}>
              Sign out
            </Button>
          ) : (
            <Link to="/#auth" className="nav-link nav-link-cta">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className="main-shell">
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route path="/discover" element={<DiscoverPage user={user} />} />
          <Route path="/jobs/:jobId" element={<JobDetailPage user={user} />} />
          <Route path="/applications" element={<RequireRole user={user} roles={['candidate']}><ApplicationsPage /></RequireRole>} />
          <Route path="/employer/jobs" element={<RequireRole user={user} roles={['employer', 'operator']}><EmployerWorkspace /></RequireRole>} />
          <Route path="/employer/jobs/:jobId" element={<RequireRole user={user} roles={['employer', 'operator']}><EmployerWorkspace /></RequireRole>} />
          <Route path="/ops" element={<RequireRole user={user} roles={['operator']}><OpsPage /></RequireRole>} />
          <Route path="/settings" element={<RequireRole user={user} roles={['candidate', 'employer', 'operator']}><SettingsPage /></RequireRole>} />
          <Route path="/billing" element={<RequireRole user={user} roles={['candidate', 'employer', 'operator']}><BillingPage user={user} /></RequireRole>} />
          <Route path="/trust" element={<TrustPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function RequireRole({ user, roles, children }: { user: SessionUser | null; roles: string[]; children: ReactElement }) {
  if (!user) {
    return <AuthWall message="Sign in to access this workspace." />
  }
  if (!roles.includes(user.role)) {
    return <AuthWall message="This route exists, but your current role does not have access to it." />
  }
  return children
}

function AuthWall({ message }: { message: string }) {
  return (
    <div className="hero-panel compact-panel">
      <p className="eyebrow">Protected route</p>
      <h1>Trust-sensitive workspaces are role gated.</h1>
      <p>{message}</p>
      <Link to="/#auth" className="inline-link">
        Jump to sign in
      </Link>
    </div>
  )
}

function HomePage({ user }: { user: SessionUser | null }) {
  const demoUsers = useQuery({ queryKey: ['demo-users'], queryFn: () => apiFetch<Array<{ email: string; password: string; role: string }>>('/auth/demo-users') })
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => apiFetch<Array<{ name: string; label: string; priceMonthly: number; features: string[] }>>('/public/plans') })
  const howItWorks = useQuery({ queryKey: ['how-it-works'], queryFn: () => apiFetch<{ positioning: string; matching: string[]; trust: string[]; limits: string[] }>('/public/how-it-works') })
  const trustReport = useQuery({ queryKey: ['trust-report'], queryFn: () => apiFetch<{ publishedJobs: number; retrievalRecords: number; openDisputes: number; notes: string[] }>('/public/trust-report') })

  return (
    <div className="stack-lg">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Trust-first marketplace</p>
          <h1>Matching that shows its work.</h1>
          <p className="hero-copy">
            Clearlane is a two-sided freelance marketplace where discovery stays legible: cosine-aware hybrid retrieval, clustering for breadth,
            grounded Why panels, AI-off browse, dispute recourse, and evaluation billing that never pretends money moved.
          </p>
          <div className="signal-strip">
            <Chip tone="accent">Hybrid retrieval</Chip>
            <Chip tone="status">Versioned indexing</Chip>
            <Chip tone="warning">Human recourse</Chip>
          </div>
          <div className="hero-actions">
            <Link to={user?.role === 'employer' || user?.role === 'operator' ? '/employer/jobs' : '/discover'} className="hero-link hero-link-primary">
              {user ? 'Open workspace' : 'Explore discovery'}
            </Link>
            <Link to="/trust" className="hero-link hero-link-secondary">
              Read trust posture
            </Link>
          </div>
        </div>
        <div className="hero-aside">
          <div className="hero-stat-grid">
            <MetricCard label="Published jobs" value={trustReport.data?.publishedJobs ?? 0} />
            <MetricCard label="Logged retrieval traces" value={trustReport.data?.retrievalRecords ?? 0} />
            <MetricCard label="Open disputes" value={trustReport.data?.openDisputes ?? 0} />
          </div>
          <div className="hero-signal-panel">
            <div>
              <p className="eyebrow">Visibility contract</p>
              <h3>What candidates and employers can inspect before acting</h3>
            </div>
            <ul>
              <li>Grounded Why details before apply.</li>
              <li>Queued and ready indexing states tied to job versions.</li>
              <li>Disputes routed with correlation-friendly lineage.</li>
            </ul>
          </div>
          <Banner title="Assist, not decide" body={howItWorks.data?.positioning || 'Human decisions stay explicit on both sides of the marketplace.'} tone="warning" />
        </div>
      </section>

      <div className="grid-two">
        <Section title="How the product works" eyebrow="Public trust copy">
          <div className="bullet-grid">
            <div>
              <h3>Matching</h3>
              <ul>
                {howItWorks.data?.matching.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <h3>Trust ops</h3>
              <ul>
                {howItWorks.data?.trust.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </Section>

        <AuthPanel demoUsers={demoUsers.data || []} />
      </div>

      <Section title="Tier story" eyebrow="Mock billing only">
        <div className="plan-grid">
          {plans.data?.map((plan) => (
            <article key={plan.name} className="plan-card">
              <div>
                <Chip tone={plan.name === 'free' ? 'default' : 'accent'}>{plan.label}</Chip>
                <h3>{plan.label}</h3>
                <p className="price-tag">${plan.priceMonthly}/month</p>
              </div>
              <ul>
                {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </Section>
    </div>
  )
}

function demoShortName(email: string) {
  const local = email.split('@')[0] || email
  return local.charAt(0).toUpperCase() + local.slice(1)
}

function AuthPanel({ demoUsers }: { demoUsers: Array<{ email: string; password: string; role: string }> }) {
  const { user, login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const candidateDemos = demoUsers.filter((d) => d.role === 'candidate')
  const workspaceDemos = demoUsers.filter((d) => d.role !== 'candidate')

  if (user) {
    return (
      <Section title="Session ready" eyebrow="Signed in">
        <p>
          You are signed in as <strong>{user.fullName}</strong>. Your current lane is <strong>{user.role}</strong>, with the{' '}
          <strong>{user.subscription.planName}</strong> tier active.
        </p>
      </Section>
    )
  }

  return (
    <Section title="Quick sign-in" eyebrow="Sample accounts">
      <div id="auth" className="stack-md">
        <p className="muted-copy demo-access-lede">
          Pre-filled cards cover seeded candidates (Jordan, Alex, Sam), employer Morgan, and operator Riley. More accounts exist in fixture data — see Help for emails.
        </p>
        <div className="demo-user-groups">
          <div>
            <p className="demo-user-group-label">Candidates</p>
            <div className="demo-user-grid">
              {candidateDemos.map((demoUser) => (
                <button
                  key={demoUser.email}
                  className="demo-user-card"
                  type="button"
                  title="Fill email and password for this account"
                  onClick={() => setForm({ email: demoUser.email, password: demoUser.password })}
                >
                  <strong className="demo-user-role">{demoShortName(demoUser.email)}</strong>
                  <span className="demo-user-hint">{demoRoleLabel(demoUser.role)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="demo-user-group-label">Employer &amp; ops</p>
            <div className="demo-user-grid demo-user-grid-compact">
              {workspaceDemos.map((demoUser) => (
                <button
                  key={demoUser.email}
                  className="demo-user-card"
                  type="button"
                  title="Fill email and password for this account"
                  onClick={() => setForm({ email: demoUser.email, password: demoUser.password })}
                >
                  <strong className="demo-user-role">{demoShortName(demoUser.email)}</strong>
                  <span className="demo-user-hint">{demoRoleLabel(demoUser.role)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {error ? <Banner title="Could not continue" body={error} tone="error" /> : null}
        <div className="form-grid">
          <Field label="Email"><input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="username" /></Field>
          <Field label="Password"><input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" /></Field>
        </div>
        <Button
          onClick={async () => {
            try {
              setError('')
              await login({ email: form.email, password: form.password })
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Unexpected error')
            }
          }}
        >
          Sign in to Clearlane
        </Button>
      </div>
    </Section>
  )
}

function DiscoverPage({ user }: { user: SessionUser | null }) {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [activeDispute, setActiveDispute] = useState<DiscoverItem | null>(null)
  const [disputeSummary, setDisputeSummary] = useState('')
  const [disputeCategory, setDisputeCategory] = useState('wrong_explanation')

  const discovery = useQuery({
    queryKey: ['discover', query, location, remoteOnly, user?.id, user?.aiMode, user?.consentEmbeddings],
    queryFn: () => apiFetch<{ correlationId: string; items: DiscoverItem[] }>(`/discover/jobs?query=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}&remoteOnly=${remoteOnly}`),
  })
  const savedSearches = useQuery({ queryKey: ['saved-searches'], queryFn: () => apiFetch<SavedSearchRecord[]>('/me/saved-searches'), enabled: Boolean(user) })
  const saveSearch = useMutation({
    mutationFn: (label: string) => apiFetch<SavedSearchRecord>('/me/saved-searches', { method: 'POST', body: JSON.stringify({ label, query: { query, location, remoteOnly } }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['saved-searches'] }),
  })
  const createDispute = useMutation({
    mutationFn: () => apiFetch<DisputeRecord>('/disputes', { method: 'POST', body: JSON.stringify({ jobId: activeDispute?.jobId, retrievalRecordId: activeDispute?.retrievalRecordId, category: disputeCategory, summary: disputeSummary, context: { correlationId: activeDispute?.correlationId, why: activeDispute?.why.factors } }) }),
    onSuccess: () => {
      setActiveDispute(null)
      setDisputeSummary('')
      queryClient.invalidateQueries({ queryKey: ['my-disputes'] })
    },
  })

  return (
    <div className="stack-lg">
      <section className="discover-hero">
        <div>
          <p className="eyebrow">Candidate discovery</p>
          <h1>Card-first browse with visible Why.</h1>
          <p>Switch between personalized discovery and AI-off without losing the same job catalog.</p>
        </div>
        <div className="discover-controls">
          <input placeholder="Search roles, stacks, teams" value={query} onChange={(event) => setQuery(event.target.value)} />
          <input placeholder="Location" value={location} onChange={(event) => setLocation(event.target.value)} />
          <label className="checkbox-row"><input type="checkbox" checked={remoteOnly} onChange={(event) => setRemoteOnly(event.target.checked)} /> Remote only</label>
          {user ? <Button tone="secondary" onClick={() => saveSearch.mutate(`Search: ${query || 'All jobs'}`)}>Save search</Button> : null}
        </div>
      </section>

      {user ? (
        <div className="chip-row">
          <Chip tone={user.aiMode === 'ai_off' ? 'warning' : 'accent'}>{user.aiMode === 'ai_off' ? 'AI-off' : 'Personalized'}</Chip>
          <Chip tone="status">{user.consentEmbeddings ? 'Embeddings allowed' : 'Embeddings withheld'}</Chip>
          {savedSearches.data?.slice(0, 3).map((search) => <Chip key={search.id}>{search.label}</Chip>)}
        </div>
      ) : null}

      <div className="results-bar">
        <div>
          <p className="eyebrow">Live catalog</p>
          <h2>{discovery.data?.items.length ?? 0} roles in view</h2>
        </div>
        <p className="muted-copy">Organic fit stays separate from sponsored placement, even when a card is boosted.</p>
      </div>

      {!discovery.data?.items.length ? <EmptyState title="No jobs yet" body="Try a broader query or publish a few seeded roles from the employer workspace." /> : null}

      <div className="card-grid">
        {discovery.data?.items.map((item) => (
          <article key={item.retrievalRecordId} className="job-card">
            <div className="job-card-top">
              <div>
                <div className="chip-row">
                  <Chip tone={item.placement === 'sponsored' ? 'sponsored' : 'default'}>{item.placement === 'sponsored' ? 'Sponsored' : 'Organic'}</Chip>
                  {item.clusterId != null ? <Chip tone="accent">Cluster {item.clusterId}</Chip> : null}
                  {item.myApplicationStatus && item.myApplicationStatus !== 'not_applied' ? (
                    <Chip tone="status">{applicationStatusLabel(item.myApplicationStatus)}</Chip>
                  ) : null}
                </div>
                <h3>{item.title}</h3>
                <p className="muted-copy">{item.organization} · {item.location} · {formatMoneyRange(item.compensation.min, item.compensation.max)}</p>
              </div>
              <div className="score-pill">{Math.round(item.scores.organic * 100)} fit</div>
            </div>
            {item.capability.degradedTier !== 'full' ? <Banner title="Matching capability" body={item.capability.reasons.join(' ') || 'Clearlane is using reduced signal depth for this view.'} tone="warning" /> : null}
            <p>{item.summary}</p>
            <div className="chip-row">{item.skills.slice(0, 5).map((skill) => <Chip key={skill}>{skill}</Chip>)}</div>
            <details className="why-panel">
              <summary>Why am I seeing this?</summary>
              <ul>
                {item.why.factors.map((factor) => <li key={factor.label}><strong>{factor.label}:</strong> {factor.detail}</li>)}
              </ul>
              {item.why.narrative ? (
                <div className="why-narrative-block">
                  <div className="chip-row why-narrative-meta">
                    <Chip tone={item.why.narrative.kind === 'llm-assisted' ? 'accent' : 'default'}>
                      {item.why.narrative.kind === 'llm-assisted' ? 'Assist-generated' : 'Template summary'}
                    </Chip>
                  </div>
                  <p className="muted-copy"><strong>{item.why.narrative.label}:</strong> {item.why.narrative.detail}</p>
                </div>
              ) : null}
            </details>
            <Banner title={`Status: ${item.indexing.status}`} body={item.indexing.closureLine} tone={item.indexing.status === 'ready' ? 'success' : 'info'} />
            <div className="row-actions">
              <Link to={`/jobs/${item.jobId}`} className="hero-link hero-link-primary small-link">Open role</Link>
              {user ? <Button tone="ghost" onClick={() => setActiveDispute(item)}>Mismatch</Button> : null}
            </div>
          </article>
        ))}
      </div>

      {activeDispute ? (
        <div className="drawer-scrim" onClick={() => setActiveDispute(null)}>
          <div className="drawer-panel" onClick={(event) => event.stopPropagation()}>
            <p className="eyebrow">Mismatch intake</p>
            <h2>{activeDispute.title}</h2>
            <p>Name the disconnect first. Clearlane will preserve the surfaced signals and correlation id for ops review.</p>
            <Field label="Category"><select value={disputeCategory} onChange={(event) => setDisputeCategory(event.target.value)}><option value="wrong_explanation">Wrong explanation</option><option value="index_drift">Index drift</option><option value="fairness_concern">Fairness concern</option></select></Field>
            <Field label="What feels wrong?" hint={`Correlation: ${activeDispute.correlationId}`}><textarea rows={5} value={disputeSummary} onChange={(event) => setDisputeSummary(event.target.value)} /></Field>
            <div className="row-actions">
              <Button tone="secondary" onClick={() => setActiveDispute(null)}>Cancel</Button>
              <Button onClick={() => createDispute.mutate()} disabled={!disputeSummary.trim()}>Submit mismatch</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function JobDetailPage({ user }: { user: SessionUser | null }) {
  const { jobId } = useParams()
  const queryClient = useQueryClient()
  const [coverNote, setCoverNote] = useState('')
  const [showApply, setShowApply] = useState(false)
  const [showMismatch, setShowMismatch] = useState(false)
  const [mismatchSummary, setMismatchSummary] = useState('')
  const detail = useQuery({ queryKey: ['job-detail', jobId, user?.id, user?.aiMode], queryFn: () => apiFetch<DiscoverItem>(`/discover/jobs/${jobId}`), enabled: Boolean(jobId) })
  const applyMutation = useMutation({
    mutationFn: () => apiFetch<ApplicationRecord>('/applications', { method: 'POST', body: JSON.stringify({ jobId, coverNote, sourceLabel: detail.data?.placement || 'organic' }) }),
    onSuccess: () => {
      setShowApply(false)
      setCoverNote('')
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.invalidateQueries({ queryKey: ['job-detail', jobId] })
      queryClient.invalidateQueries({ queryKey: ['discover'] })
    },
  })
  const disputeMutation = useMutation({ mutationFn: () => apiFetch<DisputeRecord>('/disputes', { method: 'POST', body: JSON.stringify({ jobId, retrievalRecordId: detail.data?.retrievalRecordId, category: 'wrong_explanation', summary: mismatchSummary, context: { correlationId: detail.data?.correlationId, why: detail.data?.why.factors } }) }), onSuccess: () => { setShowMismatch(false); setMismatchSummary('') } })

  if (!detail.data) {
    return <div className="loading-card">Loading role…</div>
  }

  return (
    <div className="stack-lg detail-layout">
      <section className="hero-panel compact-panel">
        <div>
          <div className="chip-row">
            <Chip tone={detail.data.placement === 'sponsored' ? 'sponsored' : 'default'}>{detail.data.placement === 'sponsored' ? 'Sponsored' : 'Organic'}</Chip>
            {detail.data.clusterId != null ? <Chip tone="accent">Cluster {detail.data.clusterId}</Chip> : null}
            {detail.data.myApplicationStatus ? <Chip tone="status">{applicationStatusLabel(detail.data.myApplicationStatus)}</Chip> : null}
          </div>
          <h1>{detail.data.title}</h1>
          <p className="hero-copy">{detail.data.organization} · {detail.data.location} · {formatMoneyRange(detail.data.compensation.min, detail.data.compensation.max)}</p>
        </div>
        <div className="hero-stat-grid">
          <MetricCard label="Blended fit" value={`${Math.round(detail.data.scores.organic * 100)}%`} />
          <MetricCard label="Deterministic" value={`${Math.round((detail.data.scores.deterministicOrganic ?? detail.data.scores.organic) * 100)}%`} />
          <MetricCard label="AI fit" value={detail.data.scores.llmFit != null ? `${Math.round(detail.data.scores.llmFit * 100)}%` : '—'} />
        </div>
      </section>

      {detail.data.capability.degradedTier !== 'full' ? <Banner title="Matching capability" body={detail.data.capability.reasons.join(' ') || 'Clearlane is using reduced signal depth for this view.'} tone="warning" /> : null}
      <Banner title={`Status: ${detail.data.indexing.status}`} body={detail.data.indexing.closureLine} tone={detail.data.indexing.status === 'ready' ? 'success' : 'info'} />

      <div className="grid-two detail-grid">
        <Section title="What the role asks for" eyebrow="Structured snapshot">
          <p>{detail.data.summary}</p>
          <div className="chip-row">{detail.data.skills.map((skill) => <Chip key={skill}>{skill}</Chip>)}</div>
          <ul>
            <li>Employment type: {detail.data.employmentType}</li>
          </ul>
        </Section>

        <Section title="Why Clearlane surfaced this role" eyebrow="Progressive disclosure">
          <ul>
            {detail.data.why.factors.map((factor) => <li key={factor.label}><strong>{factor.label}:</strong> {factor.detail}</li>)}
          </ul>
          {detail.data.why.narrative ? (
            <div className="why-narrative-block">
              <div className="chip-row why-narrative-meta">
                <Chip tone={detail.data.why.narrative.kind === 'llm-assisted' ? 'accent' : 'default'}>
                  {detail.data.why.narrative.kind === 'llm-assisted' ? 'Assist-generated' : 'Template summary'}
                </Chip>
              </div>
              <Banner title={detail.data.why.narrative.label} body={detail.data.why.narrative.detail} tone="info" />
            </div>
          ) : null}
          <div className="row-actions">
            <Button tone="secondary" onClick={() => setShowMismatch(true)}>This Why feels wrong</Button>
          </div>
        </Section>
      </div>

      {showMismatch ? (
        <Section title="Mismatch intake" eyebrow="Human review path">
          <Field label="What disconnect should ops inspect?"><textarea rows={5} value={mismatchSummary} onChange={(event) => setMismatchSummary(event.target.value)} /></Field>
          <div className="row-actions"><Button tone="secondary" onClick={() => setShowMismatch(false)}>Close</Button><Button onClick={() => disputeMutation.mutate()} disabled={!mismatchSummary.trim()}>Submit mismatch</Button></div>
        </Section>
      ) : null}

      {user?.role === 'candidate' ? (
        <div className="apply-dock">
          <div>
            <strong>Apply</strong>
            <small>Primary action stays reachable while Why stays visible.</small>
          </div>
          <Button onClick={() => setShowApply((current) => !current)}>{showApply ? 'Hide apply' : 'Open apply'}</Button>
        </div>
      ) : null}

      {showApply ? (
        <Section title="Application" eyebrow="Candidate action">
          <Field label="Short note to the employer"><textarea rows={5} value={coverNote} onChange={(event) => setCoverNote(event.target.value)} /></Field>
          <div className="row-actions"><Button tone="secondary" onClick={() => setShowApply(false)}>Cancel</Button><Button onClick={() => applyMutation.mutate()}>Submit application</Button></div>
        </Section>
      ) : null}
    </div>
  )
}

function ApplicationsPage() {
  const applications = useQuery({ queryKey: ['applications'], queryFn: () => apiFetch<ApplicationRecord[]>('/applications/me') })
  const queryClient = useQueryClient()
  const withdrawMutation = useMutation({ mutationFn: (applicationId: string) => apiFetch<ApplicationRecord>(`/applications/${applicationId}/withdraw`, { method: 'POST', body: '{}' }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applications'] }) })

  return (
    <Section title="Your applications" eyebrow="Candidate timeline">
      {!applications.data?.length ? <EmptyState title="No applications yet" body="Open a role from Discover and submit your first application." /> : null}
      <div className="stack-md">
        {applications.data?.map((application) => (
          <article key={application.id} className="list-card">
            <div>
              <h3>{application.job?.title}</h3>
              <p className="muted-copy">{application.job?.organization} · submitted {formatDate(application.createdAt)}</p>
            </div>
            <div className="row-actions">
              <Chip tone={application.status === 'withdrawn' ? 'warning' : 'status'}>{applicationStatusLabel(application.status)}</Chip>
              {application.status === 'submitted' ? <Button tone="secondary" onClick={() => withdrawMutation.mutate(application.id)}>Withdraw</Button> : null}
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
}

function EmployerWorkspace() {
  const { jobId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [prompt, setPrompt] = useState('We need a senior contract engineer to own discovery UX, why panels, and trust-sensitive backend APIs for a freelance marketplace.')
  const [form, setForm] = useState<JobForm>(emptyJobForm())
  const [jobAssistMeta, setJobAssistMeta] = useState<AssistPayload | null>(null)

  const jobs = useQuery({ queryKey: ['employer-jobs'], queryFn: () => apiFetch<JobRecord[]>('/jobs/me') })
  const selectedJob = useQuery({ queryKey: ['job-record', jobId], queryFn: () => apiFetch<JobRecord>(`/jobs/${jobId}`), enabled: Boolean(jobId) })
  const applications = useQuery({ queryKey: ['job-applications', jobId], queryFn: () => apiFetch<ApplicationRecord[]>(`/jobs/${jobId}/applications`), enabled: Boolean(jobId) })
  const [applicantSort, setApplicantSort] = useState<'deterministic' | 'ai'>('deterministic')
  const [minAiFit, setMinAiFit] = useState(0)
  const sortedApplicants = useMemo(() => {
    const list = [...(applications.data ?? [])]
    const filtered = minAiFit > 0 ? list.filter((a) => (a.aiFitScore ?? 0) >= minAiFit) : list
    if (applicantSort === 'ai') {
      return [...filtered].sort((a, b) => (b.aiFitScore ?? -1) - (a.aiFitScore ?? -1))
    }
    return [...filtered].sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0))
  }, [applications.data, applicantSort, minAiFit])
  const applicationStatusMutation = useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: string; status: string }) =>
      apiFetch<ApplicationRecord>(`/jobs/${jobId}/applications/${applicationId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['job-applications', jobId] }),
  })
  const assistMutation = useMutation({
    mutationFn: () => apiFetch<AssistPayload>('/jobs/assist/structure', { method: 'POST', body: JSON.stringify({ prompt }) }),
    onSuccess: (data) => {
      setJobAssistMeta(data)
      setForm({
        title: String(data.title || ''),
        summary: String(data.summary || ''),
        location: String(data.location || 'Remote'),
        remote: Boolean(data.remote),
        employmentType: String(data.employmentType || 'Contract'),
        compensationMin: Number(data.compensationMin ?? 80),
        compensationMax: Number(data.compensationMax ?? 120),
        skills: Array.isArray(data.skills) ? data.skills.join(', ') : '',
        responsibilities: Array.isArray(data.responsibilities) ? data.responsibilities.join('\n') : '',
        requirements: Array.isArray(data.requirements) ? data.requirements.join('\n') : '',
        placementType: String(data.placementType || 'organic'),
      })
    },
  })
  const createMutation = useMutation({ mutationFn: () => apiFetch<JobRecord>('/jobs', { method: 'POST', body: JSON.stringify(toJobPayload(form)) }), onSuccess: (job) => { queryClient.invalidateQueries({ queryKey: ['employer-jobs'] }); navigate(`/employer/jobs/${job.id}`) } })
  const updateMutation = useMutation({ mutationFn: () => apiFetch<JobRecord>(`/jobs/${jobId}`, { method: 'PUT', body: JSON.stringify(toJobPayload(form)) }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['employer-jobs'] }); queryClient.invalidateQueries({ queryKey: ['job-record', jobId] }) } })
  const publishMutation = useMutation({ mutationFn: () => apiFetch<JobRecord>(`/jobs/${jobId}/publish`, { method: 'POST', body: '{}' }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['employer-jobs'] }); queryClient.invalidateQueries({ queryKey: ['job-record', jobId] }) } })
  const retryMutation = useMutation({ mutationFn: () => apiFetch<JobRecord>(`/jobs/${jobId}/retry-index`, { method: 'POST', body: '{}' }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['employer-jobs'] }); queryClient.invalidateQueries({ queryKey: ['job-record', jobId] }) } })

  useEffect(() => {
    setJobAssistMeta(null)
  }, [jobId])

  useEffect(() => {
    if (!selectedJob.data) return
    setForm({
      title: selectedJob.data.title,
      summary: selectedJob.data.summary,
      location: selectedJob.data.location,
      remote: selectedJob.data.remote,
      employmentType: selectedJob.data.employmentType,
      compensationMin: selectedJob.data.compensation.min,
      compensationMax: selectedJob.data.compensation.max,
      skills: selectedJob.data.skills.join(', '),
      responsibilities: selectedJob.data.responsibilities.join('\n'),
      requirements: selectedJob.data.requirements.join('\n'),
      placementType: selectedJob.data.placement,
    })
  }, [selectedJob.data])

  return (
    <div className="grid-employer">
      <Section title="Job inventory" eyebrow="Employer" action={<Button tone="secondary" onClick={() => { setForm(emptyJobForm()); navigate('/employer/jobs') }}>New draft</Button>}>
        <div className="stack-sm">
          {jobs.data?.map((job) => (
            <Link key={job.id} to={`/employer/jobs/${job.id}`} className={cx('workspace-row', jobId === job.id && 'workspace-row-active')}>
              <div>
                <strong>{job.title}</strong>
                <p>{job.indexing.closureLine}</p>
              </div>
              <div className="chip-row"><Chip tone={job.placement === 'sponsored' ? 'sponsored' : 'default'}>{job.placement}</Chip><Chip tone="status">{job.indexing.status}</Chip></div>
            </Link>
          ))}
        </div>
      </Section>

      <div className="stack-lg">
        <Section title="NL to structured composer" eyebrow="Editable draft">
          <Field label="Describe the role in plain language"><textarea rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} /></Field>
          <div className="row-actions"><Button tone="secondary" onClick={() => assistMutation.mutate()}>Generate structured draft</Button></div>
          {jobAssistMeta ? (
            <AiResponsePanel
              eyebrow="Job drafting assist"
              title="How to tighten this post"
              coachingSummary={String(jobAssistMeta.coachingSummary ?? '')}
              recommendations={Array.isArray(jobAssistMeta.recommendations) ? jobAssistMeta.recommendations.map(String) : []}
              usedLiveLlm={Boolean(jobAssistMeta.usedLiveLlm)}
              model={jobAssistMeta.model != null ? String(jobAssistMeta.model) : null}
            />
          ) : null}
          <div className="form-grid form-grid-wide">
            <Field label="Title"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
            <Field label="Employment type"><input value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })} /></Field>
            <Field label="Placement"><select value={form.placementType} onChange={(event) => setForm({ ...form, placementType: event.target.value })}><option value="organic">Organic</option><option value="sponsored">Sponsored</option></select></Field>
            <Field label="Budget min"><input type="number" value={form.compensationMin} onChange={(event) => setForm({ ...form, compensationMin: Number(event.target.value) })} /></Field>
            <Field label="Budget max"><input type="number" value={form.compensationMax} onChange={(event) => setForm({ ...form, compensationMax: Number(event.target.value) })} /></Field>
            <Field label="Summary"><textarea rows={5} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} /></Field>
            <Field label="Skills (comma separated)"><textarea rows={3} value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} /></Field>
            <Field label="Responsibilities (one per line)"><textarea rows={4} value={form.responsibilities} onChange={(event) => setForm({ ...form, responsibilities: event.target.value })} /></Field>
            <Field label="Requirements (one per line)"><textarea rows={4} value={form.requirements} onChange={(event) => setForm({ ...form, requirements: event.target.value })} /></Field>
            <label className="checkbox-row"><input type="checkbox" checked={form.remote} onChange={(event) => setForm({ ...form, remote: event.target.checked })} /> Remote-friendly</label>
          </div>
          <div className="row-actions">
            {jobId ? <Button tone="secondary" onClick={() => updateMutation.mutate()}>Save changes</Button> : <Button tone="secondary" onClick={() => createMutation.mutate()}>Create draft</Button>}
            {jobId ? <Button onClick={() => publishMutation.mutate()}>Publish and queue indexing</Button> : null}
            {jobId ? <Button tone="ghost" onClick={() => retryMutation.mutate()}>Retry indexing</Button> : null}
          </div>
        </Section>

        {selectedJob.data ? (
          <Section title="Indexing truth" eyebrow="Version-aware status">
            <div className="hero-stat-grid">
              <MetricCard label="Current version" value={`v${selectedJob.data.indexing.currentVersion}`} />
              <MetricCard label="Match version" value={selectedJob.data.indexing.matchVersion ? `v${selectedJob.data.indexing.matchVersion}` : 'Not live'} />
              <MetricCard label="Status" value={selectedJob.data.indexing.status} />
            </div>
            <Banner title={`Status: ${selectedJob.data.indexing.status}`} body={selectedJob.data.indexing.closureLine} tone={selectedJob.data.indexing.status === 'ready' ? 'success' : 'info'} />
            <ul>
              {selectedJob.data.versions.map((version) => <li key={version.id}>v{version.versionNumber} · {version.status} · queued {formatDate(version.queuedAt)} · indexed {formatDate(version.indexedAt)}</li>)}
            </ul>
          </Section>
        ) : null}

        {jobId ? (
          <Section title="Applicants" eyebrow="Deterministic fit + AI assist (display only)">
            {!applications.data?.length ? <EmptyState title="No applicants yet" body="Once a candidate applies, their snapshot lands here with source labeling." /> : null}
            {applications.data?.length ? (
              <div className="form-grid form-grid-wide" style={{ marginBottom: '1rem' }}>
                <Field label="Sort by">
                  <select value={applicantSort} onChange={(event) => setApplicantSort(event.target.value as 'deterministic' | 'ai')}>
                    <option value="deterministic">Deterministic ranker</option>
                    <option value="ai">AI assist score</option>
                  </select>
                </Field>
                <Field label="Min AI fit (0–1)">
                  <input type="number" step="0.05" min={0} max={1} value={minAiFit} onChange={(event) => setMinAiFit(Number(event.target.value))} />
                </Field>
              </div>
            ) : null}
            <div className="stack-sm">
              {sortedApplicants.map((application) => (
                <div key={application.id} className="list-card applicant-row">
                  <div>
                    <strong>{application.candidate?.fullName}</strong>
                    <p>{application.candidate?.headline || 'Candidate profile pending headline'}</p>
                    {application.fitFactors?.length ? (
                      <p className="muted-copy">{application.fitFactors.slice(0, 2).join(' · ')}</p>
                    ) : null}
                    {application.aiFitRationale ? <p className="muted-copy"><em>{application.aiFitRationale}</em></p> : null}
                    <div className="chip-row">{application.candidate?.skills.slice(0, 4).map((skill) => <Chip key={skill}>{skill}</Chip>)}</div>
                  </div>
                  <div className="row-actions" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                    {application.fitScore != null ? (
                      <Chip tone="accent">Ranker {Math.round(application.fitScore * 100)}%</Chip>
                    ) : null}
                    {application.aiFitScore != null ? (
                      <Chip tone="accent">AI {Math.round(application.aiFitScore * 100)}%</Chip>
                    ) : null}
                    <Chip tone={application.sourceLabel === 'sponsored' ? 'sponsored' : 'default'}>{application.sourceLabel}</Chip>
                    <Chip tone="status">{applicationStatusLabel(application.status)}</Chip>
                    {application.status === 'submitted' ? (
                      <>
                        <Button tone="secondary" onClick={() => applicationStatusMutation.mutate({ applicationId: application.id, status: 'accepted' })}>Accept</Button>
                        <Button tone="ghost" onClick={() => applicationStatusMutation.mutate({ applicationId: application.id, status: 'denied' })}>Deny</Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        ) : null}
      </div>
    </div>
  )
}

function OpsPage() {
  const queryClient = useQueryClient()
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null)
  const dashboard = useQuery({ queryKey: ['ops-dashboard'], queryFn: () => apiFetch<OpsDashboard>('/ops/dashboard') })
  const disputes = useQuery({ queryKey: ['ops-disputes'], queryFn: () => apiFetch<DisputeRecord[]>('/ops/disputes') })
  const config = useQuery({ queryKey: ['ops-config'], queryFn: () => apiFetch<ConfigRecord>('/ops/config') })
  const [configDraft, setConfigDraft] = useState<ConfigRecord | null>(null)
  const lineage = useQuery({ queryKey: ['ops-lineage', selectedDispute?.correlationId], queryFn: () => apiFetch<Array<Record<string, unknown>>>(`/ops/lineage/${selectedDispute?.correlationId}`), enabled: Boolean(selectedDispute?.correlationId) })
  const updateDispute = useMutation({ mutationFn: ({ disputeId, status }: { disputeId: string; status: string }) => apiFetch<DisputeRecord>(`/ops/disputes/${disputeId}`, { method: 'PATCH', body: JSON.stringify({ status }) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ops-disputes'] }) })
  const updateConfig = useMutation({ mutationFn: () => apiFetch<ConfigRecord>('/ops/config', { method: 'PATCH', body: JSON.stringify(configDraft) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ops-config'] }) })

  useEffect(() => {
    if (config.data) {
      setConfigDraft({
        ...config.data,
        llmFitWeight: config.data.llmFitWeight ?? 0.2,
      })
    }
  }, [config.data])

  return (
    <div className="grid-two ops-grid">
      <div className="stack-lg">
        <Section title="Trust queue" eyebrow="Ops">
          <div className="hero-stat-grid">
            {dashboard.data?.statusCards.map((card) => <MetricCard key={card.label} label={card.label} value={card.value} />)}
          </div>
          <div className="stack-sm">
            {disputes.data?.map((dispute) => (
              <button key={dispute.id} className={cx('workspace-row', selectedDispute?.id === dispute.id && 'workspace-row-active')} onClick={() => setSelectedDispute(dispute)}>
                <div>
                  <strong>{dispute.category}</strong>
                  <p>{dispute.summary}</p>
                </div>
                <Chip tone={dispute.status === 'resolved' ? 'success' : dispute.status === 'escalated' ? 'warning' : 'status'}>{dispute.status}</Chip>
              </button>
            ))}
          </div>
        </Section>

        {configDraft ? (
          <Section title="Matching config" eyebrow="Audit-backed tunables">
            <div className="form-grid">
              <Field label="Lexical weight"><input type="number" step="0.05" value={configDraft.lexicalWeight} onChange={(event) => setConfigDraft({ ...configDraft, lexicalWeight: Number(event.target.value) })} /></Field>
              <Field label="Semantic weight"><input type="number" step="0.05" value={configDraft.semanticWeight} onChange={(event) => setConfigDraft({ ...configDraft, semanticWeight: Number(event.target.value) })} /></Field>
              <Field label="Structured weight"><input type="number" step="0.05" value={configDraft.structuredWeight} onChange={(event) => setConfigDraft({ ...configDraft, structuredWeight: Number(event.target.value) })} /></Field>
              <Field label="LLM fit blend weight"><input type="number" step="0.05" min={0} max={1} value={configDraft.llmFitWeight} onChange={(event) => setConfigDraft({ ...configDraft, llmFitWeight: Number(event.target.value) })} /></Field>
              <Field label="Explanation mode"><select value={configDraft.explanationMode} onChange={(event) => setConfigDraft({ ...configDraft, explanationMode: event.target.value })}><option value="grounded">Grounded + narrative</option><option value="grounded_only">Grounded only</option></select></Field>
              <label className="checkbox-row"><input type="checkbox" checked={configDraft.denseEnabled} onChange={(event) => setConfigDraft({ ...configDraft, denseEnabled: event.target.checked })} /> Dense similarity enabled</label>
            </div>
            <Button onClick={() => updateConfig.mutate()}>Save config</Button>
          </Section>
        ) : null}
      </div>

      <div className="stack-lg">
        {selectedDispute ? (
          <Section title="Evidence packet" eyebrow={`Correlation ${selectedDispute.correlationId}`} action={<div className="row-actions"><Button tone="ghost" onClick={() => updateDispute.mutate({ disputeId: selectedDispute.id, status: 'reviewing' })}>Mark reviewing</Button><Button tone="secondary" onClick={() => updateDispute.mutate({ disputeId: selectedDispute.id, status: 'resolved' })}>Resolve</Button></div>}>
            <Banner title={`Dispute: ${selectedDispute.category}`} body={selectedDispute.summary} tone="warning" />
            <pre className="code-block">{JSON.stringify(selectedDispute.context, null, 2)}</pre>
            <h3>Lineage</h3>
            <pre className="code-block">{JSON.stringify(lineage.data || [], null, 2)}</pre>
          </Section>
        ) : (
          <EmptyState title="Select a dispute" body="Choose a queue item to inspect correlation-friendly lineage and act on the case." />
        )}
      </div>
    </div>
  )
}

function SettingsPage() {
  const { user, refresh } = useAuth()
  const queryClient = useQueryClient()
  const [profile, setProfile] = useState(user?.profile)
  const [aiMode, setAiMode] = useState(user?.aiMode || 'personalized')
  const [consentEmbeddings, setConsentEmbeddings] = useState(user?.consentEmbeddings ?? true)
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: () => apiFetch<NotificationRecord[]>('/me/notifications') })
  const savedSearches = useQuery({ queryKey: ['saved-searches'], queryFn: () => apiFetch<SavedSearchRecord[]>('/me/saved-searches') })
  const [assistSource, setAssistSource] = useState(user?.profile.resumeText || '')
  const [assistResult, setAssistResult] = useState<AssistPayload | null>(null)
  const [draftPrompt, setDraftPrompt] = useState('')
  const [orgAssistPrompt, setOrgAssistPrompt] = useState('')
  const [orgDraft, setOrgDraft] = useState({ summary: '', industry: '', location: 'Remote' })
  const [orgAssistResult, setOrgAssistResult] = useState<AssistPayload | null>(null)
  const saveProfile = useMutation({ mutationFn: () => apiFetch('/me/profile', { method: 'PUT', body: JSON.stringify(profile) }), onSuccess: async () => { await refresh(); queryClient.invalidateQueries({ queryKey: ['session'] }) } })
  const saveAi = useMutation({ mutationFn: () => apiFetch('/me/settings/ai-mode', { method: 'PUT', body: JSON.stringify({ aiMode, consentEmbeddings }) }), onSuccess: async () => refresh() })
  const refine = useMutation({ mutationFn: () => apiFetch<AssistPayload>('/assist/profile-refine', { method: 'POST', body: JSON.stringify({ profileText: assistSource }) }), onSuccess: (data) => setAssistResult(data) })
  const draftFromPrompt = useMutation({
    mutationFn: () => apiFetch<AssistPayload>('/assist/profile-draft', { method: 'POST', body: JSON.stringify({ prompt: draftPrompt }) }),
    onSuccess: (data) => {
      setAssistResult(data)
      setProfile((current) => {
        if (!current) return current
        const next = { ...current }
        if (typeof data.headline === 'string' && data.headline.trim()) next.headline = data.headline
        if (typeof data.summary === 'string' && data.summary.trim()) next.summary = data.summary
        if (Array.isArray(data.skills) && data.skills.length) next.skills = data.skills.map(String)
        if (Array.isArray(data.preferredRoles) && data.preferredRoles.length) next.preferredRoles = data.preferredRoles.map(String)
        if (typeof data.resumeText === 'string' && data.resumeText.trim()) {
          next.resumeText = data.resumeText
          setAssistSource(data.resumeText)
        }
        if (typeof data.rateMin === 'number') next.rateMin = data.rateMin
        if (typeof data.rateMax === 'number') next.rateMax = data.rateMax
        return next
      })
    },
  })
  const orgAssistMut = useMutation({
    mutationFn: () => apiFetch<AssistPayload>('/assist/organization-profile', { method: 'POST', body: JSON.stringify({ prompt: orgAssistPrompt }) }),
    onSuccess: (data) => {
      setOrgAssistResult(data)
      setOrgDraft((o) => ({
        ...o,
        summary: typeof data.summary === 'string' ? data.summary : o.summary,
        industry: typeof data.industry === 'string' ? data.industry : o.industry,
      }))
    },
  })
  const saveOrg = useMutation({
    mutationFn: () => apiFetch('/me/organization', { method: 'PUT', body: JSON.stringify(orgDraft) }),
    onSuccess: async () => {
      await refresh()
      queryClient.invalidateQueries({ queryKey: ['session'] })
    },
  })
  const exportSummary = useMutation({ mutationFn: () => apiFetch<Record<string, unknown>>('/me/export', { method: 'GET' }) })

  useEffect(() => {
    setProfile(user?.profile)
    setAiMode(user?.aiMode || 'personalized')
    setConsentEmbeddings(user?.consentEmbeddings ?? true)
    if (user?.organization) {
      setOrgDraft({
        summary: user.organization.summary,
        industry: user.organization.industry,
        location: user.organization.location,
      })
    }
  }, [user])

  if (!profile) {
    return <div className="loading-card">Loading settings…</div>
  }

  const showCandidateProfile = user?.role === 'candidate'
  const showOrgProfile = Boolean(user?.organization && (user?.role === 'employer' || user?.role === 'operator'))

  return (
    <div className="stack-lg">
      {showOrgProfile ? (
        <Section title="Organization profile" eyebrow="Employer-facing story">
          <Field label="Public summary"><textarea rows={4} value={orgDraft.summary} onChange={(event) => setOrgDraft({ ...orgDraft, summary: event.target.value })} /></Field>
          <div className="form-grid">
            <Field label="Industry"><input value={orgDraft.industry} onChange={(event) => setOrgDraft({ ...orgDraft, industry: event.target.value })} /></Field>
            <Field label="Location"><input value={orgDraft.location} onChange={(event) => setOrgDraft({ ...orgDraft, location: event.target.value })} /></Field>
          </div>
          <Field label="Notes for assist (optional)"><textarea rows={3} value={orgAssistPrompt} onChange={(event) => setOrgAssistPrompt(event.target.value)} placeholder="Who you hire, stacks, engagement style…" /></Field>
          <div className="row-actions">
            <Button tone="secondary" onClick={() => orgAssistMut.mutate()} disabled={!orgAssistPrompt.trim()}>Draft with assist</Button>
            <Button onClick={() => saveOrg.mutate()}>Save organization</Button>
          </div>
          {orgAssistResult ? (
            <AiResponsePanel
              eyebrow="Organization assist"
              title="How this reads to candidates"
              coachingSummary={String(orgAssistResult.coachingSummary ?? '')}
              recommendations={Array.isArray(orgAssistResult.recommendations) ? orgAssistResult.recommendations.map(String) : []}
              usedLiveLlm={Boolean(orgAssistResult.usedLiveLlm)}
              model={orgAssistResult.model != null ? String(orgAssistResult.model) : null}
            >
              {typeof orgAssistResult.hiringFocus === 'string' ? <p className="muted-copy"><strong>Hiring focus:</strong> {orgAssistResult.hiringFocus}</p> : null}
            </AiResponsePanel>
          ) : null}
        </Section>
      ) : null}

      <div className="grid-two">
        {showCandidateProfile ? (
          <Section title="Profile" eyebrow="Candidate-facing signals">
            <Field label="Describe yourself (plain language)"><textarea rows={3} value={draftPrompt} onChange={(event) => setDraftPrompt(event.target.value)} placeholder="Stacks, domains, how you like to work on contracts…" /></Field>
            <div className="row-actions">
              <Button tone="secondary" onClick={() => draftFromPrompt.mutate()} disabled={!draftPrompt.trim()}>Generate profile draft</Button>
            </div>
            <div className="form-grid form-grid-wide">
              <Field label="Headline"><input value={profile.headline} onChange={(event) => setProfile({ ...profile, headline: event.target.value })} /></Field>
              <Field label="Location"><input value={profile.location} onChange={(event) => setProfile({ ...profile, location: event.target.value })} /></Field>
              <Field label="Rate min ($/hr)"><input type="number" value={profile.rateMin} onChange={(event) => setProfile({ ...profile, rateMin: Number(event.target.value) })} /></Field>
              <Field label="Rate max ($/hr)"><input type="number" value={profile.rateMax} onChange={(event) => setProfile({ ...profile, rateMax: Number(event.target.value) })} /></Field>
              <Field label="Summary"><textarea rows={5} value={profile.summary} onChange={(event) => setProfile({ ...profile, summary: event.target.value })} /></Field>
              <Field label="Skills (comma separated)"><textarea rows={3} value={profile.skills.join(', ')} onChange={(event) => setProfile({ ...profile, skills: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} /></Field>
              <Field label="Preferred roles (comma separated)"><textarea rows={3} value={profile.preferredRoles.join(', ')} onChange={(event) => setProfile({ ...profile, preferredRoles: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} /></Field>
              <Field label="Resume text"><textarea rows={4} value={profile.resumeText} onChange={(event) => { setProfile({ ...profile, resumeText: event.target.value }); setAssistSource(event.target.value) }} /></Field>
            </div>
            <div className="row-actions"><Button tone="secondary" onClick={() => refine.mutate()}>Refine with assist</Button><Button onClick={() => saveProfile.mutate()}>Save profile</Button></div>
          {assistResult ? (
            <>
              <AiResponsePanel
                eyebrow="Profile assist"
                title="Suggested direction"
                coachingSummary={String(assistResult.coachingSummary ?? '')}
                recommendations={Array.isArray(assistResult.recommendations) ? assistResult.recommendations.map(String) : []}
                usedLiveLlm={Boolean(assistResult.usedLiveLlm)}
                model={assistResult.model != null ? String(assistResult.model) : null}
              >
                {assistResult.headline || assistResult.summary ? (
                  <div className="stack-sm" style={{ marginBottom: 12 }}>
                    {assistResult.headline ? <p><strong>Draft headline:</strong> {String(assistResult.headline)}</p> : null}
                    {assistResult.summary ? <p><strong>Draft summary:</strong> {String(assistResult.summary)}</p> : null}
                    {Array.isArray(assistResult.suggestedBullets) && assistResult.suggestedBullets.length ? (
                      <div>
                        <strong>Suggested bullets</strong>
                        <ul className="ai-response-list">
                          {assistResult.suggestedBullets.map((b) => (
                            <li key={String(b)}>{String(b)}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {assistResult.visibilityNote ? <p className="muted-copy">{String(assistResult.visibilityNote)}</p> : null}
                  </div>
                ) : null}
              </AiResponsePanel>
              <details className="assist-raw-details">
                <summary>Raw structured JSON</summary>
                <pre className="code-block">{JSON.stringify(assistResult, null, 2)}</pre>
              </details>
            </>
          ) : null}
          </Section>
        ) : (
          <Section title="Account lane" eyebrow={user?.role === 'employer' ? 'Employer' : 'Operator'}>
            <p className="muted-copy">Organization copy lives above when you have a company seat. Post roles and run NL → structured drafting under <strong>Employer</strong>. Operators tune retrieval under <strong>Ops</strong>.</p>
          </Section>
        )}

        <Section title="AI mode and visibility" eyebrow="Control plane">
          <div className="stack-sm">
            <label className="checkbox-row"><input type="radio" checked={aiMode === 'personalized'} onChange={() => setAiMode('personalized')} /> Personalized discovery</label>
            <label className="checkbox-row"><input type="radio" checked={aiMode === 'ai_off'} onChange={() => setAiMode('ai_off')} /> AI-off directory mode</label>
            <label className="checkbox-row"><input type="checkbox" checked={consentEmbeddings} onChange={(event) => setConsentEmbeddings(event.target.checked)} /> Allow Clearlane to use my materials for personalized matching</label>
            <Button onClick={() => saveAi.mutate()}>Save AI settings</Button>
            <Button tone="secondary" onClick={() => exportSummary.mutate()}>Export account summary</Button>
            {exportSummary.data ? <pre className="code-block">{JSON.stringify(exportSummary.data, null, 2)}</pre> : null}
          </div>
        </Section>
      </div>

      <div className="grid-two">
        <Section title="Notifications" eyebrow="State changes">
          <div className="stack-sm">
            {notifications.data?.map((notification) => <div key={notification.id} className="list-card"><div><strong>{notification.title}</strong><p>{notification.body}</p></div><small>{formatDate(notification.createdAt)}</small></div>)}
          </div>
        </Section>
        <Section title="Saved searches" eyebrow="Candidate tooling">
          {!savedSearches.data?.length ? <EmptyState title="No saved searches yet" body="Save a discovery query from the Discover page to keep it here." /> : null}
          <div className="stack-sm">
            {savedSearches.data?.map((item) => <div key={item.id} className="list-card"><div><strong>{item.label}</strong><p>{formatSavedSearchQuery(item.query)}</p></div><small>{formatDate(item.createdAt)}</small></div>)}
          </div>
        </Section>
      </div>
    </div>
  )
}

function HelpPage() {
  return (
    <div className="stack-lg help-page">
      <section className="hero-panel compact-panel help-hero">
        <div>
          <p className="eyebrow">Using Clearlane</p>
          <h1>How Clearlane works</h1>
          <p className="hero-copy">
            Trust-first freelance marketplace: cosine-aware hybrid retrieval, embedding clusters for discovery breadth, grounded factor lists, assist-generated “why” copy when OpenAI is configured,
            application statuses (not applied / applied / denied / accepted), employer-side AI applicant scoring for sorting only, versioned jobs, disputes, and evaluation billing.
          </p>
        </div>
      </section>

      <div className="help-columns">
        <Section title="Sign-in & roles" eyebrow="Start here">
          <ul className="help-list">
            <li><strong>Home sign-in</strong> — Quick-fill cards cover candidates (Jordan, Alex, Sam), employer Morgan, and operator Riley. Default seeded password is <code className="help-code">demo1234</code> unless overridden in API env.</li>
            <li><strong>Extra fixture users</strong> — Taylor and Casey are seeded candidates; Dana, Chris, and Jamie are employers at other orgs (see README). Use manual email entry to sign in as them.</li>
            <li><strong>Candidate</strong> — Discover, apply, file mismatches, tune profile and AI mode in Settings.</li>
            <li><strong>Employer</strong> — NL → structured job drafts, publish/indexing, applicants with deterministic + AI assist scores (sort/filter only), accept/deny workflow.</li>
            <li><strong>Operator</strong> — Dispute queue, lineage, matching config weights.</li>
          </ul>
        </Section>

        <Section title="Matching & Why" eyebrow="Transparency">
          <ul className="help-list">
            <li><strong>Organic vs sponsored</strong> — Placement labels stay visible; sponsored does not become organic in the data model.</li>
            <li><strong>Grounded factors</strong> — Skill overlap, token neighbors from the query, location/rate structure, plus cosine similarity on OpenAI embeddings when <code className="help-code">OPENAI_API_KEY</code> is set.</li>
            <li><strong>Clusters</strong> — Ready job versions are grouped with KMeans on embeddings so discovery can interleave similar roles without collapsing to one niche.</li>
            <li><strong>LLM fit blend</strong> — For personalized candidates, a batched assist score can blend into the displayed organic score (operator tunable <code className="help-code">llmFitWeight</code>).</li>
            <li><strong>Assist summary</strong> — With <code className="help-code">OPENAI_API_KEY</code> on the API, the interpretive paragraph under “Why am I seeing this?” is generated in batch from grounded facts; otherwise a template summary.</li>
            <li><strong>Vector backend</strong> — <code className="help-code">VECTOR_BACKEND</code> selects the adapter name; dense vectors are computed with <code className="help-code">OPENAI_EMBEDDING_MODEL</code> (default <code className="help-code">text-embedding-3-small</code>) when a key is present.</li>
          </ul>
        </Section>

        <Section title="AI assist" eyebrow="Assist, not decide">
          <ul className="help-list">
            <li><strong>Employer jobs</strong> — Employer → NL composer → Generate structured draft (same assist as before).</li>
            <li><strong>Candidate profile</strong> — Settings → describe yourself → Generate profile draft; then Refine with assist on resume text.</li>
            <li><strong>Organization</strong> — Settings → Organization profile → notes → Draft with assist → Save.</li>
          </ul>
        </Section>

        <Section title="Trust & disputes" eyebrow="Recourse">
          <ul className="help-list">
            <li><strong>Mismatch</strong> — From Discover cards or job detail; correlation id travels with the intake.</li>
            <li><strong>Ops</strong> — Review seeded disputes (open, reviewing, resolved, escalated), adjust status, inspect JSON context.</li>
            <li><strong>Trust page</strong> — Public narrative and aggregate stats.</li>
          </ul>
        </Section>
      </div>

      <Banner
        title="Seeded data is intentionally imperfect"
        body="Jobs span React/marketplace clusters, search/ML roles, logistics and creative outliers, plus uneven applicant coverage — so ranking and Why copy visibly vary."
        tone="warning"
      />
    </div>
  )
}

function BillingPage({ user }: { user: SessionUser | null }) {
  const queryClient = useQueryClient()
  const overview = useQuery({ queryKey: ['billing-overview'], queryFn: () => apiFetch<BillingOverview>('/billing/overview') })
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => apiFetch<Array<{ name: string; label: string; priceMonthly: number; features: string[] }>>('/public/plans') })
  const apiKeys = useQuery({ queryKey: ['api-keys'], queryFn: () => apiFetch<ApiKeyRecord[]>('/integrations/api-keys'), enabled: user?.role === 'employer' || user?.role === 'operator' })
  const sampleEvents = useQuery({ queryKey: ['sample-events'], queryFn: () => apiFetch<Record<string, unknown>>('/integrations/events/sample'), enabled: user?.role === 'employer' || user?.role === 'operator' })
  const [apiKeyLabel, setApiKeyLabel] = useState('Primary ATS sync')
  const upgradeMutation = useMutation({ mutationFn: (planName: string) => apiFetch<Record<string, unknown>>('/billing/upgrade', { method: 'POST', body: JSON.stringify({ planName }) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['billing-overview'] }) })
  const confirmInvoice = useMutation({ mutationFn: (invoiceId: string) => apiFetch<Record<string, unknown>>(`/billing/invoices/${invoiceId}/confirm-mock-payment`, { method: 'POST', body: '{}' }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['billing-overview'] }) })
  const createApiKey = useMutation({ mutationFn: () => apiFetch<ApiKeyRecord>('/integrations/api-keys', { method: 'POST', body: JSON.stringify({ label: apiKeyLabel, scopes: ['jobs:read', 'applications:read'] }) }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api-keys'] }) })

  return (
    <div className="stack-lg">
      <Section title="Mock billing" eyebrow="No live money movement">
        <Banner title="Billing mode: evaluation only" body="Invoices, upgrades, and confirmations are local evaluation objects. No card or payout rails are active." tone="warning" />
        <div className="hero-stat-grid">
          <MetricCard label="Current plan" value={overview.data?.subscription.planName || 'free'} />
          <MetricCard label="Status" value={overview.data?.subscription.status || 'active'} />
          <MetricCard label="Feature flags" value={overview.data?.subscription.featureFlags.length || 0} />
        </div>
      </Section>
      <div className="plan-grid">
        {plans.data?.map((plan) => (
          <article key={plan.name} className="plan-card">
            <div>
              <Chip tone={plan.name === overview.data?.subscription.planName ? 'accent' : 'default'}>{plan.label}</Chip>
              <h3>{plan.label}</h3>
              <p className="price-tag">${plan.priceMonthly}/month</p>
            </div>
            <ul>
              {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            <Button onClick={() => upgradeMutation.mutate(plan.name)}>Create mock invoice</Button>
          </article>
        ))}
      </div>

      <Section title="Invoices" eyebrow="Mock confirmation flow">
        {!overview.data?.invoices.length ? <EmptyState title="No invoices yet" body="Create one from the plan cards above to test the upgrade flow." /> : null}
        <div className="stack-sm">
          {overview.data?.invoices.map((invoice) => (
            <div key={invoice.id} className="list-card">
              <div>
                <strong>{invoice.planName}</strong>
                <p>{invoice.notes}</p>
              </div>
              <div className="row-actions">
                <Chip tone={invoice.status === 'paid_mock' ? 'success' : 'warning'}>{invoice.status}</Chip>
                {invoice.status !== 'paid_mock' ? <Button tone="secondary" onClick={() => confirmInvoice.mutate(invoice.id)}>Confirm mock payment</Button> : null}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {user?.role === 'employer' || user?.role === 'operator' ? (
        <div className="grid-two">
          <Section title="API keys" eyebrow="Integration stub">
            <Field label="Key label"><input value={apiKeyLabel} onChange={(event) => setApiKeyLabel(event.target.value)} /></Field>
            <Button onClick={() => createApiKey.mutate()}>Create key</Button>
            <div className="stack-sm">
              {apiKeys.data?.map((key) => <div key={key.id} className="list-card"><div><strong>{key.label}</strong><p>{key.keyPrefix}</p></div><div className="chip-row">{key.scopes.map((scope) => <Chip key={scope}>{scope}</Chip>)}</div></div>)}
            </div>
          </Section>
          <Section title="Versioned sample events" eyebrow="Integration contract stub">
            <pre className="code-block">{JSON.stringify(sampleEvents.data || {}, null, 2)}</pre>
          </Section>
        </div>
      ) : null}
    </div>
  )
}

function TrustPage() {
  const howItWorks = useQuery({ queryKey: ['how-it-works'], queryFn: () => apiFetch<{ positioning: string; matching: string[]; trust: string[]; limits: string[] }>('/public/how-it-works') })
  const trustReport = useQuery({ queryKey: ['trust-report'], queryFn: () => apiFetch<{ publishedJobs: number; retrievalRecords: number; openDisputes: number; notes: string[] }>('/public/trust-report') })

  return (
    <div className="stack-lg">
      <section className="hero-panel compact-panel">
        <div>
          <p className="eyebrow">Public trust narrative</p>
          <h1>Explain enough to act, not enough to pretend perfection.</h1>
          <p className="hero-copy">{howItWorks.data?.positioning}</p>
        </div>
        <div className="hero-stat-grid">
          <MetricCard label="Jobs" value={trustReport.data?.publishedJobs ?? 0} />
          <MetricCard label="Retrieval traces" value={trustReport.data?.retrievalRecords ?? 0} />
          <MetricCard label="Open disputes" value={trustReport.data?.openDisputes ?? 0} />
        </div>
      </section>
      <div className="grid-two">
        <Section title="What Clearlane says publicly" eyebrow="Matching contract">
          <ul>
            {howItWorks.data?.matching.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </Section>
        <Section title="Limits we keep visible" eyebrow="Honest posture">
          <ul>
            {howItWorks.data?.limits.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <Banner title="Sponsored never becomes organic" body="Placement labeling stays separate from stated organic fit, both in API data and in the interface." tone="warning" />
        </Section>
      </div>
    </div>
  )
}

export default App
