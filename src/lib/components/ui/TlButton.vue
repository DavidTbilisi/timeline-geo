<script setup lang="ts">
/**
 * Button from the design file (06 · Components → Button).
 * Style=Primary|Secondary is the `variant` prop; Hover is a CSS state and
 * Disabled is the native attribute. Colours read the --tl-color-* tokens
 * with the design's values as fallbacks.
 */
withDefaults(defineProps<{
  variant?: 'primary' | 'secondary'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
}>(), { variant: 'primary', type: 'button', disabled: false })
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    :data-variant="variant"
    class="tl-button inline-flex h-[42px] items-center justify-center gap-[8px] whitespace-nowrap rounded-[var(--tl-radius-medium,12px)] px-[20px] font-sans text-[11px] font-semibold leading-[16px] transition-colors disabled:cursor-not-allowed disabled:opacity-[.45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--tl-color-border-accent,#176a65)]"
    :class="variant === 'primary'
      ? 'bg-[color:var(--tl-color-surface-accent,#176a65)] text-[color:var(--tl-color-text-inverse,#fffcf5)] enabled:hover:bg-[color:var(--tl-color-surface-accent-hover,#10534f)]'
      : 'border border-solid border-[color:var(--tl-color-border-default,#dccdb8)] bg-[color:var(--tl-color-surface-card,#fffcf5)] text-[color:var(--tl-color-text-primary,#2a211c)] enabled:hover:bg-[color:var(--tl-color-surface-selected,#ddeee8)]'"
  >
    <slot />
  </button>
</template>
