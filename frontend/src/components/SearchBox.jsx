import { useEffect, useMemo, useRef, useState } from 'react'
import { AmcLogo, StockLogo } from './Logo'
import Sheet from './Sheet'
import { Loading, Move } from './ui'
import { IconSearch } from '../lib/icons'
import { num } from '../lib/format'
import { useData } from '../lib/hooks'
import { amcShort } from '../lib/names'
import { openItem } from '../lib/router'

const NAMES = ['stocks', 'funds']

/** Find any stock or fund from any page. */
export default function SearchBox({ onClose }) {
  const state = useData(NAMES)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const list = useRef(null)

  const results = useMemo(() => {
    if (state.status !== 'ready') return []
    const needle = query.trim().toLowerCase()
    const [stocks, funds] = state.bodies.map((body) => body.data || [])
    const byValue = (a, b) => (b.market_cap || 0) - (a.market_cap || 0)
    if (!needle) return [...stocks].sort(byValue).slice(0, 8).map((row) => ({ kind: 'stock', row }))

    const rank = (row) => {
      const symbol = row.symbol.toLowerCase()
      if (symbol === needle) return 0
      if (symbol.startsWith(needle)) return 1
      return row.name?.toLowerCase().includes(needle) ? 2 : symbol.includes(needle) ? 3 : 9
    }
    const words = needle.split(/\s+/)
    return [
      ...stocks
        .map((row) => ({ kind: 'stock', row, rank: rank(row) }))
        .filter((hit) => hit.rank < 9)
        .sort((a, b) => a.rank - b.rank || byValue(a.row, b.row))
        .slice(0, 7),
      ...funds
        .filter((row) => {
          const text = `${row.fund_name} ${row.amc}`.toLowerCase()
          return words.every((word) => text.includes(word))
        })
        .slice(0, 7)
        .map((row) => ({ kind: 'fund', row })),
    ]
  }, [state, query])

  useEffect(() => setCursor(0), [query])
  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor])

  const choose = (hit) => {
    if (!hit) return
    onClose()
    openItem(hit.kind, hit.kind === 'stock' ? hit.row.symbol : hit.row.slug)
  }

  return (
    <Sheet onClose={onClose} label="Search stocks and funds" className="sheet--search">
      <div className="finder">
        <IconSearch aria-hidden="true" />
        <input
          data-focus
          type="text"
          value={query}
          placeholder="Search stocks and funds"
          aria-label="Search stocks and funds"
          role="combobox"
          aria-expanded="true"
          aria-controls="finder-list"
          aria-activedescendant={results.length ? `hit-${cursor}` : undefined}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setCursor((at) => Math.min(at + 1, results.length - 1))
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              setCursor((at) => Math.max(at - 1, 0))
            } else if (event.key === 'Enter') choose(results[cursor])
          }}
        />
      </div>
      {state.status === 'loading' && <Loading rows={5} />}
      {state.status === 'error' && <p className="finder-none">{state.error?.message}</p>}
      {state.status === 'ready' && !results.length && (
        <p className="finder-none">Nothing matches “{query}”. Try a symbol such as OGDC, or a fund company.</p>
      )}
      <ul className="hits" id="finder-list" role="listbox" ref={list} aria-label="Results">
        {results.map((hit, index) => {
          const { kind, row } = hit
          const stock = kind === 'stock'
          return (
            <li
              key={`${kind}-${row.symbol || row.slug}-${index}`}
              id={`hit-${index}`}
              role="option"
              aria-selected={index === cursor}
              onMouseMove={() => setCursor(index)}
              onClick={() => choose(hit)}
            >
              {stock ? <StockLogo symbol={row.symbol} size={36} /> : <AmcLogo amc={row.amc} size={36} />}
              <span className="who">
                <b>{stock ? row.symbol : row.fund_name}</b>
                <small>{stock ? row.name : amcShort(row.amc)}</small>
              </span>
              <span className="num">{stock ? num(row.current) : num(row.nav)}</span>
              {stock && <Move value={row.change_pct} />}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
