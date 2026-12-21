import { useEffect, useRef } from 'react'
import { Button } from '../ui/controls'
import { tr } from '../ui/i18n'
import css from '../ui/ui.module.css'
import { useGame } from './store'

/** Bloqueia esta aba enquanto a investigação continua em outra. */
export function ElsewhereDialog() {
  const { resumeGame } = useGame.getState()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  // O navegador pode fechar um dialog no segundo Esc; aqui ele volta a abrir.
  return (
    <dialog ref={ref} className={css.dialog} aria-labelledby="elsewhere-title" onCancel={(e) => { e.preventDefault() }} onClose={() => { ref.current?.showModal() }}>
      <h2 id="elsewhere-title">{tr('Jogo aberto em outra aba')}</h2>
      <p>{tr('Para não misturar os dois progressos, esta aba parou de salvar. Continue na outra ou traga a investigação para cá.')}</p>
      <div><Button primary autoFocus onClick={() => { void resumeGame() }}>{tr('Continuar nesta aba')}</Button></div>
    </dialog>
  )
}
