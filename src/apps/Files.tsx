import { useEffect, useState, type CSSProperties } from 'react'
import { gameCase, useGame } from '../app/store'
import { useDesktop } from '../desktop/store'
import { visibleItems } from '../engine/engine'
import type { ItemOf } from '../engine/schema'
import { Button, Empty, MarkFooter, Row, Split } from '../ui/controls'
import { tr } from '../ui/i18n'
import { AppIcon } from '../ui/AppIcon'
import { Icon } from '../ui/Icon'
import css from './apps.module.css'
import { art } from './art'
import { Body } from './Body'
import { Portrait } from './Portrait'

type FileItem = ItemOf<'document'> | ItemOf<'image'>
interface Visible { item: FileItem; locked: boolean }
interface Folder { name: string; path: string; files: Visible[]; children: Folder[] }

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const ext = (name: string) => /\.(\w+)$/.exec(name)?.[1]?.toLowerCase() ?? ''
const TYPES: Record<string, string> = { txt: 'Documento de Texto', log: 'Arquivo LOG', jpg: 'Imagem JPEG', png: 'Imagem PNG' }
const typeOf = (name: string) => tr(TYPES[ext(name)] ?? 'Arquivo')
/** Tamanho no formato do Windows (KB arredondado para cima). Imagens ganham um tamanho fixo plausível, tirado do nome. */
const sizeOf = ({ item }: Visible) => {
  const bytes = item.kind === 'image'
    ? 40_000 + [...item.name].reduce((n, c) => n + c.charCodeAt(0) * 97, 0) % 180_000
    : new TextEncoder().encode(item.body.join('\r\n')).length
  return `${Math.max(1, Math.ceil(bytes / 1024)).toLocaleString('pt-BR')} KB`
}
const iconOf = ({ item, locked }: Visible) => (locked ? 'cadeado' : item.kind === 'image' ? 'imagem' : 'documento')

/** Monta a árvore de pastas a partir dos caminhos ("Documentos/Sinal"). */
function tree(files: Visible[]): Folder[] {
  const root: Folder = { name: '', path: '', files: [], children: [] }
  for (const f of files) {
    let node = root
    for (const part of f.item.folder.split('/')) {
      const path = node.path ? `${node.path}/${part}` : part
      let next = node.children.find((c) => c.path === path)
      if (!next) { next = { name: part, path, files: [], children: [] }; node.children.push(next) }
      node = next
    }
    node.files.push(f)
  }
  return root.children
}
/** Pastas do sistema têm ícone próprio, como no Windows. */
const folderIcon = (name: string) => (name === 'Lixeira' ? 'lixeira' : name === 'Downloads' ? 'downloads' : 'arquivos')
const count = (f: Folder): number => f.files.length + f.children.reduce((n, c) => n + count(c), 0)

