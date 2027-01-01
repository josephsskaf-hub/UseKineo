import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fonteGit } from './dupla-abre-3012.mjs'
import { fichaNaCasa } from './filme-com-ficha-2712.mjs'

const chaves = new Map([
  ['lib/historia3112.ts', 'ESCRITOR_FIEL_0101'],
  ['lib/emPe0101.ts', 'EM_PE_0101'],
  ['lib/cinematic/somDeCena0101.ts', 'SOM_DE_CENA_0101'],
  ['lib/quemChega0101.ts', 'QUEM_CHEGA_0101'],
])

// Aplique o modo depois de escolher a revisão. Só a declaração da chave muda.
export function modos0101(escritor, movimento = escritor, som = escritor, fonte) {
  const valores = { ESCRITOR_FIEL_0101: escritor, EM_PE_0101: movimento, SOM_DE_CENA_0101: som, QUEM_CHEGA_0101: 'off' } // a aparência própria tem guardião próprio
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
// A leitura de idade tem um texto só para todos os modos. Leve o texto de hoje às revisões anteriores antes de comparar.
const menorAntes = 'minor: true when the text mentions a child, a teenager, a baby, a student at school or anyone under 18. A number that is not an age does not count.'
export function idadeDeHoje(codigo, atual) {
  const agora = atual.match(/^const regraMenor = '(.*)'$/m)?.[1]
  assert.ok(agora, 'regra de idade')
  assert.equal(codigo.split(menorAntes).length, 2, 'uma leitura de idade na revisão anterior')
  return codigo.replace(menorAntes, () => agora)
}
// As revisões anteriores à ficha rápida não perguntavam quem aparece na foto-base.
export const fichaHistorica0101 = fonte => (f,t) => {
  const codigo = fichaNaCasa(f,fonte?.(f,t) ?? t)
  if (f !== 'lib/cinematic/fotoBaseBasta3112.ts') return codigo
  const regra = /^(export const FOTO_BASE_BASTA_3112: .* = )'(off|internal|public)'$/gm
  assert.equal(codigo.match(regra)?.length, 1)
  return codigo.replace(regra, "$1'off'")
}

export function mainDesligada0101() {
  const base = fonteGit('83b2969d3')
  assert.ok(base)
  const atual = readFileSync('lib/historia3112.ts', 'utf8').replaceAll('\r', '')
  const fonte = (f,c) => f === 'lib/historia3112.ts' ? idadeDeHoje(base.fonte(f,c).replaceAll('\r', ''), atual) : base.fonte(f,c)
  fonte.gitFiles = base.fonte.gitFiles
  return modos0101('off','off','off',fonte)
}
