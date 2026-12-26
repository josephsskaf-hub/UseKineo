// KINEO-VOLUME-DA-FALA-2612 — o filme falado sai no volume das redes e sem o cartão do título sobre o rosto.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const VOL = 'lib/cinematic/volumeDaFala2612.ts', COMPOSE = 'lib/compose.ts', GANCHO = 'lib/hookFirstFrame.ts', ROTA = 'app/api/compose/route.ts'
const ler = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), igual = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m)
const suite = async (m) => {
  const local = (f) => (m && f === m[0] ? ler(f).split(m[1]).join(m[2]) : ler(f))
  const L = createOfflineLoader({ evaluationTimeoutMs: 120000, env: { NODE_ENV: 'test' }, globals: { URL, TextEncoder, AbortSignal, setTimeout, clearTimeout, crypto: globalThis.crypto, console: { log() {}, warn() {}, error() {}, info() {} } }, source: (f, s) => (m && f === m[0] ? s.replace(/\r\n/g, '\n').split(m[1]).join(m[2]) : s) })
  const V = L('@/' + VOL), C = L('@/' + COMPOSE), G = L('@/' + GANCHO)
  // ── quem recebe
  igual(['off', 'internal', 'public'].map((x) => [V.falaNiveladaLigada2612(true, x), V.falaNiveladaLigada2612(false, x)]), [[false, false], [true, false], [true, true]])
  assert.equal(V.FALA_NIVELADA_2612, 'internal', 'o cliente só depois do 1º filme da casa'); assert.equal(V.VOLUME_DO_CLIPE_FALADO_2612, '160%')
  // +4 dB cabe nos nove filmes medidos em 26/12 (pico real em dBTP): nenhum chega a 0
  const ganho = 20 * Math.log10(parseFloat(V.VOLUME_DO_CLIPE_FALADO_2612) / 100); for (const pico of [-4.6, -6.5, -4.9, -5.3, -5.4, -6.2, -4.8, -9.2, -7]) assert.ok(pico + ganho <= -0.5, `${pico} + ${ganho}`)
  // ── a montagem
  const base = { clipUrls: ['https://b.test/a.mp4'], voiceoverUrl: '', voiceoverScript: 'Table nine sent back my soup again tonight.', sceneCaptions: [''], duration: 15, quality: 'cinematic_ai', aspect: '9:16', kling4TrialEngine: 'kling4', realAudioDuration: 15 }
  const dois = { ...base, clipUrls: ['https://b.test/a.mp4', 'https://b.test/b.mp4'], sceneCaptions: ['', ''], duration: 30, falaDoMotor: true, falaLonga: { clipes: [15, 15], cruzamento: 0.3, inicio2: 14.7, total: 29.7 } }
  const som = (x) => C.buildCreatomateSource(x).elements.filter((e) => e.type === 'video' || e.type === 'audio').map((e) => [e.type, e.time, e.duration, e.volume, e.source, e.audio_fade_out ?? null, e.audio_fade_in ?? null])
  const N = ['https://n.test/1.mp3', 'https://n.test/2.mp3']
  igual(som({ ...base, falaDoMotor: true }), [['video', 0, 15, '160%', base.clipUrls[0], null, null]], '15 s sem nivelador')
  igual(som({ ...base, falaDoMotor: true, falaNivelada: [N[0]] }), [['audio', 0, 15, '100%', N[0], null, null], ['video', 0, 15, '0%', base.clipUrls[0], null, null]], '15 s nivelado: um som só')
  igual(som(dois), [['video', 0, 15, '160%', dois.clipUrls[0], 0.3, null], ['video', 14.7, 15, '160%', dois.clipUrls[1], null, 0.3]], '30 s sem nivelador')
  igual(som({ ...dois, falaNivelada: N }), [['video', 0, 15, '0%', dois.clipUrls[0], 0.3, null], ['video', 14.7, 15, '0%', dois.clipUrls[1], null, 0.3], ['audio', 0, 15, '100%', N[0], 0.3, null], ['audio', 14.7, 15, '100%', N[1], null, 0.3]], '30 s nivelado: mesmo tempo, mesma emenda')
  for (const ruim of [null, [], [N[0]], ['', N[1]], [N[0], 'http://n.test/2.mp3'], [...N, N[0]]]) igual(som({ ...dois, falaNivelada: ruim }), som(dois), 'nivelado pela metade = o som dos clipes: ' + JSON.stringify(ruim))
  { const e = C.buildCreatomateSource({ ...dois, falaNivelada: N }).elements, por = new Map(); for (const x of e) por.set(x.track, [...(por.get(x.track) ?? []), x]); for (const x of e.filter((y) => y.type === 'audio')) assert.equal(por.get(x.track).length, 1, 'trilha só do som') }
  { const nar = { ...base, voiceoverUrl: 'https://x.test/v.mp3', realAudioDuration: 15.3 }; assert.equal(JSON.stringify(C.buildCreatomateSource({ ...nar, falaNivelada: [N[0]] })), JSON.stringify(C.buildCreatomateSource(nar)), 'o filme narrado não muda') }
  // ── o pedido à fal
  const pedidos = [], resposta = (d, ok = true) => async (url, init) => { pedidos.push([url, JSON.parse(init.body), init.headers.Authorization]); if (d instanceof Error) throw d; return { ok, status: ok ? 200 : 422, json: async () => d } }
  const guardados = [], guardar = async (a) => { guardados.push(a); return `https://b.test/${a.nome}.mp3` }, a = { userId: 'u', nome: 'g-fala', guardar, falKey: 'k' }, bom = { audio: { url: 'https://fal.media/n.mp3' }, summary: { input_integrated: -22.4, output_integrated: -14.2 } }
  igual(await V.nivelarFala2612(dois.clipUrls, { ...a, fetchImpl: resposta(bom) }), [1, 2].map((n) => ({ url: `https://b.test/g-fala-${n}.mp3`, antes: -22.4, depois: -14.2 })))
  igual(pedidos[0], ['https://fal.run/fal-ai/ffmpeg-api/loudnorm', { audio_url: dois.clipUrls[0], integrated_loudness: -14, true_peak: -1.5, loudness_range: 11, print_summary: true }, 'Key k']); igual(pedidos.map((p) => p[1].audio_url), dois.clipUrls); igual(guardados.map((g) => g.origem), Array(2).fill('https://fal.media/n.mp3'))
  for (const [d, ok] of [[bom, false], [new Error('tempo'), true], [{ ...bom, audio: null }, true], [{ ...bom, summary: null }, true], [{ ...bom, summary: { output_integrated: -22 } }, true], [{ ...bom, summary: { output_integrated: -8 } }, true]]) assert.equal(await V.nivelarFala2612(dois.clipUrls, { ...a, fetchImpl: resposta(d, ok) }), null, JSON.stringify(d))
  assert.equal(await V.nivelarFala2612(dois.clipUrls, { ...a, guardar: async (x) => (x.nome.endsWith('2') ? null : 'https://b.test/1.mp3'), fetchImpl: resposta(bom) }), null, 'uma metade só não serve')
  assert.equal(await V.nivelarFala2612([], { ...a, fetchImpl: resposta(bom) }), null); { const n = pedidos.length; assert.equal(await V.nivelarFala2612(dois.clipUrls, { ...a, falKey: '', fetchImpl: resposta(bom) }), null); assert.equal(pedidos.length, n, 'sem chave, sem pedido') }
  // ── o cartão do título
  const s = { duration: 15, width: 1080, height: 1920, elements: [{ type: 'text', track: 5, time: 0, duration: 1, y: '78%', y_anchor: '100%', font_size: 60, text: 'oi' }] }; assert.ok(G.withHookFirstFrame(s, { interna: true, narration: base.voiceoverScript }).applied); assert.equal(s.elements.length, 2)
  assert.equal(G.semGancho1Q(s), 1); igual(s.elements.map((e) => e.track), [5], 'só o cartão sai, a legenda fica'); assert.equal(G.semGancho1Q(s), 0); assert.equal(G.semGancho1Q({}), 0)
  // ── a rota
  const rota = local(ROTA), i = (x) => { const k = rota.indexOf(x); assert.ok(k > 0, 'rota: ' + x); return k }
  assert.ok(i('const g2 = aplicarGanchoFaceless15(') < i('if (composeInputs.falaDoMotor === true) semGancho1Q(source)'), 'o cartão sai depois de tudo que o põe')
  assert.ok(i('const falaNivelada2612 = filmeFalado2612 && generationId && falaNiveladaLigada2612(contaDaCasaExata(user.email))') < i("falaNivelada: typeof falaNivelada2612 !== 'undefined' ? falaNivelada2612 : null") && i('if (notas.some((n) => !n.ok) || s1 === null || s2 === null) return semFala2412()') < i('const falaNivelada2612 ='), 'nivela depois da conferência da fala: filme devolvido não gasta')
}
const MUTANTES = [
  [VOL, "modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo !== 'off'"], [VOL, "= '160%'", "= '200%'"], [VOL, "= '160%'", "= '100%'"], [VOL, 'depois < FAIXA_LUFS[0] || ', ''], [VOL, ' || depois > FAIXA_LUFS[1]', ''],
  [VOL, 'if (!res.ok)', 'if (false)'], [VOL, 'if (!url) return null', ''], [VOL, 'prontos.length > 0 && prontos.every((p): p is FalaNivelada2612 => p !== null) ? prontos : null', 'prontos as FalaNivelada2612[]'], [VOL, 'if (!chave || ', 'if ('], [VOL, 'ALVO_DA_FALA_LUFS_2612 = -14', 'ALVO_DA_FALA_LUFS_2612 = -18'], [VOL, 'nome: `${a.nome}-${k + 1}`', 'nome: a.nome'],
  [COMPOSE, "somDaFala2612 ? '0%' : VOLUME_DO_CLIPE_FALADO_2612", 'VOLUME_DO_CLIPE_FALADO_2612'], [COMPOSE, 'falaNivelada.length === (falaLongaAtiva ? 2 : 1) && ', ''], [COMPOSE, 'falaNivelada.every((u) => /^https:\\/\\//.test(u))', 'true'], [COMPOSE, 'track: 12 + k', 'track: 12'], [COMPOSE, 'time: k ? falaLongaAtiva.inicio2 : 0', 'time: k * 15'], [COMPOSE, 'const somDaFala2612 = falaDoMotorAtiva && ', 'const somDaFala2612 = '],
  [GANCHO, "!(e?.type === 'text' && Number(e.track) === GANCHO_1Q_TRACK)", "e?.type !== 'text'"], [ROTA, '    if (composeInputs.falaDoMotor === true) semGancho1Q(source)', '    '], [ROTA, 'falaNiveladaLigada2612(contaDaCasaExata(user.email))', 'true'],
]
await suite(); console.log('ok suíte')
let mortos = 0
for (const m of MUTANTES) { assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante sem alvo único: ' + m[1]); await assert.rejects(suite(m), (e) => e?.code === 'ERR_ASSERTION', 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS KINEO-VOLUME-DA-FALA-2612 · ${mortos}/${MUTANTES.length} defeitos plantados pegos`)
