<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import { useEventsStore } from '@/stores/events'
import { useTimelineStore } from '@/stores/timeline'
import { useRelations } from '@/composables/useRelations'
import { formatYearRange } from '@/utils/yearFormat'

/** Figma 31:433 right panel — "At a glance". */
const props = defineProps<{ a: string; b?: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()
const tl = useTimelineStore()
const rel = useRelations()

const list = ref<TimelineEvent[]>([])
watch(() => [props.a, props.b], async () => {
  const slugs = [props.a, props.b].filter((s): s is string => !!s)
  const found = await Promise.all(slugs.map(s => eventsStore.findBySlug(s)))
  list.value = found.filter((x): x is TimelineEvent => !!x)
}, { immediate: true })

const nm = (e: TimelineEvent) => (locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn)
const relation = computed(() => (props.b ? rel.relationBetween(props.a, props.b) : null))

function explore() {
  tl.selectEvent(props.a)
  router.push(`/event/${props.a}`)
}
</script>

<template>
  <aside class="cp" :aria-label="t('explorer.compare.panelLabel')" data-testid="compare-panel">
    <p class="cp-eb accent">{{ t('explorer.compare.panelLabel') }}</p>
    <h2 class="cp-title">{{ t('explorer.compare.atAGlance') }}</h2>

    <template v-for="(p, i) in list" :key="p.slug">
      <p class="cp-eb" :class="i === 0 ? 'accent' : 'bronze'">{{ nm(p) }}</p>
      <p class="cp-v">{{ formatYearRange(p.start, p.end, t) }}</p>
      <div class="cp-rule" />
    </template>

    <template v-if="b">
      <p class="cp-eb">{{ t('explorer.compare.connection') }}</p>
      <p class="cp-v strong">{{ relation ? t(`explorer.relation.${relation.relation}`) : t('explorer.compare.noRelationship') }}</p>
      <p v-if="relation?.source" class="cp-src">{{ relation.source }}</p>
    </template>

    <p class="cp-eb mt">{{ t('explorer.compare.chronology') }}</p>
    <p class="cp-body">{{ t('explorer.compare.chronologyBody') }}</p>

    <button type="button" class="cp-primary" @click="explore">{{ t('explorer.compare.exploreFamily') }}</button>
  </aside>
</template>

<style scoped>
.cp { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.cp-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.cp-eb.accent { color: var(--tl-color-text-accent); }
.cp-eb.bronze { color: #a0623a; }
.cp-eb.mt { margin-top: 40px; }
.cp-title { margin: 24px 0 30px; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.cp-v { margin: 14px 0 0; font: 400 13px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.cp-v.strong { font-weight: 600; }
.cp-src { margin: 8px 0 0; font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.cp-rule { height: 1px; background: var(--tl-color-border-default); margin: 22px 0 26px; }
.cp-body { margin: 12px 0 0; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-primary); }
.cp-primary { margin-top: 40px; height: 43px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.cp-primary:hover { background: var(--tl-color-surface-accent-hover); }
.cp-primary:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
