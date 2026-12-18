<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { TimelineEvent } from '@/types/event'
import { PERIOD_BY_ID } from '@/data/periods'
import { PERSON_HEIGHT, EVENT_HEIGHT } from '@/utils/geometry'
import { htmlToPlainText } from '@/utils/htmlText'
import { useTimelineStore } from '@/stores/timeline'
import { log } from '@/utils/log'
import medallion from '@/assets/icons/person-medallion.svg'

/**
 * One entry on the canvas, in the Figma "Timeline Explorer" styles:
 *   person → lifespan bar with medallion   (Timeline / Person lifespan)
 *   event  → marker dot + card             (Timeline / Event: Major · Minor · Selected)
 *   era    → tinted span card
 * Position comes from `laneTop` / `laneWidth` (scripts/computeLaneLayout.mjs).
 * The `.tl-event` class + data-* attributes are kept for useHoverOverlay,
 * CanvasPointer and the e2e suite.
 */
const props = defineProps<{ event: TimelineEvent; related?: boolean }>()
const emit = defineEmits<{ click: [event: TimelineEvent] }>()

const { locale, t } = useI18n()
const tlStore = useTimelineStore()

const title = computed(() =>
  locale.value === 'ka' && props.event.titleKa ? props.event.titleKa : props.event.titleEn,
)

/** Plain-text dates with BC/AD localized and the source's "(930)" age suffix removed. */
const dates = computed(() => {
  const raw = locale.value === 'ka' && props.event.datesKa ? props.event.datesKa : props.event.datesEn ?? ''
  let text = htmlToPlainText(raw).replace(/\s*\([^)]*\)\s*$/, '')
  if (locale.value === 'ka' && !props.event.datesKa) {
    text = text.replace(/\bBC\b/g, t('timeline.bc')).replace(/\bAD\b/g, t('timeline.ad'))
  }
  return text
})

const lifespanYears = computed(() => {
  const n = Math.round(Math.abs(props.event.end - props.event.start))
  return n >= 2 ? t('explorer.years', { n }) : ''
})

const color = computed(() => PERIOD_BY_ID[props.event.period]?.color ?? 'var(--tl-color-text-secondary)')
const selected = computed(() => tlStore.selectedSlug === props.event.slug)
const isPerson = computed(() => props.event.kind === 'person')

const style = computed(() => ({
  left: props.event.left + 'px',
  top: props.event.laneTop + 'px',
  width: props.event.laneWidth + 'px',
  height: (isPerson.value ? PERSON_HEIGHT : EVENT_HEIGHT) + 'px',
  '--entry-color': color.value,
}))

function onClick() {
  log.ui('EventItem click', { slug: props.event.slug, kind: props.event.kind })
  emit('click', props.event)
}
</script>

<template>
  <button
    type="button"
    class="tl-event tl-entry"
    :class="[event.type, `kind-${event.kind}`, { selected, related }]"
    :style="style"
    :data-slug="event.slug"
    :data-period="event.period"
    :data-kind="event.kind"
    :data-hover-width="event.hoverWidth"
    :aria-pressed="selected"
    :title="`${title} · ${dates}`"
    @click="onClick"
  >
    <!-- Person lifespan -->
    <template v-if="isPerson">
      <span class="person-accent" aria-hidden="true" />
      <!-- .info-full: useFullLabel slides this left-pinned as the bar scrolls past -->
      <span class="person-label info-full">
        <img class="person-medallion" :src="medallion" width="32" height="32" alt="" />
        <span class="person-text">
          <span class="person-name">{{ title }}</span>
          <span class="person-dates">{{ dates }}<template v-if="lifespanYears">&nbsp; · &nbsp;{{ lifespanYears }}</template></span>
        </span>
      </span>
    </template>

    <!-- Event / era card -->
    <template v-else>
      <span v-if="event.kind === 'event'" class="event-marker" aria-hidden="true" />
      <span class="event-card">
        <span class="event-date">
          {{ dates }}<template v-if="selected">&nbsp; / &nbsp;{{ t('explorer.selected') }}</template>
        </span>
        <span class="event-title">{{ title }}</span>
      </span>
    </template>
  </button>
