import { create } from 'zustand'
import { loadCase } from '../cases'
import { useDesktop, type AppId } from '../desktop/store'
import { createProgress, reduce } from '../engine/engine'
import { SettingsSchema, type Action, type Item, type Outcome, type Progress, type Settings } from '../engine/schema'
import { dbDelete, dbGet, dbSet } from '../persistence/db'
import { defaultSettings, makeSave, parseImport, parseSave, type LoadResult } from '../persistence/save'
import { tr } from '../ui/i18n'
import { play } from '../ui/sound'

export const gameCase = loadCase()

export interface Toast { id: number; text: string; tone: 'info' | 'bom' | 'ruim'; open?: (() => void) | undefined; item?: string | undefined; since?: number }

interface GameState {
  phase: 'carregando' | 'menu' | 'iniciando' | 'jogando'
  /** Caso novo: a inicialização aparece inteira. Ao continuar, ela é mais curta. */
  coldStart: boolean
  progress: Progress
  hasSave: boolean
  settings: Settings
  /** O jogo foi aberto em outra aba: esta para de salvar para não apagar o progresso de lá. */
  elsewhere: boolean
  /** Aviso persistente sobre saves e armazenamento. */
  notice: string | null
  toasts: Toast[]
  /** Respostas em edição, para não perder o que foi digitado ao trocar de aba. */
  drafts: Record<string, Record<string, string>>
  orders: Record<string, string[]>
  boot: () => Promise<void>
  newGame: () => void
  resumeGame: () => Promise<void>
  enterDesktop: () => void
  toMenu: () => void
  dispatch: (action: Action) => Outcome[]
  /** Soma tempo de jogo. Não é ação do motor: não mexe na história, só no resumo final. */
  tick: (seconds: number) => void
  setSettings: (patch: Partial<Settings>) => void
  importSave: (text: string) => LoadResult
  exportSave: () => string
  toast: (text: string, tone?: Toast['tone'], open?: () => void, item?: string) => void
  dismissToast: (id: number) => void
  dismissNotice: () => void
}

const saveErrors: Record<'corrupt' | 'newer' | 'other-case', string> = {
  corrupt: 'O progresso salvo está danificado e não pôde ser lido. Guardamos uma cópia neste navegador. Você pode começar um novo caso ou importar um arquivo de progresso.',
  newer: 'O progresso salvo é de uma versão mais nova do jogo. Atualize a página ou comece um novo caso.',
  'other-case': 'O progresso salvo é de outra versão deste caso e não pode ser usado aqui.',
}
export const saveErrorText = (reason: keyof typeof saveErrors) => tr(saveErrors[reason])

const appByKind: Record<Item['kind'], AppId> = { document: 'arquivos', image: 'arquivos', email: 'correio', chat: 'mensagens', page: 'navegador' }

export function openItem(id: string): void {
  const item = gameCase.items.find((i) => i.id === id)
  if (item) useDesktop.getState().open(appByKind[item.kind], id)
}

let toastId = 0
/**
 * No máximo três avisos na tela. Os que levam a algum lugar (mensagem ou arquivo novo, com "Abrir") esperam a vez;
 * os simples, como "Pista guardada", aparecem na hora e dão lugar ao mais novo depois de 2 s, para a fila não se encher de avisos velhos.
 */
const MAX_TOASTS = 3
const MIN_SHOWN = 2000
let waiting: Toast[] = []
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let writes: Promise<unknown> = Promise.resolve()

/** Uma aba avisa as outras quando começa a jogar; quem recebe o aviso para de salvar. */
const tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('lost-files')

