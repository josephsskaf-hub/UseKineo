// KINEO-FATIA-16S-SEM-H3-0612 — guardião offline + mutantes + ensaio com texto curto de cada cena (Faixa 3 · 06/12).
// Executa o código real de lib/cinematic/fatia16sSemH30612.ts + lib/kling4Trial.ts (buildKling4TrialInput) +
// lib/cinematic/filmQuality.ts (promptDaCenaKling4) e confere a ligação em app/api/generate-video-cinematic/route.ts.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/fatia16sSemH30612.ts'
const K4 = 'lib/kling4Trial.ts'
const CK = 'lib/cinematic/cenaKling4.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const M = carrega()
const K = createOfflineLoader()(K4)
const C = createOfflineLoader()(CK)
const ROTA = fs.readFileSync(ROUTE, 'utf8').replace(/\r\n/g, '\n')

const basePorta = {
  casaExata: true, filme15s: true, candidatoGratis: false, desenhoInfantil: false,
  ensaioK4: false, estrela: false, aspecto: '16:9', pago: true, admitidoGratis: false,
  filmesAntes: 2, debitosAntes: 2, barradoNaTrava: false,
}

// (A) Chave OFF / internal sem casaExata = origin/main 1335829cc byte a byte
checa('A1 chave nasce em internal (nunca abre cliente sozinha)', M.FATIA_16S_SEM_H3_0612 === 'internal')
checa('A2 modo off devolve null na porta, tentar:false no ritmo e null no ensaio mesmo para casa',
  M.portaFatia16s0612({ ...basePorta, modo: 'off' }) === null &&
  M.tentarRitmoFatia16s0612({ modo: 'off', casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 } }).tentar === false &&
  M.relatoEnsaioFatia16s0612({ modo: 'off', casaExata: true, duration: 15, aspecto: '16:9', porta0212: null, fatia: null, cenasCurtas: ['a'] }) === null)
checa('A3 internal com casaExata=false bloqueia cliente externo byte a byte',
  M.portaFatia16s0612({ ...basePorta, casaExata: false }) === null &&
  M.tentarRitmoFatia16s0612({ casaExata: false, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 } }).tentar === false)

// (B) Os 3 vazamentos <= 16 s fechados + guardas de segurança preservados
const p16x9 = M.portaFatia16s0612({ ...basePorta, aspecto: '16:9', desenhoInfantil: false })
const pKids = M.portaFatia16s0612({ ...basePorta, aspecto: '9:16', desenhoInfantil: true })
const pKids16 = M.portaFatia16s0612({ ...basePorta, aspecto: '16:9', desenhoInfantil: true })
checa('B1 vazamento 1 (15 s em 16:9) entra na fatia com motivo_antes_h3 correto',
  p16x9 !== null && p16x9.aspecto === '16:9' && p16x9.motivo_antes_h3 === 'aspecto_16x9_fora_da_porta0212')
checa('B2 vazamento 2 (15 s /kids-cartoon pago/casa em 9:16 e 16:9) entra na fatia sem tocar grátis',
  pKids !== null && pKids.motivo_antes_h3 === 'desenho_infantil_fora_da_porta0212' &&
  pKids16 !== null && pKids16.motivo_antes_h3 === 'desenho_infantil_16x9_fora_da_porta0212')
checa('B3 guardas preservados: barradoNaTrava, candidatoGratis, estrela, 1:1, 4:5 e 9:16 normal ficam fora (null)',
  M.portaFatia16s0612({ ...basePorta, barradoNaTrava: true }) === null &&
  M.portaFatia16s0612({ ...basePorta, candidatoGratis: true }) === null &&
  M.portaFatia16s0612({ ...basePorta, estrela: true }) === null &&
  M.portaFatia16s0612({ ...basePorta, aspecto: '1:1' }) === null &&
  M.portaFatia16s0612({ ...basePorta, aspecto: '4:5' }) === null &&
  M.portaFatia16s0612({ ...basePorta, aspecto: '9:16', desenhoInfantil: false }) === null)
checa('B4 kids gratuito (pago=false, casaExata=false) mesmo em public não entra na fatia (nunca toca grátis)',
  M.portaFatia16s0612({ ...basePorta, modo: 'public', casaExata: false, pago: false, admitidoGratis: true, desenhoInfantil: true, aspecto: '9:16' }) === null)

