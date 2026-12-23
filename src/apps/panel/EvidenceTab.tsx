import { useState } from 'react'
import { gameCase, openItem, useGame } from '../../app/store'
import { linkStatus } from '../../engine/engine'
import type { Evidence, Item } from '../../engine/schema'
import { Button, Empty } from '../../ui/controls'
import { useIsMobile } from '../../ui/hooks'
import { tr } from '../../ui/i18n'
import { AppIcon, type AppIconName } from '../../ui/AppIcon'
import appCss from '../apps.module.css'
import { art } from '../art'
import { Portrait } from '../Portrait'
import css from './panel.module.css'

// Medidas do quadro em rem, para acompanhar o tamanho de texto escolhido.
const COLS = 4
const CARD = { w: 12.5, h: 7.4, gx: 1.4, gy: 1.6, pad: 1.2 }
/** Inclinação de cada papel, em graus: parece preso à mão, mas nunca muda de lugar. */
const TILT = [-0.6, 0.4, -0.3, 0.7, 0.3, -0.5, 0.5]
const KIND: Record<Item['kind'], AppIconName> = { document: 'documento', image: 'imagem', email: 'correio', chat: 'mensagens', page: 'navegador' }

/** Quem está por trás da fonte: foto de quem falou, escreveu ou publicou; sem pessoa, o ícone do tipo. */
function SourceMark({ item }: { item: Item }) {
  if (item.kind === 'chat') return <Portrait id={item.contact} size={30} />
  if (item.kind === 'email') return <Portrait name={item.from} size={30} />
  if (item.kind === 'page' && item.author) return <Portrait name={item.author} size={30} />
  return <AppIcon name={KIND[item.kind]} size={30} />
}
const spot = (i: number) => ({ x: CARD.pad + (i % COLS) * (CARD.w + CARD.gx), y: CARD.pad + Math.floor(i / COLS) * (CARD.h + CARD.gy) })

