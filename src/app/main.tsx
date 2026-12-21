import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../ui/base.css'
import { CrashBoundary, CrashScreen } from './CrashScreen'

const element = document.getElementById('root')
if (element) {
  const root = createRoot(element)
  // O caso é validado quando este módulo carrega. Importar aqui permite mostrar a falha em vez de uma tela vazia.
  import('./App').then(
    ({ App }) => { root.render(<StrictMode><CrashBoundary><App /></CrashBoundary></StrictMode>) },
    (error: unknown) => {
      console.error(error)
      root.render(<CrashScreen error={error} />)
    },
  )
}
