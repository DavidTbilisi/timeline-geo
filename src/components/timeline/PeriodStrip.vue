<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { PERIODS, STAGE_WIDTH } from '@/data/periods'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'

/** Figma 62:771 "Period overview" — previous / current / next with a progress track. */
const { t } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const { name } = usePeriodCopy()

const prev = computed(() => PERIODS[tl.activePeriod - 2] ?? null)
const cur = computed(() => PERIODS[tl.activePeriod - 1])
const next = computed(() => PERIODS[tl.activePeriod] ?? null)

// How far through the current period the viewport center is (0–1).
const progress = computed(() => {
  const start = cur.value.startPx
  const end = next.value?.startPx ?? STAGE_WIDTH
  const center = tl.scrollLeft + tl.viewportWidth / tl.zoom / 2
  return Math.min(1, Math.max(0, (center - start) / (end - start)))
})

function go(id: number) {
  tl.clearSelection()
  tl.activePeriod = id
  router.push(`/period/${PERIODS[id - 1].slug}`)
}
</script>

<template>
  <section class="pst-root" data-testid="period-strip">
    <p class="eyebrow">{{ t('explorer.periodOverview') }}</p>
    <div class="pst-names">
      <button v-if="prev" type="button" class="pst-name" @click="go(prev.id)">{{ name(prev.slug) }}</button><span v-else />
      <span class="pst-name current">{{ name(cur.slug) }}</span>
      <button v-if="next" type="button" class="pst-name" @click="go(next.id)">{{ name(next.slug) }}</button><span v-else />
    </div>
    <div class="pst-track" aria-hidden="true">
      <div class="seg" :style="{ background: cur.color }">
        <div class="pos" :style="{ left: progress * 100 + '%' }" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.pst-root {
  background: var(--tl-color-surface-card);
  border: 1px solid var(--tl-color-border-default);
  border-radius: 12px;
  box-shadow: 0 3px 12px #45301f14;
  padding: 18px 19px 13px;
}
.eyebrow { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.pst-names { display: grid; grid-template-columns: 1fr 1fr 1fr; margin-top: 12px; }
.pst-name { justify-self: start; border: 0; background: none; padding: 0; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); cursor: pointer; }
.pst-name:hover { color: var(--tl-color-text-accent); }
.pst-names > :nth-child(2) { justify-self: center; }
.pst-names > :nth-child(3) { justify-self: end; }
.pst-name.current { font-weight: 600; color: #755235; cursor: default; }
.pst-track { position: relative; height: 5px; margin-top: 10px; border-radius: 2px; background: #e2d6c3; }
.seg { position: absolute; left: 28%; width: 36%; top: 0; bottom: 0; border-radius: 2px; }
.pos { position: absolute; top: -3px; width: 2px; height: 11px; margin-left: -1px; background: var(--tl-color-text-primary); border-radius: 1px; }
</style>
