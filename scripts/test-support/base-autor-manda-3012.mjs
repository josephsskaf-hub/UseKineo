import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

export const base = '82920e47727bc452abb8ca6dcff34d9e6cb54cf1'
export const resumo = prova => createHash('sha256').update(JSON.stringify(prova)).digest('hex')

// Em cópias rasas, só o resumo gravado está disponível. Nunca buscar pela rede.
const local = ['--no-lazy-fetch']
// A máquina de teste pode ter as pastas do commit antigo sem o conteúdo: confira um arquivo, não a pasta.
const existe = spawnSync('git', [...local, 'cat-file', '-e', base + ':lib/cinematic/planoFiel2612.ts'], { stdio: 'ignore' }).status === 0
const git = (...args) => execFileSync('git', [...local, ...args], { encoding: 'utf8', maxBuffer: 5e6 })
const mudaram = existe && new Set(git('diff', '--name-only', base, '--', 'app', 'lib').trim().split('\n'))
export const daMain = existe ? (rel, texto) => mudaram.has(rel) ? git('show', base + ':' + rel) : texto : null
