<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { ResolvedPeriod } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { formatDateRange, formatYear } from '../../layout'

const emit = defineEmits<{ locale: [code: string] }>()

const { t, locale } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()

/** The years a period spans on the timeline: up to the next period's first year, and open-ended for the last. */
function years(p: ResolvedPeriod) {
  const labels = { bc: t('timeline.bc'), ad: t('timeline.ad') }
  const next = config.periods[p.index + 1]
  return next ? formatDateRange(p.startYear, next.startYear, labels) : `${formatYear(p.startYear, labels)}–`
}
</script>

<template>
  <aside class="tlx-sidebar">
    <p class="tlx-label">{{ t('explorer.explore') }}</p>
    <h2 class="tlx-serif">{{ l(config.title) }}</h2>
    <p>{{ t('explorer.navigateByPeriod') }}</p>

    <!-- Links keep the current route and swap the period slug, so the view works under any `:slug` route. -->
    <nav :aria-label="t('explorer.navigateByPeriod')">
      <RouterLink v-for="p in config.periods" :key="p.id" class="tlx-nav-item" :to="{ params: { slug: p.slug } }">
        {{ l(p.name) }}
        <small>{{ years(p) }}</small>
      </RouterLink>
    </nav>

    <div class="tlx-sidebar-foot">
      <hr />
      <p class="tlx-label">{{ t('explorer.display') }}</p>
      <p class="tlx-display">
        <template v-for="(code, i) in config.locales.available" :key="code">
          <span v-if="i" aria-hidden="true">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
          <button type="button" :lang="code" :aria-pressed="code === locale" @click="emit('locale', code)">
            {{ config.locales.names[code] ?? code }}
          </button>
        </template>
      </p>
      <p>{{ t('explorer.interpretive') }}</p>
    </div>
  </aside>
</template>
