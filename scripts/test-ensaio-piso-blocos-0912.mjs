// KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12, rodada 2] — guardião: o ensaio de US$ 0 do filme em blocos reprova a fala abaixo de 95 % da DURAÇÃO pedida,
// com a taxa calibrada. Antes o piso era 95 % do ALVO DE FALA (imagem útil − 1,2 s): 45 s literal com 117 palavras deu PASS (41,1 s) e o filme saiu com
// 41,4 s (92 %); 30 s com 79 palavras deu PASS (27,7 s) e saiu com 28,0 s (93 %). O 60 s com 152 palavras reprovou porque 152 também ficava abaixo daquele
// piso (95 % de 57,9 s = 55,0 s); a frase dizia "piso 57s" (95 % do filme), mas não era esse o número conferido.
// Volta 2 (CEO 09/12): o alvo do escritor sobe ao piso do filme, max(alvo, ceil(0,95 × s × taxa)), nunca acima do teto (30 s → 82, 35 s → 95; 45 e 60 s
// ficam 123 e 165). Coerência 16..60 s: alvo do escritor, piso da condensação (= alvo, 9ba3eafdd) e piso do ensaio — nenhuma condensada aceita reprova.
// Onde 95 % não cabe na imagem (16 s; 20 s em algumas taxas) o alvo é o teto e o piso do ensaio é a fala do teto.
// Fora dos blocos nada muda (test-regua-multibloco-calibrada-0912 confere o ensaio sem multiBloco byte a byte contra a origin/main).
// Volta 3 (CEO 09/12): as faixas POR CENA do escritor clássico da rota (faixasPorCenaMultiBloco0912) somam o alvo, o resto nas primeiras cenas, e
// os tetos somam o teto (16..60 s, 3..8 cenas); 45 s em 6 cenas chega a 122+ (antes 6 × 20 = 120). lib/runway: o prompt diz o orçamento de cada cena
// e a 2ª passada reescreve a cena abaixo do PRÓPRIO piso. Sem a lista, o prompt e a expansão são os de antes.
// Volta 4 (revisor 09/12): o escritor de roteiro mede sem persona (o Studio não a manda; 2,85 pal/s) e a rota mede a persona escolhida (até 3,23):
// o ensaio nunca é mais duro que o escritor (piso e lado de baixo do escalador). 9 personas × 16..60 s: nada do que o escritor produz reprova.
// Rodar: node scripts/test-ensaio-piso-blocos-0912.mjs   (sem rede, sem custo)
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const DRY = 'lib/cinematic/classicDryRun.ts'
const REGUA = 'lib/cinematic/reguaMultiBloco0912.ts'
const RUNWAY = 'lib/runway.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const ESCRITOR = 'app/api/generate-script/route.ts'
const PERSONAS = createOfflineLoader({})('@/lib/narration/personas').VOICE_PERSONAS
const fonte = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok   ' + m) } else { fail++; console.log('  FALHA ' + m) } }

const PPS_DOS_FILMES = 2.847 // a taxa dos 3 filmes da rodada 2 (117 palavras = 41,1 s)
const TAXAS = [2.764, PPS_DOS_FILMES, 2.85, 3.041]
const cenas = (n, k = 4) => Array.from({ length: k }, (_, i) => ({ voiceover: Array.from({ length: Math.floor(n / k) + (i < n % k ? 1 : 0) }, () => 'word').join(' '), prompt: 'p' }))
const carregar = (muts = {}) => {
  const fontes = (rel, src) => { const r = rel.replace(/\\/g, '/'); return muts[r] ?? src }
  return { dry: createOfflineLoader({ source: fontes })('@/' + DRY), regua: createOfflineLoader({ source: fontes })('@/' + REGUA), runway: createOfflineLoader({ source: fontes, mocks: { '@/lib/openai': openaiFalso } })('@/' + RUNWAY) }
}
// o gpt-4o falso: a 1ª chamada planeja as cenas (cada uma com `porCena` palavras); a 2ª (expansão) devolve cada linha com +3 palavras
const chamadas = []
let porCena = 20
const linha = (n) => Array.from({ length: n }, (_, k) => (k === 0 ? 'Word' : 'word')).join(' ') + '.'
const openaiFalso = { openai: { chat: { completions: { create: async (body) => {
  chamadas.push(body)
  const user = String(body.messages[1]?.content ?? '')
  if (user.startsWith('[')) return { choices: [{ message: { content: JSON.stringify(JSON.parse(user).map((x) => ({ i: x.i, text: linha(x.text.split(/\s+/).length + 3) }))) } }] }
  const n = Number(user.match(/Plan (\d+) scenes/)?.[1] ?? 4)
  return { choices: [{ message: { content: JSON.stringify(Array.from({ length: n }, (_, i) => ({ description: `Aerial drone shot ${i + 1} of the harbor at dawn, slow push in`, searchKeywords: 'harbor boat', stockSearchQuery: 'aerial drone harbor boat', negativeVisualPrompt: 'cartoon', scenePurpose: i === 0 ? 'HOOK' : 'EXPLANATION', visualIntent: 'calm', visualCategory: 'general_documentary', voiceover: linha(porCena), caption: 'caption' }))) } }] }
} } } } }

