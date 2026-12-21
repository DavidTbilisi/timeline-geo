import { htmlToPlainText } from './htmlText'

/** "1446 BC" / "31 AD" with locale-aware era suffixes (pass i18n `t`). */
export function formatYear(year: number, t: (k: string) => string): string {
  const y = Math.round(year)
  return y <= 0 ? `${Math.abs(y) || 1} ${t('timeline.bc')}` : `${y} ${t('timeline.ad')}`
}

/** "1550–1375 BC" when both ends share an era, else "4 BC–31 AD". */
export function formatYearRange(a: number, b: number, t: (k: string) => string): string {
  const [lo, hi] = a <= b ? [a, b] : [b, a]
  const ra = Math.round(lo), rb = Math.round(hi)
  if ((ra <= 0) === (rb <= 0)) {
    const suffix = ra <= 0 ? t('timeline.bc') : t('timeline.ad')
    return `${Math.abs(ra)}–${Math.abs(rb)} ${suffix}`
  }
  return `${formatYear(ra, t)}–${formatYear(rb, t)}`
}

/**
 * Plain-text event date string: picks KA when available, strips HTML and
 * trailing age parentheticals like "(930)", and localizes BC/AD suffixes.
 */
export function formatEventDates(
  en: string | null | undefined,
  ka: string | null | undefined,
  locale: string,
  t: (k: string) => string,
): string {
  const raw = locale === 'ka' && ka ? ka : en ?? ''
  let text = htmlToPlainText(raw).replace(/\s*\([^)]*\)\s*$/, '')
  if (locale === 'ka' && !ka) {
    text = text.replace(/\bBC\b/g, t('timeline.bc')).replace(/\bAD\b/g, t('timeline.ad'))
  }
  return text
}
