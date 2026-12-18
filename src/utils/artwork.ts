import { withBase } from './assetUrl'
import type { PeriodData } from '@/types/event'

/**
 * Figma page 07 · Artwork. Exports live in public/media/artwork/
 * (landscape.png, period-1.png … period-5.png). Periods without Figma
 * artwork — and any export that hasn't been added yet — fall back to the
 * period's existing landing image via the <img> error handler.
 */
export const FIGMA_ARTWORK_PERIODS = new Set([1, 2, 3, 4, 5])

export function periodArtwork(p: PeriodData): { src: string; fallback: string } {
  const fallback = withBase(p.landingImage)
  return FIGMA_ARTWORK_PERIODS.has(p.id)
    ? { src: withBase(`media/artwork/period-${p.id}.png`), fallback }
    : { src: fallback, fallback }
}

export const LANDSCAPE_ARTWORK = 'media/artwork/landscape.png'

/** <img @error> helper: swap to the fallback once. */
export function useFallback(e: Event, fallback: string) {
  const img = e.target as HTMLImageElement
  if (img.dataset.fellBack) return
  img.dataset.fellBack = '1'
  img.src = fallback
}
