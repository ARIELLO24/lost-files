import { readdirSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { loadCase } from '../cases'
import { createProgress, reduce } from '../engine/engine'
import type { Action, CaseManifest, Condition } from '../engine/schema'
import { correctAnswer, exploreAll, findProblems, parseCase } from '../engine/validate'

const c = loadCase()
const broken = (change: (m: CaseManifest) => void) => { const m = structuredClone(c); change(m); return findProblems(m).join('\n') }

test('o caso publicado não tem problemas e toda pista, enigma, relação, evento e desfecho é alcançável', () => {
  expect(findProblems(c)).toEqual([])
})

test('toda imagem citada existe', () => {
  const files = readdirSync('src/assets/case').map((f) => f.replace(/\.\w+$/, ''))
  for (const i of c.items) if (i.kind === 'image') expect(files).toContain(i.asset)
  for (const p of c.characters) expect(files).toContain(p.portrait)
})

test('todo endereço de página é único', () => {
  const urls = c.items.flatMap((i) => (i.kind === 'page' ? [i.url] : []))
  expect(new Set(urls).size).toBe(urls.length)
})

test('os horários do caso fecham com o erro de 47 minutos e o ciclo de 11 minutos', () => {
  const min = (t: string) => { const [h = 0, m = 0] = t.split(':').map(Number); return h * 60 + m }
  expect(min('12:47') - min('12:00')).toBe(47)
  expect(min('09:57') - min('09:10')).toBe(47)
  const body = (id: string) => { const i = c.items.find((x) => x.id === id); return i?.kind === 'document' ? i.body : [] }
  const post = body('doc-telemetria').flatMap((l) => { const m = /^(1[45])\/08 {2}(\d\d:\d\d)/.exec(l); return m ? [(m[1] === '15' ? 1440 : 0) + min(m[2] ?? '')] : [] })
  const heard = body('log-receptor').flatMap((l) => { const m = /^14\/08 (\d\d:\d\d):\d\d {2}sinal C/.exec(l); return m ? [min(m[1] ?? '') - 47] : [] })
  expect(post).toHaveLength(8)
  expect(heard).toHaveLength(3)
  for (const t of [...post, ...heard]) expect(Math.abs(t - (post[0] ?? 0)) % 11).toBe(0)
})

test('a linha do tempo do enigma bate com a do desfecho resolvido', () => {
  const night = c.puzzles.find((p) => p.id === 'noite')
  const told = new Set(c.endings.flatMap((e) => e.timeline.map((t) => t.time)))
  if (night?.rule.type !== 'timeline') throw new Error('"A última noite" deveria ser uma linha do tempo')
  for (const f of night.rule.facts) expect(told, f.id).toContain(`14/08 ${f.time}`)
})

test('a caminhada de Helena fecha com a portaria, o estrondo e a porta do abrigo', () => {
  const guide = c.items.find((i) => i.id === 'doc-trilha')
  const legs = guide?.kind === 'document' ? guide.body.flatMap((l) => { const m = /: (\d+) minutos/.exec(l); return m ? [Number(m[1]) * 1.5] : [] }) : []
  expect(legs).toEqual([30, 30, 39])
  const left = 19 * 60 + 5
  expect(left + 30).toBeLessThan(19 * 60 + 42)
  expect(left + legs.reduce((a, b) => a + b, 0)).toBe(20 * 60 + 44)
})

test('nenhuma ordem de jogo trava: 200 partidas aleatórias chegam ao mesmo lugar', () => {
  const end = exploreAll(c)
  let seed = 7
  const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n }
  for (let run = 0; run < 200; run++) {
    // Começa com 30 ações ao acaso, inclusive inválidas, e depois explora tudo.
    let s = createProgress(c)
    for (let i = 0; i < 30; i++) {
      const item = c.items[rnd(c.items.length)]
      const link = c.links[rnd(c.links.length)]?.pairs[0]
      if (item) s = reduce(c, s, { type: 'collect', item: item.id }).state
      if (link) s = reduce(c, s, { type: 'link', a: link[0], b: link[1] }).state
    }
    const done = exploreAll(c, s)
    for (const k of ['evidence', 'puzzles', 'links', 'events'] as const) expect([...done[k]].sort()).toEqual([...end[k]].sort())
  }
})

