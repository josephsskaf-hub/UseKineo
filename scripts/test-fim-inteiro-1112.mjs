// KINEO-FIM-INTEIRO-1112 — guardião do FIM AMPUTADO que voltou em 11/12 (cliente pagante a70e1fd3, Basic, Omni em blocos, 35 s).
// Os dois filmes, pelos eventos do banco:
//   f40a5486 (Nvidia): pedido 35 s, voz 36,72 s do CACHE, imagem útil 34,52 s; a régua pediu ×1,08 (cobria tudo), mas "cache não
//     re-sintetiza" pulou a voz nova e 2,2 s do fim sumiram ("Nvidia's next move remains").
//   b6513e02 (Rajab): pedido 90 s, roteiro próprio de 51 s de fala; a descida foi para 35 s (a maior que a fala ENCHE), 3 blocos de
//     34,5 s, voz de 50,95 s; nem ×1,25 cobre: os ~45 finais (a ressalva religiosa) sumiram.
// Prova, sem rede e sem render, com o código REAL:
//   A. a descida (decideDurationFollowsScript): com a capacidade ligada, 51 s de fala pedidos a 90 s descem para 60 s (cabe), nunca 35;
//      sem a capacidade, a régua de antes (fast e a tela não mudam); nunca sobe o preço; sem duração que caiba, não desce;
//   B. a rota do cinematic liga a capacidade e, quando a duração foi escolhida para caber a fala, renderiza em vez de recusar;
//   C. a montagem (a fatia REAL do compose): a voz do cache é refeita mais rápida (Nvidia: ×1,08 → acaba antes da imagem), o cache sai
//      de cena (legenda e upload da voz nova) e a voz acelerada não volta ao cache; voz clonada e voz reserva seguem sem re-síntese;
//   D. mutantes.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: false })
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const ARQ = { lib: 'lib/durationFollowsScript.ts', cine: 'app/api/generate-video-cinematic/route.ts', compose: 'app/api/compose/route.ts' }
const real = Object.fromEntries(Object.entries(ARQ).map(([k, p]) => [k, lf(readFileSync(join(RAIZ, p), 'utf8'))]))
// b7c3087a6 barrou a clonagem antes de chamar o fornecedor. Preservar a prova e os
// mutantes anteriores no pai exato, e testar a recusa e a montagem de hoje em separado.
// A falta do objeto git é falha, nunca autorização para omitir a prova histórica.
real.composeAnterior = lf(execFileSync('git', ['show', '9a54f4987792d98eafd57bb023d69384dd592c10:' + ARQ.compose], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 16 << 20 }))
const REGUA = jiti(join(RAIZ, 'lib/cinematic/reguaMultiBloco0912.ts'))
const LENTA = jiti(join(RAIZ, 'lib/cinematic/vozLentaMultiBloco1112.ts')) // KINEO-VOZ-LENTA-1112 — a fatia da montagem agora também tem o espelho (voz curta)
const { SUPPORTED_DURATIONS } = jiti(join(RAIZ, 'lib/expandPolicy.ts'))
const compila = (src) => ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText
const roda = (src, extra = {}) => { const exp = {}; vm.runInNewContext(compila(src), { exports: exp, module: { exports: exp }, require: () => ({}), console, Math, Number, ...extra }); return exp }

