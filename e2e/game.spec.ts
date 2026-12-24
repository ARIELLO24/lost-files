import { expect, test } from '@playwright/test'
import { app, conclude, launch, markFiles, newGame, playToTheEnd, skipStartup, solveNotebook, truth, unlockConclusion } from './helpers'

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e })
  page.on('console', (m) => { if (m.type() === 'error') throw new Error(m.text()) })
})

test('caso completo pela interface: mistério resolvido', async ({ page }) => {
  test.slow()
  const dialog = await playToTheEnd(page)
  await expect(dialog.getByRole('heading', { name: 'Mistério resolvido' })).toBeVisible()
  await expect(dialog).toContainText('Havia alguém lá, e bem.')
  // Só o desfecho resolvido conta o que aconteceu de fato, com o tempo de jogo no resumo.
  await expect(dialog.getByRole('heading', { name: 'O que aconteceu, hora a hora' })).toBeVisible()
  await expect(dialog.locator('ol li').filter({ hasText: 'despedida falsa' })).toContainText('20:15')
  await expect(dialog.getByText('Tempo de jogo')).toBeVisible()
  // O minuto a minuto começa fechado e, aberto, lista os enigmas resolvidos e o relatório.
  const log = dialog.locator('details')
  await expect(log.locator('ol')).toBeHidden()
  await log.getByText('Sua partida, minuto a minuto').click()
  await expect(log.locator('li').filter({ hasText: 'O relógio que mente' })).toContainText(/min.*0 erros · 0 dicas/)
  await expect(log.locator('li')).toHaveCount(7)
  await expect(log.locator('li').last()).toContainText('Primeiro relatório: Caso resolvido')
  // O relatório repete as respostas e as provas citadas.
  await expect(dialog.getByRole('heading', { name: 'Seu relatório' })).toBeVisible()
  await expect(dialog.getByText('Prova: Registro da portaria')).toBeVisible()
  await dialog.getByRole('button', { name: 'Voltar ao computador' }).click()
  await expect(dialog).toBeHidden()
})

test('enigma resolvido libera arquivo e sobrevive ao recarregar', async ({ page }) => {
  await newGame(page)
  const files = await launch(page, 'Arquivos', 'arquivos')
  await files.getByRole('button', { name: /sinal_317/ }).click()
  await expect(files).toContainText('Bloco codificado')
  await markFiles(page, ['caderno_de_campo'])
  await solveNotebook(page)
  await expect(page.getByRole('status')).toContainText('Arquivo liberado')

  await page.reload()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await skipStartup(page)
  const again = await launch(page, 'Arquivos', 'arquivos')
  await again.getByRole('button', { name: /sinal_317/ }).click()
  await expect(again).toContainText('TELEMETRIA AUTOMÁTICA')
  const panel = await launch(page, 'Painel', 'painel')
  await expect(panel).toContainText('1 de 28 pistas')
})

test('resposta errada dá retorno e dicas aparecem aos poucos', async ({ page }) => {
  await newGame(page)
  await markFiles(page, ['receptor.log'])
  const panel = await launch(page, 'Painel', 'painel')
  await panel.getByRole('tab', { name: 'Enigmas' }).click()
  await panel.getByRole('button', { name: 'O relógio que mente' }).click()
  await panel.getByRole('button', { name: 'Conferir' }).click()
  await expect(panel.getByRole('alert')).toContainText('Preencha todos')
  await panel.getByLabel('Diferença em minutos').fill('40')
  await panel.getByLabel('O computador está').selectOption('adiantado')
  await panel.getByRole('button', { name: 'Conferir' }).click()
  await expect(panel.getByRole('alert')).toContainText('A conta não fecha')
  await expect(panel.getByRole('alert')).not.toContainText('Certos até aqui')
  await panel.getByRole('button', { name: 'Pedir uma dica' }).click()
  await expect(panel.locator('section ol li')).toHaveCount(1)
  await panel.getByRole('button', { name: 'Outra dica' }).click()
  await panel.getByRole('button', { name: 'Conferir' }).click()
  await expect(panel.getByRole('alert')).toContainText('Certos até aqui: 1 de 2')
})

