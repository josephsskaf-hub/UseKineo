// MUSICA-NO-PONTO-2712 — o filme entra na trilha onde ela já está inteira. MP3 de mentira, com o ganho de cada segundo escolhido aqui; nada de rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), MOD = 'lib/musicaNoPonto2712.ts', ROTA = lf(fs.readFileSync('app/api/compose/route.ts', 'utf8'))
/** Quadros MPEG com o global_gain de cada segundo. O resto do quadro é zero: a leitura não olha para ele. */
function mp3(ganhos, { versao = 3, mono = false, crc = false, id3 = 0, lixo = 0 } = {}) {
  const hz = versao === 3 ? 44100 : 24000, kb = versao === 3 ? 192 : 64, tam = Math.floor((versao === 3 ? 144000 : 72000) * kb / hz), dur = (versao === 3 ? 1152 : 576) / hz, partes = []
  if (id3) partes.push(Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, (id3 >> 21) & 127, (id3 >> 14) & 127, (id3 >> 7) & 127, id3 & 127]), Buffer.from(mp3(rep(2, 90))).subarray(0, id3)])) // a capa do disco também pode ter bytes que parecem um quadro
  if (lixo) partes.push(Buffer.alloc(lixo, 0x20))
  for (let t = 0; t < ganhos.length; t += dur) {
    const q = Buffer.alloc(tam); q[0] = 0xff; q[1] = 0xe0 | (versao << 3) | (1 << 1) | (crc ? 0 : 1); q[2] = ((versao === 3 ? 11 : 8) << 4) | ((versao === 3 ? 0 : 1) << 2); q[3] = mono ? 0xc0 : 0
    const lado = 4 + (crc ? 2 : 0), canais = mono ? 1 : 2, gr = versao === 3 ? 2 : 1, ini = versao === 3 ? (mono ? 18 : 20) : mono ? 9 : 10, passo = versao === 3 ? 59 : 63
    const poe = (p, n, v) => { for (let k = 0; k < n; k++) if ((v >> (n - 1 - k)) & 1) q[lado + ((p + k) >> 3)] |= 1 << (7 - ((p + k) & 7)) }
    for (let k = 0; k < gr * canais; k++) { poe(ini + k * passo, 12, 700); poe(ini + k * passo + 21, 8, ganhos[Math.floor(t)]) }
    partes.push(q)
  }
  return new Uint8Array(Buffer.concat(partes))
}
const rep = (n, v) => Array(n).fill(v), COM_INTRO = [...rep(40, 150), ...rep(130, 158)], URL_M = 'https://motor.example/trilha.mp3'

