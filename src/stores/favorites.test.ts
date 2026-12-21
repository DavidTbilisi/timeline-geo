import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { useFavoritesStore } from './favorites'

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v) },
    removeItem: (k: string) => { data.delete(k) },
    clear: () => { data.clear() },
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() { return data.size },
  }
}

describe('useFavoritesStore', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    setActivePinia(createPinia())
  })

  it('falls back to empty list when localStorage contains corrupted JSON', () => {
    vi.stubGlobal('localStorage', createMemoryStorage({ 'tl-geo-favorites': '{not-json' }))
    setActivePinia(createPinia())
    const fav = useFavoritesStore()
    expect(fav.slugs).toEqual([])
  })

  it('filters out non-string entries from stored JSON', () => {
    vi.stubGlobal('localStorage', createMemoryStorage({ 'tl-geo-favorites': JSON.stringify(['adam', 42, null, 'flood']) }))
    setActivePinia(createPinia())
    const fav = useFavoritesStore()
    expect(fav.slugs).toEqual(['adam', 'flood'])
  })

  it('toggles favorites and persists changes', async () => {
    const fav = useFavoritesStore()
    fav.toggle('adam', { slug: 'adam', titleEn: 'Adam', titleKa: null, period: 1 })
    expect(fav.isFavorite('adam')).toBe(true)
    await nextTick()
    expect(JSON.parse(localStorage.getItem('tl-geo-favorites') ?? '[]')).toEqual(['adam'])
    fav.toggle('adam')
    expect(fav.isFavorite('adam')).toBe(false)
  })
})