const r160 = M.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, scriptSpeedAtual: 1 })
const r165 = M.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.5 }, scriptSpeedAtual: 1 })
const r166 = M.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.6 }, scriptSpeedAtual: 1 })
const rJaAcelerado = M.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, scriptSpeedAtual: 1.08 })
checa('B5 vazamento 3 (15,6–16,5 s) autoriza 1,08x sem reescrever texto; >16,5 s ou já acelerado não tenta',
  r160.tentar === true && r160.novoSpeed === 1.08 &&
  r165.tentar === true && r166.tentar === false && rJaAcelerado.tentar === false)

// (C) Conversão REAL do buildKling4TrialInput + promptDaCenaKling4 (texto curto <= 512) -> Gemini Omni v1.2 16:9
const styleFoto = { look: 'photoreal', lookPhrase: 'photorealistic cinematic film', suffix: ', sharp focus, natural lighting' }
const cenasLongas = [
  'Wide shot of the 1872 wooden sailing brigantine Mary Celeste drifting through dense Atlantic fog at dawn, canvas sails slack, no readable text.',
  'Medium tracking shot across the empty weathered wooden deck of the 1872 sailing ship with slack ropes and empty lifeboat davits, misty ocean waves.',
  'Dim 1872 wooden captain cabin with brass compass, oil lamp, open blank logbook and untouched meal on the wooden table as faint vapor rises from the hold.',
]
const cenasCurtas = cenasLongas.map((p, i) => C.promptDaCenaKling4(p, styleFoto, i, true))
const k4i2v = K.buildKling4TrialInput(cenasCurtas, ['https://v3b.fal.media/files/b/mc1.jpg', null, null])
const g16i2v = M.adaptarEntradaGemini16x9_0612({ wireModel: k4i2v.model, wireInput: k4i2v.input })
const k4ref = K.buildKling4ReferenceInput(cenasCurtas.map((p) => ({ prompt: p, duration: 5 })), { imageUrl: 'https://v3b.fal.media/files/b/pickles.jpg', continuity: 'Keep @Image1 consistent.' })
const g16ref = M.adaptarEntradaGemini16x9_0612({ wireModel: k4ref.model, wireInput: k4ref.input, nomesRef: ['Pickles'] })
checa('C1 textos curtos reais (<= 512) geram payload 16:9 i2v e ref válidos no schema Gemini Omni v1.2',
  cenasCurtas.every((t) => Array.from(t).length <= 512) &&
  g16i2v !== null && g16i2v.model === 'google/gemini-omni-flash/v1.2/image-to-video' &&
  g16i2v.entrada.aspect_ratio === '16:9' && g16i2v.entrada.image_url === 'https://v3b.fal.media/files/b/mc1.jpg' &&
  g16i2v.entrada.prompt.includes('widescreen 16:9') && g16i2v.entrada.prompt.includes('Camera upright, level horizontal horizon.') &&
  g16ref !== null && g16ref.model === 'google/gemini-omni-flash/v1.2/reference-to-video' &&
  g16ref.entrada.image_urls[0] === 'https://v3b.fal.media/files/b/pickles.jpg' &&
  g16ref.entrada.prompt.includes('the first reference image shows Pickles'))

const ensaio = M.relatoEnsaioFatia16s0612({ casaExata: true, duration: 15, aspecto: '16:9', porta0212: null, fatia: p16x9, cenasCurtas })
checa('C2 ensaio sem gasto inclui texto curto de todas as 3 cenas e custo US$ 1,2285',
  ensaio !== null && ensaio.ativa === true && ensaio.destino_novo === 'gemini_omni_15s' &&
  ensaio.custo_omni_usd === 1.2285 && ensaio.cenas_texto_curto.length === 3 &&
  ensaio.cenas_texto_curto.every((c) => c.chars > 0 && c.chars <= 512))

