<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { PERIODS } from '@/data/periods'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import journeyIcon from '@/assets/icons/journey-inverse.svg'
import teachingIcon from '@/assets/icons/teaching-inverse.svg'

/** Figma 62:774 "Sidebar / period navigation". */
const { t } = useI18n()
const router = useRouter()
const tlStore = useTimelineStore()
const { name } = usePeriodCopy()

function goTo(id: number) {
  const p = PERIODS[id - 1]
  tlStore.clearSelection()
  tlStore.activePeriod = id
  router.push(`/period/${p.slug}`)
}
</script>

<template>
  <nav class="period-sidebar" :aria-label="t('explorer.sidebarSub')" data-testid="period-sidebar">
    <p class="eyebrow">{{ t('explorer.explore') }}</p>
    <h2 class="ps-title">{{ t('explorer.sidebarTitle') }}</h2>
    <p class="ps-sub">{{ t('explorer.sidebarSub') }}</p>

    <ul class="ps-periods">
      <li v-for="p in PERIODS" :key="p.id">
        <button
          type="button"
          class="period-item"
          :class="{ active: p.id === tlStore.activePeriod }"
          :aria-current="p.id === tlStore.activePeriod ? 'true' : undefined"
          :data-period="p.id"
          @click="goTo(p.id)"
        >
          {{ name(p.slug) }}
        </button>
      </li>
    </ul>

    <div class="study-links">
      <span class="study-link"><img :src="journeyIcon" width="15" height="15" alt="" />{{ t('explorer.guidedJourneys') }}</span>
      <span class="study-link"><img :src="teachingIcon" width="15" height="15" alt="" />{{ t('explorer.teachingTools') }}</span>
    </div>

    <div class="divider" />
    <p class="eyebrow">{{ t('explorer.display') }}</p>
    <p class="display-langs">{{ t('explorer.languages') }}</p>
    <p class="ps-note">{{ t('explorer.interpretive') }}</p>
  </nav>
</template>

<style scoped>
.period-sidebar {
  width: 252px; flex: none;
  background: #382b27;
  padding: 33px 16px 24px;
  overflow-y: auto;
  display: flex; flex-direction: column;
}
.eyebrow { margin: 0 8px; font: 700 10px/14px var(--tl-font-body); color: #c0a98b; text-transform: uppercase; letter-spacing: 0.04em; }
.ps-title { margin: 10px 8px 0; font: 700 18px/24px var(--tl-font-display); color: #f8f1e7; }
.ps-sub { margin: 6px 8px 0; font: 400 12px/16px var(--tl-font-body); color: #d0bda5; }

.ps-periods { list-style: none; margin: 40px 0 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.period-item {
  position: relative; width: 100%; height: 38px;
  padding: 0 22px; border: 0; border-radius: 8px;
  background: transparent; color: #e6d9c7;
  font: 500 13px/16px var(--tl-font-body);
  text-align: left; cursor: pointer;
  transition: background-color 150ms ease;
}
.period-item:hover { background: #46352c; }
.period-item:focus-visible { outline: 2px solid #bce1d6; outline-offset: -2px; }
.period-item.active { background: var(--tl-color-surface-accent); color: #fff; font-weight: 600; padding-left: 14px; }
.period-item.active::before {
  content: ''; position: absolute; left: 0; top: 7px; bottom: 7px; width: 3px;
  border-radius: 1px; background: #bce1d6;
}

.study-links { margin: 28px 14px 0; display: flex; flex-direction: column; gap: 7px; }
.study-link { display: flex; align-items: center; gap: 6px; font: 500 11px/14px var(--tl-font-body); color: #e4d6c9; }
.divider { height: 1px; background: #796757; margin: 22px 8px 24px; }
.display-langs { margin: 8px 8px 0; font: 400 12px/16px var(--tl-font-body); color: #e6d9c7; }
.ps-note { margin: 30px 8px 0; font: 400 11px/14px var(--tl-font-body); color: #d0bda5; }
@media (max-width: 767px) { .period-sidebar { display: none; } }
</style>
