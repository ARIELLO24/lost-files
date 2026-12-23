import 'fake-indexeddb/auto'
import { afterAll, beforeEach, expect, test, vi } from 'vitest'

vi.useFakeTimers()
const { useGame } = await import('../app/store')
afterAll(() => { vi.useRealTimers() })
beforeEach(() => { useGame.getState().toMenu() })

const shown = () => useGame.getState().toasts.map((t) => t.text)
const go = () => undefined

test('avisos simples dão lugar ao mais novo: a fila não se enche de "Pista guardada" velhos', () => {
  const { toast } = useGame.getState()
  for (const t of ['a', 'b', 'c', 'd', 'e']) toast(t)
  expect(shown()).toEqual(['c', 'd', 'e'])
  vi.advanceTimersByTime(6000)
  expect(shown()).toEqual([])
})

test('avisos que levam a algum lugar esperam a vez, e o tempo de cada um conta só depois que aparece', () => {
  const { toast, dismissToast } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4']) toast(t, 'info', go)
  toast('pista')
  expect(shown()).toEqual(['m1', 'm2', 'm3'])
  dismissToast(useGame.getState().toasts[0]?.id ?? -1)
  expect(shown()).toEqual(['m2', 'm3', 'm4'])
  vi.advanceTimersByTime(12000)
  expect(shown()).toEqual([])
})

test('um aviso com "Abrir" toma o lugar de um simples na tela cheia', () => {
  const { toast } = useGame.getState()
  for (const t of ['a', 'b', 'c']) toast(t)
  toast('mensagem', 'info', go)
  expect(shown()).toEqual(['b', 'c', 'mensagem'])
})

test('a fila guarda no máximo três à espera; os mais antigos saem', () => {
  const { toast, dismissToast } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) toast(t, 'info', go)
  for (const t of useGame.getState().toasts) dismissToast(t.id)
  expect(shown()).toEqual(['m5', 'm6', 'm7'])
})

test('voltar ao menu descarta os que esperavam', () => {
  const { toast, toMenu } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4']) toast(t, 'info', go)
  toMenu()
  vi.advanceTimersByTime(12000)
  expect(shown()).toEqual([])
})
