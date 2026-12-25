import { describe, expect, it } from 'vitest'
import { nextSlot, shortMoment } from './format'

const at = (s) => new Date(s).getTime()

describe('refresh times, in Pakistan time', () => {
  it('names the day and hour', () => {
    const now = at('2026-12-26T01:00:00+05:00')
    expect(shortMoment('2026-12-25T21:51:08+05:00', now)).toBe('Fri 25 Dec, 9:51 pm')
    expect(shortMoment('2026-12-28T17:00:00+05:00', now)).toBe('Mon 28 Dec, 5 pm')
    expect(shortMoment('2026-12-26T18:00:00+05:00', now)).toBe('Today, 6 pm')
    expect(shortMoment('2026-12-27T00:00:00+05:00', now)).toBe('Tomorrow, 12 am')
    expect(shortMoment(null, now)).toBe('—')
  })

  it('keeps a future time and moves a missed one to the next scheduled check', () => {
    const now = at('2026-12-26T01:00:00+05:00') // a Saturday
    const to = (iso, kind, t = now) => at(nextSlot(iso, kind, t))
    expect(to('2026-12-28T17:00:00+05:00', 'stock')).toBe(at('2026-12-28T17:00:00+05:00'))
    expect(to('2026-12-25T00:00:00+05:00', 'fund')).toBe(at('2026-12-26T18:00:00+05:00'))
    expect(to('2026-12-25T00:00:00+05:00', 'fund', at('2026-12-26T21:30:00+05:00'))).toBe(at('2026-12-26T22:00:00+05:00'))
    expect(to('2026-12-25T00:00:00+05:00', 'fund', at('2026-12-26T23:10:00+05:00'))).toBe(at('2026-12-27T00:00:00+05:00'))
    expect(to('2026-12-25T17:00:00+05:00', 'stock')).toBe(at('2026-12-28T17:00:00+05:00'))
  })
})
