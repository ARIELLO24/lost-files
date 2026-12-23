import { clockAt, gradeAnswer, holds, visibleItems } from '../../engine/engine'
import type { Action, CaseManifest, Progress, Puzzle } from '../../engine/schema'

/**
 * Interpretador fechado: compara texto com uma lista fixa de comandos e consulta o manifesto.
 * Não avalia código, não acessa rede nem o sistema de quem joga.
 */
/** Perguntas em andamento de um enigma do Terminal: as respostas ficam só aqui, não no save. */
export interface Asking { puzzle: string; answers: string[] }
export interface TermResult { lines: string[]; action?: Action; clear?: boolean; tone?: 'erro' | 'ok'; asking?: Asking | null }

/** A contagem de acertos só aparece para quem já pediu duas dicas, como no Painel. */
const COUNT_FROM_HINT = 2

const help = [
  'ajuda                    mostra esta lista',
  'listar-pistas            pistas guardadas no painel',
  'listar-registros         registros que dá para abrir',
  'abrir-registro <nome>    lê um registro',
  'marcar <nome>            guarda um registro como pista',
  'desproteger <nome>       abre um registro protegido',
  'status                   resumo da investigação',
  'hora                     hora deste computador',
  'limpar                   limpa a tela',
  '',
  'Tab completa comandos e nomes. Setas para cima e para baixo repetem comandos.',
]
const COMMANDS = ['ajuda', 'listar-pistas', 'listar-registros', 'abrir-registro', 'marcar', 'desproteger', 'status', 'hora', 'limpar']

const fieldsOf = (p: Puzzle) => (p.rule.type === 'fields' ? p.rule.fields : [])
const terminalPuzzles = (c: CaseManifest) => c.puzzles.filter((p) => p.terminal !== undefined)
const question = (p: Puzzle, i: number) => {
  const f = fieldsOf(p)
  return `Pergunta ${String(i + 1)} de ${String(f.length)}: ${f[i]?.label ?? ''}`
}

/** Prompt do modo de perguntas: mostra em qual pergunta a pessoa está. */
export function askPrompt(c: CaseManifest, asking: Asking): string {
  const p = c.puzzles.find((x) => x.id === asking.puzzle)
  return `resposta ${String(asking.answers.length + 1)}/${String(p ? fieldsOf(p).length : 0)}>`
}

/** Recebe uma resposta. Na última, confere tudo e devolve a ação de resolver o enigma. */
export function answer(input: string, c: CaseManifest, s: Progress, asking: Asking): TermResult {
  const p = c.puzzles.find((x) => x.id === asking.puzzle)
  if (!p) return { lines: [], asking: null }
  const text = input.trim().slice(0, 60)
  if (!text) return { lines: ['Digite uma resposta, ou Ctrl+C para cancelar.'], tone: 'erro', asking }
  const answers = [...asking.answers, text]
  const fields = fieldsOf(p)
  if (answers.length < fields.length) return { lines: [question(p, answers.length)], asking: { ...asking, answers } }
  const values = Object.fromEntries(fields.map((f, i) => [f.id, answers[i] ?? '']))
  const action: Action = { type: 'solve', puzzle: p.id, answer: { type: 'fields', values } }
  const grade = gradeAnswer(p, action.answer)
  if (grade.correct === grade.total) return { lines: [p.reward], tone: 'ok', action, asking: null }
  const count = (s.hints[p.id] ?? 0) >= COUNT_FROM_HINT ? [`Certas até aqui: ${String(grade.correct)} de ${String(grade.total)}.`] : []
  return { lines: [p.wrongText, ...count], tone: 'erro', action, asking: null }
}

const registros = (c: CaseManifest, s: Progress) => visibleItems(c, s).flatMap(({ item, locked }) => (item.kind === 'document' && item.folder.startsWith('Registros') ? [{ item, locked }] : []))


