// KINEO-ORDEM-DO-FIM-2612 — guardião offline: em blocos, a voz maior que a imagem nunca é cortada; cede a imagem, depois a voz, depois o fim em câmera lenta. Montador real (lib/compose.ts). Zero rede.
//   A · os filmes medidos.  B · a conta da voz.  C · voz que não acelera (áudio da pessoa).  D · quem não muda.  R · a rota.  M · contraprovas. Rodar: node scripts/test-ordem-do-fim-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/ordemDoFim2612.ts', LENTA = 'lib/cinematic/fimInteiroImagemLenta2412.ts', COMPOSE = 'lib/compose.ts', ROTA = 'app/api/compose/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n').replace(/((?:FOLGA_NO_FIM|ORDEM_DO_FIM|BLOCO_PERDIDO|FIM_DA_VOZ)_2612: Modo\w+ = )'casa'/, "$1'public'") /* aqui se prova a peça ligada; quem prova o modo casa é test-fim-casa-2612 */, muda = (rel, de, para) => ({ rel, de, para }), puro = (x) => JSON.parse(JSON.stringify(x))
const troca = (t, m) => { assert.equal(t.split(m.de).length, 2, 'alvo único: ' + m.de); return t.replace(m.de, () => m.para) }
const carrega = (alvo, m) => createOfflineLoader({ source: (rel, texto) => (m && rel === m.rel ? troca(lf(texto), m) : lf(texto)) })(alvo)
const filme = (clips, voz) => { const n = Math.round(voz * 2.8), w = Array.from({ length: n }, (_, k) => ({ word: `w${k}`, start: +((k * voz) / n).toFixed(3), end: +(((k + 0.9) * voz) / n).toFixed(3) })); return { clipUrls: clips.map((_, i) => `https://cdn.example/b${i}.mp4`), clipSeconds: clips, clipSpeech: { narrationWords: w.map((x) => x.word), wordStarts: clips.map((_, i) => Math.round((i * n) / clips.length)) }, whisperWords: w, voiceoverUrl: 'https://cdn.example/v.mp3', voiceoverScript: 'x', sceneCaptions: clips.map(() => 'x'), duration: clips.reduce((a, b) => a + b, 0), aspect: '9:16', quality: 'cinematic_ai', realAudioDuration: voz, kling4TrialEngine: null, omniMultiBloco: true } }
const video = (s) => s.elements.filter((e) => e.type === 'video' && e.track === 2), v = (e) => (e.speed ? Number.parseFloat(e.speed) / 100 : 1)
// [blocos, voz que chegou] — medidas de filmes de clientes, 10 a 23/12; oito acabavam no meio da fala
const REAIS = [[[12, 12, 11], 37.104], [[12, 12, 11], 36.72], [[12, 12, 11], 50.952], [[15, 15, 15], 66.72], [[15, 15, 15], 64.08], [[15, 15, 15, 15], 73.656], [[15, 15, 15, 15], 79.512], [[15, 15], 39.36], [[15, 15, 15], 61.632], [[15, 15], 30.264]]

