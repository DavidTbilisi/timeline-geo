<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { PeriodData } from '@/types/event'
import { PERIODS } from '@/data/periods'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { formatYearRange } from '@/utils/yearFormat'
import { periodArtwork, useFallback } from '@/utils/artwork'
import { log } from '@/utils/log'

/** Figma 3:73 "Card / Period overview / Current". */
const props = defineProps<{ period: PeriodData }>()
const { t } = useI18n()
const router = useRouter()
const { name, description } = usePeriodCopy()

const art = computed(() => periodArtwork(props.period))
const index = computed(() => String(props.period.id).padStart(2, '0'))
const dates = computed(() => {
  const next = PERIODS[props.period.id]
  const end = next ? next.startYear : new Date().getFullYear()
  return `${t('explorer.landing.circa')} ${formatYearRange(props.period.startYear, end, t)}`
})

function go() {
  log.ui('PeriodCard click', { id: props.period.id, slug: props.period.slug })
  router.push(`/period/${props.period.slug}`)
}
</script>

<template>
  <a
    class="card"
    :href="`period/${period.slug}`"
    :data-id="period.id"
    :data-testid="`period-card-${period.id}`"
    draggable="false"
    @click.prevent="go"
  >
    <span class="art">
      <img :src="art.src" alt="" loading="lazy" draggable="false" @error="useFallback($event, art.fallback)" />
      <span class="shade" />
      <span class="badge">{{ index }}</span>
    </span>
    <h3 class="title">{{ name(period.slug) }}</h3>
    <span class="dates">{{ dates }}</span>
    <span class="desc">{{ description(period.slug) }}</span>
    <span class="cta">{{ t('explorer.landing.explorePeriod') }} &nbsp; →</span>
  </a>
</template>

<style scoped>
.card {
  position: relative; flex: none; width: 244px; height: 320px;
  display: flex; flex-direction: column;
  background: var(--tl-color-surface-card);
  border: 1px solid #e9e1d9; border-radius: 12px;
  filter: drop-shadow(0 3px 6px #45301f1a);
  text-decoration: none; color: inherit; cursor: pointer;
  scroll-snap-align: start;
  transition: transform 150ms ease, filter 150ms ease;
}
.card:hover { transform: translateY(-2px); filter: drop-shadow(0 6px 12px #45301f26); }
.card:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 3px; }
.art { position: relative; display: block; height: 169px; margin: 0; border-radius: 12px 12px 14px 14px; overflow: hidden; }
.art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.shade { position: absolute; inset: 0; background: #291b133b; opacity: 0.42; }
.badge {
  position: absolute; left: 10px; top: 11px; height: 23px; min-width: 30px; padding: 0 7px;
  display: grid; place-items: center;
  background: #fffaedf0; border: 0.6px solid #ccb291; border-radius: 5px;
  font: 700 11px/1 var(--tl-font-body); color: #33261f;
}
.title { margin: 10px 16px 0; font: 700 17px/24px var(--tl-font-display); color: var(--tl-color-text-primary); }
.dates { margin: 2px 16px 0; font: 600 11px/14px var(--tl-font-body); color: #8f7c70; }
.desc {
  margin: 8px 16px 0; font: 400 10px/15px var(--tl-font-body); color: #786657;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.cta { margin: auto 16px 16px; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
</style>
