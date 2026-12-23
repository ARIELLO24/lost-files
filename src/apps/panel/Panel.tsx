import type { KeyboardEvent } from 'react'
import { useDesktop } from '../../desktop/store'
import { tr } from '../../ui/i18n'
import { Conclusion } from './Conclusion'
import { EvidenceTab } from './EvidenceTab'
import css from './panel.module.css'
import { Puzzles } from './Puzzles'
import { Timeline } from './Timeline'

/** O quarto item é o nome curto, usado só em janela estreita; o nome completo continua para leitores de tela. */
const tabs = [['pistas', 'Pistas', EvidenceTab, ''], ['enigmas', 'Enigmas', Puzzles, ''], ['linha', 'Linha do tempo', Timeline, 'Linha'], ['conclusao', 'Conclusão', Conclusion, '']] as const

export function Panel() {
  const target = useDesktop((s) => s.target.painel)
  const { setTarget } = useDesktop.getState()
  const index = Math.max(0, tabs.findIndex(([id]) => id === target))
  const [active, , View] = tabs[index] ?? tabs[0]

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const next = tabs[(index + d + tabs.length) % tabs.length]
    if (d === 0 || !next) return
    e.preventDefault()
    setTarget('painel', next[0])
    document.getElementById(`tab-${next[0]}`)?.focus()
  }
  return (
    <div className={css.panel}>
      <div className={css.tabs} role="tablist" aria-label={tr('Seções do painel')} onKeyDown={onKey}>
        {tabs.map(([id, label, , short]) => (
          <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={id === active} aria-controls="painel-tab" tabIndex={id === active ? 0 : -1} onClick={() => { setTarget('painel', id) }}>
            {short ? <><span className={css.full}>{tr(label)}</span><span className={css.short} aria-hidden="true">{tr(short)}</span></> : tr(label)}
          </button>
        ))}
      </div>
      <div id="painel-tab" className={css.tab} role="tabpanel" aria-labelledby={`tab-${active}`}><View /></div>
    </div>
  )
}
