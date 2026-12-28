<script setup lang="ts">
import TlIcon from './TlIcon.vue'
import TlTooltip from './TlTooltip.vue'
import type { TlIconName } from './icons'

/**
 * Icon-only control from the design file (06 · Components → Icon controls /
 * Interaction states): a 44px hit area around a 20px icon, an accessible
 * name, and the label shown as a tooltip on hover or keyboard focus.
 */
withDefaults(defineProps<{
  icon: TlIconName
  /** Accessible name, also shown in the tooltip. */
  label: string
  pressed?: boolean
  disabled?: boolean
}>(), { pressed: undefined, disabled: false })
</script>

<template>
  <span class="tl-icon-button group relative inline-flex">
    <button
      type="button"
      :aria-label="label"
      :aria-pressed="pressed"
      :disabled="disabled"
      class="inline-flex size-[44px] items-center justify-center rounded-[7px] border border-solid border-[color:var(--tl-color-border-default,#dccdb8)] bg-[color:var(--tl-color-surface-card,#fffcf5)] text-[color:var(--tl-color-text-accent,#176a65)] transition-colors disabled:cursor-not-allowed disabled:opacity-[.45] enabled:hover:border-[color:var(--tl-color-border-accent,#176a65)] enabled:hover:shadow-[inset_0_0_0_1px_var(--tl-color-border-accent,#176a65)] focus-visible:border-[color:var(--tl-color-border-accent,#176a65)] focus-visible:shadow-[inset_0_0_0_1px_var(--tl-color-border-accent,#176a65)] focus-visible:outline-none aria-pressed:bg-[color:var(--tl-color-surface-selected,#ddeee8)]"
    >
      <TlIcon :name="icon" :size="20" />
    </button>
    <TlTooltip
      :label="label"
      class="pointer-events-none invisible absolute left-0 top-[54px] z-10 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100"
    />
  </span>
</template>
