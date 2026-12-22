import { gameCase } from '../app/store'
import { art } from './art'

/** Foto de perfil redonda de um personagem; sem personagem, a do dono do computador. */
export function Portrait({ id = gameCase.computer.owner, size }: { id?: string; size: number }) {
  const who = gameCase.characters.find((c) => c.id === id)
  return <img className="appicon portrait" src={who ? art[who.portrait] : undefined} width={size} height={size} alt="" draggable={false} />
}
