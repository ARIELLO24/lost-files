import { useEffect } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Empty, MarkFooter, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import { Icon } from '../ui/Icon'
import css from './apps.module.css'
import { Portrait } from './Portrait'

const isTime = (t: string) => /^\d\d:\d\d$/.test(t)

/** Dia da conversa por extenso, a partir da data do relógio do caso (dd/mm/aaaa). */
function today() {
  const [d, m, y] = gameCase.clock.date.split('/').map(Number)
  if (!d || !m || !y) return tr('Hoje')
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
  const dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${tr('Hoje')} · ${tr(dias[wd] ?? '')}, ${d} ${tr('de')} ${tr(meses[m - 1] ?? '')}`
}

export function Chat() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.mensagens)
  const { setTarget } = useDesktop.getState()
  const threads = gameCase.items.filter((i): i is ItemOf<'chat'> => i.kind === 'chat' && isAvailable(gameCase, progress, i.id))
  const contacts = gameCase.characters.filter((c) => threads.some((t) => t.contact === c.id))
  const contact = contacts.find((c) => c.id === (threads.find((t) => t.id === target)?.contact ?? target))
  const own = threads.filter((t) => t.contact === contact?.id)
  const unreadIds = own.filter((t) => !progress.read.includes(t.id)).map((t) => t.id).join()

  useEffect(() => {
    for (const id of unreadIds.split(',').filter(Boolean)) dispatch({ type: 'read', item: id })
  }, [unreadIds, dispatch])

  const list = contacts.map((c) => {
    const mine = threads.filter((t) => t.contact === c.id)
    const msgs = mine.flatMap((t) => t.messages)
    const last = msgs[msgs.length - 1]
    const unread = mine.filter((t) => !progress.read.includes(t.id)).reduce((n, t) => n + t.messages.filter((m) => m.from === 'contato').length, 0)
    const lastTime = [...msgs].reverse().find((m) => isTime(m.time))?.time
    return (
      <button key={c.id} type="button" className={css.thread} aria-current={c.id === contact?.id} data-unread={unread > 0} onClick={() => { setTarget('mensagens', c.id) }}>
        <Portrait id={c.id} size={40} />
        <span className={css.threadText}>
          <span className={css.threadTop}>
            <span className={css.threadName}>{c.name}</span>
            <time className={css.threadTime} aria-hidden="true">{last && !isTime(last.time) ? tr('agora') : lastTime}</time>
          </span>
          <span className={css.threadLast}>
            <span aria-hidden="true">{last?.from === 'voce' && `${tr('Você')}: `}{last?.text}</span>
            {unread > 0 && <span className={css.badge}>{unread}<span className="sr"> {tr('não lido')}</span></span>}
          </span>
        </span>
      </button>
    )
  })

  let detail = <Empty>{tr('Escolha um contato.')}</Empty>
  if (contact) {
    const msgs = own.flatMap((t) => t.messages.map((m, i) => ({ ...m, key: `${t.id}-${i}` })))
    detail = (
      <article className={css.convo}>
        <header className={css.person}><Portrait id={contact.id} size={44} /><div><h3>{contact.name}</h3><p>{contact.role}</p></div></header>
        <p className={css.day}><span>{today()}</span></p>
        <ol className={css.chat}>
          {msgs.map((m, i) => {
            const mine = m.from === 'voce'
            const first = msgs[i - 1]?.from !== m.from
            const lastOfGroup = msgs[i + 1]?.from !== m.from
            return (
              <li key={m.key} className={`${css.msg} ${mine ? css.mine : css.theirs}`} data-first={first} data-last={lastOfGroup}>
                {!mine && <span className={css.avatar}>{lastOfGroup && <Portrait id={contact.id} size={28} />}</span>}
                <p className={css.bubble}>
                  <span className="sr">{mine ? tr('Você') : contact.name}: </span>{m.text}
                  <small>
                    {isTime(m.time) && m.time}
                    {mine && <span className={css.seen} title={tr('Lida')}><Icon name="certo" size={12} /><Icon name="certo" size={12} /><span className="sr">{tr('lida')}</span></span>}
                  </small>
                </p>
              </li>
            )
          })}
        </ol>
      </article>
    )
  }
  const composer = contact && (
    <div className={css.composer}>
      <input aria-label={tr('Escrever mensagem')} placeholder={tr('Acesso remoto: somente leitura')} disabled />
      <button type="button" aria-label={tr('Enviar')} disabled><Icon name="ir" size={18} /></button>
    </div>
  )
  return <Split listLabel={tr('Contatos')} list={list} detail={detail} open={!!contact} onBack={() => { setTarget('mensagens', undefined) }}
    footer={contact && <>{composer}<MarkFooter items={own.map((t) => t.id)} /></>} />
}