for (const [title, options] of [
  ['Investigação incompleta', truth],
  ['Caso encerrado cedo demais', ['Foi embora da região por vontade própria', 'Helena Prado', 'Interferência sem importância', 'Não há motivo oculto']],
  ['A pessoa errada', ['Em segredo na Vila do Vale', 'Davi Sarmento', 'Um transmissor montado por Davi', 'Para encobrir o sumiço do rádio portátil']],
] as const) {
  test(`desfecho: ${title}`, async ({ page }) => {
    await newGame(page)
    await unlockConclusion(page)
    const dialog = await conclude(page, [...options])
    await expect(dialog.getByRole('heading', { name: title })).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'O que aconteceu, hora a hora' })).toHaveCount(0)
    await expect(dialog.getByText('Sem prova', { exact: true })).toHaveCount(4)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(app(page, 'painel')).toBeVisible()
  })
}

test('janelas: arrastar, teclado, minimizar, maximizar, alternar e fechar', async ({ page }) => {
  await newGame(page)
  const chat = app(page, 'mensagens')
  const title = chat.getByRole('heading', { name: 'Mensagens', exact: true })
  await expect(title).toBeFocused()
  const box = async () => (await chat.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
  await page.waitForTimeout(250)

  const a = await box()
  await title.hover()
  await page.mouse.down()
  await page.mouse.move(a.x + 500, a.y + 60, { steps: 5 })
  await page.mouse.up()
  const b = await box()
  expect(b.x).not.toBe(a.x)

  await title.focus()
  await page.keyboard.press('ArrowLeft')
  expect((await box()).x).toBe(b.x - 24)
  await page.keyboard.press('Shift+ArrowLeft')
  expect((await box()).width).toBe(b.width - 24)

  await chat.getByRole('button', { name: 'Maximizar' }).click()
  expect((await box()).width).toBe(1366)
  await chat.getByRole('button', { name: 'Restaurar' }).click()

  const mail = await launch(page, 'Correio', 'correio')
  await expect(mail.getByRole('heading', { name: 'Correio', exact: true })).toBeFocused()
  await page.keyboard.press('F6')
  await expect(title).toBeFocused()

  await chat.getByRole('button', { name: 'Minimizar' }).click()
  await expect(chat).toBeHidden()
  await page.getByRole('navigation', { name: 'Barra de tarefas' }).getByRole('button', { name: /Mensagens/ }).click()
  await expect(chat).toBeVisible()
  await chat.getByRole('button', { name: 'Fechar' }).click()
  await mail.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('button', { name: 'Órbita' })).toBeFocused()
})

test('só com o teclado: do menu até guardar uma pista', async ({ page }) => {
  await page.goto('./')
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '')
      if (name.test(label)) return
    }
    throw new Error(`Não alcançado por Tab: ${name}`)
  }
  await expect(page.getByRole('button', { name: 'Novo caso' })).toBeVisible()
  await tabTo(/^Novo caso/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Conectar ao computador' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Pular' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(app(page, 'mensagens').getByRole('heading', { name: 'Mensagens', exact: true })).toBeFocused()
  await tabTo(/^Marcar como pista/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toContainText('Pista guardada: Relato de Marta')
})

test('cópia protegida: perguntas no Terminal só com o teclado, Ctrl+C cancela, e a cópia vira pista', async ({ page }) => {
  await newGame(page)
  const term = await launch(page, 'Terminal', 'terminal')
  const input = term.getByRole('textbox', { name: 'comando' })
  const log = term.getByRole('log')
  await input.fill('desproteger copia_protegida')
  await input.press('Enter')
  await expect(log).toContainText('Veja no receptor.log')
  await input.fill('marcar receptor')
  await input.press('Enter')
  await input.fill('desproteger copia_protegida')
  await input.press('Enter')
  await expect(log).toContainText('Pergunta 1 de 3')
  await expect(term.getByRole('textbox', { name: 'resposta' })).toBeFocused()
  await page.keyboard.press('Control+c')
  await expect(log).toContainText('Cancelado.')
  await input.fill('desp')
  await input.press('Tab')
  await page.keyboard.type('co')
  await input.press('Tab')
  await expect(input).toHaveValue('desproteger copia_protegida ')
  await input.press('Enter')
  const answer = term.getByRole('textbox', { name: 'resposta' })
  for (const x of ['o Barômetro', 'Davi', 'bolo de fubá']) { await answer.fill(x); await answer.press('Enter') }
  await expect(log).toContainText('Cópia desprotegida.')
  await input.fill('marcar copia_protegida')
  await input.press('Enter')
  await expect(page.getByRole('status')).toContainText('Cópia protegida de Helena')
  await input.fill('abrir-registro copia_protegida')
  await input.press('Enter')
  await expect(log).toContainText('Não apago.')
})

