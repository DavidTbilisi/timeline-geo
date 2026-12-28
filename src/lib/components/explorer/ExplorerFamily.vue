<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useLocalized } from '../../i18n'
import type { Family } from '../../layout'

/**
 * A person's family as three generations (Figma "Timeline / Person selected + genealogy"):
 * parents, the person among any siblings, children. A relative is a button that selects them.
 */
const props = defineProps<{ person: LaidOutEvent; family: Family<LaidOutEvent> }>()
const emit = defineEmits<{ select: [slug: string, periodId: number] }>()

const { t } = useI18n()
const { l } = useLocalized()

const rows = computed(() => {
  const { parents, siblings, children } = props.family
  return [
    { role: 'parent', title: 'parents', people: parents },
    { role: 'sibling', title: siblings.length ? 'siblings' : 'selected', people: [...siblings, props.person].sort((a, b) => a.start - b.start) },
    { role: 'child', title: 'children', people: children },
  ].filter((row) => row.people.length)
})
</script>

<template>
  <section v-for="row in rows" :key="row.role" class="tlx-tree" data-testid="explorer-family">
    <p class="tlx-label">{{ t(`explorer.family.${row.title}`) }}</p>
    <div class="tlx-tree-row">
      <button
        v-for="e in row.people"
        :key="e.slug"
        type="button"
        :aria-current="e === person ? 'true' : undefined"
        :disabled="e === person"
        :data-slug="e.slug"
        @click="emit('select', e.slug, e.period)"
      >
        <span class="tlx-label">{{ t(`explorer.family.${e === person ? 'selected' : row.role}`) }}</span>
        {{ l(e.title) }}
      </button>
    </div>
  </section>
</template>
