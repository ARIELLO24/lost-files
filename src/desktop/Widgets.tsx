import { gameCase, useGame } from '../app/store'
import { holds } from '../engine/engine'
import { tr } from '../ui/i18n'
import css from './desktop.module.css'

/** Lembrete preso à área de trabalho: só repete números que o Painel já mostra. */
export function Notepad({ onOpen }: { onOpen: () => void }) {
  const p = useGame((s) => s.progress)
  const counts = [
    [tr('Pistas guardadas'), p.evidence.length, gameCase.evidence.length],
    [tr('Relações descobertas'), p.links.length, gameCase.links.length],
    [tr('Enigmas resolvidos'), p.puzzles.length, gameCase.puzzles.length],
  ] as const
  return (
    <aside className={css.notepad} aria-label={tr('Notas do caso')}>
      <h2>{gameCase.title}</h2>
      <dl>{counts.map(([label, n, total]) => <div key={label}><dt>{label}</dt><dd>{n}/{total}</dd></div>)}</dl>
      <p>{holds(gameCase.conclusion.requires, p) ? tr('A conclusão já pode ser escrita.') : tr('A conclusão ainda está fechada.')}</p>
      <button type="button" onClick={onOpen}>{tr('Abrir o quadro')}</button>
    </aside>
  )
}
