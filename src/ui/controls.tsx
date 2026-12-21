import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { useGame, gameCase } from '../app/store'
import { tr } from './i18n'
import { Icon } from './Icon'
import css from './ui.module.css'

export function Button({ primary, className = '', ...rest }: ComponentProps<'button'> & { primary?: boolean }) {
  return <button type="button" className={`${css.btn} ${primary ? css.primary : ''} ${className}`} {...rest} />
}

/** Lista + detalhe. Em janelas estreitas vira uma tela por vez, com botão de voltar. */
export function Split({ top, list, listLabel, detail, footer, open, onBack }: {
  top?: ReactNode; list: ReactNode; listLabel: string; detail: ReactNode; footer?: ReactNode; open: boolean; onBack: () => void
}) {
  return (
    <div className={css.split}>
      {top}
      <div className={css.panes} data-detail={open}>
        <nav className={css.list} aria-label={listLabel}>{list}</nav>
        <div className={css.detail}>
          <div className={css.back}><Button onClick={onBack}><Icon name="voltar" />{tr('Voltar à lista')}</Button></div>
          {/* Rolável por teclado mesmo quando o conteúdo não tem controles. */}
          <div className={css.scroll} tabIndex={0} role="region" aria-label={tr('Conteúdo')}>{detail}</div>
          {footer}
        </div>
      </div>
    </div>
  )
}

export function Row({ current, unread, icon, title, sub, onClick }: {
  current: boolean; unread?: boolean; icon?: ReactNode; title: string; sub?: string; onClick: () => void
}) {
  return (
    <button type="button" className={css.row} aria-current={current} onClick={onClick}>
      {icon}
      <span className={css.rowText}>
        <span className={unread ? css.unread : ''}>{title}{unread && <span className="sr"> ({tr('não lido')})</span>}</span>
        {sub && <small>{sub}</small>}
      </span>
    </button>
  )
}

/** Marca o item aberto como pista. Itens irrelevantes também aceitam a tentativa: decidir é parte do jogo. */
export function MarkFooter({ items }: { items: string[] }) {
  const evidence = useGame((s) => s.progress.evidence)
  const dispatch = useGame((s) => s.dispatch)
  const own = gameCase.evidence.filter((e) => items.includes(e.source))
  const done = own.length > 0 && own.every((e) => evidence.includes(e.id))
  const mark = () => {
    const useful = own.find((e) => !evidence.includes(e.id))
    dispatch({ type: 'collect', item: useful?.source ?? items[0] ?? '' })
  }
  return (
    <div className={css.foot}>
      {done
        ? <span className={css.done}><Icon name="certo" />{tr('Guardado no painel')}</span>
        : <Button primary onClick={mark}>{tr('Marcar como pista')}</Button>}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className={css.empty}>{children}</p>
}

export function Confirm({ title, text, action, onYes, onNo }: { title: string; text: string; action: string; onYes: () => void; onNo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className={css.dialog} aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); onNo() }}>
      <h2 id="confirm-title">{title}</h2>
      <p>{text}</p>
      <div>
        <Button autoFocus onClick={onNo}>{tr('Cancelar')}</Button>
        <Button primary onClick={onYes}>{action}</Button>
      </div>
    </dialog>
  )
}
