import type { Config } from 'tailwindcss'

// Theme values point at the CSS variables in src/assets/styles/tokens.css
// (generated from the Figma design system), so Tailwind utilities and
// hand-written CSS share one source of truth.
const v = (name: string) => `var(--tl-${name})`

export default {
  content: ['./index.html', './src/**/*.{vue,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Noto Sans Georgian"', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', '"Noto Serif Georgian"', '"Noto Sans Georgian"', 'Georgia', 'serif'],
        georgian: ['"Noto Sans Georgian"', 'Inter', 'sans-serif'],
      },
      colors: {
        tl: {
          page: v('color-surface-page'),
          timeline: v('color-surface-timeline'),
          card: v('color-surface-card'),
          chrome: v('color-surface-chrome'),
          minor: v('color-surface-minor'),
          accent: v('color-surface-accent'),
          'accent-hover': v('color-surface-accent-hover'),
          selected: v('color-surface-selected'),
          ink: v('color-text-primary'),
          muted: v('color-text-secondary'),
          'accent-text': v('color-text-accent'),
          inverse: v('color-text-inverse'),
          border: v('color-border-default'),
          'border-accent': v('color-border-accent'),
        },
        period: Object.fromEntries(
          Array.from({ length: 13 }, (_, i) => [i + 1, `var(--period-${i + 1})`]),
        ),
      },
      borderRadius: {
        'tl-sm': v('radius-small'),
        'tl-md': v('radius-medium'),
        'tl-lg': v('radius-large'),
      },
      fontSize: {
        'tl-display': ['35px', '44px'],
        'tl-heading': ['24px', '32px'],
        'tl-heading-sm': ['17px', '24px'],
        'tl-body': ['14px', '22px'],
        'tl-body-sm': ['12px', '18px'],
        'tl-label-md': ['11px', '16px'],
        'tl-label-sm': ['10px', '14px'],
      },
    },
  },
  plugins: [],
} satisfies Config
