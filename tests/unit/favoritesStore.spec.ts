import { describe, it, expect, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { resolveConfig } from '@lib/config/resolve'
import { setActiveConfig } from '@lib/config/inject'
import { useFavoritesStore, entriesKey, type FavoriteEntry } from '@lib/stores/favorites'
import { useEventsStore } from '@lib/stores/events'
import type { TimelineEventInput } from '@lib/types'
import { minimalConfig } from './fixtures/minimalConfig'

const KEY = 'test-favorites'
const ENTRIES = entriesKey(KEY)

const abraham: FavoriteEntry = { slug: 'abraham', title: { en: 'Abraham' }, period: 1 }
const moses: FavoriteEntry = { slug: 'moses', title: { en: 'Moses' }, period: 2 }

function event(slug: string, title: string, period: number): TimelineEventInput {
  return { id: slug.length, slug, period, start: -900, end: -900, title: { en: title } } as TimelineEventInput
}

/** A fresh Pinia + config each call: the equivalent of a page reload. */
function load(events: Record<number, TimelineEventInput[]> = {}) {
  setActivePinia(createPinia())
  setActiveConfig(resolveConfig(minimalConfig({
    storage: { favorites: KEY },
    loaders: { events: async (p: number) => events[p] ?? [], detail: async () => null },
  })))
  return useFavoritesStore()
}

const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null')

describe('favorites store: persistence', () => {
  beforeEach(() => localStorage.clear())

  it('saves slugs and their display entries', async () => {
    const fav = load()
    fav.toggle(abraham.slug, abraham)
    fav.toggle(moses.slug, moses)
    await nextTick()

    expect(stored(KEY)).toEqual(['abraham', 'moses'])
    expect(stored(ENTRIES)).toEqual({ abraham, moses })
  })

  it('restores entries after a reload, so the favorites list is not empty', async () => {
    const fav = load()
    fav.toggle(abraham.slug, abraham)
    await nextTick()

    const reloaded = load()
    expect(reloaded.slugs).toEqual(['abraham'])
    expect(reloaded.eventCache.abraham).toEqual(abraham)
    expect(reloaded.isFavorite('abraham')).toBe(true)
  })

  it('removes the entry when an event is un-favourited', async () => {
    const fav = load()
    fav.toggle(abraham.slug, abraham)
    fav.toggle(moses.slug, moses)
    await nextTick()
    fav.toggle(abraham.slug)
    await nextTick()

    expect(stored(KEY)).toEqual(['moses'])
    expect(stored(ENTRIES)).toEqual({ moses })
    expect(load().eventCache).toEqual({ moses })
  })

  it('keeps reading the old slug-only key and fills entries in as events load', async () => {
    localStorage.setItem(KEY, JSON.stringify(['abraham']))
    const fav = load({ 1: [event('abraham', 'Abraham', 1), event('isaac', 'Isaac', 1)] })
    expect(fav.slugs).toEqual(['abraham'])
    expect(fav.eventCache).toEqual({})

    await useEventsStore().loadPeriod(1)
    await nextTick()

    expect(fav.eventCache).toEqual({ abraham })
    expect(stored(ENTRIES)).toEqual({ abraham })
  })

  it('ignores corrupt or mismatched stored entries', () => {
    localStorage.setItem(KEY, JSON.stringify(['abraham', 'moses']))
    localStorage.setItem(ENTRIES, JSON.stringify({
      abraham: { slug: 'abraham', title: 'not-an-object', period: 1 },
      moses,
      stale: { slug: 'stale', title: { en: 'Stale' }, period: 3 },
    }))
    expect(load().eventCache).toEqual({ moses })

    localStorage.setItem(ENTRIES, '{not json')
    expect(load().eventCache).toEqual({})
  })
})
