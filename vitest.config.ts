import { defineConfig } from 'vitest/config'

// Tests unitaires : moteur de révision, normalisation, génération de cours.
// Les tests de navigateur sont dans e2e/ (Playwright).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
