import type { Action, Answer, CaseManifest, Condition, Ending, Fact, Item, Outcome, Progress, Puzzle } from './schema'

/** Motor narrativo: funções puras, sem React, relógio, sorteio nem E/S. */

export interface Result { state: Progress; outcomes: Outcome[] }

/** Passos de progresso: pistas, relações e enigmas (que valem 3). Só crescem. */
export const steps = (s: Progress): number => s.evidence.length + s.links.length + s.puzzles.length * 3

export function holds(cond: Condition, s: Progress): boolean {
  switch (cond.type) {
    case 'always': return true
    case 'evidence': return s.evidence.includes(cond.id)
    case 'puzzle': return s.puzzles.includes(cond.id)
    case 'link': return s.links.includes(cond.id)
    case 'progress': return steps(s) >= cond.at
    case 'theory': return s.theory[cond.field] === cond.option
    case 'proof': { const ref = s.cited[cond.field]; return ref !== undefined && cond.of.includes(ref) }
    case 'all': return cond.of.every((c) => holds(c, s))
    case 'any': return cond.of.some((c) => holds(c, s))
  }
}

/** Itens citados por um efeito "unlock" começam fechados; os demais estão sempre abertos. */
export function isAvailable(c: CaseManifest, s: Progress, itemId: string): boolean {
  let gated = false
  for (const ev of c.events) {
    if (!ev.effects.some((e) => e.type === 'unlock' && e.item === itemId)) continue
    if (s.events.includes(ev.id)) return true
    gated = true
  }
  return !gated && c.items.some((i) => i.id === itemId)
}

export function visibleItems(c: CaseManifest, s: Progress): { item: Item; locked: boolean }[] {
  return c.items
    .map((item) => ({ item, locked: !isAvailable(c, s, item.id) }))
    .filter(({ item, locked }) => !locked || item.lockedNote !== undefined)
}

/** Dispara eventos até estabilizar. Cada evento dispara no máximo uma vez. */
export function evaluateEvents(c: CaseManifest, s: Progress): Result {
  let state = s
  const outcomes: Outcome[] = []
  for (let changed = true; changed; ) {
    changed = false
    for (const ev of c.events) {
      if (state.events.includes(ev.id) || !holds(ev.when, state)) continue
      state = { ...state, events: [...state.events, ev.id] }
      outcomes.push({ type: 'event-fired', id: ev.id })
      changed = true
    }
  }
  return { state, outcomes }
}

export function createProgress(c: CaseManifest): Progress {
  return evaluateEvents(c, {
    caseId: c.id, caseVersion: c.version, evidence: [], puzzles: [], links: [], events: [],
    read: [], hints: {}, theory: {}, cited: {}, ending: null, endingsSeen: [], playSeconds: 0, placed: {},
    solvedAt: {}, misses: {}, endedAt: {},
  }).state
}

/** Texto para comparar: minúsculas, sem acentos, pontuação nem artigo no começo. "O Bolo de Fubá!" vira "bolo de fuba". */
export function plain(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(o|a|os|as|um|uma) /, '')
}

export function gradeAnswer(p: Puzzle, answer: Answer): { correct: number; total: number } {
  const { rule } = p
  if (rule.type === 'timeline') {
    const loose = rule.facts.filter((f) => f.clock === 'errado')
    const values = answer.type === 'times' ? answer.values : {}
    return { correct: loose.filter((f) => values[f.id] === f.time).length, total: loose.length }
  }
  if (rule.type === 'order') {
    const order = answer.type === 'order' ? answer.order : []
    return { correct: rule.answer.filter((id, i) => order[i] === id).length, total: rule.answer.length }
  }
  const values = answer.type === 'fields' ? answer.values : {}
  const correct = rule.fields.filter((f) => {
    const v = values[f.id]?.trim() ?? ''
    if (f.input === 'number') return /^\d+$/.test(v) && Number(v) === f.answer
    if (f.input === 'text') return f.answers.some((a) => plain(a) === plain(v))
    return v === f.answer
  }).length
  return { correct, total: rule.fields.length }
}