test('terminal e navegador ficam dentro do jogo', async ({ page, baseURL }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith(baseURL ?? '') && !/^(blob|data):/.test(r.url())) outside.push(r.url()) })
  await newGame(page)
  const term = await launch(page, 'Terminal', 'terminal')
  const input = term.getByRole('textbox')
  await input.fill('marcar portaria')
  await input.press('Enter')
  await expect(page.getByRole('status')).toContainText('Registro da portaria')
  await input.fill('ping exemplo')
  await input.press('Enter')
  await expect(term.getByRole('log')).toContainText('Comando desconhecido')

  const web = await launch(page, 'Navegador', 'navegador')
  await web.getByLabel('Endereço').fill('https://exemplo.com')
  await web.getByLabel('Endereço').press('Enter')
  await expect(web).toContainText('Página não encontrada')
  await web.getByRole('button', { name: 'Página anterior' }).click()
  await expect(web.getByRole('heading', { name: 'Página inicial da rede' })).toBeVisible()
  await web.getByRole('button', { name: 'Próxima página' }).click()
  await expect(web).toContainText('Página não encontrada')
  expect(outside).toEqual([])
})

test('a área de trabalho não rola quando o foco vai para um item escondido', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 560 })
  await newGame(page)
  await launch(page, 'Arquivos', 'arquivos')
  await launch(page, 'Correio', 'correio')
  await launch(page, 'Painel', 'painel')
  await app(page, 'arquivos').getByRole('button', { name: 'memorando_2023' }).focus()
  const y = await page.getByRole('navigation', { name: 'Barra de tarefas' }).evaluate((e) => e.getBoundingClientRect().bottom)
  expect(y).toBe(560)
})

