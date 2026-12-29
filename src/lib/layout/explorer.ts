/**
 * Row index for each `[left, right)` box: the lowest row where it does not
 * overlap an earlier box, keeping `gap` px between neighbours. Input order is preserved.
 */
export function packRows(boxes: readonly { left: number; right: number }[], gap = 0): number[] {
  const rowEnds: number[] = []
  const rows = new Array<number>(boxes.length)
  const byLeft = boxes.map((_, i) => i).sort((a, b) => boxes[a].left - boxes[b].left)
  for (const i of byLeft) {
    let row = rowEnds.findIndex((end) => end + gap <= boxes[i].left)
    if (row === -1) row = rowEnds.length
    rowEnds[row] = boxes[i].right
    rows[i] = row
  }
  return rows
}

export interface Family<T> { parents: T[]; siblings: T[]; children: T[] }

/**
 * A person's relatives among `all`, read from the `parents` links: the parents
 * that have an entry, everyone who shares one of them, and everyone who lists
 * the person as a parent. Each group is in order of start year.
 */
export function familyOf<T extends { slug: string; start: number; parents?: string[] }>(person: T, all: readonly T[]): Family<T> {
  const mine = person.parents ?? []
  const pick = (test: (e: T) => boolean | undefined) => all.filter((e) => e.slug !== person.slug && test(e)).sort((a, b) => a.start - b.start)
  return {
    parents: pick((e) => mine.includes(e.slug)),
    siblings: pick((e) => e.parents?.some((p) => mine.includes(p))),
    children: pick((e) => e.parents?.includes(person.slug)),
  }
}

export interface Lineage<T> { ancestors: T[][]; descendants: T[][] }

/**
 * Every recorded generation above and below a person, nearest first, each in
 * order of start year. A relative reached by two lines appears once, in the
 * nearer generation.
 */
export function lineageOf<T extends { slug: string; start: number; parents?: string[] }>(person: T, all: readonly T[]): Lineage<T> {
  const walk = (next: (of: T) => T[]) => {
    const seen = new Set([person.slug])
    const generations: T[][] = []
    for (let row = [person]; ; generations.push(row)) {
      row = [...new Set(row.flatMap(next))].filter((e) => !seen.has(e.slug)).sort((a, b) => a.start - b.start)
      if (!row.length) return generations
      for (const e of row) seen.add(e.slug)
    }
  }
  return {
    ancestors: walk((e) => all.filter((p) => e.parents?.includes(p.slug))),
    descendants: walk((e) => all.filter((c) => c.parents?.includes(e.slug))),
  }
}

/** Smallest round year step whose ticks sit at least `minPx` apart at `pxPerYear`. */
export function tickStep(pxPerYear: number, minPx = 80): number {
  return [1, 5, 10, 25, 50, 100, 250, 500].find((step) => step * pxPerYear >= minPx) ?? 1000
}

/** Age in whole years `px` along a bar drawn at `pxPerYear`; a bar drawn wider than the life stops at `lifespan`. */
export const ageAt = (px: number, pxPerYear: number, lifespan: number) => Math.min(Math.max(Math.floor(px / pxPerYear), 0), lifespan)

export interface Box { left: number; right: number; top: number; bottom: number }
export type Direction = 'left' | 'right' | 'up' | 'down'

/**
 * For a view that shows none of `boxes`: the index of the nearest box in each direction.
 * Left and right are boxes wholly beside the view; up and down are boxes above or below it
 * in the same columns. Empty when a box is on screen, or when there are none.
 */
export function nearestOffscreen(view: Box, boxes: readonly Box[]): Partial<Record<Direction, number>> {
  const nearest: Partial<Record<Direction, number>> = {}
  const distances: Partial<Record<Direction, number>> = {}
  for (let index = 0; index < boxes.length; index++) {
    const b = boxes[index]
    const dir: Direction | null =
      b.right <= view.left ? 'left' : b.left >= view.right ? 'right' : b.bottom <= view.top ? 'up' : b.top >= view.bottom ? 'down' : null
    if (!dir) return {}
    const distance = { left: view.left - b.right, right: b.left - view.right, up: view.top - b.bottom, down: b.top - view.bottom }[dir]
    const best = distances[dir]
    if (best === undefined || distance < best) {
      distances[dir] = distance
      nearest[dir] = index
    }
  }
  return nearest
}

/** Middle value of a list: the mean of the two middle values when the count is even, NaN when empty. */
export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
