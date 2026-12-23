import { describe, expect, test } from 'vitest'
import { loadCase } from '../cases'
import { clockAt, createProgress, evaluateEvents, isAvailable, linkStatus, reduce, resolveEnding, visibleItems } from '../engine/engine'
import type { Action, Progress } from '../engine/schema'
import { correctAnswer, exploreAll } from '../engine/validate'

const c = loadCase()
const start = createProgress(c)
const play = (s: Progress, ...actions: Action[]) => actions.reduce((acc, a) => reduce(c, acc, a).state, s)
const collect = (item: string): Action => ({ type: 'collect', item })
const solve = (id: string): Action => { const p = c.puzzles.find((x) => x.id === id); if (!p) throw new Error(id); return { type: 'solve', puzzle: id, answer: correctAnswer(p) } }
/** O mínimo para poder concluir. */
const early = play(start, collect('doc-caderno'), solve('caderno'), collect('log-receptor'), solve('relogio'))
const theory = (t: Record<string, string>): Action[] => Object.entries(t).map(([field, option]) => ({ type: 'theorize', field, option }))
const truth = { onde: 'posto-norte', autoria: 'otavio', sinal: 'posto-norte', motivo: 'chuva' }

describe('pistas', () => {
  test('coletar guarda a pista uma única vez', () => {
    const one = reduce(c, start, collect('log-portaria'))
    expect(one.outcomes).toContainEqual({ type: 'evidence-collected', ids: ['ev-portaria'] })
    const two = reduce(c, one.state, collect('log-portaria'))
    expect(two.outcomes).toEqual([{ type: 'already-collected' }])
    expect(two.state).toBe(one.state)
  })
  test('item sem pista não muda o progresso', () => {
    expect(reduce(c, start, collect('doc-cafe'))).toEqual({ state: start, outcomes: [{ type: 'nothing-here' }] })
  })
  test('item trancado ou inexistente é recusado', () => {
    for (const id of ['doc-telemetria', 'nada']) expect(reduce(c, start, collect(id)).outcomes).toEqual([{ type: 'rejected', reason: 'unavailable' }])
  })
  test('o motor não altera o estado recebido', () => {
    const frozen = structuredClone(start)
    play(start, collect('doc-caderno'), solve('caderno'))
    expect(start).toEqual(frozen)
  })
})

describe('relações', () => {
  const s = play(start, collect('mail-despedida'), collect('mail-livia'), collect('doc-mapa'))
  test('valem nos dois sentidos', () => {
    for (const [a, b] of [['ev-despedida', 'ev-estilo'], ['ev-estilo', 'ev-despedida']] as const) expect(reduce(c, s, { type: 'link', a, b }).state.links).toEqual(['link-forjada'])
  })
  test('par sem sentido, repetido ou não coletado', () => {
    expect(reduce(c, s, { type: 'link', a: 'ev-despedida', b: 'ev-mapa' }).outcomes).toEqual([{ type: 'link-none' }])
    expect(reduce(c, s, { type: 'link', a: 'ev-mapa', b: 'ev-mapa' }).outcomes[0]?.type).toBe('rejected')
    expect(reduce(c, s, { type: 'link', a: 'ev-despedida', b: 'ev-portaria' }).outcomes[0]?.type).toBe('rejected')
  })
  test('a situação conta as relações ao alcance sem dizer quais são', () => {
    expect(linkStatus(c, start)).toEqual({ ready: 0, used: [] })
    expect(linkStatus(c, s)).toEqual({ ready: 1, used: [] })
    const linked = play(s, { type: 'link', a: 'ev-despedida', b: 'ev-estilo' })
    expect(linkStatus(c, linked)).toEqual({ ready: 0, used: ['ev-despedida', 'ev-estilo'] })
  })
})

