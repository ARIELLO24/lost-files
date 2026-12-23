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
  recarregar: <path d="M19 12a7 7 0 1 1-2-4.9M19 3.5V8h-4.5" />,
  casa: <><path className="f" d="M6 10v10h12V10" /><path d="M3.5 11.5 12 4l8.5 7.5M10 20v-5h4v5" /></>,
  estrela: <path className="f" d="m12 3.8 2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.6l-5 2.65.95-5.6L3.9 9.7l5.6-.8z" />,
  globo: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c-3.2 3.5-3.2 12.5 0 16M12 4c3.2 3.5 3.2 12.5 0 16" /></>,
  ir: <path d="M4 12h15M13 6l6 6-6 6" />,
  responder: <path d="M10 6 4 12l6 6M4 12h9a7 7 0 0 1 7 7" />,
  responderTodos: <path d="M8 6 2 12l6 6M13 6l-6 6 6 6M7 12h6a7 7 0 0 1 7 7" />,
  encaminhar: <path d="m14 6 6 6-6 6M20 12h-9a7 7 0 0 0-7 7" />,
  lixeira: <><path className="f" d="M6 7h12l-1 13H7z" /><path d="M4 7h16M9 7V4h6v3M10 11v6M14 11v6" /></>,
  som: <><path className="f" d="M4 9.5h4l5-4v13l-5-4H4z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" /></>,
  acesso: <><circle cx="12" cy="4.8" r="1.8" /><path d="M4.5 8.5 12 10l7.5-1.5M12 10v4.5l-3 6M12 14.5l3 6" /></>,
  teclado: <><path className="f" d="M2.5 6.5h19v11h-19z" /><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1.5M6 13.5h1M8.5 14h7M17 13.5h1" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.4" /></>,
  lupa: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  clipe: <path d="M16 7v9a4 4 0 0 1-8 0V6a2.5 2.5 0 0 1 5 0v9.5a1 1 0 0 1-2 0V8" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof shapes

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{shapes[name]}</svg>
}
