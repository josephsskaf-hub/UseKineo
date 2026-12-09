// KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12, rodada 2] — guardião: o ensaio de US$ 0 do filme em blocos reprova a fala abaixo de 95 % da DURAÇÃO pedida,
// com a taxa calibrada. Antes o piso era 95 % do ALVO DE FALA (imagem útil − 1,2 s): 45 s literal com 117 palavras deu PASS (41,1 s) e o filme saiu com
// 41,4 s (92 %); 30 s com 79 palavras deu PASS (27,7 s) e saiu com 28,0 s (93 %). O 60 s com 152 palavras reprovou porque 152 também ficava abaixo daquele
// piso (95 % de 57,9 s = 55,0 s); a frase dizia "piso 57s" (95 % do filme), mas não era esse o número conferido.
// Volta 2 (CEO 09/12): o alvo do escritor sobe ao piso do filme, max(alvo, ceil(0,95 × s × taxa)), nunca acima do teto (30 s → 82, 35 s → 95; 45 e 60 s
// ficam 123 e 165). Coerência 16..60 s: alvo do escritor, piso da condensação (= alvo, 9ba3eafdd) e piso do ensaio — nenhuma condensada aceita reprova.
// Onde 95 % não cabe na imagem (16 s; 20 s em algumas taxas) o alvo é o teto e o piso do ensaio é a fala do teto.
// Fora dos blocos nada muda (test-regua-multibloco-calibrada-0912 confere o ensaio sem multiBloco byte a byte contra a origin/main).
// Rodar: node scripts/test-ensaio-piso-blocos-0912.mjs   (sem rede, sem custo)
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const DRY = 'lib/cinematic/classicDryRun.ts'
const REGUA = 'lib/cinematic/reguaMultiBloco0912.ts'
const fonte = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m) } else { fail++; console.log('  FALHA ' + m) } }

const PPS_DOS_FILMES = 2.847 // a taxa dos 3 filmes da rodada 2 (117 palavras = 41,1 s)
const TAXAS = [2.764, PPS_DOS_FILMES, 2.85, 3.041]
const cenas = (n, k = 4) => Array.from({ length: k }, (_, i) => ({ voiceover: Array.from({ length: Math.floor(n / k) + (i < n % k ? 1 : 0) }, () => 'word').join(' '), prompt: 'p' }))
const carregar = (muts = {}) => {
  const fontes = (rel, src) => { const r = rel.replace(/\\/g, '/'); return muts[r] ?? src }
  return { dry: createOfflineLoader({ source: fontes })('@/' + DRY), regua: createOfflineLoader({ source: fontes })('@/' + REGUA) }
}

