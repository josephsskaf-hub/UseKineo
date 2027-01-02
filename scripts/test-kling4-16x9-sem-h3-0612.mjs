// KINEO-KLING4-16X9-SEM-H3-0612 — guardião offline + 10 mutantes (fecha porta residual 16:9 sem H3 via Kling 4 16:9).
// Prova:
//  (A) Chave KLING4_16X9_RESERVA_0612 nasce 'internal'; OFF/cliente = 12ea25985 byte a byte.
//  (B) lib/kling4Trial.ts gera aspect_ratio='16:9' em ref2v, referenciaUnica e t2v quando timing.aspectRatio='16:9',
//      mantém i2v herdando start_image_url 16:9, e mantém 9:16 byte a byte quando aspectRatio é omitido.
//  (C) validarReservaKling4_16x9_0612 aceita somente payloads 16:9 válidos e REJEITA qualquer payload 9:16.
//  (D) Execução REAL de tentarGemini2511 em app/api/generate-video-cinematic/route.ts:
//      - 422 no Gemini 16:9 com chave ON devolve null (cai no Kling 4 16:9, NUNCA lança para H3)
//      - Gemini 16:9 aceito com chave ON guarda gemini2511.kling4 em 16:9 (queda assíncrona no /status em 16:9)
//      - motor='kling4' com chave ON devolve null (vai direto ao Kling 4 16:9)
//      - motor='reserva' continua lançando Kling4TrialRefusedError(0) (disjuntor de emergência preservado)
//      - kling4PorSecao propaga timing.aspectRatio em roteiros de 4+ seções.
//  (M) Mutantes do adaptador, da reserva e do envio.
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (n, c) => { if (c) { ok++; console.log('  ok  ' + n) } else { falhas.push(n); console.log('  FALHA ' + n) } }

const MOD = 'lib/cinematic/kling4Reserva16x9_0612.ts'
const K4 = 'lib/kling4Trial.ts'
const FATIA = 'lib/cinematic/fatia16sSemH30612.ts'
const ROUTE = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)
const carregaK4 = (mut) => createOfflineLoader({ source: (rel, text) => (rel === K4 && mut ? mut(text) : text) })(K4)

const M = carrega()
const K = carregaK4()
const F = createOfflineLoader()(FATIA)
const ROTA = fs.readFileSync(ROUTE, 'utf8').replace(/\r\n/g, '\n')

// (A) Chave e guarda
checa('A1 chave nasce internal e OFF/cliente externo devolvem false',
  M.KLING4_16X9_RESERVA_0612 === 'internal' &&
  M.kling4Reserva16x9Ligada0612('off', true) === false &&
  M.kling4Reserva16x9Ligada0612('internal', false) === false &&
  M.kling4Reserva16x9Ligada0612('internal', true) === true &&
  M.kling4Reserva16x9Ligada0612('public', false) === true)

// (B) lib/kling4Trial.ts em 16:9 e regressão zero em 9:16
const prompts3 = [
  'Wide shot of the 1872 sailing ship Mary Celeste drifting in Atlantic fog.',
  'Medium tracking shot across the empty wooden deck with slack ropes.',
  'Captain Clara Mercer lifts the brass compass inside the lantern-lit cabin.',
]
const falas3 = [
  'In 1872 the Mary Celeste drifted in Atlantic fog.',
  'Her wooden deck stood empty with slack ropes.',
  'Clara Mercer lifted the brass compass inside the cabin.',
]
const still16 = 'https://v3b.fal.media/files/b/still-16x9.jpg'
const folha1 = 'https://v3b.fal.media/files/b/clara-sheet.jpg'

const k4T2v9 = K.buildKling4TrialInput(prompts3, [null, null, null], { voiceovers: falas3, wordsPerSecond: 2.5 })
const k4T2v16 = K.buildKling4TrialInput(prompts3, [null, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, aspectRatio: '16:9' })
checa('B1 Kling 4 t2v: 16:9 quando pedido e 9:16 byte a byte quando omitido',
  k4T2v9.model === 'kling/v4/text-to-video' && k4T2v9.input.aspect_ratio === '9:16' &&
  k4T2v16.model === 'kling/v4/text-to-video' && k4T2v16.input.aspect_ratio === '16:9')

const k4I2v16 = K.buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, aspectRatio: '16:9' })
checa('B2 Kling 4 i2v 16:9 herda start_image_url sem forçar aspect_ratio 9:16',
  k4I2v16.model === 'kling/v4/image-to-video' &&
  k4I2v16.input.start_image_url === still16 &&
  k4I2v16.input.aspect_ratio === undefined)