function suite(source) {
  const L = createOfflineLoader({ ...(source ? { source } : {}), globals: { AbortSignal, Response, Headers, Uint8Array, fetch: async () => { throw new Error('rede') } } }), M = L('@/' + MOD), le = (g, o) => M.lerNiveisDoMp3(mp3(g, o))
  // a leitura: um valor por segundo, em qualquer formato de MP3, e o degrau de 8 passos (12 dB) no lugar certo
  for (const o of [{}, { mono: true }, { crc: true }, { id3: 40000 }, { lixo: 300 }, { versao: 2 }, { versao: 2, mono: true, crc: true }]) {
    const m = le(COM_INTRO, o); assert.ok(m, JSON.stringify(o)); assert.ok(Math.abs(m.segundos - 170) < 0.1, `${JSON.stringify(o)} ${m.segundos}`); assert.ok(Math.abs(m.niveis[60] - m.niveis[10] - 12.04) < 0.2, JSON.stringify(o)); assert.ok(Math.abs(m.niveis[100] - 158 * 1.505) < 0.1, `${JSON.stringify(o)} nível ${m.niveis[100]}`); assert.ok(Math.abs(m.niveis[39] - m.niveis[0]) < 0.6 && Math.abs(m.niveis[41] - m.niveis[160]) < 0.6)
  }
  for (const ruim of [new Uint8Array(0), new Uint8Array(Buffer.from('<html>not found</html>'.repeat(40))), mp3(rep(3, 150)), new Uint8Array(300000)]) assert.equal(M.lerNiveisDoMp3(ruim), null)
  // o ponto: logo que a música fica inteira, e nunca antes
  const ponto = (g, filme) => M.escolherPonto2712(le(g), filme)
  for (const filme of [15, 30, 60, 90]) { const t = ponto(COM_INTRO, filme); assert.ok(t >= 39 && t <= 42, `${filme}: ${t}`) }
  assert.equal(ponto(rep(170, 158), 15), 0, 'música sem introdução toca do começo')
  { const t = ponto([...rep(30, 150), ...rep(14, 158), ...rep(12, 149), ...rep(114, 158)], 30); assert.ok(t >= 55 && t <= 58, `pula o trecho vazio do meio: ${t}`) }
  { const t = ponto([...rep(30, 150), ...rep(25, 158), ...rep(12, 149), ...rep(103, 158)], 15); assert.ok(t >= 29 && t <= 32, `o filme curto cabe antes do vazio: ${t}`) }
  { const t = ponto([...rep(30, 148), ...rep(12, 164), ...rep(4, 148), ...rep(124, 156)], 15); assert.ok(t >= 44, `um pico alto não esconde o vazio logo depois: ${t}`) }
  { const g = [...rep(25, 150), ...rep(40, 158), ...rep(10, 153), ...rep(40, 158), ...rep(10, 153), ...rep(45, 158)], t = ponto(g, 60), nivel = (i) => g.slice(i, i + 61).reduce((x, y) => x + y, 0) / 61; assert.ok(t > 20 && nivel(t) >= nivel(0) + 2, `sem trecho perfeito, o melhor: ${t}`) }
  assert.equal(ponto(COM_INTRO, 168), null, 'a música não cobre o filme'); assert.equal(ponto(COM_INTRO, 0), null); assert.equal(ponto(COM_INTRO, NaN), null); assert.equal(ponto(rep(25, 158), 10), null)
  for (const filme of [15, 47, 100, 130, 160]) { const t = ponto(COM_INTRO, filme); assert.ok(t === null || t + filme + 1 <= 170, `${filme}: ${t}`) }
  // a montagem: só a trilha muda
  const voz = { type: 'audio', track: 4, time: 0, source: 'https://casa.example/voz.mp3', duration: 13.4 }, trilha = { type: 'audio', track: 8, time: 0, duration: 15, source: URL_M, volume: '14%', loop: true, audio_fade_in: 0.6, audio_fade_out: 1.2 }, pop = { type: 'audio', track: 12, time: 9.8, source: 'https://casa.example/pop.wav' }, mesma = { type: 'audio', track: 12, time: 0, source: URL_M }
  const S = { duration: 15, elements: [{ type: 'video', track: 2, source: 'v' }, voz, trilha, pop, mesma] }, antes = JSON.stringify(S), r = M.entrarNaMusica2712(S, URL_M, { entra: 40, segundos: 170 })
  assert.deepEqual(JSON.parse(JSON.stringify(r.elements)), [S.elements[0], voz, { ...trilha, trim_start: 40, loop: false }, pop, mesma]); assert.equal(JSON.stringify(S), antes, 'mexeu na montagem recebida')
  for (const [u, p, d] of [[URL_M, { entra: null, segundos: 170 }, 15], [URL_M, { entra: 0, segundos: 170 }, 15], ['https://outra.example/m.mp3', { entra: 40, segundos: 170 }, 15], [URL_M, { entra: 40, segundos: 55 }, 15], [URL_M, { entra: 40, segundos: 170 }, 131], [URL_M, { entra: 40, segundos: 170 }, null]]) { const s = { ...S, duration: d }; assert.equal(JSON.stringify(M.entrarNaMusica2712(s, u, p)), JSON.stringify(s), JSON.stringify([u, p, d])) }
  assert.deepEqual([M.musicaNoPontoLigada2712(false), M.musicaNoPontoLigada2712(false, 'internal'), M.musicaNoPontoLigada2712(true, 'internal'), M.musicaNoPontoLigada2712(true, 'off')], [true, false, true, false])
  return M
}
async function rede(M) {
  const resp = (b, i) => async () => new Response(b, i), mede = (buscar, o = {}) => M.medirPonto2712(URL_M, 18, { buscar, ...o })
  { const p = await mede(resp(mp3(COM_INTRO))); assert.equal(p.motivo, 'medido'); assert.ok(p.entra >= 39 && p.entra <= 42); assert.equal(p.segundos, 170) }
  for (const [b, m] of [[resp('x', { status: 404 }), 'demorou_ou_falhou'], [resp('nada de mp3'), 'nao_leu'], [resp(mp3(rep(40, 158))), 'medido'], [resp(mp3(rep(31, 158)).slice(), {}), 'medido'], [async () => { throw new Error('caiu') }, 'demorou_ou_falhou'], [resp(mp3(COM_INTRO), { headers: { 'content-length': '99000000' } }), 'demorou_ou_falhou']]) { const p = await mede(b); assert.equal(p.motivo, m); if (m !== 'medido') assert.equal(p.entra, null) }
  { const antes = Date.now(), p = await mede((_u, { signal }) => new Promise((_ok, nok) => signal.addEventListener('abort', () => nok(new Error('prazo')))), { prazoMs: 120 }); assert.equal(p.motivo, 'demorou_ou_falhou'); assert.ok(Date.now() - antes < 2000, 'passou do prazo') }
}
/** O elemento da trilha é o que o montador de verdade faz, também depois do acabamento do filme de 15 s. */
function montador(M) {
  const L = createOfflineLoader({}), { aplicarF3Faceless15 } = L('@/lib/filmes/faceless15.ts'), els = [{ type: 'video', track: 2, time: 0, duration: 15, source: 'v' }, { type: 'audio', track: 4, time: 0, duration: 13, source: 'voz' }, { type: 'audio', track: 8, time: 0, duration: 15, source: URL_M, volume: '12%', loop: true, audio_fade_in: 1.2, audio_fade_out: 2 }]
  const f3 = aplicarF3Faceless15(els, { total: 15, payoff: 9.8 }, [4, 6, 10]).els, m = M.entrarNaMusica2712({ duration: 15, elements: f3 }, URL_M, { entra: 53, segundos: 173 }).elements.filter((e) => e.track === 8)
  assert.equal(m.length, 1); assert.deepEqual([m[0].trim_start, m[0].loop, m[0].volume, m[0].duration], [53, false, '14%', 15])
}
function rota(t) {
  const uma = (s) => { assert.equal(t.split(s).length, 2, 'uma vez só: ' + s); return t.indexOf(s) }
  const escolhe = uma('musicUrl = await selectMusicForScript({'), mede = uma('medirPonto2712(musicUrl, Math.max(duration, realAudioDuration ?? 0) + 3)'), monta = uma('    source = captionSelection.source\n'), entra = uma('source = entrarNaMusica2712(source, musicUrl, ponto)'), desenho = uma('kidsMusicQuieter(source)'), envia = uma('renderId = await submitCreatomateOnce(source, submissionKey, avisoMontagem())')
  uma('renderId = await submitCreatomateOnce(source,')
  assert.ok(escolhe < mede && mede < monta && monta < entra && entra < desenho && desenho < envia, 'ordem na rota'); uma('if (musicUrl && pontoDaMusica2712 && composeInputs.falaDoMotor !== true) {')
}
const vivo = setInterval(() => {}, 1000) // AbortSignal.timeout não segura o processo
const M = suite(); await rede(M); montador(M); rota(ROTA)

