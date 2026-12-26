// VOZ-GEMINI-2212 — a voz dos filmes é a Gemini (o inglês desde 26/12), com a voz de antes de reserva. Rede toda simulada: nada sai para a fal nem para a OpenAI.
import http from 'node:http'
import type { AddressInfo } from 'node:net'

let falhas = 0
const ok = (nome: string, v: unknown, d: unknown = '') => { console.log(`${v ? '✓' : '✗'} ${nome}${v ? '' : ` — ${JSON.stringify(d)}`}`); if (!v) falhas++ }

// A OpenAI de mentira: anota o pedido e devolve um MP3 vazio de fala, com marca própria.
const openai: Array<{ voice: string; speed: number; input: string }> = []
const srv = http.createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { openai.push(JSON.parse(b)); r.setHeader('content-type', 'audio/mpeg'); r.end(Buffer.from('OPENAI')) }) })
await new Promise<void>((k) => srv.listen(0, '127.0.0.1', k))
process.env.OPENAI_API_KEY = 'teste'
process.env.OPENAI_BASE_URL = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1`
process.env.FAL_KEY = 'teste:teste'
for (const k of ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'ELEVENLABS_API_KEY', 'KINEO_ELEVENLABS_ENABLED', 'RESEND_API_KEY']) delete process.env[k]

const TAXA = 24_000
/** Fala = tom de 200 Hz; pausa = silêncio. Depois do som vem um bloco C2PA, como a fal manda. */
function wav(partes: Array<[som: boolean, s: number]>, canais = 1): Buffer {
  const n = partes.reduce((t, [, s]) => t + Math.round(s * TAXA), 0), dados = Buffer.alloc(n * 2 * canais); let i = 0
  for (const [som, s] of partes) for (let k = Math.round(s * TAXA); k > 0; k--, i++) for (let c = 0; c < canais; c++) dados.writeInt16LE(som ? Math.round(9000 * Math.sin((2 * Math.PI * 200 * i) / TAXA)) : 0, (i * canais + c) * 2)
  const cab = Buffer.alloc(44); cab.write('RIFF', 0); cab.write('WAVEfmt ', 8); cab.writeUInt32LE(16, 16); cab.writeUInt16LE(1, 20); cab.writeUInt16LE(canais, 22); cab.writeUInt32LE(TAXA, 24)
  cab.writeUInt32LE(TAXA * 2 * canais, 28); cab.writeUInt16LE(2 * canais, 32); cab.writeUInt16LE(16, 34); cab.write('data', 36); cab.writeUInt32LE(dados.length, 40)
  const c2pa = Buffer.concat([Buffer.from('C2PA'), Buffer.from([0x10, 0x27, 0, 0]), Buffer.alloc(10_000, 0x7f)])
  const tudo = Buffer.concat([cab, dados, c2pa]); tudo.writeUInt32LE(tudo.length - 8, 4); return tudo
}
type Fal = { input: { prompt: string; voice: string; style_instructions: string } }
const fala: Fal['input'][] = []
let audioDaFal = wav([[true, 4]]), modo: 'ok' | 'erro' | 'saldo' | 'trava' = 'ok', atraso = 0
const guardados = new Map<string, Buffer>()
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
const deVerdade = globalThis.fetch
globalThis.fetch = (async (u: RequestInfo | URL, o?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u)
  if (url.startsWith('http://127.0.0.1')) return deVerdade(u, o)
  if (url.includes('banco.teste')) {
    const nome = decodeURIComponent(url.split('?')[0].split('/').pop() ?? ''), metodo = (o?.method ?? (u instanceof Request ? u.method : 'GET')).toUpperCase()
    if (!url.includes('/storage/v1/object/')) return json({})
    if (metodo === 'POST' || metodo === 'PUT') { const corpo = o?.body; guardados.set(nome, corpo instanceof Uint8Array ? Buffer.from(corpo) : Buffer.from(await new Response(corpo as BodyInit).arrayBuffer())); return json({ Key: nome, Id: '1' }) }
    const g = guardados.get(nome); return g ? new Response(metodo === 'HEAD' ? null : new Uint8Array(g)) : json({}, 404)
  }
  if (url.includes('audio.teste')) return new Response(new Uint8Array(audioDaFal))
  if (!url.includes('queue.fal.run')) throw new Error(`rede proibida no teste: ${url}`)
  if ((o?.method ?? 'GET').toUpperCase() === 'POST') {
    fala.push(JSON.parse(String(o?.body)))
    if (atraso) await new Promise((k) => setTimeout(k, atraso))
    if (modo === 'erro') return json({ detail: 'invalid' }, 422)
    if (modo === 'saldo') return json({ detail: 'User is locked. Reason: Exhausted balance.' }, 403)
    return json({ request_id: 'r1', status: 'IN_QUEUE', response_url: 'https://queue.fal.run/r/requests/r1', status_url: 'https://queue.fal.run/r/requests/r1/status', cancel_url: 'https://queue.fal.run/r/requests/r1/cancel' })
  }
  if (url.includes('/status')) return json({ status: modo === 'trava' ? 'IN_PROGRESS' : 'COMPLETED', request_id: 'r1' })
  return json({ audio: { url: 'https://audio.teste/a.wav' } })
}) as typeof fetch

const V = await import('../lib/vozGemini2212'), P = await import('../lib/audioPcm2212'), S = await import('../lib/vozGeminiServidor2212')
const C = await import('../lib/compose'), F = await import('../lib/vozDoFilmeCurto')

// 1. A escolha
ok('fora do inglês usa a Gemini', ['pt', 'es', 'hi', 'ar', 'fr', 'ja'].every((l) => V.usaVozGemini2212(l)))
ok('inglês também', V.usaVozGemini2212('en') && V.usaVozGemini2212('EN'))
ok('sem língua segue na voz de antes', ['', null, undefined, 'xx'].every((l) => !V.usaVozGemini2212(l)))
ok('homem vira Charon; mulher e neutra viram Kore', V.vozGemini2212('onyx') === 'Charon' && V.vozGemini2212('echo') === 'Charon' && V.vozGemini2212('nova') === 'Kore' && V.vozGemini2212('alloy') === 'Kore')
ok('o estilo diz a língua', V.estiloGemini2212('pt').includes('Brazilian Portuguese') && V.estiloGemini2212('hi').includes('Hindi') && V.estiloGemini2212('ar').includes('Modern Standard Arabic'))
ok('ritmo com passo próprio e limites', V.ritmoGemini2212('Charon', 1) === 1.04 && V.ritmoGemini2212('Kore', 1) === 1.1 && V.ritmoGemini2212('Kore', 9) === 1.35 && V.ritmoGemini2212('Charon', NaN) === 1.04)

// 2. O som
const seg = (p: { amostras: Int16Array; taxa: number }) => p.amostras.length / p.taxa
const lido = P.lerWav2212(wav([[true, 2]]))
ok('lê só o som: o bloco C2PA fica de fora', lido.taxa === TAXA && Math.abs(seg(lido) - 2) < 0.001, seg(lido))
ok('estéreo vira um canal só', Math.abs(seg(P.lerWav2212(wav([[true, 1]], 2))) - 1) < 0.001)
ok('arquivo que não é WAV é recusado', (() => { try { P.lerWav2212(Buffer.alloc(100)); return false } catch { return true } })())
const seco = P.enxugarPausas2212(P.lerWav2212(wav([[false, 1], [true, 1], [false, 2], [true, 1], [false, 0.3], [true, 1], [false, 3]])))
ok('pausa longa vira 0,5 s, a curta fica, a fala fica inteira', Math.abs(seg(seco) - (0.1 + 1 + 0.5 + 1 + 0.3 + 1 + 0.06 + 0.12)) < 0.06, seg(seco))
const energia = (a: Int16Array) => a.reduce((s, x) => s + (Math.abs(x) > 300 ? 1 : 0), 0) / TAXA
ok('nenhum pedaço de fala é cortado', Math.abs(energia(seco.amostras) - energia(P.lerWav2212(wav([[true, 3]])).amostras)) < 0.02)
ok('áudio mudo volta vazio', P.enxugarPausas2212(P.lerWav2212(wav([[false, 2]]))).amostras.length === 0)
const tom = (a: Int16Array) => { let c = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < 0 && a[i] >= 0) c++; return c / (a.length / TAXA) }
for (const r of [0.85, 1.1, 1.3]) { const x = P.mudarRitmo2212(lido, r); ok(`ritmo ${r}: duração certa e o mesmo tom`, Math.abs(seg(x) - 2 / r) < 0.01 && Math.abs(tom(x.amostras) - 200) < 4, [seg(x), tom(x.amostras)]) }
const mp3 = await P.gravarMp32212(lido)
ok('o MP3 tem a duração que a casa mede', Math.abs(C.estimateMp3DurationSeconds(mp3) - 2) < 0.12, C.estimateMp3DurationSeconds(mp3))

// 3. A narração do filme
const PT = 'O farol apagou numa noite de tempestade, e ninguém na vila soube explicar por quê.'
const zera = () => { S.esquecerTomadas2212(); fala.length = 0; openai.length = 0; modo = 'ok'; atraso = 0; audioDaFal = wav([[true, 4]]) }
zera()
const a = await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')
ok('português sai na Gemini, sem chamar a OpenAI', fala.length === 1 && openai.length === 0 && C.estimateMp3DurationSeconds(a) > 3, [fala.length, openai.length])
ok('o pedido leva só texto, voz e estilo', Object.keys(fala[0] ?? {}).sort().join() === 'prompt,style_instructions,voice' && fala[0].prompt === PT, fala[0])
const rapido = await C.generateTTS(PT, 1.2, 'mystery', 'cinematic', 'pt')
ok('outra velocidade reaproveita a gravação e fica mais curta', fala.length === 1 && C.estimateMp3DurationSeconds(rapido) < C.estimateMp3DurationSeconds(a) - 0.3, fala.length)
await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt', null, { novaTomada: true })
ok('pedir nova tomada grava de novo', fala.length === 2)
modo = 'erro'
ok('nova tomada que falha cai na voz de antes', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt', null, { novaTomada: true })).toString() === 'OPENAI')
ok('e a tomada boa de antes continua guardada', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() !== 'OPENAI' && fala.length === 3, fala.length)
zera(); await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt', 'female'); await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt', 'male')
ok('o gênero pedido manda na voz', fala.map((f) => f.voice).join() === 'Kore,Charon', fala.map((f) => f.voice))
zera(); await C.generateTTS('The lighthouse went dark on a stormy night.', 1, 'mystery', 'cinematic', 'en')
ok('inglês sai na Gemini, em homem, com o estilo em inglês', fala.length === 1 && openai.length === 0 && fala[0].voice === 'Charon', fala)
zera(); modo = 'erro'; ok('inglês com a Gemini fora do ar: a voz de antes', (await C.generateTTS('The lighthouse went dark on a stormy night again.', 1, 'mystery', 'cinematic', 'en')).toString() === 'OPENAI' && openai.length === 1)
zera(); atraso = 150
await Promise.all([C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt'), C.generateTTS(PT, 1.1, 'mystery', 'cinematic', 'pt')])
ok('dois pedidos juntos pagam uma gravação só', fala.length === 1, fala.length)
zera(); atraso = 400
ok('passou do prazo de quem chama: voz de antes', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt', null, { prazoMs: 60 })).toString() === 'OPENAI')
ok('a gravação em curso serve ao pedido seguinte', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() !== 'OPENAI' && fala.length === 1, fala.length)
for (const m of ['erro', 'saldo'] as const) {
  zera(); modo = m
  ok(`fal com ${m}: o filme sai com a voz de antes`, (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() === 'OPENAI' && openai.length === 1)
  const n = fala.length; await C.generateTTS(PT, 1.1, 'mystery', 'cinematic', 'pt')
  ok(`fal com ${m}: a falha recente não insiste`, fala.length === n && openai.length === 2, [n, fala.length])
}
zera(); audioDaFal = wav([[false, 3]])
ok('áudio mudo da fal: voz de antes', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() === 'OPENAI')
zera(); audioDaFal = wav([[true, 0.7]])
ok('fala cortada pela fal: voz de antes', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() === 'OPENAI')
zera(); delete process.env.FAL_KEY
ok('sem chave da fal: voz de antes', (await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt')).toString() === 'OPENAI' && fala.length === 0)
process.env.FAL_KEY = 'teste:teste'
zera(); await C.generateTTS('Ela riu <laugh> e saiu da sala.', 1, 'mystery', 'cinematic', 'pt')
ok('comando de som no texto do cliente não vai ao modelo', fala.length === 1 && !/[<>]/.test(fala[0].prompt), fala[0])

// 4. A chave guardada e a régua
const id = (l: 'pt' | 'es' | 'en', g?: 'male' | 'female') => C.resolveTtsVoiceIdentity(PT, 1, 'mystery', 'cinematic', l, 'tts-1-hd', g)
ok('a chave separa língua, gênero e a voz de antes', new Set([id('pt', 'male').voice, id('pt', 'female').voice, id('es', 'male').voice, id('en').voice]).size === 4)
ok('fora do inglês a persona não entra na velocidade', id('pt').speed === 1 && C.velocidadeDaPersonaNaTts1112(PT, 'mystery', 'cinematic', 'pt') === 1)
const curto = (l: 'pt' | 'en') => F.vozDoFilmeCurto({ engine: 'cinematic_ai', seconds: 15, narration: 'Artificial intelligence will change everything in science.', vertical: 'ai', language: l })
ok('no filme de 15 s o limite da OpenAI não freia a Gemini', curto('pt')?.speedFactor === 1, curto('pt'))

// 5. A voz de antes nunca é guardada com o nome da Gemini
const K = await import('../lib/kling4TrialScript')
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://banco.teste'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'teste'
const dizer = async (chave: string) => { const b = await C.generateTTS(PT, 1, 'mystery', 'cinematic', 'pt'); await C.storeCachedVoiceover(chave, b, [], 14.2); return b }
zera(); await dizer('boa')
ok('a voz Gemini é guardada na chave dela', guardados.has('boa.mp3') && (await C.lookupCachedVoiceover('boa'))?.audioDuration === 14.2, [...guardados.keys()])
zera(); modo = 'erro'; await dizer('caiu')
ok('a voz de antes vai para a chave da reserva', !guardados.has('caiu.mp3') && guardados.get('caiu-reserva.mp3')?.toString() === 'OPENAI' && (await C.lookupCachedVoiceover('caiu')) === null, [...guardados.keys()])
const medir = (language: 'pt' | 'en', tem: string) => K.medirFalaDoKling4Trial({ voiceoverScript: PT, verbatim: true, scriptSpeed: 1, voz: F.vozDoFilmeCurto({ engine: 'cinematic_ai', seconds: 15, narration: PT, vertical: 'mystery', language }), language, quality: 'cinematic_ai' },
  { aquecivel: () => ({ chave: 'x', produzir: async () => true }), lookup: async (c) => (c === tem ? { audioDuration: 14.2 } : null) })
ok('a medição do filme grátis aceita a reserva: o filme não é cancelado', (await medir('pt', 'x-reserva')).reason === 'fits' && (await medir('pt', 'x')).reason === 'fits', await medir('pt', 'x-reserva'))
ok('a medida diz quando foi a voz de antes', (await medir('en', 'x-reserva')).reserva === true && (await medir('en', 'x')).reserva === undefined && (await medir('pt', 'x-reserva')).reserva === true)
{ const EN = 'The lighthouse went dark and the keeper never came home that winter.', pedido = (f: () => Promise<void>) => new Promise<void>((bom, ruim) => setImmediate(() => f().then(bom, ruim))) // cada pedido nasce no próprio contexto, como no servidor
  zera(); let uma = Buffer.alloc(0), outra = Buffer.alloc(0)
  await Promise.all([
    pedido(async () => { C.prenderNaReserva2612(); uma = await C.generateTTS(EN, 1, 'mystery', 'cinematic', 'en'); outra = await C.generateTTS(EN, 1.08, 'mystery', 'cinematic', 'en', null, { novaTomada: true }) }),
    pedido(async () => { await new Promise((r) => setTimeout(r, 5)); await C.generateTTS(EN, 1.08, 'mystery', 'cinematic', 'en') }),
  ])
  ok('pedido medido na voz de antes: nenhuma regravação dele troca de voz', uma.toString() === 'OPENAI' && outra.toString() === 'OPENAI' && openai.length === 2, openai.length)
  ok('outro pedido, com o mesmo texto e ao mesmo tempo, segue na Gemini', fala.length === 1, fala.length)
  await C.storeCachedVoiceover('presa-reserva', uma, [], 14); ok('e o sufixo da reserva é um só', guardados.has('presa-reserva.mp3') && !guardados.has('presa-reserva-reserva.mp3'), [...guardados.keys()]) }
{ const A = await import('../lib/audioNoCliqueServer'), base = { script: PT, speed: 1, vertical: 'mystery', language: 'en' as const, quality: 'cinematic_ai' }
  const solta = A.vozClassicaAquecivel(base), presa = A.vozClassicaAquecivel({ ...base, reserva: true })
  zera(); await presa!.produzir(); ok('a segunda medida do pedido grava na voz de antes e guarda na chave dela', presa!.chave === solta!.chave + '-reserva' && fala.length === 0 && openai.length === 1, { chave: presa!.chave, fala: fala.length, openai: openai.length })
  const pedidos: unknown[] = [], r = await K.medirFalaDoKling4Trial({ voiceoverScript: PT, verbatim: true, scriptSpeed: 1, voz: F.vozDoFilmeCurto({ engine: 'cinematic_ai', seconds: 15, narration: PT, vertical: 'mystery', language: 'en' }), language: 'en', quality: 'cinematic_ai', reserva: true },
    { aquecivel: (a) => { pedidos.push(a.reserva); return { chave: 'x-reserva', produzir: async () => true } }, lookup: async (c) => (c === 'x' ? { audioDuration: 17 } : c === 'x-reserva' ? { audioDuration: 14 } : null) })
  const EN2 = 'The lighthouse went dark and nobody saw the keeper again.', dela = A.vozClassicaAquecivel({ script: EN2, speed: 1, vertical: undefined, language: 'en', quality: 'cinematic_ai', genero: 'female' })!.chave
  const tmt = (await import('../lib/narration/elevenlabs')).ttsModelForTier
  const id2 = C.resolveTtsVoiceIdentity(EN2, 1, undefined, 'cinematic', 'en', tmt('cinematic'), 'female')
  ok('narradora pedida: a medida e a montagem procuram a mesma voz', id2.voice === 'gemini38:Kore:en:v1:nova@1' && dela === C.computeVoiceoverCacheKey({ script: EN2, voice: id2.voice, speed: id2.speed, model: tmt('cinematic') + '|engine=' + C.VOICEOVER_ENGINE_VERSION }), id2)
  const dona = (v: string | undefined) => C.resolveTtsVoiceIdentity('The lighthouse stands on the rocks above the bay.', 1, v, 'cinematic', 'en', tmt('cinematic')).voice
  ok('mesmo texto, velocidades diferentes da voz de antes: cada um com a sua chave', dona(undefined) === 'gemini38:Charon:en:v1:onyx@1' && dona('mystery') === 'gemini38:Charon:en:v1:onyx@0.92', [dona(undefined), dona('mystery')])
  let genero: unknown = 'nada'; await K.medirFalaDoKling4Trial({ voiceoverScript: PT, verbatim: true, scriptSpeed: 1, voz: F.vozDoFilmeCurto({ engine: 'cinematic_ai', seconds: 15, narration: PT, vertical: 'mystery', language: 'en' }), language: 'en', quality: 'cinematic_ai', genero: 'female' }, { aquecivel: (a) => { genero = a.genero; return null }, lookup: async () => null })
  ok('e a medida leva o gênero até a voz', genero === 'female', genero)
  ok('e a medida continua dizendo de quem é a voz', r.seconds === 14 && r.cabe && r.reserva === true && pedidos.join() === 'true', { r, pedidos }) }
ok('no inglês também', (await medir('en', 'x-reserva')).reason === 'fits' && (await medir('en', 'x')).reason === 'fits', await medir('en', 'x-reserva'))
zera(); await dizer('caiu')
ok('a Gemini voltou: o mesmo roteiro ganha a voz dela', guardados.has('caiu.mp3') && guardados.get('caiu.mp3')?.toString() !== 'OPENAI')

srv.close()
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO VERDE')
process.exit(falhas ? 1 : 0)
