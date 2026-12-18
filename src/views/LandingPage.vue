<script setup lang="ts">
import LandingView from '@/components/landing/LandingView.vue'
import AppMenu from '@/components/layout/AppMenu.vue'
</script>

<template>
  <!-- Figma "Timeline / Period overview" (3:14). The old intro splash, era
       arch and facts footer are not part of the redesign. -->
  <div class="relative w-full h-full overflow-hidden flex flex-col">
    <AppMenu />
    <LandingView />
  </div>
</template>