async function suite(muts = {}) {
  const { dry, regua, runway } = carregar(muts)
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
  // ── volta 3: as faixas por cena da rota somam o alvo (16..60 s, 3..8 cenas, 4 taxas)
  let somaPiso = true, somaTeto = true, formato = true, ordem = true, ensaioDaSoma = true
  const ruinsC = []
  for (const pps of TAXAS) for (let s = 16; s <= 60; s++) for (let k = 3; k <= 8; k++) {
    const lista = regua.faixasPorCenaMultiBloco0912({ segundos: s, palavrasPorSegundo: pps, cenas: k })
    const alvo = regua.palavrasAlvoDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), teto = regua.maxPalavrasDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps })
    if (alvo == null || teto == null) continue
    if (!Array.isArray(lista) || lista.length !== k || lista.some(([a, b]) => !(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && a <= b))) { formato = false; ruinsC.push(`formato ${s}s/${k}@${pps}`); continue }
    const lo = lista.reduce((x, [a]) => x + a, 0), hi = lista.reduce((x, [, b]) => x + b, 0)
    if (lo < alvo) { somaPiso = false; ruinsC.push(`Σpiso ${s}s/${k}@${pps}=${lo}<${alvo}`) }
    if (hi > teto) { somaTeto = false; ruinsC.push(`Σteto ${s}s/${k}@${pps}=${hi}>${teto}`) }
    if (lista.some(([a], i) => i > 0 && a > lista[i - 1][0]) || lista[0][0] - lista[k - 1][0] > 1) ordem = false
    if (ens(s, lo, pps).pass !== true || ens(s, hi, pps).pass !== true) { ensaioDaSoma = false; ruinsC.push(`ensaio ${s}s/${k}@${pps}`) }
  }
  t(formato, '16..60 s, 3..8 cenas: uma faixa [piso ≤ teto] inteira por cena' + (ruinsC.length ? ' — ' + ruinsC.slice(0, 4).join(', ') : ''))
  t(somaPiso, '16..60 s, 3..8 cenas, 4 taxas: os pisos por cena somam pelo menos o alvo novo')
  t(somaTeto, '16..60 s, 3..8 cenas, 4 taxas: os tetos por cena nunca somam mais que o teto')
  t(ordem, 'o resto das palavras vai nas primeiras cenas (pisos não crescem e diferem no máximo 1)')
  t(ensaioDaSoma, 'Σ pisos e Σ tetos passam no ensaio (16..60 s, 3..8 cenas)')
  const l45 = regua.faixasPorCenaMultiBloco0912({ segundos: 45, palavrasPorSegundo: PPS_DOS_FILMES, cenas: 6 })
  t(l45 && l45.reduce((x, [a]) => x + a, 0) >= 122 && regua.faixasPorCenaMultiBloco0912({ segundos: 45, palavrasPorSegundo: 2.85, cenas: 6 }).reduce((x, [a]) => x + a, 0) >= 122, '45 s em 6 cenas chega a 122+ (antes 6 × 20 = 120)')
  // ── a rota passa a lista ao escritor (só em blocos), com as cenas que o modelo planeja (até 7)
  const rota = muts[ROTA] ?? fonte(ROTA)
  t(/if \(multiBlocoCalibrado0912\) \{ const lista0912 = faixasPorCenaMultiBloco0912\(\{ segundos: duration, palavrasPorSegundo: narrationRate\.wordsPerSecond, cenas: Math\.min\(clipCount, 7\) \}\); if \(lista0912 && lista0912\.length > 0\) Object\.assign\(classicWriterOptions, \{ wordsPerScene: \[Math\.min\(\.\.\.lista0912\.map\(\(\[p\]\) => p\)\), Math\.max\(\.\.\.lista0912\.map\(\(\[, m\]\) => m\)\)\] as const, wordsPerSceneList: lista0912 \}\) \}/.test(rota) && rota.indexOf('const lista0912 = faixasPorCena') < rota.indexOf('const escritorNoLugar = faixaDoEscritorNoLugar('), 'rota: em blocos o escritor recebe a lista por cena (antes do lugar real)')
  // ── lib/runway: o prompt diz o orçamento por cena; a 2ª passada reescreve a cena abaixo do próprio piso
  // ── volta 4: 9 personas × 16..60 s — o ensaio nunca reprova o que o escritor de roteiro produz (nem a condensação que ele aceita)
  const escritorSrc = muts[ESCRITOR] ?? fonte(ESCRITOR)
  t(escritorSrc.includes("const pps = reguaDoMultiBloco0912({ ehMultiBloco, family: 'classic', personaSpeed: null, speed: null, language })") && regua.reguaDoEscritorEmBlocos0912('en') === regua.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: null, speed: null, language: 'en' }), 'o escritor (/api/generate-script) mede sem persona, e reguaDoEscritorEmBlocos0912 é a MESMA conta')
  t(PERSONAS.length === 9, 'as 9 personas da casa (lib/narration/personas)')
  const ppsEscritor = regua.reguaDoEscritorEmBlocos0912('en')
  let personasOk = true, condPersonaOk = true, pisoMorde = true, rapidas = 0
  const ruinsP = []
  for (const p of PERSONAS) for (let s = 16; s <= 60; s++) {
    const ppsRota = regua.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: p.defaultSpeed, speed: 1, language: 'en' })
    const faixaW = regua.faixaDoRoteiroEmBlocos0912({ segundos: s, palavrasPorSegundo: ppsEscritor })
    if (!faixaW || ppsRota == null) { personasOk = false; ruinsP.push(`sem régua ${p.id} ${s}s`); continue }
    if (ppsRota > ppsEscritor && s === 30) rapidas++
    const mbRota = { ...mb(s, ppsRota), pisoPalavrasDoEscritor: regua.pisoDoEscritorEmBlocos0912({ segundos: s, language: 'en' }) }
    const ensR = (n, verbatim = true) => dry.classicDryRunReport({ scenes: cenas(n), targetSeconds: s, secondsPerClip: 10, verbatim, wordsPerSecond: ppsRota, multiBloco: mbRota })
    // Só no modo IA o escalador pode reprovar o texto do escritor.
    for (let n = faixaW.min; n <= faixaW.max; n++) for (const verbatim of [true, false]) {
      const rep = ensR(n, verbatim)
      if (rep.pass !== true) { personasOk = false; ruinsP.push(`${p.id} ${s}s:${n} verbatim=${verbatim} (${rep.problems[0]?.slice(0, 60)})`) }
    }
    if ([30, 35, 45, 60].includes(s)) { // uma palavra abaixo do MENOR dos dois pisos (o do escritor e o de 95 % do filme na voz da persona) reprova
      const pisoS = Math.min(Math.round(s * 0.95 * 10) / 10, Math.round((mbRota.maxPalavras / ppsRota) * 10) / 10)
      let nP = 1; while (Math.round((nP / ppsRota) * 10) / 10 < pisoS) nP++
      const abaixo = Math.min(faixaW.min, nP) - 1
      if (ensR(abaixo).pass !== false) { pisoMorde = false; ruinsP.push(`piso frouxo ${p.id} ${s}s:${abaixo}`) }
    }
    for (let n = faixaW.min - 2; n <= faixaW.max + 1; n++) {
      const r = await regua.condensarAoTetoNoEscritor0912({ script: palavras(faixaW.max + 20), piso: faixaW.min, teto: faixaW.max, contar, prazoMs: () => 30000, condensar: async () => palavras(n), integra: () => true })
      if (r.relato.adotada && ensR(n).pass !== true) { condPersonaOk = false; ruinsP.push(`condensada ${p.id} ${s}s:${n}`) }
    }
  }
  t(rapidas === 4, '4 personas falam mais rápido que o escritor (storyteller, finance-authority, energetic-facts, futuristic-ai): ' + rapidas)
  t(personasOk, '9 personas × 16..60 s: toda contagem do escritor [piso, teto] passa no ensaio da rota' + (ruinsP.length ? ' — ' + ruinsP.slice(0, 4).join('; ') : ''))
  t(condPersonaOk, '9 personas × 16..60 s: nenhuma condensada aceita pelo escritor reprova no ensaio')
  t(pisoMorde, '9 personas (30/35/45/60 s): uma palavra abaixo do piso do escritor continua reprovando')
  const fin = PERSONAS.find((p) => p.id === 'finance-authority')
  const ppsFin = regua.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: fin.defaultSpeed, speed: 1, language: 'en' })
  const mbFin = { ...mb(30, ppsFin), pisoPalavrasDoEscritor: regua.pisoDoEscritorEmBlocos0912({ segundos: 30, language: 'en' }) }
  t(dry.classicDryRunReport({ scenes: cenas(83), targetSeconds: 30, secondsPerClip: 10, verbatim: true, wordsPerSecond: ppsFin, multiBloco: mbFin }).pass === true && dry.classicDryRunReport({ scenes: cenas(83), targetSeconds: 30, secondsPerClip: 10, verbatim: true, wordsPerSecond: ppsFin, multiBloco: mb(30, ppsFin) }).pass === false, 'o caso do revisor: 30 s, finance-authority, 83 palavras (o teto do escritor) passa; sem o piso do escritor reprovaria')
  t(rota.includes('pisoPalavrasDoEscritor: pisoDoEscritorEmBlocos0912({ segundos: duration, language: narrationLanguage.language })'), 'rota: o ensaio recebe o piso do escritor (pisoDoEscritorEmBlocos0912)')
  const R = runway
  chamadas.length = 0; porCena = 20
  const comLista = await R.generateScenes('Fishing boats return to the harbor at dawn', 6, undefined, { wordsPerScene: [20, 21], wordsPerSceneList: l45 })
  const sys1 = String(chamadas[0]?.messages[0]?.content ?? '')
  t(sys1.includes('Word budget per scene, in this order: scene 1: ' + (l45[0][0] === l45[0][1] ? l45[0][0] : l45[0][0] + '-' + l45[0][1])) && sys1.includes(`total at least ${l45.reduce((x, [a]) => x + a, 0)} and at most ${l45.reduce((x, [, b]) => x + b, 0)} words`), 'runway: o prompt do escritor diz o orçamento de cada cena e o total [alvo, teto]')
  const total = (cs) => cs.reduce((x, s) => x + s.voiceover.split(/\s+/).filter(Boolean).length, 0)
  t(chamadas.length === 2 && total(comLista) >= l45.reduce((x, [a]) => x + a, 0), 'runway: 6 × 20 = 120 abaixo do alvo → a 2ª passada roda e a fala chega ao alvo (' + total(comLista) + ')')
  chamadas.length = 0
  const semLista = await R.generateScenes('Fishing boats return to the harbor at dawn', 6, undefined, { wordsPerScene: [20, 21] })
  const sys2 = String(chamadas[0]?.messages[0]?.content ?? '')
  t(!sys2.includes('Word budget per scene') && sys2 === sys1.replace(/\. Word budget per scene[^)]*words\)/, ')') && chamadas.length === 1 && total(semLista) === 120, 'runway sem a lista: prompt de antes e expansão de antes (6 × 20 já cobre o piso comum 20)')
  chamadas.length = 0
  await R.generateScenes('Fishing boats return to the harbor at dawn', 5, undefined, { wordsPerScene: [20, 21], wordsPerSceneList: l45 })
  t(!String(chamadas[0]?.messages[0]?.content ?? '').includes('Word budget per scene'), 'runway: lista de tamanho diferente das cenas pedidas é ignorada')
  return c
}

