import { expect, test } from '@playwright/test'
import { app, newGame, playToTheEnd } from './helpers'

test('celular: caso completo em tela cheia', async ({ page }) => {
  test.setTimeout(90_000)
  const dialog = await playToTheEnd(page)
  await expect(dialog.getByRole('heading', { name: 'Mistério resolvido' })).toBeVisible()
})

for (const width of [320, 375]) {
  test(`celular ${width}px: abas trocam de aplicativo e nada vaza na horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await newGame(page)
    const bar = page.getByRole('navigation', { name: 'Barra de tarefas' })
    for (const [title, id] of [['Arquivos', 'arquivos'], ['Correio', 'correio'], ['Mensagens', 'mensagens'], ['Navegador', 'navegador'], ['Terminal', 'terminal'], ['Painel', 'painel'], ['Configurações', 'config']] as const) {
      await bar.getByRole('button', { name: new RegExp(title) }).click()
      await expect(app(page, id)).toBeVisible()
      const box = await app(page, id).boundingBox()
      expect(box?.width).toBe(width)
      const overflow = await app(page, id).evaluate((e) => [...e.querySelectorAll('button, input, select, h2, h3')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 }).map((x) => x.textContent))
      expect(overflow).toEqual([])
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}
