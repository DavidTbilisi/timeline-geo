<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useEventDates } from '../../composables/useEventDates'
import { lineageOf } from '../../layout'
import { htmlToPlainText } from '../../utils/htmlText'

/**
 * A person's genealogy as a page: every recorded generation above and below
 * them, nearest first. A name opens that relative's genealogy.
 */
const props = defineProps<{ person: LaidOutEvent | null }>()
const emit = defineEmits<{ pick: [slug: string, periodId: number] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const eventsStore = useEventsStore()
const dateLabel = useEventDates()

const lines = computed(() => {
  if (props.person?.kind !== 'person') return []
  const lineage = lineageOf(props.person, eventsStore.allEvents)
  return (['ancestors', 'descendants'] as const)
    .map((id) => ({ id, rows: lineage[id].flatMap((people, i) => people.map((e) => ({ generation: i + 1, e }))) }))
    .filter((line) => line.rows.length)
})
/** A row's dates without the age in brackets some labels end with: the Lived column shows it. */
const dates = (e: LaidOutEvent) => htmlToPlainText(dateLabel(e)).replace(/\s*\([^)]*\)$/, '')
const parentNames = (e: LaidOutEvent) =>
  eventsStore.allEvents.filter((p) => e.parents?.includes(p.slug)).map((p) => l(p.title)).join(', ')
</script>

<template>
  <section class="tlx-workspace tlx-lineage" data-testid="explorer-genealogy" :aria-label="t('explorer.notes.family.label')">
    <p class="tlx-label">{{ t('explorer.notes.family.label') }}</p>
    <template v-if="person">
      <h2 class="tlx-serif">{{ l(person.title) }}</h2>
      <p class="tlx-hint">{{ htmlToPlainText(dateLabel(person)) }}&nbsp;&nbsp;·&nbsp;&nbsp;{{ l(config.byId[person.period]?.name) }}</p>
    </template>
    <p class="tlx-hint">{{ t(lines.length ? 'explorer.genealogy.hint' : 'explorer.genealogy.empty') }}</p>

    <div v-for="line in lines" :key="line.id" class="tlx-card" :data-testid="`explorer-genealogy-${line.id}`">
      <p class="tlx-label">{{ t(`explorer.genealogy.${line.id}`) }}&nbsp;&nbsp;·&nbsp;&nbsp;{{ line.rows.length }}</p>
      <table>
        <thead>
          <tr>
            <th scope="col">{{ t('explorer.genealogy.generation') }}</th>
            <th scope="col">{{ t('explorer.genealogy.name') }}</th>
            <th v-if="line.id === 'descendants'" scope="col">{{ t('explorer.family.parents') }}</th>
            <th scope="col">{{ t('explorer.genealogy.dates') }}</th>
            <th scope="col">{{ t('explorer.genealogy.lived') }}</th>
            <th scope="col">{{ t('explorer.period') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="{ generation, e } in line.rows" :key="e.slug">
            <td>{{ generation }}</td>
            <td><button type="button" :data-slug="e.slug" @click="emit('pick', e.slug, e.period)">{{ l(e.title) }}</button></td>
            <td v-if="line.id === 'descendants'">{{ parentNames(e) }}</td>
            <td>{{ dates(e) }}</td>
            <td>{{ e.end > e.start ? t('explorer.stats.approxYears', { n: e.end - e.start }) : '–' }}</td>
            <td>{{ l(config.byId[e.period]?.name) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
