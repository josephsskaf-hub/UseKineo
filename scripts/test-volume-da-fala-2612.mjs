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
  assert.equal(V.FALA_NIVELADA_2612, 'internal', 'o cliente só depois do 1º filme da casa')
  // a folga: nunca abaixo de 100%, nunca acima de 200%, nunca passa de -14 LUFS nem de -1,5 dBTP
  for (let lufs = -40; lufs <= -5; lufs += 0.7) for (let pico = -20; pico <= 1; pico += 0.6) { const v = V.volumePelaFolga2612(lufs, pico), g = 20 * Math.log10(v / 100); assert.ok(Number.isInteger(v) && v >= 100 && v <= 200); if (v > 100) assert.ok(lufs + g <= -14 + 1e-9 && pico + g <= -1.5 + 1e-9, lufs + ' ' + pico + ' ' + v) }
  igual([V.volumePelaFolga2612(-22.4, -7), V.volumePelaFolga2612(-22.4, -2), V.volumePelaFolga2612(-15, -9), V.volumePelaFolga2612(-30, -20)], [188, 105, 112, 200])
  // ── a montagem
  const base = { clipUrls: ['https://b.test/a.mp4'], voiceoverUrl: '', voiceoverScript: 'Table nine sent back my soup again tonight.', sceneCaptions: [''], duration: 15, quality: 'cinematic_ai', aspect: '9:16', kling4TrialEngine: 'kling4', realAudioDuration: 15 }
  const dois = { ...base, clipUrls: ['https://b.test/a.mp4', 'https://b.test/b.mp4'], sceneCaptions: ['', ''], duration: 30, falaDoMotor: true, falaLonga: { clipes: [15, 15], cruzamento: 0.3, inicio2: 14.7, total: 29.7 } }
  const som = (x) => C.buildCreatomateSource(x).elements.filter((e) => e.type === 'video' || e.type === 'audio').map((e) => [e.type, e.time, e.duration, e.volume, e.source, e.audio_fade_out ?? null, e.audio_fade_in ?? null])
  const N = ['https://n.test/1.mp3', 'https://n.test/2.mp3']
  igual(som({ ...base, falaDoMotor: true }), [['video', 0, 15, '100%', base.clipUrls[0], null, null]], '15 s sem nivelador')
  igual(som({ ...base, falaDoMotor: true, falaNivelada: [N[0]] }), [['audio', 0, 15, '100%', N[0], null, null], ['video', 0, 15, '0%', base.clipUrls[0], null, null]], '15 s nivelado: um som só')
  igual(som(dois), [['video', 0, 15, '100%', dois.clipUrls[0], 0.3, null], ['video', 14.7, 15, '100%', dois.clipUrls[1], null, 0.3]], '30 s sem nivelador')
  igual(som({ ...dois, falaNivelada: N }), [['video', 0, 15, '0%', dois.clipUrls[0], 0.3, null], ['video', 14.7, 15, '0%', dois.clipUrls[1], null, 0.3], ['audio', 0, 15, '100%', N[0], 0.3, null], ['audio', 14.7, 15, '100%', N[1], null, 0.3]], '30 s nivelado: mesmo tempo, mesma emenda')
  for (const ruim of [null, [], [N[0]], ['', N[1]], [N[0], 'http://n.test/2.mp3'], [...N, N[0]]]) igual(som({ ...dois, falaNivelada: ruim }), som(dois), 'nivelado pela metade = o som dos clipes: ' + JSON.stringify(ruim))
  igual(som({ ...dois, volumeDaFala: [188, 105] }).map((x) => x[3]), ['188%', '105%'], 'a folga de cada clipe'); igual(som({ ...base, falaDoMotor: true, volumeDaFala: [150] }).map((x) => x[3]), ['150%']); igual(som({ ...dois, falaNivelada: N, volumeDaFala: [188, 105] }).map((x) => x[3]), ['0%', '0%', '100%', '100%'], 'o som nivelado manda: nunca dois sons')
  for (const ruim of [null, [], [150], [150, 90], [150, 201], [150, 1.5], [150, NaN], [150, 150, 150]]) igual(som({ ...dois, volumeDaFala: ruim }), som(dois), 'volume que não é medida = 100%: ' + JSON.stringify(ruim))
  { const e = C.buildCreatomateSource({ ...dois, falaNivelada: N }).elements, por = new Map(); for (const x of e) por.set(x.track, [...(por.get(x.track) ?? []), x]); for (const x of e.filter((y) => y.type === 'audio')) assert.equal(por.get(x.track).length, 1, 'trilha só do som') }
  { const nar = { ...base, voiceoverUrl: 'https://x.test/v.mp3', realAudioDuration: 15.3 }; assert.equal(JSON.stringify(C.buildCreatomateSource({ ...nar, falaNivelada: [N[0]] })), JSON.stringify(C.buildCreatomateSource(nar)), 'o filme narrado não muda') }
  // ── o pedido à fal
  const pedidos = [], resposta = (d, ok = true) => async (url, init) => { const c = JSON.parse(init.body); pedidos.push([url, c, init.headers.Authorization]); const r = typeof d === 'function' ? d(c) : d; if (r instanceof Error) throw r; return { ok, status: ok ? 200 : 422, json: async () => r } }
  const clipes = dois.clipUrls.map((url) => ({ url, segundos: 15.04 })), guardados = [], guardar = async (x) => { guardados.push(x); return { url: `https://b.test/${x.nome}.wav`, segundos: 15 } }, a = { userId: 'u', nome: 'g-fala', guardar, falKey: 'k' }, S = { input_integrated: -22.4, input_true_peak: -7, output_integrated: -14.2 }, bom = { audio: { url: 'https://fal.media/n.wav' }, summary: S }, FOLGA = { volumes: [188, 188] }
  const niv = (d, x = {}, ok = true) => V.nivelarFala2612(clipes, { ...a, fetchImpl: resposta(d, ok), ...x })
  igual(await niv(bom), { sons: [1, 2].map((n) => `https://b.test/g-fala-${n}.wav`) })
  igual(pedidos[0], ['https://fal.run/fal-ai/ffmpeg-api/loudnorm', { audio_url: dois.clipUrls[0], integrated_loudness: -14, true_peak: -1.5, loudness_range: 11, print_summary: true }, 'Key k']); igual(pedidos.map((p) => p[1].audio_url), dois.clipUrls); igual(guardados.map((g) => g.origem), Array(2).fill('https://fal.media/n.wav'))
  // não mediu = nada muda
  for (const [d, ok] of [[bom, false], [new Error('tempo'), true], [{ ...bom, summary: null }, true], [{ ...bom, summary: { ...S, input_true_peak: null } }, true], [{ ...bom, summary: { output_integrated: -14 } }, true], [(c) => (c.audio_url === dois.clipUrls[1] ? { ...bom, summary: null } : bom), true]]) assert.equal(await niv(d, {}, ok), null, JSON.stringify(d))
  // mediu, mas o som novo não serve = só a folga medida, nos dois
  for (const d of [{ ...bom, audio: null }, { ...bom, summary: { ...S, output_integrated: -22 } }, { ...bom, summary: { ...S, output_integrated: -8 } }, { ...bom, summary: { ...S, output_integrated: null } }]) igual(await niv(d), FOLGA, JSON.stringify(d))
  for (const segundos of [1, 14.5, 17, 0, NaN]) igual(await niv(bom, { guardar: async () => ({ url: 'https://b.test/x.wav', segundos }) }), FOLGA, 'áudio de ' + segundos + ' s não cala o clipe')
  igual(await niv(bom, { guardar: async (x) => (x.nome.endsWith('2') ? null : { url: 'https://b.test/1.wav', segundos: 15 }) }), FOLGA, 'uma metade só não serve'); igual(await niv(bom, { guardar: async () => { throw new Error('banco') } }), FOLGA)
  assert.equal(await V.nivelarFala2612([], { ...a, fetchImpl: resposta(bom) }), null); { const n = pedidos.length; assert.equal(await niv(bom, { falKey: '' }), null); assert.equal(pedidos.length, n, 'sem chave, sem pedido') }
  // ── a duração lida nos bytes
  const D = L('@/lib/cinematic/volumeDaFalaGuardar2612.ts').segundosDoSom2612, wav = (seg, dito = null) => { const n = Math.round(seg * 96000), b = Buffer.alloc(44 + n); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8, 'latin1'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36, 'latin1'); b.writeUInt32LE(dito ?? n, 40); return b }
  assert.equal(D(wav(15)).segundos, 15); assert.equal(D(wav(1, 0xffffffff)).segundos, 1, 'o cabeçalho mente, os bytes não'); assert.equal(D(wav(1, 1440000)).segundos, 1, 'arquivo cortado')
  { const f = Buffer.alloc(384); f.writeUInt32BE(0xfffb9400); const q = D(Buffer.concat(Array(625).fill(f))); assert.equal(q.tipo, 'mp3'); assert.ok(Math.abs(q.segundos - 15) < 0.05, 'mp3 ' + q.segundos) }
  // MP3 só vale pelos quadros: um ID3 com lixo, com zeros ou com poucos quadros não é som, por maior que seja
  { const quadro = (h, n) => { const f = Buffer.alloc(n); f.writeUInt32BE(h >>> 0); return f }, Q = quadro(0xfffb9400, 384), id3 = (n) => Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, n >> 7, n & 127]), Buffer.alloc(n)]), muitos = (q, n) => Buffer.concat(Array(n).fill(q)), quase = (b, s) => assert.ok(Math.abs(D(b).segundos - s) < 0.05, 'mp3 ' + D(b)?.segundos + ' ' + s)
    quase(muitos(Q, 625), 15); quase(Buffer.concat([id3(300), muitos(Q, 625)]), 15); quase(Buffer.concat([muitos(Q, 625), Buffer.from('TAG'), Buffer.alloc(125)]), 15); quase(Buffer.concat([muitos(Q, 625), Q.subarray(0, 200)]), 15); quase(muitos(quadro(0xfff384c4, 192), 625), 15)
    const zeros = Buffer.alloc(240000); zeros.write('ID3', 0, 'latin1')
    for (const [x, porque] of [[zeros, 'ID3 + zeros'], [Buffer.concat([id3(300), Buffer.alloc(240000)]), 'ID3 inteiro + zeros'], [Buffer.concat([muitos(Q, 5), Buffer.alloc(240000)]), 'poucos quadros + zeros'], [Buffer.concat([muitos(Q, 300), Buffer.alloc(120000)]), 'metade do arquivo'], [Buffer.concat([muitos(Q, 300), Buffer.from('<html>'), muitos(Q, 320)]), 'lixo no meio'], [muitos(quadro(0xfffbf400, 384), 625), 'taxa de bits proibida'], [muitos(Q, 9), 'nove quadros'], [muitos(quadro(0xfffb0400, 384), 625), 'taxa livre: tamanho zero não pode travar'], [Buffer.concat([muitos(Q, 300), muitos(quadro(0xfffb9000, 417), 300)]), 'taxa que muda no meio']]) assert.equal(D(x), null, porque) }
  for (const x of [Buffer.from('<html>erro</html>'.repeat(200)), Buffer.alloc(0), Buffer.concat([Buffer.from([0, 0, 0, 32]), Buffer.from('ftypisom'), Buffer.alloc(4000)]), Buffer.concat([Buffer.from('RIFF0000WAVE'), Buffer.alloc(4000)])]) assert.equal(D(x), null)
  // ── o cartão do título
  const s = { duration: 15, width: 1080, height: 1920, elements: [{ type: 'text', track: 5, time: 0, duration: 1, y: '78%', y_anchor: '100%', font_size: 60, text: 'oi' }] }; assert.ok(G.withHookFirstFrame(s, { interna: true, narration: base.voiceoverScript }).applied); assert.equal(s.elements.length, 2)
  assert.equal(G.semGancho1Q(s), 1); igual(s.elements.map((e) => e.track), [5], 'só o cartão sai, a legenda fica'); assert.equal(G.semGancho1Q(s), 0); assert.equal(G.semGancho1Q({}), 0)
  // ── a rota
  const rota = local(ROTA), i = (x) => { const k = rota.indexOf(x); assert.ok(k > 0, 'rota: ' + x); return k }
  assert.ok(i('const g2 = aplicarGanchoFaceless15(') < i('if (composeInputs.falaDoMotor === true) semGancho1Q(source)'), 'o cartão sai depois de tudo que o põe')
  assert.ok(i('const falaNivelada2612 = filmeFalado2612 && generationId && falaNiveladaLigada2612(contaDaCasaExata(user.email))') < i("falaNivelada: typeof falaNivelada2612 !== 'undefined' && falaNivelada2612 && 'sons' in falaNivelada2612 ? falaNivelada2612.sons : null") && i('if (notas.some((n) => !n.ok) || s1 === null || s2 === null) return semFala2412()') < i('const falaNivelada2612 ='), 'nivela depois da conferência da fala: filme devolvido não gasta')
}
const GUARDA = 'lib/cinematic/volumeDaFalaGuardar2612.ts'
const MUTANTES = [
  [VOL, "modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo !== 'off'"], [VOL, ', TETO_DA_FALA_DBTP_2612 - picoDbtp', ''], [VOL, 'Math.min(ALVO_DA_FALA_LUFS_2612 - lufs, ', 'Math.min('], [VOL, 'Math.max(100, ', 'Math.max(0, '], [VOL, 'Math.min(VOLUME_MAX, ', 'Math.min(900, '],
  [VOL, 'if (!res.ok)', 'if (false)'], [VOL, 'if (antes === null || pico === null) return null', ''], [VOL, ' && depois >= FAIXA_LUFS[0]', ''], [VOL, ' && depois <= FAIXA_LUFS[1]', ''], [VOL, 'servido.segundos >= a.segundos - 0.3', 'true'], [VOL, 'servido.segundos <= a.segundos + 1', 'true'], [VOL, '.catch(() => null) : null\n', ' : null\n'],
  [VOL, ' || ok.length !== clipes.length', ''], [VOL, 'sons.length === ok.length ? ', 'sons.length ? '], [VOL, 'if (!chave || ', 'if ('], [VOL, 'ALVO_DA_FALA_LUFS_2612 = -14', 'ALVO_DA_FALA_LUFS_2612 = -18'], [VOL, 'nome: `${a.nome}-${k + 1}`', 'nome: a.nome'], [VOL, "som ? '0%'", "false ? '0%'"], [VOL, 'v >= 100 && ', ''], [VOL, ' && v <= VOLUME_MAX', ''], [VOL, 'volumes.length === clipes && ', ''],
  [GUARDA, 'Math.min(n, b.length - o - 8)', 'n'], [GUARDA, 'quadros >= 10 && ', ''], [GUARDA, ' && cobertos >= (b.length - inicio) * 0.95', ''], [GUARDA, ' || (taxa && hz !== taxa)', ''],
  [COMPOSE, 'falaNivelada.length === (falaLongaAtiva ? 2 : 1) && ', ''], [COMPOSE, 'falaNivelada.every((u) => /^https:\\/\\//.test(u))', 'true'], [COMPOSE, 'track: 12 + k', 'track: 12'], [COMPOSE, 'time: k ? falaLongaAtiva.inicio2 : 0', 'time: k * 15'], [COMPOSE, 'const somDaFala2612 = falaDoMotorAtiva && ', 'const somDaFala2612 = '], [COMPOSE, 'volumeDoClipe2612(1)', 'volumeDoClipe2612(0)'],
  [GANCHO, "!(e?.type === 'text' && Number(e.track) === GANCHO_1Q_TRACK)", "e?.type !== 'text'"], [ROTA, '    if (composeInputs.falaDoMotor === true) semGancho1Q(source)', '    '], [ROTA, 'falaNiveladaLigada2612(contaDaCasaExata(user.email))', 'true'],
]
await suite(); console.log('ok suíte')
let mortos = 0
for (const m of MUTANTES) { assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante sem alvo único: ' + m[1]); await assert.rejects(suite(m), (e) => e?.code === 'ERR_ASSERTION', 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS KINEO-VOLUME-DA-FALA-2612 · ${mortos}/${MUTANTES.length} defeitos plantados pegos`)
