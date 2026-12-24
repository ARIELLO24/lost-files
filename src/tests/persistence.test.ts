import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { loadCase } from '../cases'
import { createProgress } from '../engine/engine'
import { exploreAll } from '../engine/validate'
import { dbDelete, dbGet, dbSet } from '../persistence/db'
import { defaultSettings, makeSave, MAX_IMPORT_BYTES, migrate, parseImport, parseSave } from '../persistence/save'

const c = loadCase()
const save = makeSave(exploreAll(c), defaultSettings)
const reason = (raw: unknown) => { const r = parseSave(raw, c); return r.ok ? 'ok' : r.reason }

test('exportar e importar devolve o mesmo progresso', () => {
  expect(parseImport(JSON.stringify(save), c)).toEqual({ ok: true, save })
})

test('saves inválidos são recusados com o motivo', () => {
  expect(reason(null)).toBe('corrupt')
  expect(reason('texto')).toBe('corrupt')
  expect(reason({ ...save, extra: 1 })).toBe('corrupt')
  expect(reason({ ...save, version: 99 })).toBe('newer')
  expect(reason({ ...save, progress: { ...save.progress, caseVersion: 9 } })).toBe('other-case')
  expect(reason({ ...save, progress: { ...save.progress, evidence: ['ev-inventada'] } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, evidence: ['ev-mapa', 'ev-mapa'] } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, theory: { onde: 'lua' } } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, ending: 'final-secreto' } })).toBe('corrupt')
  expect(reason({ ...save, settings: { ...save.settings, textScale: 50 } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, placed: { despedida: '21:02' } } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, placed: { 'helena-sai': '19:05' } } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, placed: { despedida: '20:15' } } })).toBe('ok')
  expect(reason({ ...save, progress: { ...save.progress, cited: { onde: 'ev-inventada' } } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, cited: { lua: 'ev-mapa' } } })).toBe('corrupt')
  expect(reason({ ...save, progress: { ...save.progress, cited: { onde: 'ev-mapa', motivo: 'link-fraude' } } })).toBe('ok')
})

test('save anterior ao enigma "A caminhada" continua válido e alcança o conteúdo novo', () => {
  const added = ['ev-bilhete', 'ev-trilha', 'ev-chave', 'ev-obra', 'ev-estrada-leite', 'link-chegada', 'link-pagamento', 'caminhada', 'sete-minutos', 'conclusao-liberada']
  const keep = (l: string[]) => l.filter((id) => !added.includes(id))
  const p = save.progress
  const old = { ...save, progress: { ...p, evidence: keep(p.evidence), links: keep(p.links), puzzles: keep(p.puzzles), events: keep(p.events), ending: 'resolvido', endingsSeen: ['resolvido'], solvedAt: {}, misses: {}, endedAt: {} } }
  const loaded = parseSave(old, c)
  expect(loaded.ok && exploreAll(c, loaded.save.progress).puzzles).toContain('caminhada')
})

test('save de antes da linha do tempo, sem cartões postos, continua válido', () => {
  const old: Record<string, unknown> = { ...save.progress }
  delete old.placed
  delete old.cited
  const r = parseSave({ ...save, progress: old }, c)
  expect(r.ok && r.save.progress.placed).toEqual({})
  expect(r.ok && r.save.progress.cited).toEqual({})
})

test('save sem minuto a minuto continua válido; tempos impossíveis e ids inventados não', () => {
  const old: Record<string, unknown> = { ...save.progress }
  delete old.solvedAt
  delete old.misses
  delete old.endedAt
  const r = parseSave({ ...save, progress: old }, c)
  expect(r.ok && [r.save.progress.solvedAt, r.save.progress.misses, r.save.progress.endedAt]).toEqual([{}, {}, {}])
  const p = { ...save.progress, playSeconds: 600, solvedAt: {}, misses: {}, endedAt: {} }
  const reason = (patch: Partial<typeof p>) => { const l = parseSave({ ...save, progress: { ...p, ...patch } }, c); return l.ok ? 'ok' : l.reason }
  const done = p.puzzles[0] ?? ''
  const seen = p.endingsSeen[0] ?? ''
  expect(reason({ solvedAt: { [done]: 300 }, misses: { [done]: 2 }, endedAt: seen ? { [seen]: 600 } : {} })).toBe('ok')
  expect(reason({ solvedAt: { [done]: 601 } })).toBe('corrupt')
  expect(reason({ solvedAt: { inventado: 1 } })).toBe('corrupt')
  expect(reason({ misses: { inventado: 1 } })).toBe('corrupt')
  expect(reason({ misses: { [done]: -1 } })).toBe('corrupt')
  expect(reason({ endedAt: { resolvido: 1 }, endingsSeen: [] })).toBe('corrupt')
})

test('importação recusa texto que não é JSON e arquivo grande demais', () => {
  expect(parseImport('{', c).ok).toBe(false)
  expect(parseImport(JSON.stringify(save) + ' '.repeat(MAX_IMPORT_BYTES), c).ok).toBe(false)
})

test('migrações rodam em sequência até a versão atual', () => {
  const steps = { 1: (o: Record<string, unknown>) => ({ ...o, a: 1 }), 2: (o: Record<string, unknown>) => ({ ...o, b: o.a }) }
  expect(migrate({ version: 1 }, steps, 3)).toEqual({ version: 3, a: 1, b: 1 })
  expect(migrate({ version: 0 }, steps, 3)).toEqual({ version: 0 })
  expect(migrate(null, steps, 3)).toBeNull()
})

test('IndexedDB grava, lê, substitui e apaga', async () => {
  expect(await dbGet('save')).toBeUndefined()
  await dbSet('save', save)
  expect(parseSave(await dbGet('save'), c).ok).toBe(true)
  await dbSet('save', makeSave(createProgress(c), defaultSettings))
  const loaded = parseSave(await dbGet('save'), c)
  expect(loaded.ok && loaded.save.progress.evidence).toEqual([])
  await dbDelete('save')
  expect(await dbGet('save')).toBeUndefined()
})
