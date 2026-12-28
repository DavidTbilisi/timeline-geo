<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import iconJourney from '../../assets/explorer/icon-journey-inverse.svg'
import iconTeaching from '../../assets/explorer/icon-teaching-inverse.svg'

const emit = defineEmits<{ locale: [code: string] }>()

const { t, locale } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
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
      </RouterLink>
    </nav>

    <div class="tlx-sidebar-foot">
      <!-- Shown in the design; these features do not exist yet. -->
      <ul class="tlx-study">
        <li aria-disabled="true" :title="t('explorer.unavailable')">
          <img :src="iconJourney" width="15" height="15" alt="" />{{ t('explorer.guidedJourneys') }}
        </li>
        <li aria-disabled="true" :title="t('explorer.unavailable')">
          <img :src="iconTeaching" width="15" height="15" alt="" />{{ t('explorer.teachingTools') }}
        </li>
      </ul>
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
