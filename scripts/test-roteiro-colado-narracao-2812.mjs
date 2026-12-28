#!/usr/bin/env node
// ROTEIRO-COLADO-2812 — a narração não muda uma letra: trinta roteiros colados (aspas, reticências, emoji, listas, onze línguas) passam pela rota inteira com a peça desligada e ligada. Roteiros inventados, sem rede e sem custo.
// Rodar: node scripts/test-roteiro-colado-narracao-2812.mjs · em levas: DE=0 ATE=5.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
if (!process.env.EM_PARTES && process.env.DE === undefined) { const { emPartes } = await import('./test-support/em-partes-2812.mjs'); emPartes(fileURLToPath(import.meta.url), [{ DE: '0', ATE: '6' }, { DE: '6', ATE: '12' }, { DE: '12', ATE: '18' }, { DE: '18', ATE: '24' }, { DE: '24', ATE: '30' }]); console.log('ok: todas as levas'); process.exit(0) }
const { narracaoIgual } = await import('./test-support/narracao-igual-2812.mjs'), { COLADOS } = await import('./test-support/roteiros-colados-2812.mjs'); assert.equal(COLADOS.length, 30)
const { iguais } = await narracaoIgual(COLADOS); console.log(`ok: ${iguais} narrações iguais, letra por letra, com a peça trabalhando em todas`); process.exit(0)
