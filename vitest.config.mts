import { defineConfig } from 'vitest/config'

// Unit tests cover pure modules only, so they need no database and no env.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
  },
})
