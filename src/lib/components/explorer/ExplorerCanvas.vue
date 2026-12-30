<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent, ResolvedPeriod } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { ageAt, formatDateRange, formatYear, nearestOffscreen, packRows, tickStep } from '../../layout'
import { useDragScroll } from '../../composables/useDragScroll'
import { useEventDates } from '../../composables/useEventDates'
import { htmlToPlainText } from '../../utils/htmlText'
import medallionTint from '../../assets/explorer/medallion-tint.svg'
import anonymousBust from '../../assets/explorer/anonymous-bust.svg'

const props = defineProps<{
  period: ResolvedPeriod
  /** Every event of the period; `filter` only hides a band, so the year range stays put. */
  events: LaidOutEvent[]
  filter: 'all' | 'people' | 'events'
  selectedSlug: string | null
  /** Slugs of the selected person's relatives; their bars get the accent edge. */
  familySlugs?: readonly string[]
  zoom: number
  /** The reader chose the selection (it is not the period's default), so the page may scroll to show it. */
  picked?: boolean
}>()
const emit = defineEmits<{ select: [slug: string]; dating: [] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const dateLabel = useEventDates()
const dates = (e: LaidOutEvent) => htmlToPlainText(dateLabel(e))

// Geometry of the Figma frame (px).
const PAD = 13 // track edge to the first year line
const PERSON_PITCH = 64 // 48 bar + 16 gap
const PERSON_MIN = 56 // keeps the medallion visible on a very short span
const POINT_PITCH = 68 // 48 card + 20 gap
const POINT_WIDTH = 257 // marker + card
const MARKER_RADIUS = 5.5
const TOP = 48 // pinned year row + margin
const EDGE = 24 // an entry this close to the view's edge does not count as on screen

const eraLabels = computed(() => ({ bc: t('timeline.bc'), ad: t('timeline.ad') }))
const scale = computed(() => props.period.pxPerYear * props.zoom)
const step = computed(() => tickStep(scale.value))

/** Years covered: the period plus anything drawn past it, rounded out to whole ticks. An event is drawn at its start year only. */
const range = computed(() => {
  const next = config.periods[props.period.index + 1]?.startYear ?? config.layout.endYear
  const lo = Math.min(props.period.startYear, ...props.events.map((e) => e.start))
  const hi = Math.max(next, ...props.events.map((e) => (e.kind === 'person' ? e.end : e.start)))
  return { start: Math.floor(lo / step.value) * step.value, end: Math.ceil(hi / step.value) * step.value }
})
const x = (year: number) => PAD + (year - range.value.start) * scale.value
const trackWidth = computed(() => x(range.value.end) + POINT_WIDTH)

const ticks = computed(() => {
  const { start, end } = range.value
  const mixedEras = start < 0 && end > 0
  const out: { year: number; x: number; label: string }[] = []
  for (let year = start; year <= end; year += step.value) {
    out.push({ year, x: x(year), label: mixedEras ? formatYear(year, eraLabels.value) : String(Math.abs(year)) })
  }
  return out
})

const people = computed(() => {
  const list = props.filter === 'events' ? [] : props.events.filter((e) => e.kind === 'person')
  const boxes = list.map((e) => ({ left: x(e.start), right: x(e.start) + Math.max((e.end - e.start) * scale.value, PERSON_MIN) }))
  const rows = packRows(boxes, 12)
  return list.map((event, i) => ({ event, left: boxes[i].left, width: boxes[i].right - boxes[i].left, row: rows[i] }))
})
const points = computed(() => {
  const list = props.filter === 'people' ? [] : props.events.filter((e) => e.kind !== 'person')
  // An event that lasts draws a line to its end year (cut off at the track's end) and keeps its row clear that far.
  const spans = list.map((e) => (e.end > e.start ? Math.min(x(e.end), trackWidth.value) - x(e.start) : 0))
  const boxes = list.map((e, i) => {
    const left = x(e.start) - MARKER_RADIUS
    return { left, right: left + Math.max(POINT_WIDTH, MARKER_RADIUS + spans[i]) }
  })
  const rows = packRows(boxes, 12)
  return list.map((event, i) => ({ event, left: boxes[i].left, row: rows[i], span: spans[i] }))
})
const rowCount = (items: { row: number }[]) => Math.max(0, ...items.map((i) => i.row + 1))
const selectedPoint = computed(() => points.value.find((p) => p.event.slug === props.selectedSlug))

// ── Scrolling ──
const scroller = ref<HTMLElement | null>(null)
const ruler = ref<HTMLElement | null>(null)
const { isDragging, mount } = useDragScroll(
  scroller,
  () => scroller.value?.scrollLeft ?? 0,
  (left) => { if (scroller.value) scroller.value.scrollLeft = left },
)

/**
 * A person's age at the year under the pointer, shown above their bar: while the mouse is over it, or
 * after a tap, until the next press in the canvas or the next scroll.
 */
const tip = ref<{ left: number; top: number; shift: number; text: string } | null>(null)
function showAge(e: MouseEvent, person: LaidOutEvent) {
  const canvas = scroller.value?.parentElement
  if (!canvas) return
  const view = canvas.getBoundingClientRect()
  const bar = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const age = ageAt(e.clientX - bar.left, scale.value, person.end - person.start)
  const left = e.clientX - view.left
  tip.value = {
    left,
    top: bar.top - view.top,
    // slides from left-aligned to right-aligned across the canvas, so it never leaves it
    shift: left / view.width,
    text: `${l(person.title)} · ${
      person.end > person.start
        ? t('explorer.ageAt', { n: age, year: formatYear(person.start + age, eraLabels.value) })
        : dates(person)
    }`,
  }
}

const visible = ref({ from: 0, to: 0 })
/** While the view shows no entry: the slug of the nearest one, by direction. */
const jumps = ref<Record<string, string>>({})
let centerYear = 0
function measure() {
  tip.value = null // the view moved under the mouse
  const el = scroller.value
  if (!el) return
  // The year row sits outside the scroller, so the page can scroll under it: keep it level with the track.
  if (ruler.value) ruler.value.style.transform = `translateX(${-el.scrollLeft}px)`
  const { start, end } = range.value
  const yearAt = (px: number) => Math.min(end, Math.max(start, start + (px - PAD) / scale.value))
  visible.value = { from: Math.round(yearAt(el.scrollLeft)), to: Math.round(yearAt(el.scrollLeft + el.clientWidth)) }
  centerYear = yearAt(el.scrollLeft + el.clientWidth / 2)

  const items = [...el.querySelectorAll<HTMLElement>('[data-slug]')]
  const view = el.getBoundingClientRect()
  const found = nearestOffscreen(
    { left: view.left + EDGE, right: view.right - EDGE, top: view.top + TOP, bottom: view.bottom - EDGE },
    items.map((item) => item.getBoundingClientRect()),
  )
  jumps.value = Object.fromEntries(Object.entries(found).map(([dir, i]) => [dir, items[i].dataset.slug ?? '']))
}
const visibleLabel = computed(() => formatDateRange(visible.value.from, visible.value.to, eraLabels.value))

/** Vertical scroll that brings `box` into view, moving no further than needed. */
const nudgeY = (view: DOMRect, box: DOMRect) =>
  box.top < view.top + TOP ? box.top - view.top - TOP : box.bottom > view.bottom - EDGE ? box.bottom - view.bottom + EDGE : 0

// The page's reduced-motion setting (a class on the Explorer root) also covers scripted scrolling.
const glide = (): ScrollBehavior => (scroller.value?.closest('.is-calm') ? 'auto' : 'smooth')

/**
 * Scroll sideways by `left` and bring `box` into view vertically. The canvas is as tall as its rows, so
 * the page's main column does the vertical part; where the canvas has a height of its own (full screen,
 * phones) it scrolls itself.
 */
function bring(el: HTMLElement, box: DOMRect, left: number, behavior: ScrollBehavior, page = true) {
  if (el.scrollHeight > el.clientHeight) return el.scrollBy({ left, top: nudgeY(el.getBoundingClientRect(), box), behavior })
  el.scrollBy({ left, behavior })
  const main = page ? el.closest<HTMLElement>('.tlx-main') : null
  main?.scrollBy({ top: nudgeY(main.getBoundingClientRect(), box), behavior })
}

/**
 * Bring the selected item into view: centred horizontally (a bar wider than
 * the view shows its start), and vertically moved only as far as needed, so
 * as much of the other band as possible stays visible.
 */
function reveal(behavior: ScrollBehavior) {
  const el = scroller.value
  const target = el?.querySelector<HTMLElement>('.is-selected')
  if (!el || !target) return
  const view = el.getBoundingClientRect()
  const box = target.getBoundingClientRect()
  const centerX = box.width > view.width ? box.left + view.width / 2 - 48 : box.left + box.width / 2
  bring(el, box, centerX - (view.left + view.width / 2), behavior, props.picked)
}

/** Jump to an off-screen entry: it lands at the edge it came in from, and takes the focus the arrow is about to lose. */
function jumpTo(slug: string) {
  const el = scroller.value
  const item = el?.querySelector<HTMLElement>(`[data-slug="${slug}"]`)
  if (!el || !item) return
  const view = el.getBoundingClientRect()
  const box = item.getBoundingClientRect()
  bring(el, box, box.left >= view.right - EDGE ? box.left - view.left - EDGE : box.right <= view.left + EDGE ? box.right - view.right + EDGE : 0, glide())
  ;(item.querySelector<HTMLElement>('button') ?? item).focus({ preventScroll: true })
}

// A click inside the canvas selects without moving it; a selection from outside scrolls to it.
let pickedHere = false
function pick(slug: string) {
  pickedHere = slug !== props.selectedSlug
  emit('select', slug)
}
function tap(e: MouseEvent, person: LaidOutEvent) {
  pick(person.slug)
  if (e.detail) showAge(e, person) // a touch has no hover, so the tap shows the age; a key press has no position
}
watch(() => props.selectedSlug, () => {
  if (pickedHere) pickedHere = false
  else void nextTick(() => reveal(glide()))
})
watch(() => [props.period.id, props.events], () => nextTick(() => { reveal('auto'); measure() }))
watch(() => props.filter, () => nextTick(measure))
// Zooming keeps the year at the centre of the view in place.
watch(() => props.zoom, async () => {
  const year = centerYear
  await nextTick()
  const el = scroller.value
  if (el) el.scrollLeft = x(year) - el.clientWidth / 2
  measure()
})

let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  mount()
  resizeObserver = new ResizeObserver(measure)
  if (scroller.value) resizeObserver.observe(scroller.value)
  reveal('auto')
  measure()
})
onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <section class="tlx-canvas" :aria-label="`${t('explorer.people')} & ${t('explorer.events')}`">
    <header class="tlx-canvas-head">
      <p class="tlx-label">{{ t('explorer.brand') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ t('explorer.people') }} &amp; {{ t('explorer.events') }}</p>
      <p data-testid="explorer-range">{{ visibleLabel }}</p>
    </header>

    <div class="tlx-years" aria-hidden="true">
      <div ref="ruler">
        <span v-for="tick in ticks" :key="tick.year" :style="{ left: tick.x + 'px' }">{{ tick.label }}</span>
      </div>
    </div>

    <!-- Only while the view is empty: one arrow per direction that has entries. -->
    <button
      v-for="(slug, dir) in jumps"
      :key="dir"
      type="button"
      class="tlx-jump"
      :class="`tlx-jump--${dir}`"
      :title="t(`explorer.jump.${dir}`)"
      :aria-label="t(`explorer.jump.${dir}`)"
      @click="jumpTo(slug)"
    />

    <!-- focusable so the arrow keys scroll it -->
    <div ref="scroller" class="tlx-scroll" :class="{ 'is-dragging': isDragging }" tabindex="0" @scroll.passive="measure" @pointerdown="tip = null">
      <div class="tlx-track" :style="{ width: trackWidth + 'px' }">
        <div class="tlx-bands" :style="{ backgroundSize: `${step * scale}px 100%`, backgroundPositionX: PAD + 'px' }">
          <div v-if="people.length" class="tlx-band">
            <p class="tlx-label">{{ t('explorer.people') }}</p>
            <div class="tlx-band-rows" :style="{ height: rowCount(people) * PERSON_PITCH - 16 + 'px' }">
              <!-- The whole bar is clickable; the button inside is its label, which sticks to the
                   view's left edge so a bar that starts off-screen still shows whose it is. -->
              <div
                v-for="it in people"
                :key="it.event.slug"
                class="tlx-person"
                :class="{ 'is-selected': it.event.slug === selectedSlug, 'is-family': familySlugs?.includes(it.event.slug) }"
                :style="{ left: it.left + 'px', top: it.row * PERSON_PITCH + 'px', width: it.width + 'px' }"
                :data-slug="it.event.slug"
                @click="tap($event, it.event)"
                @pointermove="$event.pointerType === 'mouse' && showAge($event, it.event)"
                @pointerleave="tip = null"
              >
                <button type="button" :aria-pressed="it.event.slug === selectedSlug">
                  <span class="tlx-medallion" aria-hidden="true">
                    <img :src="medallionTint" alt="" />
                    <img :src="anonymousBust" alt="" />
                  </span>
                  <span class="tlx-person-name tlx-serif">{{ l(it.event.title) }}</span>
                  <span class="tlx-person-dates">{{ dates(it.event) }}</span>
                </button>
              </div>
            </div>
          </div>

          <div v-if="points.length" class="tlx-band tlx-band--events">
            <p class="tlx-label">{{ t('explorer.events') }}</p>
            <div class="tlx-band-rows" :style="{ height: rowCount(points) * POINT_PITCH - 20 + 'px' }">
              <div v-if="selectedPoint" class="tlx-guide" :style="{ left: selectedPoint.left + MARKER_RADIUS - 0.5 + 'px' }" />
              <button
                v-for="it in points"
                :key="it.event.slug"
                type="button"
                class="tlx-point"
                :class="{ 'is-selected': it.event.slug === selectedSlug }"
                :style="{ left: it.left + 'px', top: it.row * POINT_PITCH + 'px' }"
                :data-slug="it.event.slug"
                :aria-pressed="it.event.slug === selectedSlug"
                :title="l(it.event.title)"
                @click="pick(it.event.slug)"
              >
                <span>
                  <small>{{ dates(it.event) }}<template v-if="it.event.slug === selectedSlug">&nbsp;&nbsp;·&nbsp;&nbsp;{{ t('explorer.selected') }}</template></small>
                  <strong>{{ l(it.event.title) }}</strong>
                </span>
                <i v-if="it.span" class="tlx-point-span" :style="{ width: it.span + 'px' }" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- for a pointer only: a screen reader has the name and dates on the bar's button -->
    <p
      v-if="tip && !isDragging"
      class="tlx-age"
      aria-hidden="true"
      data-testid="explorer-age"
      :style="{ left: tip.left + 'px', top: tip.top + 'px', transform: `translate(${-100 * tip.shift}%, calc(-100% - 6px))` }"
    >{{ tip.text }}</p>

    <p v-if="!people.length && !points.length" class="tlx-empty">{{ t('explorer.noMatches') }}</p>

    <footer class="tlx-canvas-foot">
      <p>{{ t('explorer.dragHint') }}</p>
      <button type="button" data-testid="explorer-dating-open" @click="emit('dating')">{{ t('explorer.chronologyHint') }}</button>
    </footer>
  </section>
</template>
