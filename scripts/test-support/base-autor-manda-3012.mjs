import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

export const base = 'ed2269f7caf514a82e7de84817e3085393c6fec3'
export const resumo = prova => createHash('sha256').update(JSON.stringify(prova)).digest('hex')

// Em cópias rasas, só o resumo gravado está disponível. Nunca buscar pela rede.
const local = ['--no-lazy-fetch']
// A máquina de teste pode ter as pastas do commit antigo sem o conteúdo: confira um arquivo, não a pasta.
const existe = spawnSync('git', [...local, 'cat-file', '-e', base + ':app/api/generate-video-cinematic/route.ts'], { stdio: 'ignore' }).status === 0
const git = (...args) => execFileSync('git', [...local, ...args], { encoding: 'utf8', maxBuffer: 5e6 })
const mudaram = existe && new Set(git('diff', '--name-only', base, '--', 'app', 'lib').trim().split('\n'))
const cache = new Map()
function ler(rel) {
  if (!cache.has(rel)) cache.set(rel, git("show", base + ":" + rel))
  return cache.get(rel)
}
export const daMain = existe ? (rel, texto) => mudaram.has(rel) ? ler(rel) : texto : null
