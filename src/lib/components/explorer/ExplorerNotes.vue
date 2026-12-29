<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * A side panel of explanatory notes: what a view covers and how to read it.
 * The text is the `explorer.notes.<name>` message subtree: label, title,
 * optional intro, keyed sections (label, optional title and text), an
 * optional notice and the action button's label. The default slot takes
 * sections built from data; they come first.
 */
const props = defineProps<{ name: string }>()
defineEmits<{ action: [] }>()

const { t, te, tm, rt } = useI18n()
const key = (path: string) => `explorer.notes.${props.name}.${path}`
const sections = computed(() => Object.values(tm(key('sections')) as Record<string, { label: string; title?: string; text?: string }>))
</script>

<template>
  <aside class="tlx-details tlx-notes" :data-testid="`explorer-notes-${name}`">
    <p class="tlx-label">{{ t(key('label')) }}</p>
    <h2 class="tlx-serif">{{ t(key('title')) }}</h2>
    <p v-if="te(key('intro'))" class="tlx-notes-intro">{{ t(key('intro')) }}</p>
    <slot />
    <section v-for="(s, i) in sections" :key="i">
      <p class="tlx-label">{{ rt(s.label) }}</p>
      <strong v-if="s.title">{{ rt(s.title) }}</strong>
      <p v-if="s.text">{{ rt(s.text) }}</p>
    </section>
    <div v-if="te(key('notice.title'))" class="tlx-notice">
      <strong>{{ t(key('notice.title')) }}</strong>
      <p>{{ t(key('notice.text')) }}</p>
    </div>
    <button type="button" class="tlx-details-open" data-testid="explorer-notes-action" @click="$emit('action')">{{ t(key('action')) }}</button>
  </aside>
</template>
