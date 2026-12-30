import { describe, it, expect } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { resolveConfig } from '@lib/config/resolve'
import { setActiveConfig } from '@lib/config/inject'
import { useEventsStore } from '@lib/stores/events'
import type { TimelineEventInput } from '@lib/types'
import { minimalConfig } from './fixtures/minimalConfig'

const entry = (id: number, period: number, title: string): TimelineEventInput =>
  ({ id, slug: `e${id}`, period, start: 0, end: 0, type: 'minor', title: { en: title } })

// periods 1 and 2 of the minimal config
const ENTRIES = [
  entry(1, 1, 'King Alfonso'),
  entry(2, 2, 'Saul Anointed King'),
  entry(3, 2, 'Seeking Refuge'),
  entry(4, 1, 'King'),
  entry(5, 1, 'Jacques Lefèvre'),
  { ...entry(6, 1, 'Agoliath'), title: { en: 'Agoliath', ka: 'აგოლიათე' } },
  { ...entry(7, 1, 'David and Goliath'), title: { en: 'David and Goliath', ka: 'დავითი და გოლიათი' } },
]

async function titles(query: string, nearPeriod?: number) {
  setActivePinia(createPinia())
  setActiveConfig(resolveConfig(minimalConfig({
    locales: { default: 'en', available: ['en', 'ka'] },
    loaders: { events: async (period) => ENTRIES.filter((e) => e.period === period), detail: async () => null },
  })))
  const store = useEventsStore()
  await store.loadAll()
  return store.search(query, 20, nearPeriod).map((e) => e.title.en)
}

describe('events store: search', () => {
  it('ranks by how the title matches when no period is on screen', async () => {
    expect(await titles('king')).toEqual(['King', 'King Alfonso', 'Saul Anointed King', 'Seeking Refuge'])
  })

  it('lists the matches of the period on screen right after an exact title', async () => {
    expect(await titles('king', 2)).toEqual(['King', 'Saul Anointed King', 'Seeking Refuge', 'King Alfonso'])
  })

  it('ignores accents in the query and in the titles', async () => {
    expect(await titles('lefevre')).toEqual(['Jacques Lefèvre'])
    expect(await titles('Lefèvre')).toEqual(['Jacques Lefèvre'])
  })

  it('ranks a word start before the middle of a word in a title that is not in Latin letters', async () => {
    expect(await titles('გოლიათ')).toEqual(['David and Goliath', 'Agoliath'])
  })
})
