import { useEffect, useRef } from 'react'
import { Button } from '../ui/controls'
import { tr } from '../ui/i18n'
import css from './app.module.css'
import { gameCase, useGame } from './store'
import type { Progress } from '../engine/schema'

/** Tempo de jogo como se fala: “< 1 min”, “38 min”, “1 h 05 min”. */
export function playTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  if (m < 1) return tr('< 1 min')
  return m < 60 ? tr('{m} min', { m }) : tr('{h} h {m} min', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') })
}

const count = (n: number, one: string, many: string) => tr(n === 1 ? one : many, { n })
const detail = (p: Progress, id: string) =>
  [count(p.misses[id] ?? 0, '{n} erro', '{n} erros'), count(p.hints[id] ?? 0, '{n} dica', '{n} dicas')].join(' · ')

/**
 * A partida em ordem, para o playtest: quando cada enigma saiu, com erros e dicas, e quando veio cada relatório.
 * Só cita nomes de enigmas, que o Painel já mostra; nada de respostas.
 */
export function playLog(p: Progress): { when: string; text: string; note?: string }[] {
  const before = p.puzzles.filter((id) => p.solvedAt[id] === undefined)
  const timed: { at: number; text: string; note?: string }[] = [
    ...p.puzzles.filter((id) => p.solvedAt[id] !== undefined).map((id) => ({
      at: p.solvedAt[id] ?? 0,
      text: gameCase.puzzles.find((x) => x.id === id)?.title ?? id, note: detail(p, id),
    })),
    ...p.endingsSeen.filter((id) => p.endedAt[id] !== undefined).map((id) => {
      const e = gameCase.endings.find((x) => x.id === id)
      return { at: p.endedAt[id] ?? 0, text: tr(p.endingsSeen.indexOf(id) === 0 ? 'Primeiro relatório: {v}' : 'Novo relatório: {v}', { v: e ? tr(verdicts[e.verdict]) : id }) }
    }),
  ].sort((a, b) => a.at - b.at)
  const open = gameCase.puzzles.filter((x) => !p.puzzles.includes(x.id) && ((p.misses[x.id] ?? 0) > 0 || (p.hints[x.id] ?? 0) > 0))
  return [
    ...before.map((id) => ({ when: tr('antes'), text: gameCase.puzzles.find((x) => x.id === id)?.title ?? id, note: tr('resolvido antes da contagem') })),
    ...timed.map((x) => ({ when: playTime(x.at), text: x.text, note: x.note })),
    ...open.map((x) => ({ when: tr('aberto'), text: x.title, note: detail(p, x.id) })),
  ]
}

const verdicts = { incompleto: 'Caso em aberto', equivocado: 'Conclusão equivocada', resolvido: 'Caso resolvido' }

export function EndingScreen({ id }: { id: string }) {
  const p = useGame((s) => s.progress)
  const { dispatch, toMenu } = useGame.getState()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal(); ref.current?.scrollTo(0, 0) }, [])
  const ending = gameCase.endings.find((e) => e.id === id)
  if (!ending) return null
  // Só cita pistas que a pessoa já tem: o desfecho não entrega o que falta descobrir.
  const seen = ending.because.filter((b) => p.evidence.includes(b.evidence))
  const missed = ending.because.length - seen.length
  // Com o caso resolvido não há mais o que estragar: mostra o que ficou para trás.
  const left = ending.verdict === 'resolvido' ? gameCase.evidence.filter((e) => !p.evidence.includes(e.id)) : []
  const log = playLog(p)
  const back = () => { dispatch({ type: 'resume' }) }
  const stats = [
    [tr('Pistas'), `${p.evidence.length}/${gameCase.evidence.length}`], [tr('Relações'), `${p.links.length}/${gameCase.links.length}`],
    [tr('Enigmas'), `${p.puzzles.length}/${gameCase.puzzles.length}`], [tr('Dicas usadas'), Object.values(p.hints).reduce((a, b) => a + b, 0)],
    [tr('Tempo de jogo'), playTime(p.playSeconds)], [tr('Desfechos vistos'), `${p.endingsSeen.length}/${gameCase.endings.length}`],
  ] as const
  return (
    <dialog ref={ref} className={css.ending} aria-labelledby="ending-title" onCancel={(e) => { e.preventDefault(); back() }}>
      <div className={css.report}>
        <h2 id="ending-title" tabIndex={-1} autoFocus><small>{tr(verdicts[ending.verdict])}</small>{ending.title}</h2>
        <div className={css.story}>{ending.text.map((t) => <p key={t}>{t}</p>)}</div>
        <section>
          <h3>{tr('Seu relatório')}</h3>
          {/* Só repete o que a pessoa respondeu: não diz o que está certo, para não virar tentativa e erro. */}
          <dl className={css.answers}>
            {gameCase.theory.map((t) => {
              const ref = p.cited[t.id]
              const proof = gameCase.links.find((l) => l.id === ref)?.title ?? gameCase.evidence.find((e) => e.id === ref)?.title
              return (
                <div key={t.id}>
                  <dt>{t.label}</dt>
                  <dd>{t.options.find((o) => o.id === p.theory[t.id])?.label ?? tr('Em branco')}<small>{proof ? tr('Prova: {p}', { p: proof }) : tr('Sem prova')}</small></dd>
                </div>
              )
            })}
          </dl>
        </section>
        {ending.because.length > 0 && (
          <section>
            <h3>{ending.verdict === 'resolvido' ? tr('O que sustenta a sua conclusão') : tr('O que não se encaixa')}</h3>
            <ul className={css.why}>
              {seen.map((b) => <li key={b.evidence}><small>{gameCase.evidence.find((e) => e.id === b.evidence)?.title}</small>{b.text}</li>)}
              {missed > 0 && <li>{tr('Ainda há pistas que você não encontrou sobre isso: {n}.', { n: missed })}</li>}
            </ul>
          </section>
        )}
        {ending.timeline.length > 0 && (
          <section>
            <h3>{tr('O que aconteceu, hora a hora')}</h3>
            <ol className={css.timeline}>{ending.timeline.map((t) => <li key={t.time + t.text}><time>{t.time}</time><span>{t.text}</span></li>)}</ol>
          </section>
        )}
        <dl className={css.stats}>{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {log.length > 0 && (
          <details className={css.log}>
            <summary>{tr('Sua partida, minuto a minuto')}</summary>
            <ol className={css.timeline}>{log.map((l) => <li key={l.when + l.text}><time>{l.when}</time><span>{l.text}{l.note && <small>{l.note}</small>}</span></li>)}</ol>
          </details>
        )}
        {left.length > 0 && (
          <section>
            <h3>{tr('Pistas que passaram despercebidas')}</h3>
            <ul className={css.left}>{left.map((e) => <li key={e.id}><strong>{e.title}.</strong> {e.text}</li>)}</ul>
          </section>
        )}
        <div className={css.row}>
          <Button primary onClick={back}>{ending.verdict === 'resolvido' ? tr('Voltar ao computador') : tr('Voltar à investigação')}</Button>
          <Button onClick={() => { back(); toMenu() }}>{tr('Menu inicial')}</Button>
        </div>
      </div>
    </dialog>
  )
}
