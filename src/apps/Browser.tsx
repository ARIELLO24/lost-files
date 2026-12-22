import { useEffect, useState, type CSSProperties, type SyntheticEvent } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { MarkFooter } from '../ui/controls'
import { tr } from '../ui/i18n'
import { Icon } from '../ui/Icon'
import css from './apps.module.css'
import { Body } from './Body'
import { Portrait } from './Portrait'

const HOME = 'page-inicio'
const HISTORY = 'rede://historico'
const CORES = ['#0063b1', '#107c10', '#8e562e', '#5c2d91', '#005b70', '#a4262c']
const cor = (site: string) => CORES[[...site].reduce((n, c) => n + c.charCodeAt(0), 0) % CORES.length] ?? '#0063b1'

/** Ícone do site: a inicial numa cor fixa por nome, como os favicons gerados. */
function Favicon({ site, size = 16 }: { site: string | undefined; size?: number }) {
  if (!site) return <Icon name="globo" size={size} />
  return <span className={css.favicon} aria-hidden="true" style={{ width: size, height: size, background: cor(site), fontSize: size * 0.62 }}>{site.charAt(0)}</span>
}

/** Páginas internas do caso. Não existe navegação externa: endereços só são procurados no manifesto. */
export function Browser() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.navegador) ?? HOME
  const { setTarget } = useDesktop.getState()
  const pages = gameCase.items.filter((i): i is ItemOf<'page'> => i.kind === 'page' && isAvailable(gameCase, progress, i.id))
  const [trail, setTrail] = useState({ stack: [target], pos: 0 })
  const [showHistory, setShowHistory] = useState(false)
  const [loads, setLoads] = useState(0)
  const [hover, setHover] = useState<string | null>(null)
  // O destino também muda por fora (Painel, avisos): registra a visita na própria renderização.
  if (trail.stack[trail.pos] !== target) {
    setTrail({ stack: [...trail.stack.slice(0, trail.pos + 1), target], pos: trail.pos + 1 })
  }
  const page = pages.find((p) => p.id === target)
  const url = showHistory ? HISTORY : page?.url ?? target
  const id = page?.id

  useEffect(() => { if (id) dispatch({ type: 'read', item: id }) }, [id, dispatch])

  const go = (to: string) => { setShowHistory(false); setHover(null); setLoads((n) => n + 1); setTarget('navegador', to) }
  const step = (d: number) => {
    const to = trail.stack[trail.pos + d]
    if (!to) return
    setTrail({ ...trail, pos: trail.pos + d })
    go(to)
  }
  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    const typed = String(new FormData(e.currentTarget).get('url')).trim().toLowerCase()
    if (typed === HISTORY || typed === 'historico') { setShowHistory(true); return }
    if (typed) go(pages.find((p) => p.url === typed || p.url === `rede://${typed}`)?.id ?? typed)
  }
  const urlOf = (to: string) => pages.find((p) => p.id === to)?.url ?? to
  const link = (to: string, label: string, icon = false) => (
    <button key={to + label} type="button" className={css.linkbtn} onClick={() => { go(to) }}
      onMouseEnter={() => { setHover(urlOf(to)) }} onMouseLeave={() => { setHover(null) }} onFocus={() => { setHover(urlOf(to)) }} onBlur={() => { setHover(null) }}>
      {icon && <Favicon site={pages.find((p) => p.id === to)?.site} size={14} />}{label}
    </button>
  )
  const visited = [...new Set([...trail.stack].reverse())].flatMap((x) => pages.find((p) => p.id === x) ?? [])
  const tab = showHistory ? tr('Histórico') : page?.title ?? tr('Página não encontrada')
  const site = showHistory ? undefined : page?.site

  return (
    <div className={css.browser}>
      <div className={css.tabs}>
        <p className={css.tab} title={tab}><Favicon site={site} size={14} /><span>{tab}</span></p>
      </div>
      <div className={css.nav}>
        <button type="button" className={css.tool} aria-label={tr('Página anterior')} title={tr('Página anterior')} disabled={trail.pos === 0} onClick={() => { step(-1) }}><Icon name="voltar" /></button>
        <button type="button" className={css.tool} aria-label={tr('Próxima página')} title={tr('Próxima página')} disabled={trail.pos >= trail.stack.length - 1} onClick={() => { step(1) }}><Icon name="avancar" /></button>
        <button type="button" className={css.tool} aria-label={tr('Recarregar')} title={tr('Recarregar')} onClick={() => { setLoads((n) => n + 1) }}><Icon name="recarregar" /></button>
        <button type="button" className={css.tool} aria-label={tr('Página inicial')} title={tr('Página inicial')} onClick={() => { go(HOME) }}><Icon name="casa" /></button>
        <form className={css.omni} onSubmit={submit}>
          <span className={css.secure} title={tr('Rede interna da serra')}><Icon name="globo" size={15} /></span>
          <input key={url} name="url" aria-label={tr('Endereço')} defaultValue={url} spellCheck={false} autoComplete="off" />
          {page?.favorite && !showHistory && <span className={css.star} title={tr('Nos favoritos')}><Icon name="estrela" size={16} /><span className="sr">{tr('Nos favoritos')}</span></span>}
          <button type="submit" className={css.tool} aria-label={tr('Ir')} title={tr('Ir')}><Icon name="ir" size={16} /></button>
        </form>
      </div>
      <div className={css.favs}>
        {pages.filter((p) => p.favorite).map((p) => link(p.id, p.title, true))}
        <button type="button" className={css.linkbtn} aria-expanded={showHistory} onClick={() => { setShowHistory(!showHistory) }}>{tr('Histórico')}</button>
      </div>
      <div className={css.viewport}>
        <span key={loads} className={css.loading} aria-hidden="true" />
        <div className={css.page} tabIndex={0} role="region" aria-label={tr('Página')}>
          {showHistory
            ? <div className={css.sheet}><h3>{tr('Páginas visitadas')}</h3><div className={css.links}>{visited.map((p) => link(p.id, p.title, true))}</div></div>
            : page
              ? <>
                  {page.site && (
                    <header className={css.siteHead} style={{ '--site': cor(page.site) } as CSSProperties}>
                      <Favicon site={page.site} size={28} /><strong>{page.site}</strong>
                    </header>
                  )}
                  <div className={css.sheet}>
                    <h3>{page.title}</h3>
                    {page.author && <p className={css.byline}><Portrait name={page.author} size={32} />{tr('Publicado por')} {page.author}</p>}
                    <Body lines={page.body} mono={page.mono} />
                    <div className={css.links}>{page.links.map((l) => link(l.to, l.label))}</div>
                  </div>
                  {page.site && <footer className={css.siteFoot}>© 2025 {page.site} · {tr('Rede interna da Serra do Vento')}</footer>}
                </>
              : <div className={css.sheet}>
                  <Icon name="globo" size={48} />
                  <h3>{tr('Página não encontrada')}</h3>
                  <p>{tr('Este endereço não existe na rede da serra.')}</p>
                  <p className={css.hint}>{tr('A estação não tem internet: só as páginas da rede interna abrem aqui.')}</p>
                  <div className={css.links}>{link(HOME, tr('Ir para o início'))}</div>
                </div>}
        </div>
        {hover && <p className={css.status} aria-hidden="true">{hover}</p>}
      </div>
      {id && !showHistory && <MarkFooter items={[id]} />}
    </div>
  )
}