test('nenhuma ação, em qualquer ordem de jogo, dispara mais avisos do que cabem na tela (3)', () => {
  const notes = (id: string) => c.events.find((e) => e.id === id)?.effects.filter((f) => f.type === 'notify').length ?? 0
  let seed = 11
  const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n }
  let worst = 0
  for (let run = 0; run < 200; run++) {
    let s = createProgress(c)
    for (let i = 0; i < 400 && s.puzzles.length < c.puzzles.length; i++) {
      const pick = rnd(3)
      const item = c.items[rnd(c.items.length)]
      const link = c.links[rnd(c.links.length)]
      const pair = link?.pairs[rnd(link.pairs.length)]
      const puzzle = c.puzzles[rnd(c.puzzles.length)]
      const action: Action | null = pick === 0 && item ? { type: 'collect', item: item.id }
        : pick === 1 && pair ? { type: 'link', a: pair[0], b: pair[1] }
        : puzzle ? { type: 'solve', puzzle: puzzle.id, answer: correctAnswer(puzzle) } : null
      if (!action) continue
      const r = reduce(c, s, action)
      worst = Math.max(worst, r.outcomes.reduce((n, o) => n + (o.type === 'event-fired' ? notes(o.id) : 0), 0))
      s = r.state
    }
  }
  expect(worst).toBeLessThanOrEqual(3)
})

