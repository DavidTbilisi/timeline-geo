import { describe, it, expect } from 'vitest'
import { nearestOffscreen, packRows, tickStep } from '@lib/layout'

describe('explorer layout helpers', () => {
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
})
