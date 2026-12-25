import { useEffect, useState } from 'react'
import { IconCheck, IconClose, IconCopy, IconSearch } from '../lib/icons'
import { direction, num, pct } from '../lib/format'

/* ── figures ───────────────────────────────────────────────────────────── */

/** A percentage move. Sign and colour both carry direction. */
export function Move({ value, className = '' }) {
  return <span className={`num move move--${direction(value)} ${className}`}>{pct(value)}</span>
}

/** Where a price closed between the day's low and high. */
export function DayRange({ low, high, value, tone = 'flat' }) {
  if (low == null || high == null || value == null || high <= low) return null
  const at = Math.min(Math.max((value - low) / (high - low), 0), 1) * 100
  return (
    <div className="range" role="img" aria-label={`Closed at ${num(value)}, between ${num(low)} and ${num(high)}`}>
      <span className="num">{num(low)}</span>
      <span className="range-track">
        <span className={`range-dot range-dot--${tone}`} style={{ left: `${at}%` }} />
      </span>
      <span className="num">{num(high)}</span>
    </div>
  )
}

/** How many rose, held and fell, as one proportional bar. */
export function Breadth({ up = 0, flat = 0, down = 0 }) {
  return (
    <div className="breadth" role="img" aria-label={`${up} rose, ${flat} unchanged, ${down} fell`}>
      <span className="breadth-up" style={{ flexGrow: up }} />
      <span className="breadth-flat" style={{ flexGrow: flat }} />
      <span className="breadth-down" style={{ flexGrow: down }} />
    </div>
  )
}

/* ── controls ──────────────────────────────────────────────────────────── */

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg-group" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          className="seg"
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Search({ value, onChange, placeholder = 'Search', label }) {
  return (
    <div className="field field--search">
      <IconSearch aria-hidden="true" />
      <input
        type="search"
        value={value}
        aria-label={label || placeholder}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button type="button" className="field-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <IconClose aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function Copy({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      className="btn btn--quiet btn--sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
        } catch {
          // Clipboard access can be refused outright. Selecting by hand still
          // works, so this stays silent rather than raising an alarm.
        }
      }}
    >
      {copied ? <IconCheck aria-hidden="true" /> : <IconCopy aria-hidden="true" />}
      {copied ? 'Copied' : label}
    </button>
  )
}

export function Code({ code, copy = true }) {
  return (
    <div className="code">
      {copy && <Copy text={code} />}
      <pre tabIndex={0}>{code}</pre>
    </div>
  )
}

/* ── page furniture ────────────────────────────────────────────────────── */

const SOURCES = {
  psx: { src: 'logos/psx.webp', width: 320, height: 287, alt: 'Pakistan Stock Exchange' },
  mufap: { src: 'mufap.png', width: 647, height: 534, alt: 'Mutual Funds Association of Pakistan' },
}

export function PageHead({ title, source, children }) {
  const { src, ...logo } = SOURCES[source] || {}
  return (
    <header className="page-head">
      <div className="page-title">
        {src && <img src={`${import.meta.env.BASE_URL}${src}`} {...logo} />}
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  )
}

export function Section({ title, sub, end, children }) {
  return (
    <section className="section">
      <header className="section-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {end}
      </header>
      {children}
    </section>
  )
}

/* ── states ────────────────────────────────────────────────────────────── */

export function Loading({ rows = 6 }) {
  return (
    <div className="skeletons" role="status">
      <span className="visually-hidden">Loading</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div className="skeleton" key={index} />
      ))}
    </div>
  )
}

export function Empty({ title = 'Nothing here', hint, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  )
}

export function Failed({ error }) {
  return (
    <div className="empty" role="alert">
      <h3>Could not load this</h3>
      <p>{error?.message || 'The data did not arrive.'}</p>
      <button type="button" className="btn" onClick={() => window.location.reload()}>
        Reload the page
      </button>
    </div>
  )
}
