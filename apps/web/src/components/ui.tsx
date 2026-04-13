import type { PropsWithChildren, ReactNode } from 'react'

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ')
}

export function Section({
  title,
  eyebrow,
  action,
  id,
  children,
}: PropsWithChildren<{ title: string; eyebrow?: string; action?: ReactNode; id?: string }>) {
  return (
    <section id={id} className="section-card">
      <div className="section-head">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Chip({ children, tone = 'default' }: PropsWithChildren<{ tone?: 'default' | 'accent' | 'sponsored' | 'status' | 'success' | 'warning' }>) {
  return <span className={cx('chip', `chip-${tone}`)}>{children}</span>
}

export function Banner({ title, body, tone = 'info' }: { title: string; body: string; tone?: 'info' | 'warning' | 'error' | 'success' }) {
  return (
    <div className={cx('banner', `banner-${tone}`)}>
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  )
}

export function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function Field({ label, hint, children }: PropsWithChildren<{ label: string; hint?: string }>) {
  return (
    <label className="field">
      <span>
        <strong>{label}</strong>
        {hint ? <small>{hint}</small> : null}
      </span>
      {children}
    </label>
  )
}

export function Button({
  children,
  tone = 'primary',
  ...props
}: PropsWithChildren<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'secondary' | 'ghost' }>) {
  return (
    <button {...props} className={cx('button', `button-${tone}`, props.className)}>
      {children}
    </button>
  )
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  )
}

export function AiResponsePanel({
  eyebrow = 'Assist output',
  title = 'Recommendations',
  coachingSummary,
  recommendations,
  usedLiveLlm,
  model,
  children,
}: PropsWithChildren<{
  eyebrow?: string
  title?: string
  coachingSummary: string
  recommendations: string[]
  usedLiveLlm: boolean
  model?: string | null
}>) {
  return (
    <div className="ai-response-panel">
      <p className="ai-response-eyebrow">{eyebrow}</p>
      <h3 className="ai-response-title">{title}</h3>
      {coachingSummary ? <p className="ai-response-summary">{coachingSummary}</p> : null}
      {recommendations.length ? (
        <ul className="ai-response-list">
          {recommendations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {children}
      <p className="ai-response-footer">
        {usedLiveLlm && model ? `Live model: ${model}` : 'Heuristic assist (no API key or the live request failed).'}
      </p>
    </div>
  )
}
