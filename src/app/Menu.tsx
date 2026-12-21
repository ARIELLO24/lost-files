import { useState } from 'react'
import { SettingsApp } from '../apps/SettingsApp'
import { Wallpaper } from '../desktop/Wallpaper'
import { Button, Confirm } from '../ui/controls'
import { tr } from '../ui/i18n'
import { startAudio } from '../ui/sound'
import css from './app.module.css'
import { gameCase, useGame } from './store'

export function Menu() {
  const hasSave = useGame((s) => s.hasSave)
  const { newGame, resumeGame } = useGame.getState()
  const [view, setView] = useState<'inicio' | 'intro' | 'opcoes'>('inicio')
  const [ask, setAsk] = useState(false)
  const begin = (action: () => void) => () => { startAudio(); action() }

  return (
    <main className={css.menu}>
      <Wallpaper />
      {view === 'inicio' && (
        <div className={css.start}>
          <h1><small>Lost Files</small>{gameCase.title}</h1>
          <p>{gameCase.tagline}</p>
          <div className={css.options}>
            {hasSave && <Button primary className={css.big} onClick={begin(() => { void resumeGame() })}>{tr('Continuar')}</Button>}
            <Button primary={!hasSave} className={hasSave ? '' : css.big} onClick={() => { if (hasSave) setAsk(true); else setView('intro') }}>{tr('Novo caso')}</Button>
            <Button onClick={() => { setView('opcoes') }}>{tr('Configurações')}</Button>
          </div>
        </div>
      )}
      {view !== 'inicio' && (
        <div className={css.sub}>
          <div className={css.sheet}>
            <header><h2>{view === 'intro' ? gameCase.title : tr('Configurações')}</h2><Button onClick={() => { setView('inicio') }}>{tr('Voltar')}</Button></header>
            {view === 'intro'
              ? <div className={css.intro}>{gameCase.intro.map((t) => <p key={t}>{t}</p>)}<div><Button primary autoFocus onClick={begin(newGame)}>{tr('Conectar ao computador')}</Button></div></div>
              : <SettingsApp inMenu />}
          </div>
        </div>
      )}
      {ask && <Confirm title={tr('Novo caso')} text={tr('Você tem uma investigação em andamento. Começar de novo apaga esse progresso.')} action={tr('Começar de novo')} onNo={() => { setAsk(false) }} onYes={() => { setAsk(false); setView('intro') }} />}
    </main>
  )
}