test('conclusão começa fechada, e a segunda pista ensina a relacionar', async ({ page }) => {
  await newGame(page)
  const panel = await launch(page, 'Painel', 'painel')
  await panel.getByRole('tab', { name: 'Conclusão' }).click()
  await expect(panel).toContainText('Ainda é cedo para concluir')
  await expect(panel.getByRole('radio')).toHaveCount(0)
  await markFiles(page, ['caderno_de_campo'])
  await expect(page.getByRole('status')).not.toContainText('relacionar pares')
  await markFiles(page, ['receptor.log'])
  const tip = page.getByRole('status').locator('div').filter({ hasText: 'relacionar pares' })
  await tip.getByRole('button', { name: 'Abrir' }).click()
  await expect(panel.getByRole('tab', { name: 'Pistas' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel).toContainText('2 de 28 pistas')
  await expect(panel).toContainText('Nenhuma relação nova com estas pistas')
})

test('anexos de e-mail abrem no aplicativo certo', async ({ page }) => {
  await newGame(page)
  const mail = await launch(page, 'Correio', 'correio')
  await mail.getByRole('button', { name: 'Boletim nº 214 publicado' }).click()
  await mail.getByRole('button', { name: 'Boletim de chuvas nº 214' }).click()
  await expect(app(page, 'navegador').getByRole('heading', { name: 'Boletim de chuvas nº 214' })).toBeVisible()
  await launch(page, 'Correio', 'correio')
  await mail.getByRole('button', { name: 'sábado!!' }).click()
  await mail.getByRole('button', { name: 'barometro.jpg' }).click()
  await expect(app(page, 'arquivos').getByRole('heading', { name: 'barometro.jpg' })).toBeVisible()
})

test('duas abas: a antiga para de salvar e pode retomar sem perder o que foi feito', async ({ page, context }) => {
  await newGame(page)
  await markFiles(page, ['portaria.log'])
  const other = await context.newPage()
  await other.goto('./')
  await other.getByRole('button', { name: 'Continuar' }).click()
  await skipStartup(other)
  const warning = page.getByRole('dialog', { name: 'Jogo aberto em outra aba' })
  await expect(warning).toBeVisible()
  await markFiles(other, ['receptor.log'])

  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(warning).toBeVisible()
  await warning.getByRole('button', { name: 'Continuar nesta aba' }).click()
  await expect(warning).toBeHidden()
  await expect(await launch(page, 'Painel', 'painel')).toContainText('2 de 28 pistas')
  await expect(other.getByRole('dialog', { name: 'Jogo aberto em outra aba' })).toBeVisible()
})

test('exportar, reiniciar e importar o progresso', async ({ page }) => {
  await newGame(page)
  await markFiles(page, ['portaria.log'])
  const cfg = await launch(page, 'Configurações', 'config')
  await cfg.getByRole('button', { name: 'Progresso', exact: true }).click()
  const download = page.waitForEvent('download')
  await cfg.getByRole('button', { name: 'Exportar progresso' }).click()
  const path = await (await download).path()
  await cfg.getByRole('button', { name: 'Reiniciar caso' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Apagar e reiniciar' }).click()
  await expect(await launch(page, 'Painel', 'painel')).toContainText('Nenhuma pista ainda')

  const cfg2 = await launch(page, 'Configurações', 'config')
  await cfg2.getByRole('button', { name: 'Progresso', exact: true }).click()
  await cfg2.getByLabel('Arquivo de progresso').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1}') })
  await page.getByRole('dialog').getByRole('button', { name: 'Substituir' }).click()
  await expect(cfg2.getByRole('alert')).toContainText('não é um progresso válido')
  await cfg2.getByLabel('Arquivo de progresso').setInputFiles(path)
  await page.getByRole('dialog').getByRole('button', { name: 'Substituir' }).click()
  await expect(await launch(page, 'Painel', 'painel')).toContainText('1 de 28 pistas')
})

test('save danificado: avisa e permite começar de novo', async ({ page }) => {
  await newGame(page)
  await markFiles(page, ['portaria.log'])
  await page.evaluate(() => new Promise<void>((done, fail) => {
    const open = indexedDB.open('lost-files')
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', 'readwrite')
      tx.objectStore('kv').put({ version: 1, lixo: true }, 'save')
      tx.oncomplete = () => { done() }
      tx.onerror = () => { fail(new Error('tx')) }
    }
  }))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('danificado')
  await expect(page.getByRole('button', { name: 'Continuar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Novo caso' }).click()
  await page.getByRole('button', { name: 'Conectar ao computador' }).click()
  await skipStartup(page)
  await expect(app(page, 'mensagens')).toBeVisible()
})

test('sem armazenamento, avisa e continua jogável', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: undefined }) })
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('não permite salvar')
  await page.getByRole('button', { name: 'Entendi' }).click()
  await page.getByRole('button', { name: 'Novo caso' }).click()
  await page.getByRole('button', { name: 'Conectar ao computador' }).click()
  await skipStartup(page)
  await expect(app(page, 'mensagens')).toBeVisible()
})

test('área de trabalho: notas do caso acompanham o progresso, alfinetes ficam nos papéis e Esc fecha o menu', async ({ page }) => {
  await newGame(page)
  const notes = page.getByRole('complementary', { name: 'Notas do caso' })
  await expect(notes).toContainText('0/28')
  // Primeiros passos: a mensagem de Marta já abriu sozinha; o passo atual é marcar uma pista.
  await expect(notes.locator('li[aria-current="step"]')).toContainText('Marcar como pista')
  await markFiles(page, ['caderno_de_campo'])
  await expect(notes).toContainText('1/28')
  await expect(notes.locator('li[aria-current="step"]')).toContainText('relacione duas pistas')
  for (const id of ['mensagens', 'arquivos']) await app(page, id).getByRole('button', { name: 'Fechar' }).click()
  await notes.getByRole('button', { name: 'Abrir o quadro' }).click()
  const card = app(page, 'painel').getByRole('button', { name: /^Caderno de campo/ })
  const [paper, pin] = [await card.boundingBox(), await app(page, 'painel').locator('svg circle[fill="#d6402b"][r="0.34"]').boundingBox()]
  expect(Math.abs((pin?.y ?? NaN) - (paper?.y ?? NaN))).toBeLessThan(12)
  await page.getByRole('button', { name: 'Órbita' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Menu Órbita' })).toHaveCount(0)
})
