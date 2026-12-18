// Type declarations for geometry.mjs (plain ESM so Node scripts can import it).
export declare const STAGE_WIDTH: number
export declare const STAGE_HEIGHT: number
export declare const PEOPLE_BOTTOM: number[]
export declare const SIDEBAR_WIDTH: number
export declare const DATEBAR_HEIGHT: number
export declare const FOOTER_HEIGHT: number
export declare const ROW_GAP: number
export declare const ROW_TOP: number
export declare const EVENT_DEFAULT_WIDTH: number
export declare const EVENT_HEIGHTS: Readonly<{ minor: number; majorSmall: number; major: number }>
export declare const LANE_TOP: number
export declare const PERSON_HEIGHT: number
export declare const PERSON_MIN_WIDTH: number
export declare const EVENT_CARD_WIDTH: number
export declare const EVENT_HEIGHT: number
export declare const LANE_ROW_GAP: number
export declare const LANE_X_GAP: number
export declare const LANE_DIVIDER_GAP: number
export declare const STAGE_BOTTOM_PAD: number
type PeriodLike = { startPx: number; startYear: number; pxPerYear: number }
export declare function yearToPx(year: number, period: PeriodLike): number
export declare function pxToYear(px: number, period: PeriodLike): number
export declare function eventTop(row: number, offset?: number): number
export declare function eventHeight(type: 'major' | 'minor', size?: 'normal' | 'small'): number
