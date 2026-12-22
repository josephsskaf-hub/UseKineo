import assert from 'node:assert/strict'
import fs from 'node:fs'
import { conferirVoz2212, notaDaVoz2212, VOZ_CONFERIDA_TENTATIVAS_2212 } from '../lib/vozConferida2212'
const w = (t: string) => t.split(/\s+/).filter(Boolean).map((word, i) => ({ word, start: i * 0.3, end: i * 0.3 + 0.25 }))
const ES = 'Tu abuela guardaba un secreto en la cocina. Cada noche abría la caja azul y escuchaba el mar. Hoy la caja volvió a sonar.'
const RUIM = 'Two of well are got above own six radio and look seen a cat an oak abrea like a hassle is coach a bell mar'
let n = 0; const ok = (c: unknown, m: string) => { assert.ok(c, m); n++ }
ok(notaDaVoz2212(ES, w(ES)).estado === 'ok', 'fala certa')
ok(notaDaVoz2212(ES, w(ES.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''))).estado === 'ok', 'sem acento continua certa')
ok(notaDaVoz2212(ES, w(RUIM)).estado === 'embolada', 'fala embolada')
ok(notaDaVoz2212(ES, []).estado === 'sem_prova', 'transcrição vazia não prova')
ok(notaDaVoz2212('Hola.', w('Adiós')).estado === 'sem_prova', 'curto demais')
ok(notaDaVoz2212('আজ সকালে নদীর ধারে একটি ছোট নৌকা ভেসে এল এবং সবাই অবাক হয়ে গেল', w('आज सुबह नदी के किनारे एक छोटी नाव तैरती हुई आई और सब हैरान हो गए')).estado === 'sem_prova', 'outra escrita não prova')
ok(notaDaVoz2212('今日は朝から雨が降っていましたが、午後になると空が晴れて、大きな虹が町の上に出ました。', w('今日は 朝から 雨が 降って いましたが 午後に なると 空が 晴れて 大きな 虹が 町の上に 出ました')).estado === 'ok', 'japonês separado de outro jeito')
ok(notaDaVoz2212('Kapı açıldı ve küçük kız İSTANBUL ışıklarını ilk kez gördü, sonra gülümsedi.', w('kapı açıldı ve küçük kız istanbul ışıklarını ilk kez gördü sonra gülümsedi')).estado === 'ok', 'turco')
const roda = (tomadas: Array<{ t: string; s?: number } | 'erro'>, o: { palavras?: string; seg?: number; teto?: number; agora?: () => number } = {}) => {
  let i = 0
  return conferirVoz2212({ roteiro: ES, palavras: w(o.palavras ?? RUIM), segundos: o.seg ?? 12, tetoSegundos: o.teto ?? 15, agora: o.agora, gravar: async () => { const x = tomadas[i++]; if (!x || x === 'erro') throw new Error('x'); return { audio: 'a' + i, segundos: x.s ?? 12, palavras: w(x.t) } } }).then((r) => ({ r, gravou: i }))
}
let x = await roda([], { palavras: ES }); ok(!x.r.trocar && x.gravou === 0, 'voz certa não regrava')
x = await roda([{ t: ES }]); ok(x.r.trocar && x.r.trocar.audio === 'a1' && x.gravou === 1, 'primeira boa: para')
x = await roda([{ t: RUIM }, { t: ES }]); ok(x.r.trocar && x.r.trocar.audio === 'a2', 'segunda boa')
x = await roda([{ t: RUIM }, { t: RUIM }, { t: ES }]); ok(!x.r.trocar && x.gravou === VOZ_CONFERIDA_TENTATIVAS_2212, 'nunca passa de duas e mantém a original')
x = await roda(['erro', 'erro']); ok(!x.r.trocar && x.r.tentativas === 2, 'erro na gravação não derruba')
x = await roda([{ t: ES, s: 19 }, { t: ES, s: 14 }]); ok(x.r.trocar && x.r.trocar.audio === 'a2', 'tomada longa demais não entra')
x = await roda([{ t: '' }, { t: '' }]); ok(!x.r.trocar, 'tomada sem prova não troca')
let c = 0; x = await roda([{ t: RUIM }, { t: ES }], { agora: () => (c += 30_000) }); ok(x.gravou === 1, 'respeita o tempo')
const rota = fs.readFileSync('app/api/compose/route.ts', 'utf8')
const p = rota.indexOf('conferirVoz2212<Buffer, WhisperWord>('), q = rota.indexOf('const captionEvidenceLida2212 = assessOwnTtsCaptionEvidence(')
ok(p > 0 && p < q, 'confere antes da legenda')
const bloco = rota.slice(rota.lastIndexOf('if (', p), q)
ok(/!avatarMode && !hasUserVoice && !voicePilot && !faladoPrevisto2611/.test(bloco), 'só a nossa voz')
ok(!/throw |NextResponse|status: *50\d/.test(bloco), 'nunca recusa o filme')
ok(bloco.indexOf('await uploadVoiceoverToSupabase') < bloco.indexOf('voiceoverUrl = url2212'), 'só troca depois do envio')
ok(/estado === 'embolada'\s*\n?\s*\? \{ \.\.\.captionEvidenceLida2212, status: 'mismatch'/.test(rota.replace(/\r/g, '')), 'embolada em qualquer língua: legenda do roteiro')
const { selectOwnTtsCaptionSource, assessOwnTtsCaptionEvidence } = await import('../lib/captionEvidenceGuard')
const base = assessOwnTtsCaptionEvidence({ quality: 'cinematic_ai', duration: 15, ownTts: true, language: 'ar', script: ES, words: w(RUIM) })
const el = (text: string) => ({ elements: [{ type: 'video', track: 1 }, { type: 'text', track: 5, text }] })
const sel = selectOwnTtsCaptionSource({ source: el('LIXO'), compose: { quality: 'cinematic_ai', duration: 15, voiceoverScript: ES, whisperWords: w(RUIM), realAudioDuration: 12 } as never, evidence: { ...base, status: 'mismatch' }, build: () => el('ROTEIRO') })
ok(!JSON.stringify(sel.source).includes('LIXO') && JSON.stringify(sel.source).includes('ROTEIRO'), 'a legenda embolada some')
console.log(`OK voz conferida: ${n} conferências`)
