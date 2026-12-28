<script setup lang="ts">
/**
 * Search field from the design file (06 · Components → Search field).
 * Focus thickens the border to 2px; the extra pixel is an inset shadow so
 * the text doesn't shift, matching the Default/Focus variants exactly.
 */
withDefaults(defineProps<{
  placeholder?: string
  /** Accessible name; defaults to the placeholder. */
  label?: string
}>(), { placeholder: 'Search people and events…', label: undefined })

const model = defineModel<string>({ default: '' })
</script>

<template>
  <input
    v-model="model"
    type="search"
    :placeholder="placeholder"
    :aria-label="label ?? placeholder"
    class="tl-search-field h-[42px] w-full rounded-[var(--tl-radius-medium,12px)] border border-solid border-[color:var(--tl-color-border-default,#dccdb8)] bg-[color:var(--tl-color-surface-card,#fffcf5)] px-[13px] font-sans text-[12px] font-normal leading-[18px] text-[color:var(--tl-color-text-primary,#2a211c)] placeholder:text-[color:var(--tl-color-text-secondary,#6f5d50)] focus:border-[color:var(--tl-color-border-accent,#176a65)] focus:shadow-[inset_0_0_0_1px_var(--tl-color-border-accent,#176a65)] focus:outline-none"
  />
</template>
