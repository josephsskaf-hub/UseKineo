// KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — guardião offline + mutantes. Zero rede, zero banco, zero gasto.
// O defeito (rodada 1 da casa, 09/12): o filme longo em blocos ao Gemini cortava o FIM da narração. Último quadro: 30 s parou em
// "in both hands" (faltaram 7 palavras), 45 s em "on a nail" (19), 60 s em "to the rain return" (25). Fala real com a alloy:
// 86/29,5 · 126/44,3 · 170/59,2 = 2,84 a 2,92 pal/s. O ensaio de US$ 0 aprovou 93/145/195 palavras (faixa −8 %/+25 %).
// Prova:
//   A. a régua calibrada (lib/cinematic/reguaMultiBloco0912): alvo = (Σ(bloco − 0,16) − 1,2 s) × 2,85, teto = (… − 0,5 s) × 2,85;
//      30/45/60 s = 81/123/165 palavras (teto 83/125/167); na fala real medida a voz acaba antes da imagem;
//   B. o defeito reproduzido no código da origin/main (o ensaio aprovava 93/145/195) e consertado aqui (o ensaio reprova);
//   C. o ensaio sem `multiBloco` é o da origin/main, byte a byte (nada muda fora do filme em blocos);
//   D. o escalador da montagem condensa acima do teto (só com teto; sem teto, a faixa de sempre);
//   E. a fiação: escritor, ensaio, recusa do roteiro literal longo (antes da fal, com estorno) e montagem.
// Mutantes: cada um devolve o fim cortado (ou tira a saída honesta) e tem de derrubar alguma checagem.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}
const REGUA = 'lib/cinematic/reguaMultiBloco0912.ts'
const DRY = 'lib/cinematic/classicDryRun.ts'
const COMP = 'lib/compose.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const MONT = 'app/api/compose/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const daMain = (rel) => lf(execFileSync('git', ['show', `origin/main:${rel}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))

let chamadasLLM = 0
const mockOpenai = { '@/lib/openai': { openai: { chat: { completions: { create: async () => { chamadasLLM++; return { choices: [{ message: { content: 'The body was condensed here.' } }] } } } } } } }
const carrega = (alvo, muts = {}, extra = {}) =>
  createOfflineLoader({
    mocks: mockOpenai,
    source: (rel, text) => {
      const norm = lf(text)
      if (extra[rel]) return extra[rel]
      return muts[rel] ? muts[rel](norm) : norm
    },
  })(alvo)

const ROTA_TXT = lf(readFileSync(ROTA, 'utf8'))
const MONT_TXT = lf(readFileSync(MONT, 'utf8'))

const texto = (n, prefixo = 'w') => ['Hook sentence opens here.', ...Array.from({ length: Math.max(0, n - 4) }, (_, i) => `${prefixo}${i}`)].join(' ') + '.'
const cenasDe = (n, k = 4) => {
  const palavras = Array.from({ length: n }, (_, i) => `w${i}`)
  const por = Math.ceil(n / k)
  return Array.from({ length: k }, (_, i) => ({ voiceover: palavras.slice(i * por, (i + 1) * por).join(' '), prompt: `scene ${i + 1}` }))
}
const FILMES = [ // os 3 filmes da rodada 1 (09/12): segundos, palavras do roteiro, palavras faladas até o corte, segundos medidos da fala
  { s: 30, roteiro: 93, falou: 86, falaS: 29.5 },
  { s: 45, roteiro: 145, falou: 126, falaS: 44.3 },
  { s: 60, roteiro: 195, falou: 170, falaS: 59.2 },
]
const MEDIDO_LENTO = 2.84
const MEDIDO_RAPIDO = 2.92

async function bateria({ r, dry, comp }, rota, mont, rotulo = '') {
  const t = (n, c) => checa(rotulo + n, c)
  const pps = r.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: 0.9, speed: null, language: 'en' })
  // ── A. régua calibrada
  t('A0 alloy 0,90 em blocos = 2,85 pal/s (medido 2,84–2,92)', pps === 2.85)
  const ESPERADO = { 30: [29.68, 82, 83], // KINEO-ENSAIO-PISO-BLOCOS-0912 — 30 s: (útil − 1,2) × 2,85 = 81 sobe ao piso do filme, ceil(0,95 × 30 × 2,85) = 82
    45: [44.52, 123, 125], 60: [59.36, 165, 167] }
  for (const [s, [util, alvo, teto]] of Object.entries(ESPERADO)) {
    const seg = Number(s)
    t(`A1 ${s} s: imagem útil ${util} s (Σ bloco − 0,16)`, r.imagemUtilDoMultiBloco0912({ segundos: seg }) === util)
    t(`A2 ${s} s: alvo ${alvo} palavras = max((útil − 1,2) × 2,85, ceil(0,95 × s × 2,85)), nunca acima do teto`, r.palavrasAlvoDoMultiBloco0912({ segundos: seg, palavrasPorSegundo: pps }) === alvo)
    t(`A3 ${s} s: teto ${teto} palavras = (útil − 0,5) × 2,85`, r.maxPalavrasDoMultiBloco0912({ segundos: seg, palavrasPorSegundo: pps }) === teto)
    t(`A4 ${s} s: no teto, a voz mais lenta medida (${MEDIDO_LENTO}) acaba antes da imagem`, teto / MEDIDO_LENTO <= util)
    // KINEO-ENSAIO-PISO-BLOCOS-0912 — onde o alvo subiu ao piso de 95 % do filme (30 s), a folga do fim encolhe de 1 s para a do teto (0,5 s), nunca menos
    const subiu = alvo > Math.floor((util - 1.2) * 2.85 + 1e-9)
    t(`A5 ${s} s: no alvo, a voz mais lenta medida acaba ≥ ${subiu ? '0,5' : '1'} s antes da imagem`, util - alvo / MEDIDO_LENTO >= (subiu ? 0.5 : 1))
    t(`A6 ${s} s: no alvo, a voz mais rápida medida (${MEDIDO_RAPIDO}) ainda enche ≥ 92 % da imagem`, alvo / MEDIDO_RAPIDO / util >= 0.92)
  }
  t('A7 os blocos do claim mandam na montagem (2 × 15 = 29,68)', r.imagemUtilDoMultiBloco0912({ segundos: 45, blocos: [15, 15] }) === 29.68)
  t('A8 fora do filme em blocos (15 s, 90 s) = null', r.palavrasAlvoDoMultiBloco0912({ segundos: 15, palavrasPorSegundo: pps }) === null && r.maxPalavrasDoMultiBloco0912({ segundos: 90, palavrasPorSegundo: pps }) === null && r.cabeNoMultiBloco0912({ segundos: 90, palavras: 10, palavrasPorSegundo: pps }) === null)
  for (const f of FILMES) {
    const c = r.cabeNoMultiBloco0912({ segundos: f.s, palavras: f.roteiro, palavrasPorSegundo: pps, duracoesOferecidas: [15, 35, 60, 90] })
    t(`A9 ${f.s} s com ${f.roteiro} palavras (o roteiro que teve o fim cortado) NÃO cabe`, c && c.cabe === false)
    t(`A10 ${f.s} s: o que a voz real falou antes do corte (${f.falou} pal em ${f.falaS} s) passa do teto calibrado`, f.falou > r.maxPalavrasDoMultiBloco0912({ segundos: f.s, palavrasPorSegundo: pps }))
  }
  const c30 = r.cabeNoMultiBloco0912({ segundos: 30, palavras: 93, palavrasPorSegundo: pps, duracoesOferecidas: [35, 60] })
  const c45 = r.cabeNoMultiBloco0912({ segundos: 45, palavras: 145, palavrasPorSegundo: pps, duracoesOferecidas: [35, 60] })
  const c60 = r.cabeNoMultiBloco0912({ segundos: 60, palavras: 195, palavrasPorSegundo: pps, duracoesOferecidas: [35, 60] })
  const c30b = r.cabeNoMultiBloco0912({ segundos: 30, palavras: 120, palavrasPorSegundo: pps, duracoesOferecidas: [35, 60] })
  t('A11 sugestão: 93 pal em 30 s → 35 s; 120 pal em 30 s → 60 s (pula a que não cabe); 145 em 45 s → 60 s; 195 em 60 s → só encurtar', c30?.sugestao === 35 && c30b?.sugestao === 60 && c45?.sugestao === 60 && c60?.sugestao === null)
  t('A12 cabe no teto, não cabe uma acima', r.cabeNoMultiBloco0912({ segundos: 45, palavras: 125, palavrasPorSegundo: pps })?.cabe === true && r.cabeNoMultiBloco0912({ segundos: 45, palavras: 126, palavrasPorSegundo: pps })?.cabe === false)
  const msg30 = r.mensagemRoteiroLongoMultiBloco0912(c30, 30, 30)
  const msg60 = r.mensagemRoteiroLongoMultiBloco0912(c60, 60, null)
  t('A13 a frase diz quantas palavras cabem, a duração sugerida com o preço e que os créditos voltaram', msg30.includes('Shorten it to about 83 words') && msg30.includes('pick 35 s (30 credits)') && msg30.includes('No video was submitted and your credits are back.') && msg30.includes('end of the narration would be cut off'))
  t('A14 sem duração maior que caiba: só encurtar (nada de sugerir 90 s, que não vai em blocos)', msg60.includes('Shorten it to about 167 words.') && !msg60.includes('pick'))
  let faixaOk = true
  for (const s of [16, 30, 35, 45, 60]) for (let cenas = 2; cenas <= 8; cenas++) {
    const fx = r.faixaDoEscritorMultiBloco0912({ segundos: s, palavrasPorSegundo: pps, cenas })
    const alvo = r.palavrasAlvoDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps })
    const teto = r.maxPalavrasDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps })
    // KINEO-ENSAIO-PISO-BLOCOS-0912 — com o alvo subido ao piso do filme (30 s: 82; 16 s: o teto), a faixa por cena inteira só alcança cenas × ⌊teto/cenas⌋:
    // o piso por cena fica ≥ 95 % do MENOR entre o alvo e esse máximo alcançável (era só o alvo, que nunca ficava acima dele)
    if (!fx || fx[1] * cenas > teto || fx[0] * cenas < Math.min(alvo, cenas * Math.floor(teto / cenas)) * 0.95) faixaOk = false
  }
  t('A15 escritor: a faixa por cena nunca soma acima do teto e o piso fica ≥ 95 % do alvo (16..60 s, 2..8 cenas)', faixaOk)
  t('A16 escritor 45 s em 6 cenas = 20..20 (120 ≤ teto 125); 16 s em 7 cenas = 6..6 (42: alvo 41, teto 43)', JSON.stringify(r.faixaDoEscritorMultiBloco0912({ segundos: 45, palavrasPorSegundo: pps, cenas: 6 })) === '[20,20]' && JSON.stringify(r.faixaDoEscritorMultiBloco0912({ segundos: 16, palavrasPorSegundo: pps, cenas: 7 })) === '[6,6]')
  // ── B. o ensaio de US$ 0 em blocos
  const mb = (s) => ({ alvoPalavras: r.palavrasAlvoDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), maxPalavras: r.maxPalavrasDoMultiBloco0912({ segundos: s, palavrasPorSegundo: pps }), imagemUtilSegundos: r.imagemUtilDoMultiBloco0912({ segundos: s }), tetoSegundos: r.imagemUtilDoMultiBloco0912({ segundos: s }) - 0.5 })
  const ens = (s, n, verbatim = true, k = 4) => dry.classicDryRunReport({ scenes: cenasDe(n, k), targetSeconds: s, secondsPerClip: 10, verbatim, wordsPerSecond: pps, multiBloco: mb(s) })
  for (const f of FILMES) {
    const rep = ens(f.s, f.roteiro, true, Math.ceil(f.s / 6.5))
    t(`B1 ensaio em blocos REPROVA ${f.roteiro} palavras em ${f.s} s (fim cortado)`, rep.pass === false && rep.problems.some((p) => p.includes('FIM da narração seria cortado')))
  }
  // KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12, rodada 2] — o piso em blocos passou a ser 95 % da DURAÇÃO (era 95 % do alvo de fala): a 30 s o alvo
  // calibrado (81 palavras = 28,4 s) fica 0,1 s abaixo do piso de 28,5 s e reprova; a janela que passa é 82..83. 45 s e 60 s: alvo e teto passam.
  t('B2 ensaio em blocos aprova do piso (95 % do alvo) ao teto (82 e 83 em 30 s; 123 e 125 em 45 s; 165 e 167 em 60 s) e reprova 81 em 30 s (o alvo antigo, 28,4 s < 28,5 s)', [[30, 82], [30, 83], [45, 123], [45, 125], [60, 165], [60, 167]].every(([s, n]) => ens(s, n).pass === true) && ens(30, 81).pass === false)
  t('B3 ensaio em blocos reprova uma palavra acima do teto (84 / 126 / 168), também no modo IA', [[30, 84], [45, 126], [60, 168]].every(([s, n]) => ens(s, n).pass === false && ens(s, n, false).pass === false))
  t('B4 ensaio em blocos mede contra o alvo calibrado (expected_words = 123 em 45 s) e reporta o teto', ens(45, 123).expected_words === 123 && ens(45, 123).multibloco_0912?.max_palavras === 125)
  t('B5 ensaio em blocos ainda reprova o roteiro curto demais (60 palavras em 45 s)', ens(45, 60).pass === false)
  t('B6 risco do escalador em blocos = passar do teto (126 em 45 s: sim; 125: não), não a faixa +25 %', ens(45, 126).rescale_risk === true && ens(45, 125).rescale_risk === false)
  // ── D. o escalador da montagem
  const longo = texto(100)
  chamadasLLM = 0
  const semTeto = await comp.scaleVoiceoverScript(longo, 81)
  const semTetoLLM = chamadasLLM
  const comTeto = await comp.scaleVoiceoverScript(longo, 81, { teto: 83 })
  t('D1 sem teto, 100 palavras para 81 fica como está (faixa +25 % de sempre)', semTeto === longo && semTetoLLM === 0)
  t('D2 com o teto do filme em blocos (83), 100 palavras são condensadas', comTeto !== longo && chamadasLLM === 1)
  chamadasLLM = 0
  const noTeto = texto(83)
  t('D3 com teto, quem já cabe (83) não é tocado', (await comp.scaleVoiceoverScript(noTeto, 81, { teto: 83 })) === noTeto && chamadasLLM === 0)
  // ── E. a fiação (texto da fonte)
  const iRegua = rota.indexOf('const reguaMultiBloco0912 = reguaDoMultiBloco0912(')
  const iCalib = rota.indexOf('multiBlocoCalibrado0912 = { alvoPalavras: alvo0912, maxPalavras: teto0912')
  const iDebito = rota.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)')
  const iRecusa = rota.indexOf('if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim && body.dry_run !== true && !bancoProvaStills) {')
  const blocoRecusa = iRecusa > 0 ? rota.slice(iRecusa, rota.indexOf('\n    }\n', iRecusa)) : ''
  const iEscritor = rota.indexOf('const classicWriterOptions = { wordsPerScene: wordsPerSceneFor(duration, clipCount, narrationRate.wordsPerSecond)')
  const iFaixa = rota.indexOf('if (multiBlocoCalibrado0912) { const faixa0912 = faixaDoEscritorMultiBloco0912({ segundos: duration, palavrasPorSegundo: narrationRate.wordsPerSecond, cenas: clipCount }); if (faixa0912) classicWriterOptions.wordsPerScene = faixa0912 }')
  const iLugar = rota.indexOf('const escritorNoLugar = faixaDoEscritorNoLugar(classicWriterOptions.wordsPerScene')
  const iDespacho = rota.indexOf('palavrasPorSegundo: narrationRate.wordsPerSecond,', iRecusa)
  const iEnsaio = rota.indexOf('const classicReport = classicDryRunReport({')
  t('E1 a rota guarda alvo e teto calibrados só quando a régua em blocos vale', iRegua > 0 && iCalib > iRegua && /palavrasAlvoDoMultiBloco0912\(\{ segundos: duration, palavrasPorSegundo: reguaMultiBloco0912 \}\)/.test(rota) && /maxPalavrasDoMultiBloco0912\(\{ segundos: duration, palavrasPorSegundo: reguaMultiBloco0912 \}\)/.test(rota))
  t('E2 a recusa do roteiro literal longo vem depois do débito (estorna) e antes do escritor e do despacho à fal', iDebito > 0 && iRecusa > iDebito && iRecusa > iCalib && iRecusa < iEscritor && iDespacho > iRecusa)
  t('E3 a recusa estorna, solta o claim e responde 422 sem tentar de novo', blocoRecusa.includes('const refunded = await confirmCinematicRefund()') && blocoRecusa.includes("const released = refunded && await releaseBirthClaim('multibloco_verbatim_over_image')") && blocoRecusa.includes('{ status: refunded ? 422 : 503 })') && blocoRecusa.includes('retryable: false') && blocoRecusa.includes('refundConfirmed: refunded'))
  t('E4 a recusa usa a régua viva e a mensagem/sugestão da régua (com o preço da duração sugerida)', blocoRecusa.includes('palavrasPorSegundo: narrationRate.wordsPerSecond') && blocoRecusa.includes('mensagemRoteiroLongoMultiBloco0912(cabe0912, duration, cabe0912.sugestao != null ? creditCostForDuration(costQuality, true, cabe0912.sugestao) + hd1080SobretaxaDe(cabe0912.sugestao) : null, refunded)') && blocoRecusa.includes('supportedDurationsFor(body.engine).filter((d) => imagemUtilDoMultiBloco0912({ segundos: d }) != null)') && blocoRecusa.includes('if (cabe0912 && !cabe0912.cabe && !pronta2912) {'))
  t('E5 o ensaio de US$ 0 não recusa: reprova no relatório (multiBloco no classicReport)', iEnsaio > 0 && /const classicReport = classicDryRunReport\(\{[\s\S]{0,400}multiBloco: multiBlocoCalibrado0912,/.test(rota))
  t('E6 o escritor de cena mira a faixa calibrada em blocos, antes do escritor no lugar', iEscritor > 0 && iFaixa > iEscritor && iFaixa < iLugar)
  t('E7 o tempo dos planos (parte 1) segue na régua REAL, não no alvo', /await despacharOmniMultiBloco0612\(\{(?:(?!revisarBlocos1112)[\s\S])*?palavrasPorSegundo: narrationRate\.wordsPerSecond, \/\/ KINEO-FALA-X-IMAGEM-BLOCOS-0912/.test(rota.slice(rota.indexOf('const despachoMultiBloco0612: '))))
  const iRate = mont.indexOf('const composeRate = (() => {')
  t('E8 a montagem marca o filme em blocos dentro do composeRate', iRate > 0 && mont.indexOf('multiBlocoNaMontagem0912 = multiBloco0912 != null') > iRate)
  t('E9 a montagem mira o alvo calibrado com os blocos do claim', /const alvoMultiBloco0912 = multiBlocoNaMontagem0912 \? palavrasAlvoDoMultiBloco0912\(\{ segundos: duration, blocos: blocosDoClaim0912, palavrasPorSegundo: composeRate\.wordsPerSecond \}\) : null/.test(mont) && mont.includes('const composeTargetWords = alvoMultiBloco0912 ?? ('))
  t('E10 a montagem passa o teto ao escalador', mont.includes('scaledScript = tetoMultiBloco0912 != null ? await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { teto: tetoMultiBloco0912 })') && /const tetoMultiBloco0912 = multiBlocoNaMontagem0912 \? maxPalavrasDoMultiBloco0912\(/.test(mont))
}

// ── B0 / C: o defeito na origin/main e o ensaio fora dos blocos byte a byte
console.log('== o defeito no código da origin/main')
{
  const reguaMain = carrega(REGUA, {}, { [REGUA]: daMain(REGUA) })
  const dryMain = carrega(DRY, {}, { [DRY]: daMain(DRY) })
  const ppsMain = reguaMain.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: 0.9, speed: null, language: 'en' })
  for (const f of FILMES) {
    const rep = dryMain.classicDryRunReport({ scenes: cenasDe(f.roteiro, Math.ceil(f.s / 6.5)), targetSeconds: f.s, secondsPerClip: 10, verbatim: true, wordsPerSecond: ppsMain })
    checa(`B0 origin/main: o ensaio APROVAVA ${f.roteiro} palavras em ${f.s} s (régua ${ppsMain}) e o fim saiu cortado`, rep.pass === true)
  }
  const dryNovo = carrega(DRY)
  const casos = [
    { scenes: cenasDe(93), targetSeconds: 30, secondsPerClip: 10, verbatim: true, wordsPerSecond: 2.85 },
    { scenes: cenasDe(60, 3), targetSeconds: 35, secondsPerClip: 10, verbatim: false, wordsPerSecond: 2.3 },
    { scenes: cenasDe(200, 6), targetSeconds: 60, secondsPerClip: 10, verbatim: false },
    { scenes: cenasDe(40, 3), targetSeconds: 15, secondsPerClip: 6, verbatim: true, wordsPerSecond: 2.5, sceneSeconds: [6, 7, 8], clipLossSeconds: 0.16, sceneFitWordsPerSecond: 2.3, sceneFitStrict: true },
    { scenes: cenasDe(110, 8), targetSeconds: 35, secondsPerClip: 5, verbatim: false, wordsPerSecond: 3.1, sceneSeconds: [5, 5, 5, 5, 5, 5, 5, 5], clipLossSeconds: 0.16, sceneFitWordsPerSecond: 2.3 },
    { scenes: [], targetSeconds: 35, secondsPerClip: 10, verbatim: false },
  ]
  checa('C1 sem `multiBloco` (e com multiBloco: null) o ensaio é o da origin/main, byte a byte', casos.every((c) => JSON.stringify(dryNovo.classicDryRunReport(c)) === JSON.stringify(dryMain.classicDryRunReport(c)) && JSON.stringify(dryNovo.classicDryRunReport({ ...c, multiBloco: null })) === JSON.stringify(dryMain.classicDryRunReport(c))))
}

const carregaTudo = async (muts = {}) => ({ r: carrega(REGUA, muts), dry: carrega(DRY, muts), comp: carrega(COMP, muts) })
console.log('== código real')
await bateria(await carregaTudo(), ROTA_TXT, MONT_TXT)

const troca = (de, para) => (s) => { if (!s.includes(de)) throw new Error('mutante velho: ' + de.slice(0, 60)); return s.replace(de, para) }
const MUTANTES = [
  ['alvo sem folga do fim (voz até a última imagem)', { [REGUA]: troca('export const MULTIBLOCO_FOLGA_DO_FIM_S_0912 = 1.2', 'export const MULTIBLOCO_FOLGA_DO_FIM_S_0912 = 0') }],
  ['teto sem margem (fala = imagem)', { [REGUA]: troca('export const MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912 = 0.5', 'export const MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912 = 0') }],
  ['esquece o trim+sobreposição por bloco', { [REGUA]: troca('export const MULTIBLOCO_PERDA_POR_BLOCO_S_0912 = 0.16', 'export const MULTIBLOCO_PERDA_POR_BLOCO_S_0912 = 0') }],
  ['volta a régua 3,1 × persona', { [REGUA]: troca('MULTIBLOCO_PAL_S_MEDIDO_0912 * fatorDaPersona0912(a.personaSpeed)', '3.1 * (a.personaSpeed ?? 1)') }],
  ['alvo volta a segundos × régua (o fim cortado)', { [REGUA]: troca('  return Math.min(teto, Math.max(alvoDaFala, piso))', '  return typeof a.segundos === \'number\' && typeof a.palavrasPorSegundo === \'number\' && imagemUtilDoMultiBloco0912(a) != null ? Math.round(a.segundos * a.palavrasPorSegundo) : null') }],
  ['tudo cabe', { [REGUA]: troca('const cabe = palavras <= max', 'const cabe = true') }],
  ['sugestão sem conferir se cabe', { [REGUA]: troca('if (m != null && palavras <= m) { sugestao = d; break }', 'if (m != null) { sugestao = d; break }') }],
  ['escritor volta à faixa +10 % sobre o alvo', { [REGUA]: troca('return [lo, Math.max(lo, Math.floor(teto / cenas))] as const', 'return [lo, Math.max(lo, Math.ceil((alvo * 1.1) / cenas))] as const') }],
  ['escritor com piso acima do teto', { [REGUA]: troca('Math.min(Math.ceil(alvo / cenas), Math.floor(teto / cenas))', 'Math.ceil(alvo / cenas)') }],
  ['mensagem sem os créditos de volta', { [REGUA]: troca("${estornoConfirmado ? ' and your credits are back.' : '. Your automatic credit refund is still being confirmed.'}", '.') }],
  ['ensaio sem o teto duro', { [DRY]: troca('  if (mb && totalWords > mb.maxPalavras) {', '  if (false) {') }],
  ['ensaio volta à faixa −8 %/+25 % em blocos', { [DRY]: troca('    ? totalWords > mb.maxPalavras || 1 - totalWords / (pisoDoEscritor0912 != null ? Math.min(expectedWords, pisoDoEscritor0912) : expectedWords) > COMPOSE_RESCALE_FLOOR', /* re-ancorado em KINEO-ENSAIO-PISO-BLOCOS-0912 volta 4 (piso do escritor no lado de baixo) */ '    ? totalWords / expectedWords - 1 > COMPOSE_RESCALE_TOLERANCE || 1 - totalWords / expectedWords > COMPOSE_RESCALE_FLOOR') }],
  ['ensaio esquece o alvo calibrado', { [DRY]: troca('const expectedWords = mb ? mb.alvoPalavras : Math.round(target * wps)', 'const expectedWords = Math.round(target * wps)') }],
  ['ensaio esquece a imagem útil dos blocos', { [DRY]: troca('const footageUseful = mb ? round1(mb.imagemUtilSegundos) : perScene ?', 'const footageUseful = perScene ?') }],
  ['escalador ignora o teto', { [COMP]: troca('words.length <= (teto != null ? Math.min(hi, teto) : hi)', 'words.length <= hi') }],
  ['escalador aplica o teto sempre', { [COMP]: troca('words.length <= (teto != null ? Math.min(hi, teto) : hi)', 'words.length <= Math.min(hi, targetWords + 2)') }],
]
const MUTANTES_TEXTO = [
  ['rota sem a recusa do roteiro literal longo', 'rota', troca('if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim && body.dry_run !== true && !bancoProvaStills) {', 'if (false) {')],
  ['recusa sem estorno', 'rota', troca("        const refunded = await confirmCinematicRefund()\n        const released = refunded && await releaseBirthClaim('multibloco_verbatim_over_image')", "        const refunded = false\n        const released = false")],
  ['recusa também no ensaio de US$ 0', 'rota', troca('if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim && body.dry_run !== true && !bancoProvaStills) {', 'if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim) {')],
  ['ensaio sem o multiBloco', 'rota', troca('        multiBloco: multiBlocoCalibrado0912, //', '        //')],
  ['escritor sem a faixa calibrada', 'rota', troca('if (faixa0912) classicWriterOptions.wordsPerScene = faixa0912 }', '}')],
  ['montagem esquece o alvo calibrado', 'mont', troca('const composeTargetWords = alvoMultiBloco0912 ?? (', 'const composeTargetWords = (')],
  ['planos (parte 1) no alvo, não na régua', 'rota', troca('          palavrasPorSegundo: narrationRate.wordsPerSecond, // KINEO-FALA-X-IMAGEM-BLOCOS-0912', '          palavrasPorSegundo: multiBlocoCalibrado0912?.alvoPalavras, // KINEO-FALA-X-IMAGEM-BLOCOS-0912')],
  ['montagem sem o teto no escalador', 'mont', troca('scaledScript = tetoMultiBloco0912 != null ? await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { teto: tetoMultiBloco0912 })', 'scaledScript = tetoMultiBloco0912 != null ? await scaleVoiceoverScript(voiceoverScript, composeTargetWords)')],
]
let pegos = 0
const total = MUTANTES.length + MUTANTES_TEXTO.length
const roda = async (nome, fn) => {
  const antes = falhas.length
  const okAntes = ok
  console.log(`== mutante: ${nome}`)
  await fn()
  const caiu = falhas.length > antes
  falhas.length = antes
  ok = okAntes
  if (caiu) pegos++
  checa(`M mutante pego: ${nome}`, caiu)
}
for (const [nome, muts] of MUTANTES) await roda(nome, async () => bateria(await carregaTudo(muts), ROTA_TXT, MONT_TXT, '[m] '))
for (const [nome, onde, mut] of MUTANTES_TEXTO) await roda(nome, async () => bateria(await carregaTudo(), onde === 'rota' ? mut(ROTA_TXT) : ROTA_TXT, onde === 'mont' ? mut(MONT_TXT) : MONT_TXT, '[m] '))

console.log(`\n${ok} ok · ${falhas.length} falhas · mutantes pegos ${pegos}/${total}`)
if (falhas.length) { console.log(falhas.join('\n')); process.exit(1) }
