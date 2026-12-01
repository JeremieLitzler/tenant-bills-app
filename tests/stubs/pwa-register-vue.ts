// Stands in for the plugin's virtual module under Vitest: no new version is ever waiting.
// UpdatePrompt.spec.ts mocks it to drive the prompt.
import { ref } from 'vue'

export const useRegisterSW = () => ({
  needRefresh: ref(false),
  offlineReady: ref(false),
  updateServiceWorker: async () => {},
})
