import { describe, it, expect } from 'vitest'
import { htmlToPlainText, sanitizeHtml } from './htmlText'

describe('htmlToPlainText', () => {
  it('returns empty string for null/undefined/empty', () => {
    expect(htmlToPlainText(null)).toBe('')
    expect(htmlToPlainText(undefined)).toBe('')
    expect(htmlToPlainText('')).toBe('')
  })

  it('strips tags and decodes named, decimal, and hex entities', () => {
    expect(htmlToPlainText('3954&ndash;3024 <span>BC</span>')).toBe('3954–3024 BC')
    expect(htmlToPlainText('&#34;red&#34; &amp; &#x2014;')).toBe('"red" & —')
  })
})

describe('sanitizeHtml', () => {
  it('keeps safe formatting tags and strips attributes', () => {
    expect(sanitizeHtml('<span class="x" onclick="alert(1)">BC</span><br><b onmouseover="x()">Bold</b>'))
      .toBe('<span>BC</span><br /><b>Bold</b>')
  })

  it('strips scripts, styles, comments, and disallowed tags', () => {
    expect(sanitizeHtml('Hi<!--secret--><script>alert(1)</script><style>body{}</style><img src=x onerror=alert(1)>!'))
      .toBe('Hi!')
  })

  it('defeats nested tag smuggling like <scr<script>ipt>', () => {
    const out = sanitizeHtml('<scr<script></script>ipt>alert(1)</scr</script>ipt>')
    expect(out).not.toMatch(/<\/?script/i)
    expect(out).not.toContain('<')
  })

  it('strips reconstructed script tags after inner tag removal', () => {
    const out = sanitizeHtml('<scr<script>alert(1)</script>ipt>')
    expect(out).not.toMatch(/<\/?script/i)
    expect(out).not.toContain('<')
  })

  it('escapes stray unclosed angle brackets', () => {
    expect(sanitizeHtml('a < b and <script')).toBe('a &lt; b and &lt;script')
  })
})