export function runCommand(input: string, c: CaseManifest, s: Progress): TermResult {
  const [cmd = '', ...rest] = input.trim().slice(0, 200).split(/\s+/)
  const arg = rest.join(' ').toLowerCase()
  const logs = registros(c, s)
  const find = () => logs.find(({ item }) => item.name.toLowerCase() === arg || item.name.toLowerCase().replace(/\.\w+$/, '') === arg)

  switch (cmd.toLowerCase()) {
    case '': return { lines: [] }
    case 'ajuda': return { lines: help }
    case 'listar-pistas': {
      const found = c.evidence.filter((e) => s.evidence.includes(e.id))
      return { lines: found.length > 0 ? found.map((e) => `- ${e.title}`) : ['Nenhuma pista guardada ainda.'] }
    }
    case 'listar-registros': return { lines: logs.map(({ item, locked }) => `- ${item.name}${locked ? '   [trancado]' : ''}`) }
    case 'abrir-registro':
    case 'marcar': {
      if (!arg) return { lines: [`Diga qual registro. Exemplo: ${cmd.toLowerCase()} portaria`], tone: 'erro' }
      const hit = find()
      if (!hit) return { lines: [`Registro "${arg}" não encontrado. Use listar-registros.`], tone: 'erro' }
      if (hit.locked) return { lines: [hit.item.lockedNote ?? 'Registro trancado.'], tone: 'erro' }
      if (cmd.toLowerCase() === 'marcar') return { lines: [`Analisando ${hit.item.name}...`], action: { type: 'collect', item: hit.item.id }, tone: 'ok' }
      return { lines: hit.item.body, action: { type: 'read', item: hit.item.id } }
    }
    case 'desproteger': {
      if (!arg) return { lines: ['Diga qual registro. Exemplo: desproteger copia_protegida'], tone: 'erro' }
      const p = terminalPuzzles(c).find((x) => x.terminal === arg.replace(/\.\w+$/, ''))
      if (!p) return { lines: [`Nada protegido com o nome "${arg}".`], tone: 'erro' }
      if (s.puzzles.includes(p.id)) return { lines: ['Este registro já foi desprotegido. Use abrir-registro.'] }
      if (!holds(p.requires, s)) return { lines: [p.requiresNote], tone: 'erro' }
      return { lines: [p.question, 'Ctrl+C cancela.', question(p, 0)], asking: { puzzle: p.id, answers: [] } }
    }
    case 'status': return { lines: [`Pistas:   ${s.evidence.length} de ${c.evidence.length}`, `Relações: ${s.links.length} de ${c.links.length}`, `Enigmas:  ${s.puzzles.length} de ${c.puzzles.length}`] }
    case 'hora': return { lines: [`${c.clock.date} ${clockAt(c, s)} (relógio interno deste computador)`] }
    case 'limpar': return { lines: [], clear: true }
    default: return { lines: [`Comando desconhecido: ${cmd}. Digite ajuda.`], tone: 'erro' }
  }
}

/**
 * Tab: completa o comando ou, depois de abrir-registro e marcar, o nome do registro.
 * Com uma só opção, devolve a linha completa; com várias, o trecho comum e a lista para mostrar.
 */
export function complete(input: string, c: CaseManifest, s: Progress): { value: string; options: string[] } {
  const parts = input.replace(/^\s+/, '').split(/\s+/)
  const [cmd = '', ...rest] = parts
  const word = rest.length > 0 ? rest.join(' ') : cmd
  const pool = rest.length === 0
    ? COMMANDS
    : ['abrir-registro', 'marcar'].includes(cmd.toLowerCase()) ? registros(c, s).map(({ item }) => item.name.toLowerCase().replace(/\.\w+$/, ''))
    : cmd.toLowerCase() === 'desproteger' ? terminalPuzzles(c).filter((p) => !s.puzzles.includes(p.id)).flatMap((p) => (p.terminal ? [p.terminal] : []))
    : []
  const options = pool.filter((o) => o.startsWith(word.toLowerCase()))
  if (options.length === 0) return { value: input, options: [] }
  const common = options.reduce((a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i) })
  const head = rest.length === 0 ? '' : `${cmd} `
  return options.length === 1 ? { value: `${head}${common} `, options: [] } : { value: head + common, options }
}
