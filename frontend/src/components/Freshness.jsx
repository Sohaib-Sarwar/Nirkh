import { freshnessNow } from '../lib/client'
import { nextSlot, shortMoment } from '../lib/format'

/**
 * Two facts: when these figures were last refreshed, and when the next refresh
 * runs. A missed update is marked late; the scraper's own error text stays in
 * the API, where its readers are.
 */
export default function Freshness({ freshness, kind = 'stock' }) {
  const live = freshnessNow(freshness)
  if (!live) return null
  if (live.state === 'unavailable') return <p className="asof">No prices yet</p>

  const late = live.state === 'stale' || live.state === 'degraded'
  return (
    <dl className="asof">
      <div>
        <dt>Updated</dt>
        <dd data-late={late || undefined}>{shortMoment(live.fetched_at)}{late && ' (late)'}</dd>
      </div>
      <div>
        <dt>Next</dt>
        <dd>{shortMoment(nextSlot(live.next_refresh_at, kind))}</dd>
      </div>
    </dl>
  )
}
