import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('caso inválido mostra a falha em vez de uma tela vazia', async ({ page }) => {
  // Estraga uma referência do caso no pacote já compilado.
  let broken = 0
  await page.route('**/assets/*.js', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(/(openingItem\W{1,4})chat-marta-1/, (_, key: string) => { broken++; return `${key}nada` })
    // Sem cache, para o recarregamento buscar o arquivo original.
    await route.fulfill({ response, body, headers: { ...response.headers(), 'cache-control': 'no-store' } })
  })
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('O jogo encontrou um erro')
  expect(broken).toBe(1)
  await page.getByText('Detalhes técnicos').click()
  await expect(page.locator('pre')).toContainText('openingItem: item inexistente "nada"')
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => v.id)).toEqual([])

  await page.unroute('**/assets/*.js')
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('button', { name: 'Novo caso' })).toBeVisible()
})

test('erro durante o jogo também é capturado e o progresso continua lá', async ({ page }) => {
  // Sem matchMedia, a área de trabalho falha ao renderizar.
  await page.addInitScript(() => { if (!sessionStorage.getItem('ok')) window.matchMedia = () => { throw new Error('falha simulada') } })
  await page.goto('./')
  await page.getByRole('button', { name: 'Novo caso' }).click()
  await page.getByRole('button', { name: 'Conectar ao computador' }).click()
  await expect(page.getByRole('alert')).toContainText('não foi apagado')
  await page.evaluate(() => { sessionStorage.setItem('ok', '1') })
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByRole('navigation', { name: 'Barra de tarefas' })).toBeVisible()
})