function inteiro(C, clips, voz, nome) {
  const s = C.buildCreatomateSource(filme(clips, voz)), cl = video(s), fim = Math.max(...cl.map((e) => e.time + e.duration)), a = s.elements.find((e) => e.type === 'audio' && e.track === 4)
  assert.ok(s.duration >= voz + 0.5 - 0.002, `${nome}: a voz inteira e meio segundo (${s.duration} para ${voz})`); assert.ok(s.duration <= voz + 0.75, nome + ': sem rabo'); assert.equal(a.duration, voz); assert.equal(a.speed, undefined)
  assert.ok(fim >= s.duration - 0.001 && cl.every((e, i) => i === 0 || (e.time > cl[i - 1].time && e.time <= cl[i - 1].time + cl[i - 1].duration + 0.001)), nome + ': imagem sem buraco')
  for (const e of cl) { const k = clips[+/b(\d)/.exec(e.source)[1]]; assert.ok(e.trim_start + e.duration * v(e) <= k + 0.05, `${nome}: nenhum quadro além do arquivo (${e.trim_start + e.duration * v(e)} de ${k})`); assert.ok(v(e) >= 0.5, nome) }
  assert.deepEqual([...new Set(cl.map((e) => e.source))], puro(clips.map((_, i) => `https://cdn.example/b${i}.mp4`)), nome + ': cada bloco na ordem, nenhum volta')
  // o zoom: cada bloco vai num sentido só; na emenda a segunda peça começa na escala em que a primeira está
  const esc = (e) => { const a2 = e.animations.find((x) => x.type === 'scale'); return [parseFloat(a2.start_scale), parseFloat(a2.end_scale), a2.easing] }
  clips.forEach((_, b) => { const ps = cl.filter((e) => e.source.endsWith(`b${b}.mp4`)), sobe = b % 2 === 0; assert.equal(esc(ps[0])[0], sobe ? 100 : 108, nome); assert.equal(esc(ps.at(-1))[1], sobe ? 108 : 100, nome); if (ps.length === 2) { const [x, y] = ps.map(esc), na = x[0] + ((x[1] - x[0]) * (ps[1].time - ps[0].time)) / ps[0].duration; assert.ok(Math.abs(y[0] - na) < 0.03, `${nome}: salto de escala na emenda (${na} para ${y[0]})`); assert.ok(sobe ? y[1] > y[0] : y[1] < y[0], nome + ': o zoom não volta'); assert.equal(x[2], 'linear'); assert.equal(y[2], 'linear') } })
  // a emenda dentro do bloco continua do mesmo quadro
  cl.forEach((e, i) => { const p = cl[i - 1]; if (p && p.source === e.source) assert.ok(Math.abs(e.trim_start - (p.trim_start + (e.time - p.time) * v(p))) < 0.01, nome + ': a câmera lenta segue do quadro certo') })
  return { s, cl }
}
const ts = createRequire(import.meta.url)('typescript'), REGUA = 'lib/cinematic/reguaMultiBloco0912.ts'
/** Roda as linhas da própria rota: do corretivo antigo até o fim da aceleração, com uma voz simulada. `rende(v)` = quanto a voz mede na velocidade v. */
async function rota(m, { ingles = true, escolhida, voz, blocos, duration, rende, cache = null, verbatim = false, pronta2912 = false }) {
  let t = lf(fs.readFileSync(ROTA, 'utf8')); if (m && m.rel === ROTA) t = troca(t, m)
  const a = t.indexOf('    let velocidadeDoAudio0912 = explicitSpeed ?? 1.0'), i = t.indexOf('    let realAudioDuration = cachedVoiceover', a), c = t.indexOf('    const scaledWordCount = scaledScript', i), z = t.indexOf('      // ═══ KINEO-VOZ-LENTA-1112 [CEO 11/12 17:16]', c); assert.ok(a > 0 && i > a && c > i && z > c, 'a rota mudou de lugar')
  const corpo = t.slice(a, i) + '    let realAudioDuration = cachedVoiceover ? cachedVoiceover.audioDuration : estimateMp3DurationSeconds(audioBuffer)\n' + t.slice(c, z) + '    }\n    return { voz: realAudioDuration, velocidade: velocidadeDoAudio0912, cache: cachedVoiceover }'
  const O = carrega(MOD, m), G = carrega(REGUA, m), pedidas = [], eventos = []
  const escopo = { ...O, imagemUtilDoMultiBloco0912: G.imagemUtilDoMultiBloco0912, blocosDe0912: G.blocosDe0912, aceleracaoDaVozNoMultiBloco0912: G.aceleracaoDaVozNoMultiBloco0912, explicitSpeed: escolhida, estimateMp3DurationSeconds: (b) => b.s, scaledScript: 'one two three', composeRate: { family: 'classic', wordsPerSecond: 0 }, predictTtsSecondsFromWords: () => 0, duration, DURATION_TOLERANCE_SECONDS: 4, discardedVoiceCache: false, portuguesePilot: false, avatarMode: false, hasUserVoice: false, claimVerbatim: verbatim, VOZ_PISO_EFETIVO: 0.85, personaDaTts1112: 1, vertical: 'x', narrationTier: 'x', language: 'en', generoDoNarrador: null, multiBlocoNaMontagem0912: ingles, emBlocos2612: true, blocosDoClaim0912: blocos, authenticatedUserId: 'u', generateTTS: async (_s, v2) => { pedidas.push(+v2.toFixed(3)); return { length: 1, s: +rende(v2).toFixed(3) } }, writeServerEvent: async (e) => { eventos.push(e); return true }, console: { log() {}, warn() {} } }
  const js = ts.transpileModule('async function f(cachedVoiceover: any, audioBuffer: any) {\n' + corpo + '\n}\nreturn f', { compilerOptions: { target: 'es2022' } }).outputText
  Object.assign(escopo, { pronta2912, acelerarPronta2912: carrega('lib/create/ritmoNarracao2912.ts', m).acelerarPronta2912 })
  const f = new Function(...Object.keys(escopo), js)(...Object.values(escopo))
  return { ...(await f(cache ? { audioDuration: voz } : null, { length: 1, s: voz })), pedidas, eventos }
}
async function provarRota(m) {
  const b35 = [12, 12, 11], C = carrega(COMPOSE, m)
  for (const pronta2912 of [false, true]) {
    const r = await rota(m, { voz: 49.12, blocos: [15,15,15], duration: 45, rende: x => 49.12 / x, verbatim: true, pronta2912, cache: true })
    assert.deepEqual(r.pedidas, pronta2912 ? [1.092] : [])
    assert.equal(r.voz <= 45, pronta2912)
  }
  // 42 s em 35 s de blocos: a imagem a 80 % cobre; nem o corretivo antigo nem a regra nova mexem na voz
  for (const [verbatim, ingles] of [[false, true], [true, true], [false, false], [true, false]]) { const r = await rota(m, { ingles, voz: 42, blocos: b35, duration: 35, rende: (x) => 42 / x, verbatim }); assert.deepEqual(r.pedidas, [], 'a imagem cede antes da voz'); assert.equal(r.voz, 42); inteiro(C, b35, r.voz, 'rota, 42 s') }
  // 50 s: pede 1,15, mede 47 (encurtou menos que o pedido) e acelera mais uma vez, sempre sobre a velocidade original
  { const r = await rota(m, { voz: 50, blocos: b35, duration: 35, rende: (x) => (x < 1.17 ? 47 : 50 / x), cache: true }); assert.equal(r.pedidas.length, 2); assert.equal(r.pedidas[0], 1.15); assert.ok(r.pedidas[1] > 1.15 && r.pedidas[1] <= 1.25); assert.equal(r.velocidade.toFixed(3), r.pedidas[1].toFixed(3)); assert.equal(r.cache, null); assert.equal(r.eventos.length, 1); assert.equal(r.eventos[0].metadata.fator, r.pedidas[1]); assert.equal(r.eventos[0].metadata.voz_depois, r.voz)
    const { cl } = inteiro(C, b35, r.voz, 'rota, 50 s'); assert.ok(cl.filter((e) => e.speed === '50%').reduce((t, e) => t + e.duration * 0.375, 0) <= 2.75) }
  // encurtou como se pediu: uma volta só; a segunda pior que a primeira: fica a primeira; no teto: para
  { const r = await rota(m, { voz: 50, blocos: b35, duration: 35, rende: (x) => 50 / x }); assert.deepEqual(r.pedidas, [1.15]) }
  { const r = await rota(m, { voz: 50, blocos: b35, duration: 35, rende: (x) => (x < 1.17 ? 47 : 49) }); assert.equal(r.voz, 47); assert.equal(r.velocidade, 1.15); assert.equal(r.eventos[0].metadata.fator, 1.15); inteiro(C, b35, 47, 'a segunda não serviu') }
  { const r = await rota(m, { voz: 70, blocos: b35, duration: 35, rende: (x) => 70 / x }); assert.deepEqual(r.pedidas, [1.25]); inteiro(C, b35, r.voz, 'no teto da voz') }
  // a velocidade que a pessoa escolheu é a base: os fatores são os mesmos a 0,8 e a 1,1
  for (const b of [0.8, 1.1]) { const r = await rota(m, { escolhida: b, voz: 50, blocos: b35, duration: 35, rende: (x) => (x / b < 1.17 ? 47 : (50 * b) / x) }); assert.deepEqual(r.pedidas.map((x) => Math.round((x / b) * 100) / 100), [1.15, Math.round(r.eventos[0].metadata.fator * 100) / 100]); assert.ok(r.velocidade / b <= 1.2501) }
  { const r = await rota(m, { ingles: false, voz: 50, blocos: b35, duration: 35, rende: (x) => 50 / x }); assert.deepEqual(r.pedidas, [1.15], 'em outra língua, a mesma ordem') }
  // a regravação da voz embolada, pelas linhas da rota: em blocos cabe na imagem a 80 % e nunca passa de 1,25 da velocidade normal
  { let t = lf(fs.readFileSync(ROTA, 'utf8')); if (m && m.rel === ROTA) t = troca(t, m); const O = carrega(MOD, m), G = carrega(REGUA, m), linha = (de, ate) => { const i = t.indexOf(de); assert.ok(i > 0, de); return t.slice(i + de.length, t.indexOf(ate, i)) }
    const teto = linha('          tetoSegundos: ', ',\n          gravar:'), vel = linha('const audio = await generateTTS(scaledScript, ', ', vertical, narrationTier, language, generoDoNarrador, { novaTomada: ritmo === 1'), calc = (e, x) => new Function(...Object.keys(x), 'return (' + e + ')')(...Object.values(x))
    const base = { ...O, blocosDe0912: G.blocosDe0912, imagemUtilDoMultiBloco0912: G.imagemUtilDoMultiBloco0912, duration: 35, quality: 'x', duracaoDoFilmeAssinada: () => 35, cinematicBirthClaim: null, blocosDoClaim0912: b35, multiBlocoNaMontagem0912: false }
    assert.ok(Math.abs(calc(teto, { ...base, emBlocos2612: true }) - 42.695) < 0.01); assert.equal(calc(teto, { ...base, emBlocos2612: false }), 35)
    for (const b of [0.8, 1, 1.1]) { const v2 = (atual, ritmo) => +(calc(vel, { ...O, emBlocos2612: true, velocidadeBase2612: b, velocidadeDoAudio0912: atual, ritmo }) / b).toFixed(3); assert.equal(v2(b * 1.15, 1.15), 1.25, `base ${b}: a regravação para em 1,25 da base`); assert.equal(v2(b, 1.1), 1.1) }
    assert.equal(calc(vel, { ...O, emBlocos2612: false, velocidadeBase2612: 1, velocidadeDoAudio0912: 1.2, ritmo: 1.15 }).toFixed(2), '1.38') }
  // voz curta: o corretivo antigo continua valendo
  { const r = await rota(m, { voz: 28, blocos: b35, duration: 35, rende: (x) => 28 / x }); assert.deepEqual(r.pedidas, [0.85]) }
}
function provar(m) {
  const C = carrega(COMPOSE, m), O = carrega(MOD, m), L = carrega(LENTA, m)
  for (const [clips, voz] of REAIS) {
    const a = O.aceleracaoNaOrdem2612({ vozSegundos: voz, blocos: clips }), nova = +(voz / a.fator).toFixed(3); assert.ok(a.fator <= 1.25 && a.precisa === a.fator > 1)
    const { cl } = inteiro(C, clips, nova, `${clips.length} blocos, ${voz}`), lenta = cl.filter((e) => e.speed === '50%').reduce((t, e) => t + e.duration * 0.375, 0) // o que a câmera lenta ganha sobre 80 %
    assert.ok(cl.filter((e) => e.speed !== '50%').every((e) => v(e) >= 0.79), 'imagem até 80 %'); assert.ok(lenta <= 2.75 || a.fator === 1.25, `câmera lenta até 2,5 s (${lenta})`); assert.ok(cl.every((e) => e.duration > 0.5), 'nenhuma migalha')
    if (a.fator > 1.15) assert.ok(lenta > 2, 'acima de 1,15 só quando a câmera lenta já foi toda usada')
  }
  // B — a imagem cede antes da voz
  const f = (voz, blocos = [15, 15, 15]) => O.aceleracaoNaOrdem2612({ vozSegundos: voz, blocos }).fator
  assert.equal(f(44), 1); assert.equal(f(53.4), 1, 'a 80 % cabe: a voz não muda'); assert.ok(f(58) > 1 && f(58) < 1.1); assert.equal(f(64.08), 1.15); assert.ok(f(68) > 1.15 && f(68) < 1.25); assert.equal(f(90), 1.25); assert.equal(O.aceleracaoNaOrdem2612({ vozSegundos: 90, blocos: [15, 15, 15] }).cobreTudo, false)
  for (const b of [null, [], [15, NaN], [0]]) assert.equal(O.aceleracaoNaOrdem2612({ vozSegundos: 60, blocos: b }), null); assert.equal(O.aceleracaoNaOrdem2612({ vozSegundos: 0, blocos: [15] }), null)
  // C — a voz que não pode acelerar ainda sai inteira, até o dobro da imagem
  inteiro(C, [15, 15], 45, 'áudio da pessoa'); inteiro(C, [15, 15, 15], 60, 'sem acelerar'); inteiro(C, [15, 15], 58, 'perto do dobro')
  // D — quem cabe não muda; desligada, o de antes
  const off = carrega(COMPOSE, muda(MOD, "ORDEM_DO_FIM_2612: ModoOrdemDoFim2612 = 'public'", "ORDEM_DO_FIM_2612: ModoOrdemDoFim2612 = 'off'"))
  for (const [clips, voz] of [[[15, 15], 27], [[12, 12, 11], 34], [[12, 12, 11], 36.72], [[15, 15, 15], 53.424]]) assert.deepEqual(puro(C.buildCreatomateSource(filme(clips, voz))), puro(off.buildCreatomateSource(filme(clips, voz))), 'cabe em 80 %: igual')
  assert.ok(off.buildCreatomateSource(filme([15, 15, 15], 64.08)).duration < 64, 'desligada, corta como antes')
  const s = C.buildCreatomateSource(filme([15, 15, 15], 57.666)); assert.ok(L.segundosEmCameraLenta2612(s) > 3); assert.equal(L.segundosEmCameraLenta2612(C.buildCreatomateSource(filme([15, 15], 27))), 0); assert.equal(L.segundosEmCameraLenta2612(null), 0)
}
// 41-B · a mesma tomada já ajustada guia os cortes e chega à montagem pelo cache.
const vozLonga = createOfflineLoader({ globals: { setTimeout, clearTimeout } })('@/lib/vozDoFilmeLongo2612')
const blocos = [15, 15, 15], texto = Array.from({ length: 140 }, (_, i) => 'word' + i).join(' ')
for (const pronta2912 of [true, false]) {
  const feitas = [], gravada = vozLonga.abrirVozDoLongo2612({
    ligada: true, verbatim: true, velocidadeDoRoteiro: 1, vertical: 'mystery', lingua: 'en',
    qualidade: 'cinematic_ai', alvoSegundos: 45, pronta2912, casa: false,
  }, {
    persona: () => 1,
    aquecivel: a => ({ chave: String(a.speed), produzir: async () => { feitas.push(a.speed); return true } }),
    lookup: async k => {
      const audioDuration = 49.1 / Number(k)
      return { audioDuration, words: texto.split(' ').map((word, i) => ({ word, start: i * audioDuration / 140, end: (i + .9) * audioDuration / 140 })) }
    },
  })
  const medida = await gravada.esperar(texto)
  assert.equal(gravada.relato().estado, 'medida')
  const speed = gravada.assinada().speed
  assert.deepEqual(feitas, pronta2912 ? [1, 1.092] : [1])
  assert.equal(speed, pronta2912 ? 1.092 : undefined)
  assert.equal(medida.palavras[70].start, medida.segundos / 2)
  assert.ok(Number.isFinite(medida.naImagem(blocos)))
  const fim = await rota(null, { voz: medida.segundos, escolhida: speed, blocos, duration: 45, rende: x => 49.1 / x, cache: true, pronta2912, verbatim: true })
  assert.deepEqual(fim.pedidas, [])
  assert.equal(fim.cache.audioDuration, medida.segundos)
}
const curta = { segundos: 19.9, alvoSegundos: 30, lingua: 'en', velocidade: .88, persona: 1 }
assert.equal(vozLonga.ritmoNaMontagem2612({ ...curta, pronta2912: true }, [15, 15]), 1)
assert.notEqual(vozLonga.ritmoNaMontagem2612(curta, [15, 15]), 1)
assert.match(fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'), /abrirVozDoLongo2612\(\{[^]*?verbatim, pronta2912, velocidadeDoRoteiro: parsedScript.speed/)
console.log('41-B · cortes e montagem na mesma velocidade com a tomada ajustada em cache.')
provar(); await provarRota()
const r = lf(fs.readFileSync(ROTA, 'utf8'))
assert.ok(r.includes("const emBlocos2612 = vale2612(ORDEM_DO_FIM_2612, casa2612) && composeRate.family === 'classic' && claimEhMultiBloco0912(cinematicBirthClaim?.response)"), 'quem diz que é em blocos é o registro assinado')
for (const t of ['const acel0912 = ordem2612 ?? aceleracaoDaVozNoMultiBloco0912({', 'tail_slow_seconds: segundosEmCameraLenta2612(source)']) assert.equal(r.split(t).length, 2, t)
const MUTANTES = [
  muda(MOD, "ORDEM_DO_FIM_2612: ModoOrdemDoFim2612 = 'public'", "ORDEM_DO_FIM_2612: ModoOrdemDoFim2612 = 'off'"), muda(MOD, 'VOZ_CONFORTO_2612 = 1.15', 'VOZ_CONFORTO_2612 = 1.25'), muda(MOD, 'IMAGEM_MIN_2612 = 0.8', 'IMAGEM_MIN_2612 = 0.95'), muda(MOD, 'CAUDA_LENTA_MAX_2612 = 2.5', 'CAUDA_LENTA_MAX_2612 = 8'), muda(MOD, 'Math.max(VOZ_CONFORTO_2612, comCauda)', 'so'),
  muda(MOD, 'trimStart: r3(t.trimStart + normal * velocidade)', 'trimStart: r3(t.trimStart + normal)'), muda(MOD, '(t.duration * velocidade - resta) / (velocidade - VELOCIDADE_DA_CAUDA_2612)', '(t.duration * velocidade - resta)'),
  muda(MOD, 'aproxima ? 100 + x : 108 - x', 'aproxima ? 108 - x : 100 + x'), muda(MOD, 'return [em(p.time), em(p.time + p.duration)]', 'return aproxima ? [100, 108] : [108, 100]'), muda(COMPOSE, "easing: trecho.escalas ? 'linear' : 'ease-out'", "easing: 'ease-out'"),
  muda(LENTA, 'deUmaVez >= VELOCIDADE_MINIMA_2412 - 0.01 || ', ''), muda(LENTA, ' || alvo - cobre > maximo) {', ') {'), muda(LENTA, 'args.caudaLenta === true && cobre < alvo', 'false'), muda(COMPOSE, "const arquivos2612 = clipSeconds", 'const arquivos2612 = null as number[] | null'),
]
const vivos = []
MUTANTES.push(muda(ROTA, '!(emBlocos2612 && realAudioDuration > duration) &&', ''), muda(ROTA, 'if (ordem2612) fator2612 = maisAceleracao2612(', 'if (false) fator2612 = maisAceleracao2612('), muda(ROTA, 'await generateTTS(scaledScript, velocidadeDeAntes2612 * fator,', 'await generateTTS(scaledScript, velocidadeDoAudio0912 * fator,'), muda(ROTA, 'emBlocos2612 && realAudioDuration > duration)', 'emBlocos2612)'), muda(ROTA, '(multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode', 'multiBlocoNaMontagem0912 && !avatarMode'), muda(MOD, 'a.vozMedida <= limite + 0.05 ? null : ', ''), muda(ROTA, 'fatorUsado2612 = fator\n', '\n'), muda(ROTA, 'Math.min(velocidadeBase2612 * VOZ_MAX_2612, velocidadeDoAudio0912 * ritmo)', 'Math.min(VOZ_MAX_2612, velocidadeDoAudio0912 * ritmo)'))
const lote = process.argv[2] // No PC com jogo, execute os lotes pares e ímpares separadamente.
for (const [i, m] of MUTANTES.entries()) {
  if ((lote === 'pares' && i % 2) || (lote === 'impares' && !(i % 2))) continue
  try { provar(m); await provarRota(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: ordem do fim (${REAIS.length} filmes medidos inteiros, ${lote ?? MUTANTES.length} contraprovas reprovadas)`)
