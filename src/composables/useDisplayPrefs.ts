import { reactive, watch } from 'vue'

/**
 * Figma 36:695 "Display & accessibility" preferences. Applied as classes /
 * zoom on <html> and persisted to localStorage (key `tl-geo-display`).
 */
type Prefs = { textSize: 'small' | 'default' | 'large'; highContrast: boolean; reducedMotion: boolean }
const KEY = 'tl-geo-display'
const ZOOM: Record<Prefs['textSize'], string> = { small: '0.92', default: '1', large: '1.12' }

function load(): Prefs {
  const base: Prefs = { textSize: 'default', highContrast: false, reducedMotion: false }
  try { return { ...base, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return base }
}

const prefs = reactive<Prefs>(load())

function apply() {
  const html = document.documentElement
  html.classList.toggle('tl-high-contrast', prefs.highContrast)
  html.classList.toggle('tl-reduced-motion', prefs.reducedMotion)
  const app = document.getElementById('app')
  if (app) app.style.zoom = ZOOM[prefs.textSize]
}

let started = false
export function useDisplayPrefs() {
  if (!started) {
    started = true
    apply()
    watch(prefs, () => {
      apply()
      try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage blocked */ }
    }, { deep: true })
  }
  return prefs
}
