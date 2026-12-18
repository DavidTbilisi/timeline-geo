import data from '@/data/relations.json'
import { useEventsStore } from '@/stores/events'
import { useI18n } from 'vue-i18n'

/**
 * Family relationships (src/data/relations.json) for the person views:
 * genealogy tree, family connections and compare. Only parent links are
 * stored; siblings, half-siblings, children and spouses are derived.
 */
type Parents = { father?: string; mother?: string; source?: string }
const PEOPLE = (data as { people: Record<string, Parents> }).people
const FEMALE = new Set((data as { female: string[] }).female)

export type RelationKind =
  | 'father' | 'mother' | 'son' | 'daughter' | 'brother' | 'sister'
  | 'halfBrother' | 'halfSister' | 'spouse'

export interface Relative {
  /** Dataset slug when the person is on the timeline, else null. */
  slug: string | null
  name: string
  relation: RelationKind
  female: boolean
  source?: string
}

const isSlug = (v: string) => /^[a-z0-9-]+$/.test(v)
export const isFemale = (ref: string) => FEMALE.has(ref)

export function hasFamily(slug: string): boolean {
  if (PEOPLE[slug]) return true
  return Object.values(PEOPLE).some(p => p.father === slug || p.mother === slug)
}

export function useRelations() {
  const eventsStore = useEventsStore()
  const { locale } = useI18n()

  function nameOf(ref: string): string {
    if (!isSlug(ref)) return ref
    const e = eventsStore.allEvents.find(x => x.slug === ref)
      ?? Object.values(eventsStore.byPeriod).flat().find(x => x.slug === ref)
    if (!e) {
      // Relatives can live in other periods: load the full dataset lazily
      // (only when a name is actually needed) and re-render reactively.
      void eventsStore.loadAll()
      return ref
    }
    return locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn
  }

  function make(ref: string, relation: RelationKind, source?: string): Relative {
    return { slug: isSlug(ref) ? ref : null, name: nameOf(ref), relation, female: isFemale(ref), source }
  }

  function parents(slug: string): Relative[] {
    const p = PEOPLE[slug]
    if (!p) return []
    const out: Relative[] = []
    if (p.father) out.push(make(p.father, 'father', p.source))
    if (p.mother) out.push(make(p.mother, 'mother', p.source))
    return out
  }

  function siblings(slug: string): Relative[] {
    const me = PEOPLE[slug]
    if (!me || (!me.father && !me.mother)) return []
    return Object.entries(PEOPLE)
      .filter(([s, p]) => s !== slug && (
        (me.father && p.father === me.father) || (me.mother && p.mother === me.mother)))
      .map(([s, p]) => {
        const full = p.father === me.father && (!me.mother || !p.mother || p.mother === me.mother)
        const f = isFemale(s)
        const rel: RelationKind = full ? (f ? 'sister' : 'brother') : (f ? 'halfSister' : 'halfBrother')
        return make(s, rel, p.source)
      })
  }

  function children(slug: string): Relative[] {
    return Object.entries(PEOPLE)
      .filter(([, p]) => p.father === slug || p.mother === slug)
      .map(([s, p]) => make(s, isFemale(s) ? 'daughter' : 'son', p.source))
  }

  function spouses(slug: string): Relative[] {
    const seen = new Set<string>()
    for (const p of Object.values(PEOPLE)) {
      if (p.father === slug && p.mother) seen.add(p.mother)
      if (p.mother === slug && p.father) seen.add(p.father)
    }
    return [...seen].map(r => make(r, 'spouse'))
  }

  /** Everyone directly connected, closest first (parents, spouses, siblings, children). */
  function connections(slug: string): Relative[] {
    return [...parents(slug), ...spouses(slug), ...siblings(slug), ...children(slug)]
  }

  /** How `b` relates to `a` (e.g. "brother"), if directly connected. */
  function relationBetween(a: string, b: string): Relative | null {
    return connections(a).find(r => r.slug === b) ?? null
  }

  return { parents, siblings, children, spouses, connections, relationBetween, nameOf, source: (s: string) => PEOPLE[s]?.source }
}
