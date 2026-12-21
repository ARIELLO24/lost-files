import { devices, type PlaywrightTestConfig } from '@playwright/test'
import base from './playwright.config'

/**
 * Firefox e WebKit (motor do Safari). Mais lento, por isso fica fora de `npm run check`.
 * Requer `npx playwright install firefox webkit`, ou FIREFOX_PATH e WEBKIT_PATH apontando para builds já instalados.
 */
const exe = (path: string | undefined) => (path ? { launchOptions: { executablePath: path } } : {})
const firefox = exe(process.env.FIREFOX_PATH)
const webkit = exe(process.env.WEBKIT_PATH)
const viewport = { width: 1366, height: 768 }

const config: PlaywrightTestConfig = {
  ...base,
  workers: 2,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  use: { ...base.use, trace: 'off' },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...firefox, viewport }, testIgnore: /mobile|screenshots/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...webkit, viewport }, testIgnore: /mobile|screenshots/ },
    { name: 'iphone', use: { ...devices['iPhone 14'], ...webkit }, testMatch: /mobile/ },
  ],
}
export default config