export function resolveEnding(c: CaseManifest, s: Progress): Ending {
  const match = [...c.endings].sort((a, b) => b.priority - a.priority).find((e) => holds(e.requires, s))
  if (!match) throw new Error('Manifesto sem desfecho padrão')
  return match
}

export function reduce(c: CaseManifest, s: Progress, action: Action): Result {
  const step = applyAction(c, s, action)
  if (step.state === s) return step
  const settled = evaluateEvents(c, step.state)
  return { state: settled.state, outcomes: [...step.outcomes, ...settled.outcomes] }
}

/** Minutos desde a meia-noite de uma hora HH:MM. */
export const minutesOf = (t: string): number => { const [h = 0, m = 0] = t.split(':').map(Number); return h * 60 + m }

/**
 * Estado de cada fato da linha do tempo, sem mexer no progresso.
 * "fora": a pista de origem ainda não foi marcada. "solto": falta o jogador achar a hora real.
 */
export function factState(puzzleId: string, s: Progress, f: Fact): 'fora' | 'solto' | 'no-lugar' {
  if (f.clock === 'calculado') return holds(f.when, s) ? 'no-lugar' : 'fora'
  if (f.clock === 'errado' && (s.puzzles.includes(puzzleId) || s.placed[f.id] === f.time)) return 'no-lugar'
  if (!s.evidence.includes(f.evidence)) return 'fora'
  return f.clock === 'certo' ? 'no-lugar' : 'solto'
}

/** Marca o enigma como resolvido e guarda em que segundo de jogo isso aconteceu. */
const solved = (s: Progress, id: string): Progress =>
  ({ ...s, puzzles: [...s.puzzles, id], solvedAt: { ...s.solvedAt, [id]: s.playSeconds } })
const miss = (s: Progress, id: string): Progress =>
  ({ ...s, misses: { ...s.misses, [id]: Math.min((s.misses[id] ?? 0) + 1, 9999) } })

