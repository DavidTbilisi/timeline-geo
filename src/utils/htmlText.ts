/**
 * Strip HTML tags and decode common HTML entities to plain text.
 * Used for rendering JSON-sourced strings inside attribute contexts
 * (title attrs, alt attrs) or plain text nodes where browsers do not decode HTML.
 *
 * Handles tags via regex and the named/numeric entities that appear in
 * timeline detail JSONs (extracted from biblehistory.com): &ndash;, &mdash;,
 * &hellip;, &amp;, &lt;, &gt;, &quot;, &apos;, &nbsp;, &#NNN;.
 */

const NAMED_ENTITIES: Record<string, string> = {
  '&amp;':   '&',
  '&lt;':    '<',
  '&gt;':    '>',
  '&quot;':  '"',
  '&apos;':  "'",
  '&nbsp;':  ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&hellip;': '…',
}

export function htmlToPlainText(html: string | null | undefined): string {
  if (!html) return ''
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&[a-z]+;/gi, m => NAMED_ENTITIES[m.toLowerCase()] ?? m)
}

const ALLOWED_TAGS = new Set(['br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'span'])

/**
 * Allowlist HTML sanitizer for JSON-sourced article/date fragments.
 * Drops comments, script/style blocks, disallowed tags, and all attributes,
 * while preserving safe formatting tags and HTML entities.
 */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return ''
  let clean = html.replace(/<!--[\s\S]*?-->/g, '')
  // Repeat until stable so nested patterns like <scr<script>ipt> cannot re-form.
  let prev: string
  do {
    prev = clean
    clean = clean
      .replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(\/?)\s*([a-z][a-z0-9]*)\b[^>]*>/gi, (_, slash: string, rawTag: string) => {
        const tag = rawTag.toLowerCase()
        if (!ALLOWED_TAGS.has(tag)) return ''
        if (tag === 'br') return slash ? '' : '<br />'
        return slash ? `</${tag}>` : `<${tag}>`
      })
  } while (clean !== prev)
  // Escape any leftover unclosed '<' that isn't part of an emitted allowed tag.
  return clean.replace(/<(?!\/?(?:br\s*\/|b|strong|i|em|u|ul|ol|li|span)>)/gi, '&lt;')
}
