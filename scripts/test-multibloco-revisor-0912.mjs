// KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [revisor 09/12: NÃO PODE IR em 00cdebcb8] — guardião offline + mutantes dos 3 defeitos. Zero rede, zero gasto.
//   1. GRAVE: a recusa 422 pegava o modo "Let AI structure" (o roteiro MARCADO do /api/generate-script vira `verbatim` na rota). Agora só
//      script_mode === 'verbatim' explícito é recusado, e o escritor de roteiro mira [alvo, teto] da régua calibrada quando a duração vai em blocos
//      (era o piso de 3,1 × segundos: 93 palavras para 30 s, 109 para 35 s).
//   2. A recusa dizia "your credits are back" com refunded=false. Agora: estorno não confirmado = 503 e "still being confirmed".
//   3. O teto não era conferido depois do escalador e o fim podia ser cortado. Agora: (a) o compose conta depois do escalador e roda mais uma
//      vez com alvo menor; (b) último recurso, a voz medida que passa da imagem útil é re-sintetizada mais rápida (sem corte do fim).
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => {
  if (cond) { ok++; console.log('  ok  ' + nome) }
  else { falhas.push(nome); console.log('  FALHA ' + nome) }
}
const REGUA = 'lib/cinematic/reguaMultiBloco0912.ts'
const FIM = 'lib/cinematic/omniMultiBlocoFim0612.ts'
const lf = (t) => t.replace(/\r\n/g, '\n')
const carrega = (alvo, muts = {}) => createOfflineLoader({ source: (rel, text) => (muts[rel] ? muts[rel](lf(text)) : lf(text)) })(alvo)
const ROTA = lf(readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'))
const MONT = lf(readFileSync('app/api/compose/route.ts', 'utf8'))
const ESCR = lf(readFileSync('app/api/generate-script/route.ts', 'utf8'))
const palavras = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')
const conta = (t) => String(t).trim().split(/\s+/).filter(Boolean).length

/** A condição da recusa, avaliada de verdade: o texto do `if` da rota com as variáveis do cenário. */
function recusaDispara(rota, cenario) {
  const i = rota.indexOf('    if (multiBlocoCalibrado0912 && ')
  if (i < 0) return 'sem_recusa'
  const cond = rota.slice(i + '    if ('.length, rota.indexOf(') {\n', i))
  return Boolean(new Function(...Object.keys(cenario), `return (${cond})`)(...Object.values(cenario)))
}

async function bateria({ r, fim }, rota, mont, escr, rotulo = '') {
  const t = (n, c) => checa(rotulo + n, c)
  const pps = r.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: 0.9, speed: null, language: 'en' })
  const mb30 = { alvoPalavras: 81, maxPalavras: 83 }
  // ── 1. modo IA não recebe 422; o escritor mira a régua calibrada
  const base = { multiBlocoCalibrado0912: mb30, body: { dry_run: undefined }, bancoProvaStills: false }
  t('1a cliente no modo IA (roteiro marcado, verbatim=true, script_mode=ai) com 93 palavras em 30 s NÃO recebe a recusa', recusaDispara(rota, { ...base, userSaysVerbatim: false, verbatim: true }) === false)
  t('1b o mesmo roteiro com "Use my script as is" (script_mode=verbatim) é recusado antes da fal', recusaDispara(rota, { ...base, userSaysVerbatim: true, verbatim: true }) === true)
  t('1c o ensaio de US$ 0 e os stills nunca recusam', recusaDispara(rota, { ...base, userSaysVerbatim: true, verbatim: true, body: { dry_run: true } }) === false && recusaDispara(rota, { ...base, userSaysVerbatim: true, verbatim: true, bancoProvaStills: true }) === false)
  t('1d fora do filme em blocos nunca recusa', recusaDispara(rota, { ...base, multiBlocoCalibrado0912: null, userSaysVerbatim: true, verbatim: true }) === false)
  t("1e userSaysVerbatim é o script_mode === 'verbatim' explícito do pedido", rota.includes("const userSaysVerbatim = ((body.script_mode ?? '') as string).toLowerCase() === 'verbatim'") && rota.indexOf('const userSaysVerbatim =') < rota.indexOf('    if (multiBlocoCalibrado0912 && '))
  const f30 = r.faixaDoRoteiroEmBlocos0912({ segundos: 30, palavrasPorSegundo: pps })
  const f35 = r.faixaDoRoteiroEmBlocos0912({ segundos: 35, palavrasPorSegundo: pps })
  const f60 = r.faixaDoRoteiroEmBlocos0912({ segundos: 60, palavrasPorSegundo: pps })
  t('1f escritor em blocos: 30 s = 82–83, 35 s = 95–96, 60 s = 165–167 (era 93 e 109 de piso a 30 e 35 s; KINEO-ENSAIO-PISO-BLOCOS-0912: o alvo sobe ao piso de 95 % do filme)', f30?.min === 82 && f30?.max === 83 && f35?.min === 95 && f35?.max === 96 && f60?.min === 165 && f60?.max === 167)
  t('1g escritor: 15 s e 90 s não vão em blocos (null)', r.faixaDoRoteiroEmBlocos0912({ segundos: 15, palavrasPorSegundo: pps }) === null && r.faixaDoRoteiroEmBlocos0912({ segundos: 90, palavrasPorSegundo: pps }) === null)
  t('1h /api/generate-script decide pela MESMA porta da rota (isSeedance15 + vaiEmBlocos0912 + resolverViaMultiBloco0612 + reguaDoMultiBloco0912), com o plano lido no servidor',
    /const faixaEmBlocos0912 = colado\.pasted \? null : await \(async \(\) => \{[\s\S]{0,400}if \(!isSeedance15\(motor0912\) \|\| imagemUtilDoMultiBloco0912\(\{ segundos: alvoSegundos \}\) == null\) return null[\s\S]{0,300}from\('profiles'\)\.select\('plan'\)[\s\S]{0,250}const \{ isPayingPlan \} = await import\('@\/app\/api\/admin\/_shared\/mrr'\)\s*const paganteAtivo = isPayingPlan\([\s\S]{0,400}vaiEmBlocos0912\(\{\s*viaAtiva: resolverViaMultiBloco0612\(\{ casaExata: contaDaCasaExata0212\(user\.email\), paganteAtivo,[\s\S]{0,600}reguaDoMultiBloco0912\(\{ ehMultiBloco, family: 'classic'/.test(escr) && escr.includes('        const ehMultiBloco = vaiEmBlocos0912({'))
  t('1h1 texto colado continua sem faixa mesmo com cena pública', escr.includes('const faixaEmBlocos0912 = colado.pasted ? null : await'))
  t('1h2 o escritor não importa o mrr no topo (ele puxa a Stripe; os guardiões offline do escritor carregam a rota sem ela)', !/^import [^\n]*admin\/_shared\/mrr/m.test(escr))
  t('1i o piso do escritor em blocos é o alvo calibrado', escr.includes(': faixaEmBlocos0912 ? faixaEmBlocos0912.min : minWordsFor(alvoSegundos,'))
  t('1j o prompt recebe a faixa e diz [alvo, teto] e o teto duro; sem ela, a conta de sempre',
    escr.includes('buildSystemPrompt(language, alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo, faixaEmBlocos0912, shortPlan, comCena3012)')
    && escr.includes('const pisoDoPrompt0912 = emBlocos0912 ? emBlocos0912.min : minWordsFor(targetSeconds, wordsPerSecond, coverage, ritmoLanguage)')
    && escr.includes('const tetoDoPrompt0912 = emBlocos0912 ? emBlocos0912.max : maxWordsFor(targetSeconds, wordsPerSecond, coverage, ritmoLanguage)')
    && escr.includes('- Total script: ${pisoDoPrompt0912}-${tetoDoPrompt0912} spoken words.')
    && escr.includes('HARD CEILING: never more than ${emBlocos0912.max} spoken words.'))
  // ── 2. estorno não confirmado não mente
  const c30 = r.cabeNoMultiBloco0912({ segundos: 30, palavras: 93, palavrasPorSegundo: pps, duracoesOferecidas: [35, 60] })
  const ok30 = r.mensagemRoteiroLongoMultiBloco0912(c30, 30, 30, true)
  const falho30 = r.mensagemRoteiroLongoMultiBloco0912(c30, 30, 30, false)
  t('2a estorno confirmado: "your credits are back"', ok30.includes('your credits are back'))
  t('2b estorno NÃO confirmado: nada de "credits are back", e sim "still being confirmed"', !falho30.includes('credits are back') && falho30.includes('Your automatic credit refund is still being confirmed.'))
  const bloco = rota.slice(rota.indexOf('    if (multiBlocoCalibrado0912 && '), rota.indexOf('    const classicWriterOptions = {'))
  t('2c a rota passa o estorno à mensagem e responde 503 quando ele não confirmou (o padrão da casa)', bloco.includes('creditCostForDuration(costQuality, true, cabe0912.sugestao) + hd1080SobretaxaDe(cabe0912.sugestao) : null, refunded)') && bloco.includes('}, { status: refunded ? 422 : 503 }) // o padrão da casa'))
  // ── 3a. o teto depois do escalador
  const chamadas = []
  const fakeEscala = (saida) => async (texto, alvo, teto) => { chamadas.push({ alvo, teto }); if (saida === 'erro') throw new Error('timeout'); return palavras(saida) }
  const g = (n, saida) => r.garantirTetoNoEscalador0912({ texto: palavras(n), alvo: 81, teto: 83, contar: conta, escalar: fakeEscala(saida) })
  chamadas.length = 0
  const dentro = await g(83, 70)
  t('3a1 dentro do teto: o escalador não é chamado de novo', dentro.chamou === false && chamadas.length === 0 && conta(dentro.texto) === 83)
  chamadas.length = 0
  const fora = await g(100, 79)
  t('3a2 o GPT devolveu 100 para 81 (teto 83): 2ª passada com alvo menor (81 − 17 = 64) e o texto encurta', fora.chamou && chamadas.length === 1 && chamadas[0].alvo === 64 && chamadas[0].teto === 83 && conta(fora.texto) === 79)
  const erro = await g(100, 'erro')
  t('3a3 a 2ª passada falhou: fica o texto (a voz acelerada decide), com o erro anotado', erro.chamou && conta(erro.texto) === 100 && erro.erro === 'timeout')
  const piorou = await g(100, 120)
  t('3a4 a 2ª passada que alonga é descartada', conta(piorou.texto) === 100)
  const iCatch = mont.indexOf("        console.error('[compose] script scaling failed:', msg)")
  const iRede = mont.indexOf('const rede0912 = await garantirTetoNoEscalador0912({')
  const iTTS = mont.indexOf('    // Step 2 — Generate TTS.')
  t('3a5 a montagem confere o teto DEPOIS do escalador (também quando ele falhou e voltou o texto cru), antes da voz',
    iCatch > 0 && iRede > iCatch && iRede < iTTS && /if \(alvoMultiBloco0912 != null && tetoMultiBloco0912 != null\) \{\n\s+const rede0912/.test(mont)
    && mont.includes('contar: (t) => narrationWordCount(t, language),') && mont.includes('escalar: (t, alvo, teto) => scaleVoiceoverScript(t, alvo, { teto }),') && mont.includes('scaledScript = rede0912.texto'))
  // ── 3b. a voz medida que passa da imagem: acelera, o fim não é cortado
  const util30 = r.imagemUtilDoMultiBloco0912({ segundos: 30 })
  const casos = [
    { voz: 93 / 2.85, nome: 'roteiro do modo IA, 93 palavras em 30 s (32,6 s de voz)' },
    { voz: 31.0, nome: 'GPT 6 % acima' },
    { voz: 33.0, nome: '13 % acima (passa do natural ×1,10)' },
  ]
  for (const c of casos) {
    const a = r.aceleracaoDaVozNoMultiBloco0912({ vozSegundos: c.voz, imagemUtilSegundos: util30 })
    const depois = c.voz / a.fator
    const fimReal = fim.limitarFimOmniMultiBloco0612({ omniMultiBloco: true, totalDuration: depois, clipSeconds: [15, 15] })
    t(`3b ${c.nome}: acelera ×${a.fator} e o fim NÃO é cortado pela montagem`, a.precisa && a.cobreTudo && depois <= util30 - 0.5 + 1e-6 && fimReal.cortouNaFilmagem === false)
    const semRede = fim.limitarFimOmniMultiBloco0612({ omniMultiBloco: true, totalDuration: c.voz, clipSeconds: [15, 15] })
    t(`3b ${c.nome}: sem a rede, a montagem cortaria (o defeito)`, semRede.cortouNaFilmagem === true)
  }
  const a13 = r.aceleracaoDaVozNoMultiBloco0912({ vozSegundos: 33.0, imagemUtilSegundos: util30 })
  t('3b acima de ×1,10 marca acimaDoNatural (evento) e acelera mesmo assim', a13.acimaDoNatural === true && a13.fator > 1.1)
  const a40 = r.aceleracaoDaVozNoMultiBloco0912({ vozSegundos: 40, imagemUtilSegundos: util30 })
  t('3b teto de sanidade ×1,25 (cobreTudo=false vai no evento)', a40.fator === 1.25 && a40.cobreTudo === false)
  t('3b voz dentro da imagem: nada muda', r.aceleracaoDaVozNoMultiBloco0912({ vozSegundos: 29.5, imagemUtilSegundos: util30 }).precisa === false)
  const iCorretivo = mont.indexOf("console.warn('[compose] corrective TTS pass failed — keeping original:', msg)")
  const iVoz = mont.indexOf('if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode && !hasUserVoice) {')
  const iStep2b = mont.indexOf('    // Step 2b + Step 3 — Fix 3 (12/06)')
  const blocoVoz = iVoz > 0 ? mont.slice(iVoz, iStep2b) : ''
  t('3b5 a montagem acelera a voz depois do corretivo e antes do upload/Whisper, também no texto literal (sem claimVerbatim na condição)',
    iCorretivo > 0 && iVoz > iCorretivo && iVoz < iStep2b && !blocoVoz.includes('claimVerbatim') && !blocoVoz.includes('explicitSpeed == null'))
  // KINEO-FIM-INTEIRO-1112 [CEO 11/12, f40a5486 e b6513e02] — regra nova: o CACHE re-sintetiza (é a nossa TTS do mesmo texto); clonada/reserva não.
  // Ao trocar, o cache sai de cena (Whisper e upload da voz nova) e a voz acelerada não é gravada na chave da velocidade normal.
  t('3b6 re-síntese do MESMO texto a partir da velocidade atual, só quando encurta. Preserva a voz enviada e o avatar, invalida o cache e registra o evento',
    blocoVoz.includes('const velocidadeDeAntes2612 = velocidadeDoAudio0912') && blocoVoz.includes('await generateTTS(scaledScript, velocidadeDeAntes2612 * fator, vertical, narrationTier, language, generoDoNarrador)') /* reancorado KINEO-ORDEM-DO-FIM-2612 */
    && blocoVoz.includes('if (d0912 > 0.5 && d0912 < realAudioDuration) {') && blocoVoz.includes("const semResintese0912 = hasUserVoice || avatarMode ? 'voz_externa' : null") && blocoVoz.includes('for (let volta = 1; !semResintese0912 && ') && blocoVoz.includes('cachedVoiceover = null') && blocoVoz.includes('do_cache: doCache0912')
    && mont.includes('!!voiceoverCacheKey && !vozAceleradaNoMultiBloco1112')
    && blocoVoz.includes("name: 'multibloco_voz_acelerada'") && mont.includes('velocidadeDoAudio0912 = correctiveSpeed'))
}

const carregaTudo = (muts = {}) => ({ r: carrega(REGUA, muts), fim: carrega(FIM, muts) })
console.log('== código real')
await bateria(carregaTudo(), ROTA, MONT, ESCR)

const troca = (de, para) => (s) => { if (!s.includes(de)) throw new Error('mutante velho: ' + de.slice(0, 70)); return s.replace(de, para) }
const MUT_LIB = [
  ['mensagem ignora o estorno', { [REGUA]: troca("${estornoConfirmado ? ' and your credits are back.' : '. Your automatic credit refund is still being confirmed.'}", ' and your credits are back.') }],
  ['rede (a) nunca chama', { [REGUA]: troca('if (!(antes > a.teto)) return', 'if (true) return') }],
  ['rede (a) não reduz o alvo', { [REGUA]: troca('Math.floor(a.alvo - (antes - a.teto))', 'Math.floor(a.alvo)') }],
  ['rede (a) aceita texto mais longo', { [REGUA]: troca('return r && depois < antes ?', 'return r ?') }],
  ['rede (b) nunca acelera', { [REGUA]: troca('voz <= util) return { precisa: false', 'true) return { precisa: false') }],
  ['rede (b) para no ×1,10 (o fim volta a ser cortado)', { [REGUA]: troca('const fator = Math.min(necessario, MULTIBLOCO_ACELERA_MAX_0912)', 'const fator = Math.min(necessario, MULTIBLOCO_ACELERA_NATURAL_0912)') }],
  ['rede (b) mira a imagem inteira, sem margem', { [REGUA]: troca('Math.ceil((voz / (util - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912)) * 1000) / 1000', 'Math.ceil((voz / util) * 1000) / 1000 - 0.01') }],
  ['escritor em blocos volta ao piso 3,1 × segundos', { [REGUA]: troca('return { min: alvo, max: Math.max(alvo, teto) }', 'return { min: Math.ceil((a.segundos ?? 0) * 3.1), max: Math.ceil((a.segundos ?? 0) * 3.1 * 1.2) }') }],
]
const MUT_TXT = [
  ['recusa volta a pegar o modo IA (verbatim de marcador)', 'rota', troca('    if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim && ', '    if (multiBlocoCalibrado0912 && verbatim && ')],
  ['recusa sempre 422', 'rota', troca('}, { status: refunded ? 422 : 503 }) // o padrão da casa', '}, { status: 422 }) // o padrão da casa')],
  ['rota não passa o estorno à mensagem', 'rota', troca('cabe0912.sugestao) : null, refunded)', 'cabe0912.sugestao) : null)')],
  ['montagem sem a rede (a)', 'mont', troca('scaledScript = rede0912.texto', 'void rede0912.texto')],
  ['montagem: rede (b) pula o texto literal', 'mont', troca('if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode && !hasUserVoice) {', 'if (multiBlocoNaMontagem0912 && !avatarMode && !hasUserVoice && !claimVerbatim) {')],
  ['montagem: rede (b) acelera do 1,0 e não da velocidade do áudio', 'mont', troca('await generateTTS(scaledScript, velocidadeDeAntes2612 * fator,', 'await generateTTS(scaledScript, fator,')],
  ['texto colado herda a faixa', 'escr', troca('const faixaEmBlocos0912 = colado.pasted ?', 'const faixaEmBlocos0912 = false ?')],
  ['escritor sem a faixa no piso', 'escr', troca(': faixaEmBlocos0912 ? faixaEmBlocos0912.min : minWordsFor(alvoSegundos,', ': minWordsFor(alvoSegundos,')],
  ['escritor sem a faixa no prompt', 'escr', troca('idiomaDoRitmo, faixaEmBlocos0912, shortPlan, comCena3012)', 'idiomaDoRitmo, undefined, shortPlan, comCena3012)')],
  ['montagem tenta refazer voz externa', 'mont', troca("hasUserVoice || avatarMode ? 'voz_externa' : null", 'null')],
  ['escritor sem a porta da rota', 'escr', troca('const ehMultiBloco = vaiEmBlocos0912({', 'const ehMultiBloco = true || vaiEmBlocos0912({')],
]
let pegos = 0
const roda = async (nome, fn) => {
  const antes = falhas.length, okAntes = ok
  console.log(`== mutante: ${nome}`)
  await fn()
  const caiu = falhas.length > antes
  falhas.length = antes
  ok = okAntes
  if (caiu) pegos++
  checa(`M mutante pego: ${nome}`, caiu)
}
for (const [nome, muts] of MUT_LIB) await roda(nome, () => bateria(carregaTudo(muts), ROTA, MONT, ESCR, '[m] '))
for (const [nome, onde, mut] of MUT_TXT) await roda(nome, () => bateria(carregaTudo(), onde === 'rota' ? mut(ROTA) : ROTA, onde === 'mont' ? mut(MONT) : MONT, onde === 'escr' ? mut(ESCR) : ESCR, '[m] '))

const total = MUT_LIB.length + MUT_TXT.length
console.log(`\n${ok} ok · ${falhas.length} falhas · mutantes pegos ${pegos}/${total}`)
if (falhas.length) { console.log(falhas.join('\n')); process.exit(1) }
