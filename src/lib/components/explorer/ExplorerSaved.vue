<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useFavoritesStore } from '../../stores/favorites'

/**
 * Saved entries, grouped by period, and a link to the current view
 * (Figma "Timeline / Saved collections and share").
 */
const props = defineProps<{ link: string; selectedSlug: string | null }>()
const emit = defineEmits<{ select: [slug: string, periodId: number] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const favStore = useFavoritesStore()

const groups = computed(() =>
  config.periods
    .map((period) => ({ period, items: favStore.slugs.map((s) => favStore.eventCache[s]).filter((e) => e?.period === period.id) }))
    .filter((group) => group.items.length),
)
// Entries saved before their titles were stored get them once their period is loaded.
onMounted(() => { if (favStore.slugs.some((s) => !favStore.eventCache[s])) void useEventsStore().loadAll() })

const field = ref<HTMLInputElement | null>(null)
const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(props.link)
  } catch {
    field.value?.select() // clipboard blocked: the link is selected, ready to copy by hand
    return
  }
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}
</script>

<template>
  <section class="tlx-workspace tlx-collections" data-testid="explorer-saved" :aria-label="t('explorer.collection.title')">
    <p class="tlx-label">{{ t('explorer.collection.label') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ t('explorer.collection.byPeriod') }}</p>
    <h2 class="tlx-serif">{{ t('explorer.collection.title') }}</h2>
    <p class="tlx-hint">{{ t('explorer.collection.subtitle') }}</p>

    <p v-if="!groups.length" class="tlx-card tlx-hint">{{ t('nav.noFavorites') }}</p>
    <div v-for="group in groups" :key="group.period.id" class="tlx-card tlx-collection">
      <p class="tlx-label">{{ t('explorer.period') }}</p>
      <h3 class="tlx-serif">{{ l(group.period.name) }}</h3>
      <p class="tlx-hint">{{ t('explorer.collection.count', group.items.length) }}</p>
      <div class="tlx-pills">
        <button
          v-for="e in group.items"
          :key="e.slug"
          type="button"
          class="tlx-pill"
          :aria-pressed="e.slug === selectedSlug"
          @click="emit('select', e.slug, e.period)"
        >
          {{ l(e.title) }}
        </button>
      </div>
    </div>

    <div class="tlx-card tlx-share">
      <p class="tlx-label">{{ t('explorer.share.label') }}</p>
      <strong>{{ t('explorer.share.title') }}</strong>
      <p class="tlx-hint">{{ t('explorer.share.hint') }}</p>
      <div class="tlx-field">
        <input ref="field" type="text" readonly :value="link" :aria-label="t('explorer.share.label')" data-testid="explorer-share-link" @focus="field?.select()" />
        <button type="button" class="tlx-button" data-testid="explorer-share-copy" @click="copy">{{ t(copied ? 'explorer.share.copied' : 'explorer.share.copy') }}</button>
      </div>
      <p class="tlx-hint">{{ t('explorer.share.note') }}</p>
    </div>
  </section>
</template>