export function EvidenceTab() {
  const progress = useGame((s) => s.progress)
  const { evidence, links } = progress
  const { dispatch } = useGame.getState()
  const mobile = useIsMobile()
  const [view, setView] = useState<'quadro' | 'lista'>(mobile ? 'lista' : 'quadro')
  const [picked, setPicked] = useState<string[]>([])

  // Ordem de coleta: cada cartão mantém seu lugar no quadro.
  const found = evidence.flatMap((id) => gameCase.evidence.find((e) => e.id === id) ?? [])
  const known = gameCase.links.filter((l) => links.includes(l.id))
  const status = linkStatus(gameCase, progress)
  const chosen = picked.flatMap((id) => found.find((e) => e.id === id) ?? [])
  const toggle = (id: string) => { setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id].slice(-2)) }
  const connect = () => {
    const [a, b] = picked
    if (!a || !b) return
    if (dispatch({ type: 'link', a, b }).some((o) => o.type === 'link-found')) setPicked([])
  }

  if (found.length === 0) return <Empty>{tr('Nenhuma pista ainda. Abra arquivos, e-mails, mensagens e páginas e use “Marcar como pista” no que ajudar a explicar o caso.')}</Empty>

  const rows = Math.ceil(found.length / COLS)
  const size = { w: CARD.pad * 2 + COLS * CARD.w + (COLS - 1) * CARD.gx, h: CARD.pad * 2 + rows * CARD.h + (rows - 1) * CARD.gy }
  const center = (id: string) => {
    const i = evidence.indexOf(id)
    const p = spot(i)
    return i < 0 ? null : { x: p.x + CARD.w / 2, y: p.y + 0.45 }
  }
  const trial = picked.map(center)
  const card = (e: Evidence, className: string | undefined, style?: { left: string; top: string; width: string; height: string; rotate: string }) => {
    const source = gameCase.items.find((i) => i.id === e.source)
    return (
    <button key={e.id} type="button" className={className} style={style} aria-pressed={picked.includes(e.id)} onClick={() => { toggle(e.id) }}>
      {source?.kind === 'image' ? <img src={art[source.asset]} alt="" loading="lazy" decoding="async" /> : source && <SourceMark item={source} />}
      <span><strong>{e.title}</strong>{style ? <small>{e.tags.join(', ')}</small> : <span>{e.text}</span>}</span>
      {status.used.includes(e.id) && <em className={css.used}>{tr('ligada')}</em>}
    </button>
    )
  }

  return (
    <div className={css.evidence}>
      <div className={css.tools}>
        <p>{tr('{n} de {t} pistas · {l} de {k} relações', { n: found.length, t: gameCase.evidence.length, l: known.length, k: gameCase.links.length })}</p>
        <div className={css.seg} role="group" aria-label={tr('Modo de exibição')}>
          {(['quadro', 'lista'] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v) }}>{v === 'quadro' ? tr('Quadro') : tr('Lista')}</button>)}
        </div>
      </div>
      <div key={view} className={css.scroll} tabIndex={0} role="region" aria-label={tr('Pistas guardadas')}>
        {known.length > 0 && view === 'lista' && <Relations />}
        {view === 'lista'
          ? <div className={css.items}>{found.map((e) => card(e, css.item))}</div>
          : <div className={css.board} style={{ width: `${size.w}rem`, height: `${size.h}rem` }}>
              {found.map((e, i) => { const p = spot(i); return card(e, css.card, { left: `${p.x}rem`, top: `${p.y}rem`, width: `${CARD.w}rem`, height: `${CARD.h}rem`, rotate: `${TILT[i % TILT.length]}deg` }) })}
              <svg viewBox={`0 0 ${size.w} ${size.h}`} style={{ width: `${size.w}rem`, height: `${size.h}rem` }} aria-hidden="true">
                {known.map((l) => {
                  const pair = l.pairs.find(([a, b]) => evidence.includes(a) && evidence.includes(b))
                  const a = pair && center(pair[0])
                  const b = pair && center(pair[1])
                  return a && b && <line key={l.id} style={{ mixBlendMode: 'multiply' }} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c8321f" strokeWidth={0.17} />
                })}
                {trial[0] && trial[1] && <line x1={trial[0].x} y1={trial[0].y} x2={trial[1].x} y2={trial[1].y} stroke="#c8321f" strokeWidth={0.14} strokeDasharray="0.5 0.4" />}
                {found.map((e) => { const c = center(e.id); return c && <g key={e.id}><circle cx={c.x + 0.08} cy={c.y + 0.12} r={0.34} fill="#0005" /><circle cx={c.x} cy={c.y} r={0.34} fill="#d6402b" /><circle cx={c.x - 0.1} cy={c.y - 0.1} r={0.1} fill="#ffc9b8" /></g> })}
              </svg>
            </div>}
        {known.length > 0 && view === 'quadro' && <div style={{ paddingTop: '0.9rem' }}><Relations /></div>}
      </div>
      <div className={css.pick}>
        {chosen.length === 0
          ? <p>{tr('Escolha duas pistas que, juntas, revelem algo novo.')} <span className={css.ready}>{hintText(status.ready, found.length, gameCase.evidence.length)}</span></p>
          : <div className={css.pickCols}>
              {chosen.map((e) => (
                <div key={e.id}><strong>{e.title}</strong><p>{e.text}</p><button type="button" className={appCss.linkbtn} onClick={() => { openItem(e.source) }}>{tr('Abrir a fonte')}<span className="sr">: {e.title}</span></button></div>
              ))}
            </div>}
        <div><Button primary disabled={chosen.length < 2} onClick={connect}>{tr('Relacionar')}</Button></div>
      </div>
    </div>
  )
}

/** Quantas relações ainda cabem nas pistas guardadas, sem dizer quais. */
function hintText(ready: number, have: number, total: number): string {
  if (ready === 1) return tr('Com as pistas que você tem, ainda dá para descobrir 1 relação.')
  if (ready > 1) return tr('Com as pistas que você tem, ainda dá para descobrir {n} relações.', { n: ready })
  return have < total ? tr('Nenhuma relação nova com estas pistas: procure mais pistas.') : tr('Todas as relações foram descobertas.')
}

function Relations() {
  const links = useGame((s) => s.progress.links)
  return (
    <section className={css.links}>
      <h3>{tr('Relações descobertas')}</h3>
      <ul>{gameCase.links.filter((l) => links.includes(l.id)).map((l) => <li key={l.id}><strong>{l.title}.</strong> {l.text}</li>)}</ul>
    </section>
  )
}
