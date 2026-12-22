import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../../app/store'
import { tr } from '../../ui/i18n'
import css from '../apps.module.css'
import { Portrait } from '../Portrait'
import { runCommand } from './interpreter'

interface Line { text: string; cmd?: boolean }

export function Terminal() {
  const owner = gameCase.characters.find((c) => c.id === gameCase.computer.owner)?.name ?? gameCase.computer.user
  const { dispatch } = useGame.getState()
  const [lines, setLines] = useState<Line[]>([{ text: 'Órbita. Terminal da estação.' }, { text: 'Digite ajuda para ver os comandos.' }])
  const [past, setPast] = useState<string[]>([])
  const [cursor, setCursor] = useState(0)
  const [value, setValue] = useState('')
  const out = useRef<HTMLDivElement>(null)

  useEffect(() => { out.current?.scrollTo({ top: out.current.scrollHeight }) }, [lines])

  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    const result = runCommand(value, gameCase, useGame.getState().progress)
    if (result.action) dispatch(result.action)
    setLines(result.clear ? [] : [...lines, { text: `> ${value}`, cmd: true }, ...result.lines.map((text) => ({ text }))].slice(-300))
    if (value.trim()) { setPast([...past, value]); setCursor(past.length + 1) }
    setValue('')
  }
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (d === 0 || past.length === 0) return
    e.preventDefault()
    const next = Math.max(0, Math.min(past.length, cursor + d))
    setCursor(next)
    setValue(past[next] ?? '')
  }
  return (
    <div className={css.term}>
      {/* De quem é a sessão: a conta do dono do computador. */}
      <p className={css.session}><Portrait size={22} />{tr('Sessão de {nome}', { nome: owner })} · {gameCase.computer.place}</p>
      <div ref={out} className={css.out} role="log" tabIndex={0} aria-label={tr('Saída do terminal')}>
        {lines.map((l, i) => <p key={i} className={l.cmd ? css.cmd : ''}>{l.text}</p>)}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="term-in">{tr('comando')} &gt;</label>
        <input id="term-in" value={value} maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => { setValue(e.target.value) }} onKeyDown={onKey} />
      </form>
    </div>
  )
}
