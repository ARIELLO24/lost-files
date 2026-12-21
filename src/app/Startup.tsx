import { useEffect, useState } from 'react'
import { Button } from '../ui/controls'
import { tr } from '../ui/i18n'
import { play, type Sound } from '../ui/sound'
import css from './startup.module.css'
import { gameCase, useGame } from './store'

/** Duração de cada etapa, em milissegundos: verificação da máquina, abertura do sistema e boas-vindas. */
const CHECK = 3400
const LOADING = 2800
const WELCOME = 1500
const END = CHECK + LOADING + WELCOME

const MEMORY_KB = 262144
/** Nada aqui é pista: datas e horas ficam de fora de propósito. */
const checks: [at: number, label: string, value: string][] = [
  [1300, 'Disco principal', '40 GB'],
  [1650, 'Leitor de CD', 'vazio'],
  [1900, 'Teclado e mouse', 'certo'],
  [2250, 'Rede da estação', 'conectada'],
  [2650, 'Acesso remoto', 'autorizado'],
]
const loading: [at: number, text: string][] = [
  [0, 'Carregando o sistema'],
  [900, 'Abrindo os arquivos'],
  [1900, 'Preparando a área de trabalho'],
]
const sounds: [at: number, sound: Sound][] = [
  [250, 'bipe'],
  ...[1250, 1330, 1480, 1620, 1700, 1880, 2200, 2290, 2600, 2720, 2790, 3000, CHECK + 300, CHECK + 380, CHECK + 850, CHECK + 1500, CHECK + 1570, CHECK + 2100].map((at): [number, Sound] => [at, 'disco']),
  [CHECK + LOADING, 'ligar'],
]
const BLOCKS = 16

/** Marca do sistema: um satélite em volta da serra. `angle` em radianos. */
function Mark({ angle }: { angle: number }) {
  return (
    <svg className={css.mark} viewBox="0 0 160 120" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="80" cy="60" r="30" />
      <path d="m53 73 15-19 10 11 12-17 18 23" strokeLinejoin="round" />
      <g transform="rotate(-18 80 60)">
        <ellipse className={css.orbit} cx="80" cy="60" rx="70" ry="22" strokeWidth="1.5" />
        <circle className={css.satellite} cx={80 + 70 * Math.cos(angle)} cy={60 + 22 * Math.sin(angle)} r="5.5" />
      </g>
    </svg>
  )
}

/** Inicialização do computador fictício. Só encena: o progresso já está carregado, e dá para pular a qualquer momento. */
export function Startup() {
  const cold = useGame((s) => s.coldStart)
  const reduceSetting = useGame((s) => s.settings.reduceMotion)
  const { enterDesktop } = useGame.getState()
  const [still] = useState(() => reduceSetting || matchMedia('(prefers-reduced-motion: reduce)').matches)
  // Quem está voltando, ou prefere menos movimento, vai direto para a abertura do sistema.
  const from = cold && !still ? 0 : CHECK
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

  const memory = Math.min(MEMORY_KB, Math.floor((Math.max(0, t - 350) / 800) * 64) * (MEMORY_KB / 64))
  const inSystem = t - CHECK
  const welcome = inSystem >= LOADING

  return (
    // O clique em qualquer ponto pula; o botão existe para o teclado e o leitor de tela, e o clique dele sobe até aqui.
    <main className={css.screen} onClick={enterDesktop}>
      <h1 className="sr">{tr('Iniciando o computador')}</h1>
      {inSystem < 0 && (
        <div className={css.check}>
          <p className={css.maker}>{tr('Órbita Sistemas')}<small>{tr('Verificação da máquina')}</small></p>
          <dl>
            {t >= 350 && <div><dt>{tr('Memória')}</dt><dd>{memory} KB</dd></div>}
            {checks.map(([at, label, value]) => t >= at && <div key={label}><dt>{tr(label)}</dt><dd>{tr(value)}</dd></div>)}
          </dl>
          {t >= 3000 && <p>{tr('Tudo certo. Iniciando Órbita 2003.')}</p>}
          <span className={css.cursor} aria-hidden="true" />
        </div>
      )}
      {inSystem >= 0 && (
        <div className={css.splash}>
          <Mark angle={still ? -0.6 : inSystem / 420} />
          <p className={css.name}>Órbita <span>2003</span></p>
          {welcome
            ? <p className={css.welcome}>{gameCase.computer.user}<small>{gameCase.computer.place}</small></p>
            : (
              <div className={css.progress}>
                <div className={css.blocks} aria-hidden="true">
                  {Array.from({ length: BLOCKS }, (_, i) => <i key={i} data-on={inSystem / (LOADING - 250) >= (i + 1) / BLOCKS} />)}
                </div>
                <p>{tr(loading.findLast(([at]) => inSystem >= at)?.[1] ?? '')}</p>
              </div>
            )}
        </div>
      )}
      {/* Enter segurado desde o menu não deve pular sozinho. */}
      <Button autoFocus className={css.skip} onKeyDown={(e) => { if (e.repeat) e.preventDefault() }}>{tr('Pular')}</Button>
    </main>
  )
}