export const useGame = create<GameState>()((set, get) => {
  /** Gravações em fila: a última sempre vence. */
  const persist = (job: () => Promise<void>) => {
    writes = writes.then(job).catch(() => {
      set({ notice: tr('Não foi possível salvar neste navegador. Continue jogando, mas exporte o progresso em Configurações antes de fechar a página.') })
    })
  }
  const saveNow = () => {
    if (get().elsewhere) return
    const save = makeSave(get().progress, get().settings)
    set({ hasSave: true })
    persist(() => dbSet('save', save))
  }

  const announce = (outcomes: Outcome[]) => {
    const { toast } = get()
    for (const o of outcomes) {
      if (o.type === 'evidence-collected') {
        play('pista')
        for (const id of o.ids) toast(tr('Pista guardada: {t}', { t: gameCase.evidence.find((e) => e.id === id)?.title ?? id }), 'bom')
      } else if (o.type === 'nothing-here') toast(tr('Você relê com calma. Nada aqui parece explicar o caso.'))
      else if (o.type === 'link-found') { play('relacao'); toast(tr('Relação descoberta: {t}', { t: gameCase.links.find((l) => l.id === o.id)?.title ?? '' }), 'bom') }
      else if (o.type === 'link-known') toast(tr('Você já descobriu essa relação.'))
      else if (o.type === 'link-none') { play('errado'); toast(tr('Essas duas pistas, juntas, não dizem nada novo.')) }
      else if (o.type === 'puzzle-solved') play('certo')
      else if (o.type === 'fact-placed') play('relacao')
      else if (o.type === 'fact-wrong') play('errado')
      else if (o.type === 'puzzle-wrong') play('errado')
      else if (o.type === 'event-fired') {
        for (const fx of gameCase.events.find((e) => e.id === o.id)?.effects ?? []) {
          if (fx.type !== 'notify') continue
          const { item } = fx
          play('aviso')
          toast(fx.text, 'info', item ? () => { openItem(item) } : undefined, item)
        }
      }
    }
  }

  const enter = (progress: Progress, coldStart = false) => {
    useDesktop.getState().reset()
    // A máquina só inicia para quem vem do menu; reiniciar ou importar durante o jogo não a desliga.
    waiting = []
    set({ progress, coldStart, phase: get().phase === 'jogando' ? 'jogando' : 'iniciando', elsewhere: false, toasts: [], drafts: {}, orders: {} })
    tabs?.postMessage('jogando')
  }

  /** Põe um aviso na tela; o tempo dele só começa a contar agora. */
  const display = (t: Toast) => {
    set((s) => ({ toasts: [...s.toasts, { ...t, since: Date.now() }] }))
    timers.set(t.id, setTimeout(() => { get().dismissToast(t.id) }, t.open ? 12000 : 6000))
  }
  /** Tira da tela sem disparar a fila (quem chama decide o que entra no lugar). */
  const remove = (id: number) => {
    clearTimeout(timers.get(id))
    timers.delete(id)
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  }
  /** Mostra os que esperam enquanto houver lugar. */
  const showWaiting = () => {
    while (get().toasts.length < MAX_TOASTS) {
      const next = waiting.shift()
      if (!next) return
      display(next)
    }
  }

  if (tabs) tabs.onmessage = () => { set(get().phase === 'jogando' || get().phase === 'iniciando' ? { elsewhere: true } : { hasSave: true }) }

  return {
    elsewhere: false, phase: 'carregando', coldStart: false, progress: createProgress(gameCase), hasSave: false, settings: defaultSettings,
    notice: null, toasts: [], drafts: {}, orders: {},

    boot: async () => {
      try {
        const settings = SettingsSchema.safeParse(await dbGet('settings'))
        if (settings.success) set({ settings: settings.data })
        const raw = await dbGet('save')
        if (raw !== undefined) {
          const loaded = parseSave(raw, gameCase)
          if (loaded.ok) set({ progress: loaded.save.progress, hasSave: true })
          else {
            set({ notice: saveErrorText(loaded.reason) })
            await dbSet('save-danificado', raw)
            // Um save de versão mais nova continua no lugar: outra versão do jogo ainda pode lê-lo.
            if (loaded.reason === 'corrupt') await dbDelete('save')
          }
        }
      } catch {
        set({ notice: tr('Este navegador não permite salvar dados (talvez por navegação privada). Dá para jogar, mas o progresso só fica guardado se você exportar em Configurações.') })
      }
      set({ phase: 'menu' })
    },

    newGame: () => {
      enter(createProgress(gameCase), true)
      saveNow()
      openItem(gameCase.openingItem)
    },
    resumeGame: async () => {
      // Relê o save: outra aba pode ter avançado desde que esta carregou.
      let { progress } = get()
      try {
        const loaded = parseSave(await dbGet('save'), gameCase)
        if (loaded.ok) progress = loaded.save.progress
      } catch { /* sem armazenamento: segue com o que está na memória */ }
      enter(progress)
    },
    enterDesktop: () => { if (get().phase === 'iniciando') set({ phase: 'jogando' }) },
    toMenu: () => { waiting = []; set({ phase: 'menu', toasts: [] }) },

    dispatch: (action) => {
      const { progress } = get()
      const { state, outcomes } = reduce(gameCase, progress, action)
      if (state !== progress) {
        set({ progress: state })
        saveNow()
      }
      announce(outcomes)
      if (progress.evidence.length < 2 && state.evidence.length >= 2) {
        get().toast(tr('Você já tem duas pistas. No Painel, dá para relacionar pares e descobrir algo novo.'), 'info', () => { useDesktop.getState().open('painel', 'pistas') })
      }
      return outcomes
    },

    tick: (seconds) => {
      if (get().phase !== 'jogando' || get().progress.ending !== null) return
      set((s) => ({ progress: { ...s.progress, playSeconds: s.progress.playSeconds + seconds } }))
      saveNow()
    },

    setSettings: (patch) => {
      const settings = { ...get().settings, ...patch }
      set({ settings })
      persist(() => dbSet('settings', settings))
    },

    importSave: (text) => {
      const loaded = parseImport(text, gameCase)
      if (loaded.ok) {
        get().setSettings(loaded.save.settings)
        enter(loaded.save.progress)
        saveNow()
      }
      return loaded
    },
    exportSave: () => JSON.stringify(makeSave(get().progress, get().settings), null, 2),

    toast: (text, tone = 'info', open, item) => {
      const next: Toast = { id: ++toastId, text, tone, open, item }
      const shown = get().toasts
      if (shown.length < MAX_TOASTS) { waiting = [...waiting, next].slice(-MAX_TOASTS); showWaiting(); return }
      // Tela cheia. Um aviso simples que já ficou 2 s na tela dá lugar a qualquer um.
      const plain = shown.find((t) => !t.open && Date.now() - (t.since ?? 0) >= MIN_SHOWN)
      if (plain) { remove(plain.id); display(next); return }
      // Mensagem nova espera a vez; o que passar da fila continua não lido no aplicativo.
      if (open) { waiting = [...waiting, next].slice(-MAX_TOASTS); return }
      // Aviso simples aparece já: a mensagem mais antiga volta para o começo da fila, ou sai o simples mais antigo.
      const first = shown.find((t) => t.open) ?? shown[0]
      if (first) { remove(first.id); if (first.open) waiting = [first, ...waiting] }
      display(next)
    },
    dismissToast: (id) => {
      waiting = waiting.filter((t) => t.id !== id)
      remove(id)
      showWaiting()
    },
    dismissNotice: () => { set({ notice: null }) },
  }
})
