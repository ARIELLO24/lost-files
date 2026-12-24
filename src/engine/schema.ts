import { z } from 'zod'

// Sem geração de código em tempo de execução: compatível com uma CSP sem 'unsafe-eval'.
z.config({ jitless: true })

/** Contratos de dados. Os casos são JSON puro: nenhum código vem do conteúdo. */

const Id = z.string().regex(/^[a-z0-9-]+$/, 'IDs usam minúsculas, números e hífen')

/** Condições sem negação: o progresso só cresce, então nada que foi liberado volta a fechar. */
export type Condition =
  | { type: 'always' }
  | { type: 'evidence'; id: string }
  | { type: 'puzzle'; id: string }
  | { type: 'link'; id: string }
  /** O progresso chegou a `at` passos (pistas + relações + 3 por enigma), a mesma conta do relógio fictício. */
  | { type: 'progress'; at: number }
  | { type: 'theory'; field: string; option: string }
  /** A prova citada para uma pergunta da conclusão está entre as aceitas (pistas ou relações). */
  | { type: 'proof'; field: string; of: string[] }
  | { type: 'all'; of: Condition[] }
  | { type: 'any'; of: Condition[] }

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('always') }),
    z.strictObject({ type: z.literal('evidence'), id: Id }),
    z.strictObject({ type: z.literal('puzzle'), id: Id }),
    z.strictObject({ type: z.literal('link'), id: Id }),
    z.strictObject({ type: z.literal('progress'), at: z.number().int().positive() }),
    z.strictObject({ type: z.literal('theory'), field: Id, option: Id }),
    z.strictObject({ type: z.literal('proof'), field: Id, of: z.array(Id).min(1) }),
    z.strictObject({ type: z.literal('all'), of: z.array(ConditionSchema).min(1) }),
    z.strictObject({ type: z.literal('any'), of: z.array(ConditionSchema).min(1) }),
  ]),
)

const Body = z.array(z.string())
/** Hora no formato HH:MM, de 00:00 a 23:59. */
export const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const itemBase = {
  id: Id,
  /** Se presente, o item aparece trancado (com este aviso) antes de ser liberado; senão, fica oculto. */
  lockedNote: z.string().optional(),
}

export const ItemSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...itemBase, kind: z.literal('document'), folder: z.string(), name: z.string(), modified: z.string(), mono: z.boolean().default(false), body: Body }),
  z.strictObject({ ...itemBase, kind: z.literal('image'), folder: z.string(), name: z.string(), modified: z.string(), asset: Id, alt: z.string().min(20), body: Body }),
  z.strictObject({ ...itemBase, kind: z.literal('email'), box: z.enum(['entrada', 'enviados', 'lixeira']), from: z.string(), to: z.string(), subject: z.string(), date: z.string(), body: Body, attachments: z.array(Id).default([]) }),
  z.strictObject({ ...itemBase, kind: z.literal('chat'), contact: Id, messages: z.array(z.strictObject({ from: z.enum(['contato', 'voce']), time: z.string(), text: z.string() })).min(1) }),
  z.strictObject({ ...itemBase, kind: z.literal('page'), url: z.string(), title: z.string(), site: z.string().optional(), author: z.string().optional(), favorite: z.boolean().default(false), mono: z.boolean().default(false), body: Body, links: z.array(z.strictObject({ label: z.string(), to: Id })).default([]) }),
])

export const EvidenceSchema = z.strictObject({ id: Id, source: Id, title: z.string(), text: z.string(), tags: z.array(z.string()) })

export const LinkSchema = z.strictObject({ id: Id, title: z.string(), text: z.string(), pairs: z.array(z.tuple([Id, Id])).min(1) })

const Option = z.strictObject({ id: Id, label: z.string() })

