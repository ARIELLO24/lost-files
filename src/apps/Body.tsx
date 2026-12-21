import css from './apps.module.css'

/** Conteúdo do caso é sempre texto puro; o React o escapa. */
export function Body({ lines, mono = false }: { lines: string[]; mono?: boolean }) {
  return <div className={mono ? css.mono : css.text}>{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
}
