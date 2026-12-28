<script setup lang="ts">
/**
 * Tooltip chip from the design file (06 · Components → Tooltip / Icon
 * action). Purely visual: the control it labels carries the accessible
 * name, so the chip is hidden from assistive tech.
 */
defineProps<{ label: string }>()
</script>

<template>
  <span
    aria-hidden="true"
    class="tl-tooltip inline-flex h-[30px] min-w-[100px] items-center whitespace-nowrap rounded-[var(--tl-radius-small,4px)] bg-[color:var(--tl-color-surface-chrome,#2a211c)] px-[12px] font-sans text-[11px] font-medium text-[color:var(--tl-color-text-inverse,#fffcf5)]"
  >{{ label }}</span>
</template>
