import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadAll, loadPath } from './client'

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name=theme-color]')
  if (meta) meta.content = theme === 'dark' ? '#000000' : '#ffffff'
}

/**
 * Light or dark. Follows the device until the visitor chooses, then remembers.
 * index.html sets the first value before paint; this keeps it in step.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = () => {
      let saved = null
      try {
        saved = localStorage.getItem('pkf.theme')
      } catch {
        // Storage blocked: keep following the device.
      }
      if (!saved) setTheme(query.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem('pkf.theme', next)
    } catch {
      // Private browsing. The theme still applies; it just will not persist.
    }
  }, [theme])

  return [theme, toggle]
}

/**
 * Load one or more named resources.
 *
 * Returns a discriminated state rather than three loose booleans, so a render
 * cannot show a spinner and an error at the same time.
 */
export function useData(names, nonce = 0) {
  const key = names.join(',')
  const [state, setState] = useState({ status: 'loading' })
  const latest = useRef(0)
  const lastNonce = useRef(0)

  useEffect(() => {
    const ticket = ++latest.current
    setState({ status: 'loading' })

    // `fresh` only when the nonce moved — that is a reload, and it has to
    // defeat the HTTP cache as well as the in-memory one. A plain navigation
    // keeps both, which is what makes switching pages instant.
    loadAll(key.split(','), { fresh: nonce > lastNonce.current })
      .finally(() => {
        lastNonce.current = nonce
      })
      .then((bodies) => {
        if (latest.current === ticket) setState({ status: 'ready', bodies })
      })
      .catch((error) => {
        if (latest.current === ticket) setState({ status: 'error', error })
      })
  }, [key, nonce])

  return state
}

/** Load one published file by path, e.g. `psx/indices/kse100.json`. */
export function usePath(path) {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    let live = true
    setState({ status: 'loading' })
    loadPath(path)
      .then((body) => live && setState({ status: 'ready', body }))
      .catch((error) => live && setState({ status: 'error', error }))
    return () => {
      live = false
    }
  }, [path])
  return state
}

/** Debounced value — keeps a 1,000-row filter off the keystroke path. */
export function useDebounced(value, delay = 180) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/** Sort state plus the comparator that applies it. */
export function useSort(initialKey, initialAscending = false) {
  const [sort, setSort] = useState({ key: initialKey, ascending: initialAscending })

  const toggle = useCallback((key) => {
    setSort((current) =>
      current.key === key
        ? { key, ascending: !current.ascending }
        : { key, ascending: false }
    )
  }, [])

  const apply = useCallback(
    (rows, accessors = {}) => {
      const get = accessors[sort.key] || ((row) => row[sort.key])
      // A missing value is not a small value: nulls sort last in both
      // directions rather than piling up at whichever end is "low".
      const present = []
      const missing = []
      for (const row of rows) {
        const value = get(row)
        ;(value === null || value === undefined || value === '' ? missing : present).push(row)
      }
      present.sort((a, b) => {
        const left = get(a)
        const right = get(b)
        const compared =
          typeof left === 'string' || typeof right === 'string'
            ? String(left).localeCompare(String(right), 'en')
            : left - right
        return sort.ascending ? compared : -compared
      })
      return present.concat(missing)
    },
    [sort]
  )

  return { sort, toggle, apply, set: setSort }
}

/** Client-side pagination that resets whenever the underlying list changes. */
export function usePage(rows, size = 50) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(rows.length / size))

  useEffect(() => {
    setPage(0)
  }, [rows])

  const slice = useMemo(() => rows.slice(page * size, page * size + size), [rows, page, size])

  return {
    page,
    pages,
    slice,
    from: rows.length ? page * size + 1 : 0,
    to: Math.min(rows.length, (page + 1) * size),
    total: rows.length,
    next: () => setPage((p) => Math.min(p + 1, pages - 1)),
    previous: () => setPage((p) => Math.max(p - 1, 0)),
  }
}
