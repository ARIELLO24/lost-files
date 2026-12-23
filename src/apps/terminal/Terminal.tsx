import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../../app/store'
import { tr } from '../../ui/i18n'
import css from '../apps.module.css'
import { Portrait } from '../Portrait'
import { answer, askPrompt, complete, runCommand, type Asking } from './interpreter'

type Tone = 'cmd' | 'erro' | 'ok' | 'info'
interface Line { text: string; tone?: Tone | undefined; prompt?: string }

const BANNER: Line[] = [
  { text: 'Órbita Shell 2.4 · terminal da estação', tone: 'info' },
  { text: 'Acesso remoto autorizado. Comandos fictícios: nada aqui roda no seu computador.' },
  { text: 'Digite ajuda para ver os comandos.' },
  { text: '' },
]

export function Terminal() {
  const ownerId = gameCase.computer.owner
  const owner = gameCase.characters.find((c) => c.id === ownerId)?.name ?? gameCase.computer.user
  const shell = `${ownerId}@estacao:~$`
  const { dispatch } = useGame.getState()
  const [lines, setLines] = useState<Line[]>(BANNER)
  const [past, setPast] = useState<string[]>([])
  const [cursor, setCursor] = useState(0)
  const [value, setValue] = useState('')
  /** Perguntas de um registro protegido em andamento; enquanto houver, a linha recebe respostas, não comandos. */
  const [asking, setAsking] = useState<Asking | null>(null)
  const prompt = asking ? askPrompt(gameCase, asking) : shell
  const out = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }) }, [lines])

  const print = (more: Line[]) => { setLines((l) => [...l, ...more].slice(-300)) }
  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    const { progress } = useGame.getState()
    const result = asking ? answer(value, gameCase, progress, asking) : runCommand(value, gameCase, progress)
    if (result.action) dispatch(result.action)
    if (result.clear) setLines([])
    else print([{ text: value, tone: 'cmd', prompt }, ...result.lines.map((text) => ({ text, tone: result.tone }))])
    // Respostas não entram no histórico das setas: só comandos.
    if (value.trim() && !asking) { setPast([...past, value]); setCursor(past.length + 1) }
    if (result.asking !== undefined) setAsking(result.asking)
    setValue('')
  }
  const onKey = (e: KeyboardEvent) => {
    // Tab só completa quando há algo escrito; com a linha vazia, segue movendo o foco.
    if (e.key === 'Tab' && !e.shiftKey && value.trim() && !asking) {
      e.preventDefault()
      const done = complete(value, gameCase, useGame.getState().progress)
      setValue(done.value)
      if (done.options.length > 0) print([{ text: value, tone: 'cmd' }, { text: done.options.join('   ') }])
      return
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); setLines([]); return }
    if (e.ctrlKey && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) {
      e.preventDefault()
      print([{ text: `${value}^C`, tone: 'cmd', prompt }, ...(asking ? [{ text: tr('Cancelado. O registro continua protegido.') }] : [])])
      setAsking(null)
      setValue('')
      return
    }
    const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (d === 0 || past.length === 0) return
    e.preventDefault()
    const next = Math.max(0, Math.min(past.length, cursor + d))
    setCursor(next)
    setValue(past[next] ?? '')
  }
  // Clicar na tela põe o cursor na linha de comando, sem atrapalhar quem seleciona texto.
  const focusInput = () => { if (!window.getSelection()?.toString()) input.current?.focus() }

  return (
    <div className={css.term}>
      {/* De quem é a sessão: a conta do dono do computador. */}
      <p className={css.session}><Portrait size={22} />{tr('Sessão de {nome}', { nome: owner })} · {gameCase.computer.place}</p>
      <div ref={out} className={css.out} onClick={focusInput}>
        <div role="log" aria-label={tr('Saída do terminal')}>
          {lines.map((l, i) => (
            <p key={i} className={l.tone ? css[l.tone] : ''}>
              {l.tone === 'cmd' && <span className={css.prompt} aria-hidden="true">{l.prompt ?? shell} </span>}{l.text}
            </p>
          ))}
        </div>
        <form className={css.line} onSubmit={submit}>
          <span className={css.prompt} aria-hidden="true">{prompt}</span>
          <input ref={input} aria-label={asking ? tr('resposta') : tr('comando')} value={value} maxLength={200} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            onChange={(e) => { setValue(e.target.value) }} onKeyDown={onKey} />
        </form>
      </div>
    </div>
  )
}
