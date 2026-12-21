import caderno from '../assets/case/caderno.svg'
import gato from '../assets/case/gato.svg'
import mapa from '../assets/case/mapa.svg'
import posto from '../assets/case/posto.svg'
import relogio from '../assets/case/relogio.svg'
import davi from '../assets/case/rosto-davi.svg'
import helena from '../assets/case/rosto-helena.svg'
import livia from '../assets/case/rosto-livia.svg'
import marta from '../assets/case/rosto-marta.svg'
import otavio from '../assets/case/rosto-otavio.svg'

/** Imagens que os manifestos podem citar pelos campos `asset` e `portrait`. */
export const art: Record<string, string> = {
  caderno, gato, mapa, posto, relogio,
  'rosto-davi': davi, 'rosto-helena': helena, 'rosto-livia': livia, 'rosto-marta': marta, 'rosto-otavio': otavio,
}
