import { useEffect } from 'react'
import { Desktop } from '../desktop/Desktop'
import desktopCss from '../desktop/desktop.module.css'
import { Button } from '../ui/controls'
import { setLocale, tr } from '../ui/i18n'
import { listenToMouse, setVolumes, startAudio } from '../ui/sound'
import { ElsewhereDialog } from './ElsewhereDialog'
import { EndingScreen } from './EndingScreen'
import { Menu } from './Menu'
import { Startup } from './Startup'
import { useGame } from './store'

export function App() {
  const phase = useGame((s) => s.phase)
  const ending = useGame((s) => s.progress.ending)
  const elsewhere = useGame((s) => s.elsewhere)
  const notice = useGame((s) => s.notice)
  const settings = useGame((s) => s.settings)
  const { boot, dismissNotice } = useGame.getState()

  useEffect(() => { void boot() }, [boot])
  useEffect(listenToMouse, [])
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--text-scale', String(settings.textScale))
    root.dataset.reduceMotion = String(settings.reduceMotion)
    setLocale(settings.locale)
    // Com o jogo no menu ou iniciando, o vento para; os efeitos continuam para testar o volume.
    setVolumes(settings.effectsVolume, phase === 'jogando' ? settings.ambientVolume : 0)
    if (phase === 'jogando') startAudio()
  }, [settings, phase])

  return (
    <>
      {notice && <div className={desktopCss.notice} role="alert"><p>{notice}</p><Button onClick={dismissNotice}>{tr('Entendi')}</Button></div>}
      {phase === 'menu' && <Menu />}
      {phase === 'iniciando' && <Startup />}
      {phase === 'jogando' && <Desktop />}
      {phase === 'jogando' && ending && <EndingScreen key={ending} id={ending} />}
      {phase === 'jogando' && elsewhere && <ElsewhereDialog />}
    </>
  )
}
