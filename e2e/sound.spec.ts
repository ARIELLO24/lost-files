import { expect, test } from '@playwright/test'

test('o mouse estala ao apertar e ao soltar, e cala com os efeitos em zero', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { clicks: number }
    w.clicks = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      // O vento também usa um buffer, mas em laço.
      if (!this.loop) w.clicks++
      start.apply(this, args)
    }
  })
  const clicks = () => page.evaluate(() => (window as unknown as { clicks: number }).clicks)

  await page.goto('./')
  await page.getByRole('heading', { level: 1 }).hover()
  await page.mouse.down()
  expect(await clicks()).toBe(1)
  await page.mouse.up()
  expect(await clicks()).toBe(2)

  await page.getByRole('button', { name: 'Configurações' }).press('Enter')
  expect(await clicks()).toBe(2)
  await page.getByLabel(/^Efeitos/).press('Home')
  await page.getByRole('heading', { name: 'Som', exact: true }).click()
  expect(await clicks()).toBe(2)
})
