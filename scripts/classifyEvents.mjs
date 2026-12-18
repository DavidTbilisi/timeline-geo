/**
 * classifyEvents.mjs
 * Adds `kind: 'person' | 'event' | 'era'` to every entry in
 * src/data/events/period-N.json so the redesigned timeline can split
 * the canvas into People / Events lanes (Figma: Timeline Explorer / Desktop).
 *
 * The source events.json has no such field, so this is derived:
 *   - point entries (span < 2 years)            → 'event'
 *   - spans whose title reads like an era/group → 'era'
 *     (prophecies, church ages, journeys, wars, councils, reigns…)
 *   - every other span                          → 'person' (a lifespan)
 * scripts/data/kindOverrides.json can force any slug to a kind.
 *
 * Like computeEventLayout.mjs this post-processes the extracted JSON;
 * run it after `npm run extract`.
 *
 * Usage: node scripts/classifyEvents.mjs [--report]
 */

import { readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const { overrides } = JSON.parse(readFileSync(resolve(__dirname, 'data/kindOverrides.json'), 'utf8'))

const ERA_WORDS = new RegExp(
  '\\b(' + [
    'prophec(y|ies)', 'church', 'age', 'journey', 'wars?', 'council', 'reign', 'movement',
    'inquisition', 'invasion', 'oppression', 'rebuil[td]', 'rebuilding', 'ministry', 'preaching',
    'marriage', 'term', 'judges', 'king over', 'defeats', 'fortifies', 'taken', 'imprisoned',
    'imprisonment', 'travels', 'written', 'begins', 'proclaimed', 'millennium', 'judgment',
    'wound', 'rises', 'beasts?', 'trumpets', 'index', 'academy', 'dissolution', 'schism',
    'counter-reformation', 'independent', 'prosperous', 'rain', 'daniel \\d+', 'cast into',
    'lecturing', 'weeks', 'lollards', 'jesuits', 'calls', 'waning', 'dream',
  ].join('|') + ')\\b',
  'i',
)

export function classify(e) {
  if (overrides[e.slug]) return overrides[e.slug]
  if (Math.abs(e.end - e.start) < 2) return 'event'
  return ERA_WORDS.test(e.titleEn) ? 'era' : 'person'
}

const report = process.argv.includes('--report')
const counts = { person: 0, event: 0, era: 0 }
const eras = []
for (let i = 1; i <= 13; i++) {
  const p = resolve(ROOT, `src/data/events/period-${i}.json`)
  const events = JSON.parse(readFileSync(p, 'utf8'))
  for (const e of events) {
    e.kind = classify(e)
    counts[e.kind]++
    if (e.kind === 'era') eras.push(e.titleEn)
  }
  writeFileSync(p, JSON.stringify(events, null, 2) + '\n')
}
console.log('classifyEvents:', counts)
if (report) console.log('eras:\n  ' + eras.join('\n  '))
