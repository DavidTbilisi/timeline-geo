import { defineConfig } from 'vitest/config'
import { resolve } from 'path'
import vue from '@vitejs/plugin-vue'

// Unit tests only. E2E specs live in tests/e2e and run under Playwright.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@lib': resolve(__dirname, 'src/lib'),
      '@app': resolve(__dirname, 'src/app'),
      '@content': resolve(__dirname, 'content'),
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.spec.ts', 'tests/unit/**/*.spec.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
})
