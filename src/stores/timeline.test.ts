import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTimelineStore } from './timeline'
import { PERIODS } from '@/data/periods'

describe('useTimelineStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('clamps zoom to [ZOOM_MIN, ZOOM_MAX]', () => {
    const tl = useTimelineStore()
    tl.setZoom(100)
    expect(tl.zoom).toBe(tl.ZOOM_MAX)
    tl.setZoom(0.01)
    expect(tl.zoom).toBe(tl.ZOOM_MIN)
    tl.stepZoom(1)
    expect(tl.zoom).toBe(0.5)
  })

  it('detects activePeriod from canonical scroll position', () => {
    const tl = useTimelineStore()
    tl.setViewportWidth(1000)
    const targetPeriod = PERIODS[2] // period 3
    tl.setScroll(targetPeriod.startPx)
    expect(tl.activePeriod).toBe(3)
  })

  it('counts and clears active filters', () => {
    const tl = useTimelineStore()
    expect(tl.activeFilterCount).toBe(0)
    tl.filters.from = -2000
    tl.filters.events = false
    expect(tl.activeFilterCount).toBe(2)
    tl.clearFilters()
    expect(tl.activeFilterCount).toBe(0)
    expect(tl.filters.from).toBeNull()
    expect(tl.filters.events).toBe(true)
  })
})
