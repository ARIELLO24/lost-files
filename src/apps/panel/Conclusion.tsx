import { gameCase, useGame } from '../../app/store'
import { useDesktop } from '../../desktop/store'
import { holds } from '../../engine/engine'
import { Button } from '../../ui/controls'
import { tr } from '../../ui/i18n'
import appCss from '../apps.module.css'
import css from './panel.module.css'

export function Conclusion() {
  const p = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const blank = gameCase.theory.filter((t) => !p.theory[t.id]).length
  const unproven = gameCase.theory.filter((t) => !p.cited[t.id]).length
  const links = gameCase.links.filter((l) => p.links.includes(l.id))
  const clues = gameCase.evidence.filter((e) => p.evidence.includes(e.id))
  if (!holds(gameCase.conclusion.requires, p)) {
    return (
      <div className={css.theory}>
        <div className={css.page}>
          <h3>{tr('Relatório final')}</h3>
          <p>{gameCase.conclusion.note}</p>
          <div><Button onClick={() => { useDesktop.getState().setTarget('painel', 'enigmas') }}>{tr('Ver enigmas')}</Button></div>
        </div>
      </div>
    )
  }
  return (
    <div className={css.theory} tabIndex={0} role="region" aria-label={tr('Conclusão')}>
      <div className={css.page}>
        <h3>{tr('Relatório final')}</h3>
        <p className={css.ref}>{gameCase.title}<br />{gameCase.computer.place}</p>
        <p>{tr('Diga o que aconteceu e, para cada resposta, escolha a pista ou relação que a comprova. Uma boa explicação também precisa dos enigmas resolvidos. Depois do desfecho, dá para voltar e investigar mais.')}</p>
        {gameCase.theory.map((t) => (
          <fieldset key={t.id}>
            <legend>{t.label}</legend>
            {t.options.map((o) => (
              <label key={o.id} className={css.opt}>
                <input type="radio" name={t.id} checked={p.theory[t.id] === o.id} onChange={() => { dispatch({ type: 'theorize', field: t.id, option: o.id }) }} />{o.label}
              </label>
            ))}
            <label className={css.proof}>
              <span>{tr('Prova')}<span className="sr">: {t.label}</span></span>
              <select className={appCss.input} value={p.cited[t.id] ?? ''} onChange={(e) => { dispatch({ type: 'cite', field: t.id, ref: e.target.value || null }) }}>
                <option value="">{tr('Escolha a prova...')}</option>
                {links.length > 0 && <optgroup label={tr('Relações')}>{links.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</optgroup>}
                <optgroup label={tr('Pistas')}>{clues.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</optgroup>
              </select>
            </label>
          </fieldset>
        ))}
        <p className={css.muted}>
          {tr('Enigmas resolvidos: {a} de {b}. Relações descobertas: {c} de {d}.', { a: p.puzzles.length, b: gameCase.puzzles.length, c: p.links.length, d: gameCase.links.length })}
          {blank > 0 && ' ' + tr('Perguntas em branco: {n}.', { n: blank })}
          {unproven > 0 && ' ' + tr('Respostas sem prova: {n}.', { n: unproven })}
        </p>
        <div><Button primary onClick={() => { dispatch({ type: 'conclude' }) }}>{tr('Enviar conclusão')}</Button></div>
      </div>
    </div>
  )
}
