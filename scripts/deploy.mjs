// Publica dist/ na branch gh-pages, sem tocar na branch atual nem na área de trabalho.
import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

if (!existsSync('dist/index.html')) throw new Error('Rode "npm run build" antes.')
const index = resolve('.git/index-pages')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: index } }).trim()
try {
  git('--work-tree=dist', 'add', '-A', '-f', '.')
  const source = git('rev-parse', '--short', 'HEAD')
  const commit = git('commit-tree', git('write-tree'), '-m', `Publica ${source}`)
  git('push', '--force', 'origin', `${commit}:refs/heads/gh-pages`)
  console.log(`Publicado a partir de ${source}.`)
} finally {
  rmSync(index, { force: true })
}
