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
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: false })
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const ARQ = { lib: 'lib/durationFollowsScript.ts', cine: 'app/api/generate-video-cinematic/route.ts', compose: 'app/api/compose/route.ts', contador: 'lib/contadorVoz.ts' }
const real = Object.fromEntries(Object.entries(ARQ).map(([k, p]) => [k, lf(readFileSync(join(RAIZ, p), 'utf8'))]))
const REGUA = jiti(join(RAIZ, 'lib/cinematic/reguaMultiBloco0912.ts'))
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
  const { multiBlocoNaMontagem0912, avatarMode, hasUserVoice, imagemUtilDoMultiBloco0912, duration, blocosDoClaim0912, aceleracaoDaVozNoMultiBloco0912,
    clonedVoiceUsed, ttsFallbackUsed, generateTTS, scaledScript, vertical, narrationTier, language, generoDoNarrador, estimateMp3DurationSeconds, writeServerEvent, authenticatedUserId, console } = ctx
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
  // E — o filme CRESCE até caber (item 1 do plano: roteiro maior que a duração)
  const up = (from, speech, extra = {}) => L.decideDurationFollowsScriptUp({ ownScript: true, requestedSeconds: from, speechSeconds: speech, largestFitting: null, ...extra })
  checa('E 35 s pedidos com 50 s de fala: cresce para 60 s (cabe a ×1,10)', up(35, 50, { capacidade: cap })?.kind === 'up' && up(35, 50, { capacidade: cap })?.to === 60 && up(35, 50, { capacidade: cap })?.cabePelaVoz === true)
  checa('E sem a capacidade, a régua de antes (não sobe)', up(35, 50) === null)
  checa('E 38 s de fala cabem em 35 s: não cresce', up(35, 38, { capacidade: cap }) === null)
  checa('E 70 s de fala pedidos a 60 s: cresce para 90 s', up(60, 70, { capacidade: cap })?.to === 90)
  checa('E o 15 s não cresce pela fala (guarda do filme curto e saldo do trial)', up(15, 30, { capacidade: { fator: 1.1, duracoes: [15, 35, 60, 90] } }) === null && L.PISO_DO_CRESCER_1112 === 35)
  checa('E acima do teto: a recusa de sempre (too_long), nunca crescer além de 90', up(35, 120, { capacidade: cap })?.kind === 'too_long')
  checa('E a fala que enche a maior sobe como antes (sem marca da capacidade)', L.decideDurationFollowsScriptUp({ ownScript: true, requestedSeconds: 35, speechSeconds: 58, largestFitting: 60, capacidade: cap })?.cabePelaVoz === undefined)
  // a tela: a régua com capacidade (fora do Kineo 1) diz "sobe para 60" — o seletor sobe e o preço novo aparece antes do clique
  const T = src.contador
  checa('E a tela passa a capacidade ao subir e ao descer, e o Kineo 1 fica sem ela', T.includes("largestFitting: largest, capacidade: capacidade1112 })") && T.includes('largestFitting: largest, capacidade: capacidade1112, floorSeconds') && T.includes("...(args.engine === 'fast' ? {} : { capacidade: CAPACIDADE_NATURAL_DA_VOZ_1112 })") && (T.match(/capacidade: CAPACIDADE_NATURAL_DA_VOZ_1112/g) || []).length === 3)
  checa('E a tela lê a capacidade da régua', T.includes("const capacidade1112 = typeof args.regua.capacidade === 'number' ? { fator: args.regua.capacidade, duracoes: supported } : undefined"))
  checa('E a rota troca a duração pela que cabe', /if \(cresce1112\?\.kind === 'up'[^\n]*\n\s+const antes1112 = duration\n\s+duration = cresce1112\.to\n/.test(src.cine))
  // a rota cresce ANTES do custo, só no verbatim, fora do Kling 4 pago e do falado
  const iCresce = src.cine.indexOf('const cresce1112 = decideDurationFollowsScriptUp(')
  const iCusto = src.cine.indexOf('let cost = creditCostForDuration(costQuality, true, duration)')
  const iDegrau = src.cine.indexOf('if (degrau?.applied) {')
  checa('E a rota cresce depois do degrau e ANTES do custo (o preço é o da duração nova)', iCresce > iDegrau && iDegrau > 0 && iCusto > iCresce)
  checa('E só no verbatim, fora do Kling 4 pago e do filme falado, nas durações do motor', src.cine.includes('if (verbatim && parsedScript.narration && !paidKling4 && faladoPedido2511 !== true) {') && src.cine.includes('capacidade: { fator: CAPACIDADE_NATURAL_DA_VOZ_1112, duracoes: supportedDurationsFor(motorCresce1112) }') && src.cine.includes('cresce1112.cabePelaVoz === true && checarDuracao(motorCresce1112, cresce1112.to).ok'))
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
  const cl = mundo({ clonedVoiceUsed: true, cachedVoiceover: null, audioBuffer: { dur: 36.72 } })
  const r2 = await rodar(cl.ctx)
  checa('C voz clonada segue sem re-síntese (evento voz_clonada)', cl.chamadas.length === 0 && r2.realAudioDuration === 36.72 && cl.eventos[0]?.metadata?.sem_resintese === 'voz_clonada' && r2.vozAceleradaNoMultiBloco1112 === false)
  const cabe = mundo({ realAudioDuration: 30, cachedVoiceover: { audioDuration: 30, words: [], voiceoverUrl: 'u' } })
  const r3 = await rodar(cabe.ctx)
  checa('C voz que cabe na imagem: nada muda, o cache fica', cabe.chamadas.length === 0 && r3.cachedVoiceover !== null && r3.vozAceleradaNoMultiBloco1112 === false && cabe.eventos.length === 0)
  const pior = mundo({ generateTTS: async () => ({ dur: 40, length: 1 }) })
  const r4 = await rodar(pior.ctx)
  checa('C re-síntese que não encurta: fica a voz do cache (sem trocar nem perder a legenda)', r4.cachedVoiceover !== null && r4.realAudioDuration === 36.72 && r4.vozAceleradaNoMultiBloco1112 === false)
  checa('C a voz acelerada não é gravada no cache', src.compose.includes('const cacheable = !avatarMode && !hasUserVoice && !clonedVoiceUsed && !ttsFallbackUsed && !!voiceoverCacheKey && !vozAceleradaNoMultiBloco1112'))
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
  ['M7 o cache volta a impedir a re-síntese', 'compose', (s) => s.replace("const semResintese0912 = clonedVoiceUsed ? 'voz_clonada'", "const semResintese0912 = cachedVoiceover ? 'cache' : clonedVoiceUsed ? 'voz_clonada'")],
  ['M8 o cache fica depois da troca', 'compose', (s) => s.replace('              cachedVoiceover = null // KINEO-FIM-INTEIRO-1112', '              // cachedVoiceover = null')],
  ['M9 a voz acelerada vai ao cache', 'compose', (s) => s.replace(' && !vozAceleradaNoMultiBloco1112 // KINEO-FIM-INTEIRO-1112 — a voz acelerada', ' // a voz acelerada')],
  ['M11 crescer ignora a capacidade', 'lib', (s) => s.replace('if (cap && from >= PISO_DO_CRESCER_1112 &&', 'if (false && cap && from >= PISO_DO_CRESCER_1112 &&')],
  ['M12 crescer pega a MAIOR', 'lib', (s) => s.replace('speech <= d * cap.fator).sort((a, b) => a - b)[0]\n    if (cabe !== undefined) return { kind', 'speech <= d * cap.fator).sort((a, b) => b - a)[0]\n    if (cabe !== undefined) return { kind')],
  ['M13 o 15 s cresce', 'lib', (s) => s.replace('export const PISO_DO_CRESCER_1112 = 35', 'export const PISO_DO_CRESCER_1112 = 0')],
  ['M14 a rota não cresce', 'cine', (s) => s.replace('        duration = cresce1112.to\n', '')],
  ['M15 a tela fica sem capacidade', 'contador', (s) => s.replace("const capacidade1112 = typeof args.regua.capacidade === 'number' ? { fator: args.regua.capacidade, duracoes: supported } : undefined", 'const capacidade1112 = undefined')],
  ['M10 a voz clonada passa a ser refeita', 'compose', (s) => s.replace("const semResintese0912 = clonedVoiceUsed ? 'voz_clonada' : ttsFallbackUsed ? 'voz_reserva' : null", "const semResintese0912 = ttsFallbackUsed ? 'voz_reserva' : null")],
]
let mortos = 0
for (const [nome, arq, troca] of MUTS) {
  const mut = troca(real[arq])
  if (mut === real[arq]) { console.log('  MUTANTE NÃO APLICOU: ' + nome); continue }
  let morto
  try { morto = (await provas({ ...real, [arq]: mut })).falhas.length > 0 } catch { morto = true }
  if (morto) mortos++
  else console.log('  MUTANTE VIVO: ' + nome)
}
console.log(`${mortos}/${MUTS.length} mutantes mortos`)
const passou = base.falhas.length === 0 && mortos === MUTS.length
console.log(passou ? `PASS · ${base.ok} ok · ${mortos}/${MUTS.length} mutantes mortos` : 'FAIL')
process.exit(passou ? 0 : 1)
