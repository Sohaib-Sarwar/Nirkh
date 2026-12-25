import { useEffect, useMemo, useRef, useState } from 'react'
import { StockLogo } from './Logo'
import { compact, direction, pct } from '../lib/format'
import { openItem } from '../lib/router'
import { treemap } from '../lib/treemap'

const FULL_TINT = 5 // a move of this many percent gets the strongest colour

/**
 * The market, drawn: each company's own logo on a tile as large as its share
 * of the market's value, tinted by how it moved.
 */
export default function MarketMap({ rows }) {
  const ref = useRef(null)
  const [size, setSize] = useState({ w: 1280, h: 560 })

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ w: Math.round(width), h: Math.round(height) })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const count = size.w < 560 ? 18 : size.w < 960 ? 30 : 44
  const tiles = useMemo(() => {
    const largest = rows
      .filter((row) => row.market_cap && row.has_quote)
      .sort((a, b) => b.market_cap - a.market_cap)
      .slice(0, count)
      .map((row) => ({ row, value: row.market_cap }))
    return treemap(largest, size.w, size.h)
  }, [rows, count, size])

  return (
    <div className="map" ref={ref} role="group" aria-label={`The ${count} largest companies on PSX`}>
      {tiles.map(({ row, x, y, w, h }) => {
        const least = Math.min(w, h)
        const logo = Math.round(Math.min(Math.max(least * 0.36, 18), 84))
        const roomy = h > logo + 44 && w > 58
        const strength = Math.min(Math.abs(row.change_pct || 0) / FULL_TINT, 1)
        return (
          <button
            type="button"
            key={row.symbol}
            className={`tile tile--${direction(row.change_pct)}`}
            style={{
              left: x,
              top: y,
              width: Math.max(w - 2, 0),
              height: Math.max(h - 2, 0),
              '--k': `${Math.round(24 + strength * 70)}%`,
              fontSize: Math.min(Math.max(least * 0.11, 12), 24),
            }}
            aria-label={`${row.name}, ${pct(row.change_pct)}, worth Rs ${compact(row.market_cap)}`}
            title={`${row.name}: ${pct(row.change_pct)}`}
            onClick={() => openItem('stock', row.symbol)}
          >
            <StockLogo symbol={row.symbol} size={logo} />
            {roomy && (
              <>
                <span className="tile-sym">{row.symbol}</span>
                {h > logo + 62 && <span className="tile-pct num">{pct(row.change_pct)}</span>}
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
