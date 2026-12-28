#!/usr/bin/env node
// ROTEIRO-COLADO-2812 — a narração não muda uma letra nos vinte roteiros difíceis do revisor: aspas dentro de aspas, colchetes, endereço, preço, hora, iniciais, "Scene 1:", tabulação, linhas vazias, duas escritas juntas.
// Quase todos são curtos demais para 15 s: aqui esses ganham uma frase neutra no fim, para passar pela rota inteira. O de sessenta palavras não cabe em 15 s, e é recusado igual com a peça ligada e desligada. Sem rede e sem custo.
// Rodar: node scripts/test-roteiro-colado-narracao-dificil-2812.mjs · em levas: DE=0 ATE=5.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
if (!process.env.EM_PARTES && process.env.DE === undefined) { const { emPartes } = await import('./test-support/em-partes-2812.mjs'); emPartes(fileURLToPath(import.meta.url), [{ DE: '0', ATE: '5' }, { DE: '5', ATE: '10' }, { DE: '10', ATE: '15' }, { DE: '15', ATE: '20' }]); console.log('ok: todas as levas'); process.exit(0) }
const { narracaoIgual } = await import('./test-support/narracao-igual-2812.mjs'), { DO_REVISOR } = await import('./test-support/roteiros-colados-2812.mjs'); assert.equal(DO_REVISOR.length, 20)
const FRASE = ' Nobody in town slept that night, and in the morning every window was open.', COMO_ESTAO = ['sessenta', 'japones', 'doze', 'misto'], lista = DO_REVISOR.map((x) => (COMO_ESTAO.includes(x.id) ? x : { ...x, texto: x.texto + FRASE }))
const { iguais, recusados } = await narracaoIgual(lista, ['sessenta']); console.log(`ok: ${iguais} narrações iguais, letra por letra, com a peça trabalhando em todas; ${recusados} fora do tamanho, recusada igual`); process.exit(0)
