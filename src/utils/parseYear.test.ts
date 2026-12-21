import { describe, it, expect } from 'vitest'
import { parseYear } from './parseYear'

describe('parseYear', () => {
  it('returns null for empty input and NaN for non-numeric input', () => {
    expect(parseYear('')).toBeNull()
    expect(parseYear('   ')).toBeNull()
    expect(parseYear('abc')).toBeNaN()
  })

  it('parses English BC/AD forms', () => {
    expect(parseYear('1500 BC')).toBe(-1500)
    expect(parseYear('1500bc')).toBe(-1500)
    expect(parseYear('B.C. 1500')).toBe(-1500)
    expect(parseYear('30 AD')).toBe(30)
    expect(parseYear('30 CE')).toBe(30)
    expect(parseYear('-586')).toBe(-586)
  })

  it('parses Georgian era suffixes', () => {
    expect(parseYear('ძვ.წ. 1500')).toBe(-1500)
    expect(parseYear('ახ.წ. 30')).toBe(30)
  })

  it('respects defaultBC when no suffix is given', () => {
    expect(parseYear('500', true)).toBe(-500)
    expect(parseYear('500', false)).toBe(500)
  })
})
