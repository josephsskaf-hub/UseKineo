// KINEO-VOZ-LENTA-1112 — guardião offline [CEO 11/12 17:16: "VOZ MAIS LENTA quando a fala fica abaixo de 95% do alvo: SIM … piso ×0,92 …
// só re-sintetiza se o resultado couber na imagem útil com o fim v2; texto idêntico; evento com velocidade pedida, duração antes e depois;
// guardião com mutante; nasce 'public'"]. Caso real: a614d9da (Omni 10 + 15 + 10 s, imagem útil 34,5 s): 95 palavras em 30,67 s para 35.
// Módulo puro real + o encaixe na rota de montagem (texto). Zero rede, zero gasto.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD = 'lib/cinematic/vozLentaMultiBloco1112.ts'
const ROTA = 'app/api/compose/route.ts'
const COMPOSE = 'lib/compose.ts'
const fonte = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const carrega = (alvo, muts = {}) => createOfflineLoader({
  source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](t) : t },
})(alvo)
const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })

async function bateria(muts = {}) {
  const V = await carrega(MOD, muts)
  const rota = muts[ROTA] ? muts[ROTA](fonte(ROTA)) : fonte(ROTA)
  const d = (voz, alvo, util, modo, velocidadeAtual, personaSpeed) => V.desaceleracaoDaVoz1112({ vozSegundos: voz, alvoSegundos: alvo, imagemUtilSegundos: util, ...(modo ? { modo } : {}), ...(velocidadeAtual != null ? { velocidadeAtual } : {}), ...(personaSpeed != null ? { personaSpeed } : {}) })
  const r = {}
  // V1 — o a614d9da: 30,67 s para 35 → mira 33,95 s, o piso segura em ×0,92 → 33,34 s (95,3% do alvo), cabe antes de 34,0 s
  const a614 = d(30.67, 35, 34.5)
  r.V1_a614d9da_vai_a_95 = a614.precisa && a614.fator === 0.92 && a614.motivo === 'lenta' && a614.vozPrevista >= 35 * 0.95 && a614.vozPrevista <= 34.0
  // V2 — voz que já cobre 95% (33,25 s) não mexe
  r.V2_voz_ja_cobre = d(33.5, 35, 34.5).precisa === false && d(33.5, 35, 34.5).motivo === 'voz_ja_cobre' && d(33.25, 35, 34.5).motivo === 'voz_ja_cobre'
  // V3 — falta pouco: fator perto de 1, mira 97%
  const v3 = d(33.0, 35, 34.5)
  r.V3_falta_pouco = v3.precisa && v3.fator === 0.973 && v3.vozPrevista <= 34.0
  // V4 — imagem útil curta: a mira é (útil − 0,5 s), não 97% do alvo
  const v4 = d(30, 35, 31)
  r.V4_teto_da_imagem = v4.precisa && v4.vozAlvo === 30.5 && v4.fator === 0.984 && v4.vozPrevista <= 30.5
  // V5 — não cabe: a voz já passa de (útil − 0,5 s)
  r.V5_nao_cabe = d(30, 35, 30.4).precisa === false && d(30, 35, 30.4).motivo === 'nao_cabe'
  // V6 — ganho menor que 0,5% não paga a TTS
  r.V6_ganho_pequeno = d(33.24, 35, 33.9).motivo === 'ganho_pequeno'
  // V7 — voz muito curta: o piso ×0,92 vale mesmo longe do alvo
  const v7 = d(20, 35, 34.5)
  r.V7_piso = v7.precisa && v7.fator === 0.92 && Math.abs(v7.vozPrevista - 21.739) < 0.001
  // V8 — chave e medida
  r.V8_chave_e_medida = V.VOZ_LENTA_1112 === 'public' && d(30.67, 35, 34.5, 'off').motivo === 'chave_off' && d(30.67, 35, null).motivo === 'sem_medida' && d(0, 35, 34.5).motivo === 'sem_medida'
  // V9 — a voz nova só fica se ficou mais longa e coube antes de (útil − 0,5 s)
  r.V9_aceita = V.aceitaVozLenta1112({ vozAntes: 30.67, vozDepois: 33.3, imagemUtilSegundos: 34.5 }) && !V.aceitaVozLenta1112({ vozAntes: 30.67, vozDepois: 34.2, imagemUtilSegundos: 34.5 }) && !V.aceitaVozLenta1112({ vozAntes: 30.67, vozDepois: 30.6, imagemUtilSegundos: 34.5 })
  // KINEO-VOZ-PISO-EFETIVO-1112 [VOLTA da CEO 17:36] — o piso vale na voz EFETIVA (velocidade × fator × persona ≥ 0,85)
  // P1 — persona 0,92 (a614d9da com a persona lenta): o fator sobe de 0,92 para 0,924 → voz efetiva 0,8501, nunca 0,846
  const p1 = d(30.67, 35, 34.5, undefined, 1, 0.92)
  r.P1_persona_092 = p1.precisa && p1.motivo === 'lenta' && p1.fator === 0.924 && p1.velocidadeEfetivaAntes === 0.92 && p1.velocidadeEfetivaDepois >= 0.85 && p1.velocidadeEfetivaDepois < 0.851 && p1.vozPrevista <= 34.0
  // P2 — o corretivo já no piso (velocidadeDoAudio0912 = 0,85 / persona): voz efetiva 0,85, nada a ganhar → não re-sintetiza, motivo 'piso_efetivo'
  const p2a = d(30.67, 35, 34.5, undefined, 0.85 / 0.92, 0.92)
  const p2b = d(30.67, 35, 34.5, undefined, 0.85, 1)
  r.P2_corretivo_no_piso = [p2a, p2b].every((x) => x.precisa === false && x.motivo === 'piso_efetivo' && Math.abs(x.velocidadeEfetivaAntes - 0.85) < 1e-6 && x.velocidadeEfetivaDepois === null)
  // P3 — persona 1,0: o a614d9da segue ×0,92 → 33,3 s (o piso do fator manda; o efetivo fica 0,92)
  const p3 = d(30.67, 35, 34.5, undefined, 1, 1)
  r.P3_persona_1_segue_092 = p3.precisa && p3.fator === 0.92 && Math.abs(p3.vozPrevista - 33.337) < 0.001 && p3.velocidadeEfetivaDepois === 0.92 && JSON.stringify(p3) === JSON.stringify(d(30.67, 35, 34.5))
  // P4 — o corretivo baixou a velocidade (0,95, persona 0,92 → 0,874 efetivo): o fator para no piso efetivo 0,973, não no 0,92
  const p4 = d(30.67, 35, 34.5, undefined, 0.95, 0.92)
  r.P4_vale_o_maior_piso = p4.precisa && p4.fator === 0.973 && p4.velocidadeEfetivaDepois >= 0.85 && d(33.0, 35, 34.5, undefined, 1, 0.92).fator === 0.973
  // P5 — a constante é a mesma do corretivo (lugar comum) e a rota passa velocidade e persona; evento com a velocidade efetiva antes e depois
  const piso = fonte('lib/vozPisoEfetivo.ts')
  r.P5_piso_comum = /export const VOZ_PISO_EFETIVO = 0\.85\b/.test(piso) && rota.includes('      const CORRETIVO_PISO_EFETIVO = VOZ_PISO_EFETIVO ') && !/CORRETIVO_PISO_EFETIVO = 0\.\d/.test(rota) &&
    fonte(MOD).includes("import { VOZ_PISO_EFETIVO } from '@/lib/vozPisoEfetivo'") && rota.includes("import { VOZ_PISO_EFETIVO } from '@/lib/vozPisoEfetivo'") &&
    rota.includes('imagemUtilSegundos: util0912, velocidadeAtual: velocidadeDoAudio0912, personaSpeed: personaDaTts1112 /* KINEO-VOZ-PISO-PERSONA-1112 */ })') // reancorado KINEO-VOZ-PISO-PERSONA-1112: a persona da TTS
  const iPiso = rota.indexOf("        if (lenta1112.motivo === 'piso_efetivo') {")
  const evPiso = iPiso > 0 ? rota.slice(iPiso, rota.indexOf('\n        }\n', iPiso)) : ''
  r.P6_evento_piso_efetivo = evPiso.includes('void writeServerEvent({ name: VOZ_LENTA_EVENTO_1112,') && evPiso.includes("motivo: 'piso_efetivo'") && evPiso.includes('velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes') && !evPiso.includes('generateTTS(')
  // R — o encaixe na montagem: depois da aceleração (só quando ela não roda), antes do Whisper e do upload; alvo = duração pedida;
  // aceita antes de trocar o áudio; o cache sai e a voz lenta não grava na chave normal; evento com velocidade pedida, antes e depois
  const iImp = rota.indexOf("from '@/lib/cinematic/vozLentaMultiBloco1112'")
  const iAcel = rota.indexOf("void writeServerEvent({ name: 'multibloco_voz_acelerada'")
  const iSe = rota.indexOf('      if (!acel0912.precisa && multiBlocoNaMontagem0912) {\n        const lenta1112 = desaceleracaoDaVoz1112({ vozSegundos: realAudioDuration, alvoSegundos: duration, imagemUtilSegundos: util0912, velocidadeAtual: velocidadeDoAudio0912, personaSpeed: personaDaTts1112 /* KINEO-VOZ-PISO-PERSONA-1112 */ })') // reancorado KINEO-VOZ-PISO-EFETIVO-1112 · KINEO-VOZ-PISO-PERSONA-1112 (a persona da TTS)
  const iTts = rota.indexOf('await generateTTS(scaledScript, velocidadeDoAudio0912 * lenta1112.fator,')
  const iAceita = rota.indexOf('if (d1112 > 0.5 && aceitaVozLenta1112({ vozAntes: vozAntes1112, vozDepois: d1112, imagemUtilSegundos: util0912 })) {')
  const iTroca = rota.indexOf('                audioBuffer = buf1112\n')
  const iCache = rota.indexOf('                cachedVoiceover = null // a voz do cache foi trocada')
  const iChave = rota.indexOf('                vozAceleradaNoMultiBloco1112 = true // não grava a voz lenta')
  const iEv = rota.indexOf('void writeServerEvent({ name: VOZ_LENTA_EVENTO_1112,', iTts) // reancorado KINEO-VOZ-PISO-EFETIVO-1112: o evento do piso efetivo vem antes, fora da re-síntese
  const iWhisper = rota.indexOf('// Step 2b + Step 3 — Fix 3 (12/06): Whisper transcription and the')
  r.R1_encaixe = iImp > 0 && iAcel > 0 && iSe > iAcel && iTts > iSe && iAceita > iTts && iTroca > iAceita && iCache > iTroca && iChave > iTroca && iEv > iChave && iWhisper > iEv
  const ev = rota.slice(iEv, rota.indexOf('\n', iEv))
  r.R2_evento = ['voz_antes: vozAntes1112', 'voz_depois: vozDepois1112', 'fator_pedido: lenta1112.fator', 'velocidade_pedida: velocidadeAntes1112 * lenta1112.fator', 'ficou: ficou1112', 'imagem_util: util0912', 'alvo: duration', 'velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes', 'velocidade_efetiva_depois: ficou1112 ? lenta1112.velocidadeEfetivaDepois : lenta1112.velocidadeEfetivaAntes'].every((k) => ev.includes(k))
  r.R3_texto_identico = rota.slice(iSe, iEv).includes('generateTTS(scaledScript,') && !/scaleVoiceoverScript\(/.test(rota.slice(iSe, iEv))
  // T — KINEO-VOZ-PISO-PERSONA-1112 [VOLTA do kineo 3d 18:07]: o PEDIDO REAL. generateTTS executado até o payload da OpenAI (simulada, capturada).
  // O caso dele: o roteiro com termos de tecnologia cai em futuristic-ai (1,04); o texto escalado, sem eles, em dark-mystery (0,92).
  const capt = []
  const captGemini = [] // KINEO-VOZ-PISO-MINIMAX-1112 — o pedido que vai à voz Gemini
  let reservar = false
  const montagem = (inglesGemini) => createOfflineLoader({ singleRealm: true, immutableSources: true, evaluationTimeoutMs: 120000, mocks: { '@/lib/openai': { OPENAI_TTS_TIMEOUT_MS: 1, OPENAI_WHISPER_TIMEOUT_MS: 1, buildCaptionSegments: () => [], pickHighlightWord: () => '',
    openai: { audio: { speech: { create: async (b) => { capt.push(b); return { arrayBuffer: async () => new ArrayBuffer(8) } } } } } },
    '@/lib/vozGeminiServidor2212': { narrarComGemini2212: async o => { captGemini.push(o); return reservar ? null : Buffer.alloc(8) } } }, // KINEO-VOZ-PISO-MINIMAX-1112
    source: (rel, text) => {
      const t = text.replace(/\r\n/g, '\n')
      if (!inglesGemini && rel === 'lib/vozGemini2212.ts') {
        const live = 'export const VOZ_GEMINI_INGLES_2612 = true'
        if (t.split(live).length !== 2) throw Error('Rever a chave de inglês')
        return t.replace(live, live.replace('true', 'false'))
      }
      return muts[rel] ? muts[rel](t) : t
    } })(COMPOSE)
  // A volta para a voz anterior e a opção publicada têm réguas diferentes.
  const C = montagem(false), atual = montagem(true)
  const pedido = async (texto, speed, vertical) => { capt.length = 0; await C.generateTTS(texto, speed, vertical, 'cinematic', 'en', null); return capt.length === 1 ? capt[0].speed : NaN }
  const TEC = 'An artificial intelligence algorithm and a neural network robot predicted the vanished ship. The AI model scanned the dark sea at night.'
  const ESC = 'The vanished ship drifted into the dark sea at night. Nobody knows what happened to the crew, and the mystery remains unsolved.'
  const SUJO = '[Pexels: artificial intelligence robot algorithm neural network AI model]\n' + ESC
  const pRegua = C.velocidadeDaPersonaNaTts1112(TEC, 'mystery', 'cinematic', 'en', null), pTts = C.velocidadeDaPersonaNaTts1112(ESC, 'mystery', 'cinematic', 'en', null)
  r.T1_o_caso_do_kineo_3d = pRegua === 1.04 && pTts === 0.92
  const banda = (x) => Math.max(0.7, Math.min(1.3, x))
  let t2 = true
  for (const t of [TEC, ESC, SUJO]) for (const v of ['mystery', 'technology', undefined]) for (const s of [0.95, 1]) {
    const enviado = await pedido(t, s, v)
    if (!(Math.abs(enviado - banda(s * C.velocidadeDaPersonaNaTts1112(t, v, 'cinematic', 'en', null))) < 1e-9)) t2 = false
  }
  r.T2_a_mesma_resolucao_da_tts = t2
  const lentaTts = V.desaceleracaoDaVoz1112({ vozSegundos: 30, alvoSegundos: 35, imagemUtilSegundos: 35, velocidadeAtual: 1, personaSpeed: pTts })
  const lentaRegua = V.desaceleracaoDaVoz1112({ vozSegundos: 30, alvoSegundos: 35, imagemUtilSegundos: 35, velocidadeAtual: 1, personaSpeed: pRegua })
  const envTts = await pedido(ESC, lentaTts.fator, 'mystery'), envRegua = await pedido(ESC, lentaRegua.fator, 'mystery')
  r.T3_voz_lenta_no_pedido_real = lentaTts.precisa && envTts >= 0.85 && Math.abs(envTts - lentaTts.velocidadeEfetivaDepois) < 0.001 && envRegua < 0.85 && Math.abs(envRegua - 0.8464) < 0.0005
  const corr = (persona) => Math.max(0.85 / (persona || 1), 0.8)
  r.T4_corretivo_no_pedido_real = rota.includes('const correctiveSpeed = Math.max(CORRETIVO_PISO_EFETIVO / (personaDaTts1112 || 1), correctiveRaw)') &&
    (await pedido(ESC, corr(pTts), 'mystery')) >= 0.85 && (await pedido(ESC, corr(pRegua), 'mystery')) < 0.85
  // T5 — KINEO-VOZ-PISO-MINIMAX-1112 [VOLTA do revisor 19:24]: em pt/es a voz é Gemini e recebe o speed SEM a persona; o piso não divide por ela
  const pedidoGemini = async (texto, speed, vertical, lang) => { capt.length = 0; captGemini.length = 0; await atual.generateTTS(texto, speed, vertical, 'cinematic', lang, null); return captGemini.length === 1 && capt.length === 0 ? captGemini[0].velocidade : NaN }
  let t5 = true
  for (const lang of ['en', 'pt', 'es']) for (const v of ['mystery', 'technology']) for (const t of [TEC, ESC]) {
    const p = atual.velocidadeDaPersonaNaTts1112(t, v, 'cinematic', lang, null)
    const lenta = V.desaceleracaoDaVoz1112({ vozSegundos: 30, alvoSegundos: 35, imagemUtilSegundos: 35, velocidadeAtual: 1, personaSpeed: p })
    if (p !== 1 || !((await pedidoGemini(t, lenta.fator, v, lang)) >= 0.85) || !((await pedidoGemini(t, corr(p), v, lang)) >= 0.85)) t5 = false
  }
  r.T5_gemini_sem_persona_no_piso = t5 && C.velocidadeDaPersonaNaTts1112(TEC, 'mystery', 'cinematic', 'en', null) === 1.04
  const iDef = rota.indexOf('    const personaDaTts1112 = velocidadeDaPersonaNaTts1112(scaledScript, vertical, narrationTier, language, generoDoNarrador)\n')
  const ultimoEscalado = rota.lastIndexOf('scaledScript = ', rota.indexOf('// Step 2 — Generate TTS.'))
  r.R5_persona_da_tts_na_rota = iDef > ultimoEscalado && ultimoEscalado > 0 && iDef < rota.indexOf('await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language, generoDoNarrador)') &&
    !/PISO_EFETIVO \/ \(composeRate\.personaSpeed/.test(rota) && (rota.match(/persona: personaDaTts1112, persona_da_regua: composeRate\.personaSpeed/g) ?? []).length === 2 &&
    fonte(MOD).includes("VOZ_LENTA_VERSAO_1112 = 'voz_lenta_multibloco_1112_v4'") // reancorado KINEO-VOZ-PISO-MINIMAX-1112
  r.R4_sem_regravar_voz_externa = rota.slice(iSe, iTts).includes("const semResintese1112 = hasUserVoice || avatarMode ? 'voz_externa' : null") && rota.slice(iSe, iTts).includes('if (!semResintese1112) {')
  if (Object.keys(muts).length === 0) {
    // Se o Gemini falhar, o pedido corretivo também precisa respeitar o piso.
    const inicio = rota.indexOf('    if (\n      !cachedVoiceover &&', rota.indexOf('const scriptWellSized ='))
    const fim = rota.indexOf('const correctiveSpeed = ', inicio)
    const corte = rota.slice(inicio, rota.indexOf('\n', fim))
    if (inicio < 0 || fim < inicio || !rota.includes('generateTTS(scaledScript, correctiveSpeed,')) throw Error('Passe corretivo ausente')
    const piso = carrega('lib/vozPisoEfetivo.ts').VOZ_PISO_EFETIVO
    const cena = { realAudioDuration: 10, duration: 15, scriptWellSized: false, explicitSpeed: null, claimVerbatim: false, avatarMode: false, hasUserVoice: false, emBlocos2612: false, cachedVoiceover: null, discardedVoiceCache: false, portuguesePilot: false,
      DURATION_TOLERANCE_SECONDS: 3, VOZ_PISO_EFETIVO: piso, personaDaTts1112: atual.velocidadeDaPersonaNaTts1112(ESC, 'mystery', 'cinematic', 'en', null) }
    const fator = new Function(...Object.keys(cena), corte + '\nreturn correctiveSpeed }')(...Object.values(cena))
    reservar = true
    capt.length = 0
    captGemini.length = 0
    await atual.generateTTS(ESC, fator, 'mystery', 'cinematic', 'en', null)
    console.log({ piso, fator, gemini: captGemini[0]?.velocidade, reserva: capt[0]?.speed })
    r.T6_reserva_do_ingles_respeita_o_piso = captGemini.length === 1 && capt.length === 1 && capt[0].speed >= piso
  }
  return r
}

const MUTANTES = {
  M1_chave_off: troca(MOD, "export const VOZ_LENTA_1112: ModoVozLenta1112 = 'public'", "export const VOZ_LENTA_1112: ModoVozLenta1112 = 'off'"),
  M2_sem_piso: troca(MOD, 'export const VOZ_LENTA_PISO_1112 = 0.92', 'export const VOZ_LENTA_PISO_1112 = 0.8'),
  M3_piso_090: troca(MOD, 'export const VOZ_LENTA_PISO_1112 = 0.92', 'export const VOZ_LENTA_PISO_1112 = 0.9'),
  M4_sem_gatilho: troca(MOD, "  if (voz >= alvo * VOZ_LENTA_GATILHO_1112) return fica('voz_ja_cobre')\n", ''),
  M5_sem_teto_da_imagem: troca(MOD, 'Math.min(alvo * VOZ_LENTA_MIRA_1112, teto)', 'alvo * VOZ_LENTA_MIRA_1112'),
  M6_aceita_fora_da_imagem: troca(MOD, ' && a.vozDepois <= a.imagemUtilSegundos - VOZ_LENTA_FOLGA_S_1112', ''),
  M7_aceita_mais_curta: troca(MOD, 'return a.vozDepois > a.vozAntes && ', 'return '),
  M8_rota_aceita_tudo: troca(ROTA, 'if (d1112 > 0.5 && aceitaVozLenta1112({ vozAntes: vozAntes1112, vozDepois: d1112, imagemUtilSegundos: util0912 })) {', 'if (d1112 > 0.5) {'),
  M9_rota_guarda_no_cache: troca(ROTA, '                vozAceleradaNoMultiBloco1112 = true // não grava a voz lenta na chave da velocidade normal\n', ''),
  M10_rota_alvo_errado: troca(ROTA, 'alvoSegundos: duration, imagemUtilSegundos: util0912, velocidadeAtual:', 'alvoSegundos: util0912, imagemUtilSegundos: util0912, velocidadeAtual:'), // reancorado KINEO-VOZ-PISO-EFETIVO-1112
  M13_sem_piso_efetivo: troca(MOD, '  const fator = Math.max(fatorPedido, fatorPisoEfetivo)\n', '  const fator = fatorPedido\n'),
  M14_ignora_a_persona: troca(MOD, '(VOZ_PISO_EFETIVO / (velocidade * persona))', '(VOZ_PISO_EFETIVO / velocidade)'),
  M15_rota_ignora_a_persona: troca(ROTA, 'personaSpeed: personaDaTts1112 /* KINEO-VOZ-PISO-PERSONA-1112 */ }) // KINEO-VOZ-PISO-EFETIVO-1112', 'personaSpeed: 1 }) // KINEO-VOZ-PISO-EFETIVO-1112'), // reancorado KINEO-VOZ-PISO-PERSONA-1112
  // KINEO-VOZ-PISO-PERSONA-1112 [VOLTA do kineo 3d 18:07, FILA-DO-GPT 3317] — a persona do piso é a da TTS sobre o texto final
  M20_voz_lenta_volta_a_regua: troca(ROTA, 'personaSpeed: personaDaTts1112 /* KINEO-VOZ-PISO-PERSONA-1112 */ }) // KINEO-VOZ-PISO-EFETIVO-1112', 'personaSpeed: composeRate.personaSpeed }) // KINEO-VOZ-PISO-EFETIVO-1112'),
  M21_corretivo_volta_a_regua: troca(ROTA, 'CORRETIVO_PISO_EFETIVO / (personaDaTts1112 || 1)', 'CORRETIVO_PISO_EFETIVO / (composeRate.personaSpeed || 1)'),
  M22_persona_do_roteiro_antes_do_escalador: troca(ROTA, 'velocidadeDaPersonaNaTts1112(scaledScript, vertical, narrationTier, language, generoDoNarrador)', 'velocidadeDaPersonaNaTts1112(voiceoverScript, vertical, narrationTier, language, generoDoNarrador)'),
  M23_ajudante_le_o_texto_sujo: troca(COMPOSE, '  const cleaned = stripScriptMarkers(script) || salvageScriptNarration(script)\n  try {', '  const cleaned = script\n  try {'),
  M24_ajudante_ignora_o_vertical: troca(COMPOSE, '  if (!vertical || usaVozGemini2212(language)) return 1', '  if (usaVozGemini2212(language)) return 1'), // reancorado KINEO-VOZ-PISO-MINIMAX-1112
  M26_piso_divide_pela_persona_no_gemini: troca(COMPOSE, '  if (!vertical || usaVozGemini2212(language)) return 1', '  if (!vertical) return 1\n'), // KINEO-VOZ-PISO-MINIMAX-1112
  M25_evento_com_a_persona_da_regua: troca(ROTA, "persona: personaDaTts1112, persona_da_regua: composeRate.personaSpeed, velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes, velocidade_efetiva_depois: ficou1112", "persona: composeRate.personaSpeed, velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes, velocidade_efetiva_depois: ficou1112"),
  M16_rota_ignora_o_corretivo: troca(ROTA, 'velocidadeAtual: velocidadeDoAudio0912, personaSpeed:', 'velocidadeAtual: 1, personaSpeed:'),
  M17_piso_errado_no_comum: troca('lib/vozPisoEfetivo.ts', 'export const VOZ_PISO_EFETIVO = 0.85', 'export const VOZ_PISO_EFETIVO = 0.8'),
  M18_piso_efetivo_vira_ganho_pequeno: troca(MOD, "return fica(fatorPisoEfetivo > fatorPedido ? 'piso_efetivo' : 'ganho_pequeno')", "return fica('ganho_pequeno')"),
  M19_rota_sem_evento_do_piso: troca(ROTA, "metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null, motivo: 'piso_efetivo',", "metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null,"),
  M11_rota_sem_evento: troca(ROTA, "void writeServerEvent({ name: VOZ_LENTA_EVENTO_1112, userId: authenticatedUserId, path: '/api/compose', metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null, alvo:", "void Promise.resolve({ name: VOZ_LENTA_EVENTO_1112, userId: authenticatedUserId, path: '/api/compose', metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null, alvo:"), // reancorado KINEO-VOZ-PISO-EFETIVO-1112
  M12_rota_regrava_voz_externa: troca(ROTA, "const semResintese1112 = hasUserVoice || avatarMode ? 'voz_externa' : null", 'const semResintese1112 = null'),
}

console.log('KINEO-VOZ-LENTA-1112 — base')
for (const [k, v] of Object.entries(await bateria())) checa(k, v === true)
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  const morreu = Object.values(await bateria(muts)).some((v) => v !== true)
  if (morreu) mortos++
  checa(`${nome} morre`, morreu)
}
console.log(`\nResumo test-voz-lenta-1112: ${ok} ok, ${falhas.length} falha(s) · mutantes mortos ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(' | ')); process.exit(1) }
