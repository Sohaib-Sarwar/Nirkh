/**
 * Formatting. Every number the dashboard renders passes through here, so a
 * missing value looks the same everywhere and nothing ever prints "NaN" or
 * "undefined" at a user.
 */

export const DASH = '—'

const isNum = (v) => typeof v === 'number' && Number.isFinite(v)

/** Fixed decimals with thousands separators. */
export function num(value, dp = 2) {
  if (!isNum(value)) return DASH
  return value.toLocaleString('en-US', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  })
}

export function int(value) {
  return isNum(value) ? Math.round(value).toLocaleString('en-US') : DASH
}

/** 1.2B / 340.5M / 12.4K — for volumes and traded value. */
/**
 * Like compact(), but zero reads as absent.
 *
 * PSX publishes 0 for market capitalisation and free float on 76 of its 747
 * instruments — rights letters, non-compliant issues and the like. Zero there
 * means "not published", and printing it as `0` next to a real 1.4T is a
 * statement the source never made.
 */
/** Like num(), but zero reads as absent. See compactOrDash. */
export function numOrDash(value, dp = 2) {
  return value ? num(value, dp) : DASH
}

export function compactOrDash(value, dp = 1) {
  return value ? compact(value, dp) : DASH
}

export function compact(value, dp = 1) {
  if (!isNum(value)) return DASH
  const abs = Math.abs(value)
  const cut = (unit) => (value / unit).toFixed(dp).replace(/\.0+$/, '')
  if (abs >= 1e12) return `${cut(1e12)}T`
  if (abs >= 1e9) return `${cut(1e9)}B`
  if (abs >= 1e6) return `${cut(1e6)}M`
  if (abs >= 1e3) return `${cut(1e3)}K`
  return value.toLocaleString('en-US')
}

export function pct(value, dp = 2) {
  if (!isNum(value)) return DASH
  return `${value > 0 ? '+' : ''}${value.toFixed(dp)}%`
}

export function pkr(value) {
  if (!isNum(value)) return DASH
  return `Rs ${compact(value, 2)}`
}

/** 'up' | 'down' | 'flat' — the class suffix every coloured number uses. */
export function direction(value) {
  if (!isNum(value) || value === 0) return 'flat'
  return value > 0 ? 'up' : 'down'
}

/** "17 Sep 2026" from an ISO date or datetime. */
export function day(value) {
  if (!value) return DASH
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 10)
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/** "17 Sep, 17:10" — a timestamp in Pakistan Standard Time, always. */
export function moment(value) {
  if (!value) return DASH
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Karachi',
  })
}

/** "25 Sep, 01:32" — compact, for a tile that must not wrap. */
export function clockShort(value) {
  if (!value) return DASH
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return DASH
  return parsed.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    hour12: false, timeZone: 'Asia/Karachi',
  }).replace(',', '')
}

/** "25 Sep 2026, 01:32 PKT" — the absolute instant, always in Pakistan time.
 *
 * "4m ago" answers "is this recent"; it does not answer "which session is
 * this". For a NAV struck once a day, the second question is the one that
 * matters, so both are shown rather than only the relative one.
 */
export function clock(value) {
  if (!value) return DASH
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return `${parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Karachi',
  })} PKT`
}

/** "4m ago" / "2d ago". Takes seconds. */
export function ago(seconds) {
  if (!isNum(seconds) || seconds < 0) return DASH
  if (seconds < 90) return `${Math.round(seconds)}s ago`
  if (seconds < 5400) return `${Math.round(seconds / 60)}m ago`
  if (seconds < 172800) return `${Math.round(seconds / 3600)}h ago`
  return `${Math.round(seconds / 86400)}d ago`
}

const PKT = 5 * 3600 * 1000

/** "Fri 25 Dec, 9:51 pm", or "Today, 6 pm" / "Tomorrow, 6 pm", in Pakistan time. */
export function shortMoment(value, now = Date.now()) {
  const at = value ? new Date(value).getTime() : NaN
  if (Number.isNaN(at)) return DASH
  // Shifted to Pakistan's clock, so the UTC getters below read local time there.
  const local = new Date(at + PKT)
  const dayOf = (ms) => Math.floor((ms + PKT) / 86400000)
  const gap = dayOf(at) - dayOf(now)
  const date = local.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '')
  const label = gap === 0 ? 'Today' : gap === 1 ? 'Tomorrow' : date
  const hour = local.getUTCHours()
  const minute = local.getUTCMinutes()
  return `${label}, ${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour < 12 ? 'am' : 'pm'}`
}

/**
 * The next scheduled check. The feed names the first one after its last success;
 * once that has passed, the timetable carries on: funds hourly from 6 pm to
 * midnight every day, stocks at 5 pm Monday to Friday.
 */
export function nextSlot(iso, kind = 'stock', now = Date.now()) {
  const given = iso ? new Date(iso).getTime() : NaN
  if (Number.isNaN(given)) return null
  if (given > now) return new Date(given).toISOString()
  const slot = new Date(Math.floor((now + PKT) / 3600000) * 3600000)
  for (;;) {
    slot.setUTCHours(slot.getUTCHours() + 1)
    const hour = slot.getUTCHours()
    const weekday = slot.getUTCDay()
    if (kind === 'fund' ? hour === 0 || hour >= 18 : hour === 17 && weekday > 0 && weekday < 6) {
      return new Date(slot.getTime() - PKT).toISOString()
    }
  }
}

/** Title-case a SHOUTED sector name without mangling short words. */
export function titleCase(value) {
  if (!value) return DASH
  return value
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\band\b/gi, 'and')
    .replace(/\bOf\b/g, 'of')
    .replace(/\b&\b/g, '&')
}

/** "25 Dec": the session or validity date, read in Pakistan time. */
export function dayShort(value) {
  if (!value) return DASH
  const text = String(value)
  const parsed = new Date(text.includes('T') ? text : `${text}T12:00:00+05:00`)
  if (Number.isNaN(parsed.getTime())) return text.slice(0, 10)
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })
}
