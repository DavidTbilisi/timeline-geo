<script setup lang="ts">
/**
 * Floating panel for menus such as the search results and saved items.
 * The design file has no dropdown component, so this follows its card
 * language: card surface, default border, medium radius, soft brown shadow.
 * Position it from the outside (classes fall through to the root).
 */
defineProps<{
  /** Small uppercase caption above the items, e.g. a result count. */
  heading?: string
}>()
</script>

<template>
  <div
    class="tl-menu-panel overflow-hidden rounded-[var(--tl-radius-medium,12px)] border border-solid border-[color:var(--tl-color-border-default,#dccdb8)] bg-[color:var(--tl-color-surface-card,#fffcf5)] font-sans text-[color:var(--tl-color-text-primary,#2a211c)] shadow-[0_12px_28px_rgba(69,48,31,0.22)]"
  >
    <p
      v-if="heading"
      class="border-b border-solid border-[color:var(--tl-color-border-subtle,#e9e1d9)] px-[14px] py-[8px] text-[10px] font-bold uppercase leading-[14px] tracking-[0.06em] text-[color:var(--tl-color-text-muted,#786657)]"
    >
      {{ heading }}
    </p>
    <div class="max-h-[288px] overflow-y-auto p-[6px]">
      <slot />
    </div>
  </div>
</template>
