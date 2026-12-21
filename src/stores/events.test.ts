import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useEventsStore } from './events'
import type { TimelineEvent } from '@/types/event'

function makeEvent(overrides: Partial<TimelineEvent>): TimelineEvent {
  return {
    id: 1,
    slug: 'test',
    titleEn: 'Test Event',
    titleKa: null,
    datesEn: '1000 BC',
    datesKa: null,
    period: 1,
    kind: 'event',
    type: 'major',
    start: -1000,
    end: -999,
    left: 0,
    width: 100,
    hoverWidth: 100,
    laneTop: 0,
    laneWidth: 100,
    ...overrides,
  } as TimelineEvent
}

describe('useEventsStore.search', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('ranks exact > prefix > word-boundary > substring matches', () => {
    const store = useEventsStore()
    store.allEvents = [
      makeEvent({ id: 1, slug: 'sub', titleEn: 'Proadam' }),
      makeEvent({ id: 2, slug: 'word', titleEn: 'Fall of Adam' }),
      makeEvent({ id: 3, slug: 'prefix', titleEn: 'Adam and Eve' }),
      makeEvent({ id: 4, slug: 'exact', titleEn: 'Adam' }),
    ]
    const results = store.search('adam').map(e => e.slug)
    expect(results).toEqual(['exact', 'prefix', 'word', 'sub'])
  })

  it('matches Georgian word boundaries properly', () => {
    const store = useEventsStore()
    store.allEvents = [
      makeEvent({ id: 1, slug: 'sub', titleEn: 'A', titleKa: 'საბავშვო' }),
      makeEvent({ id: 2, slug: 'word', titleEn: 'B', titleKa: 'წარღვნის დასაწყისი და აბრაამი' }),
      makeEvent({ id: 3, slug: 'exact', titleEn: 'C', titleKa: 'აბრაამი' }),
    ]
    const results = store.search('აბრაამი').map(e => e.slug)
    expect(results).toEqual(['exact', 'word'])
  })

  it('falls back to period name matches below direct title matches', () => {
    const store = useEventsStore()
    store.allEvents = [
      makeEvent({ id: 1, slug: 'period-match', titleEn: 'Unrelated', period: 1 }),
      makeEvent({ id: 2, slug: 'title-match', titleEn: 'First Generation Event', period: 2 }),
    ]
    const results = store.search('first').map(e => e.slug)
    expect(results).toEqual(['title-match', 'period-match'])
  })
})
