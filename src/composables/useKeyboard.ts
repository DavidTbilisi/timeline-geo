import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '@/stores/timeline'
import { PERIODS } from '@/data/periods'

/**
 * Returns true when the keyboard event originated inside a text-input element
 * that should consume the key itself (input, textarea, select, contenteditable).
 */
export function isTextTarget(e: KeyboardEvent): boolean {
  const el = e.target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
  if (el.isContentEditable) return true
  return false
}

/**
 * useKeyboard — attaches global keyboard shortcuts for the timeline page.
 *
 * ArrowLeft/Right and +/- are handled in TimelineView so they drive the
 * momentum scroller directly instead of desyncing the store.
 *
 * F            toggle in-app fullscreen mode
 * Escape       peel back overlay → info panel → selection → fullscreen
 */
export function useKeyboard() {
  const tlStore = useTimelineStore()
  const router = useRouter()

  function onKeydown(e: KeyboardEvent) {
    if (isTextTarget(e)) return

    switch (e.key) {
      case 'f':
      case 'F':
        tlStore.fullscreen = !tlStore.fullscreen
        break

      case 'Escape':
        // Peel back one layer at a time: article overlay → info panel → selection → full screen.
        if (tlStore.detailOpen) {
          tlStore.closeEvent()
        } else if (tlStore.infoPanel) {
          tlStore.infoPanel = null
        } else if (tlStore.selectedSlug) {
          tlStore.clearSelection()
          const period = PERIODS[tlStore.activePeriod - 1]
          if (period) router.push('/period/' + period.slug)
        } else if (tlStore.fullscreen) {
          tlStore.fullscreen = false
        }
        break
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', onKeydown)
  })
}
