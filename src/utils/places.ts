import data from '@/data/places.json'

export interface Place {
  id: string
  nameEn: string
  nameKa?: string
  role: 'start' | 'end' | 'debated'
  /** Schematic position inside the preview box (0–1), not coordinates. */
  x: number
  y: number
  aboutEn: string
  aboutKa?: string
  scripture?: string
  event?: string
}
export interface PeriodPlaces { titleEn: string; titleKa?: string; places: Place[] }

const PERIODS = (data as { periods: Record<string, PeriodPlaces> }).periods

/** Places recorded for a period (src/data/places.json), or null. */
export function placesForPeriod(id: number): PeriodPlaces | null {
  return PERIODS[String(id)] ?? null
}
