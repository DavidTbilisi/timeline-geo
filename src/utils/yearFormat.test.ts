import { describe, it, expect } from 'vitest'
import { formatYear, formatYearRange, formatEventDates } from './yearFormat'

const t = (k: string) => (k === 'timeline.bc' ? 'BC' : k === 'timeline.ad' ? 'AD' : k)
const tKa = (k: string) => (k === 'timeline.bc' ? 'ძვ.წ.' : k === 'timeline.ad' ? 'ახ.წ.' : k)

describe('formatYear', () => {
  it('formats BC, year 0, and AD years', () => {
    expect(formatYear(-1446, t)).toBe('1446 BC')
    expect(formatYear(0, t)).toBe('1 BC')
    expect(formatYear(31, t)).toBe('31 AD')
  })
})

describe('formatYearRange', () => {
  it('shares era suffix when both years are on the same side', () => {
    expect(formatYearRange(-1550, -1375, t)).toBe('1550–1375 BC')
    expect(formatYearRange(30, 100, t)).toBe('30–100 AD')
  })

  it('prints both suffixes across BC/AD and normalizes order', () => {
    expect(formatYearRange(31, -4, t)).toBe('4 BC–31 AD')
  })
})

describe('formatEventDates', () => {
  it('strips HTML, age suffix, and localizes BC/AD for Georgian fallback', () => {
    expect(formatEventDates('3954&ndash;3024 <span>BC</span> (930)', null, 'ka', tKa))
      .toBe('3954–3024 ძვ.წ.')
    expect(formatEventDates('3954&ndash;3024 <span>BC</span> (930)', null, 'en', t))
      .toBe('3954–3024 BC')
  })

  it('prefers datesKa when present in ka locale', () => {
    expect(formatEventDates('100 BC', '100 ძვ.წ. (50)', 'ka', tKa))
      .toBe('100 ძვ.წ.')
  })
})
