import { fileURLToPath, URL } from 'node:url'

import { defineConfig, mergeConfig } from 'vitest/config'

import viteConfig from './vite.config.ts'
import { vueFreeFolders } from './vue-free-folders.ts'

// Two environments (docs/architecture-tests.md):
// - node: the Vue-free code (src/domain/, src/sync/), the Netlify functions and the repo config;
// - dom: components and pages, mounted with @vue/test-utils in happy-dom.
const nodeSpecs = [
  ...vueFreeFolders.map((folder) => `${folder}/**/*.spec.ts`),
  'netlify/**/*.spec.ts',
  '*.spec.ts',
]

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: {
      alias: {
        'virtual:pwa-register/vue': fileURLToPath(
          new URL('./tests/stubs/pwa-register-vue.ts', import.meta.url),
        ),
      },
    },
    test: {
      projects: [
        {
          extends: true,
          test: { name: 'node', environment: 'node', include: nodeSpecs },
        },
        {
          extends: true,
          test: {
            name: 'dom',
            environment: 'happy-dom',
            // fake-indexeddb: the period state reads the local store; stub-release-fetch: the footer's release request
            setupFiles: ['fake-indexeddb/auto', './tests/stub-release-fetch.ts'],
            include: ['src/**/*.spec.ts'],
            exclude: vueFreeFolders.map((folder) => `${folder}/**`),
          },
        },
      ],
      // The include and exclude lists are mirrored in sonar-project.properties.
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json-summary', 'html', 'lcov'],
        include: ['src/**/*.{ts,vue}', 'netlify/**/*.ts'],
        exclude: ['**/*.spec.ts', 'src/main.ts', 'src/components/ui/**'],
      },
    },
  }),
)
