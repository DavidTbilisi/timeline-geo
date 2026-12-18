<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import type { EventDetail } from '@/types/detail'
import { PERIODS } from '@/data/periods'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { useRelations } from '@/composables/useRelations'
import { useTimelineStore } from '@/stores/timeline'
import { useFavoritesStore } from '@/stores/favorites'
import FamilyTree from './FamilyTree.vue'
import sourcesIcon from '@/assets/icons/sources.svg'

/**
 * Person variant of the details panel — Figma 31:79 "Relationships,
 * references and navigator" (Overview tab) and 14:34 "Person selected +
 * genealogy" (Genealogy tab).
 */
const props = defineProps<{
  entry: TimelineEvent
  detail: EventDetail | null
  dates: string
  related: TimelineEvent[]
  pick: <T>(en: T, ka: T | null | undefined) => T
  plainDates: (en: string, ka: string | null) => string
}>()
const emit = defineEmits<{ close: []; select: [slug: string]; openArticle: [] }>()

const { t } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const fav = useFavoritesStore()
const rel = useRelations()
const { name: periodName } = usePeriodCopy()

const tab = ref<'overview' | 'genealogy'>('overview')
watch(() => props.entry.slug, () => { tab.value = 'overview' })

const title = computed(() => props.pick(props.entry.titleEn, props.entry.titleKa))
const period = computed(() => PERIODS[props.entry.period - 1])
const connections = computed(() => rel.connections(props.entry.slug).slice(0, 6))
const scriptureRefs = computed(() => {
  const refs = (props.detail?.scriptures ?? []).map(s => s.reference)
  const src = rel.source(props.entry.slug)
  if (src && !refs.includes(src)) refs.unshift(src)
  return refs.slice(0, 4)
})
const relatedEvent = computed(() => props.related.find(r => r.kind !== 'person') ?? null)
const isSaved = computed(() => fav.isFavorite(props.entry.slug))

function toggleSave() {
  const e = props.entry
  fav.toggle(e.slug, { slug: e.slug, titleEn: e.titleEn, titleKa: e.titleKa, period: e.period })
}
function compare() {
  const other = connections.value.find(c => c.slug)?.slug
  router.push(other ? `/compare/${props.entry.slug}/${other}` : `/compare/${props.entry.slug}`)
}
void tl
</script>

<template>
  <div class="pp" data-testid="person-panel">
    <div class="pp-head">
      <p class="eb accent">{{ t('explorer.person.selected') }}</p>
      <div class="pp-actions">
        <button type="button" class="pp-save" :aria-pressed="isSaved" data-testid="details-save" @click="toggleSave">
          {{ isSaved ? t('explorer.saved') : t('explorer.save') }}
        </button>
        <button type="button" class="pp-close" :aria-label="t('explorer.closePanel')" @click="emit('close')">×</button>
      </div>
    </div>

    <h2 class="pp-title">{{ title }}</h2>
    <p class="pp-meta">{{ dates }} &nbsp;·&nbsp; {{ periodName(period?.slug) }}</p>

    <div class="pp-tabs" role="tablist">
      <button type="button" role="tab" :aria-selected="tab === 'overview'" :class="{ on: tab === 'overview' }" @click="tab = 'overview'">{{ t('explorer.person.tabOverview') }}</button>
      <button type="button" role="tab" :aria-selected="tab === 'genealogy'" :class="{ on: tab === 'genealogy' }" data-testid="tab-genealogy" @click="tab = 'genealogy'">{{ t('explorer.person.tabGenealogy') }}</button>
    </div>

    <!-- Overview (31:79) -->
    <div v-if="tab === 'overview'" role="tabpanel" class="pp-body">
      <div class="chips">
        <span class="chip on">{{ t('explorer.kind.person') }}</span>
        <button type="button" class="chip" data-testid="compare-btn" @click="compare">{{ t('explorer.person.compare') }}</button>
      </div>

      <template v-if="connections.length">
        <p class="eb sec">{{ t('explorer.person.familyConnections') }}</p>
        <ul class="conn">
          <li v-for="c in connections" :key="(c.slug ?? c.name) + c.relation">
            <component :is="c.slug ? 'button' : 'div'" :type="c.slug ? 'button' : undefined" class="conn-row" @click="c.slug && emit('select', c.slug)">
              <span class="conn-name">{{ c.name }}</span>
              <span class="conn-rel">{{ t(`explorer.relation.${c.relation}`) }}</span>
            </component>
          </li>
        </ul>
        <button type="button" class="link" @click="tab = 'genealogy'">{{ t('explorer.person.viewGenealogy') }} &nbsp;→</button>
      </template>

      <template v-if="scriptureRefs.length">
        <p class="eb sec icon"><img :src="sourcesIcon" width="14" height="14" alt="" />{{ t('explorer.person.scripture') }}</p>
        <p class="refs">{{ scriptureRefs.slice(0, 2).join(' · ') }}</p>
        <p class="cap">{{ t('explorer.person.scriptureNote') }}</p>
      </template>

      <template v-if="relatedEvent">
        <p class="eb sec">{{ t('explorer.person.relatedEvent') }}</p>
        <button type="button" class="rel-ev" @click="emit('select', relatedEvent.slug)">
          <span class="rel-title">{{ pick(relatedEvent.titleEn, relatedEvent.titleKa) }}</span>
          <span class="rel-date">{{ plainDates(relatedEvent.datesEn, relatedEvent.datesKa) }}</span>
        </button>
      </template>

      <div class="about">
        <p class="about-h">{{ t('explorer.person.aboutDates') }}</p>
        <p class="about-b">{{ t('explorer.person.aboutDatesBody') }}</p>
      </div>

      <button type="button" class="primary" data-testid="explore-details" @click="emit('openArticle')">{{ t('explorer.person.readSources') }}</button>
    </div>

    <!-- Genealogy (14:34) -->
    <div v-else role="tabpanel" class="pp-body">
      <h3 class="tree-title">{{ t('explorer.person.familyTree') }}</h3>
      <p class="tree-sub">{{ t('explorer.person.familyTreeSub') }}</p>
      <FamilyTree :slug="entry.slug" :name="title" class="mt-4" @select="s => emit('select', s)" />
      <p class="cap mt-5">{{ t('explorer.person.selectRelative') }}</p>
      <div class="rule" />
      <template v-if="scriptureRefs.length">
        <p class="eb">{{ t('explorer.person.scriptureRefs') }}</p>
        <p class="refs grid2"><span v-for="r in scriptureRefs" :key="r">{{ r }}</span></p>
      </template>
      <p class="cap mt-6">{{ t('explorer.chronologyNote') }}.</p>
      <button type="button" class="primary narrow" @click="emit('openArticle')">{{ t('explorer.person.viewDetails') }}</button>
    </div>
  </div>
