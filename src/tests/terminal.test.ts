import { describe, expect, test } from 'vitest'
import { answer, askPrompt, complete, runCommand, type Asking } from '../apps/terminal/interpreter'
import { loadCase } from '../cases'
import { createProgress, reduce } from '../engine/engine'

const c = loadCase()
const s = createProgress(c)
const run = (x: string) => runCommand(x, c, s)

test('abre e marca registros pelo nome, com ou sem extensão', () => {
  expect(run('abrir-registro portaria').action).toEqual({ type: 'read', item: 'log-portaria' })
  expect(run('ABRIR-REGISTRO Portaria.log').lines.join()).toContain('19:58')
  expect(run('marcar portaria').action).toEqual({ type: 'collect', item: 'log-portaria' })
})
test('registro trancado não vaza conteúdo', () => {
  const r = run('abrir-registro rascunhos_correio')
  expect(r.action).toBeUndefined()
  expect(r.lines.join()).not.toContain('Prezados')
})
test('comandos reais de sistema são só texto desconhecido', () => {
  for (const x of ['rm -rf /', 'dir', 'curl http://exemplo', '__proto__', 'constructor', '${1+1}']) {
    const r = run(x)
    expect(r.action).toBeUndefined()
    expect(r.lines[0]).toContain('Comando desconhecido')
  }
})
test('ajuda, vazio e limpar', () => {
  expect(run('ajuda').lines.length).toBeGreaterThan(5)
  expect(run('   ')).toEqual({ lines: [] })
  expect(run('limpar').clear).toBe(true)
  expect(run('listar-pistas').lines).toEqual(['Nenhuma pista guardada ainda.'])
})
test('Tab completa comandos e nomes de registros', () => {
  expect(complete('abr', c, s)).toEqual({ value: 'abrir-registro ', options: [] })
  expect(complete('listar', c, s)).toEqual({ value: 'listar-', options: ['listar-pistas', 'listar-registros'] })
  expect(complete('abrir-registro por', c, s)).toEqual({ value: 'abrir-registro portaria ', options: [] })
  expect(complete('marcar e', c, s).value).toBe('marcar energia ')
  expect(complete('status x', c, s)).toEqual({ value: 'status x', options: [] })
  expect(complete('rm -rf', c, s)).toEqual({ value: 'rm -rf', options: [] })
})
test('erros e pistas marcadas têm tom próprio', () => {
  expect(run('ping exemplo').tone).toBe('erro')
  expect(run('marcar portaria').tone).toBe('ok')
  expect(run('status').tone).toBeUndefined()
})

describe('cópia protegida', () => {
  const seen = reduce(c, s, { type: 'collect', item: 'log-receptor' }).state
  const ask = (inputs: string[], from = seen) => {
    let asking: Asking | null | undefined = runCommand('desproteger copia_protegida', c, from).asking
    let last = { lines: [] as string[] } as ReturnType<typeof answer>
    for (const x of inputs) {
      if (!asking) throw new Error('fora do modo de perguntas')
      last = answer(x, c, from, asking)
      asking = last.asking
    }
    return { last, asking }
  }
  test('abre o modo de perguntas, uma por vez, com o prompt contando', () => {
    expect(runCommand('desproteger copia_protegida', c, s).lines.join(' ')).toContain('receptor.log')
    const r = runCommand('desproteger copia_protegida.log', c, seen)
    expect(r.asking).toEqual({ puzzle: 'copia', answers: [] })
    expect(r.lines.at(-1)).toContain('Pergunta 1 de 3')
    expect(askPrompt(c, { puzzle: 'copia', answers: ['x'] })).toBe('resposta 2/3>')
    expect(answer('  ', c, s, { puzzle: 'copia', answers: [] }).asking).toEqual({ puzzle: 'copia', answers: [] })
  })
  test('aceita maiúsculas, acentos, pontuação e artigo; abre a cópia e libera a pista', () => {
    const { last, asking } = ask(['o BAROMETRO!', 'davi', 'Bolo de fubá da mãe.'])
    expect(asking).toBeNull()
    expect(last.tone).toBe('ok')
    if (!last.action) throw new Error('sem ação')
    const after = reduce(c, seen, last.action).state
    expect(after.puzzles).toContain('copia')
    expect(runCommand('abrir-registro copia_protegida', c, after).lines.join(' ')).toContain('Não apago.')
    expect(runCommand('desproteger copia_protegida', c, after).asking).toBeUndefined()
    expect(reduce(c, after, { type: 'collect', item: 'log-copia' }).state.evidence).toContain('ev-copia')
  })
  test('resposta errada não diz qual; a contagem só vem depois de duas dicas', () => {
    const wrong = ['Barômetro', 'Otávio', 'bolo']
    expect(ask(wrong).last.lines).toEqual(['Resposta não confere. A cópia continua protegida.'])
    const hinted = reduce(c, reduce(c, seen, { type: 'hint', puzzle: 'copia' }).state, { type: 'hint', puzzle: 'copia' }).state
    expect(ask(wrong, hinted).last.lines.at(-1)).toBe('Certas até aqui: 2 de 3.')
  })
  test('antes de abrir, a cópia aparece trancada e não vaza o conteúdo', () => {
    expect(run('listar-registros').lines).toContain('- copia_protegida.log   [trancado]')
    expect(run('abrir-registro copia_protegida').lines.join(' ')).toContain('desproteger copia_protegida')
    expect(run('desproteger nada').tone).toBe('erro')
    expect(complete('desp', c, s).value).toBe('desproteger ')
    expect(complete('desproteger co', c, s).value).toBe('desproteger copia_protegida ')
  })
})
