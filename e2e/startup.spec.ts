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

test('inicialização: verifica a máquina, abre o sistema e chega sozinha à área de trabalho', async ({ page }) => {
  await start(page)
  await expect(page.getByText('Memória')).toBeVisible()
  await expect(page.getByText('Carregando o sistema')).toBeVisible()
  await expect(page.getByText('Estação Serra do Vento')).toBeVisible()
  await expect(app(page, 'mensagens')).toBeVisible()
  await expect(app(page, 'mensagens').getByRole('heading', { name: 'Mensagens', exact: true })).toBeFocused()
})

test('inicialização: clique em qualquer lugar ou Esc pulam, e o contraste é legível', async ({ page }) => {
  await start(page)
  await audit(page)
  await page.mouse.click(600, 500)
  await expect(app(page, 'mensagens')).toBeVisible({ timeout: 1000 })

  await page.reload()
  await page.getByRole('button', { name: 'Continuar' }).click()
  // Quem volta não passa pela verificação da máquina.
  await expect(page.getByText('Carregando o sistema')).toBeVisible({ timeout: 1000 })
  await audit(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation', { name: 'Barra de tarefas' })).toBeVisible({ timeout: 1000 })
})

test('inicialização: com movimento reduzido, só a abertura parada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  await expect(page.getByText('Carregando o sistema')).toBeVisible({ timeout: 1000 })
  const dot = () => page.locator('main svg g circle').getAttribute('cx')
  const before = await dot()
  await page.waitForTimeout(300)
  expect(await dot()).toBe(before)
})