// (D) Ligação real + execução real de tentarGemini2511 extraído de route.ts (VOLTA 1 & 2 provados em execução)
checa('D1 route.ts liga portaFatia16s0612, tentarRitmoFatia16s0612, 16:9 sem queda Kling 4 9:16, nome2511 limpo, speed 1.08x e ensaio dry_run sem tocar razão do grátis',
  ROTA.includes('const fatia16s0612: PortaFatia16s0612 | null = !segundo0201 && !porta0212Base && KLING4_TRIAL_LIVE ? portaFatia16s0612(') &&
  ROTA.includes('const porta0212: PortaDoFilme15s0212 | null = porta0212Base ?? fatia16s0612?.porta ?? null') &&
  ROTA.includes('const ajusteRitmo0612 = tentarRitmoFatia16s0612(') &&
  ROTA.includes("const eh16x9Fatia0612 = (typeof museLargo0201 !== 'undefined' && museLargo0201) || typeof fatia16s0612 !== 'undefined' && fatia16s0612?.aspecto === '16:9'") &&
  ROTA.includes('nomesRef: [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])]') &&
  ROTA.includes('gemini2511.entrada = g16x9.entrada; gemini2511.kling4 = null') &&
  ROTA.includes('throw new Kling4TrialRefusedError(0) // KINEO-FATIA-16S-SEM-H3-0612: recusa 4xx em 16:9 cai limpo no H3 16:9, nunca no Kling 4 9:16') &&
  ROTA.replace(/\s+/g,' ').includes("reserve: () => segundo0201 ? import('@/lib/segundoNaVolta0201Server').then(m => m.reserva0201(cinematicAdmin, user.id, generationId)) : porta0212 ? reservaDaPorta0212()") &&
  ROTA.includes('(kling4Trial?.job && ritmoFatia16s0612.speed !== null) ? ritmoFatia16s0612.speed') &&
  ROTA.includes('...(ensaioFatia16s0612 ? { fatia_16s_sem_h3_0612: ensaioFatia16s0612 } : {}),'))

const ts = (await import('typescript')).default
const iniTG = ROTA.indexOf('    const tentarGemini2511 = async () => {')
const fimTG = ROTA.indexOf('\n    const teto0212 =', iniTG)
const inicioReserva = ROTA.indexOf('    let semMargem0201 = false')
checa('D1b a reserva precede a tentativa', inicioReserva > 0 && inicioReserva < iniTG && fimTG > iniTG)
const corpoTentarGemini = ROTA.slice(inicioReserva, fimTG)

async function rodarTentarGemini(src, opts) {
  const js = ts.transpileModule(src + '\nreturn tentarGemini2511;', { compilerOptions: { target: 9, module: 99 } }).outputText
  class FakeRefused extends Error { constructor(c) { super('refused_' + c); this.code = c } }
  class FakeGemini4xx extends Error { constructor(h) { super('g_' + h); this.http = h } }
  const gemini2511 = { entrada: null, kling4: null, recusaNoEnvio: null }
  const envios = []
  const fn = new Function(
    'fatia16s0612', 'motorDoFilmeGratis2511', 'cinematicAdmin', 'GEMINI_NA_ESTEIRA_2511', 'geminiNaEsteiraLigado',
    'user', 'kling4PorSecao', 'kling4Prompts', 'kling4ApprovedStills', 'kling4Timing', 'buildKling4TrialInput',
    'adaptarEntradaGemini16x9_0612', 'Kling4TrialRefusedError', 'submitGeminiTrialVideo', 'kling4Posts', 'ctxDespacho',
    'gemini2511', 'writeServerEvent', 'GEMINI_ENVIO_EVENTO', 'generationId', 'GeminiRecusadoNoEnvio',
    'KLING4_REFERENCE_MODEL', 'geminiDoGratis0212', 'TRIAL_OMNI_0212', 'semFamosoNoTextoDoMotor2511',
    'geminiDoKling4', 'geminiRefNaturalLigada', 'GEMINI_REF_NATURAL_3011', 'isDryRunAccount', 'body',
    'fala2511', 'qualitySnapshot', 'lerFalas2511', 'nomesDaFala2511', 'isStylizedLook', 'styleAnchor',
    'desenhoInfantil', 'admitirFalantes2511', 'mentionsRealPerson', 'moderateContent', 'vozDaFicha2511',
    'geminiFaladoDoKling4', 'falaSemAspas3011',
    'porta0212', 'retomadaSemH3_1012', 'reservarEnvio0201',
    js,
  )(
    { aspecto: '16:9', porta: 'casa', versao: M.FATIA_16S_SEM_H3_0612_VERSAO, motivo_antes_h3: 'aspecto_16x9_fora_da_porta0212' },
    async () => opts.motor ?? 'gemini', {}, 'public', () => true,
    { id: 'u1', email: 'casa@kineo' }, (x) => x, cenasCurtas, [], opts.timing ?? {},
    () => opts.wire ?? k4ref, M.adaptarEntradaGemini16x9_0612, FakeRefused,
    async (entrada, _deps, model) => {
      envios.push({ entrada, model })
      if (opts.recusaHttp) throw new FakeGemini4xx(opts.recusaHttp)
      return { requestId: 'req-16x9-ok', model, submittedAt: '2026-12-06T00:00:00Z' }
    },
    0, () => ({ totalPosts: 0 }), gemini2511, async () => true, 'gemini_esteira_envio', 'gen-1', FakeGemini4xx,
    'kling/v4/reference-to-video', () => null, 'on',
    (nome) => String(nome).replace(/Elon Musk/gi, 'tech founder'),
    () => null, () => false, 'off', () => true, {},
    { marcador: null }, null, () => ({}), () => [], () => false, styleFoto,
    { ativo: false }, () => null, () => false, async () => ({ ok: true }), () => '', () => ({}), false,
    'casa', false, async () => { throw Error('A porta já reservou o filme') },
  )
  let erro = null, job = null
  try { job = await fn() } catch (e) { erro = e }
  if (erro && !(erro instanceof FakeRefused)) throw erro
  return { job, erro, refused: erro instanceof FakeRefused, gemini2511, envios }
}