const refFixa = { imageUrl: folha1, continuity: 'Keep @Image1 face and coat.' }
const k4Fixed9 = K.buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, fixedCharacter: refFixa })
const k4Fixed16 = K.buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, fixedCharacter: refFixa, aspectRatio: '16:9' })
checa('B3 Kling 4 fixedCharacter ref2v: 16:9 quando pedido e 9:16 por padrão',
  k4Fixed9.model === 'kling/v4/reference-to-video' && k4Fixed9.input.aspect_ratio === '9:16' &&
  k4Fixed16.model === 'kling/v4/reference-to-video' && k4Fixed16.input.aspect_ratio === '16:9')

const refUnica = { imageUrl: folha1, frase: 'Keep the face and outfit of @Image1.', nomes: ['Clara Mercer'] }
const k4Ref9 = K.buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, referenciaUnica: refUnica })
const k4Ref16 = K.buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, referenciaUnica: refUnica, aspectRatio: '16:9' })
checa('B4 Kling 4 referenciaUnica ref2v: 16:9 quando pedido e 9:16 por padrão',
  k4Ref9.model === 'kling/v4/reference-to-video' && k4Ref9.input.aspect_ratio === '9:16' &&
  k4Ref16.model === 'kling/v4/reference-to-video' && k4Ref16.input.aspect_ratio === '16:9')

// (C) Validador anti-vazamento 9:16
checa('C1 validarReservaKling4_16x9_0612 aceita t2v/ref2v 16:9 e i2v https, mas REJEITA qualquer 9:16',
  M.validarReservaKling4_16x9_0612(k4T2v16) !== null &&
  M.validarReservaKling4_16x9_0612(k4Ref16) !== null &&
  M.validarReservaKling4_16x9_0612(k4I2v16) !== null &&
  M.validarReservaKling4_16x9_0612(k4T2v9) === null &&
  M.validarReservaKling4_16x9_0612(k4Ref9) === null &&
  M.validarReservaKling4_16x9_0612({ model: 'kling/v4/image-to-video', input: { start_image_url: still16, aspect_ratio: '9:16' } }) === null &&
  M.validarReservaKling4_16x9_0612({ model: 'minimax/h3-max-turbo/text-to-video', input: { aspect_ratio: '16:9' } }) === null)

// (D) Execução REAL do bloco tentarGemini2511 de app/api/generate-video-cinematic/route.ts
const iniTG = ROTA.indexOf('const tentarGemini2511 = async () => {')
const fimTG = ROTA.indexOf('    const teto0212 =', iniTG)
checa('D1 route.ts liga KLING4_16X9_RESERVA_0612, propaga aspectRatio em kling4PorSecao e valida reserva 16:9',
  iniTG > 0 && fimTG > iniTG &&
  ROTA.includes('KLING4_16X9_RESERVA_0612') &&
  ROTA.includes('if (q && a.timing.aspectRatio) Object.assign(r.timing, { aspectRatio: a.timing.aspectRatio })') &&
  ROTA.includes('validarReservaKling4_16x9_0612(wire)'))

const inicioReserva = ROTA.indexOf('    let semMargem0201 = false')
checa('D1b a reserva precede a tentativa', inicioReserva > 0 && inicioReserva < iniTG)
const corpoTG = ROTA.slice(inicioReserva, fimTG)

