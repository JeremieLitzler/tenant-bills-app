import { defineConfig } from 'vitest/config'

// The build test reads dist/, so it runs after `pnpm run build` and is not part of `pnpm test`
// (docs/architecture-tests.md, "Build test").
export default defineConfig({
  test: { environment: 'node', include: ['tests/build/**/*.spec.ts'] },
})
