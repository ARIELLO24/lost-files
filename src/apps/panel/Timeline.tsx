import { useState, type CSSProperties, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../../app/store'
import { useDesktop } from '../../desktop/store'
import { factState, holds, minutesOf } from '../../engine/engine'
import type { Fact, Puzzle, TimelineRule } from '../../engine/schema'
import { Button } from '../../ui/controls'
import { tr } from '../../ui/i18n'
import appCss from '../apps.module.css'
import css from './panel.module.css'
import { Hints } from './Puzzles'

type TimelinePuzzle = Puzzle & { rule: TimelineRule }
const puzzle = gameCase.puzzles.find((p): p is TimelinePuzzle => p.rule.type === 'timeline')

/** Aceita 20:15, 20h15, 2015 ou 8:56. Devolve HH:MM ou null. */
export function toTime(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 3 || digits.length > 4) return null
  const hhmm = digits.padStart(4, '0')
  const h = Number(hhmm.slice(0, 2))
  const m = Number(hhmm.slice(2))
  return h < 24 && m < 60 ? `${hhmm.slice(0, 2)}:${hhmm.slice(2)}` : null
}

const sourceOf = (f: Fact) => gameCase.evidence.find((e) => e.id === f.evidence)?.title ?? ''

export function Timeline() {
  const progress = useGame((s) => s.progress)
  if (!puzzle) return null
  const solved = progress.puzzles.includes(puzzle.id)
  if (!holds(puzzle.requires, progress)) {
    return (
      <div className={css.timeline}>
        <div className={css.puzzle}>
          <h3>{puzzle.title}</h3>
          <p>{puzzle.requiresNote}</p>
          <div><Button onClick={() => { useDesktop.getState().setTarget('painel', 'enigmas') }}>{tr('Ver enigmas')}</Button></div>
        </div>
      </div>
    )
  }
  const { rule } = puzzle
  const on = rule.facts.filter((f) => factState(puzzle.id, progress, f) === 'no-lugar').sort((a, b) => minutesOf(a.time) - minutesOf(b.time))
  const loose = rule.facts.filter((f) => factState(puzzle.id, progress, f) === 'solto')
  const onIds = new Set(on.map((f) => f.id))
  const spans = rule.spans.flatMap((sp) => {
    const a = rule.facts.find((f) => f.id === sp.from)
    const b = rule.facts.find((f) => f.id === sp.to)
    return a && b && onIds.has(a.id) && onIds.has(b.id) ? [{ label: sp.label, from: minutesOf(a.time), to: minutesOf(b.time) }] : []
  })

  return (
    <div className={css.timeline} tabIndex={0} role="region" aria-label={tr('Linha do tempo')}>
      <div className={css.puzzle}>
        <h3>{puzzle.title}</h3>
        <p>{puzzle.question}</p>
        {solved && <p id="linha-pronta" tabIndex={-1} className={css.reward}>{puzzle.reward}</p>}
      </div>
      <div className={css.lineCols}>
        {loose.length > 0 && (
          <section className={css.tray} aria-labelledby="soltos">
            <h4 id="soltos">{tr('Cartões soltos ({n})', { n: loose.length })}</h4>
            {loose.map((f) => f.clock === 'errado' && <LooseCard key={f.id} fact={f} next={loose.find((x) => x.id !== f.id)?.id} />)}
          </section>
        )}
        <section aria-labelledby="na-linha">
          <h4 id="na-linha">{tr('14 de agosto, hora certa')}</h4>
          {spans.length > 0 && (
            <ul className={css.legend}>{spans.map((sp) => <li key={sp.label}><span aria-hidden="true" />{sp.label}</li>)}</ul>
          )}
          <ol className={css.line} style={{ '--spans': spans.length } as CSSProperties}>
            {on.map((f, i) => {
              const t = minutesOf(f.time)
              const prev = on[i - 1]
              const gap = prev ? t - minutesOf(prev.time) : 0
              const inside = spans.filter((sp) => t >= sp.from && t <= sp.to)
              return (
                <li key={f.id} style={{ '--gap': gap } as CSSProperties}>
                  <time>{f.time}</time>
                  {spans.map((sp) => (
                    <span key={sp.label} aria-hidden="true" className={css.rail} data-on={t >= sp.from && t <= sp.to} data-start={t === sp.from} data-end={t === sp.to} />
                  ))}
                  <span className={css.fact}>
                    {f.label}
                    {inside.length > 0 && <span className="sr"> ({inside.map((sp) => sp.label).join(', ')})</span>}
                    <small>{sourceOf(f)} · {f.clock === 'certo' ? tr('hora certa') : f.clock === 'errado' ? tr('carimbo {r} corrigido', { r: f.recorded }) : tr('calculado')}</small>
                  </span>
                </li>
              )
            })}
          </ol>
          <p className={css.muted}>{tr('Outros acontecimentos podem entrar na linha conforme você marca pistas e resolve enigmas.')}</p>
        </section>
      </div>
      {!solved && <div className={css.lineHints}><Hints puzzle={puzzle} /></div>}
    </div>
  )
}

function LooseCard({ fact, next }: { fact: Extract<Fact, { clock: 'errado' }>; next: string | undefined }) {
  const value = useGame((s) => s.drafts[puzzle?.id ?? '']?.[fact.id]) ?? ''
  const [feedback, setFeedback] = useState('')
  if (!puzzle) return null
  const id = puzzle.id
  const field = `hora-${fact.id}`

  const setValue = (v: string) => {
    setFeedback('')
    useGame.setState((s) => ({ drafts: { ...s.drafts, [id]: { ...s.drafts[id], [fact.id]: v } } }))
  }
  const submit = (e: SyntheticEvent) => {
    e.preventDefault()
    const time = toTime(value)
    if (!time) { setFeedback(tr('Digite a hora assim: 20:15.')); return }
    for (const o of useGame.getState().dispatch({ type: 'place', puzzle: id, fact: fact.id, time })) {
      if (o.type === 'fact-wrong') setFeedback(puzzle.wrongText)
      if (o.type === 'fact-placed') {
        // O cartão sai da bandeja: o foco vai para o próximo solto ou para o resultado.
        requestAnimationFrame(() => { document.getElementById(next ? `hora-${next}` : 'linha-pronta')?.focus() })
      }
    }
  }
  return (
    <form className={css.loose} onSubmit={submit}>
      <p><strong>{fact.label}</strong><small>{sourceOf(fact)} · {tr('carimbo deste computador: {r}', { r: fact.recorded })}</small></p>
      <label htmlFor={field}>{tr('Hora real')}<span className="sr">: {fact.label}</span></label>
      <div>
        <input id={field} className={appCss.input} inputMode="numeric" autoComplete="off" maxLength={5} placeholder="00:00" value={value} aria-describedby={`${field}-erro`} onChange={(e) => { setValue(e.target.value) }} />
        <Button type="submit" aria-label={tr('Pôr na linha: {l}', { l: fact.label })}>{tr('Pôr na linha')}</Button>
      </div>
      <p id={`${field}-erro`} role="alert" className={css.wrong}>{feedback}</p>
    </form>
  )
}
