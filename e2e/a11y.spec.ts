import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { conclude, launch, markFiles, newGame, openPuzzle, truth, unlockConclusion } from './helpers'

async function audit(page: Page, where: string) {
  // Espera as transições terminarem: opacidade parcial distorce a medida de contraste.
  await page.waitForTimeout(100)
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${where}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
}

test('axe: telas principais sem violações WCAG A/AA', async ({ page }) => {
  test.slow()
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Novo caso' })).toBeVisible()
  await audit(page, 'menu')
  await newGame(page)
  await audit(page, 'mensagens')
  await markFiles(page, ['portaria.log'])
  await audit(page, 'arquivos')
  for (const [title, id] of [['Correio', 'correio'], ['Navegador', 'navegador'], ['Terminal', 'terminal'], ['Configurações', 'config'], ['Painel', 'painel']] as const) {
    await launch(page, title, id)
    await audit(page, title)
  }
  await openPuzzle(page, 'A caminhada')
  await audit(page, 'enigma')
  await unlockConclusion(page)
  await conclude(page, truth)
  await audit(page, 'desfecho')
})

test('movimento reduzido desliga animações, pelo sistema ou pela opção', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await newGame(page)
  const name = () => page.locator('section[data-app="mensagens"]').evaluate((e) => getComputedStyle(e).animationName)
  expect(await name()).toBe('none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  expect(await name()).not.toBe('none')
  const cfg = await launch(page, 'Configurações', 'config')
  await cfg.getByRole('button', { name: 'Facilidade de acesso', exact: true }).click()
  await cfg.getByLabel('Reduzir movimento').check()
  expect(await name()).toBe('none')
})

test('texto a 150% continua utilizável', async ({ page }) => {
  await newGame(page)
  const cfg = await launch(page, 'Configurações', 'config')
  await cfg.getByRole('button', { name: 'Facilidade de acesso', exact: true }).click()
  await cfg.getByLabel(/Tamanho do texto/).fill('1.5')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('24px')
  await markFiles(page, ['caderno_de_campo'])
})
