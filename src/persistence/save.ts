import { z } from 'zod'
import { ProgressSchema, SettingsSchema, type CaseManifest, type Progress, type Settings } from '../engine/schema'

export const SAVE_VERSION = 1
export const MAX_IMPORT_BYTES = 256 * 1024

export const defaultSettings: Settings = {
  effectsVolume: 0.5, ambientVolume: 0.2, textScale: 1, reduceMotion: false, locale: 'pt-BR',
}

const SaveGameSchema = z.strictObject({
  version: z.literal(SAVE_VERSION),
  savedAt: z.string(),
  progress: ProgressSchema,
  settings: SettingsSchema,
})
export type SaveGame = z.infer<typeof SaveGameSchema>

/** Chave = versão de origem; a função devolve o save na versão seguinte. Hoje só existe a versão 1. */
export type Migrations = Record<number, (old: Record<string, unknown>) => Record<string, unknown>>
const migrations: Migrations = {}

export function migrate(raw: unknown, steps: Migrations = migrations, target = SAVE_VERSION): unknown {
  let current = raw
  for (let guard = 0; guard < 100; guard++) {
    if (typeof current !== 'object' || current === null || !('version' in current)) return current
    const { version } = current
    if (typeof version !== 'number' || version >= target) return current
    const step = steps[version]
    if (!step) return current
    current = { ...step(current as Record<string, unknown>), version: version + 1 }
  }
  return current
}

export type LoadResult =
  | { ok: true; save: SaveGame }
  | { ok: false; reason: 'corrupt' | 'newer' | 'other-case' }

export function parseSave(raw: unknown, c: CaseManifest): LoadResult {
  const migrated = migrate(raw)
  if (typeof migrated === 'object' && migrated !== null && 'version' in migrated && typeof migrated.version === 'number' && migrated.version > SAVE_VERSION) {
    return { ok: false, reason: 'newer' }
  }
  const parsed = SaveGameSchema.safeParse(migrated)
  if (!parsed.success) return { ok: false, reason: 'corrupt' }
  const { progress: p } = parsed.data
  if (p.caseId !== c.id || p.caseVersion !== c.version) return { ok: false, reason: 'other-case' }

  const known = (list: string[], defs: { id: string }[]) =>
    new Set(list).size === list.length && list.every((id) => defs.some((d) => d.id === id))
  const valid =
    known(p.evidence, c.evidence) && known(p.puzzles, c.puzzles) && known(p.links, c.links) &&
    known(p.events, c.events) && known(p.read, c.items) && known(p.endingsSeen, c.endings) &&
    known(Object.keys(p.hints), c.puzzles) && known(p.ending === null ? [] : [p.ending], c.endings) &&
    Object.entries(p.theory).every(([f, o]) => c.theory.find((t) => t.id === f)?.options.some((x) => x.id === o)) &&
    Object.entries(p.cited).every(([f, ref]) => c.theory.some((t) => t.id === f) && (c.evidence.some((e) => e.id === ref) || c.links.some((l) => l.id === ref))) &&
    Object.entries(p.solvedAt).every(([id, t]) => p.puzzles.includes(id) && t <= p.playSeconds) &&
    Object.entries(p.endedAt).every(([id, t]) => p.endingsSeen.includes(id) && t <= p.playSeconds) &&
    known(Object.keys(p.misses), c.puzzles) &&
    Object.entries(p.placed).every(([id, time]) => c.puzzles.some((x) => x.rule.type === 'timeline' && x.rule.facts.some((f) => f.id === id && f.clock === 'errado' && f.time === time)))
  return valid ? { ok: true, save: parsed.data } : { ok: false, reason: 'corrupt' }
}

export const makeSave = (progress: Progress, settings: Settings): SaveGame => ({
  version: SAVE_VERSION, savedAt: new Date().toISOString(), progress, settings,
})

export function parseImport(text: string, c: CaseManifest): LoadResult {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) return { ok: false, reason: 'corrupt' }
  try {
    return parseSave(JSON.parse(text), c)
  } catch {
    return { ok: false, reason: 'corrupt' }
  }
}
