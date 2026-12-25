import { useEffect, useState } from 'react'

/**
 * Hash routing: `#/funds?amc=meezan&fund=meezan-cash-fund`.
 *
 * A static host has no rewrite rules, so a path would 404 on a hard refresh.
 * The fragment never reaches the server. The page is the first segment; the
 * query holds filters and whichever stock, fund or index is open on top.
 */
export const KINDS = ['stock', 'fund', 'index']

export function parse(hash) {
  const [path, query = ''] = String(hash || '').replace(/^#\/?/, '').split('?')
  return { page: path || 'home', params: Object.fromEntries(new URLSearchParams(query)) }
}

export function href(page, params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== '' && value != null)
  ).toString()
  return `#/${page}${query ? `?${query}` : ''}`
}

let pushed = false

export function go(page, params) {
  pushed = false
  window.location.hash = href(page, params)
  window.scrollTo({ top: 0, behavior: 'instant' })
}

/** Open one item over the current page. Back closes it. */
export function openItem(kind, id) {
  const { page, params } = parse(window.location.hash)
  const kept = Object.fromEntries(Object.entries(params).filter(([key]) => !KINDS.includes(key)))
  pushed = true
  window.location.hash = href(page, { ...kept, [kind]: id })
}

export function closeItem() {
  if (pushed) {
    pushed = false
    window.history.back()
    return
  }
  // Arrived on a shared link: there is nothing of ours to go back to.
  const { page, params } = parse(window.location.hash)
  const kept = Object.fromEntries(Object.entries(params).filter(([key]) => !KINDS.includes(key)))
  window.history.replaceState(null, '', href(page, kept))
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
