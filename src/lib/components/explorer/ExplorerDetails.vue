<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { EventDetail, LaidOutEvent, ResolvedPeriod } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { resolveAsset } from '../../theme'
import type { Family } from '../../layout'
import { useEventsStore } from '../../stores/events'
import { useFavoritesStore } from '../../stores/favorites'
import { useEventDates } from '../../composables/useEventDates'
import { htmlToPlainText } from '../../utils/htmlText'

const props = defineProps<{ event: LaidOutEvent | null; period: ResolvedPeriod; family?: Family<LaidOutEvent> | null }>()
const emit = defineEmits<{ select: [slug: string, periodId: number]; open: [slug: string]; compare: []; family: [] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const eventsStore = useEventsStore()
const favStore = useFavoritesStore()
const dateLabel = useEventDates()

const detail = ref<EventDetail | null>(null)
watch(() => props.event?.slug, async (slug) => {
  detail.value = null
  if (!slug) return
  const loaded = await eventsStore.loadDetail(slug)
  if (slug === props.event?.slug) detail.value = loaded
}, { immediate: true })

const person = computed(() => props.event?.kind === 'person')
const periodName = computed(() => l(props.period.name))
const overview = computed(() =>
  htmlToPlainText(l(detail.value?.description))
  || t(person.value ? 'explorer.overviewPerson' : 'explorer.overviewEvent', { period: periodName.value }),
)
const region = computed(() => config.regions.find((r) => r.id === props.event?.region))
// Enlarged map: at any background size, the point x% y% of the image sits at x% y% of the box, so the marker needs no more maths.
const map = computed(() => {
  const at = region.value?.map
  const image = config.assets.regionMap
  if (!at || !image) return null
  return {
    box: { backgroundImage: `url("${resolveAsset(config, image)}")`, backgroundPosition: `${at.x}% ${at.y}%` },
    marker: { left: `${at.x}%`, top: `${at.y}%` },
  }
})
const saved = computed(() => !!props.event && favStore.isFavorite(props.event.slug))
function toggleSaved() {
  const e = props.event
  if (e) favStore.toggle(e.slug, { slug: e.slug, title: e.title, period: e.period })
}

// Parents first, then siblings, then children; the first four, the rest are in the family tree.
const relatives = computed(() => {
  const f = props.family
  if (!f) return []
  return [
    ...f.parents.map((event) => ({ event, role: 'parent' })),
    ...f.siblings.map((event) => ({ event, role: 'sibling' })),
    ...f.children.map((event) => ({ event, role: 'child' })),
  ]
})

// Related entries carry no dates; take them from whichever periods are loaded.
const loadedEvents = computed(() => new Map(Object.values(eventsStore.byPeriod).flat().map((e) => [e.slug, e])))
// The first four; the full list is in the detail overlay's Related tab.
const related = computed(() =>
  (detail.value?.related ?? []).slice(0, 4).map((r) => ({ ...r, event: loadedEvents.value.get(r.slug) })),
)
async function pickRelated(slug: string) {
  const periodId = loadedEvents.value.get(slug)?.period ?? (await eventsStore.loadDetail(slug))?.period
  if (periodId != null) emit('select', slug, periodId)
}
</script>

<template>
  <aside class="tlx-details" data-testid="explorer-details">
    <template v-if="event">
      <div class="tlx-details-top">
        <p class="tlx-label">{{ t(person ? 'explorer.selectedPerson' : 'explorer.selectedEvent') }}</p>
        <button type="button" :aria-pressed="saved" @click="toggleSaved">{{ t(saved ? 'explorer.saved' : 'explorer.save') }}</button>
      </div>
      <h2 class="tlx-serif">{{ l(event.title) }}</h2>
      <p class="tlx-details-date">{{ htmlToPlainText(dateLabel(event)) }}</p>
      <div class="tlx-kinds">
        <p class="tlx-label tlx-kind">{{ t(person ? 'explorer.person' : 'explorer.event') }}</p>
        <button v-if="person && event.end > event.start" type="button" data-testid="explorer-compare-open" @click="emit('compare')">
          {{ t('explorer.compare.label') }}
        </button>
      </div>

      <p class="tlx-label">{{ t('explorer.overview') }}</p>
      <p class="tlx-details-body">{{ overview }}</p>
      <div v-if="relatives.length" class="tlx-family" data-testid="explorer-family-list">
        <p class="tlx-label">{{ t('explorer.family.title') }}</p>
        <ul>
          <li v-for="r in relatives.slice(0, 4)" :key="r.event.slug">
            <button type="button" @click="emit('select', r.event.slug, r.event.period)">
              {{ l(r.event.title) }}<span>{{ t(`explorer.family.${r.role}`) }}</span>
            </button>
          </li>
        </ul>
        <button type="button" class="tlx-family-open" data-testid="explorer-family-open" @click="emit('family')">
          {{ t('explorer.family.view') }}&nbsp;&nbsp;→
        </button>
      </div>
      <hr />
      <dl class="tlx-facts">
        <div>
          <dt class="tlx-label">{{ t('explorer.period') }}</dt>
          <dd>{{ periodName }}</dd>
        </div>
        <div>
          <dt class="tlx-label">{{ t('explorer.dateInTimeline') }}</dt>
          <dd>{{ htmlToPlainText(dateLabel(event)) }}</dd>
        </div>
        <div v-if="region" data-testid="explorer-region">
          <dt class="tlx-label">{{ t('explorer.region') }}</dt>
          <dd>{{ l(region.name) }}</dd>
          <dd v-if="map" class="tlx-map" data-testid="explorer-map">
            <div aria-hidden="true" :style="map.box"><span :style="map.marker" /></div>
            {{ t('explorer.regionNote') }}
          </dd>
        </div>
      </dl>
      <button type="button" class="tlx-details-open" @click="emit('open', event.slug)">
        {{ t(person ? 'explorer.explorePerson' : 'explorer.exploreEvent') }}
      </button>

      <div v-if="related.length" class="tlx-related">
        <p class="tlx-label">{{ t('explorer.related') }}</p>
        <ul>
          <li v-for="r in related" :key="r.slug">
            <button type="button" @click="pickRelated(r.slug)">
              {{ l(r.title) }}
              <span v-if="r.event">{{ htmlToPlainText(dateLabel(r.event)) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </template>
    <p v-else class="tlx-details-body">{{ t('explorer.nothingSelected') }}</p>

    <p class="tlx-details-note">{{ t('explorer.datesNote') }}</p>
  </aside>
</template>