function fatiaDaMontagem(src) {
  const ini = src.indexOf('    let vozAceleradaNoMultiBloco1112 = false')
  const fim = src.indexOf('    // Step 2b + Step 3 — Fix 3 (12/06)')
  if (ini < 0 || fim < ini) throw new Error('fatia da montagem não achada')
  return src.slice(ini, fim)
}
function montagem(src) {
  const corpo = fatiaDaMontagem(src)
  return roda(`export async function rodar(ctx: any) {
  const { multiBlocoNaMontagem0912, emBlocos2612 = false, avatarMode, hasUserVoice, imagemUtilDoMultiBloco0912, duration, blocosDoClaim0912, aceleracaoDaVozNoMultiBloco0912,
    clonedVoiceUsed, ttsFallbackUsed, generateTTS, scaledScript, vertical, narrationTier, language, generoDoNarrador, estimateMp3DurationSeconds, writeServerEvent, authenticatedUserId, console,
    desaceleracaoDaVoz1112, aceitaVozLenta1112, VOZ_LENTA_VERSAO_1112, VOZ_LENTA_EVENTO_1112, generationId, composeRate, personaDaTts1112 = 1, blocosDe0912 = () => null, aceleracaoNaOrdem2612 = () => null, maisAceleracao2612 = () => null, ORDEM_DO_FIM_VERSAO_2612 = '' /* KINEO-ORDEM-DO-FIM-2612 — aqui se prova a regra de antes, a da chave desligada */ } = ctx // reancorado KINEO-VOZ-PISO-EFETIVO-1112: + composeRate · KINEO-VOZ-PISO-PERSONA-1112: + a persona da TTS (a mesma 1 da régua aqui)
  let realAudioDuration = ctx.realAudioDuration
  let cachedVoiceover = ctx.cachedVoiceover
  let audioBuffer = ctx.audioBuffer
  let velocidadeDoAudio0912 = ctx.velocidadeDoAudio0912
${corpo}
  return { realAudioDuration, cachedVoiceover, audioBuffer, velocidadeDoAudio0912, vozAceleradaNoMultiBloco1112 }
}`).rodar
}

