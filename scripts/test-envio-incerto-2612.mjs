#!/usr/bin/env node
// KINEO-ENVIO-INCERTO-2612 — sem recibo e sem recusa, o motor pode ter recebido o bloco: ninguém reenvia e nenhum outro motor é chamado. O envio real dos blocos, com o motor simulado; história inventada, sem rede.
//   D · o despacho: o que é incerto e o que é recusa clara, e quantos envios saem.  P · o prazo do recibo.  R · a decisão da rota, executada do próprio arquivo.  M · contraprovas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const ENVIO = 'lib/cinematic/omniMultiBlocoDespacho0612.ts', G = 'lib/cinematic/geminiNaEsteira2511.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const FOLHA = 'https://v3b.fal.media/files/b/folha.jpg', FALAS = ['Tomas opened the watch before the shop did.', 'One screw was missing.', 'He searched the floor on his knees.', 'It had been in his pocket all day.', 'The watch began to tick.', 'She paid him with a story.']
const http = (n) => Object.assign(new Error('gemini_recusado_no_envio'), { http: n }), solto = (m) => new Error(m), prazo = Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })
async function suite(f = {}) {
  const prazos = [], sinal = { timeout: (ms) => { prazos.push(ms); return AbortSignal.timeout(60_000) } }, fonte = (rel, t) => (f[rel] ? f[rel](t.replace(/\r\n/g, '\n')) : t.replace(/\r\n/g, '\n'))
  const load = createOfflineLoader({ globals: { AbortSignal: sinal, AbortController, setTimeout, clearTimeout }, source: fonte }), D = load(ENVIO)
  // D · `responde(fotos, bloco)` = o erro, ou null para aceitar. fotos: 2 ou mais = rosto e cenas; 1 = só o rosto; 0 = sem foto
  const envia = async (responde) => { const env = []; const r = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', fotosDasCenas: true, estiloVisual: 'realistic film', narracaoCompleta: FALAS.join(' '), referencias: [{ url: FOLHA, descricao: 'Tomas, an old man with a grey beard', tipo: 'person' }],
    cenas: FALAS.map((voiceover, n) => ({ voiceover, prompt: `Realistic film still. Tomas holds a watch, moment ${n}. 9:16 vertical framing`, stillUrl: `https://v3b.fal.media/files/b/cena-${n}.jpg` })),
    submit: async (e, model) => { const n = e.image_urls?.length ?? 0; env.push(n); const erro = responde(n, env.length); if (erro) throw erro; return { requestId: 'r' + env.length, model, submittedAt: '2026-12-26T00:00:00Z' } } }); return { r, env } }
  const certo = await envia(() => null), N = certo.env.length; assert.ok(certo.r.ok && N >= 2); assert.equal(certo.r.incerto, undefined)
  for (const [nome, erro] of [['prazo', prazo], ['5xx', solto('gemini_http_503')], ['conexão caída', solto('fetch failed')], ['recibo ilegível', solto('gemini_sem_recibo')], ['408', http(408)]]) { const { r, env } = await envia(() => erro); assert.equal(r.ok, false); assert.equal(r.incerto, true, nome); assert.equal(env.length, N, nome + ': nenhum segundo envio'); assert.match(r.motivo, /^omni_multibloco_envio_incerto:/) }
  // o caso do parecer: as fotos recusadas com clareza, e os reenvios só com o rosto sem recibo
  { const { r, env } = await envia((n) => (n > 1 ? http(422) : prazo)); assert.equal(r.incerto, true); assert.deepEqual([...r.idsAceitos], []); assert.equal(env.length, 2 * N, 'depois do incerto, nem o envio sem foto'); assert.ok(!env.includes(0)) }
  // recusa clara em todos os degraus: certeza de que nada foi recebido, e o caminho de hoje segue
  { const { r, env } = await envia(() => http(422)); assert.equal(r.ok, false); assert.equal(r.incerto, undefined); assert.equal(env.length, 3 * N); assert.match(r.motivo, /^omni_multibloco_bloco_falhou:/) }
  for (const m of ['gemini_indisponivel', 'gemini_modelo_fora_da_lista']) assert.equal((await envia(() => solto(m))).r.incerto, undefined, m + ' para antes do envio')
  { const { r } = await envia((n, k) => (k === 1 ? null : prazo)); assert.equal(r.idsAceitos.length, 1); assert.equal(r.incerto, true) }
  { const { r } = await envia((n, k) => (k === 1 ? prazo : http(403))); assert.equal(r.incerto, true, 'um só incerto basta') }
  // P
  const M = load(G), manda = (deps) => M.submitGeminiTrialVideo({ prompt: 'x', image_urls: [FOLHA], duration: 15, resolution: '720p', aspect_ratio: '9:16' }, { apiKey: 'k', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ request_id: 'abc' }), text: async () => '' }), ...deps })
  prazos.length = 0; await manda({}); await manda({ prazoDoReciboMs: 30_000 }); assert.deepEqual(prazos, [10_000, 30_000])
  // R · as linhas da rota que decidem, rodadas como estão
  const rota = fonte(ROTA, lf(ROTA)), ini = rota.indexOf('        if (despachoFalaLongaAssinante0712?.ok) {\n'), fim = rota.indexOf('      if (!despachoFalaLongaAssinante0712?.ok && !falhaParcialOmniAssinante0712', ini); assert.ok(ini > 0 && fim > ini)
  const trecho = rota.slice(ini, fim).replace(/\n      \}\s*$/, '\n'), guarda = /if \((!despachoFalaLongaAssinante0712\?\.ok && !falhaParcialOmniAssinante0712 && planoFalaLonga0712\.tentarKling4Reserva)\)/.exec(rota)[1]
  const chamaReserva = new Function('despachoFalaLongaAssinante0712', `let falhaParcialOmniAssinante0712 = false, kling4Trial = {}; const planoFalaLonga0712 = { tentarKling4Reserva: true };\n${trecho}\nreturn ${guarda}`)
  const d = (o) => ({ ok: false, idsAceitos: [], blocosFalhos: [0, 1], ...o }); assert.equal(chamaReserva(d({ incerto: true })), false, 'incerto não chama o Kling'); assert.equal(chamaReserva(d({ idsAceitos: ['a'] })), false); assert.equal(chamaReserva(d({})), true, 'recusa clara segue como hoje'); assert.equal(chamaReserva({ ok: true, idsAceitos: ['a'] }), false)
  // sem o despacho novo por cima do incerto, estorno inteiro e o pedido marcado como possivelmente recebido
  for (const s of [": (despachoFalaLongaAssinante0712 && !despachoFalaLongaAssinante0712.ok && (despachoFalaLongaAssinante0712.idsAceitos.length > 0 || despachoFalaLongaAssinante0712.incerto === true", '!despachoMultiBloco0612.ok && (despachoMultiBloco0612.idsAceitos.length > 0 || despachoMultiBloco0612.incerto === true)),', '} else if (despachoMultiBloco0612 && !despachoMultiBloco0612.ok && (despachoMultiBloco0612.idsAceitos.length > 0 || despachoMultiBloco0612.incerto === true)) {\n      providerSubmissionMayExist = true']) assert.equal(rota.split(s).length, 2, 'a rota perdeu: ' + s.slice(0, 90))
  assert.equal(rota.split('prazoDoReciboMs: 30_000').length, 3, 'os dois envios em blocos esperam mais pelo recibo')
}
await suite()
const muda = (f, a, b) => { assert.equal(lf(f).split(a).length, 2, 'alvo único: ' + a.slice(0, 80)); return { [f]: (t) => t.replace(a, () => b) } }
const M = [
  muda(ENVIO, "...(falhos.some((f) => f.incerto) ? { incerto: true as const } : {}),", ''), muda(ENVIO, 'erroHttp4xx(err) === null && !/^gemini_', '!/^gemini_'), muda(ENVIO, ' && !/^gemini_(?:indisponivel|modelo_fora_da_lista)$/.test(String((err as { message?: unknown } | null)?.message ?? \'\'))', ''), muda(ENVIO, "err2 instanceof Error ? err2.message : err2), incerto: semRecusa2612(err2)", "err2 instanceof Error ? err2.message : err2), incerto: true"), muda(ENVIO, 'incerto: semRecusa2612(err) }', 'incerto: false }'),
  muda(ENVIO, "falhos.some((f) => f.incerto) ? 'omni_multibloco_envio_incerto' : 'omni_multibloco_bloco_falhou'", "'omni_multibloco_bloco_falhou'"), muda(ENVIO, '              http4xx = erroHttp4xx(err1)\n', ''), muda(G, 'deps.prazoDoReciboMs ?? 10_000', '10_000'), muda(ROTA, 'else if (despachoFalaLongaAssinante0712 && (despachoFalaLongaAssinante0712.idsAceitos.length > 0 || despachoFalaLongaAssinante0712.incerto === true', 'else if (despachoFalaLongaAssinante0712 && (despachoFalaLongaAssinante0712.idsAceitos.length > 0 || false'),
]
const vivos = []; for (const [i, m] of M.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: envio incerto (${M.length}/${M.length} contraprovas reprovadas)`)
