import { readdirSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { loadCase } from '../cases'
import { createProgress, reduce } from '../engine/engine'
import type { CaseManifest } from '../engine/schema'
import { exploreAll, findProblems, parseCase } from '../engine/validate'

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

describe('manifestos inválidos são recusados', () => {
  test('referência quebrada', () => { expect(broken((m) => { if (m.evidence[0]) m.evidence[0].source = 'nada' })).toContain('item inexistente "nada"') })
  test('ID duplicado', () => { expect(broken((m) => { if (m.items[0]) m.items.push(m.items[0]) })).toContain('duplicado') })
  test('resposta fora das opções', () => {
    expect(broken((m) => { const r = m.puzzles[0]?.rule; if (r?.type === 'fields' && r.fields[0]) r.fields[0].answer = 'xis' })).toContain('fora das opções')
  })
  test('bloqueio circular', () => {
    expect(broken((m) => { const p = m.puzzles.find((x) => x.id === 'caderno'); if (p) p.requires = { type: 'puzzle', id: 'origem' } })).toContain('enigma inalcançável "caderno"')
  })
  test('sem desfecho padrão', () => { expect(broken((m) => { m.endings = m.endings.filter((e) => e.id !== 'incompleto') })).toContain('always') })
  test('desfecho sempre encoberto por outro', () => {
    expect(broken((m) => { const e = m.endings.find((x) => x.id === 'culpa-davi'); if (e) e.requires = { type: 'always' } })).toContain('desfecho inalcançável')
  })
  test('hipótese não pode disparar evento', () => {
    expect(broken((m) => { if (m.events[1]) m.events[1].when = { type: 'theory', field: 'onde', option: 'vila' } })).toContain('só é permitido em desfechos')
  })
  test('campo desconhecido, como código embutido', () => { expect(() => parseCase({ ...c, onLoad: 'alert(1)' })).toThrow() })
})
