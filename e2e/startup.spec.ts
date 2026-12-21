import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { app } from './helpers'

const start = async (page: Page) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Novo caso' }).click()
  await page.getByRole('button', { name: 'Conectar ao computador' }).click()
}
const audit = async (page: Page) => {
  await page.waitForTimeout(400)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => v.id)).toEqual([])
}
const status = (page: Page) => page.getByRole('status')

test('inicialização: liga, entra na conta e chega sozinha à área de trabalho', async ({ page }) => {
  await start(page)
  await expect(status(page)).toHaveText('Ligando o computador')
  await expect(page.getByText('Computador de Helena Prado')).toBeVisible()
  await expect(status(page)).toHaveText('Bem-vindo')
  await expect(app(page, 'mensagens')).toBeVisible()
  await expect(app(page, 'mensagens').getByRole('heading', { name: 'Mensagens', exact: true })).toBeFocused()
})

test('inicialização: clique em qualquer lugar ou Esc pulam, e o contraste é legível', async ({ page }) => {
  await start(page)
  await page.waitForTimeout(2800)
  await audit(page)
  await page.mouse.click(600, 500)
  await expect(app(page, 'mensagens')).toBeVisible({ timeout: 1000 })

  await page.reload()
  await page.getByRole('button', { name: 'Continuar' }).click()
  // Quem volta não espera a máquina ligar.
  await expect(page.getByText('Computador de Helena Prado')).toBeVisible({ timeout: 1000 })
  await audit(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation', { name: 'Barra de tarefas' })).toBeVisible({ timeout: 1000 })
})

test('inicialização: com movimento reduzido, pula a máquina ligando e nada gira', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  await expect(page.getByText('Computador de Helena Prado')).toBeVisible({ timeout: 1000 })
  await expect(status(page)).toHaveText('Bem-vindo')
  const spin = await page.locator('main [aria-hidden="true"] i').first().evaluate((e) => getComputedStyle(e).animationName)
  expect(spin).toBe('none')
})
