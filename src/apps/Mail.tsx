import { useEffect } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Empty, MarkFooter, Row, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import css from './apps.module.css'
import { Body } from './Body'

const boxes = [['entrada', 'Caixa de entrada'], ['enviados', 'Enviados'], ['lixeira', 'Lixeira']] as const

export function Mail() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.correio)
  const { setTarget } = useDesktop.getState()
  const mails = gameCase.items.filter((i): i is ItemOf<'email'> => i.kind === 'email' && isAvailable(gameCase, progress, i.id))
  const mail = mails.find((m) => m.id === target)
  const id = mail?.id

  useEffect(() => { if (id) dispatch({ type: 'read', item: id }) }, [id, dispatch])

  const list = boxes.map(([box, label]) => (
    <section key={box}>
      <h3 className={css.group}>{tr(label)}</h3>
      {mails.filter((m) => m.box === box).map((m) => (
        <Row key={m.id} current={m.id === id} unread={!progress.read.includes(m.id)} title={m.subject}
          sub={`${box === 'enviados' ? tr('Para') + ' ' + m.to : m.from}, ${m.date.slice(0, 5)}`} onClick={() => { setTarget('correio', m.id) }} />
      ))}
    </section>
  ))
  const detail = mail ? (
    <article className={css.doc}>
      <h3>{mail.subject}</h3>
      <dl className={css.meta}>
        <div><dt>{tr('De')}</dt><dd>{mail.from}</dd></div>
        <div><dt>{tr('Para')}</dt><dd>{mail.to}</dd></div>
        <div><dt>{tr('Data')}</dt><dd>{mail.date}</dd></div>
      </dl>
      <Body lines={mail.body} />
    </article>
  ) : <Empty>{tr('Escolha um e-mail para ler.')}</Empty>
  return <Split listLabel={tr('E-mails')} list={list} detail={detail} open={!!mail} onBack={() => { setTarget('correio', undefined) }} footer={id && <MarkFooter items={[id]} />} />
}
