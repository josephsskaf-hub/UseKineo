// KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12, rodada 2] — guardião: o ensaio de US$ 0 do filme em blocos reprova a fala abaixo de 95 % da DURAÇÃO pedida,
// com a taxa calibrada. Antes o piso era 95 % do ALVO DE FALA (imagem útil − 1,2 s): 45 s literal com 117 palavras deu PASS (41,1 s) e o filme saiu com
// 41,4 s (92 %); 30 s com 79 palavras deu PASS (27,7 s) e saiu com 28,0 s (93 %). O 60 s com 152 palavras reprovou porque 152 também ficava abaixo daquele
// piso (95 % de 57,9 s = 55,0 s); a frase dizia "piso 57s" (95 % do filme), mas não era esse o número conferido.
// Fora dos blocos nada muda (o guardião test-regua-multibloco-calibrada-0912 confere o ensaio sem multiBloco byte a byte contra a origin/main).
// Rodar: node scripts/test-ensaio-piso-blocos-0912.mjs   (sem rede, sem custo)
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const DRY = 'lib/cinematic/classicDryRun.ts'
const fonte = () => fs.readFileSync(path.join(ROOT, DRY), 'utf8').replace(/\r\n/g, '\n')
const regua = createOfflineLoader({})('@/lib/cinematic/reguaMultiBloco0912.ts')

let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m) } else { fail++; console.log('  FALHA ' + m) } }

const PPS_DOS_FILMES = 2.847 // a taxa dos 3 filmes da rodada 2 (117 palavras = 41,1 s)
const mb = (s, pps) => ({ alvoPalavras: regua.palavrasAlvoDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), maxPalavras: regua.maxPalavrasDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), imagemUtilSegundos: regua.imagemUtilDoMultiBloco0912({ segundos: s }), tetoSegundos: regua.imagemUtilDoMultiBloco0912({ segundos: s }) - 0.5 })
const cenas = (n, k = 4) => Array.from({ length: k }, (_, i) => ({ voiceover: Array.from({ length: Math.floor(n / k) + (i < n % k ? 1 : 0) }, () => 'word').join(' '), prompt: 'p' }))

function suite(libSrc = null) {
  const dry = createOfflineLoader({ source: (rel, src) => (libSrc && rel.replace(/\\/g, '/') === DRY ? libSrc : src) })('@/' + DRY)
  const ens = (s, n, pps = PPS_DOS_FILMES, comMb = true) => dry.classicDryRunReport({ scenes: cenas(n), targetSeconds: s, secondsPerClip: 10, verbatim: true, wordsPerSecond: pps, multiBloco: comMb ? mb(s, pps) : null })
  const c = []
  const t = (cond, msg) => c.push([!!cond, msg])
  const piso = (r) => r.problems.find((p) => p.includes('95 % do alvo')) ?? ''
  // os 3 filmes da rodada 2
  const r45 = ens(45, 117), r30 = ens(30, 79), r60 = ens(60, 152)
  t(r45.pass === false && piso(r45).includes('piso 42.8s'), '45 s com 117 palavras (41,1 s) REPROVA: piso 42,8 s (o filme saiu com 92 %)')
  t(r30.pass === false && piso(r30).includes('piso 28.5s'), '30 s com 79 palavras (27,7 s) REPROVA: piso 28,5 s (o filme saiu com 93 %)')
  t(r60.pass === false && piso(r60).includes('piso 57s'), '60 s com 152 palavras REPROVA pelo piso de 57 s (agora é o número conferido)')
  // a fronteira, nas duas taxas (a dos filmes e a medida de 2,85)
  for (const pps of [PPS_DOS_FILMES, 2.85]) {
    for (const s of [30, 35, 45, 60]) {
      const pisoS = Math.round(s * 0.95 * 10) / 10
      const minimo = Math.ceil(pisoS * pps - 0.05 * pps) // a menor contagem cuja fala arredondada chega ao piso
      let n = minimo; while (Math.round((n / pps) * 10) / 10 < pisoS) n++
      while (n > 1 && Math.round(((n - 1) / pps) * 10) / 10 >= pisoS) n--
      const teto = mb(s, pps).maxPalavras
      t(n <= teto && ens(s, n, pps).pass === true && ens(s, teto, pps).pass === true, `${s} s a ${pps}: do piso (${n} palavras ≥ ${pisoS} s) ao teto (${teto}) passa`)
      t(ens(s, n - 1, pps).pass === false && piso(ens(s, n - 1, pps)) !== '', `${s} s a ${pps}: uma palavra abaixo do piso (${n - 1}) reprova pelo piso`)
    }
  }
  // o teto continua (nada mudou nele) e fora dos blocos o piso é o de sempre
  t(ens(45, 126, 2.85).pass === false && ens(45, 126, 2.85).problems.some((p) => p.includes('FIM da narração seria cortado')), 'o teto em blocos continua: 126 em 45 s reprova pelo fim cortado')
  const fora = ens(45, 117, 2.85, false)
  t(fora.problems.every((p) => !p.includes('95 % do alvo')), 'sem multiBloco o piso em blocos não roda (a frase é a de sempre)')
  return c
}

console.log('KINEO-ENSAIO-PISO-BLOCOS-0912 — código real')
const real = suite()
for (const [cond, msg] of real) ok(cond, msg)

const MUTANTES = [
  ['piso volta a ser 95 % do alvo de fala', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * DURATION_FLOOR) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1((mb.alvoPalavras / wps) * DURATION_FLOOR) : null'],
  ['piso em 92 %', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * DURATION_FLOOR) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * 0.92) : null'],
  ['piso conta só abaixo do arredondado de baixo', '    if (speechSeconds < pisoEmBlocos0912) problems.push(', '    if (speechSeconds < pisoEmBlocos0912 - 0.3) problems.push('],
  ['em blocos sem piso', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * DURATION_FLOOR) : null', '  const pisoEmBlocos0912 = null'],
]
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const s = fonte()
  if (s.split(de).length !== 2) { ok(false, `âncora do mutante "${nome}" ausente/ambígua`); continue }
  let morto
  try { morto = suite(s.replace(de, para)).some(([cond]) => !cond) } catch { morto = true }
  ok(morto, `mutante "${nome}" reprovado`)
  if (morto) mortos++
}
console.log(`\n${pass} ok · ${fail} falhas · mutantes ${mortos}/${MUTANTES.length}`)
if (fail > 0) process.exit(1)
