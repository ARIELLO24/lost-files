import { useEffect, useState } from 'react'
import day from '../assets/desktop/serra-dia.webp'
import { AppIcon } from '../ui/AppIcon'
import { Button } from '../ui/controls'
import { tr } from '../ui/i18n'
import { play, type Sound } from '../ui/sound'
import css from './startup.module.css'
import { gameCase, useGame } from './store'

/** Duração de cada etapa, em milissegundos: ligar a máquina, entrar na conta e preparar a área de trabalho. */
const POWER = 2600
const SIGN_IN = 2800
const PREPARE = 1600
const END = POWER + SIGN_IN + PREPARE
/** Dentro da entrada, quando a conta é aceita. */
const ACCEPTED = 1300

const sounds: [at: number, sound: Sound][] = [
  ...[500, 580, 900, 1450, 1530, 2100].map((at): [number, Sound] => [at, 'disco']),
  [POWER + ACCEPTED, 'ligar'],
]

/** Marca do sistema: um satélite em volta da serra. */
function Mark() {
  return (
    <svg className={css.mark} viewBox="0 0 160 120" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="80" cy="60" r="30" />
      <path d="m53 73 15-19 10 11 12-17 18 23" strokeLinejoin="round" />
      <g transform="rotate(-18 80 60)">
        <ellipse className={css.orbit} cx="80" cy="60" rx="70" ry="22" strokeWidth="1.5" />
        <circle className={css.satellite} cx="33" cy="43.6" r="5.5" />
      </g>
    </svg>
  )
}

/** Cinco pontos girando, como na espera dos sistemas da época. Parados com movimento reduzido. */
function Spinner() {
  return <div className={css.spinner} aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.11}s` }} />)}</div>
}

/** Inicialização do computador fictício. Só encena: o progresso já está carregado, e dá para pular a qualquer momento. */
export function Startup() {
  const cold = useGame((s) => s.coldStart)
  const reduceSetting = useGame((s) => s.settings.reduceMotion)
  const { enterDesktop } = useGame.getState()
  const [still] = useState(() => reduceSetting || matchMedia('(prefers-reduced-motion: reduce)').matches)
  // Quem está voltando, ou prefere menos movimento, vai direto para a entrada na conta.
  const from = cold && !still ? 0 : POWER
  const [t, setT] = useState(from)

  useEffect(() => {
    let frame = 0
    let last = from
    const began = performance.now()
    const step = (now: number) => {
      const next = from + Math.max(0, now - began)
      for (const [at, sound] of sounds) if (at > last && at <= next) play(sound)
      last = next
      if (next >= END) { enterDesktop(); return }
      setT(next)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') enterDesktop() }
    window.addEventListener('keydown', escape)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', escape)
    }
  }, [from, enterDesktop])

  const signIn = t - POWER
  const stage = signIn < 0 ? 'power' : signIn < SIGN_IN ? 'account' : 'prepare'
  const status = { power: tr('Ligando o computador'), account: signIn < ACCEPTED ? tr('Acesso remoto autorizado') : tr('Bem-vindo'), prepare: tr('Preparando a área de trabalho') }[stage]

  return (
    // O clique em qualquer ponto pula; o botão existe para o teclado e o leitor de tela, e o clique dele sobe até aqui.
    <main className={`${css.screen} ${stage === 'power' ? '' : css.lock}`} onClick={enterDesktop}>
      <h1 className="sr">{tr('Iniciando o computador')}</h1>
      {stage !== 'power' && <img className={css.backdrop} src={day} alt="" />}
      {stage === 'power'
        ? <div className={css.boot}><Mark /><Spinner /></div>
        : (
          <div className={css.account}>
            <AppIcon name="contato" size={176} />
            <p className={css.user}>{stage === 'prepare' ? tr('Preparando a área de trabalho') : gameCase.computer.user}</p>
            {stage === 'account' && <p>{gameCase.computer.place}</p>}
            <div className={css.wait}>{(stage === 'prepare' || signIn >= ACCEPTED) && <Spinner />}<span>{stage === 'prepare' ? '' : status}</span></div>
          </div>
        )}
      <p className="sr" role="status">{status}</p>
      {/* Enter segurado desde o menu não deve pular sozinho. */}
      <Button autoFocus className={css.skip} onKeyDown={(e) => { if (e.repeat) e.preventDefault() }}>{tr('Pular')}</Button>
    </main>
  )
}