async function rodarTentarGemini(codigo, { motor = 'gemini', recusaHttp = null, wire = k4Ref16, modoReserva = 'internal', casaExata = true, gratis = false, cabe = true } = {}) {
  class FakeRefused extends Error { constructor(c) { super('refused:' + c); this.code = c } }
  class FakeGeminiRefused extends Error { constructor(h) { super('gem:' + h); this.http = h } }
  const gemini2511 = { entrada: null, kling4: null, recusaNoEnvio: null }
  const envios = []
  const ordem = []
  const js = ts.transpileModule(codigo, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  const fn = new Function(
    'fatia16s0612', 'casaExata0212', 'KLING4_16X9_RESERVA_0612', 'kling4Reserva16x9Ligada0612', 'validarReservaKling4_16x9_0612',
    'motorDoFilmeGratis2511', 'cinematicAdmin', 'GEMINI_NA_ESTEIRA_2511', 'geminiNaEsteiraLigado', 'user',
    'Kling4TrialRefusedError', 'kling4PorSecao', 'kling4Prompts', 'kling4ApprovedStills', 'kling4Timing',
    'buildKling4TrialInput', 'semFamosoNoTextoDoMotor2511', 'adaptarEntradaGemini16x9_0612', 'submitGeminiTrialVideo',
    'gemini2511', 'writeServerEvent', 'GEMINI_ENVIO_EVENTO', 'generationId', 'GeminiRecusadoNoEnvio', 'kling4Posts', 'ctxDespacho',
    'KLING4_REFERENCE_MODEL', 'geminiDoGratis0212', 'TRIAL_OMNI_0212', 'geminiDoKling4', 'geminiRefNaturalLigada',
    'GEMINI_REF_NATURAL_3011', 'isDryRunAccount', 'body', 'fala2511', 'narrationLanguage', 'qualitySnapshot',
    'FRASE_SEGUNDA_PESSOA', 'lerFalas2511', 'geminiFaladoDoKling4', 'voiceoverScript', 'scenes', 'kling4TimingRef',
    'porta0212', 'retomadaSemH3_1012', 'reservarEnvio0201', 'museLargo0201',
    js + '\nreturn tentarGemini2511;',
  )(
    gratis ? null : { versao: 'v', aspecto: '16:9', motivo_antes_h3: 'aspecto_16x9' },
    casaExata,
    modoReserva,
    M.kling4Reserva16x9Ligada0612,
    M.validarReservaKling4_16x9_0612,
    async () => motor,
    {},
    'public',
    () => true,
    { id: 'u1', email: 'joseph@usekineo.com' },
    FakeRefused,
    (a) => a,
    prompts3,
    [still16, null, null],
    { voiceovers: falas3, wordsPerSecond: 2.5, aspectRatio: '16:9', referenciaUnica: refUnica },
    () => wire,
    (t) => t,
    F.adaptarEntradaGemini16x9_0612,
    async (entrada, _opts, model) => {
      ordem.push('POST')
      envios.push({ model, entrada })
      if (recusaHttp !== null) throw new FakeGeminiRefused(recusaHttp)
      return { requestId: 'req-gem-16x9', model, submittedAt: '2026-12-06T12:30:00Z' }
    },
    gemini2511,
    async () => true,
    'gemini_envio',
    'gen-16x9',
    FakeGeminiRefused,
    0,
    () => ({ totalPosts: 0 }),
    'kling/v4/reference-to-video',
    () => null,
    'public',
    () => null,
    () => false,
    'off',
    () => true,
    {},
    { marcador: null },
    { language: 'en' },
    null,
    'Keep the face and outfit of @Image2.',
    () => null,
    () => null,
    '',
    [],
    {},
    gratis ? null : 'casa', false,
    async ({ userId, generationId }, etapa) => {
      if (userId !== 'u1' || generationId !== 'gen-16x9') throw Error('Reserva de outro pedido')
      await Promise.resolve()
      ordem.push(etapa)
      return cabe
    }, gratis,
  )
  let erro = null, job = null
  try { job = await fn() } catch (e) { erro = e }
  if (erro && !(erro instanceof FakeRefused)) throw erro
  return { job, erro, refused: erro instanceof FakeRefused, gemini2511, envios, ordem }
}

const rRecusaOn = await rodarTentarGemini(corpoTG, { recusaHttp: 422 })
checa('D2 execução real ON: recusa 422 no Gemini 16:9 devolve null (cai no Kling 4 16:9, ZERO H3)',
  rRecusaOn.refused === false && rRecusaOn.erro === null && rRecusaOn.job === null && rRecusaOn.gemini2511.recusaNoEnvio === 422)

const rAceitoOn = await rodarTentarGemini(corpoTG, { wire: k4Ref16 })
checa('D3 execução real ON: Gemini 16:9 aceito guarda gemini2511.kling4 em 16:9 (queda assíncrona no /status em 16:9)',
  rAceitoOn.job !== null &&
  rAceitoOn.gemini2511.kling4 !== null &&
  rAceitoOn.gemini2511.kling4.model === 'kling/v4/reference-to-video' &&
  rAceitoOn.gemini2511.kling4.input.aspect_ratio === '16:9')

const rK4On = await rodarTentarGemini(corpoTG, { motor: 'kling4' })
checa('D4 execução real ON: motor=kling4 em 16:9 devolve null (vai direto ao Kling 4 16:9, sem H3)',
  rK4On.refused === false && rK4On.job === null && rK4On.envios.length === 0)

const rReservaOn = await rodarTentarGemini(corpoTG, { motor: 'reserva' })
checa('D5 execução real ON: disjuntor motor=reserva continua lançando Kling4TrialRefusedError(0)',
  rReservaOn.refused === true && rReservaOn.job === null)

const rOff = await rodarTentarGemini(corpoTG, { recusaHttp: 422, modoReserva: 'off' })
checa('D6 execução real OFF: comportamento de 12ea25985 preservado byte a byte (lança Kling4TrialRefusedError)',
  rOff.refused === true && rOff.job === null)

const rAceito9 = await rodarTentarGemini(corpoTG, { wire: k4Ref9 })
checa('D7 execução real ON com wire 9:16 acidental: validarReserva recusa e grava null (nunca vaza 9:16)',
  rAceito9.job !== null && rAceito9.gemini2511.kling4 === null)

const gratis = await rodarTentarGemini(corpoTG, { gratis: true })
const semMargem = await rodarTentarGemini(corpoTG, { gratis: true, cabe: false })
checa('D8 uma reserva antes do envio grátis e nenhuma reserva duplicada na porta',
  gratis.job !== null && gratis.ordem.join() === 'inicio,POST' && rAceitoOn.ordem.join() === 'POST')
checa('D9 sem margem não envia', semMargem.refused && semMargem.ordem.join() === 'inicio' && !semMargem.envios.length)

// (M) Mutantes
let mortos = 0
const mutantes = [
  ['envio grátis sem reservar', async () => {
    const semReserva = corpoTG.replace('await antesDoEnvio0201(), await submitGeminiTrialVideo(g16x9.entrada', 'await submitGeminiTrialVideo(g16x9.entrada')
    return (await rodarTentarGemini(semReserva, { gratis: true, cabe: false })).ordem.join() === 'POST'
  }],
  ['M1 chave nasce public', () => carrega((t) => t.replace("= 'internal'", "= 'public'")).KLING4_16X9_RESERVA_0612 !== 'internal'],
  ['M2 off vaza true', () => carrega((t) => t.replace("modo === 'public' || (modo === 'internal' && casaExata === true)", 'true')).kling4Reserva16x9Ligada0612('off', true) === true],
  ['M3 internal vaza cliente externo', () => carrega((t) => t.replace('casaExata === true', 'true')).kling4Reserva16x9Ligada0612('internal', false) === true],
  ['M4 validador aceita t2v 9:16', () => carrega((t) => t.replace("input.aspect_ratio === '16:9'", 'true')).validarReservaKling4_16x9_0612(k4T2v9) !== null],
  ['M5 validador aceita i2v com aspect_ratio 9:16', () => carrega((t) => t.replace("if (input.aspect_ratio === '9:16') return null", 'if (false) return null')).validarReservaKling4_16x9_0612({ model: 'kling/v4/image-to-video', input: { start_image_url: still16, aspect_ratio: '9:16' } }) !== null],
  ['M6 validador aceita H3', () => carrega((t) => t.replace('KLING4_COM_ASPECTO.has(wire.model)', 'true')).validarReservaKling4_16x9_0612({ model: 'minimax/h3-max-turbo/text-to-video', input: { aspect_ratio: '16:9' } }) !== null],
  ['M7 kling4Trial t2v ignora aspectRatio 16:9', () => carregaK4((t) => t.replace('{ aspect_ratio: aspectRatio }', "{ aspect_ratio: '9:16' }")).buildKling4TrialInput(prompts3, [null, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, aspectRatio: '16:9' }).input.aspect_ratio !== '16:9'],
  ['M8 kling4Trial referenciaUnica ignora aspectRatio 16:9', () => carregaK4((t) => t.replace('aspect_ratio: aspectRatio } as Record<string, unknown>', "aspect_ratio: '9:16' } as Record<string, unknown>")).buildKling4TrialInput(prompts3, [still16, null, null], { voiceovers: falas3, wordsPerSecond: 2.5, referenciaUnica: refUnica, aspectRatio: '16:9' }).input.aspect_ratio !== '16:9'],
  ['M9 rota 422 com chave ON volta a cair em H3', async () => (await rodarTentarGemini(corpoTG.replaceAll('if (reservaK416x9_0612) return null', 'if (false) return null'), { recusaHttp: 422 })).refused === true],
  ['M10 rota aceito ON esquece de guardar reserva 16:9', async () => (await rodarTentarGemini(corpoTG.replace('gemini2511.kling4 = validarReservaKling4_16x9_0612(wire)', 'gemini2511.kling4 = null'), { wire: k4Ref16 })).gemini2511.kling4 === null],
]

for (const [nome, fn] of mutantes) {
  const morreu = await fn()
  if (morreu) mortos++
  checa(`mutante morto: ${nome}`, morreu)
}

console.log(`\nResumo kling4-16x9-sem-h3-0612: ${ok} ok · ${falhas.length} falha(s) · ${mortos}/${mutantes.length} mutantes mortos`)
if (falhas.length > 0 || mortos < mutantes.length) { console.error('Falhas:', falhas); process.exit(1) }