const rRecusa = await rodarTentarGemini(corpoTentarGemini, { recusaHttp: 422 })
checa('D2 execução real: 16:9 recusado (422) no Gemini lança Kling4TrialRefusedError (nunca cai em Kling 4 9:16)',
  rRecusa.refused === true && rRecusa.job === null && rRecusa.gemini2511.recusaNoEnvio === 422)

const rMotorK4 = await rodarTentarGemini(corpoTentarGemini, { motor: 'kling4' })
checa('D3 execução real: 16:9 com chave motor=kling4 lança Kling4TrialRefusedError (nunca cai em Kling 4 9:16)',
  rMotorK4.refused === true && rMotorK4.job === null && rMotorK4.envios.length === 0)

const rFamoso = await rodarTentarGemini(corpoTentarGemini, {
  timing: {
    referenciaUnica: { nomes: ['Elon Musk'], segundo: { nomes: ['Harry Potter'] } },
    papelVisual2411: (n) => String(n).replace(/Harry Potter/gi, 'young wizard'),
  },
  wire: {
    model: 'kling/v4/reference-to-video',
    input: {
      ...k4ref.input,
      image_urls: ['https://v3b.fal.media/files/b/r1.jpg', 'https://v3b.fal.media/files/b/r2.jpg'],
    },
  },
})
checa('D4 execução real: 16:9 aceito aplica papelDoNome2511 + semFamosoNoTextoDoMotor2511 no cabeçalho e grava gemini2511.kling4 = null',
  rFamoso.job !== null && rFamoso.gemini2511.kling4 === null &&
  rFamoso.envios.length === 1 &&
  rFamoso.envios[0].entrada.aspect_ratio === '16:9' &&
  !rFamoso.envios[0].entrada.prompt.includes('Elon Musk') &&
  !rFamoso.envios[0].entrada.prompt.includes('Harry Potter') &&
  rFamoso.envios[0].entrada.prompt.includes('tech founder') &&
  rFamoso.envios[0].entrada.prompt.includes('young wizard'))

