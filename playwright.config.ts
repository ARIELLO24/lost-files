import { defineConfig, devices } from '@playwright/test'

// SITE_URL testa um site já publicado, sem subir servidor local.
const site = process.env.SITE_URL

export default defineConfig({
  testDir: 'e2e',
  // Um teste por vez: em paralelo, os testes longos estouram o tempo quando a máquina está ocupada.
  // Para acelerar numa máquina livre: npx playwright test --workers=4
  workers: 1,
  reporter: 'list',
  use: { baseURL: site ?? 'http://localhost:4173/', locale: 'pt-BR', trace: 'retain-on-failure' },
  ...(site ? {} : { webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: false } }),
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } }, testIgnore: /mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile/ },
  ],
})
