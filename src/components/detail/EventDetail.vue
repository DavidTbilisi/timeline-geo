<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { useFavoritesStore } from '@/stores/favorites'
import { PERIODS } from '@/data/periods'
import { useI18n } from 'vue-i18n'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { sanitizeHtml } from '@/utils/htmlText'
import type { EventDetail as DetailType } from '@/types/detail'
import DetailArticle from './DetailArticle.vue'
import DetailScriptures from './DetailScriptures.vue'
import DetailRelated from './DetailRelated.vue'
import DetailImages from './DetailImages.vue'
import DetailVideos from './DetailVideos.vue'
import { log } from '@/utils/log'

const tlStore = useTimelineStore()
const eventsStore = useEventsStore()
const favStore = useFavoritesStore()
const { t, locale } = useI18n()
const { name: periodLookupName } = usePeriodCopy()

const overlayEl = ref<HTMLElement | null>(null)
const detail = ref<DetailType | null>(null)
const loading = ref(true)
const activeTab = ref<'article' | 'scriptures' | 'related' | 'images' | 'video'>('article')
const slug = computed(() => tlStore.activeEventSlug ?? '')

const isFav = computed(() => favStore.isFavorite(slug.value))
const periodData = computed(() => {
  if (!detail.value) return null
  return PERIODS[detail.value.period - 1] ?? null
})
const periodColor = computed(() => periodData.value?.color ?? '#555')
const title = computed(() => {
  if (!detail.value) return ''
  return locale.value === 'ka' && detail.value.titleKa ? detail.value.titleKa : detail.value.titleEn
})
const dates = computed(() => {
  if (!detail.value) return ''
  const raw = locale.value === 'ka' && detail.value.datesKa ? detail.value.datesKa : detail.value.datesEn
  return sanitizeHtml(raw)
})
const periodName = computed(() => periodLookupName(periodData.value?.slug))

const hasVideos = computed(() => (detail.value?.videos?.length ?? 0) > 0)

// Build the visible tab list dynamically
type TabKey = 'article' | 'scriptures' | 'related' | 'images' | 'video'
const visibleTabs = computed((): TabKey[] => {
  const tabs: TabKey[] = ['article', 'scriptures', 'related', 'images']
  if (hasVideos.value) tabs.push('video')
  return tabs
})

let previousFocus: HTMLElement | null = null

async function loadSlug(targetSlug: string) {
  if (!targetSlug) {
    log.warn('EventDetail mounted with no slug')
    detail.value = null
    loading.value = false
    return
  }
  log.ui('EventDetail load', { slug: targetSlug })
  loading.value = true
  activeTab.value = 'article'
  const loaded = await eventsStore.loadDetail(targetSlug)
  if (slug.value !== targetSlug) return
  detail.value = loaded
  loading.value = false
  if (!loaded) log.warn('EventDetail: detail not found', { slug: targetSlug })
}

watch(slug, (next) => { loadSlug(next) }, { immediate: true })

onMounted(() => {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  overlayEl.value?.focus()
})

onUnmounted(() => {
  previousFocus?.focus()
})

function close() {
  // The article overlay sits on top of the details panel; closing it
  // keeps the selection (and its /event/:slug URL).
  log.ui('EventDetail close', { slug: slug.value })
  tlStore.closeEvent()
}

function toggleFav() {
  if (detail.value) {
    log.ui('EventDetail toggleFav', { slug: slug.value, wasFav: isFav.value })
    favStore.toggle(slug.value, {
      slug: slug.value,
      titleEn: detail.value.titleEn,
      titleKa: detail.value.titleKa,
      period: detail.value.period,
    })
  }
}
</script>

<template>
  <div
    ref="overlayEl"
    class="detail-overlay"
    role="dialog"
    aria-modal="true"
    :aria-label="title || t('detail.loading')"
    tabindex="-1"
  >
    <!-- Colored header bar -->
    <div
      class="flex items-center gap-3 px-4 py-3 flex-shrink-0 relative overflow-hidden"
      :style="{ background: periodColor }"
    >
      <!-- Back button -->
      <button
        type="button"
        class="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors"
        :title="t('detail.back')"
        :aria-label="t('detail.back')"
        @click="close"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
      </button>

      <!-- Title block -->
      <div class="flex-1 min-w-0">
        <p v-if="periodName" class="text-white/60 text-[10px] uppercase tracking-widest font-semibold leading-none mb-0.5">{{ periodName }}</p>
        <h1 class="text-base font-bold text-white leading-tight truncate">{{ title || '…' }}</h1>
        <!-- eslint-disable-next-line vue/no-v-html -- sanitized via allowlist sanitizeHtml() -->
        <p v-if="dates" class="text-white/70 text-xs mt-0.5" v-html="dates" />
      </div>

      <!-- Favorite star button -->
      <button
        type="button"
        data-testid="favorite-button"
        class="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full transition-all"
        :class="isFav ? 'bg-white/25 text-yellow-300' : 'bg-black/20 text-white/50 hover:text-white/80 hover:bg-black/30'"
        :aria-pressed="isFav ? 'true' : 'false'"
        :aria-label="isFav ? t('detail.removeFavorite') : t('detail.addFavorite')"
        :title="isFav ? t('detail.removeFavorite') : t('detail.addFavorite')"
        @click="toggleFav"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" :fill="isFav ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
    </div>

    <!-- Loading state -->
    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <div class="flex flex-col items-center gap-3">
        <div class="w-8 h-8 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
        <span class="text-white/40 text-xs">{{ t('detail.loading') }}</span>
      </div>
    </div>

    <template v-else>
      <!-- Tabs -->
      <div class="flex border-b border-white/10 flex-shrink-0 bg-black/40 overflow-x-auto" role="tablist">
        <button
          v-for="tab in visibleTabs"
          :key="tab"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab"
          class="flex-shrink-0 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors relative"
          :class="activeTab === tab
            ? 'text-white'
            : 'text-white/40 hover:text-white/70'"
          :data-testid="`tab-${tab}`"
          @click="activeTab = tab"
        >
          {{ t(`detail.tabs.${tab}`) }}
          <!-- Active underline bar -->
          <span
            v-if="activeTab === tab"
            class="absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
            :style="{ background: periodColor }"
            aria-hidden="true"
          />
        </button>
      </div>

      <!-- Tab content -->
      <div class="flex-1 overflow-y-auto p-4 md:p-6" role="tabpanel" :class="{ '!p-0': activeTab === 'images' || activeTab === 'video' }">
        <DetailArticle v-if="activeTab === 'article'" :detail="detail" />
        <DetailScriptures v-else-if="activeTab === 'scriptures'" :scriptures="detail?.scriptures ?? []" />
        <DetailRelated v-else-if="activeTab === 'related'" :related="detail?.related ?? []" />
        <DetailImages
          v-else-if="activeTab === 'images'"
          :images="detail?.images ?? []"
          :period-color="periodColor"
          class="h-full"
        />
        <DetailVideos
          v-else-if="activeTab === 'video' && hasVideos"
          :videos="detail!.videos"
          class="h-full"
        />
      </div>
    </template>
  </div>
</template>