export const PuzzleRuleSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('fields'),
    fields: z.array(z.discriminatedUnion('input', [
      z.strictObject({ input: z.literal('select'), id: Id, label: z.string(), options: z.array(Option).min(2), answer: Id }),
      z.strictObject({ input: z.literal('number'), id: Id, label: z.string(), answer: z.number().int() }),
      /** Resposta digitada. Compara sem maiúsculas, acentos, pontuação nem artigo inicial; `answers` lista as formas aceitas. */
      z.strictObject({ input: z.literal('text'), id: Id, label: z.string(), answers: z.array(z.string().min(1)).min(1) }),
    ])).min(1),
  }),
  z.strictObject({ type: z.literal('order'), items: z.array(Option).min(3), answer: z.array(Id) }),
  /**
   * Linha do tempo montável. Fatos com hora certa entram sozinhos; os carimbados pelo relógio errado
   * ficam soltos até o jogador digitar a hora real; os calculados entram quando a condição `when` vale.
   * O enigma se resolve quando todos os fatos do relógio errado estão no lugar.
   */
  z.strictObject({
    type: z.literal('timeline'),
    /** Quantos minutos o relógio errado está adiantado (negativo se atrasado). */
    offset: z.number().int(),
    from: Time,
    to: Time,
    facts: z.array(z.discriminatedUnion('clock', [
      z.strictObject({ id: Id, label: z.string(), evidence: Id, clock: z.literal('certo'), time: Time }),
      z.strictObject({ id: Id, label: z.string(), evidence: Id, clock: z.literal('errado'), recorded: Time, time: Time }),
      z.strictObject({ id: Id, label: z.string(), evidence: Id, clock: z.literal('calculado'), when: ConditionSchema, time: Time }),
    ])).min(2),
    /** Faixas desenhadas ao lado da linha entre dois fatos, quando os dois já estão nela. */
    spans: z.array(z.strictObject({ label: z.string(), from: Id, to: Id })).default([]),
  }),
])

export const PuzzleSchema = z.strictObject({
  id: Id,
  title: z.string(),
  question: z.string(),
  requires: ConditionSchema,
  requiresNote: z.string(),
  rule: PuzzleRuleSchema,
  wrongText: z.string(),
  hints: z.array(z.string()).length(3),
  reward: z.string(),
  /** Se presente, o enigma se resolve no Terminal com `desproteger <terminal>`; o Painel só mostra a pergunta e as dicas. */
  terminal: z.string().regex(/^[a-z0-9_-]+$/).optional(),
})

export const EffectSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('unlock'), item: Id }),
  z.strictObject({ type: z.literal('notify'), text: z.string(), item: Id.optional() }),
])

export const NarrativeEventSchema = z.strictObject({ id: Id, when: ConditionSchema, effects: z.array(EffectSchema).min(1) })

export const EndingSchema = z.strictObject({
  id: Id,
  title: z.string(),
  verdict: z.enum(['incompleto', 'equivocado', 'resolvido']),
  priority: z.number().int(),
  requires: ConditionSchema,
  text: Body,
  because: z.array(z.strictObject({ evidence: Id, text: z.string() })),
  /** O que aconteceu de fato, hora a hora. Só aparece em desfechos com o caso resolvido. */
  timeline: z.array(z.strictObject({ time: z.string(), text: z.string() })).default([]),
})

export const CaseManifestSchema = z.strictObject({
  id: Id,
  version: z.number().int().positive(),
  title: z.string(),
  tagline: z.string(),
  intro: Body,
  clock: z.strictObject({ date: z.string(), start: z.string().regex(/^\d\d:\d\d$/), minutesPerStep: z.number().int().positive() }),
  /** Aparece quando o computador inicia. */
  computer: z.strictObject({ user: z.string(), place: z.string(), owner: Id }),
  openingItem: Id,
  characters: z.array(z.strictObject({ id: Id, name: z.string(), role: z.string(), portrait: Id })),
  items: z.array(ItemSchema),
  evidence: z.array(EvidenceSchema),
  links: z.array(LinkSchema),
  puzzles: z.array(PuzzleSchema),
  events: z.array(NarrativeEventSchema),
  /** Quando as perguntas da conclusão aparecem e o que dizer antes disso. */
  conclusion: z.strictObject({ requires: ConditionSchema, note: z.string() }),
  theory: z.array(z.strictObject({ id: Id, label: z.string(), options: z.array(Option).min(2) })),
  endings: z.array(EndingSchema).min(3),
})

