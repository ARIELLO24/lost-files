import { expect, type Locator, type Page } from '@playwright/test'

export const app = (page: Page, id: string): Locator => page.locator(`section[data-app="${id}"]`)

export const skipStartup = (page: Page) => page.getByRole('button', { name: 'Pular' }).click()

export async function newGame(page: Page) {
  await page.goto('./')
  await page.getByRole('button', { name: 'Novo caso' }).click()
  await page.getByRole('button', { name: 'Conectar ao computador' }).click()
  await skipStartup(page)
  await expect(app(page, 'mensagens')).toBeVisible()
}

/** Abre pelo menu Órbita, que existe em qualquer tamanho de tela. */
export async function launch(page: Page, title: string, id: string) {
  await page.getByRole('button', { name: 'Órbita' }).click()
  await page.getByRole('region', { name: 'Menu Órbita' }).getByRole('button', { name: title }).click()
  await expect(app(page, id)).toBeVisible()
  return app(page, id)
}

async function backIfNarrow(win: Locator) {
  const back = win.getByRole('button', { name: 'Voltar à lista' })
  if (await back.isVisible()) await back.click()
}

async function mark(win: Locator) {
  await win.getByRole('button', { name: 'Marcar como pista' }).click()
}

export async function markFiles(page: Page, names: string[]) {
  const win = await launch(page, 'Arquivos', 'arquivos')
  for (const name of names) {
    await backIfNarrow(win)
    await win.getByRole('button', { name }).click()
    await mark(win)
    await expect(win.getByText('Guardado no painel')).toBeVisible()
  }
}

export async function markMails(page: Page, subjects: string[]) {
  const win = await launch(page, 'Correio', 'correio')
  for (const s of subjects) {
    await backIfNarrow(win)
    await win.getByRole('button', { name: s }).click()
    await mark(win)
  }
}

export async function markStatements(page: Page) {
  const win = await launch(page, 'Mensagens', 'mensagens')
  for (const who of ['Davi Sarmento', 'Marta Quintela', 'Otávio Reis', 'Lívia Prado']) {
    await backIfNarrow(win)
    await win.getByRole('button', { name: who }).click()
    await mark(win)
    await expect(win.getByText('Guardado no painel')).toBeVisible()
  }
}

export async function markPages(page: Page) {
  const win = await launch(page, 'Navegador', 'navegador')
  await win.getByRole('button', { name: 'Boletim oficial de chuvas' }).click()
  await mark(win)
  await win.getByRole('button', { name: 'Voltar ao início' }).click()
  await win.getByRole('button', { name: 'Página da Vila do Vale' }).click()
  await win.getByRole('button', { name: /Diário do rádio/ }).click()
  await mark(win)
}

export async function openPuzzle(page: Page, title: string) {
  const win = await launch(page, 'Painel', 'painel')
  await win.getByRole('tab', { name: 'Enigmas' }).click()
  await backIfNarrow(win)
  await win.getByRole('button', { name: title }).click()
  return win
}

export async function solveFields(page: Page, title: string, answers: Record<string, string>) {
  const win = await openPuzzle(page, title)
  for (const [label, value] of Object.entries(answers)) {
    const field = win.getByLabel(label)
    if (await field.evaluate((e) => e.tagName === 'SELECT')) await field.selectOption({ label: value })
    else await field.fill(value)
  }
  await win.getByRole('button', { name: 'Conferir' }).click()
  await expect(win.getByRole('button', { name: 'Conferir' })).toHaveCount(0)
}

/** Monta a linha do tempo: o carimbo do computador é recusado; a hora corrigida prende o cartão. */
export async function solveNight(page: Page) {
  const win = await launch(page, 'Painel', 'painel')
  await win.getByRole('tab', { name: 'Linha do tempo' }).click()
  const first = win.getByLabel('Hora real: Helena salva a última nota')
  await first.fill('19:43')
  await first.press('Enter')
  await expect(win.getByText('Essa hora não bate')).toBeVisible()
  for (const [label, time] of [['Helena salva a última nota', '18:56'], ['O e-mail de despedida é enviado', '20h15'], ['Alguém tenta apagar os registros do sinal C', '2022']] as const) {
    await win.getByLabel(`Hora real: ${label}`).fill(time)
    await win.getByRole('button', { name: `Pôr na linha: ${label}` }).click()
  }
  await expect(win.getByText('Só havia uma pessoa na estação')).toBeFocused()
  await expect(win.getByRole('listitem').filter({ hasText: 'O e-mail de despedida é enviado' })).toContainText('20:15')
}

