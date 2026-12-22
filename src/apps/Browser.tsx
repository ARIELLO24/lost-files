import { useEffect, useState, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Button, MarkFooter } from '../ui/controls'
import { tr } from '../ui/i18n'
import { Icon } from '../ui/Icon'
import css from './apps.module.css'
import { Body } from './Body'
import { Portrait } from './Portrait'

const HOME = 'page-inicio'

/** Páginas internas do caso. Não existe navegação externa: endereços só são procurados no manifesto. */
export function Browser() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.navegador) ?? HOME
  const { setTarget } = useDesktop.getState()
  const pages = gameCase.items.filter((i): i is ItemOf<'page'> => i.kind === 'page' && isAvailable(gameCase, progress, i.id))
  const [trail, setTrail] = useState({ stack: [target], pos: 0 })
  const [showHistory, setShowHistory] = useState(false)
  // O destino também muda por fora (Painel, avisos): registra a visita na própria renderização.
  if (trail.stack[trail.pos] !== target) {
    setTrail({ stack: [...trail.stack.slice(0, trail.pos + 1), target], pos: trail.pos + 1 })
  }
  const page = pages.find((p) => p.id === target)
  const url = page?.url ?? target
  const id = page?.id

  useEffect(() => { if (id) dispatch({ type: 'read', item: id }) }, [id, dispatch])

  const go = (to: string) => { setShowHistory(false); setTarget('navegador', to) }
  const step = (d: number) => {
    const to = trail.stack[trail.pos + d]
    if (!to) return
    setTrail({ ...trail, pos: trail.pos + d })
    go(to)
  }
  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    const typed = String(new FormData(e.currentTarget).get('url')).trim().toLowerCase()
    if (typed) go(pages.find((p) => p.url === typed || p.url === `rede://${typed}`)?.id ?? typed)
  }
  const link = (p: string, label: string) => <button key={p + label} type="button" className={css.linkbtn} onClick={() => { go(p) }}>{label}</button>
  const visited = [...new Set([...trail.stack].reverse())].flatMap((x) => pages.find((p) => p.id === x) ?? [])

  return (
    <div className={css.browser}>
      <div className={css.nav}>
        <Button aria-label={tr('Página anterior')} disabled={trail.pos === 0} onClick={() => { step(-1) }}><Icon name="voltar" /></Button>
        <Button aria-label={tr('Próxima página')} disabled={trail.pos >= trail.stack.length - 1} onClick={() => { step(1) }}><Icon name="avancar" /></Button>
        <form onSubmit={submit}>
          <input key={url} name="url" className={css.input} aria-label={tr('Endereço')} defaultValue={url} spellCheck={false} autoComplete="off" />
          <Button type="submit">{tr('Ir')}</Button>
        </form>
      </div>
      <div className={css.favs}>
        <span>{tr('Favoritos')}:</span>
        {pages.filter((p) => p.favorite).map((p) => link(p.id, p.title))}
        <button type="button" className={css.linkbtn} aria-expanded={showHistory} onClick={() => { setShowHistory(!showHistory) }}>{tr('Histórico')}</button>
      </div>
      <div className={css.page} tabIndex={0} role="region" aria-label={tr('Página')}>
        {showHistory
          ? <><h3>{tr('Páginas visitadas')}</h3><div className={css.links}>{visited.map((p) => link(p.id, p.title))}</div></>
          : page
            ? <><h3>{page.title}</h3>{page.author && <p className={css.byline}><Portrait name={page.author} size={32} />{tr('Publicado por')} {page.author}</p>}<Body lines={page.body} mono={page.mono} /><div className={css.links}>{page.links.map((l) => link(l.to, l.label))}</div></>
            : <><h3>{tr('Página não encontrada')}</h3><p>{tr('Este endereço não existe na rede da serra.')}</p><div className={css.links}>{link(HOME, tr('Ir para o início'))}</div></>}
      </div>
      {id && !showHistory && <MarkFooter items={[id]} />}
    </div>
  )
}
