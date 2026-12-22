import { useEffect, useState } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { visibleItems } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Button, Empty, MarkFooter, Row, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import { AppIcon } from '../ui/AppIcon'
import css from './apps.module.css'
import { art } from './art'
import { Body } from './Body'
import { Portrait } from './Portrait'

type FileItem = ItemOf<'document'> | ItemOf<'image'>
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function Files() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.arquivos)
  const { setTarget, open } = useDesktop.getState()
  const [query, setQuery] = useState('')

  const files = visibleItems(gameCase, progress).filter((v): v is { item: FileItem; locked: boolean } => v.item.kind === 'document' || v.item.kind === 'image')
  const q = plain(query.trim())
  // A pesquisa também olha o conteúdo, menos o de arquivos ainda trancados.
  const found = files.filter(({ item, locked }) => q === '' || plain(item.name + ' ' + item.folder + (locked ? '' : ' ' + item.body.join(' '))).includes(q))
  const folders = [...new Set(files.map((f) => f.item.folder))]
  const current = files.find((f) => f.item.id === target)
  const readable = current && !current.locked ? current.item.id : undefined

  useEffect(() => { if (readable) dispatch({ type: 'read', item: readable }) }, [readable, dispatch])

  const owner = gameCase.characters.find((c) => c.id === gameCase.computer.owner)?.name ?? gameCase.computer.user
  const list = (
    <>
      <p className={css.owner}><Portrait size={32} /><span><b>{owner}</b>{tr('Arquivos de usuário')}</span></p>
      <label className={css.search}><span className="sr">{tr('Pesquisar arquivos')}</span>
        <input className={css.input} type="search" placeholder={tr('Pesquisar arquivos')} value={query} onChange={(e) => { setQuery(e.target.value) }} />
      </label>
      {found.length === 0 && <Empty>{tr('Nenhum arquivo encontrado.')}</Empty>}
      {folders.map((folder) => {
        const inside = found.filter((f) => f.item.folder === folder)
        return inside.length > 0 && (
          <details key={folder} className={css.folder} open>
            <summary><AppIcon name="arquivos" />{folder}</summary>
            {inside.map(({ item, locked }) => (
              <Row key={item.id} current={item.id === target} title={item.name} {...(locked ? { sub: tr('trancado') } : {})}
                unread={!locked && !progress.read.includes(item.id)}
                icon={<AppIcon size={24} name={locked ? 'cadeado' : item.kind === 'image' ? 'imagem' : 'documento'} />}
                onClick={() => { setTarget('arquivos', item.id) }} />
            ))}
          </details>
        )
      })}
    </>
  )

  let detail = <Empty>{tr('Escolha um arquivo para ler.')}</Empty>
  if (current) {
    const { item, locked } = current
    detail = (
      <article className={css.doc}>
        <h3>{item.name}</h3>
        <p className={css.meta}>{item.folder} · {tr('modificado em')} {item.modified}</p>
        {locked
          ? <div className={css.locked}><AppIcon name="cadeado" size={52} /><p>{item.lockedNote}</p><Button onClick={() => { open('painel', 'enigmas') }}>{tr('Ver enigmas no Painel')}</Button></div>
          : <>
              {item.kind === 'image' && <figure className={css.photo}><img src={art[item.asset]} alt={item.alt} /></figure>}
              <Body lines={item.body} mono={item.kind === 'document' && item.mono} />
            </>}
      </article>
    )
  }
  const path = current ? [...current.item.folder.split('/'), current.item.name] : []
  return <Split top={<p className={css.address}><span>{tr('Endereço')}</span><b><AppIcon name="arquivos" size={16} />{['Este computador', ...path].map((p, i) => <span key={i}>{i > 0 && <i aria-hidden="true">›</i>} {p}</span>)}</b></p>} listLabel={tr('Pastas e arquivos')} list={list} detail={detail} open={!!current} onBack={() => { setTarget('arquivos', undefined) }}
    footer={readable && <MarkFooter items={[readable]} />} />
}
