import { clockAt, visibleItems } from '../../engine/engine'
import type { Action, CaseManifest, Progress } from '../../engine/schema'

/**
 * Interpretador fechado: compara texto com uma lista fixa de comandos e consulta o manifesto.
 * Não avalia código, não acessa rede nem o sistema de quem joga.
 */
export interface TermResult { lines: string[]; action?: Action; clear?: boolean; tone?: 'erro' | 'ok' }

const help = [
  'ajuda                    mostra esta lista',
  'listar-pistas            pistas guardadas no painel',
  'listar-registros         registros que dá para abrir',
  'abrir-registro <nome>    lê um registro',
  'marcar <nome>            guarda um registro como pista',
  'status                   resumo da investigação',
  'hora                     hora deste computador',
  'limpar                   limpa a tela',
  '',
  'Tab completa comandos e nomes. Setas para cima e para baixo repetem comandos.',
]
const COMMANDS = ['ajuda', 'listar-pistas', 'listar-registros', 'abrir-registro', 'marcar', 'status', 'hora', 'limpar']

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
    : ['abrir-registro', 'marcar'].includes(cmd.toLowerCase()) ? registros(c, s).map(({ item }) => item.name.toLowerCase().replace(/\.\w+$/, '')) : []
  const options = pool.filter((o) => o.startsWith(word.toLowerCase()))
  if (options.length === 0) return { value: input, options: [] }
  const common = options.reduce((a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i) })
  const head = rest.length === 0 ? '' : `${cmd} `
  return options.length === 1 ? { value: `${head}${common} `, options: [] } : { value: head + common, options }
}
