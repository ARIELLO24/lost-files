import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { gameCase, openItem, useGame } from '../app/store'
import { art } from '../apps/art'
import { Browser } from '../apps/Browser'
import { Chat } from '../apps/Chat'
import { Files } from '../apps/Files'
import { Mail } from '../apps/Mail'
import { Panel } from '../apps/panel/Panel'
import { SettingsApp } from '../apps/SettingsApp'
import { Terminal } from '../apps/terminal/Terminal'
import { clockAt, isAvailable } from '../engine/engine'
import { useIsMobile } from '../ui/hooks'
import { tr } from '../ui/i18n'
import { AppIcon } from '../ui/AppIcon'
import { Icon } from '../ui/Icon'
import { play } from '../ui/sound'
import css from './desktop.module.css'
import { activeWindow, APP_IDS, useDesktop, type AppId } from './store'
import { Wallpaper } from './Wallpaper'
import { Cat, Notepad } from './Widgets'
import { Window } from './Window'

const apps: Record<AppId, { title: string; view: ComponentType }> = {
  arquivos: { title: 'Arquivos', view: Files },
  correio: { title: 'Correio', view: Mail },
  mensagens: { title: 'Mensagens', view: Chat },
  navegador: { title: 'Navegador', view: Browser },
  terminal: { title: 'Terminal', view: Terminal },
  painel: { title: 'Painel', view: Panel },
  config: { title: 'Configurações', view: SettingsApp },
}

/** Dona do computador: a primeira pessoa do manifesto. */
const owner = gameCase.characters[0]

function useUnread(): Partial<Record<AppId, number>> {
  const progress = useGame((s) => s.progress)
  const count = (kind: 'chat' | 'email') =>
    gameCase.items.filter((i) => i.kind === kind && !progress.read.includes(i.id) && isAvailable(gameCase, progress, i.id)).length
  return { mensagens: count('chat'), correio: count('email') }
}

function Popover({ label, side, onClose, children }: { label: string; side: 'left' | 'right'; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, h2[tabindex]')?.focus()
    const outside = (e: PointerEvent) => {
      const el = e.target as Element
      if (!ref.current?.contains(el) && !el.closest('[aria-expanded="true"]')) onClose()
    }
    document.addEventListener('pointerdown', outside)
    return () => { document.removeEventListener('pointerdown', outside) }
  }, [onClose])
  return (
    <div ref={ref} className={css.pop} style={{ [side]: 6 }} role="region" aria-label={label} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      {children}
    </div>
  )
}

