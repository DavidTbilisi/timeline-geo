<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FilterPopover from './FilterPopover.vue'
import { useTimelineStore } from '@/stores/timeline'
import peopleIcon from '@/assets/icons/people.svg'
import eventsIcon from '@/assets/icons/events.svg'
import placesIcon from '@/assets/icons/places.svg'
import filterIcon from '@/assets/icons/filter.svg'
import fullscreenIcon from '@/assets/icons/fullscreen.svg'

/** Figma 62:773 / 62:769 / 62:768 — view chips, filters, full screen, zoom. */
defineProps<{ compact?: boolean }>()
const emit = defineEmits<{ places: []; timeline: [] }>()
const showFilters = ref(false)
const { t } = useI18n()
const tl = useTimelineStore()
</script>

<template>
  <div class="tb-root" role="toolbar" :aria-label="t('explorer.view')" data-testid="timeline-toolbar">
    <span v-if="compact" class="view-label">{{ t('explorer.view') }}</span>
    <button v-else type="button" class="btn-primary" @click="emit('timeline')">{{ t('explorer.viewTimeline') }}</button>

    <button type="button" class="tb-chip" :class="{ on: tl.laneFilter === 'all' }" :aria-pressed="tl.laneFilter === 'all'" @click="tl.laneFilter = 'all'">
      {{ t('explorer.all') }}
    </button>
    <button type="button" class="tb-chip icon" :class="{ on: tl.laneFilter === 'people' }" :aria-pressed="tl.laneFilter === 'people'" :aria-label="t('explorer.people')" :title="t('explorer.people')" @click="tl.laneFilter = 'people'">
      <img :src="peopleIcon" width="18" height="18" alt="" />
    </button>
    <button type="button" class="tb-chip icon" :class="{ on: tl.laneFilter === 'events' }" :aria-pressed="tl.laneFilter === 'events'" :aria-label="t('explorer.events')" :title="t('explorer.events')" @click="tl.laneFilter = 'events'">
      <img :src="eventsIcon" width="18" height="18" alt="" />
    </button>
    <button type="button" class="tb-chip icon" :aria-label="t('explorer.places')" :title="t('explorer.places')" @click="emit('places')">
      <img :src="placesIcon" width="18" height="18" alt="" />
    </button>
    <span class="relative">
      <button
        type="button"
        class="tb-chip"
        :class="{ on: tl.activeFilterCount > 0 }"
        :aria-expanded="showFilters"
        aria-haspopup="dialog"
        data-filters-toggle
        data-testid="filters-toggle"
        @click="showFilters = !showFilters"
      >
        <img :src="filterIcon" width="15" height="15" alt="" />{{ t('explorer.filters') }}
        <span v-if="tl.activeFilterCount" class="badge" :aria-label="t('explorer.filter.active', { n: tl.activeFilterCount })">{{ tl.activeFilterCount }}</span>
      </button>
      <FilterPopover v-if="showFilters" @close="showFilters = false" />
    </span>
    <button
      v-if="!compact"
      type="button"
      class="tb-chip icon wide"
      :aria-label="t('explorer.fullscreen')"
      :title="t('explorer.fullscreen')"
      data-testid="fullscreen-toggle"
      @click="tl.fullscreen = true"
    >
      <img :src="fullscreenIcon" width="18" height="18" alt="" />
    </button>

    <div class="tb-zoom" role="group" :aria-label="t('explorer.zoom')">
      <button type="button" :aria-label="t('timeline.zoomOut')" :disabled="tl.zoom <= tl.ZOOM_MIN" @click="tl.stepZoom(-1)">−</button>
      <output>{{ Math.round(tl.zoom * 100) }}%</output>
      <button type="button" :aria-label="t('timeline.zoomIn')" :disabled="tl.zoom >= tl.ZOOM_MAX" @click="tl.stepZoom(1)">+</button>
    </div>
  </div>
</template>

<style scoped>
.tb-root { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.badge { min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 700 9px/16px var(--tl-font-body); }
.view-label { font: 700 10px/14px var(--tl-font-body); color: #755235; text-transform: uppercase; margin-right: 14px; }
.btn-primary {
  height: 32px; padding: 0 18px; border: 0; border-radius: 8px;
  background: var(--tl-color-surface-accent); color: #fff;
  font: 600 12px/16px var(--tl-font-body); cursor: pointer;
}
.tb-chip {
  height: 32px; min-width: 78px; padding: 0 14px;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  border: 1px solid var(--tl-color-border-default); border-radius: 8px;
  background: var(--tl-color-surface-card); color: var(--tl-color-text-primary);
  font: 500 12px/16px var(--tl-font-body); cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease;
}
.tb-chip.icon { min-width: 64px; padding: 0; }
.tb-chip.wide { min-width: 84px; }
.tb-chip:hover { background: var(--tl-color-surface-selected); }
.tb-chip.on { background: var(--tl-color-surface-selected); border-color: var(--tl-color-border-accent); color: var(--tl-color-text-accent); }
.tb-chip:focus-visible, .tb-zoom button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }

.tb-zoom {
  margin-left: auto; height: 32px; width: 145px;
  display: flex; align-items: center; justify-content: space-between; padding: 0 12px;
  border: 1px solid var(--tl-color-border-default); border-radius: 8px;
  background: var(--tl-color-surface-card);
  font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary);
}
.tb-zoom button { border: 0; background: none; font: inherit; color: inherit; cursor: pointer; width: 20px; }
.tb-zoom button:disabled { opacity: 0.35; cursor: default; }
</style>