export function Files() {
  const progress = useGame((s) => s.progress)
  const { dispatch } = useGame.getState()
  const target = useDesktop((s) => s.target.arquivos)
  const { setTarget, open } = useDesktop.getState()
  const [query, setQuery] = useState('')
  const [trail, setTrail] = useState<{ stack: (string | undefined)[]; pos: number }>({ stack: [target], pos: 0 })
  // O arquivo aberto também muda por fora (Painel, anexos): registra a visita na própria renderização.
  if (trail.stack[trail.pos] !== target) setTrail({ stack: [...trail.stack.slice(0, trail.pos + 1), target], pos: trail.pos + 1 })

  const files = visibleItems(gameCase, progress).filter((v): v is Visible => v.item.kind === 'document' || v.item.kind === 'image')
  const q = plain(query.trim())
  // A pesquisa também olha o conteúdo, menos o de arquivos ainda trancados.
  const found = files.filter(({ item, locked }) => q === '' || plain(item.name + ' ' + item.folder + (locked ? '' : ' ' + item.body.join(' '))).includes(q))
  const current = files.find((f) => f.item.id === target)
  const readable = current && !current.locked ? current.item.id : undefined

  useEffect(() => { if (readable) dispatch({ type: 'read', item: readable }) }, [readable, dispatch])

  const step = (d: number) => {
    const pos = trail.pos + d
    if (pos < 0 || pos >= trail.stack.length) return
    setTrail({ ...trail, pos })
    setTarget('arquivos', trail.stack[pos])
  }
  const owner = gameCase.characters.find((c) => c.id === gameCase.computer.owner)?.name ?? gameCase.computer.user

  const branch = (f: Folder, depth: number) => (
    <details key={f.path} className={css.folder} open style={{ '--depth': depth } as CSSProperties}>
      <summary><AppIcon name={folderIcon(f.name)} />{f.name}<span className={css.folderCount}>{count(f)}</span></summary>
      {f.children.map((c) => branch(c, depth + 1))}
      {f.files.map((v) => (
        <Row key={v.item.id} current={v.item.id === target} title={v.item.name} {...(v.locked ? { sub: tr('trancado') } : {})}
          unread={!v.locked && !progress.read.includes(v.item.id)}
          icon={<AppIcon size={22} name={iconOf(v)} />}
          onClick={() => { setTarget('arquivos', v.item.id) }} />
      ))}
    </details>
  )
  const list = (
    <>
      <p className={css.owner}><Portrait size={32} /><span><b>{owner}</b>{tr('Arquivos de usuário')}</span></p>
      {found.length === 0 && <Empty>{tr('Nenhum arquivo encontrado.')}</Empty>}
      <div className={css.tree}>{tree(found).map((f) => branch(f, 0))}</div>
    </>
  )

  let detail = (
    // Sem arquivo aberto: a lista de detalhes, como o modo de exibição do Windows. As linhas repetem a árvore, que já é navegável por teclado.
    found.length === 0 ? <Empty>{tr('Nenhum arquivo encontrado.')}</Empty> : (
      <table className={css.details}>
        <thead><tr><th>{tr('Nome')}</th><th>{tr('Data de modificação')}</th><th>{tr('Tipo')}</th><th>{tr('Tamanho')}</th></tr></thead>
        {[...new Set(found.map((f) => f.item.folder))].map((folder) => (
          <tbody key={folder}>
            <tr className={css.detailsGroup}><th colSpan={4} scope="colgroup">{folder}</th></tr>
            {found.filter((f) => f.item.folder === folder).map((v) => (
              <tr key={v.item.id} onClick={() => { setTarget('arquivos', v.item.id) }}>
                <td><span className={css.fileName}><AppIcon size={18} name={iconOf(v)} />{v.item.name}</span></td>
                <td>{v.item.modified}</td><td>{typeOf(v.item.name)}</td><td className={css.num}>{v.locked ? '—' : sizeOf(v)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    )
  )
  if (current) {
    const { item, locked } = current
    detail = (
      <article className={css.doc}>
        <header className={css.fileHead}>
          <AppIcon name={iconOf(current)} size={40} />
          <div><h3>{item.name}</h3><p>{typeOf(item.name)} · {locked ? tr('trancado') : sizeOf(current)} · {tr('modificado em')} {item.modified}</p></div>
        </header>
        {locked
          ? <div className={css.locked}><AppIcon name="cadeado" size={52} /><p>{item.lockedNote}</p><Button onClick={() => { open('painel', 'enigmas') }}>{tr('Ver enigmas no Painel')}</Button></div>
          : <>
              {item.kind === 'image' && <figure className={css.photo}><img src={art[item.asset]} alt={item.alt} decoding="async" /></figure>}
              <Body lines={item.body} mono={item.kind === 'document' && item.mono} />
            </>}
      </article>
    )
  }
  const path = current ? [...current.item.folder.split('/'), current.item.name] : []
  const top = (
    <div className={css.explorerBar}>
      <button type="button" className={css.tool} aria-label={tr('Voltar')} title={tr('Voltar')} disabled={trail.pos === 0} onClick={() => { step(-1) }}><Icon name="voltar" /></button>
      <button type="button" className={css.tool} aria-label={tr('Avançar')} title={tr('Avançar')} disabled={trail.pos >= trail.stack.length - 1} onClick={() => { step(1) }}><Icon name="avancar" /></button>
      <button type="button" className={css.tool} aria-label={tr('Subir para a pasta')} title={tr('Subir para a pasta')} disabled={!current} onClick={() => { setTarget('arquivos', undefined) }}><Icon name="subir" /></button>
      <p className={css.address}><span className="sr">{tr('Endereço')}</span><b><AppIcon name="arquivos" size={16} />{['Este computador', ...path].map((p, i) => <span key={i}>{i > 0 && <i aria-hidden="true">›</i>} {p}</span>)}</b></p>
      <label className={css.fileSearch}><span className="sr">{tr('Pesquisar arquivos')}</span>
        <input type="search" placeholder={tr('Pesquisar em Este computador')} value={query} onChange={(e) => { setQuery(e.target.value) }} />
        <Icon name="lupa" size={15} />
      </label>
    </div>
  )
  const status = current
    ? tr('{n} itens · 1 item selecionado', { n: files.length })
    : q ? tr('{n} de {t} itens', { n: found.length, t: files.length }) : tr('{n} itens', { n: files.length })
  return (
    <div className={css.explorer}>
      <Split top={top} listLabel={tr('Pastas e arquivos')} list={list} detail={detail} open={!!current} onBack={() => { setTarget('arquivos', undefined) }}
        footer={readable && <MarkFooter items={[readable]} />} />
      <p className={css.statusBar}>{status}</p>
    </div>
  )
}
