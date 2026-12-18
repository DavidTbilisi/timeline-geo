<script setup lang="ts">
import { computed } from 'vue'
import { TL_ICONS, type TlIconName } from './icons'

/**
 * One icon from the design's Lucide set. Colour follows `currentColor`, so
 * the inverse variants are just a light text colour on a dark surface.
 * Decorative by default; pass `label` when the icon carries meaning alone.
 */
const props = withDefaults(defineProps<{
  name: TlIconName
  /** Pixel size; the design uses 24 in the library and 20 inside controls. */
  size?: number
  label?: string
}>(), { size: 24, label: undefined })

const icon = computed(() => TL_ICONS[props.name])
</script>

<template>
  <component
    :is="icon"
    :size="size"
    :stroke-width="1.8"
    :aria-hidden="label ? undefined : 'true'"
    :aria-label="label"
    :role="label ? 'img' : undefined"
    class="shrink-0"
  />
</template>
