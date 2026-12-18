<script setup lang="ts">
import { ref } from 'vue'
import { useTimelineConfig } from '@lib/config'
import { resolveAsset } from '@lib/theme'

const STORAGE_KEY = 'tl-intro-seen'
function seen(): boolean {
  try { return sessionStorage.getItem(STORAGE_KEY) === '1' } catch { return false }
}

/** Shown once per session (landing overlay panel). */
const show = ref(!seen())
const fading = ref(false)

const config = useTimelineConfig()
const introScreen = resolveAsset(config, 'css/img/intro_screen.jpg')
const introLogo = resolveAsset(config, 'css/img/intro_logo.png')
const introButton = resolveAsset(config, 'css/img/intro_button.png')

function handleLaunch() {
  if (fading.value) return
  fading.value = true
  setTimeout(() => {
    try { sessionStorage.setItem(STORAGE_KEY, '1') } catch { /* storage blocked */ }
    show.value = false
  }, 300)
}
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 flex items-center justify-center cursor-pointer select-none"
    :class="fading ? 'opacity-0' : 'opacity-100'"
    :style="`transition: opacity 300ms ease; background: url('${introScreen}') center center / cover no-repeat;`"
    @click="handleLaunch"
  >
    <div class="flex flex-col items-center gap-8" @click.stop="handleLaunch">
      <img
        :src="introLogo"
        alt="Timeline logo"
        class="max-w-xs w-full pointer-events-none"
      />
      <!--
        intro_button.png is a sprite: two 98×47 frames stacked (normal on
        top, hover below), as in the reference site's `div.launch`. Show one
        frame and shift the background on hover/focus.
      -->
      <button
        type="button"
        data-testid="launch-btn"
        class="launch-btn block h-[47px] w-[98px] cursor-pointer border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        :style="{ backgroundImage: `url('${introButton}')` }"
        @click.stop="handleLaunch"
      >
        <span class="sr-only">Launch timeline</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.launch-btn {
  background-repeat: no-repeat;
  background-position: 0 0;
}
.launch-btn:hover,
.launch-btn:focus-visible {
  background-position: 0 -47px;
}
</style>
