import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { TimelineEvent } from '@/types/event'
import type { EventDetail } from '@/types/detail'
import { withBase } from '@/utils/assetUrl'
import { PERIOD_BY_ID } from '@/data/periods'
import { i18n } from '@/i18n'
import { log } from '@/utils/log'

/**
 * Lowercased period names across every registered locale. Used by the
 * search ranker so a KA-language query can match the EN period name and
 * vice versa. New locales registered in src/i18n/index.ts are picked up
 * automatically — nothing to edit here when adding a language.
 */
function getPeriodSearchNames(slug: string): string[] {
  // vue-i18n's message tree is structurally typed per-locale; the outer
  // map is open. Cast at the boundary rather than threading exact types
  // through every layer.
  const msgs = i18n.global.messages.value as Record<string, {
    periods?: Record<string, { name?: string }>
  }>
  const names: string[] = []
  for (const loc of Object.keys(msgs)) {
    const n = msgs[loc]?.periods?.[slug]?.name
    if (typeof n === 'string' && n.length) names.push(n.toLowerCase())
  }
  return names
}

export const useEventsStore = defineStore('events', () => {
  // Events keyed by period (1-13)
  const byPeriod = ref<Record<number, TimelineEvent[]>>({})
  // All events flat list (for search)
  const allEvents = ref<TimelineEvent[]>([])
  const allLoaded = ref(false)
  // Detail cache keyed by slug
  const details = ref<Record<string, EventDetail>>({})

  async function loadPeriod(period: number): Promise<TimelineEvent[]> {
    if (byPeriod.value[period]) {
      log.data('loadPeriod cache hit', { period, count: byPeriod.value[period].length })
      return byPeriod.value[period]
    }
    const t0 = performance.now()
    try {
      const mod = await import(`@/data/events/period-${period}.json`)
      const events: TimelineEvent[] = mod.default ?? mod
      byPeriod.value[period] = events
      log.data('loadPeriod loaded', { period, count: events.length, ms: Math.round(performance.now() - t0) })
      return events
    } catch (e) {
      log.error('loadPeriod failed', { period }, e)
      // Don't permanently cache an empty array so a later retry can succeed.
      return []
    }
  }

  async function loadAll() {
    if (allLoaded.value) {
      log.data('loadAll already loaded', { count: allEvents.value.length })
      return
    }
    const t0 = performance.now()
    const all: TimelineEvent[] = []
    for (let p = 1; p <= 13; p++) {
      const evs = await loadPeriod(p)
      all.push(...evs)
    }
    allEvents.value = all
    allLoaded.value = true
    log.data('loadAll done', { total: all.length, ms: Math.round(performance.now() - t0) })
  }

  /** Look an entry up by slug, loading every period if it isn't cached yet. */
  async function findBySlug(slug: string): Promise<TimelineEvent | null> {
    for (const evs of Object.values(byPeriod.value)) {
      const hit = evs.find(e => e.slug === slug)
      if (hit) return hit
    }
    await loadAll()
    return allEvents.value.find(e => e.slug === slug) ?? null
  }

  /** Returns events for active period ± 1 neighbor */
  function getVisibleEvents(activePeriod: number): TimelineEvent[] {
    const result: TimelineEvent[] = []
    for (let p = Math.max(1, activePeriod - 1); p <= Math.min(13, activePeriod + 1); p++) {
      const evs = byPeriod.value[p]
      if (evs) result.push(...evs)
    }
    return result
  }

  async function loadDetail(slug: string): Promise<EventDetail | null> {
    if (details.value[slug]) {
      log.data('loadDetail cache hit', { slug })
      return details.value[slug]
    }
    const url = withBase(`data/details/${slug}.json`)
    const t0 = performance.now()
    try {
      const res = await fetch(url)
      if (!res.ok) {
        log.warn('loadDetail HTTP', { slug, status: res.status, url })
        return null
      }
      const d: EventDetail = await res.json()
      details.value[slug] = d
      log.data('loadDetail loaded', { slug, ms: Math.round(performance.now() - t0) })
      return d
    } catch (e) {
      log.error('loadDetail failed', { slug, url }, e)
      return null
    }
  }

  /**
   * Relevance-ranked search across `titleEn`, `titleKa` (when present),
   * and the event's containing period name (EN + KA).
   *
   * Tier order — exact > prefix > word-boundary > substring — applied
   * first to event titles, then to period names. Period-name matches
   * are demoted by adding `PERIOD_TIER_OFFSET` so a direct title match
   * always outranks a period-name fallback. See #55, #56.
   *
   * Until events ship with `titleKa`, period-name matching is the main
   * way KA queries (e.g. "პირველი" → events in "პირველი თაობა") return
   * results at all.
   */
  function search(query: string): TimelineEvent[] {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const t0 = performance.now()

    // Unicode-aware word-start boundary so non-ASCII scripts (e.g. Georgian)
    // match word boundaries accurately instead of failing ASCII-only \b.
    const wordBoundary = new RegExp(
      '(^|[^\\p{L}\\p{N}_])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'u',
    )

    function tier(field: string): number {
      if (field === q) return 1
      if (field.startsWith(q)) return 2
      if (wordBoundary.test(field)) return 3
      if (field.includes(q)) return 4
      return Infinity
    }

    // Direct title matches always rank above any period-name match.
    const PERIOD_TIER_OFFSET = 10

    // Cache period-name lookup once per search instead of inside the event loop.
    const periodScoreCache = new Map<number, number>()
    function getPeriodScore(periodId: number): number {
      const cached = periodScoreCache.get(periodId)
      if (cached !== undefined) return cached
      const period = PERIOD_BY_ID[periodId]
      let periodScore = Infinity
      if (period) {
        for (const candidate of getPeriodSearchNames(period.slug)) {
          periodScore = Math.min(periodScore, tier(candidate))
        }
      }
      periodScoreCache.set(periodId, periodScore)
      return periodScore
    }

    type Scored = { event: TimelineEvent; score: number }
    const scored: Scored[] = []
    for (const e of allEvents.value) {
      const en = e.titleEn.toLowerCase()
      const ka = e.titleKa?.toLowerCase() ?? ''
      let score = Math.min(tier(en), ka ? tier(ka) : Infinity)
      if (score === Infinity) {
        const periodScore = getPeriodScore(e.period)
        if (periodScore < Infinity) score = periodScore + PERIOD_TIER_OFFSET
      }
      if (score < Infinity) scored.push({ event: e, score })
    }

    scored.sort((a, b) =>
      a.score - b.score ||
      a.event.titleEn.localeCompare(b.event.titleEn),
    )
    const top = scored.slice(0, 20).map((s) => s.event)
    log.search('search', { query: q, matched: scored.length, returned: top.length, ms: Math.round(performance.now() - t0) })
    return top
  }

  return {
    findBySlug,
    byPeriod,
    allEvents,
    details,
    loadPeriod,
    loadAll,
    getVisibleEvents,
    loadDetail,
    search,
  }
})
