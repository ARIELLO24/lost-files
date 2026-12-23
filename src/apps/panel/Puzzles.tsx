import { useState, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../../app/store'
import { useDesktop } from '../../desktop/store'
import { holds } from '../../engine/engine'
import type { Answer, Puzzle } from '../../engine/schema'
import { Button, Empty, Row, Split } from '../../ui/controls'
import { tr } from '../../ui/i18n'
import { Icon } from '../../ui/Icon'
import appCss from '../apps.module.css'
import css from './panel.module.css'

/** A contagem de acertos é uma ajuda: só aparece para quem já pediu duas dicas, para não premiar tentativa e erro. */
const COUNT_FROM_HINT = 2

export function Puzzles() {
  const progress = useGame((s) => s.progress)
  const [selected, setSelected] = useState<string | null>(null)
  const puzzle = gameCase.puzzles.find((p) => p.id === selected)
  const stateOf = (p: Puzzle) => (progress.puzzles.includes(p.id) ? 'resolvido' : holds(p.requires, progress) ? 'aberto' : 'faltam pistas')

  const list = gameCase.puzzles.map((p) => {
    const st = stateOf(p)
    return <Row key={p.id} current={p.id === selected} title={p.title} sub={tr(st)} icon={<Icon name={st === 'resolvido' ? 'certo' : st === 'aberto' ? 'painel' : 'cadeado'} />} onClick={() => { setSelected(p.id) }} />
  })
  let detail = <Empty>{tr('Escolha um enigma. A ordem é livre.')}</Empty>
  if (puzzle) {
    const st = stateOf(puzzle)
    detail = (
      <article className={css.puzzle}>
        <h3>{puzzle.title}</h3>
        <p>{puzzle.question}</p>
        {st === 'resolvido' && <p className={css.reward}>{puzzle.reward}</p>}
        {st === 'faltam pistas' && <p className={css.muted}>{puzzle.requiresNote}</p>}
        {puzzle.terminal !== undefined
          ? st === 'aberto' && <TerminalHint puzzle={puzzle} command={puzzle.terminal} />
          : puzzle.rule.type === 'timeline'
          ? st !== 'faltam pistas' && <div><Button primary={st === 'aberto'} onClick={() => { useDesktop.getState().setTarget('painel', 'linha') }}>{tr('Abrir a linha do tempo')}</Button></div>
          : st === 'aberto' && <Solver key={puzzle.id} puzzle={puzzle} />}
      </article>
    )
  }
  return <Split listLabel={tr('Enigmas')} list={list} detail={detail} open={!!puzzle} onBack={() => { setSelected(null) }} />
}

function Solver({ puzzle }: { puzzle: Puzzle }) {
  const { rule } = puzzle
  const { dispatch } = useGame.getState()
  const used = useGame((s) => s.progress.hints[puzzle.id] ?? 0)
  const values = useGame((s) => s.drafts[puzzle.id]) ?? {}
  const savedOrder = useGame((s) => s.orders[puzzle.id])
  const [feedback, setFeedback] = useState('')
  const order = savedOrder ?? (rule.type === 'order' ? rule.items.map((i) => i.id) : [])

  const setValue = (field: string, v: string) => {
    setFeedback('')
    useGame.setState((s) => ({ drafts: { ...s.drafts, [puzzle.id]: { ...s.drafts[puzzle.id], [field]: v } } }))
  }
  const swap = (i: number, d: number) => {
    const next = [...order]
    const a = next[i]
    const b = next[i + d]
    if (a === undefined || b === undefined) return
    next[i] = b
    next[i + d] = a
    setFeedback('')
    useGame.setState((s) => ({ orders: { ...s.orders, [puzzle.id]: next } }))
  }
  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    if (rule.type === 'fields' && rule.fields.some((f) => !values[f.id]?.trim())) { setFeedback(tr('Preencha todos os campos antes de conferir.')); return }
    const answer: Answer = rule.type === 'order' ? { type: 'order', order } : { type: 'fields', values }
    for (const o of dispatch({ type: 'solve', puzzle: puzzle.id, answer })) {
      if (o.type === 'puzzle-wrong') setFeedback(used < COUNT_FROM_HINT ? puzzle.wrongText : `${puzzle.wrongText} ${tr('Certos até aqui: {c} de {t}.', { c: o.correct, t: o.total })}`)
    }
  }
  return (
    <>
      <form className={css.fields} onSubmit={submit}>
        {rule.type === 'fields' && rule.fields.map((f) => (
          <label key={f.id}><span>{f.label}</span>
            {f.input === 'number'
              ? <input className={appCss.input} inputMode="numeric" autoComplete="off" maxLength={6} value={values[f.id] ?? ''} onChange={(e) => { setValue(f.id, e.target.value) }} />
              : f.input === 'text'
              ? <input className={appCss.input} autoComplete="off" maxLength={60} value={values[f.id] ?? ''} onChange={(e) => { setValue(f.id, e.target.value) }} />
              : <select className={appCss.input} value={values[f.id] ?? ''} onChange={(e) => { setValue(f.id, e.target.value) }}>
                  <option value="">{tr('Escolha...')}</option>
                  {f.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>}
          </label>
        ))}
        {rule.type === 'order' && (
          <ol className={css.order}>
            {order.map((id, i) => {
              const label = rule.items.find((x) => x.id === id)?.label ?? id
              return (
                <li key={id}><span>{label}</span>
                  <Button aria-label={tr('Subir: {l}', { l: label })} aria-disabled={i === 0} onClick={() => { swap(i, -1) }}><Icon name="subir" size={14} /></Button>
                  <Button aria-label={tr('Descer: {l}', { l: label })} aria-disabled={i === order.length - 1} onClick={() => { swap(i, 1) }}><Icon name="descer" size={14} /></Button>
                </li>
              )
            })}
          </ol>
        )}
        <p role="alert" className={css.wrong}>{feedback}</p>
        <div><Button primary type="submit">{tr('Conferir')}</Button></div>
      </form>
      <Hints puzzle={puzzle} />
    </>
  )
}

/** Enigma que se resolve no Terminal: o Painel mostra o comando, o atalho para o Terminal e as dicas. */
function TerminalHint({ puzzle, command }: { puzzle: Puzzle; command: string }) {
  return (
    <>
      <p>{tr('Resolva no Terminal. Digite:')} <code className={css.cmd}>desproteger {command}</code></p>
      <div><Button primary onClick={() => { useDesktop.getState().open('terminal') }}>{tr('Abrir o Terminal')}</Button></div>
      <Hints puzzle={puzzle} />
    </>
  )
}

export function Hints({ puzzle }: { puzzle: Puzzle }) {
  const used = useGame((s) => s.progress.hints[puzzle.id] ?? 0)
  const { dispatch } = useGame.getState()
  return (
    <section className={css.hints}>
      {used > 0 && <ol>{puzzle.hints.slice(0, used).map((h) => <li key={h}>{h}</li>)}</ol>}
      {used < puzzle.hints.length
        ? <Button onClick={() => { dispatch({ type: 'hint', puzzle: puzzle.id }) }}>{used === 0 ? tr('Pedir uma dica') : tr('Outra dica ({n} de 3)', { n: used + 1 })}</Button>
        : <p className={css.muted}>{tr('Você já viu todas as dicas deste enigma.')}</p>}
    </section>
  )
}