</template>

<style scoped>
.tl-entry {
  position: absolute;
  display: block;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
  font-family: var(--tl-font-body);
  color: var(--tl-color-text-primary);
}
.tl-entry:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; border-radius: 8px; }

/* ── Person lifespan (Figma 72:19 "Person / Miriam") ── */
.kind-person {
  overflow: hidden;
  background: #f4e8d4;
  border: 1px solid #bfa17a;
  border-radius: 8px;
  transition: background-color 150ms ease, box-shadow 150ms ease;
}
.kind-person:hover { background: #f8eedd; box-shadow: 0 2px 8px #45301f21; }
.kind-person.related { border-color: #75afa5; }
.kind-person.selected {
  background: var(--tl-color-surface-selected);
  border-color: var(--tl-color-border-accent);
}
.person-accent {
  position: absolute; left: 0; top: 0; bottom: 0; z-index: 1;
  width: 4px; border-radius: 2px;
  background: var(--entry-color);
}
.person-label { position: absolute; inset: 0; will-change: transform; }
.person-medallion { position: absolute; left: 14px; top: 7px; }
/* Sticky-ish label: stays readable on long lifespans. */
.person-text {
  position: absolute; left: 53px; top: 8px; right: 8px;
  display: flex; flex-direction: column; gap: 2px;
  overflow: hidden; white-space: nowrap;
}
.person-name {
  font: 700 14px/18px var(--tl-font-display);
  overflow: hidden; text-overflow: ellipsis;
}
.person-dates {
  font: 400 10px/14px var(--tl-font-body);
  color: var(--tl-color-text-secondary);
  overflow: hidden; text-overflow: ellipsis;
}

/* ── Event card (Figma 72:57 / 72:56; design system "Timeline / Event") ── */
.event-marker {
  position: absolute; left: 0; top: 50%;
  width: 9px; height: 9px; margin-top: -4.5px;
  border-radius: 50%;
  background: var(--entry-color);
}
.selected .event-marker {
  width: 11px; height: 11px; margin-top: -5.5px;
  background: var(--tl-color-surface-accent);
}
.event-card {
  position: absolute; top: 0; bottom: 0; left: 17px; right: 0;
  display: flex; flex-direction: column; justify-content: center; gap: 3px;
  padding: 0 12px;
  border-radius: 8px;
  overflow: hidden; white-space: nowrap;
  transition: background-color 150ms ease, box-shadow 150ms ease;
}
.kind-era .event-card { left: 0; }

/* Major */
.major .event-card {
  background: var(--tl-color-surface-card);
  border: 1px solid var(--tl-color-border-default);
}
.major .event-date { color: var(--tl-color-text-accent); }
.major:hover .event-card { box-shadow: 0 2px 8px #45301f21; }

/* Minor — dark ink card */
.minor .event-card {
  background: var(--tl-color-surface-minor);
  color: var(--tl-color-text-inverse);
}
.minor .event-date { color: #e6d9c7; }
.minor:hover .event-card { background: var(--tl-color-surface-chrome); }

/* Era — period-tinted span with an accent edge */
.kind-era .event-card {
  background: color-mix(in srgb, var(--entry-color) 14%, var(--tl-color-surface-card));
  border: 1px solid color-mix(in srgb, var(--entry-color) 45%, transparent);
  border-left: 4px solid var(--entry-color);
  color: var(--tl-color-text-primary);
}
.kind-era .event-date { color: var(--entry-color); }

/* Selected (any card kind) */
.selected .event-card {
  background: var(--tl-color-surface-selected);
  border: 1px solid #75afa5;
  color: var(--tl-color-text-primary);
  box-shadow: 0 2px 8px #45301f21;
}
.selected .event-date { color: var(--tl-color-text-accent); }

.event-date {
  font: 700 10px/14px var(--tl-font-body);
  text-transform: uppercase;
  overflow: hidden; text-overflow: ellipsis;
}
.event-title {
  font: 600 12px/16px var(--tl-font-body);
  overflow: hidden; text-overflow: ellipsis;
}
</style>
