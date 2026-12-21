import css from './desktop.module.css'

const W = 1200
const H = 800

/** Onda triangular de 0 a 1: dá a quebra seca de uma crista de serra. Tudo é calculado, então a paisagem é sempre a mesma. */
const tri = (x: number) => Math.abs((((x % 1) + 1) % 1) * 2 - 1)
const height = (x: number, base: number, amp: number, freq: number, phase: number) =>
  base - amp * (0.64 * tri((x / W) * freq + phase) + 0.25 * tri((x / W) * freq * 2.7 + phase * 3) + 0.11 * tri((x / W) * freq * 7.3 + phase * 5))
const ridge = (base: number, amp: number, freq: number, phase: number) => {
  let d = `M0 ${H}`
  for (let x = 0; x <= W; x += 8) d += `L${x} ${height(x, base, amp, freq, phase).toFixed(1)}`
  return `${d}L${W} ${H}z`
}

const sky = [['#15394b', 0], ['#1b485b', 120], ['#23596b', 215], ['#30707c', 290], ['#4f8a89', 348], ['#8aa58d', 392], ['#cdb583', 426], ['#efb469', 454], ['#f59a58', 480]] as const
const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 337 + 61) % W, y: (i * i * 23 + i * 41) % 250, r: i % 7 === 0 ? 1.9 : 1.1 }))

const far = ridge(560, 190, 1.7, 0.42)
const middle = ridge(640, 170, 2.3, 0.16)
const near = [745, 130, 1.5, 0.3] as const
const front = [800, 90, 2.1, 0.72] as const

/** Araucárias: tronco reto e copa em taça. */
const trees = [[24, 1.5], [78, 1.05], [128, 1.3], [214, 0.9], [395, 0.95], [452, 1.25], [905, 1.1], [962, 1.45], [1030, 0.95], [1100, 1.6], [1165, 1.15]] as const
const crown = 'M-3 6h6l-1-62h-4zM-34-66q5 11 34 12 29-1 34-12-5 5-13 4 2-5-2-8-3 6-10 6 0-6-5-9-1 6-4 8-3-2-4-8-5 3-5 9-7 0-10-6-4 3-2 8-8 1-13-4zM-20-44q4 8 20 8 16 0 20-8-8 3-20 3-12 0-20-3z'

/** A serra ao anoitecer, com a estação e a torre. `dim` escurece para o menu inicial. */
export function Wallpaper({ dim = false }: { dim?: boolean }) {
  const station = height(700, ...near) + 6
  return (
    <svg className={css.wallpaper} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {sky.map(([fill, y]) => <rect key={y} y={y} width={W} height={H - y} fill={fill} />)}
      {stars.map((s) => <circle key={s.x} cx={s.x} cy={s.y} r={s.r} fill="#dcebe6" opacity={0.75 - s.y / 420} />)}
      <circle cx="560" cy="476" r="62" fill="#ffd591" />
      <g fill="#f7c98b" opacity=".55">
        <path d="M640 386h170q10 0 10 6t-10 6H760q-8 0-8 5t-8 5H600q-9 0-9-6t9-6h34q6 0 6-5z" />
        <path d="M255 412h130q8 0 8 5t-8 5h-44q-6 0-6 5t-6 4H214q-8 0-8-5t8-5h35q6 0 6-4z" />
        <path d="M930 420h110q8 0 8 5t-8 5h-64q-6 0-6 4t-6 4h-76q-7 0-7-4t7-5h36q6 0 6-5z" />
      </g>
      <path d={far} fill="#3f7a80" />
      <path d={middle} fill="#265d69" />
      <g fill="#6fa09a" opacity=".28"><path d="M0 598h470q20 0 20 9t-20 9H0zM620 622h580v20H640q-34 0-34-10t14-10zM150 634h360q14 0 14 7t-14 7H150q-14 0-14-7t14-7z" /></g>
      <path d={ridge(...near)} fill="#164451" />
      <g transform={`translate(700 ${station})`}>
        <path fill="#0c2a35" d="M-88 0v-40l14-12h72l14 12V0zM-62-52v-16h30v16zM36 0l13-188h4L66 0h-5l-3-34H44l-3 34zM45-46h12l-2-30h-8zM47-88h8l-2-30h-4zM50-130h3l-1-24h-1z" />
        <path fill="#0c2a35" d="M47-150h-20v-3h20zM53-132h18v-3H53zM16-108q0-19 19-19-4 18-19 19zM26-114l22 8v4l-24-8z" />
        <path fill="#ffc45e" d="M-74-32h14v14h-14zM-52-32h14v14h-14zM-10-32h12v14h-12z" />
        <path fill="#0c2a35" d="M-68-32h2v14h-2zM-46-32h2v14h-2z" />
        <circle className={css.beacon} cx="51" cy="-192" r="4.5" fill="#ff6a4d" />
        <circle className={css.beacon} cx="51" cy="-192" r="13" fill="#ff6a4d" opacity=".3" />
      </g>
      <path d={ridge(...front)} fill="#0d2d38" />
      {trees.map(([x, k]) => <path key={x} d={crown} fill="#0d2d38" transform={`translate(${x} ${height(x, ...front) + 4}) scale(${k})`} />)}
      {dim && <rect width={W} height={H} fill="#0a222c" opacity=".42" />}
    </svg>
  )
}
