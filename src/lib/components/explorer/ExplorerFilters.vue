<script setup lang="ts">
import { reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatYear, parseYear } from '../../layout'
import { useLocalized } from '../../i18n'
import type { Region } from '../../types'

/** What the Explorer canvas shows: a year range (null = open end), one region (null = all) and which bands. */
export interface ExplorerFilterState {
  from: number | null
  to: number | null
  region: string | null
  people: boolean
  events: boolean
}

/** The "Filter timeline" popover (Figma "Timeline / Expanded filters"). Nothing changes until it is applied. */
const props = defineProps<{ state: ExplorerFilterState; bcByDefault: boolean; regions: Region[] }>()
const emit = defineEmits<{ apply: [state: ExplorerFilterState]; close: [] }>()

const { t } = useI18n()
const { l } = useLocalized()
const labels = () => ({ bc: t('timeline.bc'), ad: t('timeline.ad') })
const shown = (year: number | null) => (year == null ? '' : formatYear(year, labels()))
const draft = reactive({
  from: shown(props.state.from),
  to: shown(props.state.to),
  region: props.state.region,
  people: props.state.people,
  events: props.state.events,
})
const year = (text: string) => (text.trim() ? parseYear(text, labels(), props.bcByDefault) : null)
const invalid = (text: string) => !!text.trim() && year(text) === null

function clear() {
  Object.assign(draft, { from: '', to: '', region: null, people: true, events: true })
}
function apply() {
  if (invalid(draft.from) || invalid(draft.to) || !(draft.people || draft.events)) return
  let from = year(draft.from)
  let to = year(draft.to)
  if (from != null && to != null && from > to) [from, to] = [to, from]
  emit('apply', { from, to, region: draft.region, people: draft.people, events: draft.events })
}
</script>

<template>
  <form
    class="tlx-filters"
    role="dialog"
    :aria-label="t('explorer.filter.title')"
    data-testid="explorer-filters"
    @submit.prevent="apply"
    @keydown.esc="emit('close')"
  >
    <header>
      <h2 class="tlx-serif">{{ t('explorer.filter.title') }}</h2>
      <button type="button" class="tlx-label" @click="clear">{{ t('explorer.filter.clear') }}</button>
    </header>

    <p class="tlx-label">{{ t('explorer.filter.yearRange') }}</p>
    <div class="tlx-filters-years">
      <input
        v-model="draft.from"
        type="text"
        :placeholder="t('explorer.filter.startYear')"
        :aria-label="t('explorer.filter.startYear')"
        :aria-invalid="invalid(draft.from)"
        data-testid="explorer-filter-from"
      />
      <input
        v-model="draft.to"
        type="text"
        :placeholder="t('explorer.filter.endYear')"
        :aria-label="t('explorer.filter.endYear')"
        :aria-invalid="invalid(draft.to)"
        data-testid="explorer-filter-to"
      />
    </div>

    <template v-if="regions.length">
      <p class="tlx-label">{{ t('explorer.region') }}</p>
      <select v-model="draft.region" :aria-label="t('explorer.region')" data-testid="explorer-filter-region">
        <option :value="null">{{ t('explorer.filter.allRegions') }}</option>
        <option v-for="r in regions" :key="r.id" :value="r.id">{{ l(r.name) }}</option>
      </select>
    </template>

    <p class="tlx-label">{{ t('explorer.filter.contentTypes') }}</p>
    <div class="tlx-filters-types">
      <button type="button" :aria-pressed="draft.people" @click="draft.people = !draft.people">{{ t('explorer.people') }}</button>
      <button type="button" :aria-pressed="draft.events" @click="draft.events = !draft.events">{{ t('explorer.events') }}</button>
    </div>

    <footer>
      <button type="button" @click="emit('close')">{{ t('explorer.filter.cancel') }}</button>
      <button
        type="submit"
        class="tlx-button"
        :disabled="invalid(draft.from) || invalid(draft.to) || !(draft.people || draft.events)"
        data-testid="explorer-filter-apply"
      >
        {{ t('explorer.filter.apply') }}
      </button>
    </footer>
  </form>
</template>
