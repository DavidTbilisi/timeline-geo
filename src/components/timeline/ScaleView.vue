<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { PERIODS, ERAS } from '@/data/periods'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'

/**
 * Figma 36:329 "Zoomed-out history and context". Shown in place of the
 * canvas at minimum zoom. Historical context layers render only when
 * sourced data exists (none yet), so the section shows that state.
 */
const { t } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const { name } = usePeriodCopy()

const era = computed(() => ERAS.find(e => e.periods.includes(tl.activePeriod)) ?? ERAS[0])

function openPeriod(id: number) {
  tl.activePeriod = id
  tl.stepZoom(1)
  router.push(`/period/${PERIODS[id - 1].slug}`)
}
</script>

<template>
  <section class="sc" data-testid="scale-view">
    <p class="sc-eb">{{ t('explorer.scale.label') }}</p>
    <h2 class="sc-title">{{ t('explorer.scale.title') }}</h2>
    <p class="sc-sub">{{ t('explorer.scale.sub') }}</p>

    <div class="sc-chips">
      <span class="sc-chip on">{{ t('explorer.scale.periods') }}</span>
      <button type="button" class="sc-chip" @click="tl.stepZoom(1)">{{ t('explorer.scale.peopleEvents') }}</button>
      <button type="button" class="sc-chip" :class="{ on: tl.scaleLayers.civilizations }" :aria-pressed="tl.scaleLayers.civilizations" @click="tl.scaleLayers.civilizations = !tl.scaleLayers.civilizations">
        {{ t('explorer.scale.context') }} &nbsp;{{ tl.scaleLayers.civilizations ? t('explorer.scale.on') : t('explorer.scale.off') }}
      </button>
    </div>

    <div class="sc-card">
      <template v-for="e in ERAS" :key="e.id">
        <p class="sc-lbl" :class="{ cur: e.id === era.id }">{{ t(`eras.${e.id}`) }}</p>
        <div class="sc-periods">
          <button
            v-for="pid in e.periods"
            :key="pid"
            type="button"
            class="sc-period"
            :class="{ on: pid === tl.activePeriod }"
            :style="{ '--c': PERIODS[pid - 1].color }"
            :data-period="pid"
            @click="openPeriod(pid)"
          >{{ name(PERIODS[pid - 1].slug) }}</button>
        </div>
      </template>

      <template v-if="tl.scaleLayers.civilizations || tl.scaleLayers.rulers || tl.scaleLayers.archaeology">
        <p class="sc-lbl mt">{{ t('explorer.scale.context') }}</p>
        <p class="sc-empty">{{ t('explorer.scale.contextEmpty') }}</p>
      </template>
      <p class="sc-note">{{ t('explorer.scale.contextNote') }}</p>
    </div>

    <button type="button" class="sc-hint" @click="tl.stepZoom(1)">+ &nbsp;{{ t('explorer.scale.zoomHint') }}</button>
  </section>
</template>

<style scoped>
.sc { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 24px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; }
.sc-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.sc-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sc-sub { margin: 4px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sc-chips { display: flex; gap: 6px; margin-top: 18px; }
.sc-chip { height: 28px; padding: 0 12px; display: inline-flex; align-items: center; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sc-chip.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
span.sc-chip { cursor: default; }
.sc-card { margin-top: 20px; padding: 18px 16px 18px; border: 1px solid var(--tl-color-border-default); border-radius: 10px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.sc-lbl { margin: 14px 0 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.sc-lbl:first-child { margin-top: 0; }
.sc-lbl.cur { color: var(--tl-color-text-accent); }
.sc-lbl.mt { margin-top: 28px; }
.sc-periods { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.sc-period { flex: 1 1 120px; height: 52px; padding: 0 10px; text-align: left; border: 1px solid color-mix(in srgb, var(--c) 30%, var(--tl-color-border-default)); border-left: 4px solid var(--c); border-radius: 4px; background: #efe3d2; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sc-period:hover { background: #f5ecdf; }
.sc-period.on { border-color: var(--tl-color-border-accent); border-left-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.sc-empty { margin: 10px 0 0; padding: 14px; border: 1px dashed var(--tl-color-border-default); border-radius: 4px; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sc-note { margin: 24px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sc-hint { width: 100%; margin-top: 16px; padding: 18px 14px; text-align: left; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: var(--tl-color-surface-card); font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sc-hint:hover { border-color: var(--tl-color-border-accent); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