console.log('KINEO-ENSAIO-PISO-BLOCOS-0912 — código real')
for (const [cond, msg] of await suite()) ok(cond, msg)

const MUTANTES = [
  ['piso do ensaio volta a ser 95 % do alvo de fala', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1((mb.alvoPalavras / wps) * DURATION_FLOOR) : null'],
  ['piso do ensaio em 92 %', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * 0.92), round1(mb.maxPalavras / wps)) : null'],
  ['piso do ensaio sem o limite do teto (16 s impossível)', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = mb && target > 0 ? round1(target * DURATION_FLOOR) : null'],
  ['ensaio frouxo 0,3 s', DRY, '    if (speechSeconds < pisoEmBlocos0912 && !(', '    if (speechSeconds < pisoEmBlocos0912 - 0.3 && !('],
  ['em blocos sem piso', DRY, '  const pisoEmBlocos0912 = mb && target > 0 ? Math.min(round1(target * DURATION_FLOOR), round1(mb.maxPalavras / wps)) : null', '  const pisoEmBlocos0912 = null'],
  ['alvo não sobe ao piso do filme', REGUA, '  return Math.min(teto, Math.max(alvoDaFala, piso))', '  return Math.min(teto, alvoDaFala)'],
  ['alvo sem o limite do teto', REGUA, '  return Math.min(teto, Math.max(alvoDaFala, piso))', '  return Math.max(alvoDaFala, piso)'],
  ['piso do filme arredondado para baixo', REGUA, '  return Math.ceil(s * MULTIBLOCO_PISO_DO_FILME_0912 * pps - 1e-9)', '  return Math.floor(s * MULTIBLOCO_PISO_DO_FILME_0912 * pps)'],
  ['piso do filme em 92 %', REGUA, 'export const MULTIBLOCO_PISO_DO_FILME_0912 = 0.95', 'export const MULTIBLOCO_PISO_DO_FILME_0912 = 0.92'],
  ['faixas por cena sem o resto (piso igual em toda cena)', REGUA, '  const pisos = repartir0912(alvo, cenas)', '  const pisos = Array.from({ length: cenas }, () => Math.floor(alvo / cenas))'],
  ['faixas por cena com o teto estourado', REGUA, '  const tetos = repartir0912(Math.max(alvo, teto), cenas)', '  const tetos = repartir0912(Math.max(alvo, teto) + cenas, cenas)'],
  ['resto nas últimas cenas', REGUA, '  return Array.from({ length: cenas }, (_, i) => base + (i < resto ? 1 : 0))', '  return Array.from({ length: cenas }, (_, i) => base + (i >= cenas - resto ? 1 : 0))'],
  ['rota sem a lista por cena', ROTA, ', wordsPerSceneList: lista0912 })', ' })'],
  ['runway: prompt sem o orçamento por cena', RUNWAY, '${typeof writerOptions?.placeRule === \'string\' ? writerOptions.placeRule : \'\'}${regraDaLista0912}`', '${typeof writerOptions?.placeRule === \'string\' ? writerOptions.placeRule : \'\'}`'],
  ['runway: expansão sem os pisos por cena', RUNWAY, ', listaDeFaixas0912 && scenes.length === listaDeFaixas0912.length ? listaDeFaixas0912.map(([a]) => a) : undefined)', ')'],
  ['ensaio sem o piso do escritor', DRY, '    if (speechSeconds < pisoEmBlocos0912 && !(pisoDoEscritor0912 != null && totalWords >= pisoDoEscritor0912)) problems.push(', '    if (speechSeconds < pisoEmBlocos0912) problems.push('],
  ['ensaio com o piso do escritor frouxo (−1)', DRY, '    if (speechSeconds < pisoEmBlocos0912 && !(pisoDoEscritor0912 != null && totalWords >= pisoDoEscritor0912)) problems.push(', '    if (speechSeconds < pisoEmBlocos0912 && !(pisoDoEscritor0912 != null && totalWords >= pisoDoEscritor0912 - 1)) problems.push('],
  ['escalador do ensaio sem o piso do escritor', DRY, '1 - totalWords / (pisoDoEscritor0912 != null ? Math.min(expectedWords, pisoDoEscritor0912) : expectedWords) > COMPOSE_RESCALE_FLOOR', '1 - totalWords / expectedWords > COMPOSE_RESCALE_FLOOR'],
  ['régua do escritor com persona', REGUA, "  return reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: null, speed: null, language })", "  return reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: 1.1, speed: null, language })"],
  ['rota sem o piso do escritor', ROTA, ', pisoPalavrasDoEscritor: pisoDoEscritorEmBlocos0912({ segundos: duration, language: narrationLanguage.language }) }', ' }'],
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
