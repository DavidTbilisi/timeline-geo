import { describe, it, expect } from 'vitest'
import { ageAt, familyOf, lineageOf, median, nearestOffscreen, packRows, parseYear, tickStep } from '@lib/layout'

describe('explorer layout helpers', () => {
  it('reads an age off a bar in whole years, from birth to the end of the life', () => {
    expect(ageAt(91, 2, 120)).toBe(45)
    expect(ageAt(-3, 2, 120)).toBe(0)
    expect(ageAt(500, 2, 120)).toBe(120) // a short life is drawn wider than its years
  })

  it('packs overlapping boxes into separate rows and reuses a row once it is free', () => {
    const boxes = [
      { left: 0, right: 100 },
      { left: 50, right: 150 },
      { left: 60, right: 90 },
      { left: 120, right: 200 },
    ]
    expect(packRows(boxes)).toEqual([0, 1, 2, 0])
  })

  it('keeps the gap between neighbours and preserves input order', () => {
    expect(packRows([{ left: 100, right: 200 }, { left: 0, right: 95 }], 10)).toEqual([1, 0])
    expect(packRows([{ left: 100, right: 200 }, { left: 0, right: 90 }], 10)).toEqual([0, 0])
    expect(packRows([])).toEqual([])
  })

  it('picks the smallest round step that keeps ticks apart', () => {
    expect(tickStep(4.4)).toBe(25)
    expect(tickStep(110)).toBe(1)
    expect(tickStep(1.1)).toBe(100)
    expect(tickStep(0.01)).toBe(1000)
  })

  it('points to the nearest entry in each direction, but only while none is on screen', () => {
    const view = { left: 100, right: 200, top: 100, bottom: 200 }
    const box = (left: number, top: number) => ({ left, right: left + 20, top, bottom: top + 20 })
    // far left, near left, right (and higher up), below in the same columns
    expect(nearestOffscreen(view, [box(0, 120), box(60, 120), box(300, 0), box(150, 400)])).toEqual({ left: 1, right: 2, down: 3 })
    expect(nearestOffscreen(view, [box(0, 120), box(150, 150)])).toEqual({})
    expect(nearestOffscreen(view, [])).toEqual({})
  })

  it('takes the middle value, or the mean of the two middle values', () => {
    expect(median([120, 126, 123])).toBe(123)
    expect(median([110, 120, 80, 100])).toBe(105)
    expect(median([])).toBeNaN()
  })

  it('reads a typed year, taking the period’s era for a bare number', () => {
    const labels = { bc: 'ძვ.წ.', ad: 'ახ.წ.' }
    expect(parseYear('1500', labels, true)).toBe(-1500)
    expect(parseYear('1500', labels, false)).toBe(1500)
    expect(parseYear(' 30 AD ', labels, true)).toBe(30)
    expect(parseYear('1446 bc', labels, false)).toBe(-1446)
    expect(parseYear('1446 ძვ.წ.', labels, false)).toBe(-1446)
    expect(parseYear('-4', labels, false)).toBe(-4)
    expect(parseYear('soon', labels, true)).toBeNull()
    expect(parseYear('12 apples', labels, true)).toBeNull()
  })
})

describe('familyOf', () => {
  const all = [
    { slug: 'amram', start: -1582 },
    { slug: 'miriam', start: -1531, parents: ['amram'] },
    { slug: 'aaron', start: -1529, parents: ['amram', 'jochebed'] },
    { slug: 'moses', start: -1526, parents: ['amram', 'jochebed'] },
    { slug: 'eleazar', start: -1463, parents: ['aaron'] },
    { slug: 'joshua', start: -1468 },
  ]
  const slugs = (list: { slug: string }[]) => list.map((e) => e.slug)

  it('finds parents with an entry, siblings by a shared parent, and children', () => {
    const moses = familyOf(all[3], all)
    expect(slugs(moses.parents)).toEqual(['amram'])
    expect(slugs(moses.siblings)).toEqual(['miriam', 'aaron'])
    expect(moses.children).toEqual([])
    expect(slugs(familyOf(all[2], all).children)).toEqual(['eleazar'])
  })

  it('finds nobody for a person without links', () => {
    expect(familyOf(all[5], all)).toEqual({ parents: [], siblings: [], children: [] })
  })

  it('walks every generation up and down, nearest first', () => {
    const rows = (generations: { slug: string }[][]) => generations.map(slugs)
    const eleazar = lineageOf(all[4], all)
    expect(rows(eleazar.ancestors)).toEqual([['aaron'], ['amram']])
    expect(eleazar.descendants).toEqual([])
    expect(rows(lineageOf(all[0], all).descendants)).toEqual([['miriam', 'aaron', 'moses'], ['eleazar']])
  })

  it('lists a relative once and stops on a loop', () => {
    // b is both a's child and a's grandchild (through c); a also lists b as a parent.
    const loop = [
      { slug: 'a', start: 1, parents: ['b'] },
      { slug: 'b', start: 3, parents: ['a', 'c'] },
      { slug: 'c', start: 2, parents: ['a'] },
    ]
    expect(lineageOf(loop[0], loop).descendants.map(slugs)).toEqual([['c', 'b']])
    expect(lineageOf(loop[0], loop).ancestors.map(slugs)).toEqual([['b'], ['c']])
  })
})
