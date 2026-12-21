import { useEffect, useRef } from 'react'
import { Button } from '../ui/controls'
import { tr } from '../ui/i18n'
import css from './app.module.css'
import { gameCase, useGame } from './store'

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
  const back = () => { dispatch({ type: 'resume' }) }
  const stats = [
    [tr('Pistas'), `${p.evidence.length}/${gameCase.evidence.length}`], [tr('Relações'), `${p.links.length}/${gameCase.links.length}`],
    [tr('Enigmas'), `${p.puzzles.length}/${gameCase.puzzles.length}`], [tr('Dicas usadas'), Object.values(p.hints).reduce((a, b) => a + b, 0)],
    [tr('Desfechos vistos'), `${p.endingsSeen.length}/${gameCase.endings.length}`],
  ] as const
  return (
    <dialog ref={ref} className={css.ending} aria-labelledby="ending-title" onCancel={(e) => { e.preventDefault(); back() }}>
      <div className={css.report}>
        <h2 id="ending-title" tabIndex={-1} autoFocus><small>{tr(verdicts[ending.verdict])}</small>{ending.title}</h2>
        <div className={css.story}>{ending.text.map((t) => <p key={t}>{t}</p>)}</div>
        {ending.because.length > 0 && (
          <section>
            <h3>{ending.verdict === 'resolvido' ? tr('O que sustenta a sua conclusão') : tr('O que não se encaixa')}</h3>
            <ul className={css.why}>
              {seen.map((b) => <li key={b.evidence}><small>{gameCase.evidence.find((e) => e.id === b.evidence)?.title}</small>{b.text}</li>)}
              {missed > 0 && <li>{tr('Ainda há pistas que você não encontrou sobre isso: {n}.', { n: missed })}</li>}
            </ul>
          </section>
        )}
        <dl className={css.stats}>{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className={css.row}>
          <Button primary onClick={back}>{ending.verdict === 'resolvido' ? tr('Voltar ao computador') : tr('Voltar à investigação')}</Button>
          <Button onClick={() => { back(); toMenu() }}>{tr('Menu inicial')}</Button>
        </div>
      </div>
    </dialog>
  )
}
