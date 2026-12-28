/**
 * Icon set from the design file (06 · Components → Icon library / Lucide).
 * The Figma icons are stock Lucide glyphs, so we map the design's names to
 * lucide-vue-next components instead of copying SVGs. Lucide is ISC
 * licensed; a few glyphs derive from Feather (MIT). Both notices ship in the
 * lucide-vue-next package.
 */
import type { Component } from 'vue'
import {
  BookOpen,
  Bookmark,
  CalendarDays,
  ChartNoAxesColumn,
  ClipboardCheck,
  FileUp,
  GraduationCap,
  ListFilter,
  MapPin,
  Maximize,
  Route,
  Search,
  Settings2,
  Share2,
  Users,
} from 'lucide-vue-next'

export const TL_ICONS = {
  search: Search,
  people: Users,
  events: CalendarDays,
  places: MapPin,
  filter: ListFilter,
  fullscreen: Maximize,
  sources: BookOpen,
  statistics: ChartNoAxesColumn,
  saved: Bookmark,
  share: Share2,
  journey: Route,
  teaching: GraduationCap,
  // Editor navigation
  imports: FileUp,
  'review-queue': ClipboardCheck,
  settings: Settings2,
} as const satisfies Record<string, Component>

export type TlIconName = keyof typeof TL_ICONS
