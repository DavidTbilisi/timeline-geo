<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRelations, isFemale, type Relative } from '@/composables/useRelations'

/** Figma 14:34 "Family tree": parents → siblings (incl. the selected person) → children. */
const props = defineProps<{ slug: string; name: string }>()
const emit = defineEmits<{ select: [slug: string] }>()
const { t } = useI18n()
const rel = useRelations()

const MAX_SIBLINGS = 5
const parents = computed(() => rel.parents(props.slug))
const siblingsAll = computed(() => rel.siblings(props.slug))
const siblingRow = computed<(Relative & { self?: boolean })[]>(() => [
  ...siblingsAll.value.slice(0, MAX_SIBLINGS),
  { slug: props.slug, name: props.name, relation: 'brother', female: isFemale(props.slug), self: true },
])
const moreSiblings = computed(() => Math.max(0, siblingsAll.value.length - MAX_SIBLINGS))
const children = computed(() => rel.children(props.slug))
</script>

<template>
  <div class="tree" data-testid="family-tree">
    <template v-if="parents.length">
      <p class="lbl">{{ t('explorer.person.parents') }}</p>
      <div class="row parents" :class="{ single: parents.length === 1 }">
        <component
          :is="p.slug ? 'button' : 'div'"
          v-for="p in parents"
          :key="p.relation"
          :type="p.slug ? 'button' : undefined"
          class="node"
          @click="p.slug && emit('select', p.slug)"
        >
          <span class="node-rel">{{ t(`explorer.relation.${p.relation}`) }}</span>
          <span class="node-sex" aria-hidden="true">{{ p.female ? '♀' : '♂' }}</span>
          <span class="node-name">{{ p.name }}</span>
        </component>
      </div>
      <div class="bus" aria-hidden="true" />
    </template>

    <p v-if="!parents.length && siblingsAll.length" class="lbl">{{ t('explorer.person.siblings') }}</p>
    <div class="row sibs" :class="{ linked: parents.length }">
      <component
        :is="s.self || !s.slug ? 'div' : 'button'"
        v-for="s in siblingRow"
        :key="s.slug ?? s.name"
        :type="s.self || !s.slug ? undefined : 'button'"
        class="node"
        :class="{ self: s.self }"
        :aria-current="s.self ? 'true' : undefined"
        @click="!s.self && s.slug && emit('select', s.slug)"
      >
        <span class="node-rel">{{ s.self ? t('explorer.relation.selected') : t(`explorer.relation.${s.relation}`) }}</span>
        <span class="node-sex" aria-hidden="true">{{ s.female ? '♀' : '♂' }}</span>
        <span class="node-name">{{ s.name }}</span>
      </component>
      <span v-if="moreSiblings" class="more">+{{ moreSiblings }}</span>
    </div>

    <template v-if="children.length">
      <p class="lbl mt">{{ t('explorer.person.children') }}</p>
      <div class="row sibs">
        <component
          :is="c.slug ? 'button' : 'div'"
          v-for="c in children.slice(0, 6)"
          :key="c.slug ?? c.name"
          :type="c.slug ? 'button' : undefined"
          class="node"
          @click="c.slug && emit('select', c.slug)"
        >
          <span class="node-rel">{{ t(`explorer.relation.${c.relation}`) }}</span>
          <span class="node-sex" aria-hidden="true">{{ c.female ? '♀' : '♂' }}</span>
          <span class="node-name">{{ c.name }}</span>
        </component>
        <span v-if="children.length > 6" class="more">+{{ children.length - 6 }}</span>
      </div>
    </template>

    <p v-if="!parents.length && !siblingsAll.length && !children.length" class="none">{{ t('explorer.person.noFamily') }}</p>
  </div>
</template>

<style scoped>
.lbl { margin: 0 0 10px; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.lbl.mt { margin-top: 20px; }
.row { display: flex; flex-wrap: wrap; gap: 10px; }
.parents { justify-content: space-between; padding: 0 28px; position: relative; }
.parents.single { justify-content: center; }
/* Connector between the two parents, then down to the sibling bus. */
.parents:not(.single)::before {
  content: ''; position: absolute; left: 50%; right: auto; width: calc(100% - 56px - 208px); transform: translateX(-50%);
  top: 50%; border-top: 1px solid #bfa17a;
}
.bus { height: 32px; position: relative; }
.bus::before { content: ''; position: absolute; left: 50%; top: 0; height: 16px; border-left: 1px solid #bfa17a; }
.bus::after { content: ''; position: absolute; left: 41px; right: 41px; top: 16px; border-top: 1px solid #bfa17a; }
.sibs.linked .node::before { content: ''; position: absolute; left: 50%; top: -17px; height: 16px; border-left: 1px solid #bfa17a; }
.sibs { justify-content: space-between; }

.node {
  position: relative; width: 82px; min-height: 45px; padding: 8px 8px 7px;
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px; text-align: left;
  border: 1px solid var(--tl-color-border-default); border-radius: 8px;
  background: var(--tl-color-surface-card); font-family: var(--tl-font-body);
}
.parents .node { width: 104px; }
button.node { cursor: pointer; transition: border-color 150ms ease, background-color 150ms ease; }
button.node:hover { border-color: var(--tl-color-border-accent); background: #f6fbf8; }
button.node:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
.node.self { border: 2px solid var(--tl-color-border-accent); background: var(--tl-color-surface-selected); }
.node-rel { font: 600 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.self .node-rel, .self .node-name { color: var(--tl-color-text-accent); }
.node-sex { position: absolute; right: 8px; top: 6px; font-size: 13px; line-height: 1; color: var(--tl-color-text-accent); }
.node-name { font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); word-break: break-word; }
.more { align-self: center; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.none { margin: 0; font: 400 12px/18px var(--tl-font-body); color: var(--tl-color-text-secondary); }
</style>
