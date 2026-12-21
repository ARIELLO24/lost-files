import { expect, test } from 'vitest'
import { runCommand } from '../apps/terminal/interpreter'
import { loadCase } from '../cases'
import { createProgress } from '../engine/engine'

const c = loadCase()
const s = createProgress(c)
const run = (x: string) => runCommand(x, c, s)

test('abre e marca registros pelo nome, com ou sem extensão', () => {
  expect(run('abrir-registro portaria').action).toEqual({ type: 'read', item: 'log-portaria' })
  expect(run('ABRIR-REGISTRO Portaria.log').lines.join()).toContain('19:58')
  expect(run('marcar portaria').action).toEqual({ type: 'collect', item: 'log-portaria' })
})
test('registro trancado não vaza conteúdo', () => {
  const r = run('abrir-registro rascunhos_correio')
  expect(r.action).toBeUndefined()
  expect(r.lines.join()).not.toContain('Prezados')
})
test('comandos reais de sistema são só texto desconhecido', () => {
  for (const x of ['rm -rf /', 'dir', 'curl http://exemplo', '__proto__', 'constructor', '${1+1}']) {
    const r = run(x)
    expect(r.action).toBeUndefined()
    expect(r.lines[0]).toContain('Comando desconhecido')
  }
})
test('ajuda, vazio e limpar', () => {
  expect(run('ajuda').lines.length).toBeGreaterThan(5)
  expect(run('   ')).toEqual({ lines: [] })
  expect(run('limpar').clear).toBe(true)
  expect(run('listar-pistas').lines).toEqual(['Nenhuma pista guardada ainda.'])
})
