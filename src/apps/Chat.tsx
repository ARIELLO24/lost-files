import { useEffect } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Empty, MarkFooter, Row, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import { art } from './art'
import css from './apps.module.css'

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

  const list = contacts.map((c) => (
    <Row key={c.id} current={c.id === contact?.id} title={c.name} sub={c.role} icon={<img className={css.face} src={art[c.portrait]} alt="" width={38} height={38} />}
      unread={threads.some((t) => t.contact === c.id && !progress.read.includes(t.id))} onClick={() => { setTarget('mensagens', c.id) }} />
  ))
  const detail = contact ? (
    <article className={css.doc}>
      <header className={css.person}><img className={css.face} src={art[contact.portrait]} alt="" width={64} height={64} /><div><h3>{contact.name}</h3><p>{contact.role}</p></div></header>
      <ol className={css.chat}>
        {own.flatMap((t) => t.messages.map((m, i) => (
          <li key={`${t.id}-${i}`} className={`${css.msg} ${m.from === 'voce' ? css.mine : ''}`}>
            <span className="sr">{m.from === 'voce' ? tr('Você') : contact.name}: </span>{m.text}<small>{m.time}</small>
          </li>
        )))}
      </ol>
    </article>
  ) : <Empty>{tr('Escolha um contato.')}</Empty>
  return <Split listLabel={tr('Contatos')} list={list} detail={detail} open={!!contact} onBack={() => { setTarget('mensagens', undefined) }}
    footer={contact && <MarkFooter items={own.map((t) => t.id)} />} />
}