test('a linha do tempo do desfecho bate com os registros, descontados os 47 minutos do computador', () => {
  const tl = c.endings.find((e) => e.id === 'resolvido')?.timeline ?? []
  const at = (text: string) => tl.find((r) => r.text.includes(text))?.time
  const min = (t: string) => { const [h = 0, m = 0] = t.split(':').map(Number); return h * 60 + m }
  const fix = (stamp: string) => { const m = min(stamp) - 47; return `14/08 ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
  const item = (id: string) => c.items.find((i) => i.id === id)
  const sent = item('mail-despedida')
  const note = item('doc-ultima-nota')
  expect(at('despedida falsa')).toBe(fix(sent?.kind === 'email' ? sent.date.slice(-5) : ''))
  expect(at('última nota')).toBe(fix(note?.kind === 'document' ? note.modified.slice(-5) : ''))
  const door = item('log-portaria')
  const lines = door?.kind === 'document' ? door.body : []
  for (const [who, text] of [['saída     H. Prado', 'Helena sai'], ['entrada   O. Reis', 'Otávio entra'], ['saída     D. Sarmento', 'Davi sai']] as const) {
    expect(lines.some((l) => l.startsWith(at(text) ?? '-') && l.includes(who))).toBe(true)
  }
  expect(at('chega ao Posto Norte')).toBe('14/08 20:44')
})

test('arquivos sem pista, como os de Downloads e da Lixeira, só respondem que não há nada ali', () => {
  for (const i of c.items.filter((x) => x.kind === 'document' && (x.folder === 'Downloads' || x.folder === 'Lixeira'))) {
    expect(reduce(c, createProgress(c), { type: 'collect', item: i.id }).outcomes).toEqual([{ type: 'nothing-here' }])
  }
})

describe('manifestos inválidos são recusados', () => {
  test('referência quebrada', () => { expect(broken((m) => { if (m.evidence[0]) m.evidence[0].source = 'nada' })).toContain('item inexistente "nada"') })
  test('ID duplicado', () => { expect(broken((m) => { if (m.items[0]) m.items.push(m.items[0]) })).toContain('duplicado') })
  test('resposta fora das opções', () => {
    expect(broken((m) => { const r = m.puzzles[0]?.rule; const f = r?.type === 'fields' ? r.fields[0] : undefined; if (f?.input === 'select') f.answer = 'xis' })).toContain('fora das opções')
  })
  test('bloqueio circular', () => {
    expect(broken((m) => { const p = m.puzzles.find((x) => x.id === 'caderno'); if (p) p.requires = { type: 'puzzle', id: 'origem' } })).toContain('enigma inalcançável "caderno"')
  })
  test('linha do tempo com hora real que não é a registrada corrigida, fora da linha ou faixa quebrada', () => {
    const night = (m: CaseManifest) => { const r = m.puzzles.find((x) => x.id === 'noite')?.rule; if (r?.type !== 'timeline') throw new Error('noite'); return r }
    expect(broken((m) => { const f = night(m).facts.find((x) => x.id === 'nota'); if (f) f.time = '18:57' })).toContain('corrigida em 47 minutos')
    expect(broken((m) => { const f = night(m).facts.find((x) => x.id === 'otavio-volta'); if (f) f.time = '23:00' })).toContain('hora fora da linha')
    expect(broken((m) => { night(m).spans.push({ label: 'X', from: 'otavio-sai', to: 'nada' }) })).toContain('fato inexistente "nada"')
    expect(broken((m) => { night(m).spans.push({ label: 'X', from: 'otavio-sai', to: 'otavio-entra' }) })).toContain('termina antes de começar')
  })
  test('prova fora de desfecho, inexistente ou para pergunta inexistente', () => {
    expect(broken((m) => { m.conclusion.requires = { type: 'proof', field: 'onde', of: ['ev-mapa'] } })).toContain('"proof" só é permitido em desfechos')
    const add = (cond: Condition) => (m: CaseManifest) => { const r = m.endings.find((e) => e.id === 'resolvido')?.requires; if (r?.type === 'all') r.of.push(cond) }
    expect(broken(add({ type: 'proof', field: 'onde', of: ['ev-nada'] }))).toContain('prova inexistente "ev-nada"')
    expect(broken(add({ type: 'proof', field: 'lua', of: ['ev-mapa'] }))).toContain('pergunta inexistente "lua"')
  })
  test('enigma do Terminal com campo de escolha ou nome repetido', () => {
    expect(broken((m) => { const p = m.puzzles.find((x) => x.id === 'caderno'); if (p) p.terminal = 'caderno' })).toContain('não pode ter campo de escolha')
    expect(broken((m) => { const p = m.puzzles.find((x) => x.id === 'relogio'); if (p) { p.terminal = 'copia_protegida'; if (p.rule.type === 'fields') p.rule.fields = p.rule.fields.filter((f) => f.input !== 'select') } })).toContain('duplicado "copia_protegida"')
  })
  test('sem desfecho padrão', () => { expect(broken((m) => { m.endings = m.endings.filter((e) => e.id !== 'incompleto') })).toContain('always') })
  test('desfecho sempre encoberto por outro', () => {
    expect(broken((m) => { const e = m.endings.find((x) => x.id === 'culpa-davi'); if (e) e.requires = { type: 'always' } })).toContain('desfecho inalcançável')
  })
  test('hipótese não pode disparar evento', () => {
    expect(broken((m) => { if (m.events[1]) m.events[1].when = { type: 'theory', field: 'onde', option: 'vila' } })).toContain('só é permitido em desfechos')
  })
  test('item preso atrás da própria pista', () => {
    expect(broken((m) => { m.events.push({ id: 'preso', when: { type: 'evidence', id: 'ev-chave' }, effects: [{ type: 'unlock', item: 'doc-chaves' }] }) })).toContain('item nunca liberado "doc-chaves"')
  })
  test('linha do tempo fora do desfecho resolvido', () => {
    expect(broken((m) => { const e = m.endings.find((x) => x.id === 'partida'); if (e) e.timeline = [{ time: '1', text: 'x' }] })).toContain('linha do tempo')
  })
  test('campo desconhecido, como código embutido', () => { expect(() => parseCase({ ...c, onLoad: 'alert(1)' })).toThrow() })
})
