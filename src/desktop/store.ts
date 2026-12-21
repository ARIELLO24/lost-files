import { create } from 'zustand'

/** Janelas: estado só de interface. Não é salvo e não interfere no progresso narrativo. */
export const APP_IDS = ['arquivos', 'correio', 'mensagens', 'navegador', 'terminal', 'painel', 'config'] as const
export type AppId = (typeof APP_IDS)[number]

export interface Win { id: AppId; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean }

const sizes: Record<AppId, [w: number, h: number]> = {
  arquivos: [820, 540], correio: [840, 520], mensagens: [700, 540], navegador: [720, 520],
  terminal: [640, 420], painel: [940, 600], config: [520, 560],
}
const TASKBAR = 44

interface DesktopState {
  windows: Win[]
  top: number
  /** Item que cada aplicativo deve mostrar. */
  target: Partial<Record<AppId, string>>
  open: (id: AppId, target?: string) => void
  setTarget: (id: AppId, target: string | undefined) => void
  focus: (id: AppId) => void
  close: (id: AppId) => void
  minimize: (id: AppId) => void
  minimizeAll: () => void
  toggleMax: (id: AppId) => void
  place: (id: AppId, box: Partial<Pick<Win, 'x' | 'y' | 'w' | 'h'>>) => void
  cycle: () => void
  reset: () => void
}

/** Mantém a barra de título sempre ao alcance. */
export function clampBox(b: Pick<Win, 'x' | 'y' | 'w' | 'h'>, vw: number, vh: number) {
  const w = Math.max(320, Math.min(b.w, vw))
  const h = Math.max(220, Math.min(b.h, vh - TASKBAR))
  return { w, h, x: Math.round(Math.max(100 - w, Math.min(b.x, vw - 100))), y: Math.round(Math.max(0, Math.min(b.y, vh - TASKBAR - 36))) }
}

export const activeWindow = (windows: Win[]): Win | undefined =>
  windows.filter((w) => !w.min).sort((a, b) => b.z - a.z)[0]

export const useDesktop = create<DesktopState>()((set, get) => {
  const patch = (id: AppId, p: Partial<Win>) => { set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, ...p } : w)) })) }
  return {
    windows: [], top: 0, target: {},
    open: (id, target) => {
      const { windows, focus } = get()
      if (target) get().setTarget(id, target)
      if (windows.some((w) => w.id === id)) { focus(id); return }
      const [w, h] = sizes[id]
      const vw = window.innerWidth
      const vh = window.innerHeight
      const n = windows.length
      const box = clampBox({ x: Math.min(130 + n * 34, vw - w), y: 24 + n * 28, w, h }, vw, vh)
      // Se não couber inteira, sobe e encosta na esquerda em vez de ficar cortada.
      const y = Math.max(0, Math.min(box.y, vh - TASKBAR - box.h))
      set((s) => ({ top: s.top + 1, windows: [...s.windows, { id, ...box, x: Math.max(0, box.x), y, z: s.top + 1, min: false, max: false }] }))
    },
    setTarget: (id, target) => { set((s) => ({ target: { ...s.target, [id]: target } })) },
    focus: (id) => {
      const cur = get().windows.find((w) => w.id === id)
      if (!cur || (cur.z === get().top && !cur.min)) return
      set((s) => ({ top: s.top + 1 }))
      patch(id, { z: get().top, min: false })
    },
    close: (id) => { set((s) => ({ windows: s.windows.filter((w) => w.id !== id) })) },
    minimize: (id) => { patch(id, { min: true }) },
    minimizeAll: () => { set((s) => ({ windows: s.windows.map((w) => ({ ...w, min: true })) })) },
    toggleMax: (id) => { set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, max: !w.max } : w)) })) },
    place: (id, box) => {
      const cur = get().windows.find((w) => w.id === id)
      if (cur) patch(id, clampBox({ ...cur, ...box }, window.innerWidth, window.innerHeight))
    },
    cycle: () => {
      const visible = get().windows.filter((w) => !w.min).sort((a, b) => a.z - b.z)
      if (visible[0]) get().focus(visible[0].id)
    },
    reset: () => { set({ windows: [], top: 0, target: {} }) },
  }
})