export async function relate(page: Page, a: string, b: string, result: string) {
  const win = await launch(page, 'Painel', 'painel')
  await win.getByRole('tab', { name: 'Pistas' }).click()
  await win.getByRole('button', { name: 'Lista', exact: true }).click()
  for (const name of [a, b]) await win.getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await win.getByRole('button', { name: 'Relacionar' }).click()
  await expect(win.getByRole('listitem').filter({ hasText: result })).toBeVisible()
}

export const questions = ['Onde está Helena?', 'Quem escreveu o e-mail de despedida?', 'O que era o sinal?', 'Por que alguém quis encerrar o assunto?']

/** Marca as respostas e, se houver, cita a prova de cada pergunta, na ordem de `questions`. */
export async function conclude(page: Page, options: string[], proofs: string[] = []) {
  const win = await launch(page, 'Painel', 'painel')
  await win.getByRole('tab', { name: 'Conclusão' }).click()
  for (const o of options) await win.getByRole('radio', { name: o }).check()
  for (const [i, proof] of proofs.entries()) await win.getByLabel(`Prova: ${questions[i] ?? ''}`).selectOption({ label: proof })
  await win.getByRole('button', { name: 'Enviar conclusão' }).click()
  return page.getByRole('dialog')
}

/** Resolve o mínimo que libera a aba Conclusão. */
export async function unlockConclusion(page: Page) {
  await markFiles(page, ['caderno_de_campo', 'receptor.log'])
  await solveNotebook(page)
  await solveClock(page)
}

export const solveNotebook = (page: Page) => solveFields(page, 'Caderno de campo', { Triângulo: 'Velocidade do vento', Losango: 'Temperatura', Círculo: 'Código de identificação', Quadrado: 'Chuva acumulada' })
export const solveClock = (page: Page) => solveFields(page, 'O relógio que mente', { 'Diferença em minutos': '47', 'O computador está': 'adiantado' })

export const proofs = ['Sinal 317 decodificado', 'Registro da portaria', 'Varredura da antena', 'A chuva que o boletim escondeu']
export const truth = ['No Posto Norte, sem caminho de volta', 'Otávio Reis', 'Telemetria do Posto Norte', 'Para esconder dados de chuva adulterados']

export async function playToTheEnd(page: Page) {
  await newGame(page)
  await markFiles(page, ['caderno_de_campo', 'varredura_antena', 'mapa_dos_postos', 'ultima_nota', 'receptor.log', 'portaria.log', 'guia_da_trilha'])
  await markMails(page, ['Comunicado de afastamento', 'sábado!!'])
  await markPages(page)
  await markStatements(page)
  await solveNotebook(page)
  await solveClock(page)
  await solveNight(page)
  await solveFields(page, 'Quem mentiu?', { 'Quem mentiu': 'Otávio', 'A frase falsa': '“Só pisei na estação depois das dez da noite”', 'O registro que desmente': 'Registro da portaria' })
  await solveFields(page, 'A origem do sinal', { 'Sinal A': 'Posto Leste', 'Sinal B': 'Posto Sul', 'Sinal C': 'Posto Norte' })
  await markFiles(page, ['sinal_317_decodificado'])
  await solveFields(page, 'A caminhada', { 'Minutos da estação': '30', 'Quando o barranco desceu': 'já tinha passado da curva', 'Hora prevista': '20:44' })
  await relate(page, 'E-mail de despedida', 'O jeito de Helena escrever', 'A despedida é falsa')
  await relate(page, 'Boletim oficial de chuvas', 'Sinal 317 decodificado', 'A chuva que o boletim escondeu')
  await relate(page, 'Última nota de Helena', 'Diário do rádio da Vila', 'O caminho se fechou atrás dela')
  return conclude(page, truth, proofs)
}
