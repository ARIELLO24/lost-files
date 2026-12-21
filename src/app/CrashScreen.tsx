import { Component, type ReactNode } from 'react'
import { tr } from '../ui/i18n'
import css from './crash.module.css'

/**
 * Última linha de defesa. Não importa o estado do jogo nem os controles comuns:
 * precisa funcionar justamente quando eles não carregam.
 */
export function CrashScreen({ error }: { error: unknown }) {
  return (
    <main className={css.crash}>
      <div role="alert">
        <h1>{tr('O jogo encontrou um erro')}</h1>
        <p>{tr('A falha é do jogo, não sua. O progresso já salvo neste navegador não foi apagado.')}</p>
      </div>
      <p>{tr('Tente de novo. Se continuar, espere um pouco: pode ser um problema na versão publicada.')}</p>
      <button type="button" onClick={() => { location.reload() }}>{tr('Tentar de novo')}</button>
      <details>
        <summary>{tr('Detalhes técnicos')}</summary>
        <pre tabIndex={0}>{error instanceof Error ? error.message : String(error)}</pre>
      </details>
    </main>
  )
}

/** Captura erros de renderização durante o jogo. */
export class CrashBoundary extends Component<{ children: ReactNode }, { error: unknown; failed: boolean }> {
  override state = { error: null as unknown, failed: false }
  static getDerivedStateFromError(error: unknown) { return { error, failed: true } }
  override render() { return this.state.failed ? <CrashScreen error={this.state.error} /> : this.props.children }
}
