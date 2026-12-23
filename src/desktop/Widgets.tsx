import { gameCase, useGame } from '../app/store'
import { holds } from '../engine/engine'
import type { Progress } from '../engine/schema'
import { tr } from '../ui/i18n'
import css from './desktop.module.css'

/** Primeiros passos: somem sozinhos depois do primeiro enigma resolvido. Cada passo se marca pelo progresso, nunca por clique. */
export function firstSteps(p: Progress): { text: string; done: boolean }[] {
  return [
    { text: tr('Leia a primeira mensagem de Marta'), done: p.read.includes(gameCase.openingItem) },
    { text: tr('Abra um arquivo e use “Marcar como pista”'), done: p.evidence.length > 0 },
    { text: tr('No Painel, relacione duas pistas'), done: p.links.length > 0 },
    { text: tr('Resolva um enigma do Painel'), done: p.puzzles.length > 0 },
  ]
}

/** Lembrete preso à área de trabalho: só repete números que o Painel já mostra. */
export function Notepad({ onOpen }: { onOpen: () => void }) {
  const p = useGame((s) => s.progress)
  const counts = [
    [tr('Pistas guardadas'), p.evidence.length, gameCase.evidence.length],
    [tr('Relações descobertas'), p.links.length, gameCase.links.length],
    [tr('Enigmas resolvidos'), p.puzzles.length, gameCase.puzzles.length],
  ] as const
  const steps = firstSteps(p)
  const next = steps.findIndex((s) => !s.done)
  return (
    <aside className={css.notepad} aria-label={tr('Notas do caso')}>
      <h2>{gameCase.title}</h2>
      {next >= 0 && (
        <section className={css.steps}>
          <h3>{tr('Primeiros passos')}</h3>
          <ol>
            {steps.map((s, i) => (
              <li key={s.text} data-done={s.done} aria-current={i === next ? 'step' : undefined}>
                <span aria-hidden="true">{s.done ? '✓' : i + 1}</span>{s.text}{s.done && <span className="sr"> ({tr('feito')})</span>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <dl>{counts.map(([label, n, total]) => <div key={label}><dt>{label}</dt><dd>{n}/{total}</dd></div>)}</dl>
      <p>{holds(gameCase.conclusion.requires, p) ? tr('A conclusão já pode ser escrita.') : tr('A conclusão ainda está fechada.')}</p>
      <button type="button" onClick={onOpen}>{tr('Abrir o quadro')}</button>
    </aside>
  )
}
