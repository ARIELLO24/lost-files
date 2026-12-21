import day from '../assets/desktop/serra-dia.webp'
import night from '../assets/desktop/serra-noite.webp'
import css from './desktop.module.css'

/** A serra vista do vale, com a torre da estação na crista. Imagens geradas por scripts/art/landscape.mjs. */
export function Wallpaper({ dusk = false }: { dusk?: boolean }) {
  return <img className={css.wallpaper} src={dusk ? night : day} alt="" draggable={false} />
}
