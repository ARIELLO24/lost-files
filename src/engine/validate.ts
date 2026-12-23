import { createProgress, gradeAnswer, holds, isAvailable, minutesOf, reduce, resolveEnding } from './engine'
import { CaseManifestSchema, type Answer, type CaseManifest, type Condition, type Progress, type Puzzle } from './schema'

export function correctAnswer(p: Puzzle): Answer {
  const { rule } = p
  if (rule.type === 'order') return { type: 'order', order: rule.answer }
  if (rule.type === 'timeline') return { type: 'times', values: Object.fromEntries(rule.facts.filter((f) => f.clock === 'errado').map((f) => [f.id, f.time])) }
  return { type: 'fields', values: Object.fromEntries(rule.fields.map((f) => [f.id, f.input === 'text' ? (f.answers[0] ?? '') : String(f.answer)])) }
}

function* leaves(cond: Condition): Generator<Condition> {
  if (cond.type === 'all' || cond.type === 'any') for (const c of cond.of) yield* leaves(c)
  else yield cond
}

/** Joga o caso de forma exaustiva: coleta, relaciona e resolve tudo que estiver ao alcance. */
export function exploreAll(c: CaseManifest, from = createProgress(c)): Progress {
  let s = from
  for (let before: Progress | null = null; before !== s; ) {
    before = s
    for (const i of c.items) s = reduce(c, s, { type: 'collect', item: i.id }).state
    for (const l of c.links) for (const [a, b] of l.pairs) s = reduce(c, s, { type: 'link', a, b }).state
    for (const p of c.puzzles) s = reduce(c, s, { type: 'solve', puzzle: p.id, answer: correctAnswer(p) }).state
  }
  return s
}

/** Para cada pergunta, a primeira prova aceita em algum desfecho: basta para testar se cada final é alcançável. */
function sampleCitations(c: CaseManifest): Record<string, string> {
  const cited: Record<string, string> = {}
  for (const e of c.endings) for (const l of leaves(e.requires)) if (l.type === 'proof' && l.of[0]) cited[l.field] ??= l.of[0]
  return cited
}

function theories(c: CaseManifest): Record<string, string>[] {
  return c.theory.reduce<Record<string, string>[]>(
    (acc, f) => acc.flatMap((t) => [t, ...f.options.map((o) => ({ ...t, [f.id]: o.id }))]), [{}])
}

