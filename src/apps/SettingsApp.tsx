import { useRef, useState, type ChangeEvent } from 'react'
import { gameCase, saveErrorText, useGame } from '../app/store'
import { MAX_IMPORT_BYTES } from '../persistence/save'
import { Button, Confirm } from '../ui/controls'
import { tr } from '../ui/i18n'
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

/** Também aparece no menu inicial, sem as ações que exigem um caso em andamento. */
export function SettingsApp({ inMenu = false }: { inMenu?: boolean }) {
  const s = useGame((g) => g.settings)
  const { setSettings, newGame, importSave, exportSave, toast } = useGame.getState()
  const [error, setError] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [restart, setRestart] = useState(false)
  const file = useRef<HTMLInputElement>(null)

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

  return (
    <div className={css.settings} tabIndex={0} role="region" aria-label={tr('Opções')}>
      {/* A conta do computador, como no topo das configurações do sistema. No menu inicial ainda não há computador. */}
      {!inMenu && (
        <header className={css.account}>
          <Portrait size={64} />
          <div><strong>{gameCase.characters.find((c) => c.id === gameCase.computer.owner)?.name ?? gameCase.computer.user}</strong><span>{tr('Conta local')} · {gameCase.computer.place}</span><span>{tr('Acesso remoto autorizado')}</span></div>
        </header>
      )}
      <section>
        <h3>{tr('Som')}</h3>
        <Slider id="vol-fx" label={tr('Efeitos')} value={s.effectsVolume} min={0} max={1} step={0.1} onChange={(v) => { setSettings({ effectsVolume: v }) }} onDone={() => { play('pista') }} />
        <Slider id="vol-amb" label={tr('Vento ao fundo')} value={s.ambientVolume} min={0} max={1} step={0.1} onChange={(v) => { setSettings({ ambientVolume: v }) }} />
      </section>
      <section>
        <h3>{tr('Leitura e movimento')}</h3>
        <Slider id="txt" label={tr('Tamanho do texto')} value={s.textScale} min={0.9} max={1.5} step={0.1} onChange={(v) => { setSettings({ textScale: Math.round(v * 10) / 10 }) }} />
        <label className={css.check}><input type="checkbox" checked={s.reduceMotion} onChange={(e) => { setSettings({ reduceMotion: e.target.checked }) }} />{tr('Reduzir movimento')}</label>
        <div className={css.field}>
          <label htmlFor="lang">{tr('Idioma')}</label>
          <select id="lang" className={css.input} value={s.locale} onChange={() => { setSettings({ locale: 'pt-BR' }) }}><option value="pt-BR">Português (Brasil)</option></select>
        </div>
      </section>
      <section>
        <h3>{tr('Progresso')}</h3>
        <p>{tr('O jogo salva sozinho neste navegador. Exporte um arquivo para guardar uma cópia ou continuar em outro aparelho.')}</p>
        <div className={css.actions}>
          {!inMenu && <Button onClick={exportFile}>{tr('Exportar progresso')}</Button>}
          <Button onClick={() => file.current?.click()}>{tr('Importar progresso')}</Button>
          {!inMenu && <Button onClick={() => { setRestart(true) }}>{tr('Reiniciar caso')}</Button>}
          <input ref={file} type="file" accept="application/json,.json" hidden aria-label={tr('Arquivo de progresso')} onChange={(e) => { void pick(e) }} />
        </div>
        <p role="alert" className={css.bad}>{error}</p>
      </section>
      {!inMenu && (
        <section>
          <h3>{tr('Teclado')}</h3>
          <p>{tr('F6 alterna entre janelas. Com a barra de título em foco, as setas movem a janela e Shift com setas muda o tamanho.')}</p>
        </section>
      )}
      <section className={css.credits}>
        <h3>{tr('Créditos')}</h3>
        <p>{tr('História, ilustrações, ícones e sons criados para este jogo. Fontes IBM Plex Sans e IBM Plex Mono, sob licença SIL OFL 1.1. Pessoas, lugares, contas e sites são fictícios.')}</p>
      </section>
      {restart && <Confirm title={tr('Reiniciar caso')} text={tr('Todas as pistas, relações e enigmas resolvidos serão apagados. Não dá para desfazer.')} action={tr('Apagar e reiniciar')} onNo={() => { setRestart(false) }} onYes={newGame} />}
      {pending !== null && <Confirm title={tr('Importar progresso')} text={tr('O progresso atual deste navegador será substituído pelo do arquivo.')} action={tr('Substituir')} onNo={() => { setPending(null) }} onYes={doImport} />}
    </div>
  )
}
