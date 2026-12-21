import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { AppIcon } from '../ui/AppIcon'
import { Icon } from '../ui/Icon'
import { useIsMobile } from '../ui/hooks'
import { tr } from '../ui/i18n'
import css from './desktop.module.css'
import { useDesktop, type AppId, type Win } from './store'

const STEP = 24

export function Window({ win, title, active, children }: { win: Win; title: string; active: boolean; children: ReactNode }) {
  const { focus, close, minimize, toggleMax, place } = useDesktop.getState()
  const mobile = useIsMobile()
  const root = useRef<HTMLElement>(null)
  const handle = useRef<HTMLHeadingElement>(null)
  const drag = useRef<{ px: number; py: number; a: number; b: number } | null>(null)

  // Ao ativar a janela, o foco vai para ela, sem roubar de um controle interno.
  useEffect(() => {
    if (active && !root.current?.contains(document.activeElement)) handle.current?.focus({ preventScroll: true })
  }, [active])

  const start = (e: PointerEvent<HTMLElement>, a: number, b: number) => {
    if (mobile || win.max || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, a, b }
  }
  const move = (e: PointerEvent, keys: ['x', 'y'] | ['w', 'h']) => {
    const d = drag.current
    if (d) place(win.id, { [keys[0]]: d.a + e.clientX - d.px, [keys[1]]: d.b + e.clientY - d.py })
  }
  const stop = () => { drag.current = null }

  const onKey = (e: KeyboardEvent) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!dir || mobile || win.max) return
    e.preventDefault()
    const [dx = 0, dy = 0] = dir
    if (e.shiftKey) place(win.id, { w: win.w + dx * STEP, h: win.h + dy * STEP })
    else place(win.id, { x: win.x + dx * STEP, y: win.y + dy * STEP })
  }

  const box = win.max || mobile ? { inset: 0 } : { left: win.x, top: win.y, width: win.w, height: win.h }
  const id: AppId = win.id
  return (
    <section
      ref={root} hidden={win.min} aria-label={title} data-app={id}
      className={`${css.window} ${active ? css.active : ''}`} style={{ ...box, zIndex: win.z }}
      onPointerDownCapture={() => { focus(id) }} onFocusCapture={() => { focus(id) }}
    >
      <header className={css.bar}>
        <h2
          ref={handle} className={css.title} tabIndex={-1} onKeyDown={onKey}
          onPointerDown={(e) => { start(e, win.x, win.y) }} onPointerMove={(e) => { move(e, ['x', 'y']) }} onPointerUp={stop} onPointerCancel={stop}
          onDoubleClick={() => { if (!mobile) toggleMax(id) }}
        >
          <AppIcon name={id} size={16} />{title}
        </h2>
        <button type="button" aria-label={tr('Minimizar')} onClick={() => { minimize(id) }}><Icon name="minimizar" size={14} /></button>
        {!mobile && (
          <button type="button" aria-label={win.max ? tr('Restaurar') : tr('Maximizar')} onClick={() => { toggleMax(id) }}>
            <Icon name={win.max ? 'restaurar' : 'maximizar'} size={14} />
          </button>
        )}
        <button type="button" className={css.close} aria-label={tr('Fechar')} onClick={() => { close(id) }}><Icon name="fechar" size={14} /></button>
      </header>
      <div className={css.body}>{children}</div>
      {!mobile && !win.max && (
        <div className={css.grip} aria-hidden="true" onPointerDown={(e) => { start(e, win.w, win.h) }} onPointerMove={(e) => { move(e, ['w', 'h']) }} onPointerUp={stop} onPointerCancel={stop} />
      )}
    </section>
  )
}