</template>

<style scoped>
.pp { display: flex; flex-direction: column; min-height: 100%; }
.pp-head { display: flex; align-items: center; justify-content: space-between; min-height: 28px; }
.pp-actions { display: flex; gap: 6px; align-items: center; }
.eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; letter-spacing: 0.02em; }
.eb.accent { color: var(--tl-color-text-accent); }
.eb.sec { margin-top: 30px; }
.eb.icon { display: flex; align-items: center; gap: 6px; }
.pp-save { height: 28px; min-width: 58px; padding: 0 12px; border: 0; border-radius: 7px; background: #f2e8d9; color: #755235; font: 600 10px/14px var(--tl-font-body); text-transform: uppercase; cursor: pointer; }
.pp-save[aria-pressed='true'] { background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.pp-close { width: 28px; height: 28px; border: 0; border-radius: 7px; background: none; color: var(--tl-color-text-secondary); font-size: 20px; line-height: 1; cursor: pointer; }
.pp-close:hover { background: #f2e8d9; }
.pp-title { margin: 18px 0 0; font: 700 28px/36px var(--tl-font-display); color: var(--tl-color-text-primary); }
.pp-meta { margin: 6px 0 0; font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pp-tabs { display: flex; gap: 26px; margin-top: 22px; border-bottom: 1px solid var(--tl-color-border-default); }
.pp-tabs button { padding: 0 0 9px; border: 0; border-bottom: 2px solid transparent; margin-bottom: -1px; background: none; cursor: pointer; font: 600 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.pp-tabs button.on { color: var(--tl-color-text-accent); border-bottom-color: var(--tl-color-border-accent); }
.pp-body { display: flex; flex-direction: column; flex: 1; padding-top: 22px; }
.chips { display: flex; gap: 6px; }
.chip { height: 27px; padding: 0 12px; display: inline-flex; align-items: center; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.chip.on { background: var(--tl-color-surface-selected); border-color: var(--tl-color-border-accent); color: var(--tl-color-text-accent); text-transform: uppercase; cursor: default; }
.conn { list-style: none; margin: 12px 0 0; padding: 0; }
.conn li + li { border-top: 1px solid var(--tl-color-border-default); }
.conn-row { width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 11px 0; border: 0; background: none; text-align: left; }
button.conn-row { cursor: pointer; }
button.conn-row:hover .conn-name { color: var(--tl-color-text-accent); }
.conn-name { font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.conn-rel { font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.link { align-self: flex-start; margin-top: 14px; padding: 0; border: 0; background: none; cursor: pointer; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.refs { margin: 10px 0 0; font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.refs.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; font-size: 13px; }
.cap { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.rel-ev { margin-top: 10px; padding: 0; border: 0; background: none; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
.rel-title { font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.rel-ev:hover .rel-title { color: var(--tl-color-text-accent); }
.rel-date { font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.about { margin-top: 28px; padding: 13px 14px 16px; border: 1px solid #e2cdb0; border-radius: 6px; background: #f6ecdc; }
.about-h { margin: 0; font: 700 10px/14px var(--tl-font-body); color: #a0623a; text-transform: uppercase; }
.about-b { margin: 8px 0 0; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-primary); }
.primary { margin-top: 28px; height: 45px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.primary:hover { background: var(--tl-color-surface-accent-hover); }
.primary.narrow { align-self: flex-start; width: 210px; height: 42px; }
.tree-title { margin: 8px 0 0; font: 700 22px/30px var(--tl-font-display); color: var(--tl-color-text-primary); }
.tree-sub { margin: 4px 0 0; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.rule { height: 1px; background: var(--tl-color-border-default); margin: 20px 0 24px; }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
