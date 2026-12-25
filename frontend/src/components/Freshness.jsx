import { freshnessNow } from '../lib/client'
import { dayShort, until } from '../lib/format'

/**
 * How current the figures are, in one plain sentence.
 *
 * The feed carries the scraper's own error text when an update fails. That is
 * for the API's readers, not for this page: here a visitor needs the date the
 * prices belong to and when the next ones come.
 */
export default function Freshness({ freshness, kind = 'stock' }) {
  const live = freshnessNow(freshness)
  if (!live) return null

  const day = dayShort(live.data_as_of)
  const late = live.state === 'stale' || live.state === 'degraded'
  const next = until(live.next_refresh_at)
  const due = next === 'due now' ? 'The next update is due now.' : `Next update ${next}.`

  if (live.state === 'unavailable') return <p className="asof asof--late">No prices have been published yet.</p>

  return (
    <p className={late ? 'asof asof--late' : 'asof'}>
      {kind === 'fund' ? `Fund prices for ${day}.` : `Closing prices for ${day}.`}{' '}
      {late
        ? `The latest update from ${kind === 'fund' ? 'MUFAP' : 'PSX'} is late, so these are the most recent we have.`
        : due}
    </p>
  )
}
