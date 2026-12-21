import type { ReactNode } from 'react'

/** Ícones próprios, 24×24, no mesmo traço e com um único tom de preenchimento. */
const shapes = {
  arquivos: <><path className="f" d="M3 6h6l2 2h10v11H3z" /><path d="M3 11h18" /></>,
  correio: <><path className="f" d="M3 6h18v13H3z" /><path d="m3 7 9 7 9-7" /></>,
  mensagens: <><path className="f" d="M3 5h18v11H11l-5 4v-4H3z" /><path d="M7 9h10M7 12h6" /></>,
  navegador: <><circle className="f" cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c-6 5-6 13 0 18 6-5 6-13 0-18z" /></>,
  terminal: <><path className="f" d="M3 5h18v14H3z" /><path d="m6 9 3 3-3 3M12 15h5" /></>,
  painel: <><path className="f" d="M3 4h7v6H3zM14 14h7v6h-7z" /><path d="M10 7h7v7M3 15h6M3 18h6" /></>,
  config: <><path d="M4 7h16M4 12h16M4 17h16" /><path className="f" d="M7 5h3v4H7zM14 10h3v4h-3zM9 15h3v4H9z" /></>,
  inicio: <path d="M2 14h4l3-9 5 14 3-8h5" />,
  sino: <><path className="f" d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 21h4" /></>,
  documento: <><path className="f" d="M5 3h9l5 5v13H5z" /><path d="M14 3v5h5M8 12h8M8 16h8" /></>,
  imagem: <><path className="f" d="M3 5h18v14H3z" /><path d="m4 17 5-6 4 4 3-3 4 5" /></>,
  cadeado: <><path className="f" d="M5 11h14v9H5z" /><path d="M8 11V8a4 4 0 0 1 8 0v3M12 14v3" /></>,
  minimizar: <path d="M6 18h12" />,
  maximizar: <path d="M5 5h14v14H5zM5 8h14" />,
  restaurar: <path d="M8 8V5h11v11h-3M5 8h11v11H5z" />,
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