export function Desktop() {
  const windows = useDesktop((s) => s.windows)
  const { open, focus, minimize, minimizeAll, cycle } = useDesktop.getState()
  const progress = useGame((s) => s.progress)
  const toasts = useGame((s) => s.toasts)
  const { dismissToast, toMenu } = useGame.getState()
  const mobile = useIsMobile()
  const unread = useUnread()
  const [pop, setPop] = useState<'inicio' | 'avisos' | null>(null)
  const startBtn = useRef<HTMLButtonElement>(null)
  const active = activeWindow(windows)

  // Sem janela visível, o foco volta para a barra em vez de se perder na página.
  useEffect(() => {
    if (!active && document.activeElement === document.body) startBtn.current?.focus()
  }, [active])

  // No celular a barra rola: mantém a aba atual à vista.
  const bar = useRef<HTMLElement>(null)
  const activeId = active?.id
  useEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (mobile && bar.current && tab) bar.current.scrollTo({ left: tab.offsetLeft - (bar.current.clientWidth - tab.offsetWidth) / 2 })
  }, [mobile, activeId])

  const launch = (id: AppId) => { play('abrir'); setPop(null); open(id) }
  const closePop = useCallback(() => { setPop(null) }, [])
  const notes = gameCase.events.filter((e) => progress.events.includes(e.id)).flatMap((e) => e.effects).filter((f) => f.type === 'notify')

  const taskButton = (id: AppId) => {
    const win = windows.find((w) => w.id === id)
    const isActive = active?.id === id
    const n = unread[id] ?? 0
    return (
      <button key={id} type="button" className={css.task} aria-pressed={isActive} onClick={() => {
        if (isActive && !mobile) minimize(id)
        else if (win) focus(id)
        else launch(id)
      }}>
        <AppIcon name={id} size={22} /><span>{tr(apps[id].title)}</span>
        {n > 0 && <span className={css.badge}>{n}<span className="sr"> {tr('não lidos')}</span></span>}
      </button>
    )
  }

  return (
    <main className={css.desktop} onKeyDown={(e) => { if (e.key === 'F6') { e.preventDefault(); cycle() } }}>
      <h1 className="sr">{gameCase.title}</h1>
      <Wallpaper />
      <div className={css.area}>
        <nav className={css.icons} aria-label={tr('Aplicativos')}>
          {APP_IDS.map((id) => <button key={id} type="button" onClick={() => { launch(id) }}><AppIcon name={id} size={42} /><span>{tr(apps[id].title)}</span></button>)}
        </nav>
        {!mobile && <><Notepad onOpen={() => { play('abrir'); open('painel', 'pistas') }} /><Cat /></>}
        {windows.map((w) => {
          const View = apps[w.id].view
          return <Window key={w.id} win={w} title={tr(apps[w.id].title)} active={active?.id === w.id}><View /></Window>
        })}
      </div>

      <div className={css.toasts} role="status">
        {toasts.map((t) => (
          <div key={t.id} className={css.toast} data-tone={t.tone}>
            <p>{t.text}</p>
            {t.open && <button type="button" onClick={() => { t.open?.(); dismissToast(t.id) }}>{tr('Abrir')}</button>}
            <button type="button" aria-label={tr('Dispensar aviso')} onClick={() => { dismissToast(t.id) }}><Icon name="fechar" size={14} /></button>
          </div>
        ))}
      </div>

      <nav ref={bar} className={css.taskbar} aria-label={tr('Barra de tarefas')}>
        <button ref={startBtn} type="button" className={`${css.task} ${css.start}`} aria-expanded={pop === 'inicio'} onClick={() => { setPop(pop === 'inicio' ? null : 'inicio') }}>
          <Icon name="inicio" /><span>{tr('Órbita')}</span>
        </button>
        <div className={css.tasks}>{(mobile ? APP_IDS : windows.map((w) => w.id)).map(taskButton)}</div>
        <button type="button" className={css.task} aria-expanded={pop === 'avisos'} onClick={() => { setPop(pop === 'avisos' ? null : 'avisos') }}>
          <Icon name="sino" /><span>{tr('Avisos')}</span>
        </button>
        <p className={css.clock}><span className="sr">{tr('Relógio do computador')}: </span>{clockAt(gameCase, progress)}<small>{gameCase.clock.date}</small></p>
      </nav>

      {pop === 'inicio' && (
        <Popover label={tr('Menu Órbita')} side="left" onClose={closePop}>
          <header className={css.owner}><img src={art[owner?.portrait ?? '']} alt="" width={44} height={44} /><div><h2>Órbita 2003</h2><p>{gameCase.computer.user}</p></div></header>
          {APP_IDS.map((id) => <button key={id} type="button" onClick={() => { launch(id) }}><AppIcon name={id} size={26} />{tr(apps[id].title)}</button>)}
          <hr />
          <button type="button" onClick={() => { minimizeAll(); setPop(null) }}>{tr('Mostrar área de trabalho')}</button>
          <button type="button" onClick={toMenu}>{tr('Sair para o menu inicial')}</button>
        </Popover>
      )}
      {pop === 'avisos' && (
        <Popover label={tr('Avisos')} side="right" onClose={closePop}>
          <h2 tabIndex={-1}>{tr('Avisos')}</h2>
          {[...notes].reverse().map((n) => <button key={n.text} type="button" onClick={() => { if (n.item) openItem(n.item); setPop(null) }}>{n.text}</button>)}
        </Popover>
      )}
    </main>
  )
}
