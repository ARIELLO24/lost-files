import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { gameCase, saveErrorText, useGame } from '../app/store'
import { MAX_IMPORT_BYTES } from '../persistence/save'
import { Button, Confirm } from '../ui/controls'
import { tr } from '../ui/i18n'
import { Icon, type IconName } from '../ui/Icon'
import { play } from '../ui/sound'
import css from './apps.module.css'
import { Portrait } from './Portrait'

function Slider({ id, label, value, min, max, step, onChange, onDone }: {
  id: string; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; onDone?: () => void
}) {
  return (
    <div className={css.field}>
      <label htmlFor={id}>{label}: {Math.round(value * 100)}%</label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => { onChange(Number(e.target.value)) }} onPointerUp={onDone} onKeyUp={onDone} />
    </div>
  )
}

type Page = 'inicio' | 'som' | 'acesso' | 'idioma' | 'progresso' | 'teclado' | 'sobre'
const PAGES: { id: Exclude<Page, 'inicio'>; icon: IconName; title: string; hint: string }[] = [
  { id: 'som', icon: 'som', title: 'Som', hint: 'Efeitos e vento ao fundo' },
  { id: 'acesso', icon: 'acesso', title: 'Facilidade de acesso', hint: 'Tamanho do texto e movimento' },
  { id: 'idioma', icon: 'globo', title: 'Hora e idioma', hint: 'Idioma e região' },
  { id: 'progresso', icon: 'recarregar', title: 'Progresso', hint: 'Exportar, importar e reiniciar' },
  { id: 'teclado', icon: 'teclado', title: 'Teclado', hint: 'Atalhos das janelas e do terminal' },
  { id: 'sobre', icon: 'info', title: 'Sobre', hint: 'Este computador e créditos' },
]
const KEYS: [string, string][] = [
  ['F6', 'Alterna entre as janelas abertas'],
  ['Setas', 'Movem a janela, com a barra de título em foco'],
  ['Shift + setas', 'Mudam o tamanho da janela, com a barra de título em foco'],
  ['Esc', 'Fecha o menu Órbita e o painel de avisos'],
  ['Tab', 'No Terminal, completa comandos e nomes'],
  ['Ctrl + L', 'No Terminal, limpa a tela'],
]