/** Problemas que o schema não vê: referências, duplicatas, bloqueios e finais inalcançáveis. */
export function findProblems(c: CaseManifest): string[] {
  const out: string[] = []
  const ids = {
    item: new Set(c.items.map((x) => x.id)), evidence: new Set(c.evidence.map((x) => x.id)),
    puzzle: new Set(c.puzzles.map((x) => x.id)), link: new Set(c.links.map((x) => x.id)),
    character: new Set(c.characters.map((x) => x.id)),
  }
  const unique = (where: string, list: string[]) => {
    for (const id of new Set(list.filter((x, i) => list.indexOf(x) !== i))) out.push(`${where}: ID duplicado "${id}"`)
  }
  const ref = (where: string, kind: keyof typeof ids, id: string) => {
    if (!ids[kind].has(id)) out.push(`${where}: ${kind} inexistente "${id}"`)
  }
  const checkCondition = (where: string, cond: Condition, allowTheory: boolean) => {
    for (const l of leaves(cond)) {
      if (l.type === 'evidence' || l.type === 'puzzle' || l.type === 'link') ref(where, l.type, l.id)
      if (l.type === 'proof') {
        if (!allowTheory) out.push(`${where}: "proof" só é permitido em desfechos`)
        if (!c.theory.some((f) => f.id === l.field)) out.push(`${where}: pergunta inexistente "${l.field}"`)
        for (const id of l.of) if (!ids.evidence.has(id) && !ids.link.has(id)) out.push(`${where}: prova inexistente "${id}"`)
        continue
      }
      if (l.type !== 'theory') continue
      // Hipóteses podem ser desfeitas; se liberassem conteúdo, o progresso deixaria de ser monotônico.
      if (!allowTheory) out.push(`${where}: "theory" só é permitido em desfechos`)
      if (!c.theory.find((f) => f.id === l.field)?.options.some((o) => o.id === l.option)) out.push(`${where}: hipótese inexistente "${l.field}/${l.option}"`)
    }
  }

  unique('items', c.items.map((x) => x.id))
  unique('evidence', c.evidence.map((x) => x.id))
  unique('links', c.links.map((x) => x.id))
  unique('puzzles', c.puzzles.map((x) => x.id))
  unique('puzzles (terminal)', c.puzzles.flatMap((x) => (x.terminal ? [x.terminal] : [])))
  unique('events', c.events.map((x) => x.id))
  unique('theory', c.theory.map((x) => x.id))
  unique('endings', c.endings.map((x) => x.id))
  unique('endings (prioridade)', c.endings.map((x) => String(x.priority)))

  ref('openingItem', 'item', c.openingItem)
  ref('computer.owner', 'character', c.computer.owner)
  for (const i of c.items) {
    if (i.kind === 'email') for (const a of i.attachments) ref(i.id, 'item', a)
    if (i.kind === 'page') for (const l of i.links) ref(i.id, 'item', l.to)
    if (i.kind === 'chat') ref(i.id, 'character', i.contact)
  }
  for (const e of c.evidence) ref(e.id, 'item', e.source)
  for (const l of c.links) for (const p of l.pairs) for (const id of p) ref(l.id, 'evidence', id)
  for (const ev of c.events) {
    checkCondition(ev.id, ev.when, false)
    for (const fx of ev.effects) if (fx.item) ref(ev.id, 'item', fx.item)
  }
  for (const p of c.puzzles) {
    checkCondition(p.id, p.requires, false)
    const { rule } = p
    if (rule.type === 'order') {
      const items = rule.items.map((i) => i.id)
      unique(p.id, items)
      if ([...items].sort().join() !== [...rule.answer].sort().join()) out.push(`${p.id}: a resposta não usa exatamente os itens listados`)
      if (gradeAnswer(p, { type: 'order', order: items }).correct === items.length) out.push(`${p.id}: já começa resolvido`)
    } else if (rule.type === 'timeline') {
      const facts = rule.facts.map((f) => f.id)
      unique(p.id, facts)
      if (minutesOf(rule.from) >= minutesOf(rule.to)) out.push(`${p.id}: a linha termina antes de começar`)
      if (!rule.facts.some((f) => f.clock === 'errado')) out.push(`${p.id}: sem fato do relógio errado, o enigma já começa resolvido`)
      for (const f of rule.facts) {
        const where = `${p.id}/${f.id}`
        ref(where, 'evidence', f.evidence)
        const t = minutesOf(f.time)
        if (t < minutesOf(rule.from) || t > minutesOf(rule.to)) out.push(`${where}: hora fora da linha`)
        if (f.clock === 'calculado') checkCondition(where, f.when, false)
        if (f.clock === 'errado' && (minutesOf(f.recorded) - rule.offset - t) % 1440 !== 0) out.push(`${where}: a hora real não é a registrada corrigida em ${String(rule.offset)} minutos`)
      }
      for (const sp of rule.spans) {
        for (const id of [sp.from, sp.to]) if (!facts.includes(id)) out.push(`${p.id}: faixa "${sp.label}" cita fato inexistente "${id}"`)
        const a = rule.facts.find((f) => f.id === sp.from)
        const b = rule.facts.find((f) => f.id === sp.to)
        if (a && b && minutesOf(a.time) >= minutesOf(b.time)) out.push(`${p.id}: faixa "${sp.label}" termina antes de começar`)
      }
    } else {
      unique(p.id, rule.fields.map((f) => f.id))
      for (const f of rule.fields) if (f.input === 'select' && !f.options.some((o) => o.id === f.answer)) out.push(`${p.id}/${f.id}: resposta fora das opções`)
      // No Terminal não há lista para escolher: só resposta digitada.
      if (p.terminal !== undefined && rule.fields.some((f) => f.input === 'select')) out.push(`${p.id}: enigma do Terminal não pode ter campo de escolha`)
    }
  }
  for (const p of c.puzzles) if (p.terminal !== undefined && p.rule.type !== 'fields') out.push(`${p.id}: enigma do Terminal precisa de regra "fields"`)
  checkCondition('conclusion', c.conclusion.requires, false)
  for (const e of c.endings) {
    checkCondition(e.id, e.requires, true)
    for (const b of e.because) ref(e.id, 'evidence', b.evidence)
    // A linha do tempo conta a solução: não pode aparecer num desfecho errado ou incompleto.
    if (e.timeline.length > 0 && e.verdict !== 'resolvido') out.push(`${e.id}: linha do tempo só em desfecho resolvido`)
  }
  const lowest = [...c.endings].sort((a, b) => a.priority - b.priority)[0]
  if (lowest?.requires.type !== 'always') out.push('endings: o de menor prioridade deve ter condição "always"')
  if (out.length > 0) return out

  // Condições sem negação: se a exploração exaustiva alcança tudo, nenhuma ordem de jogo trava.
  const end = exploreAll(c)
  for (const e of c.evidence) if (!end.evidence.includes(e.id)) out.push(`pista inalcançável "${e.id}"`)
  for (const p of c.puzzles) if (!end.puzzles.includes(p.id)) out.push(`enigma inalcançável "${p.id}"`)
  for (const l of c.links) if (!end.links.includes(l.id)) out.push(`relação inalcançável "${l.id}"`)
  for (const ev of c.events) if (!end.events.includes(ev.id)) out.push(`evento inalcançável "${ev.id}"`)
  for (const i of c.items) if (!isAvailable(c, end, i.id)) out.push(`item nunca liberado "${i.id}"`)
  if (!holds(c.conclusion.requires, end)) out.push('conclusão inalcançável')
  const cited = sampleCitations(c)
  for (const e of c.endings) for (const l of leaves(e.requires)) if (l.type === 'proof') for (const id of l.of) if (!end.evidence.includes(id) && !end.links.includes(id)) out.push(`${e.id}: prova inalcançável "${id}"`)
  const reached = new Set(theories(c).flatMap((theory) => [{}, cited].map((ct) => resolveEnding(c, { ...end, theory, cited: ct }).id)))
  for (const e of c.endings) if (!reached.has(e.id)) out.push(`desfecho inalcançável "${e.id}"`)
  return out
}

export function parseCase(raw: unknown): CaseManifest {
  const manifest = CaseManifestSchema.parse(raw)
  const problems = findProblems(manifest)
  if (problems.length > 0) throw new Error(`Caso inválido:\n${problems.join('\n')}`)
  return manifest
}
