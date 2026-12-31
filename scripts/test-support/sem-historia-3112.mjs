// As comparações históricas do escritor usam a mesma rota com a disputa desligada.
// O POST com a disputa aberta é exercitado em test-historia-3112.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const arquivo = 'lib/historia3112.ts'
const fonte = readFileSync(new URL('../../' + arquivo, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const chave = /^export const HISTORIA_3112: 'off' \| 'internal' \| 'public' = '(?:public|internal)'$/gm
assert.equal(fonte.match(chave)?.length, 1, 'HISTORIA_3112 precisa de uma única chave conhecida')
const off = fonte.replace(chave, "export const HISTORIA_3112: 'off' | 'internal' | 'public' = 'off'")
assert.notEqual(off, fonte)
export const semHistoria3112 = { [arquivo]: off }