async function suite(muts = {}) {
  const { dry, regua } = carregar(muts)
  const mb = (s, pps) => ({ alvoPalavras: regua.palavrasAlvoDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), maxPalavras: regua.maxPalavrasDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), imagemUtilSegundos: regua.imagemUtilDoMultiBloco0912({ segundos: s }), tetoSegundos: regua.imagemUtilDoMultiBloco0912({ segundos: s }) - 0.5 })
  const ens = (s, n, pps = PPS_DOS_FILMES, comMb = true) => dry.classicDryRunReport({ scenes: cenas(n), targetSeconds: s, secondsPerClip: 10, verbatim: true, wordsPerSecond: pps, multiBloco: comMb ? mb(s, pps) : null })
  const c = []
  const t = (cond, msg) => c.push([!!cond, msg])
  const piso = (r) => r.problems.find((p) => p.includes('95 % do alvo')) ?? ''
  // ── os 3 filmes da rodada 2
  const r45 = ens(45, 117), r30 = ens(30, 79), r60 = ens(60, 152)
  t(r45.pass === false && piso(r45).includes('piso 42.8s'), '45 s com 117 palavras (41,1 s) REPROVA: piso 42,8 s (o filme saiu com 92 %)')
  t(r30.pass === false && piso(r30).includes('piso 28.5s'), '30 s com 79 palavras (27,7 s) REPROVA: piso 28,5 s (o filme saiu com 93 %)')
  t(r60.pass === false && piso(r60).includes('piso 57s'), '60 s com 152 palavras REPROVA pelo piso de 57 s (agora é o número conferido)')
  // ── a fronteira (uma palavra abaixo do piso reprova)
  for (const pps of [PPS_DOS_FILMES, 2.85]) for (const s of [30, 35, 45, 60]) {
    const pisoS = Math.round(s * 0.95 * 10) / 10
    let n = 1; while (Math.round((n / pps) * 10) / 10 < pisoS) n++
    const teto = mb(s, pps).maxPalavras
    t(n <= teto && ens(s, n, pps).pass === true && ens(s, teto, pps).pass === true, `${s} s a ${pps}: do piso (${n} palavras ≥ ${pisoS} s) ao teto (${teto}) passa`)
    t(ens(s, n - 1, pps).pass === false && piso(ens(s, n - 1, pps)) !== '', `${s} s a ${pps}: uma palavra abaixo do piso (${n - 1}) reprova pelo piso`)
  }
  t(ens(45, 126, 2.85).pass === false && ens(45, 126, 2.85).problems.some((p) => p.includes('FIM da narração seria cortado')), 'o teto em blocos continua: 126 em 45 s reprova pelo fim cortado')
  t(ens(45, 117, 2.85, false).problems.every((p) => !p.includes('95 % do alvo')), 'sem multiBloco o piso em blocos não roda (a frase é a de sempre)')
  // ── volta 2: o alvo do escritor sobe ao piso do filme
  const ESPERADO = { 30: [82, 83], 35: [95, 96], 45: [123, 125], 60: [165, 167] }
  t(Object.entries(ESPERADO).every(([s, [a, m]]) => regua.palavrasAlvoDoMultiBloco0912({ segundos: Number(s), palavrasPorSegundo: 2.85 }) === a && regua.maxPalavrasDoMultiBloco0912({ segundos: Number(s), palavrasPorSegundo: 2.85 }) === m), 'alvo/teto a 2,85: 30 s 82/83, 35 s 95/96, 45 s 123/125, 60 s 165/167')
  t(regua.faixaDoRoteiroEmBlocos0912({ segundos: 30, palavrasPorSegundo: 2.85 })?.min === 82 && regua.faixaDoRoteiroEmBlocos0912({ segundos: 35, palavrasPorSegundo: 2.85 })?.min === 95, 'o escritor (/api/generate-script) e a condensação miram 82 (30 s) e 95 (35 s)')
  // ── coerência 16..60 s, 4 taxas
  let capOk = true, noventaECinco = true, coerente = true, condensacaoOk = true
  const ruins = []
  const palavras = (n) => Array.from({ length: n }, () => 'w').join(' ')
  const contar = (x) => x.split(/\s+/).filter(Boolean).length
  for (const pps of TAXAS) for (let s = 16; s <= 60; s++) {
    const faixa = regua.faixaDoRoteiroEmBlocos0912({ segundos: s, palavrasPorSegundo: pps })
    if (!faixa) continue
    const pisoP = Math.ceil(s * 0.95 * pps - 1e-9)
    if (faixa.min > faixa.max) capOk = false
    if (pisoP <= faixa.max && faixa.min < pisoP) noventaECinco = false
    for (let n = faixa.min; n <= faixa.max; n++) if (ens(s, n, pps).pass !== true) { coerente = false; ruins.push(`${s}s@${pps}:${n}`) }
    for (let n = faixa.min - 2; n <= faixa.max + 1; n++) { // a regra da condensação de 9ba3eafdd, com o piso = o alvo do escritor
      const r = await regua.condensarAoTetoNoEscritor0912({ script: palavras(faixa.max + 20), piso: faixa.min, teto: faixa.max, contar, prazoMs: () => 30000, condensar: async () => palavras(n), integra: () => true })
      if (r.relato.adotada && ens(s, n, pps).pass !== true) { condensacaoOk = false; ruins.push(`condensada ${s}s@${pps}:${n}`) }
    }
  }
  t(capOk, '16..60 s, 4 taxas: o alvo do escritor nunca passa do teto')
  t(noventaECinco, '16..60 s, 4 taxas: onde 95 % cabe na imagem, o alvo chega ao piso do filme (ceil(0,95 × s × taxa))')
  t(coerente, '16..60 s, 4 taxas: toda contagem em [alvo, teto] passa no ensaio' + (ruins.length ? ' — reprovam: ' + ruins.slice(0, 5).join(', ') : ''))
  t(condensacaoOk, '16..60 s, 4 taxas: nenhuma condensada que a regra de 9ba3eafdd aceita reprova no ensaio')
  t(regua.palavrasAlvoDoMultiBloco0912({ segundos: 16, palavrasPorSegundo: 2.85 }) === regua.maxPalavrasDoMultiBloco0912({ segundos: 16, palavrasPorSegundo: 2.85 }), '16 s: 95 % não cabe na imagem: o alvo é o teto (e o ensaio aceita o teto)')
  return c
}

console.log('KINEO-ENSAIO-PISO-BLOCOS-0912 — código real')
for (const [cond, msg] of await suite()) ok(cond, msg)

const MUTANTES = [
  ['piso do ensaio volta a ser 95 % do alvo de fala', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1((mb.alvoPalavras / wps) * DURATION_FLOOR) : null'],
  ['piso do ensaio em 92 %', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * 0.92), round1(mb.maxPalavras / wps)) : null'],
  ['piso do ensaio sem o limite do teto (16 s impossível)', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * DURATION_FLOOR) : null'],
  ['ensaio frouxo 0,3 s', DRY, '    if (speechSeconds < pisoEmBlocos0912) problems.push(', '    if (speechSeconds < pisoEmBlocos0912 - 0.3) problems.push('],
  ['em blocos sem piso', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = null'],
  ['alvo não sobe ao piso do filme', REGUA, '  return Math.min(teto, Math.max(alvoDaFala, piso))', '  return Math.min(teto, alvoDaFala)'],
  ['alvo sem o limite do teto', REGUA, '  return Math.min(teto, Math.max(alvoDaFala, piso))', '  return Math.max(alvoDaFala, piso)'],
  ['piso do filme arredondado para baixo', REGUA, '  return Math.ceil(s * MULTIBLOCO_PISO_DO_FILME_0912 * pps - 1e-9)', '  return Math.floor(s * MULTIBLOCO_PISO_DO_FILME_0912 * pps)'],
  ['piso do filme em 92 %', REGUA, 'export const MULTIBLOCO_PISO_DO_FILME_0912 = 0.95', 'export const MULTIBLOCO_PISO_DO_FILME_0912 = 0.92'],
  ['condensação sem o piso', REGUA, "  if ((a.contarPiso ?? a.contar)(texto) < a.piso) return fica('abaixo_do_piso')\n", ''],
]
let mortos = 0
for (const [nome, rel, de, para] of MUTANTES) {
  const s = fonte(rel)
  if (s.split(de).length !== 2) { ok(false, `âncora do mutante "${nome}" ausente/ambígua`); continue }
  let morto
  try { morto = (await suite({ [rel]: s.replace(de, para) })).some(([cond]) => !cond) } catch { morto = true }
  ok(morto, `mutante "${nome}" reprovado`)
  if (morto) mortos++
}
console.log(`\n${pass} ok · ${fail} falhas · mutantes ${mortos}/${MUTANTES.length}`)
if (fail > 0) process.exit(1)
