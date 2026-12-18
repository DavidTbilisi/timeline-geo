/**
 * Parse a user-typed year into a signed year (negative = BC).
 * Accepts "1500 BC", "1500bc", "B.C. 1500", "30 AD", "-1500", "1500" (→ BC
 * when `defaultBC`), and the Georgian "ძვ.წ. 1500" / "ახ.წ. 30".
 */
export function parseYear(input: string, defaultBC = true): number | null {
  const s = input.trim().toLowerCase()
  if (!s) return null
  const m = s.match(/-?\d+/)
  if (!m) return NaN
  const n = parseInt(m[0], 10)
  if (n < 0) return n
  if (/\b(bc|b\.c\.|bce)\b|ძვ/.test(s)) return -n
  if (/\b(ad|a\.d\.|ce)\b|ახ/.test(s)) return n
  return defaultBC ? -n : n
}
