/** text.mjs — repairs for text taken from a source site. */

// Windows-1252 for the bytes 0x80–0x9f; the five it leaves undefined stay as C1 controls.
const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'
const TAIL = `[${CP1252}\u00a0-\u00bf]`
const BROKEN = new RegExp(`[\u00c2-\u00df]${TAIL}|[\u00e0-\u00ef]${TAIL}{2}|[\u00f0-\u00f4]${TAIL}{3}`, 'g')
const utf8 = new TextDecoder('utf-8', { fatal: true })
const toByte = (ch) => { const i = CP1252.indexOf(ch); return i < 0 ? ch.charCodeAt(0) : 0x80 + i }

/**
 * Undo UTF-8 that was read as Windows-1252: "LefÃ¨vre" → "Lefèvre".
 * shortcut: repairs every accented letter followed by such a symbol, so real text
 * like "CAFÉ”" would be changed too. Fine for English sources; score the candidates
 * (as ftfy does) before using it on other languages.
 */
export function fixMojibake(text) {
  return text.replace(BROKEN, (run) => {
    try { return utf8.decode(Uint8Array.from(run, toByte)) } catch { return run }
  })
}
