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
  vi.advanceTimersByTime(2000)
  toast('f')
  expect(shown()).toEqual(['d', 'e', 'f'])
  vi.advanceTimersByTime(6000)
  expect(shown()).toEqual([])
})

test('avisos que levam a algum lugar esperam a vez, e o tempo de cada um conta só depois que aparece', () => {
  const { toast, dismissToast } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4']) toast(t, 'info', go)
  expect(shown()).toEqual(['m1', 'm2', 'm3'])
  dismissToast(useGame.getState().toasts[0]?.id ?? -1)
  expect(shown()).toEqual(['m2', 'm3', 'm4'])
  vi.advanceTimersByTime(12000)
  expect(shown()).toEqual([])
})

test('um aviso com "Abrir" toma o lugar de um simples que já ficou 2 s; antes disso, espera', () => {
  const { toast } = useGame.getState()
  for (const t of ['a', 'b', 'c']) toast(t)
  toast('mensagem', 'info', go)
  expect(shown()).toEqual(['a', 'b', 'c'])
  vi.advanceTimersByTime(6000)
  expect(shown()).toEqual(['mensagem'])
  vi.advanceTimersByTime(12000)
  for (const t of ['a', 'b', 'c']) toast(t)
  vi.advanceTimersByTime(2000)
  toast('mensagem 2', 'info', go)
  expect(shown()).toEqual(['b', 'c', 'mensagem 2'])
})

test('a fila guarda no máximo três à espera; os mais antigos saem', () => {
  const { toast, dismissToast } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']) toast(t, 'info', go)
  for (const t of useGame.getState().toasts) dismissToast(t.id)
  expect(shown()).toEqual(['m5', 'm6', 'm7'])
})

test('com a tela cheia de mensagens, o aviso simples aparece na hora e a mensagem mais antiga volta para a fila', () => {
  const { toast } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3']) toast(t, 'info', go)
  toast('pista')
  expect(shown()).toEqual(['m2', 'm3', 'pista'])
  vi.advanceTimersByTime(6000)
  expect(shown()).toEqual(['m2', 'm3', 'm1'])
  vi.advanceTimersByTime(12000)
  expect(shown()).toEqual([])
})

test('voltar ao menu descarta os que esperavam', () => {
  const { toast, toMenu } = useGame.getState()
  for (const t of ['m1', 'm2', 'm3', 'm4']) toast(t, 'info', go)
  toMenu()
  vi.advanceTimersByTime(12000)
  expect(shown()).toEqual([])
})
