import { useState } from 'react'
import { amcLogo, amcShort, stockLogo } from '../lib/names'

/** Nirkh's mark: the letter noon, نرخ's first, with its dot and a rising stroke. */
export function Mark({ size = 28 }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="-14 -14 128 128" aria-hidden="true">
      <rect x="-14" y="-14" width="128" height="128" rx="29" fill="var(--mark-bg)" />
      <path d="M13 47h17v4a20 20 0 0 0 40 0V33l17-17v35a37 37 0 0 1-74 0z" fill="var(--mark-ink)" />
      <path d="M50 15 62 27 50 39 38 27z" fill="var(--mark-ink)" />
    </svg>
  )
}

function Badge({ src, text, size, className }) {
  const [failed, setFailed] = useState(false)
  const style = { width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.32)) }
  if (!src || failed) {
    return (
      <span className={`logo logo--text ${className}`} style={style} aria-hidden="true">
        {text}
      </span>
    )
  }
  return (
    <img
      className={`logo ${className}`}
      style={style}
      src={src}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

/** The company's own logo, or its first letters when we do not hold one. */
export function StockLogo({ symbol, size = 36 }) {
  return <Badge src={stockLogo(symbol)} text={String(symbol || '').slice(0, 2)} size={size} className="logo--round" />
}

export function AmcLogo({ amc, size = 36 }) {
  const initials = amcShort(amc)
    .split(/[\s-]+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
  return <Badge src={amcLogo(amc)} text={initials} size={size} className="logo--tile" />
}