// (M) Mutantes do módulo e da rota real
let mortos = 0
const mutantes = [
  ['M1 chave vira public', (t) => t.replace("FATIA_16S_SEM_H3_0612: ModoFatia16sSemH30612 = 'internal'", "FATIA_16S_SEM_H3_0612: ModoFatia16sSemH30612 = 'public'"),
    (X) => X.FATIA_16S_SEM_H3_0612 !== 'internal'],
  ['M2 off deixa passar porta', (t) => t.replace("return modo === 'public' || (modo === 'internal' && casaExata === true)", 'return true'),
    (X) => X.portaFatia16s0612({ ...basePorta, modo: 'off' }) !== null],
  ['M3 antifraude barradoNaTrava vaza', (t) => t.replace('|| f.barradoNaTrava)', ')'),
    (X) => X.portaFatia16s0612({ ...basePorta, barradoNaTrava: true }) !== null],
  ['M4 1:1 vaza na porta (kids 1:1)', (t) => t.replace("if (f.aspecto !== '9:16' && f.aspecto !== '16:9') return null", 'if (false) return null'),
    (X) => X.portaFatia16s0612({ ...basePorta, desenhoInfantil: true, aspecto: '1:1' }) !== null],
  ['M5 kids grátis vaza na porta', (t) => t.replace('else if (!f.desenhoInfantil && f.admitidoGratis', 'else if (f.admitidoGratis'),
    (X) => X.portaFatia16s0612({ ...basePorta, modo: 'public', casaExata: false, pago: false, admitidoGratis: true, desenhoInfantil: true, aspecto: '9:16' }) !== null],
  ['M6 ritmo ignora teto 16,5 s', (t) => t.replace('s > FATIA_16S_TETO_RITMO_S', 's > 30'),
    (X) => X.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.6 }, scriptSpeedAtual: 1 }).tentar === true],
  ['M7 ritmo acelera de novo quem já está em 1,08x', (t) => t.replace('if (speedAtual > 1.0) return { tentar: false }', 'if (false) return { tentar: false }'),
    (X) => X.tentarRitmoFatia16s0612({ casaExata: true, fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, scriptSpeedAtual: 1.08 }).tentar === true],
  ['M8 16:9 perde upright', (t) => t.replace(' Camera upright, level horizontal horizon.', ''),
    (X) => !X.adaptarEntradaGemini16x9_0612({ wireModel: k4i2v.model, wireInput: k4i2v.input }).entrada.prompt.includes('Camera upright')],
  ['M9 16:9 troca aspect_ratio por 9:16', (t) => t.replaceAll("aspect_ratio: '16:9'", "aspect_ratio: '9:16'"),
    (X) => X.adaptarEntradaGemini16x9_0612({ wireModel: k4i2v.model, wireInput: k4i2v.input }).entrada.aspect_ratio !== '16:9'],
  ['M10 ensaio ignora modo off', (t) => t.replace('if (!fatia16sLigada(modo, args.casaExata)) return null', 'if (false) return null'),
    (X) => X.relatoEnsaioFatia16s0612({ modo: 'off', casaExata: true, duration: 15, aspecto: '16:9', porta0212: null, fatia: null, cenasCurtas: ['a'] }) !== null],
]
for (const [nome, mut, check] of mutantes) {
  const X = carrega(mut)
  const morreu = check(X)
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

// Mutantes M11 e M12 na rota real (VOLTA 1 e 2)
const m11 = await rodarTentarGemini(corpoTentarGemini.replace('gemini2511.kling4 = null', 'gemini2511.kling4 = { model: wire.model, input: wire.input }'), {})
const m11Morreu = m11.gemini2511.kling4 !== null
if (m11Morreu) mortos++
checa('mutante morto: M11 rota 16:9 volta a guardar kling4_reserva 9:16', m11Morreu)

const m12 = await rodarTentarGemini(corpoTentarGemini.replace('nomesRef: [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])]', 'nomesRef: [ru?.nomes?.[0], ru?.segundo?.nomes?.[0]]'), {
  timing: { referenciaUnica: { nomes: ['Elon Musk'] } },
})
const m12Morreu = m12.envios[0]?.entrada?.prompt?.includes('Elon Musk') === true
if (m12Morreu) mortos++
checa('mutante morto: M12 rota 16:9 pula limpeza nome2511 e vaza Elon Musk', m12Morreu)

const m13 = corpoTentarGemini.replace('if (porta0212 || retomadaSemH3_1012) return', 'if (retomadaSemH3_1012) return')
const m13Morreu = await rodarTentarGemini(m13, {}).then(() => false, e => e.message === 'A porta já reservou o filme')
if (m13Morreu) mortos++
checa('mutante morto: M13 tenta reservar novamente o filme da porta', m13Morreu)

console.log('\n--- ENSAIO SEM GASTO (texto curto de cada cena) ---')
for (const c of ensaio.cenas_texto_curto) console.log(`  cena ${c.cena} (${c.chars} chars): ${c.texto_curto}`)
console.log(`\nResumo fatia-16s-sem-h3-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length + 3} mutantes mortos`)
if (falhas.length) { console.error('Falhas:', falhas); process.exit(1) }
