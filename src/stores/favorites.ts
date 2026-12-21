import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { TimelineEvent } from '@/types/event'
import { log } from '@/utils/log'

const STORAGE_KEY = 'tl-geo-favorites'

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed.filter((s): s is string => typeof s === 'string')
  } catch (e) {
    log.warn('favorites load failed', e)
  }
  return []
}

export const useFavoritesStore = defineStore('favorites', () => {
  const slugs = ref<string[]>(loadFavorites())
  log.store('favorites init', { count: slugs.value.length })

  // Cache of event data for display in the favorites list
  const eventCache = ref<Record<string, Pick<TimelineEvent, 'slug' | 'titleEn' | 'titleKa' | 'period'>>>({})

  watch(slugs, (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
      log.store('favorites persisted', { count: val.length })
    } catch (e) {
      log.warn('favorites persist failed', e)
    }
  }, { deep: true })

  function isFavorite(slug: string) {
    return slugs.value.includes(slug)
  }

  function toggle(slug: string, eventData?: Pick<TimelineEvent, 'slug' | 'titleEn' | 'titleKa' | 'period'>) {
    const idx = slugs.value.indexOf(slug)
    if (idx === -1) {
      slugs.value.push(slug)
      if (eventData) eventCache.value[slug] = eventData
      log.store('favorites add', { slug })
    } else {
      slugs.value.splice(idx, 1)
      log.store('favorites remove', { slug })
    }
  }

  function cacheEvent(event: Pick<TimelineEvent, 'slug' | 'titleEn' | 'titleKa' | 'period'>) {
    eventCache.value[event.slug] = event
  }

  return { slugs, eventCache, isFavorite, toggle, cacheEvent }
})
