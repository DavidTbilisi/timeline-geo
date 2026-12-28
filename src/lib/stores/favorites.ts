import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { LocalizedString } from '../types'
import { useTimelineConfig } from '../config'
import { useEventsStore } from './events'
import { log } from '../utils/log'

/** The minimum an event needs to appear in the favorites list. */
export interface FavoriteEntry {
  slug: string
  title: LocalizedString
  period: number
}

/**
 * Storage layout:
 * - `<key>`          → `string[]` of favourite slugs (the original format, kept as is
 *                      so visitors from before entries were stored keep their favourites).
 * - `<key>:entries`  → `Record<slug, FavoriteEntry>`, the display data for those slugs.
 */
export function entriesKey(key: string) {
  return `${key}:entries`
}

function readSlugs(key: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : []
  } catch {
    return []
  }
}

function isEntry(v: unknown): v is FavoriteEntry {
  if (!v || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  return typeof e.slug === 'string' && typeof e.period === 'number' &&
    !!e.title && typeof e.title === 'object'
}

function readEntries(key: string, slugs: string[]): Record<string, FavoriteEntry> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: Record<string, FavoriteEntry> = {}
    for (const slug of slugs) {
      const e = parsed[slug]
      if (isEntry(e) && e.slug === slug) out[slug] = { slug, title: e.title, period: e.period }
    }
    return out
  } catch {
    return {}
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    log.warn('favorites persist failed', e)
  }
}

export const useFavoritesStore = defineStore('favorites', () => {
  const config = useTimelineConfig()
  const STORAGE_KEY = config.storage.favorites
  const ENTRIES_KEY = entriesKey(STORAGE_KEY)

  const slugs = ref<string[]>(readSlugs(STORAGE_KEY))
  // Display data for the favorites list, persisted next to the slugs.
  const eventCache = ref<Record<string, FavoriteEntry>>(readEntries(ENTRIES_KEY, slugs.value))
  log.store('favorites init', {
    count: slugs.value.length,
    entries: Object.keys(eventCache.value).length,
  })

  watch(slugs, (val) => {
    write(STORAGE_KEY, val)
    // Drop entries for slugs that are no longer favourites.
    for (const slug of Object.keys(eventCache.value)) {
      if (!val.includes(slug)) delete eventCache.value[slug]
    }
    log.store('favorites persisted', { count: val.length })
  }, { deep: true })

  watch(eventCache, (val) => write(ENTRIES_KEY, val), { deep: true })

  // Slugs saved before entries were stored (or added without event data) have no
  // display data yet: fill it in from events as their periods load.
  const eventsStore = useEventsStore()
  // Watch only which periods are loaded: a deep watch would walk every laid-out event.
  watch(
    [() => Object.keys(eventsStore.byPeriod).length, () => slugs.value.length],
    () => {
      const missing = slugs.value.filter((s) => !eventCache.value[s])
      if (!missing.length) return
      for (const events of Object.values(eventsStore.byPeriod)) {
        for (const ev of events) {
          if (missing.includes(ev.slug)) cacheEvent({ slug: ev.slug, title: ev.title, period: ev.period })
        }
      }
    },
    { immediate: true },
  )

  function isFavorite(slug: string) {
    return slugs.value.includes(slug)
  }

  function toggle(slug: string, eventData?: FavoriteEntry) {
    const idx = slugs.value.indexOf(slug)
    if (idx === -1) {
      slugs.value.push(slug)
      if (eventData) cacheEvent(eventData)
      log.store('favorites add', { slug })
    } else {
      slugs.value.splice(idx, 1)
      log.store('favorites remove', { slug })
    }
  }

  function cacheEvent(event: FavoriteEntry) {
    eventCache.value[event.slug] = { slug: event.slug, title: event.title, period: event.period }
  }

  return { slugs, eventCache, isFavorite, toggle, cacheEvent }
})