/** Também aparece no menu inicial, numa página só e sem as ações que exigem um caso em andamento. */
export function SettingsApp({ inMenu = false }: { inMenu?: boolean }) {
  const s = useGame((g) => g.settings)
  const { setSettings, newGame, importSave, exportSave, toast } = useGame.getState()
  const [error, setError] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [restart, setRestart] = useState(false)
  const [page, setPage] = useState<Page>('inicio')
  const file = useRef<HTMLInputElement>(null)
  const owner = gameCase.characters.find((c) => c.id === gameCase.computer.owner)?.name ?? gameCase.computer.user

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'lost-files-progresso.json'
    a.click()
    URL.revokeObjectURL(url)
    toast(tr('Progresso exportado.'), 'bom')
  }
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setError('')
    if (f.size > MAX_IMPORT_BYTES) { setError(tr('Arquivo grande demais para ser um progresso do jogo.')); return }
    setPending(await f.text())
  }
  const doImport = () => {
    const result = importSave(pending ?? '')
    setPending(null)
    if (!result.ok) setError(result.reason === 'corrupt' ? tr('Este arquivo não é um progresso válido do jogo. Nada foi alterado.') : saveErrorText(result.reason))
  }

  const language = (
    <div className={css.field}>
      <label htmlFor="lang">{tr('Idioma')}</label>
      <select id="lang" className={css.input} value={s.locale} onChange={() => { setSettings({ locale: 'pt-BR' }) }}><option value="pt-BR">Português (Brasil)</option></select>
    </div>
  )
  const sound = <Section title={tr('Som')} key="som">
    <Slider id="vol-fx" label={tr('Efeitos')} value={s.effectsVolume} min={0} max={1} step={0.1} onChange={(v) => { setSettings({ effectsVolume: v }) }} onDone={() => { play('pista') }} />
    <Slider id="vol-amb" label={tr('Vento ao fundo')} value={s.ambientVolume} min={0} max={1} step={0.1} onChange={(v) => { setSettings({ ambientVolume: v }) }} />
  </Section>
  const access = <Section title={inMenu ? tr('Leitura e movimento') : tr('Facilidade de acesso')} key="acesso">
    <Slider id="txt" label={tr('Tamanho do texto')} value={s.textScale} min={0.9} max={1.5} step={0.1} onChange={(v) => { setSettings({ textScale: Math.round(v * 10) / 10 }) }} />
    {!inMenu && <p className={css.sample} aria-hidden="true">{tr('Texto de exemplo: o sinal aparece a cada 11 minutos.')}</p>}
    <label className={`${css.check} ${css.toggle}`}>
      <input type="checkbox" checked={s.reduceMotion} onChange={(e) => { setSettings({ reduceMotion: e.target.checked }) }} />
      <span className={css.switch} aria-hidden="true" />{tr('Reduzir movimento')}
      <small aria-hidden="true">{s.reduceMotion ? tr('Ativado') : tr('Desativado')}</small>
    </label>
    {inMenu && language}
  </Section>
  const progress = <Section title={tr('Progresso')} key="progresso">
    <p>{tr('O jogo salva sozinho neste navegador. Exporte um arquivo para guardar uma cópia ou continuar em outro aparelho.')}</p>
    <div className={css.actions}>
      {!inMenu && <Button onClick={exportFile}>{tr('Exportar progresso')}</Button>}
      <Button onClick={() => file.current?.click()}>{tr('Importar progresso')}</Button>
      <input ref={file} type="file" accept="application/json,.json" hidden aria-label={tr('Arquivo de progresso')} onChange={(e) => { void pick(e) }} />
    </div>
    <p role="alert" className={css.bad}>{error}</p>
    {!inMenu && <>
      <h4 className={css.subhead}>{tr('Recomeçar')}</h4>
      <p>{tr('Apaga as pistas, relações e enigmas deste caso e volta ao começo.')}</p>
      <div className={css.actions}><Button onClick={() => { setRestart(true) }}>{tr('Reiniciar caso')}</Button></div>
    </>}
  </Section>
  const credits = <Section title={tr('Créditos')} key="creditos" small={!inMenu}>
    <p>{tr('História, ilustrações, ícones e sons criados para este jogo. Fontes IBM Plex Sans e IBM Plex Mono, sob licença SIL OFL 1.1. Pessoas, lugares, contas e sites são fictícios.')}</p>
  </Section>
  const dialogs = <>
    {restart && <Confirm title={tr('Reiniciar caso')} text={tr('Todas as pistas, relações e enigmas resolvidos serão apagados. Não dá para desfazer.')} action={tr('Apagar e reiniciar')} onNo={() => { setRestart(false) }} onYes={newGame} />}
    {pending !== null && <Confirm title={tr('Importar progresso')} text={tr('O progresso atual deste navegador será substituído pelo do arquivo.')} action={tr('Substituir')} onNo={() => { setPending(null) }} onYes={doImport} />}
  </>

  if (inMenu) {
    return <div className={css.settings} tabIndex={0} role="region" aria-label={tr('Opções')}>{sound}{access}{progress}{credits}{dialogs}</div>
  }

  const account = (
    <header className={css.account}>
      <Portrait size={64} />
      <div><strong>{owner}</strong><span>{tr('Conta local')} · {gameCase.computer.place}</span><span>{tr('Acesso remoto autorizado')}</span></div>
    </header>
  )
  const content: Record<Page, ReactNode> = {
    inicio: <>
      {account}
      <div className={css.tiles}>
        {PAGES.map((p) => (
          <button key={p.id} type="button" className={css.tile} onClick={() => { setPage(p.id) }}>
            <Icon name={p.icon} size={30} /><span><strong>{tr(p.title)}</strong><small>{tr(p.hint)}</small></span>
          </button>
        ))}
      </div>
    </>,
    som: sound,
    acesso: access,
    idioma: <Section title={tr('Hora e idioma')}>{language}<dl className={css.specs}><div><dt>{tr('Região')}</dt><dd>Brasil</dd></div><div><dt>{tr('Formato de data')}</dt><dd>dd/mm/aaaa</dd></div></dl></Section>,
    progresso: progress,
    teclado: <Section title={tr('Teclado')}>
      <table className={css.keys}><tbody>{KEYS.map(([k, what]) => <tr key={k}><th scope="row"><kbd>{tr(k)}</kbd></th><td>{tr(what)}</td></tr>)}</tbody></table>
    </Section>,
    sobre: <>
      <Section title={tr('Sobre')}>
        <dl className={css.specs}>
          <div><dt>{tr('Nome do dispositivo')}</dt><dd>{gameCase.computer.user}</dd></div>
          <div><dt>{tr('Local')}</dt><dd>{gameCase.computer.place}</dd></div>
          <div><dt>{tr('Usuário')}</dt><dd>{owner}</dd></div>
          <div><dt>{tr('Sistema')}</dt><dd>Órbita 2.4</dd></div>
          <div><dt>{tr('Conexão')}</dt><dd>{tr('Rede interna da serra, sem internet')}</dd></div>
        </dl>
      </Section>
      {credits}
    </>,
  }

  return (
    <div className={css.sysWrap}>
    <div className={css.sys}>
      <nav className={css.sysNav} aria-label={tr('Categorias')}>
        <button type="button" className={css.sysHome} aria-current={page === 'inicio'} onClick={() => { setPage('inicio') }}><Icon name="casa" size={18} />{tr('Início')}</button>
        {PAGES.map((p) => (
          <button key={p.id} type="button" aria-current={page === p.id} onClick={() => { setPage(p.id) }}><Icon name={p.icon} size={18} />{tr(p.title)}</button>
        ))}
      </nav>
      <div className={css.settings} tabIndex={0} role="region" aria-label={tr('Opções')}>
        {page !== 'inicio' && <>
          <button type="button" className={css.sysBack} onClick={() => { setPage('inicio') }}><Icon name="voltar" size={16} />{tr('Configurações')}</button>
          <p className={css.crumb}>{tr('Configurações')}</p>
        </>}
        {content[page]}
      </div>
      {dialogs}
    </div>
    </div>
  )
}

function Section({ title, small = false, children }: { title: string; small?: boolean; children: ReactNode }) {
  return <section className={small ? css.minor : undefined}><h3>{title}</h3>{children}</section>
}
