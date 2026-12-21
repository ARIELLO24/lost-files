import css from './desktop.module.css'

/** Curvas de nível: a serra vista pelo mapa. */
const rings = Array.from({ length: 11 }, (_, i) => i)

export function Wallpaper() {
  return (
    <svg className={css.wallpaper} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="currentColor">
      {rings.map((i) => {
        const k = 1 + i * 0.42
        return (
          <g key={i} strokeWidth={(i % 4 === 0 ? 2 : 1) / k}>
            <path transform={`translate(850 330) scale(${k})`} d="M-70-20C-60-70 10-80 50-52S96 30 48 52-20 40-50 34-78 14-70-20z" strokeWidth="inherit" />
            <path transform={`translate(250 700) scale(${k * 0.8})`} d="M-60 0C-50-50 0-60 40-40S80 20 40 40-70 40-60 0z" strokeWidth="inherit" />
          </g>
        )
      })}
    </svg>
  )
}
