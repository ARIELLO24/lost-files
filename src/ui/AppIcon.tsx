import type { ReactNode } from 'react'

/** Ícones coloridos dos aplicativos e arquivos, 32×32: contorno escuro, cor chapada e uma faixa de luz. */
const line = '#10303c'
const shapes = {
  arquivos: <><path fill="#d98a1f" d="M3 7h10l3 3h13v17H3z" /><path fill="#ffc14d" d="M3 13h26v14H3z" /><path fill="#ffdc8f" stroke="none" d="M4.5 14.5h23v3h-23z" /></>,
  correio: <><path fill="#fff6e3" d="M3 7h26v18H3z" /><path fill="#ffd9c4" d="m3 25 10-9h6l10 9z" /><path fill="#ef6a4c" d="m3 7 13 11L29 7z" /></>,
  mensagens: <><path fill="#3fae7f" d="M3 4h19v13H11l-5 4v-4H3z" /><path fill="#d8f3e2" d="M11 12h18v12h-3v5l-5-5H11z" /><path d="M15 17h10M15 20.5h6" /></>,
  navegador: <><circle fill="#3b9bd1" cx="16" cy="16" r="12.5" /><path fill="#8fd08a" d="M8 7.5c4 0 6 2 9 1s4 2 1 4-2 5-6 4-7-1-8-3 1-4 4-6zM18 19c3-2 7-1 9 1-1 4-4 6-7 7-2-2-4-6-2-8z" /><ellipse cx="16" cy="16" rx="5.5" ry="12.5" /></>,
  terminal: <><path fill="#8fb4c0" d="M2 4h28v24H2z" /><path fill="#10303c" d="M5 9h22v16H5z" /><path stroke="#8ff0b5" strokeWidth="2.2" d="m8.5 13 4 4-4 4M15 21h7" /></>,
  painel: <><path fill="#c98d52" d="M2 4h28v24H2z" /><path fill="#fff6e3" d="M5 8h9v8H5zM18 15h9v9h-9z" /><path stroke="#d6402b" strokeWidth="2" d="M9.5 9 22 16.5" /><circle fill="#d6402b" cx="9.5" cy="9" r="2" /><circle fill="#d6402b" cx="22.5" cy="16.5" r="2" /></>,
  config: <><path fill="#7fa9c9" d="M13 2.5h6l.8 4 3.2 1.8 3.8-1.3 3 5.2-3 2.7v2.2l3 2.7-3 5.2-3.8-1.3-3.2 1.8-.8 4h-6l-.8-4L9 23.7 5.2 25l-3-5.2 3-2.7v-2.2l-3-2.7 3-5.2L9 8.3l3.2-1.8z" /><circle fill="#ffc14d" cx="16" cy="16" r="4.5" /></>,
  documento: <><path fill="#fdfefc" d="M6 3h14l7 7v19H6z" /><path fill="#9ed0e0" d="M20 3v7h7z" /><path stroke="#5f8794" d="M10 14h13M10 18.5h13M10 23h8" /></>,
  imagem: <><path fill="#fdfefc" d="M3 5h26v22H3z" /><path fill="#7cc3da" stroke="none" d="M6 8h20v16H6z" /><circle fill="#ffc14d" stroke="none" cx="21" cy="12.5" r="2.5" /><path fill="#2d7d6b" stroke="none" d="m6 24 7-10 5 6 3-3 5 7z" /></>,
  cadeado: <><path fill="none" strokeWidth="3" d="M10 15v-4a6 6 0 0 1 12 0v4" /><path fill="#ffc14d" d="M6 14h20v14H6z" /><path fill="#ffdc8f" stroke="none" d="M7.5 15.5h17v3h-17z" /><path strokeWidth="2.5" d="M16 20v4" /></>,
} satisfies Record<string, ReactNode>

export type AppIconName = keyof typeof shapes

export function AppIcon({ name, size = 20 }: { name: AppIconName; size?: number }) {
  return (
    <svg className="appicon" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke={line} strokeWidth="1.6" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  )
}