function applyAction(c: CaseManifest, s: Progress, action: Action): Result {
  const only = (outcome: Outcome): Result => ({ state: s, outcomes: [outcome] })
  const reject = (reason: 'unavailable' | 'requirements' | 'invalid') => only({ type: 'rejected', reason })

  switch (action.type) {
    case 'read':
      if (!isAvailable(c, s, action.item)) return reject('unavailable')
      if (s.read.includes(action.item)) return { state: s, outcomes: [] }
      return { state: { ...s, read: [...s.read, action.item] }, outcomes: [] }

    case 'collect': {
      if (!isAvailable(c, s, action.item)) return reject('unavailable')
      const here = c.evidence.filter((e) => e.source === action.item).map((e) => e.id)
      if (here.length === 0) return only({ type: 'nothing-here' })
      const ids = here.filter((id) => !s.evidence.includes(id))
      if (ids.length === 0) return only({ type: 'already-collected' })
      return { state: { ...s, evidence: [...s.evidence, ...ids] }, outcomes: [{ type: 'evidence-collected', ids }] }
    }

    case 'link': {
      const { a, b } = action
      if (a === b || !s.evidence.includes(a) || !s.evidence.includes(b)) return reject('invalid')
      const link = c.links.find((l) => l.pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a)))
      if (!link) return only({ type: 'link-none' })
      if (s.links.includes(link.id)) return only({ type: 'link-known', id: link.id })
      return { state: { ...s, links: [...s.links, link.id] }, outcomes: [{ type: 'link-found', id: link.id }] }
    }

    case 'solve': {
      const p = c.puzzles.find((x) => x.id === action.puzzle)
      if (!p || s.puzzles.includes(p.id)) return reject('invalid')
      if (!holds(p.requires, s)) return reject('requirements')
      const grade = gradeAnswer(p, action.answer)
      if (grade.correct < grade.total) return { state: miss(s, p.id), outcomes: [{ type: 'puzzle-wrong', id: p.id, ...grade }] }
      return { state: solved(s, p.id), outcomes: [{ type: 'puzzle-solved', id: p.id }] }
    }

    case 'place': {
      const p = c.puzzles.find((x) => x.id === action.puzzle)
      if (!p || p.rule.type !== 'timeline' || s.puzzles.includes(p.id)) return reject('invalid')
      if (!holds(p.requires, s)) return reject('requirements')
      const { rule } = p
      const fact = rule.facts.find((f) => f.id === action.fact)
      if (fact?.clock !== 'errado' || factState(p.id, s, fact) !== 'solto') return reject('invalid')
      if (action.time !== fact.time) return { state: miss(s, p.id), outcomes: [{ type: 'fact-wrong', id: fact.id }] }
      const placed = { ...s.placed, [fact.id]: fact.time }
      const outcomes: Outcome[] = [{ type: 'fact-placed', id: fact.id }]
      const done = rule.facts.every((f) => f.clock !== 'errado' || placed[f.id] === f.time)
      if (done) outcomes.push({ type: 'puzzle-solved', id: p.id })
      return { state: done ? solved({ ...s, placed }, p.id) : { ...s, placed }, outcomes }
    }

    case 'hint': {
      const p = c.puzzles.find((x) => x.id === action.puzzle)
      const used = s.hints[action.puzzle] ?? 0
      if (!p || used >= p.hints.length) return reject('invalid')
      if (!holds(p.requires, s)) return reject('requirements')
      return { state: { ...s, hints: { ...s.hints, [p.id]: used + 1 } }, outcomes: [{ type: 'hint-shown', id: p.id }] }
    }

    case 'theorize': {
      if (!holds(c.conclusion.requires, s)) return reject('requirements')
      const field = c.theory.find((f) => f.id === action.field)
      if (!field) return reject('invalid')
      const theory = Object.fromEntries(Object.entries(s.theory).filter(([k]) => k !== field.id))
      if (action.option !== null) {
        if (!field.options.some((o) => o.id === action.option)) return reject('invalid')
        theory[field.id] = action.option
      }
      return { state: { ...s, theory }, outcomes: [] }
    }

    case 'cite': {
      if (!holds(c.conclusion.requires, s)) return reject('requirements')
      if (!c.theory.some((f) => f.id === action.field)) return reject('invalid')
      const cited = Object.fromEntries(Object.entries(s.cited).filter(([k]) => k !== action.field))
      if (action.ref !== null) {
        // Só vale citar o que o jogador já tem: pista guardada ou relação descoberta.
        if (!s.evidence.includes(action.ref) && !s.links.includes(action.ref)) return reject('invalid')
        cited[action.field] = action.ref
      }
      return { state: { ...s, cited }, outcomes: [] }
    }

    case 'conclude': {
      if (!holds(c.conclusion.requires, s)) return reject('requirements')
      const { id } = resolveEnding(c, s)
      const first = !s.endingsSeen.includes(id)
      const endingsSeen = first ? [...s.endingsSeen, id] : s.endingsSeen
      const endedAt = first ? { ...s.endedAt, [id]: s.playSeconds } : s.endedAt
      return { state: { ...s, ending: id, endingsSeen, endedAt }, outcomes: [{ type: 'ending', id }] }
    }

    case 'resume':
      return s.ending === null ? { state: s, outcomes: [] } : { state: { ...s, ending: null }, outcomes: [] }
  }
}

/** Relógio fictício: avança conforme o progresso, nunca conforme o tempo real. */
export function clockAt(c: CaseManifest, s: Progress): string {
  const [h = 0, m = 0] = c.clock.start.split(':').map(Number)
  const total = (h * 60 + m + steps(s) * c.clock.minutesPerStep) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * Situação das relações, sem entregar a resposta: quantas ainda dá para descobrir com as pistas guardadas
 * e quais pistas já participam de alguma relação descoberta. Não diz quais pares formam as que faltam.
 */
export function linkStatus(c: CaseManifest, s: Progress): { ready: number; used: string[] } {
  const ready = c.links.filter((l) => !s.links.includes(l.id) && l.pairs.some(([a, b]) => s.evidence.includes(a) && s.evidence.includes(b))).length
  const used = s.evidence.filter((id) => c.links.some((l) => s.links.includes(l.id) && l.pairs.some(([a, b]) => (a === id || b === id) && s.evidence.includes(a) && s.evidence.includes(b))))
  return { ready, used }
}
