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
  const detail = useQuery({
    queryKey: ['job-detail', jobId, user?.id, user?.aiMode],
    queryFn: () => apiFetch<DiscoverItem>(`/discover/jobs/${jobId}`),
    enabled: Boolean(jobId),
  })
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

  if (detail.isPending) {
    return <div className="loading-card">Loading role…</div>
  }
  if (detail.isError) {
    const message = detail.error instanceof ApiError ? detail.error.message : 'Request failed'
    return (
      <div className="hero-panel compact-panel stack-lg">
        <p className="eyebrow">Discovery</p>
        <h1>Could not open this role</h1>
        <p className="muted-copy">{message}</p>
        <p className="muted-copy">Draft or indexing jobs return 409 until a published version is ready for matching.</p>
        <div className="row-actions">
          <Link to="/discover" className="hero-link hero-link-primary">Back to Discover</Link>
        </div>
      </div>
    )
  }
  if (!detail.data) {
    return null
  }

  return (
    <div className="stack-lg detail-layout">
      <section className="hero-panel compact-panel">
        <div>
          <div className="chip-row">
            <Chip tone={detail.data.placement === 'sponsored' ? 'sponsored' : 'default'}>{detail.data.placement === 'sponsored' ? 'Sponsored' : 'Organic'}</Chip>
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
  const { user } = useAuth()
  const roleLabel = user ? demoRoleLabel(user.role) : 'Guest'
  const isCandidate = user?.role === 'candidate'
  const isEmployer = user?.role === 'employer' || user?.role === 'operator'
  const isOperator = user?.role === 'operator'

  return (
    <div className="stack-lg help-page">
      <section className="hero-panel compact-panel help-hero">
        <div>
          <p className="eyebrow">Using Clearlane · {roleLabel}</p>
          <h1>Help center</h1>
          <p className="hero-copy">
            Clearlane is a trust-first freelance marketplace: employers publish versioned roles, candidates discover and apply with transparent “why” signals, and operators can review disputes and tune
            retrieval. This page summarizes how matching and AI assist work at a high level, then focuses on what <em>your</em> role can access.
          </p>
          <nav className="help-inline-nav" aria-label="On this page">
            <a href="#overview">Overview</a>
            <a href="#deterministic">Deterministic scores</a>
            <a href="#ai-layers">AI layers</a>
            <a href="#settings-guide">Settings</a>
            {isCandidate || !user ? <a href="#candidate">Candidate</a> : null}
            {isEmployer ? <a href="#employer">Employer</a> : null}
            {isOperator ? <a href="#operator">Operator</a> : null}
            <a href="#trust-recourse">Trust & disputes</a>
          </nav>
          {user ? (
            <p className="help-role-note">
              <strong>Signed in as {user.fullName}</strong> ({roleLabel}). Nav items and routes already hide workspaces you cannot open; sections below call out guides that apply to your role.
            </p>
          ) : (
            <p className="help-role-note">
              <strong>Browsing signed out.</strong> You can still use Discover and this guide. Sign in to unlock Applications, Settings, Billing, and role-specific workspaces—content below describes what
              each role sees once authenticated.
            </p>
          )}
        </div>
      </section>

      <Section id="overview" title="What the application does" eyebrow="High level">
        <p className="help-prose">
          Clearlane connects organizations that post contract-style work with independent professionals. Jobs move through a <strong>draft → publish → indexing</strong> pipeline so the version used for
          matching is explicit. Candidates browse <Link to="/discover">Discover</Link>, inspect fit and explanations, apply, and track status. Employers manage postings and applicants. Operators oversee
          dispute intake and can adjust how strongly lexical, semantic, structured, and optional LLM signals influence ranking.
        </p>
        <p className="help-prose">
          <strong>Billing and payments in this deployment are evaluation stubs</strong>—plans and invoices illustrate UX only; no live card or payout processing runs here.
        </p>
      </Section>

      <div className="help-columns">
        <Section id="deterministic" title="Deterministic matching" eyebrow="Always defined">
          <p className="help-prose">
            Every ranked card starts from a <strong>deterministic</strong> score: reproducible math on text and structured fields, without asking a generative model to “decide” fit. The API stores this as{' '}
            <code className="help-code">deterministicOrganic</code> (and uses it as the base for blends described in the next section).
          </p>
          <ul className="help-list">
            <li>
              <strong>Lexical overlap</strong> — Job title, summary, skills, and requirements are tokenized and compared to your search keywords and/or candidate profile (headline, summary, skills,
              preferred roles). More shared weighted tokens → higher lexical contribution.
            </li>
            <li>
              <strong>Structured fit</strong> — Location alignment (including remote-friendly checks) and whether your stated rate range overlaps the posted compensation band add a separate bounded
              component.
            </li>
            <li>
              <strong>Weighted sum</strong> — Lexical, semantic (see below), and structured components are multiplied by <strong>operator-configurable weights</strong> that must sum to a sensible balance
              in Ops. If semantic similarity is off or unavailable, lexical and structured still produce a score.
            </li>
            <li>
              <strong>Placement is separate</strong> — <code className="help-code">sponsored</code> vs <code className="help-code">organic</code> placement is a label on the job, not a hidden override of
              the organic score.
            </li>
          </ul>
        </Section>

        <Section title="Semantic (embedding) similarity" eyebrow="When enabled">
          <p className="help-prose">
            When dense retrieval is enabled on the server and you run in <strong>personalized</strong> mode with embedding consent, job versions are compared using <strong>cosine similarity</strong> on
            embedding vectors (OpenAI embedding models when an API key is configured). That captures paraphrases and related skills that pure token overlap might miss.
          </p>
          <ul className="help-list">
            <li>
              <strong>Reduced or off</strong> — Choosing <strong>AI-off directory</strong> mode, withdrawing embedding consent, disabling dense vectors in Ops, or missing server-side embedding configuration
              moves you to lexical + structured (and clear capability messages in the UI).
            </li>
            <li>
              <strong>Clusters</strong> — Ready job versions are clustered in embedding space so Discover can <strong>interleave</strong> results across themes instead of showing one tight neighborhood
              only.
            </li>
            <li>
              <strong>Employer applicant ranking</strong> — The same deterministic stack (lexical + optional dense + structured) powers the <strong>fit score</strong> you sort by in the applicant list;
              it is labeled with factor-style reasons in the workspace.
            </li>
          </ul>
        </Section>
      </div>

      <Section id="ai-layers" title="AI assist & LLM scoring" eyebrow="Interpretation and ranking aids">
        <p className="help-prose">
          Generative models are used for <strong>authoring assistance</strong> and optional <strong>fit narration or numeric assists</strong>. They do <strong>not</strong> auto-apply, auto-hire, or
          auto-reject.
        </p>
        <ul className="help-list">
          <li>
            <strong>Discover LLM fit blend (candidates, personalized only)</strong> — For signed-in candidates in personalized mode, a batch LLM can assign a <code className="help-code">llmFit</code> score
            per job. The displayed organic score becomes{' '}
            <code className="help-code">(1 − llmFitWeight) × deterministicOrganic + llmFitWeight × llmFit</code>, where <code className="help-code">llmFitWeight</code> is capped between 0 and 1 and is
            edited under <strong>Ops → Matching config</strong>. If the blend weight is zero, the API key is absent, or you are not a personalized candidate, the UI shows deterministic organic only.
          </li>
          <li>
            <strong>“Why am I seeing this?” narrative</strong> — Grounded factor bullets are always built from retrieval signals. When explanation mode allows it and OpenAI is configured, an interpretive
            paragraph is generated in batch from those facts; otherwise a template summary is shown (marked as heuristic).
          </li>
          <li>
            <strong>Employer applicant AI score</strong> — A separate batched LLM score (with a one-line rationale) can appear per applicant for <strong>sorting and filtering only</strong>. Accept and deny
            remain explicit human actions. Results may be cached per job version to limit repeat calls.
          </li>
          <li>
            <strong>Authoring assist</strong> — Natural-language → structured job drafts (Employer), profile draft / resume refine (candidate Settings), and organization copy assist (employer/operator
            Settings) use the same “coach + structured payload” pattern, with heuristic fallbacks when the model is unavailable.
          </li>
        </ul>
      </Section>

      <Section id="settings-guide" title="Settings & AI controls" eyebrow="Step-by-step">
        <p className="help-prose">
          Open <Link to="/settings">Settings</Link> after sign-in. Available panels depend on role; everyone with a seat sees account-level AI toggles where applicable.
        </p>
        <ul className="help-list">
          <li>
            <strong>AI mode (candidates)</strong> — <em>Personalized discovery</em> uses your profile (and consent) for semantic ranking and optional LLM fit blend. <em>AI-off directory mode</em> keeps
            filters and catalog browsing but avoids that personalization path—useful if you want a more “phonebook” style list.
          </li>
          <li>
            <strong>Embedding consent (candidates)</strong> — Unchecking “Allow Clearlane to use my materials for personalized matching” forces a reduced personalization tier: you still get discovery, but
            semantic similarity tied to your materials is not applied (capability copy in the UI explains the downgrade).
          </li>
          <li>
            <strong>Profile assist (candidates)</strong> — Paste a short career narrative and run <strong>Generate profile draft</strong>; use <strong>Refine with assist</strong> on resume or long-form text
            to get suggested bullets and fields. Review everything before saving—assists are drafts, not facts.
          </li>
          <li>
            <strong>Organization profile (employers & operators)</strong> — Edit company summary, industry, and location; use <strong>Draft with assist</strong> on hiring notes to propose copy, then save.
          </li>
          <li>
            <strong>Notifications & saved searches (candidates)</strong> — Notification feed lists state changes; saved searches capture Discover filters for quick return.
          </li>
          <li>
            <strong>Export account summary</strong> — Exports a JSON snapshot of account-related data for review or portability demos.
          </li>
        </ul>
      </Section>

      {(isCandidate || !user) && (
        <div className="help-columns" id="candidate">
          <Section title="Candidate workspace" eyebrow={user ? 'Your lane' : 'After sign-in'}>
            <ul className="help-list">
              <li>
                <strong>Discover</strong> — Filter by keywords, location, remote-only. Each card shows organic score (blended when LLM fit applies), placement, cluster, indexing status, application status,
                and an expandable Why panel.
              </li>
              <li>
                <strong>Job detail</strong> — Deep link from a card; same scores and Why, plus apply and mismatch intake.
              </li>
              <li>
                <strong>
                  <Link to="/applications">Applications</Link>
                </strong>{' '}
                — Track not applied, applied, accepted, denied, withdrawn.
              </li>
              <li>
                <strong>Mismatch / dispute</strong> — File from Discover or job detail; include correlation id context so Ops can trace the retrieval record.
              </li>
            </ul>
          </Section>
          <Section title="Candidate checklist" eyebrow="Getting good matches">
            <ul className="help-list">
              <li>Complete profile fields that appear in deterministic scoring: skills, headline, summary, preferred roles, location, rate range.</li>
              <li>Toggle AI mode and consent deliberately; watch capability messages if the server lacks embedding configuration.</li>
              <li>Read factor bullets before trusting the narrative paragraph—they are the grounded spine of the explanation.</li>
            </ul>
          </Section>
        </div>
      )}

      {isEmployer && (
        <div className="help-columns" id="employer">
          <Section title="Employer workspace" eyebrow="Posting & pipeline">
            <ul className="help-list">
              <li>
                <strong>
                  <Link to="/employer/jobs">Employer</Link>
                </strong>{' '}
                — Compose jobs with NL → <strong>Generate structured draft</strong>, save, publish, and <strong>queue indexing</strong>. Indexing truth surfaces draft vs match version alignment.
              </li>
              <li>
                <strong>Applicants</strong> — Review deterministic fit (lexical + optional dense + structured) with factor labels. Optional <strong>AI assist score</strong> is an additional lens for sort/filter
                only; decisions stay manual.
              </li>
              <li>
                <strong>Accept / Deny</strong> — Updates application status; does not invoke hidden automation beyond status changes.
              </li>
            </ul>
          </Section>
          <Section title="Employer checklist" eyebrow="Transparent hiring UX">
            <ul className="help-list">
              <li>Keep job text specific—lexical scoring rewards concrete overlap with candidate profiles.</li>
              <li>After material edits, republish and wait for indexing ready before comparing applicant fit across versions.</li>
              <li>Treat AI assist scores as a second opinion, not a verdict; document human rationale in your own process outside the app if needed.</li>
            </ul>
          </Section>
        </div>
      )}

      {isOperator && (
        <Section id="operator" title="Operator workspace" eyebrow="Ops & config">
          <ul className="help-list">
            <li>
              <strong>
                <Link to="/ops">Ops</Link>
              </strong>{' '}
              — Trust queue with dispute categories (wrong explanation, index drift, fairness concern, etc.), status transitions, JSON evidence packets, and optional lineage fetch by correlation id.
            </li>
            <li>
              <strong>Matching config</strong> — Adjust lexical, semantic, and structured weights; toggle dense similarity; set LLM fit blend weight; choose explanation mode (grounded + narrative vs
              grounded only). Changes apply to subsequent retrieval and scoring.
            </li>
            <li>
              <strong>Employer tools</strong> — Operators can also open the Employer workspace for the same drafting and applicant flows as employer seats.
            </li>
            <li>
              <strong>Candidate perspective (for disputes)</strong> — Candidates see blended organic scores on Discover when personalized LLM fit is active; Why panels list grounded factors plus optional
              narrative; mismatch intakes attach correlation ids to the retrieval record you inspect in Ops.
            </li>
          </ul>
        </Section>
      )}

      <div className="help-columns">
        <Section id="trust-recourse" title="Trust, disputes, billing" eyebrow="Recourse & limits">
          <ul className="help-list">
            <li>
              <strong>Trust surface</strong> — The public <Link to="/trust">Trust</Link> page mirrors aggregate stats and the same narrative contract as marketing copy.
            </li>
            <li>
              <strong>Billing</strong> — <Link to="/billing">Billing</Link> shows tier, mock invoices, and (for employer/operator seats) integration stubs such as API keys and sample events—none of which
              move real money here.
            </li>
            <li>
              <strong>Seeded demo</strong> — Fixture users and jobs are intentionally uneven so scores and Why copy vary; default demo password is often <code className="help-code">demo1234</code> unless
              the API env overrides it.
            </li>
          </ul>
        </Section>
        <Section title="Quick sign-in reference" eyebrow="Demo accounts">
          <ul className="help-list">
            <li>
              <strong>Home quick picks</strong> — Sample candidates (Jordan, Alex, Sam), employer Morgan, operator Riley; extra fixtures listed in the project README for manual email entry.
            </li>
            <li>
              <strong>Roles recap</strong> — Candidate: Discover, Applications, Settings. Employer: Employer workspace + Settings + Billing. Operator: Ops + Employer routes + Settings + Billing.
            </li>
          </ul>
        </Section>
      </div>

      <Banner
        title="Seeded data is intentionally imperfect"
        body="Jobs span multiple embedding clusters and skill niches with uneven applicant coverage so you can see how deterministic scores, optional LLM blends, and Why copy behave—not a polished production catalog."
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
  const { user } = useAuth()
  const howItWorks = useQuery({ queryKey: ['how-it-works'], queryFn: () => apiFetch<{ positioning: string; matching: string[]; trust: string[]; limits: string[] }>('/public/how-it-works') })
  const trustReport = useQuery({ queryKey: ['trust-report'], queryFn: () => apiFetch<{ publishedJobs: number; retrievalRecords: number; openDisputes: number; notes: string[] }>('/public/trust-report') })
  const roleLabel = user ? demoRoleLabel(user.role) : null

  return (
    <div className="stack-lg help-page">
      <section className="hero-panel compact-panel help-hero">
        <div>
          <p className="eyebrow">Trust & transparency</p>
          <h1>Explain enough to act—not enough to pretend perfection.</h1>
          <p className="hero-copy">{howItWorks.data?.positioning}</p>
          {roleLabel ? (
            <p className="help-role-note">
              Viewing as <strong>{roleLabel}</strong>. Role-specific tasks and data access are documented on{' '}
              <Link to="/help">
                <strong>Help</strong>
              </Link>
              ; this page stays mostly the same for every audience so the public contract does not fragment.
            </p>
          ) : (
            <p className="help-role-note">
              Signed-out visitors see the same trust story as signed-in users. <Link to="/help">Help</Link> walks through what each role can do after sign-in.
            </p>
          )}
        </div>
        <div className="hero-stat-grid">
          <MetricCard label="Jobs" value={trustReport.data?.publishedJobs ?? 0} />
          <MetricCard label="Retrieval traces" value={trustReport.data?.retrievalRecords ?? 0} />
          <MetricCard label="Open disputes" value={trustReport.data?.openDisputes ?? 0} />
        </div>
      </section>

      <div className="grid-two">
        <Section title="Public matching contract" eyebrow="From the API">
          <ul className="help-list">
            {howItWorks.data?.matching?.length
              ? howItWorks.data.matching.map((item) => <li key={item}>{item}</li>)
              : <li className="muted-copy">Loading or unavailable—see detailed sections below.</li>}
          </ul>
        </Section>
        <Section title="Trust commitments" eyebrow="From the API">
          <ul className="help-list">
            {howItWorks.data?.trust?.length
              ? howItWorks.data.trust.map((item) => <li key={item}>{item}</li>)
              : <li className="muted-copy">Loading…</li>}
          </ul>
        </Section>
      </div>

      <div className="grid-two">
        <Section title="Visible limits" eyebrow="Honest posture">
          <ul className="help-list">
            {howItWorks.data?.limits?.length
              ? howItWorks.data.limits.map((item) => <li key={item}>{item}</li>)
              : <li className="muted-copy">Loading…</li>}
          </ul>
          {trustReport.data?.notes?.length ? (
            <ul className="help-list" style={{ marginTop: 16 }}>
              {trustReport.data.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
          <Banner
            title="Sponsored never becomes organic"
            body="Paid placement is labeled independently from organic fit scores in both API payloads and the UI—boosting visibility does not rewrite deterministic or blended organic numbers."
            tone="warning"
          />
        </Section>
        <Section title="How deterministic scoring works" eyebrow="Reproducible core">
          <p className="help-prose">
            Organic fit begins with a <strong>deterministic ranker</strong>: token overlap between job text and the viewer’s profile or search query, plus structured checks (location and rate overlap).
            Those components are weighted and summed server-side. The outcome is stable for a given job version and profile—no roll of the dice on each page load.
          </p>
          <p className="help-prose">
            When personalization is fully enabled, <strong>embedding cosine similarity</strong> adds a dense signal derived from vector comparisons of job and candidate text. If embeddings are off,
            consent is withdrawn, or the server lacks embedding configuration, the system falls back gracefully and surfaces that fact in capability metadata rather than silently pretending semantic match
            ran.
          </p>
        </Section>
      </div>

      <Section title="Where AI enters—and where it stops" eyebrow="Layered assists">
        <ul className="help-list">
          <li>
            <strong>Optional LLM fit blend (candidates)</strong> — For personalized sessions, a model may score how well each role fits the profile; that score is blended with deterministic organic using an
            operator-controlled weight. It can disagree slightly with lexical overlap by design; it never auto-submits applications.
          </li>
          <li>
            <strong>Interpretive “Why” copy</strong> — Narrative text is anchored to grounded factor bullets. When models are off, template copy states the limitation explicitly.
          </li>
          <li>
            <strong>Employer applicant assist</strong> — A separate display score helps sort and compare applicants; hire/reject actions are always manual button clicks.
          </li>
          <li>
            <strong>Authoring assist</strong> — Drafting jobs, profiles, and org blurbs is suggest-only; publishing still requires human review of structured fields.
          </li>
        </ul>
      </Section>

      <div className="grid-two">
        <Section title="Versioning, indexing, and disputes" eyebrow="Traceability">
          <p className="help-prose">
            Jobs carry <strong>version numbers</strong> and indexing states (queued, ready, failed). Matches and retrieval records point at the <strong>match version</strong> that was ready when the score
            was computed, while the UI can show when a newer draft exists—so “index drift” disputes have a concrete object to inspect.
          </p>
          <p className="help-prose">
            Mismatch intakes retain <strong>correlation identifiers</strong> that operators can relate back to stored retrieval JSON. That is the same pattern academic and compliance reviews expect: a
            stable id for “this specific ranking event.”
          </p>
        </Section>
        <Section title="Billing & integrations (demo scope)" eyebrow="Non-production">
          <p className="help-prose">
            Plans, invoices, mock payment confirmation, sample webhooks, and API key creation are <strong>evaluation artifacts</strong>. They demonstrate UX and contracts but do not charge cards or call
            production payment processors.
          </p>
          <p className="help-prose">
            Treat any numeric trust counters on this page as <strong>live database aggregates for the current demo instance</strong>, not a global production SLA dashboard.
          </p>
        </Section>
      </div>

      <Banner
        title="Questions about your own account?"
        body="Use Help for role-specific walkthroughs (Discover, Applications, Employer, Ops, Settings). Operators can tune weights and explanation modes; candidates control personalization and embedding consent."
        tone="info"
      />
    </div>
  )
}

export default App
