import { useEffect, useState } from 'react'
import { gameCase, openItem, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { isAvailable } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Empty, MarkFooter, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import { AppIcon } from '../ui/AppIcon'
import { Icon, type IconName } from '../ui/Icon'
import css from './apps.module.css'
import { Body } from './Body'
import { Portrait } from './Portrait'

type Email = ItemOf<'email'>
const boxes = [['entrada', 'Caixa de entrada'], ['enviados', 'Enviados'], ['lixeira', 'Lixeira']] as const
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Endereço fictício da rede da serra, tirado do nome: "Helena Prado" vira helena.prado@serra.rede. */
const address = (name: string) => `${plain(name).trim().replace(/\s+/g, '.')}@serra.rede`
const people = (list: string) => list.split(';').map((n) => n.trim()).filter(Boolean)

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const DIAS_LONGOS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
/** Dia da semana de uma data dd/mm/aaaa, sem depender do fuso de quem joga. */
const weekday = (date: string) => {
  const [d, m, y] = date.slice(0, 10).split('/').map(Number)
  return d && m && y ? new Date(Date.UTC(y, m - 1, d)).getUTCDay() : -1
}
// A prévia pula a saudação ("Helena,") como fazem os programas de e-mail.
const preview = (m: Email) => {
  const lines = m.body.filter((l) => l.trim())
  const first = lines[0] ?? ''
  return (first.trim().endsWith(',') && first.length < 30 ? lines.slice(1) : lines).join(' ')
}

const ACTIONS: [IconName, string][] = [['responder', 'Responder'], ['responderTodos', 'Responder a todos'], ['encaminhar', 'Encaminhar'], ['lixeira', 'Excluir']]

export function Mail() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.correio)
  const { setTarget } = useDesktop.getState()
  const [query, setQuery] = useState('')
  const mails = gameCase.items.filter((i): i is Email => i.kind === 'email' && isAvailable(gameCase, progress, i.id))
  const mail = mails.find((m) => m.id === target)
  const id = mail?.id

  useEffect(() => { if (id) dispatch({ type: 'read', item: id }) }, [id, dispatch])

  const attached = mail ? gameCase.items.filter((i) => mail.attachments.includes(i.id) && isAvailable(gameCase, progress, i.id)) : []
  const q = plain(query.trim())
  const found = mails.filter((m) => q === '' || plain([m.subject, m.from, m.to, ...m.body].join(' ')).includes(q))

  const search = (
    <label className={css.search}><span className="sr">{tr('Pesquisar e-mails')}</span>
      <input className={css.input} type="search" placeholder={tr('Pesquisar e-mails')} value={query} onChange={(e) => { setQuery(e.target.value) }} />
    </label>
  )
  const list = (
    <>
      {search}
      {found.length === 0 && <Empty>{tr('Nenhum e-mail encontrado.')}</Empty>}
      {boxes.map(([box, label]) => {
        const inside = found.filter((m) => m.box === box)
        const unread = inside.filter((m) => !progress.read.includes(m.id)).length
        return inside.length > 0 && (
          <section key={box}>
            <h3 className={css.group}>{tr(label)}{unread > 0 && <span className={css.count}>{unread}<span className="sr"> {tr('não lidos')}</span></span>}</h3>
            {inside.map((m) => {
              const isUnread = !progress.read.includes(m.id)
              const who = box === 'enviados' ? m.to : m.from
              const day = weekday(m.date)
              return (
                <button key={m.id} type="button" className={css.mailRow} aria-current={m.id === id} data-unread={isUnread} onClick={() => { setTarget('correio', m.id) }}>
                  <Portrait name={who} size={36} />
                  <span className={css.mailText}>
                    <span className={css.mailTop}>
                      <span className={css.mailWho}>{box === 'enviados' ? `${tr('Para')}: ${who}` : who}</span>
                      {m.attachments.length > 0 && <span className={css.clip}><Icon name="clipe" size={14} /><span className="sr">{tr('com anexo')}</span></span>}
                      <time className={css.mailDate}>{day >= 0 && `${tr(DIAS[day] ?? '')} `}{m.date.slice(0, 5)}</time>
                    </span>
                    <span className={css.mailSubject}>{m.subject}{isUnread && <span className="sr"> ({tr('não lido')})</span>}</span>
                    <span className={css.mailPreview} aria-hidden="true">{preview(m)}</span>
                  </span>
                </button>
              )
            })}
          </section>
        )
      })}
    </>
  )

  let detail = <Empty>{tr('Escolha um e-mail para ler.')}</Empty>
  if (mail) {
    const day = weekday(mail.date)
    detail = (
      <article className={css.letter}>
        <div className={css.mailActions} role="toolbar" aria-label={tr('Ações do e-mail')}>
          {ACTIONS.map(([icon, label]) => <button key={icon} type="button" disabled title={tr('Acesso remoto: somente leitura')}><Icon name={icon} size={16} />{tr(label)}</button>)}
          <span>{tr('Somente leitura')}</span>
        </div>
        <h3>{mail.subject}</h3>
        <div className={css.sender}>
          <Portrait name={mail.from} size={44} />
          <div className={css.headers}>
            <p><strong>{mail.from}</strong> <span>&lt;{address(mail.from)}&gt;</span></p>
            <p>{tr('Para')}: {people(mail.to).map((p, i) => <span key={p}>{i > 0 && '; '}{p} <span>&lt;{address(p)}&gt;</span></span>)}</p>
            <p><time>{day >= 0 && `${tr(DIAS_LONGOS[day] ?? '')}, `}{mail.date.replace(' ', ', ')}</time></p>
          </div>
        </div>
        <Body lines={mail.body} />
        {attached.length > 0 && (
          <section className={css.attached}>
            <h4><Icon name="clipe" size={14} />{attached.length === 1 ? tr('1 anexo') : tr('{n} anexos', { n: attached.length })}</h4>
            <ul>{attached.map((i) => {
              const label = i.kind === 'page' ? i.title : i.kind === 'document' || i.kind === 'image' ? i.name : i.id
              const type = i.kind === 'image' ? tr('Imagem') : i.kind === 'page' ? tr('Link da rede') : tr('Documento')
              return <li key={i.id}><button type="button" className={css.attachment} onClick={() => { openItem(i.id) }}><AppIcon name={i.kind === 'image' ? 'imagem' : i.kind === 'page' ? 'navegador' : 'documento'} size={28} /><span><strong>{label}</strong><small>{type}</small></span></button></li>
            })}</ul>
          </section>
        )}
      </article>
    )
  }
  return <Split listLabel={tr('E-mails')} list={list} detail={detail} open={!!mail} onBack={() => { setTarget('correio', undefined) }} footer={id && <MarkFooter items={[id]} />} />
}
