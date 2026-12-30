import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'

// A volta atrás acontece antes da transpilação, inclusive nas dependências das rotas.
export function naCasa(p, s, leitor = 'internal') {
  const bicho = p === 'lib/cinematic/bichoFala2412.ts'
  if (!bicho && p !== 'lib/cinematic/modoLeitor3012.ts') return s
  const chave = bicho ? 'DOIS_COM_BICHO_2412' : 'DUPLA_LEITOR_3012'
  const alvo = new RegExp(`(export const ${chave}: \\w+ = )'\\w+'`, 'g')
  assert.equal(s.match(alvo)?.length, 1, chave)
  return s.replace(alvo, "$1'" + (bicho ? 'internal' : leitor) + "'")
}

export function disponivel(ref, arquivos) {
  for (const p of arquivos) {
    const blob = ref + ':' + p
    const r = spawnSync('git', ['cat-file', '-e', blob], { stdio: 'ignore' })
    if (r.error) throw r.error
    if (r.status !== 0) {
      console.log('SKIP comparação histórica sem objeto local', blob)
      return false
    }
  }
  return true
}

// Só os arquivos diferentes precisam ser lidos novamente. Nada de checkout ou fetch.
export function fonteGit(ref) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  if (!disponivel(ref, ['lib/cinematic/bichoFala2412.ts'])) return null
  const sha = git('rev-parse', ref).trim()
  const arquivos = new Set(git('diff', '--no-renames', '--name-only', '--diff-filter=MD', sha, '--', 'lib', 'app/api').split('\n').filter(Boolean))
  if (!disponivel(sha, arquivos)) return null
  const fontes = new Map()
  const fonte = (p, s) => {
    if (!arquivos.has(p)) return s
    if (!fontes.has(p)) fontes.set(p, git('show', sha + ':' + p))
    return fontes.get(p)
  }
  fonte.gitFiles = arquivos
  return { sha, fonte }
}
