import { expect, test } from '@playwright/test'
import { app, launch, markFiles, newGame, playToTheEnd } from './helpers'

test('celular: caso completo em tela cheia', async ({ page }) => {
  test.slow()
  const dialog = await playToTheEnd(page)
  await expect(dialog.getByRole('heading', { name: 'Mistério resolvido' })).toBeVisible()
})

test('celular: avisos não cobrem a janela nem a barra', async ({ page }) => {
  await newGame(page)
  await markFiles(page, ['caderno_de_campo', 'receptor.log'])
  const toast = page.getByRole('status').locator('div').filter({ hasText: 'relacionar pares' })
  await expect(toast).toBeVisible()
  const panel = await launch(page, 'Painel', 'painel')
  // A janela entra deslizando 5px: mede só depois que ela assenta.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((x) => x.effect?.getTiming().iterations !== Infinity).map((x) => x.finished)))
  const edges = async (l: typeof toast) => { const b = await l.boundingBox(); return { top: Math.round(b?.y ?? NaN), bottom: Math.round((b?.y ?? NaN) + (b?.height ?? NaN)) } }
  const [win, tip, bar] = [await edges(panel), await edges(toast), await edges(page.getByRole('navigation', { name: 'Barra de tarefas' }))]
  expect(win.bottom).toBeLessThanOrEqual(tip.top)
  expect(tip.bottom).toBeLessThanOrEqual(bar.top)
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
      const small = await app(page, id).evaluate((e) => [...e.querySelectorAll('input:not([type=range], [type=checkbox], [type=radio], [type=file]), select')].filter((x) => parseFloat(getComputedStyle(x).fontSize) < 16).length)
      expect(small).toBe(0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}
