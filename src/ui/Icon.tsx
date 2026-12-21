import type { ReactNode } from 'react'

/** Ícones de controle, 24×24, em traço único. Os coloridos, de aplicativos e arquivos, estão em AppIcon. */
const shapes = {
  painel: <><path className="f" d="M3 4h7v6H3zM14 14h7v6h-7z" /><path d="M10 7h7v7M3 15h6M3 18h6" /></>,
  inicio: <><circle cx="12" cy="12" r="7.5" /><path d="M2 15.5 22 8.5" /></>,
  sair: <><path d="M12 3v9" /><path d="M7 6.5a7.5 7.5 0 1 0 10 0" /></>,
  sino: <><path className="f" d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 21h4" /></>,
  cadeado: <><path className="f" d="M5 11h14v9H5z" /><path d="M8 11V8a4 4 0 0 1 8 0v3M12 14v3" /></>,
  minimizar: <path d="M6 12h12" />,
  maximizar: <path d="M6 6h12v12H6z" />,
  restaurar: <path d="M9 9V6h9v9h-3M6 9h9v9H6z" />,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  voltar: <path d="m14 5-7 7 7 7" />,
  avancar: <path d="m10 5 7 7-7 7" />,
  subir: <path d="m5 15 7-7 7 7" />,
  descer: <path d="m5 9 7 7 7-7" />,
  certo: <path d="m4 12 6 6L20 6" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof shapes

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{shapes[name]}</svg>
}