async function provas(src) {
  const falhas = []
  let ok = 0
  const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
  // A — a descida
  const L = roda(src.lib)
  const cap = { fator: L.CAPACIDADE_NATURAL_DA_VOZ_1112, duracoes: SUPPORTED_DURATIONS }
  const d = (from, speech, largest, extra = {}) => L.decideDurationFollowsScript({ fitOk: false, ownScript: true, requestedSeconds: from, speechSeconds: speech, largestFitting: largest, floorSeconds: 15, ...extra })
  const rajab = d(90, 51, 35, { capacidade: cap })
  checa('A Rajab: 51 s de fala pedidos a 90 s descem para 60 s (cabe a fala), nunca 35', rajab?.to === 60 && rajab?.cabePelaVoz === true && rajab?.from === 90)
  checa('A sem a capacidade, a régua de antes (fast e a tela): 35 s', d(90, 51, 35)?.to === 35 && d(90, 51, 35)?.cabePelaVoz === undefined)
  checa('A capacidade é ×1,10 e as durações são as oferecidas', L.CAPACIDADE_NATURAL_DA_VOZ_1112 === 1.1 && SUPPORTED_DURATIONS.join(',') === '35,60,90')
  checa('A 37 s de fala cabem em 35 s (×1,10 = 38,5): desce para 35 sem rabo', d(90, 37, 35, { capacidade: cap })?.to === 35 && d(90, 37, 35, { capacidade: cap })?.cabePelaVoz === undefined)
  checa('A 39 s de fala não cabem em 35 s: vai a 60 s', d(90, 39, 35, { capacidade: cap })?.to === 60)
  checa('A nunca sobe o preço: pedido 60 s com 51 s de fala, a única menor (35) não cabe → não desce', d(60, 51, 35, { capacidade: cap }) === null)
  checa('A 80 s de fala pedidos a 90 s com 60 s enchidos: 60 × 1,10 = 66 não cabe → não desce', d(90, 80, 60, { capacidade: cap }) === null)
  checa('A com duas que cabem, fica a MENOR (o filme mais perto da fala)', d(90, 40, 35, { capacidade: { fator: 1.1, duracoes: [35, 45, 60, 90] } })?.to === 45)
  checa('A o piso do motor vale também na escolha pela fala', L.decideDurationFollowsScript({ fitOk: false, ownScript: true, requestedSeconds: 90, speechSeconds: 51, largestFitting: 35, floorSeconds: 70, capacidade: cap }) === null)
  // E — roteiro próprio maior que a duração: RECUSA antes do débito (CEO 11/12, decisão A); nunca cresce cobrando, nunca amputa
  const rec = (pedida, fala) => L.recusaPorFalaMaior1112({ speechSeconds: fala, requestedSeconds: pedida, duracoes: SUPPORTED_DURATIONS })
  checa('E 35 s com 50 s de fala: recusa e diz 60 s', rec(35, 50)?.precisa === 60 && rec(35, 50)?.falaSegundos === 50)
  checa('E 35 s com 40 s de fala (×1,14): segue, a voz acelera e cabe', rec(35, 40) === null && L.RECUSA_FALA_MAIOR_FATOR_1112 === 1.25)
  checa('E 60 s com 70 s de fala segue; com 80 s recusa e diz 90 s', rec(60, 70) === null && rec(60, 80)?.precisa === 90)
  checa('E acima de tudo (90 s com 130 s): recusa e diz a maior (encurtar)', rec(90, 130)?.precisa === 90)
  checa('E a mensagem é a da CEO, com o número', L.mensagemDaRecusaPorFalaMaior1112(60) === 'Your script needs about 60 s — choose 60 s (or shorten the script). Nothing was charged.')
  const iRec = src.cine.indexOf('const recusa1112 = recusaPorFalaMaior1112(')
  const iCusto = src.cine.indexOf('let cost = creditCostForDuration(costQuality, true, duration)')
  const iClaim = src.cine.indexOf('    activeBirthClaim = {')
  checa('E a rota recusa ANTES do custo e do claim (nada cobrado)', iRec > 0 && iRec < iCusto && iRec < iClaim)
  checa('E só verbatim, fora do Kling 4 pago e do falado, nas durações do motor', src.cine.includes("if (verbatim && parsedScript.narration && !paidKling4 && faladoPedido2511 !== true && body.script_mode !== 'ai') {") && src.cine.includes('duracoes: supportedDurationsFor(motorRecusa1112) })'))
  checa('E a resposta é 422 com charged:false e a duração que cabe', /if \(recusa1112\) \{[\s\S]{0,900}return NextResponse\.json\(\{ error: mensagemDaRecusaPorFalaMaior1112\(recusa1112\.precisa, temBotao2312 \? undefined : [^\n]*?\)[^\n]*suggestedDuration: recusa1112\.precisa[^\n]*charged: false \}, \{ status: 422 \}\)/.test(src.cine))
  checa('E o servidor não cresce o filme sozinho (nenhum "cresce" na rota)', !src.cine.includes('cresce1112') && !src.cine.includes('decideDurationFollowsScriptUp('))
  // B — a rota do cinematic
  const C = src.cine
  const iSeguir = C.indexOf('const seguir = decideDurationFollowsScript({')
  const iOverride = C.indexOf('if (seguir.cabePelaVoz === true && !fit.ok) fit = { ...fit, ok: true, missingWords: 0 }')
  const iRecusa = C.indexOf("await releaseBirthClaim('narration_too_short_no_charge')")
  checa('B a rota liga a capacidade com as durações oferecidas', iSeguir > 0 && C.slice(iSeguir, iSeguir + 700).includes('capacidade: { fator: CAPACIDADE_NATURAL_DA_VOZ_1112, duracoes: SUPPORTED_DURATIONS }'))
  checa('B só a duração escolhida para caber a fala libera o portão, antes da recusa', iOverride > iSeguir && iOverride < iRecusa && iOverride > C.indexOf('fit = narrationFitAt(parsedScript.narration, duration, narrationRate)', iSeguir))
  checa('B o evento diz quando a duração foi pela fala', C.includes('cabe_pela_voz: seguir.cabePelaVoz === true'))
  // C — a montagem real
  const rodar = montagem(src.compose)
  const blocos = [11.67, 11.67, 11.66]
  const util = REGUA.imagemUtilDoMultiBloco0912({ segundos: 35, blocos })
  const mundo = (o = {}) => {
    const chamadas = []
    const eventos = []
    const ctx = {
      multiBlocoNaMontagem0912: true, avatarMode: false, hasUserVoice: false, duration: 35, blocosDoClaim0912: blocos,
      imagemUtilDoMultiBloco0912: REGUA.imagemUtilDoMultiBloco0912, aceleracaoDaVozNoMultiBloco0912: REGUA.aceleracaoDaVozNoMultiBloco0912,
      clonedVoiceUsed: false, ttsFallbackUsed: false, scaledScript: 'roteiro', vertical: 'technology', narrationTier: 'cinematic', language: 'en', generoDoNarrador: null,
      generateTTS: async (s, speed) => { chamadas.push(speed); return { dur: 36.72 / speed, length: 1 } },
      desaceleracaoDaVoz1112: LENTA.desaceleracaoDaVoz1112, aceitaVozLenta1112: LENTA.aceitaVozLenta1112, VOZ_LENTA_VERSAO_1112: LENTA.VOZ_LENTA_VERSAO_1112, VOZ_LENTA_EVENTO_1112: LENTA.VOZ_LENTA_EVENTO_1112, generationId: 'g1', composeRate: { personaSpeed: 1 },
      estimateMp3DurationSeconds: (b) => b.dur, writeServerEvent: async (e) => { eventos.push(e); return true }, authenticatedUserId: 'u1', console: { log: () => {}, warn: () => {} },
      realAudioDuration: 36.72, cachedVoiceover: { audioDuration: 36.72, words: [{ w: 'x' }], voiceoverUrl: 'https://cache/voz.mp3' }, audioBuffer: undefined, velocidadeDoAudio0912: 1,
      ...o,
    }
    return { ctx, chamadas, eventos }
  }
  const nv = mundo()
  const r1 = await rodar(nv.ctx)
  const fator = REGUA.aceleracaoDaVozNoMultiBloco0912({ vozSegundos: 36.72, imagemUtilSegundos: util }).fator
  checa(`C Nvidia: a voz do cache é refeita a ×${fator} e acaba antes da imagem (${util} s)`, nv.chamadas.length === 1 && Math.abs(nv.chamadas[0] - fator) < 1e-9 && r1.realAudioDuration < util && fator > 1 && fator <= 1.1)
  checa('C o cache sai de cena (legenda e upload da voz nova) e a voz acelerada não volta à chave', r1.cachedVoiceover === null && r1.vozAceleradaNoMultiBloco1112 === true && r1.audioBuffer?.dur === r1.realAudioDuration)
  checa('C o evento diz que veio do cache e que a voz foi trocada', nv.eventos[0]?.metadata?.do_cache === true && nv.eventos[0]?.metadata?.voz_depois === r1.realAudioDuration && nv.eventos[0]?.metadata?.sem_resintese === null)
  // A recusa atual deve ocorrer antes da montagem, sem substituição de voz.
  const ini = src.compose.indexOf('    if (body.use_cloned_voice ===')
  const fim = src.compose.indexOf('\n    }\n', ini)
  if (ini < 0 || fim < ini || fim >= src.compose.indexOf('    let vozAceleradaNoMultiBloco1112')) throw Error('recusa de clone ausente ou fora de ordem')
  const valida = roda(`export function validar(body, avatarMode, hasUserVoice) {
    const rejectBeforeProviderSubmission = r => ({ ...r, bloqueado: true })
    const NextResponse = { json: (data, opts) => ({ ...data, ...opts }) }
    ${src.compose.slice(ini, fim + 6)}
    return null
  }`).validar
  const recusa = valida({ use_cloned_voice: true }, false, false)
  checa('C clone recusado antes do fornecedor sem substituir a voz', recusa?.bloqueado === true && recusa.status === 422 && recusa.code === 'requested_voice_unavailable' && recusa.qualityCheckFailed === true && recusa.recoverable === true && !/synthesizeTtsFallback|synthesizeWithVoice|narrarPeloPlanoB/.test(src.compose))
  checa('C narrador, avatar e gravação externa não sofrem a recusa de clone', valida({}, false, false) === null && valida({ use_cloned_voice: true }, true, false) === null && valida({ use_cloned_voice: true }, false, true) === null)
  for (const tipo of ['hasUserVoice', 'avatarMode']) for (const dur of [30, 36.72]) {
    const audioBuffer = { dur }
    const e = mundo({ [tipo]: true, realAudioDuration: dur, cachedVoiceover: null, audioBuffer })
    const out = await rodar(e.ctx)
    checa('C protege voz externa ' + tipo + ' de ' + dur + ' s', e.chamadas.length === 0 && e.eventos.length === 0 && out.audioBuffer === audioBuffer && out.realAudioDuration === dur && out.velocidadeDoAudio0912 === 1 && out.vozAceleradaNoMultiBloco1112 === false)
  }
  const rodarAnterior = montagem(src.composeAnterior)
  const nvAnterior = mundo()
  const rAnterior = await rodarAnterior(nvAnterior.ctx)
  checa('C histórico cache não impede a troca de voz', nvAnterior.chamadas.length === 1 && Math.abs(nvAnterior.chamadas[0] - fator) < 1e-9 && rAnterior.realAudioDuration < util && rAnterior.cachedVoiceover === null && rAnterior.vozAceleradaNoMultiBloco1112 === true && nvAnterior.eventos[0]?.metadata?.sem_resintese === null)
  const reserva = mundo({ ttsFallbackUsed: true, cachedVoiceover: null, audioBuffer: { dur: 36.72 } })
  const rReserva = await rodarAnterior(reserva.ctx)
  checa('C histórico reserva protegida', reserva.chamadas.length === 0 && rReserva.realAudioDuration === 36.72 && reserva.eventos[0]?.metadata?.sem_resintese === 'voz_reserva' && !rReserva.vozAceleradaNoMultiBloco1112)
  const cl = mundo({ clonedVoiceUsed: true, cachedVoiceover: null, audioBuffer: { dur: 36.72 } })
  const r2 = await rodarAnterior(cl.ctx)
  checa('C voz clonada segue sem re-síntese (evento voz_clonada)', cl.chamadas.length === 0 && r2.realAudioDuration === 36.72 && cl.eventos[0]?.metadata?.sem_resintese === 'voz_clonada' && r2.vozAceleradaNoMultiBloco1112 === false)
  // KINEO-VOZ-LENTA-1112: o caso neutro era 30 s (hoje abaixo de 95% de 35 s, vai para a voz lenta); 34 s cabe e cobre o alvo
  const cabe = mundo({ realAudioDuration: 34, cachedVoiceover: { audioDuration: 34, words: [], voiceoverUrl: 'u' } })
  const r3 = await rodar(cabe.ctx)
  checa('C voz que cabe na imagem e cobre 95% do alvo: nada muda, o cache fica', cabe.chamadas.length === 0 && r3.cachedVoiceover !== null && r3.vozAceleradaNoMultiBloco1112 === false && cabe.eventos.length === 0)
  const pior = mundo({ generateTTS: async () => ({ dur: 40, length: 1 }) })
  const r4 = await rodar(pior.ctx)
  checa('C re-síntese que não encurta: fica a voz do cache (sem trocar nem perder a legenda)', r4.cachedVoiceover !== null && r4.realAudioDuration === 36.72 && r4.vozAceleradaNoMultiBloco1112 === false)
  // KINEO-VOZ-LENTA-1112 — o espelho: voz do cache de 30 s para 35 (abaixo de 95%) é refeita a ×0,92 (o piso), cabe antes de (útil − 0,5 s)
  const curta = mundo({ realAudioDuration: 30, cachedVoiceover: { audioDuration: 30, words: [], voiceoverUrl: 'u' }, generateTTS: async (t, speed) => { curta.chamadas.push(speed); return { dur: 30 / speed, length: 1 } } })
  const r5 = await rodar(curta.ctx)
  checa('C voz curta: refeita a ×0,92, o cache sai e a voz lenta não volta à chave', curta.chamadas.length === 1 && Math.abs(curta.chamadas[0] - 0.92) < 1e-9 && Math.abs(r5.realAudioDuration - 30 / 0.92) < 1e-9 && r5.cachedVoiceover === null && r5.vozAceleradaNoMultiBloco1112 === true && r5.velocidadeDoAudio0912 === 0.92)
  checa('C voz curta: evento com fator, antes, depois e ficou', curta.eventos[0]?.name === 'multibloco_voz_lenta_1112' && curta.eventos[0]?.metadata?.fator_pedido === 0.92 && curta.eventos[0]?.metadata?.voz_antes === 30 && curta.eventos[0]?.metadata?.ficou === true && curta.eventos[0]?.metadata?.do_cache === true)
  const longa = mundo({ realAudioDuration: 30, cachedVoiceover: { audioDuration: 30, words: [], voiceoverUrl: 'u' }, generateTTS: async () => ({ dur: 34.4, length: 1 }) })
  const r6 = await rodar(longa.ctx)
  checa('C voz lenta que passou de (útil − 0,5 s): descartada, fica a do cache', r6.realAudioDuration === 30 && r6.cachedVoiceover !== null && r6.vozAceleradaNoMultiBloco1112 === false && longa.eventos[0]?.metadata?.ficou === false)
  checa('C hoje a voz acelerada não é gravada no cache', src.compose.includes('const cacheable = !avatarMode && !hasUserVoice && !!voiceoverCacheKey && !vozAceleradaNoMultiBloco1112'))
  checa('C a voz acelerada não é gravada no cache', src.composeAnterior.includes('const cacheable = !avatarMode && !hasUserVoice && !clonedVoiceUsed && !ttsFallbackUsed && !!voiceoverCacheKey && !vozAceleradaNoMultiBloco1112'))
  return { ok, falhas }
}

const base = await provas(real)
for (const f of base.falhas) console.log('  FALHA ' + f)
console.log(`código real: ${base.ok} ok, ${base.falhas.length} falha(s)`)
const MUTS = [
  ['M1 a rota não liga a capacidade', 'cine', (s) => s.replace("          capacidade: { fator: CAPACIDADE_NATURAL_DA_VOZ_1112, duracoes: SUPPORTED_DURATIONS }, // KINEO-FIM-INTEIRO-1112", '          // sem capacidade')],
  ['M2 o portão libera sempre', 'cine', (s) => s.replace('if (seguir.cabePelaVoz === true && !fit.ok) fit =', 'if (!fit.ok) fit =')],
  ['M3 a capacidade é ignorada', 'lib', (s) => s.replace('if (cap && Number.isFinite(cap.fator) && cap.fator >= 1 && speech > to * cap.fator) {', 'if (false) {')],
  ['M4 escolhe a MAIOR que cabe', 'lib', (s) => s.replace('.sort((a, b) => a - b)[0]', '.sort((a, b) => b - a)[0]')],
  ['M5 pode subir o preço', 'lib', (s) => s.replace('Number.isFinite(d) && d < from && d >= args.floorSeconds', 'Number.isFinite(d) && d >= args.floorSeconds')],
  ['M6 capacidade ×1,25', 'lib', (s) => s.replace('export const CAPACIDADE_NATURAL_DA_VOZ_1112 = 1.10', 'export const CAPACIDADE_NATURAL_DA_VOZ_1112 = 1.25')],
  ['M7 o cache volta a impedir a re-síntese', 'composeAnterior', (s) => s.replace("const semResintese0912 = clonedVoiceUsed ? 'voz_clonada'", "const semResintese0912 = cachedVoiceover ? 'cache' : clonedVoiceUsed ? 'voz_clonada'")],
  ['M8 o cache fica depois da troca', 'compose', (s) => s.replace('              cachedVoiceover = null // KINEO-FIM-INTEIRO-1112', '              // cachedVoiceover = null')],
  ['M9 a voz acelerada vai ao cache', 'compose', (s) => s.replace(' && !vozAceleradaNoMultiBloco1112 // KINEO-FIM-INTEIRO-1112 — a voz acelerada', ' // a voz acelerada')],
  ['M11 recusa a ×1,10 (35 s com 40 s de fala seria recusado)', 'lib', (s) => s.replace('export const RECUSA_FALA_MAIOR_FATOR_1112 = 1.25', 'export const RECUSA_FALA_MAIOR_FATOR_1112 = 1.10')],
  ['M12 a rota não recusa', 'cine', (s) => s.replace('      if (recusa1112) {\n', '      if (false && recusa1112) {\n')],
  ['M13 sugere a maior em vez da que cabe', 'lib', (s) => s.replace('const cabe = ofertas.find((d) => d > pedida && fala <= d * fator)', 'const cabe = ofertas[ofertas.length - 1]')],
  ['M15 o modo IA volta a ser recusado (KINEO-IA-ESTRUTURA-SEM-RECUSA-1112)', 'cine', (s) => s.replace(" && faladoPedido2511 !== true && body.script_mode !== 'ai') {", ' && faladoPedido2511 !== true) {')],
  ['M14 recusa cobra (charged true)', 'cine', (s) => s.replace('retryable: false, charged: false }, { status: 422 })\n      }\n    }\n    // #442', 'retryable: false, charged: true }, { status: 422 })\n      }\n    }\n    // #442')],
  ['M16 o cache volta a impedir a re-síntese hoje', 'compose', (s) => s.replace('const semResintese0912 = hasUserVoice || avatarMode ?', "const semResintese0912 = cachedVoiceover ? 'cache' : hasUserVoice || avatarMode ?")],
  ['M17 o clone passa até o fornecedor', 'compose', (s) => s.replace('if (body.use_cloned_voice === true && !avatarMode && !hasUserVoice)', 'if (body.use_cloned_voice === false && !avatarMode && !hasUserVoice)')],
  ['M18 tenta regravar a voz externa', 'compose', (s) => s.replace('if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode && !hasUserVoice)', 'if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode)').replace('const semResintese0912 = hasUserVoice || avatarMode ?', 'const semResintese0912 = avatarMode ?')],
  ['M19 cache da voz acelerada na regra anterior', 'composeAnterior', (s) => s.replace(' && !vozAceleradaNoMultiBloco1112 // KINEO-FIM-INTEIRO-1112 — a voz acelerada', ' // a voz acelerada')],
  ['M10 a voz clonada passa a ser refeita', 'composeAnterior', (s) => s.replace("const semResintese0912 = clonedVoiceUsed ? 'voz_clonada' : ttsFallbackUsed ? 'voz_reserva' : null", "const semResintese0912 = ttsFallbackUsed ? 'voz_reserva' : null")],
]
let mortos = 0
for (const [nome, arq, troca] of MUTS) {
  const mut = troca(real[arq])
  if (mut === real[arq]) { console.log('  MUTANTE NÃO APLICOU: ' + nome); continue }
  let morto
  try { morto = (await provas({ ...real, [arq]: mut })).falhas.length > 0 } catch (erro) { throw new Error(nome + ': exceção da prova, mutante não demonstrado', { cause: erro }) }
  if (morto) mortos++
  else console.log('  MUTANTE VIVO: ' + nome)
}
console.log(`${mortos}/${MUTS.length} mutantes mortos`)
const passou = base.falhas.length === 0 && mortos === MUTS.length
console.log(passou ? `PASS · ${base.ok} ok · ${mortos}/${MUTS.length} mutantes mortos` : 'FAIL')
process.exit(passou ? 0 : 1)
