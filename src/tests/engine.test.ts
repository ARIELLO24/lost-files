import { describe, expect, test } from 'vitest'
import { loadCase } from '../cases'
import { clockAt, createProgress, evaluateEvents, factState, isAvailable, linkStatus, reduce, resolveEnding, visibleItems } from '../engine/engine'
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
const proofs = { onde: 'ev-telemetria', autoria: 'ev-portaria', sinal: 'ev-antena', motivo: 'link-fraude' }
const cite = (t: Record<string, string>): Action[] => Object.entries(t).map(([field, ref]) => ({ type: 'cite', field, ref }))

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
  test('resposta errada diz quantas estão certas e só conta o erro', () => {
    const wrong: Action = { type: 'solve', puzzle: 'caderno', answer: { type: 'fields', values: { triangulo: 'vento', losango: 'chuva' } } }
    const r = reduce(c, ready, wrong)
    expect(r).toEqual({ state: { ...ready, misses: { caderno: 1 } }, outcomes: [{ type: 'puzzle-wrong', id: 'caderno', correct: 1, total: 4 }] })
    expect(reduce(c, r.state, wrong).state.misses).toEqual({ caderno: 2 })
  })
  test('o acerto guarda o segundo de jogo; repetir não muda nada', () => {
    const r = reduce(c, { ...ready, playSeconds: 375 }, solve('caderno'))
    expect(r.state.solvedAt).toEqual({ caderno: 375 })
    const again = reduce(c, { ...r.state, playSeconds: 900 }, solve('caderno'))
    expect(again.state.solvedAt).toEqual({ caderno: 375 })
    expect(again.outcomes).toEqual([{ type: 'rejected', reason: 'invalid' }])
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

describe('linha do tempo', () => {
  const night = c.puzzles.find((p) => p.id === 'noite')
  if (night?.rule.type !== 'timeline') throw new Error('"A última noite" deveria ser uma linha do tempo')
  const { rule } = night
  const fact = (id: string) => { const f = rule.facts.find((x) => x.id === id); if (!f) throw new Error(id); return f }
  const open = { ...early, evidence: [...early.evidence, 'ev-portaria', 'ev-nota', 'ev-despedida', 'ev-diario'] }
  const place = (f: string, time: string): Action => ({ type: 'place', puzzle: 'noite', fact: f, time })

  test('hora certa entra sozinha; carimbo do computador fica solto; o calculado espera a caminhada', () => {
    expect(factState('noite', open, fact('helena-sai'))).toBe('no-lugar')
    expect(factState('noite', open, fact('despedida'))).toBe('solto')
    expect(factState('noite', open, fact('porta-norte'))).toBe('fora')
    expect(factState('noite', open, fact('curva'))).toBe('fora')
    expect(factState('noite', { ...open, puzzles: [...open.puzzles, 'caminhada'] }, fact('curva'))).toBe('no-lugar')
  })
  test('hora errada, inclusive a do carimbo, só conta um erro do enigma', () => {
    let s = open
    for (const t of ['21:02', '20:16', 'oito']) {
      const r = reduce(c, s, place('despedida', t))
      expect(r.outcomes).toEqual([{ type: 'fact-wrong', id: 'despedida' }])
      expect(r.state).toEqual({ ...s, misses: { ...s.misses, noite: (s.misses.noite ?? 0) + 1 } })
      s = r.state
    }
    expect(s.misses.noite).toBe(3)
    expect(s.placed).toEqual(open.placed)
  })
  test('cada hora certa prende o cartão; o último resolve o enigma uma só vez', () => {
    const one = reduce(c, open, place('despedida', '20:15'))
    expect(one.outcomes).toEqual([{ type: 'fact-placed', id: 'despedida' }])
    expect(factState('noite', one.state, fact('despedida'))).toBe('no-lugar')
    expect(reduce(c, one.state, place('despedida', '20:15')).outcomes).toEqual([{ type: 'rejected', reason: 'invalid' }])
    const done = reduce(c, play(one.state, place('nota', '18:56')), place('apagar', '20:22'))
    expect(done.outcomes).toContainEqual({ type: 'puzzle-solved', id: 'noite' })
    expect(done.state.puzzles.filter((id) => id === 'noite')).toHaveLength(1)
    expect(done.state.placed).toEqual({ despedida: '20:15', nota: '18:56', apagar: '20:22' })
  })
  test('recusa fato de hora certa, fato inexistente e pista ainda não marcada', () => {
    expect(reduce(c, open, place('helena-sai', '19:05')).outcomes).toEqual([{ type: 'rejected', reason: 'invalid' }])
    expect(reduce(c, open, place('nada', '19:05')).outcomes).toEqual([{ type: 'rejected', reason: 'invalid' }])
    expect(reduce(c, { ...open, evidence: open.evidence.filter((e) => e !== 'ev-nota') }, place('nota', '18:56')).outcomes).toEqual([{ type: 'rejected', reason: 'requirements' }])
    expect(reduce(c, { ...open, puzzles: open.puzzles.filter((p) => p !== 'relogio') }, place('nota', '18:56')).outcomes).toEqual([{ type: 'rejected', reason: 'requirements' }])
  })
  test('quem resolveu a versão antiga, de ordenar, vê todos os cartões no lugar', () => {
    const old = { ...open, puzzles: [...open.puzzles, 'noite'] }
    for (const f of rule.facts) if (f.clock === 'errado') expect(factState('noite', old, f)).toBe('no-lugar')
  })
})

describe('desfechos', () => {
  const full = exploreAll(c)
  const end = (s: Progress, t: Record<string, string>, p: Record<string, string> = proofs) => play(s, ...theory(t), ...cite(p), { type: 'conclude' }).ending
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
  test.each(Object.keys(proofs))('resposta certa sem prova para "%s" não resolve o caso', (field) => {
    expect(end(full, truth, Object.fromEntries(Object.entries(proofs).filter(([k]) => k !== field)))).toBe('incompleto')
  })
  test.each([['onde', 'ev-bilhete'], ['autoria', 'ev-dep-otavio'], ['sinal', 'ev-caderno'], ['motivo', 'link-davi']])('prova que não sustenta "%s" (%s) não resolve o caso', (field, ref) => {
    expect(end(full, truth, { ...proofs, [field]: ref })).toBe('incompleto')
  })
  test('outras provas aceitas também resolvem, e as relações deixam de ser exigidas', () => {
    const others = { onde: 'link-trilha', autoria: 'ev-rascunho', sinal: 'link-chegada', motivo: 'ev-memorando' }
    expect(end(full, truth, others)).toBe('resolvido')
    expect(end({ ...full, links: ['link-chegada', 'link-trilha'] }, truth, { ...others, motivo: 'ev-memorando' })).toBe('resolvido')
  })
  test('só dá para citar pista guardada ou relação descoberta; em branco limpa a prova', () => {
    expect(play(early, ...cite({ onde: 'ev-telemetria' })).cited).toEqual({})
    expect(play(early, ...cite({ nada: 'ev-caderno' })).cited).toEqual({})
    expect(play(early, ...cite({ onde: 'ev-caderno' })).cited).toEqual({ onde: 'ev-caderno' })
    expect(play(early, ...cite({ onde: 'ev-caderno' }), { type: 'cite', field: 'onde', ref: null }).cited).toEqual({})
    expect(reduce(c, start, { type: 'cite', field: 'onde', ref: 'ev-caderno' }).outcomes).toEqual([{ type: 'rejected', reason: 'requirements' }])
  })
  test('dá para voltar e concluir de outro jeito, guardando os desfechos vistos', () => {
    const s = play(full, { type: 'conclude' }, { type: 'resume' }, ...theory(truth), ...cite(proofs), { type: 'conclude' })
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

describe('acontecimentos durante a partida', () => {
  const fired = (s: Progress) => s.events
  test('o tempo lá fora chega com o progresso, no mesmo passo do relógio', () => {
    const items = c.items.filter((i) => c.evidence.some((e) => e.source === i.id) && isAvailable(c, start, i.id)).map((i) => i.id)
    let s = start
    for (const id of items) {
      const next = reduce(c, s, collect(id)).state
      const before = s.evidence.length
      s = next
      if (before < 15 && s.evidence.length >= 15) break
    }
    expect(s.evidence.length).toBeGreaterThanOrEqual(15)
    expect(fired(s)).toContain('clima-garoa')
    expect(fired(s)).not.toContain('clima-nuvem')
    expect(fired(play(s, { type: 'collect', item: 'nada' }))).toEqual(fired(s))
  })
  test('reações a relações e pistas disparam uma vez, inclusive a relação opcional', () => {
    const s = play(start, collect('mail-despedida'), collect('mail-livia'), { type: 'link', a: 'ev-despedida', b: 'ev-estilo' })
    expect(s.events).toContain('livia-sabia')
    expect(isAvailable(c, s, 'chat-livia-falsa')).toBe(true)
    const again = reduce(c, s, { type: 'link', a: 'ev-despedida', b: 'ev-estilo' })
    expect(again.outcomes.some((o) => o.type === 'event-fired')).toBe(false)
    expect(play(start, collect('mail-otavio-1')).events).toContain('otavio-correio')
  })
  test('o pedido de Otávio para encerrar a sessão traz o acesso.log, que só aparece com o memorando', () => {
    expect(isAvailable(c, exploreAll(c), 'log-acesso')).toBe(true)
    expect(visibleItems(c, start).some((v) => v.item.id === 'log-acesso')).toBe(false)
  })
})

test('o relógio fictício avança só com o progresso', () => {
  expect(clockAt(c, start)).toBe('10:17')
  expect(clockAt(c, play(start, collect('log-portaria')))).toBe('10:19')
})
