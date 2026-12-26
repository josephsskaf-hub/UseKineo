#!/usr/bin/env node
// VOZ-INGLES-2612 — em inglês, a voz Gemini para mais do que a da OpenAI. As pausas encurtam; a fala não muda uma amostra. Offline, som sintético.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const SOM = 'lib/audioPcm2212.ts', VOZ = 'lib/vozGemini2212.ts', GRAVA = 'lib/vozGeminiServidor2212.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), TAXA = 24_000, Q = 480
/** [som?, quadros de 20 ms]. Cada amostra de som é única na ordem: dá para provar que nenhuma sumiu. */
const onda = (partes) => { const a = []; let k = 0; for (const [som, n] of partes) for (let i = 0; i < n * Q; i++) a.push(som ? (k++ % 2 ? -1 : 1) * (4000 + (k % 20000)) : (i % 3) - 1); return { amostras: Int16Array.from(a), taxa: TAXA } }
const soSom = (a) => Array.from(a).filter((x) => Math.abs(x) > 1000)
/** A regra de antes, letra por letra. */
function ANTES({ amostras, taxa }, pausaMax = 0.5) {
  const q = Math.round(taxa * 0.02), quadros = Math.floor(amostras.length / q), fala = []
  for (let i = 0; i < quadros; i++) { let s = 0; for (let k = i * q; k < (i + 1) * q; k++) s += amostras[k] * amostras[k]; fala.push(Math.sqrt(s / q) > 300) }
  const primeira = fala.indexOf(true), ultima = fala.lastIndexOf(true); if (primeira < 0) return []
  const max = Math.round(pausaMax / 0.02), partes = []; let de = Math.max(0, primeira - 5)
  for (let i = primeira; i <= ultima; i++) { if (fala[i]) continue; let fim = i; while (!fala[fim]) fim++; if (fim - i > max) { const meia = max >> 1; partes.push(amostras.subarray(de * q, (i + meia) * q)); de = fim - (max - meia) } i = fim }
  partes.push(amostras.subarray(de * q, Math.min(amostras.length, (ultima + 4) * q)))
  return [...partes.flatMap((p) => Array.from(p)), ...new Array(Math.round(taxa * 0.12)).fill(0)]
}
function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n') }), S = load(SOM), V = load(VOZ)
  let s = 26122026; const sorteia = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return s % n }
  for (let k = 0; k < 12; k++) { // sem aperto: igual à regra que está no ar
    const p = []; for (let i = 0; i < 3 + sorteia(6); i++) p.push([true, 1 + sorteia(6)], [false, 1 + sorteia(45)]); p.push([true, 2])
    const x = onda(p); assert.deepEqual(Array.from(S.enxugarPausas2212(x).amostras), ANTES(x)); assert.deepEqual(soSom(S.enxugarPausas2212(x, 0.5, 0.3).amostras), soSom(x.amostras), 'a fala não perde uma amostra')
  }
  const fim = 4 * 0 + 0.12 // o respiro do fim
  const dura = (pausa, aperto) => { const r = S.enxugarPausas2212(onda([[true, 10], [false, pausa], [true, 10]]), 0.5, aperto); return Math.round((r.amostras.length / TAXA - 0.4 - fim) * 1000) / 1000 }
  assert.deepEqual([[25, 1], [25, 0.3], [21, 0.3], [8, 0.3], [5, 0.3], [100, 0.3], [100, 1]].map(([p, a]) => dura(p, a)), [0.5, 0.26, 0.24, 0.16, 0.1, 0.5, 0.5], 'pausa curta fica, a média encurta, a longa tem o mesmo teto')
  assert.deepEqual(['en', 'EN', 'pt', 'es', 'ar', 'ja', null, undefined, ''].map((l) => V.apertoDasPausas2612(l)), [0.3, 0.3, 1, 1, 1, 1, 1, 1, 1])
  assert.equal((f[GRAVA] ?? lf(GRAVA)).split("Buffer.from(await res.arrayBuffer())), 0.5, apertoDasPausas2612(lingua))").length, 2)
}
suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [muda(SOM, 'Math.round((n - curta) * aperto)', '(n - curta)'), muda(SOM, 'Math.min(max, n > curta', 'Math.min(999, n > curta'), muda(SOM, 'n > curta ? curta +', 'n > 0 ? 0 +'), muda(SOM, 'de = fim - (fica - meia)', 'de = fim'), muda(VOZ, "=== 'en' ? 0.3 : 1", "=== 'en' ? 1 : 1"), muda(VOZ, "=== 'en' ? 0.3 : 1", "!== null ? 0.3 : 1"), muda(GRAVA, ', 0.5, apertoDasPausas2612(lingua))', ')')]
const vivos = []; MUTANTES.forEach((m, i) => { let caiu = false; try { suite(m) } catch { caiu = true } if (!caiu) vivos.push(i) })
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: voz em inglês (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