export type CaseManifest = z.infer<typeof CaseManifestSchema>
export type Item = z.infer<typeof ItemSchema>
export type ItemOf<K extends Item['kind']> = Extract<Item, { kind: K }>
export type Evidence = z.infer<typeof EvidenceSchema>
export type Link = z.infer<typeof LinkSchema>
export type Puzzle = z.infer<typeof PuzzleSchema>
export type Ending = z.infer<typeof EndingSchema>
export type TimelineRule = Extract<Puzzle['rule'], { type: 'timeline' }>
export type Fact = TimelineRule['facts'][number]

export const ProgressSchema = z.strictObject({
  caseId: Id,
  caseVersion: z.number().int().positive(),
  evidence: z.array(Id),
  puzzles: z.array(Id),
  links: z.array(Id),
  events: z.array(Id),
  read: z.array(Id),
  hints: z.record(Id, z.number().int().min(0).max(3)),
  theory: z.record(Id, Id),
  /** Prova citada para cada pergunta da conclusão: id de uma pista guardada ou de uma relação descoberta. */
  cited: z.record(Id, Id).default({}),
  ending: Id.nullable(),
  endingsSeen: z.array(Id),
  /** Fatos da linha do tempo já postos no lugar pelo jogador (id do fato → hora real). */
  placed: z.record(Id, Time).default({}),
  /** Tempo de jogo em segundos (só com a janela à vista). Saves antigos começam do zero. */
  playSeconds: z.number().int().min(0).default(0),
  /** Segundos de jogo em que cada enigma foi resolvido. Enigmas resolvidos antes deste campo não aparecem. */
  solvedAt: z.record(Id, z.number().int().min(0)).default({}),
  /** Tentativas erradas de cada enigma (na linha do tempo, cada hora errada conta uma). */
  misses: z.record(Id, z.number().int().min(0).max(9999)).default({}),
  /** Segundos de jogo em que cada desfecho foi visto pela primeira vez. */
  endedAt: z.record(Id, z.number().int().min(0)).default({}),
})
export type Progress = z.infer<typeof ProgressSchema>

export const SettingsSchema = z.strictObject({
  effectsVolume: z.number().min(0).max(1),
  ambientVolume: z.number().min(0).max(1),
  textScale: z.number().min(0.9).max(1.5),
  reduceMotion: z.boolean(),
  locale: z.enum(['pt-BR']),
})
export type Settings = z.infer<typeof SettingsSchema>

export type Answer =
  | { type: 'fields'; values: Record<string, string> }
  | { type: 'order'; order: string[] }
  | { type: 'times'; values: Record<string, string> }

export type Action =
  | { type: 'read'; item: string }
  | { type: 'collect'; item: string }
  | { type: 'link'; a: string; b: string }
  | { type: 'solve'; puzzle: string; answer: Answer }
  | { type: 'hint'; puzzle: string }
  | { type: 'place'; puzzle: string; fact: string; time: string }
  | { type: 'theorize'; field: string; option: string | null }
  | { type: 'cite'; field: string; ref: string | null }
  | { type: 'conclude' }
  | { type: 'resume' }

export type Outcome =
  | { type: 'evidence-collected'; ids: string[] }
  | { type: 'nothing-here' }
  | { type: 'already-collected' }
  | { type: 'link-found'; id: string }
  | { type: 'link-known'; id: string }
  | { type: 'link-none' }
  | { type: 'puzzle-solved'; id: string }
  | { type: 'puzzle-wrong'; id: string; correct: number; total: number }
  | { type: 'hint-shown'; id: string }
  | { type: 'fact-placed'; id: string }
  | { type: 'fact-wrong'; id: string }
  | { type: 'event-fired'; id: string }
  | { type: 'ending'; id: string }
  | { type: 'rejected'; reason: 'unavailable' | 'requirements' | 'invalid' }
