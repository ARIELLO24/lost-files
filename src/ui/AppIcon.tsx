import arquivos from '../assets/icons/arquivos.svg'
import aviso from '../assets/icons/aviso.svg'
import cadeado from '../assets/icons/cadeado.svg'
import config from '../assets/icons/config.svg'
import contato from '../assets/icons/contato.svg'
import correio from '../assets/icons/correio.svg'
import documento from '../assets/icons/documento.svg'
import downloads from '../assets/icons/downloads.svg'
import imagem from '../assets/icons/imagem.svg'
import lixeira from '../assets/icons/lixeira.svg'
import mensagens from '../assets/icons/mensagens.svg'
import navegador from '../assets/icons/navegador.svg'
import painel from '../assets/icons/painel.svg'
import terminal from '../assets/icons/terminal.svg'

/** Ícones planos, no estilo dos sistemas de 2015 em diante. São arquivos próprios em src/assets/icons. */
const files = { arquivos, aviso, cadeado, config, contato, correio, documento, downloads, imagem, lixeira, mensagens, navegador, painel, terminal }

export type AppIconName = keyof typeof files

export function AppIcon({ name, size = 20 }: { name: AppIconName; size?: number }) {
  return <img className="appicon" src={files[name]} width={size} height={size} alt="" draggable={false} />
}
