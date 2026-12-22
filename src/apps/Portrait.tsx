import { gameCase } from '../app/store'
import { art } from './art'

const CORES = ['#0063b1', '#107c10', '#8e562e', '#5c2d91', '#005b70']

/**
 * Foto de perfil redonda. Procura o personagem pelo `id` ou pelo nome; sem personagem
 * (remetentes como "Boletim da Serra"), mostra as iniciais num círculo colorido, como os clientes de e-mail.
 * Sem nada, é o dono do computador. É decorativa: o nome sempre aparece ao lado.
 */
export function Portrait({ id, name, size }: { id?: string; name?: string; size: number }) {
  const who = name !== undefined
    ? gameCase.characters.find((c) => c.name === name.split(';')[0]?.trim())
    : gameCase.characters.find((c) => c.id === (id ?? gameCase.computer.owner))
  if (who) return <img className="appicon portrait" src={art[who.portrait]} width={size} height={size} alt="" draggable={false} />
  const words = (name ?? '').split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÀ-Ú]/.test(w))
  const initials = words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
  const color = CORES[[...(name ?? '')].reduce((n, ch) => n + ch.charCodeAt(0), 0) % CORES.length]
  return <span className="appicon portrait initials" aria-hidden="true" style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}>{initials}</span>
}
