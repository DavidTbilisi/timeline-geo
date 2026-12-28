<script setup lang="ts">
/**
 * One row of a TlMenuPanel: a title, an optional meta line, and an optional
 * accent stripe (the event's period colour, as on timeline events).
 * `active` is the keyboard-highlighted row and uses the selected-event
 * surface from the design file. Listeners and attributes fall through to
 * the native button.
 */
withDefaults(defineProps<{
  title: string
  meta?: string
  accent?: string
  active?: boolean
}>(), { active: false })
</script>

<template>
  <button
    type="button"
    class="tl-menu-item flex w-full items-stretch gap-[10px] rounded-[8px] px-[10px] py-[8px] text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--tl-color-border-accent,#176a65)]"
    :class="active
      ? 'bg-[color:var(--tl-color-surface-selected,#ddeee8)]'
      : 'hover:bg-[color:var(--tl-color-surface-selected,#ddeee8)]'"
    :data-active="active ? 'true' : undefined"
  >
    <span
      v-if="accent"
      aria-hidden="true"
      class="w-[3px] shrink-0 rounded-full"
      :style="{ backgroundColor: accent }"
    />
    <span class="min-w-0 flex-1">
      <span class="block truncate text-[13px] font-semibold leading-[18px] text-[color:var(--tl-color-text-primary,#2a211c)]">{{ title }}</span>
      <span
        v-if="meta"
        class="mt-[2px] block truncate text-[10px] font-bold leading-[14px] text-[color:var(--tl-color-surface-accent,#176a65)]"
      >{{ meta }}</span>
    </span>
  </button>
</template>
