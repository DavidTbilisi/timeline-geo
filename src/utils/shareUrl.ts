/** Absolute link to a timeline view (Figma 36:695 "Share this view"). */
export function shareUrl(o: { period: string; event?: string | null; zoom?: number; lanes?: string }): string {
  const base = new URL(import.meta.env.BASE_URL, window.location.origin)
  const url = new URL(o.event ? `event/${o.event}` : `period/${o.period}`, base)
  if (o.zoom && o.zoom !== 1) url.searchParams.set('zoom', String(o.zoom))
  if (o.lanes && o.lanes !== 'all') url.searchParams.set('lanes', o.lanes)
  return url.toString()
}
