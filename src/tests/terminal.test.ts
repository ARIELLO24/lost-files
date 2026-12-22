import { expect, test } from 'vitest'
import { complete, runCommand } from '../apps/terminal/interpreter'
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
test('Tab completa comandos e nomes de registros', () => {
  expect(complete('abr', c, s)).toEqual({ value: 'abrir-registro ', options: [] })
  expect(complete('listar', c, s)).toEqual({ value: 'listar-', options: ['listar-pistas', 'listar-registros'] })
  expect(complete('abrir-registro por', c, s)).toEqual({ value: 'abrir-registro portaria ', options: [] })
  expect(complete('marcar e', c, s).value).toBe('marcar energia ')
  expect(complete('status x', c, s)).toEqual({ value: 'status x', options: [] })
  expect(complete('rm -rf', c, s)).toEqual({ value: 'rm -rf', options: [] })
})
test('erros e pistas marcadas têm tom próprio', () => {
  expect(run('ping exemplo').tone).toBe('erro')
  expect(run('marcar portaria').tone).toBe('ok')
  expect(run('status').tone).toBeUndefined()
})
