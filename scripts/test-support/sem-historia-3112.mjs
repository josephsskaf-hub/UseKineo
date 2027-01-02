// As comparações históricas do escritor usam a mesma rota com a disputa desligada.
// O POST com a disputa aberta é exercitado em test-historia-3112.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semEstilo0101, semVisual0101 } from './modos-historia-0101.mjs'

const arquivo = 'lib/historia3112.ts'
const fonte = readFileSync(new URL('../../' + arquivo, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const chave = /^export const HISTORIA_3112: 'off' \| 'internal' \| 'public' = '(?:public|internal)'$/gm
assert.equal(fonte.match(chave)?.length, 1, 'HISTORIA_3112 precisa de uma única chave conhecida')
const off = fonte.replace(chave, "export const HISTORIA_3112: 'off' | 'internal' | 'public' = 'off'")
assert.notEqual(off, fonte)
// A leitura visual também pode iniciar a disputa quando a história está desligada.
const visual = 'lib/pedidoVisual0101.ts'
const fonteVisual = readFileSync(new URL('../../' + visual, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const estilo = 'lib/cinematic/estiloNoTexto0101.ts'
const fonteEstilo = readFileSync(new URL('../../' + estilo, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
export const semHistoria3112 = { [arquivo]: off, [visual]: semVisual0101()(visual, fonteVisual), [estilo]: semEstilo0101(estilo, fonteEstilo) }
