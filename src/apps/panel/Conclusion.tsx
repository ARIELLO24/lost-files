import { gameCase, useGame } from '../../app/store'
import { useDesktop } from '../../desktop/store'
import { holds } from '../../engine/engine'
import { Button } from '../../ui/controls'
import { tr } from '../../ui/i18n'
import css from './panel.module.css'

export function Conclusion() {
  const p = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const blank = gameCase.theory.filter((t) => !p.theory[t.id]).length
  if (!holds(gameCase.conclusion.requires, p)) {
    return (
      <div className={css.theory}>
        <div className={css.sheet}>
          <h3>{tr('Relatório final')}</h3>
          <p>{gameCase.conclusion.note}</p>
          <div><Button onClick={() => { useDesktop.getState().setTarget('painel', 'enigmas') }}>{tr('Ver enigmas')}</Button></div>
        </div>
      </div>
    )
  }
  return (
    <div className={css.theory} tabIndex={0} role="region" aria-label={tr('Conclusão')}>
      <div className={css.sheet}>
        <h3>{tr('Relatório final')}</h3>
        <p className={css.ref}>{gameCase.title}<br />{gameCase.computer.place}</p>
        <p>{tr('Diga o que aconteceu. Uma boa explicação precisa de respostas e também de enigmas resolvidos e relações que a sustentem. Depois do desfecho, dá para voltar e investigar mais.')}</p>
        {gameCase.theory.map((t) => (
          <fieldset key={t.id}>
            <legend>{t.label}</legend>
            {t.options.map((o) => (
              <label key={o.id} className={css.opt}>
                <input type="radio" name={t.id} checked={p.theory[t.id] === o.id} onChange={() => { dispatch({ type: 'theorize', field: t.id, option: o.id }) }} />{o.label}
              </label>
            ))}
          </fieldset>
        ))}
        <p className={css.muted}>
          {tr('Enigmas resolvidos: {a} de {b}. Relações descobertas: {c} de {d}.', { a: p.puzzles.length, b: gameCase.puzzles.length, c: p.links.length, d: gameCase.links.length })}
          {blank > 0 && ' ' + tr('Perguntas em branco: {n}.', { n: blank })}
        </p>
        <div><Button primary onClick={() => { dispatch({ type: 'conclude' }) }}>{tr('Enviar conclusão')}</Button></div>
      </div>
    </div>
  )
}