describe('enigmas e eventos', () => {
  const ready = play(start, collect('doc-caderno'))
  test('sem as pistas necessárias, nem a resposta certa é aceita', () => {
    expect(reduce(c, start, solve('caderno')).outcomes).toEqual([{ type: 'rejected', reason: 'requirements' }])
  })
  test('resposta errada diz quantas estão certas e não muda nada', () => {
    const r = reduce(c, ready, { type: 'solve', puzzle: 'caderno', answer: { type: 'fields', values: { triangulo: 'vento', losango: 'chuva' } } })
    expect(r).toEqual({ state: ready, outcomes: [{ type: 'puzzle-wrong', id: 'caderno', correct: 1, total: 4 }] })
  })
  test('resposta certa libera o arquivo por evento, uma só vez', () => {
    expect(isAvailable(c, ready, 'doc-telemetria')).toBe(false)
    const r = reduce(c, ready, solve('caderno'))
    expect(r.outcomes.map((o) => o.type)).toEqual(['puzzle-solved', 'event-fired'])
    expect(isAvailable(c, r.state, 'doc-telemetria')).toBe(true)
    expect(evaluateEvents(c, r.state)).toEqual({ state: r.state, outcomes: [] })
    expect(new Set(r.state.events).size).toBe(r.state.events.length)
  })
  test('número aceita espaços, mas não texto', () => {
    const s = play(start, collect('log-receptor'))
    const answer = (minutos: string): Action => ({ type: 'solve', puzzle: 'relogio', answer: { type: 'fields', values: { minutos, direcao: 'adiantado' } } })
    expect(play(s, answer(' 47 ')).puzzles).toEqual(['relogio'])
    for (const bad of ['47min', '-47', '', '4.7e1']) expect(play(s, answer(bad)).puzzles).toEqual([])
  })
  test('dicas param em três', () => {
    const hint: Action = { type: 'hint', puzzle: 'caderno' }
    const s = play(ready, hint, hint, hint)
    expect(s.hints).toEqual({ caderno: 3 })
    expect(reduce(c, s, hint).state).toBe(s)
  })
  test('arquivo trancado aparece com aviso; mensagem futura fica oculta', () => {
    const ids = visibleItems(c, start).map((v) => v.item.id)
    expect(ids).toContain('doc-telemetria')
    expect(ids).not.toContain('chat-davi-2')
  })
})

describe('desfechos', () => {
  const full = exploreAll(c)
  const end = (s: Progress, t: Record<string, string>) => play(s, ...theory(t), { type: 'conclude' }).ending
  test.each([
    ['resolvido', full, truth],
    ['culpa-davi', full, { ...truth, autoria: 'davi' }],
    ['culpa-davi', full, { ...truth, onde: 'partiu', motivo: 'radio' }],
    ['partida', full, { ...truth, onde: 'partiu' }],
    ['partida', early, { onde: 'partiu', autoria: 'helena', sinal: 'interferencia', motivo: 'nenhum' }],
    ['incompleto', full, { ...truth, onde: 'vila' }],
    ['incompleto', full, {}],
    ['incompleto', early, truth],
    ['incompleto', full, { ...truth, onde: 'trilha' }],
    ['incompleto', full, { ...truth, sinal: 'vila' }],
  ])('%s', (id, s, t) => { expect(end(s, t)).toBe(id) })
  test.each(['link-forjada', 'link-fraude', 'link-trilha'])('palpite certo sem %s não resolve o caso', (id) => {
    expect(end({ ...full, links: full.links.filter((l) => l !== id) }, truth)).toBe('incompleto')
  })
  test('a relação sobre Davi é opcional', () => { expect(end({ ...full, links: full.links.filter((l) => l !== 'link-davi') }, truth)).toBe('resolvido') })
  test('dá para voltar e concluir de outro jeito, guardando os desfechos vistos', () => {
    const s = play(full, { type: 'conclude' }, { type: 'resume' }, ...theory(truth), { type: 'conclude' })
    expect(s.endingsSeen).toEqual(['incompleto', 'resolvido'])
    expect(play(s, { type: 'resume' }).ending).toBeNull()
  })
  test('hipótese inválida é recusada; em branco limpa a resposta', () => {
    expect(play(early, { type: 'theorize', field: 'onde', option: 'lua' }).theory).toEqual({})
    expect(play(early, ...theory({ onde: 'vila' }), { type: 'theorize', field: 'onde', option: null }).theory).toEqual({})
  })
  test('antes dos dois primeiros enigmas, não dá para responder nem concluir', () => {
    for (const s of [start, play(start, collect('doc-caderno'), solve('caderno'))]) {
      for (const a of [...theory(truth), { type: 'conclude' } as const]) expect(reduce(c, s, a)).toEqual({ state: s, outcomes: [{ type: 'rejected', reason: 'requirements' }] })
    }
    expect(early.events).toContain('conclusao-liberada')
  })
  test('sempre existe um desfecho', () => { expect(resolveEnding(c, start).id).toBe('incompleto') })
})

test('o relógio fictício avança só com o progresso', () => {
  expect(clockAt(c, start)).toBe('10:17')
  expect(clockAt(c, play(start, collect('log-portaria')))).toBe('10:19')
})
