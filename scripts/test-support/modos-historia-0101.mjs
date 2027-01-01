import assert from 'node:assert/strict'
import { fonteGit } from './dupla-abre-3012.mjs'

const chaves = new Map([
  ['lib/historia3112.ts', 'ESCRITOR_FIEL_0101'],
  ['lib/emPe0101.ts', 'EM_PE_0101'],
  ['lib/cinematic/somDeCena0101.ts', 'SOM_DE_CENA_0101'],
])

// Aplique o modo depois de escolher a revisão. Só a declaração da chave muda.
export function modos0101(escritor, movimento = escritor, som = escritor, fonte) {
  const valores = { ESCRITOR_FIEL_0101: escritor, EM_PE_0101: movimento, SOM_DE_CENA_0101: som }
  const ler = (f,t) => {
    const codigo = fonte?.(f,t) ?? t
    const chave = chaves.get(f)
    if (!chave) return codigo
    const regra = new RegExp("^(export const " + chave + ": .* = )'(off|internal|public)'$", 'gm')
    assert.equal(codigo.match(regra)?.length, 1, chave)
    assert.match(valores[chave], /^(off|internal|public)$/)
    return codigo.replace(regra, "$1'" + valores[chave] + "'")
  }
  ler.gitFiles = fonte?.gitFiles
  return ler
}

export const desligado0101 = modos0101('off')
export function mainDesligada0101() {
  const base = fonteGit('7feb1b52d')
  assert.ok(base)
  return modos0101('off','off','off',base.fonte)
}