const vivos = [], cai = async (f) => { try { await f(); return false } catch { return true } }
const muda = (de, para) => (rel, x) => { const t = lf(x); if (rel !== MOD) return t; assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return t.replace(de, () => para) }
const C = [["'off' | 'internal' | 'public' = 'public'", null], ['bits(p + 21, 8) * 0.1505', 'bits(p + 20, 8) * 0.1505'], ['(b[i + 1] & 1 ? 0 : 2)', '0'], ['versao === 3 ? (mono ? 18 : 20) : mono ? 9 : 10', 'versao === 3 ? 20 : 10'], ['tamanho = versao === 3 ? 59 : 63', 'tamanho = 59'], ['(versao === 3 ? 1152 : 576) / hz; i += quadro', '1152 / hz; i += quadro'], ["b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 ?", 'false ?'], ['if (inteiros < 5) return null\n', ''], ['lisa[t] >= corpo - 1 && nivel >= corpo - 0.5 && fundo >= corpo - 4', 'true'], ['&& fundo >= corpo - 4) return t', ') return t'], ['if (p > nota) { nota = p; melhor = t }', ''], ['ultimo < 1 || n < 30', 'false'], ['trim_start: entra, loop: false', 'trim_start: entra'], ['e.source === url && ', ''], ['entra + filme + 1 > ponto.segundos', 'false'], ['Number(e.track) === 8', 'true'], ["{ ...e, trim_start: entra", "Object.assign(e, { trim_start: entra, loop: false }) && { ...e, trim_start: entra"], ['opcoes.prazoMs ?? 4000', '2_600'], ["if (!r.ok || Number(r.headers.get('content-length') ?? 0) > 12_000_000)", 'if (false)'], ["  } catch { return fim(null, 'demorou_ou_falhou') }", '  } finally {}'], ["(modo === 'internal' && casa)", "modo === 'internal'"]].filter((c) => c[1] !== null)
for (const [i, [de, para]] of C.entries()) if (!(await cai(async () => { const m = suite(muda(de, para)); await rede(m); montador(m) }))) vivos.push(`${i + 1}: ${de.slice(0, 50)}`)
for (const [de, para] of [['source = entrarNaMusica2712(source, musicUrl, ponto)', 'void ponto'], ['const ponto = await pontoDaMusica2712\n', "const ponto = await pontoDaMusica2712\n source = entrarNaMusica2712(source, musicUrl, ponto)\n"]]) if (!(await cai(() => rota(ROTA.replace(de, () => para))))) vivos.push('rota: ' + de.slice(0, 40))
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
clearInterval(vivo)
console.log(`ok: música no ponto (${C.length + 2} contraprovas reprovadas)`)
