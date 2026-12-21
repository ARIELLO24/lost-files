import { useEffect, useState } from 'react'
import { gameCase, useGame } from '../app/store'
import { holds } from '../engine/engine'
import { tr } from '../ui/i18n'
import { Icon } from '../ui/Icon'
import css from './desktop.module.css'

/** Bloco de notas preso à área de trabalho: só repete números que o Painel já mostra. */
export function Notepad({ onOpen }: { onOpen: () => void }) {
  const p = useGame((s) => s.progress)
  const counts = [
    [tr('Guardar pistas'), p.evidence.length, gameCase.evidence.length],
    [tr('Relacionar pistas'), p.links.length, gameCase.links.length],
    [tr('Resolver enigmas'), p.puzzles.length, gameCase.puzzles.length],
  ] as const
  const ready = holds(gameCase.conclusion.requires, p)
  return (
    <aside className={css.notepad} aria-label={tr('Notas do caso')}>
      <h2>{gameCase.title}</h2>
      <ul>
        {counts.map(([label, n, total]) => (
          <li key={label} data-done={n === total}><i aria-hidden="true">{n === total && <Icon name="certo" size={12} />}</i><span>{label}</span><b>{n}/{total}</b></li>
        ))}
        <li data-done={p.ending !== null}><i aria-hidden="true">{p.ending !== null && <Icon name="certo" size={12} />}</i><span>{ready ? tr('Escrever a conclusão') : tr('Conclusão ainda fechada')}</span></li>
      </ul>
      <button type="button" onClick={onOpen}>{tr('Abrir o quadro')}</button>
    </aside>
  )
}

/** Barômetro, o gato da estação, cochila sobre a barra. */
export function Cat() {
  const [calls, setCalls] = useState(0)
  const awake = calls > 0
  useEffect(() => {
    if (!calls) return
    const nap = setTimeout(() => { setCalls(0) }, 2400)
    return () => { clearTimeout(nap) }
  }, [calls])
  return (
    <button type="button" className={css.cat} aria-label={tr('Acordar o gato')} onClick={() => { setCalls(calls + 1) }}>
      {awake && <span className={css.meow} role="status">{tr('Miau.')}</span>}
      <svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true" stroke="#10303c" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path className={css.tail} fill="none" strokeWidth="11" d="M102 54q14-4 10-20" />
        <path className={css.tail} fill="none" stroke="#8b9aa3" strokeWidth="7" d="M102 54q14-4 10-20" />
        <path fill="#8b9aa3" d="M22 63q-6-34 34-40 46-3 52 40z" />
        <path fill="none" stroke="#64757f" strokeWidth="4" d="M66 25q2 8 0 14M79 28q3 7 2 13M91 35q3 6 3 11" />
        <g className={awake ? css.up : ''}>
          <path fill="#9dacb4" d="M8 46q-1-9 3-14l-1-13 11 7h12l11-7-1 13q5 6 3 15-3 14-19 14T8 46z" />
          <path fill="none" stroke="#64757f" strokeWidth="3" d="M27 27v6M21 28l1 4M33 28l-1 4" />
          {awake
            ? <g><circle fill="#ffc14d" cx="19" cy="41" r="4.5" /><circle fill="#ffc14d" cx="35" cy="41" r="4.5" /><path d="M19 39v4M35 39v4" /></g>
            : <path fill="none" d="M14 41q4 4 8 0M31 41q4 4 8 0" />}
          <path fill="#f0a08c" d="M25 47h5l-2.5 3z" />
          <path fill="none" strokeWidth="1.5" d="M27.5 50q-3 4-6 2M27.5 50q3 4 6 2M3 45l8 2M3 52l8-1M52 45l-8 2M52 52l-8-1" />
        </g>
        <path fill="#c3ced3" d="M44 63q0-7 9-7t9 7z" />
      </svg>
    </button>
  )
}
