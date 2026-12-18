<script setup lang="ts">
import { computed } from 'vue'
import { useTimelineStore } from '@/stores/timeline'
import { useI18n } from 'vue-i18n'

const tlStore = useTimelineStore()
const { t } = useI18n()

const parts = computed(() => {
  const { value, era } = tlStore.currentYearLabel
  if (era === 'future') return { value: t('timeline.future'), era: '' }
  return { value: String(value), era: era === 'bc' ? t('timeline.bc') : t('timeline.ad') }
})
</script>

<template>
  <!-- Figma 5:34 immersive view: teal year pill on the center line -->
  <div class="year-bubble" data-testid="year-bubble">
    {{ parts.value }}<span v-if="parts.era">{{ parts.era }}</span>
  </div>
</template>

<style scoped>
.year-bubble {
  border-radius: 8px;
  background: var(--tl-color-surface-accent);
  color: #fff;
  box-shadow: 0 2px 8px #45301f33;
  font: 600 11px/26px var(--tl-font-body);
}
.year-bubble span { margin-left: 4px; }
</style>
