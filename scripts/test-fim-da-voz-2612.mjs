// KINEO-FIM-DA-VOZ-2612 — guardião offline: a voz tem de chegar à última palavra; faltou, grava uma vez de novo. Zero rede.
//   A · a leitura do fim.  B · a regravação.  R · as linhas da própria rota.  M · contraprovas. Rodar: node scripts/test-fim-da-voz-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ts = createRequire(import.meta.url)('typescript'), MOD = 'lib/fimDaVoz2612.ts', ROTA = 'app/api/compose/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n').replace(/((?:FOLGA_NO_FIM|ORDEM_DO_FIM|BLOCO_PERDIDO|FIM_DA_VOZ)_2612: Modo\w+ = )'casa'/, "$1'public'") /* aqui se prova a peça ligada; quem prova o modo casa é test-fim-casa-2612 */, muda = (rel, de, para) => ({ rel, de, para }), puro = (x) => JSON.parse(JSON.stringify(x))
const troca = (t, m) => { assert.equal(t.split(m.de).length, 2, 'alvo único: ' + m.de); return t.replace(m.de, () => m.para) }
const carrega = (alvo, m) => createOfflineLoader({ globals: { setTimeout, clearTimeout }, source: (rel, texto) => (m && rel === m.rel ? troca(lf(texto), m) : lf(texto)) })(alvo)
const ouvida = (t, passo = 0.4) => t.split(/\s+/).filter(Boolean).map((word, i) => ({ word, start: +(i * passo).toFixed(2), end: +((i + 0.9) * passo).toFixed(2) }))
// histórias inventadas: [língua, roteiro, o que a transcrição ouviu, estado]
const CASOS = [
  ['pt', 'O padeiro acorda cedo todos os dias e abre a loja nos primeiros 3 minutos.', 'O padeiro acorda cedo todos os dias e abre a loja nos primeiros três minutos', 'inteira'],
  ['pt', 'O padeiro acorda cedo todos os dias e abre a loja nos primeiros 3 minutos.', 'O padeiro acorda cedo todos os dias e abre a loja nos primeiros 3', 'falta'],
  ['en', 'A fox crossed the frozen lake with a lantern. Follow for part two.', 'A fox crossed the frozen lake with a lantern Follow for part 2', 'inteira'],
  ['en', 'A fox crossed the frozen lake with a lantern. Follow for part two.', 'A fox crossed the frozen lake with a lantern Follow for part', 'falta'],
  ['en', 'The old clock tower was built by one stubborn man in 1987.', 'The old clock tower was built by one stubborn man in nineteen eighty seven', 'inteira'],
  ['en', 'Nobody knew why the whole village went quiet at nightfall.', 'Nobody knew why the whole village went quiet at night fall', 'inteira'],
  ['en', 'Nobody knew why the whole village followed captain Marlowe.', 'Nobody knew why the whole village followed captain Marlow', 'inteira'],
  ['de', 'Der kleine Bär findet im Wald eine goldene Krone und ruft: „Danke!“', 'Der kleine Bär findet im Wald eine goldene Krone und ruft Danke', 'inteira'],
  ['de', 'Der kleine Bär findet im Wald eine goldene Krone und ruft: „Danke!“', 'Der kleine Bär findet im Wald eine goldene Krone und', 'falta'],
  ['bg', 'Старият мост свети в мъглата и рибарите се прибират у дома.', 'Старият мост свети в мъглата и рибарите се прибират у дома', 'inteira'],
  ['bg', 'Старият мост свети в мъглата и рибарите се прибират у дома.', 'Старият мост свети в мъглата и рибарите се', 'falta'],
  ['en', 'The dog waits by the door. The dog waits by the river.', 'The dog waits by the door The dog waits by the', 'falta'],
  ['en', 'She gave the key to the king and hid the crown from the king.', 'She gave the key to the king and hid the crown from', 'falta'], ['en', 'Nobody knew why the whole village went quiet every fort night.', 'Nobody knew why the whole village went quiet every fortnight', 'inteira'],
  ['en', 'Follow the light. A tired sailor rows past nine silent ships until dawn. Follow the light.', 'Follow the light A tired sailor rows past nine silent ships until dawn', 'falta'],
  ['en', 'Come home before the snow and stay close to your family! ❤️', 'Come home before the snow and stay close to your family', 'inteira'],
  ['en', 'The captain kept the map and never told us where it is hidden now.', 'The captain kept the map and never told us what they know', 'falta'],
  ['pl', 'Stary rybak znalazł w sieci skrzynię, a w niej było 100 000 dolarów.', 'Stary rybak znalazł w sieci skrzynię a w niej było sto tysięcy dolarów', 'inteira'],
  ['pt', 'A velha capitã repetia sempre o mesmo conselho: nunca diga nunca.', 'A velha capitã repetia sempre o mesmo conselho nunca', 'falta'], ['pt', 'A velha capitã repetia sempre o mesmo conselho: nunca diga nunca.', 'A velha capitã repetia sempre o mesmo conselho nunca diga nunca', 'inteira'],
  ['tr', 'Yaşlı kaptan güldü: bu gemide patron çok, çalışan yok!', 'Yaşlı kaptan güldü bu gemide patron çok çalışan yok', 'inteira'],
  ['pt', 'Ao ver o lobo na trilha escura ela gritou: corre, corre!', 'Ao ver o lobo na trilha escura ela gritou corre', 'falta'], ['pt', 'Ao ver o lobo na trilha escura ela gritou: corre, corre!', 'Ao ver o lobo na trilha escura ela gritou corre corre', 'inteira'], ['pt', 'Ao ver o lobo na trilha escura ela gritou: corre, corre, corre!', 'Ao ver o lobo na trilha escura ela gritou corre corre corre', 'inteira'],
  ['en', 'A short one here.', 'A short one', 'sem_prova'], ['en', 'The dog waits by the door until the lights go out.', '', 'sem_prova'], ['hi', 'एक छोटी लोमड़ी जमी हुई झील को पार करती है और घर पहुँचती है।', 'ek chhoti lomdi jami hui jheel ko paar karti hai', 'sem_prova'],
]
async function provar(m) {
  const F = carrega(MOD, m), K = carrega('lib/cinematic/chaveCasa2612.ts')
  for (const [l, roteiro, ouvido, estado] of CASOS) assert.equal(F.fimDaVoz2612(roteiro, ouvida(ouvido), 9, l).estado, estado, `${l}: ${ouvido.slice(-40)}`)
  { const f = F.fimDaVoz2612(CASOS[1][1], ouvida(CASOS[1][2]), 14.66, 'pt'); assert.equal(f.de, 3); assert.equal(f.achadas, 2); assert.ok(f.silencio > 0.5); assert.ok(!/padeiro|minutos/.test(JSON.stringify(f)), 'só números') }
  // B
  const [, roteiro, curto] = CASOS[1], inteira = CASOS[0][2], base = { roteiro, palavras: ouvida(curto), segundos: 14.6, lingua: 'pt', restanteMs: 280_000 }, tomada = (t, segundos = 15.1) => ({ audio: 'novo', segundos, palavras: ouvida(t) })
  const roda = async (p) => { let n = 0; const r = await F.conferirFim2612({ ...base, ...p, gravar: async () => { n++; return (p.gravar ?? (() => tomada(inteira)))() } }); return { r, n } }
  { const { r, n } = await roda({}); assert.equal(n, 1); assert.equal(r.trocar.audio, 'novo'); assert.equal(r.depois.estado, 'inteira') }
  { const { r, n } = await roda({ gravar: () => tomada(curto) }); assert.equal(n, 1, 'uma vez só'); assert.equal(r.trocar, null, 'faltou de novo: segue a que há'); assert.equal(r.depois.estado, 'falta'); assert.equal(r.tentou, true) }
  { const { r, n } = await roda({ palavras: ouvida(inteira) }); assert.equal(n, 0); assert.equal(r.antes.estado, 'inteira'); assert.equal(r.trocar, null) }
  { const { r } = await roda({ gravar: () => { throw Error('fora do ar') } }); assert.equal(r.trocar, null); assert.equal(r.tentou, true) }
  { const { r } = await roda({ gravar: () => tomada(inteira, 30) }); assert.equal(r.trocar, null, 'o dobro do tempo não é a mesma fala') }
  { const { r } = await roda({ gravar: () => tomada('xis zeta palavras soltas que nada dizem do padeiro nem da loja nos primeiros 3 minutos') }); assert.equal(r.trocar, null, 'fala embolada não entra') }
  { const { n } = await roda({ restanteMs: 150_000 }); assert.equal(n, 0, 'sem tempo na rota, não grava') }
  { const { n } = await roda({ palavras: ouvida('lie of the clay from what they have seen store mango') }); assert.equal(n, 0, 'embolada é da outra conferência') }
  { const { r, n } = await roda({ modo: 'off' }); assert.equal(r, null); assert.equal(n, 0) }
  // R — as linhas da rota
  { let t = lf(fs.readFileSync(ROTA, 'utf8')); if (m && m.rel === ROTA) t = troca(t, m); const a = t.indexOf('    // KINEO-FIM-DA-VOZ-2612 — as três últimas palavras'), z = t.indexOf('    // FREE15-CAPTION-2610: compare raw ASR', a); assert.ok(a > t.indexOf('await conferirVoz2212<') && z > a, 'depois da conferência da fala embolada e antes da legenda')
    const js = ts.transpileModule('async function f(realAudioDuration: any, whisperWords: any) { let voiceoverUrl: any = "velha", audioBuffer: any = null\n' + t.slice(a, z) + '\nreturn { realAudioDuration, whisperWords, voiceoverUrl, audioBuffer } }\nreturn f', { compilerOptions: { target: 'es2022' } }).outputText
    const monta = async (nova, extra = {}) => { const ev = [], tts = [], guardou = [], x = { vale2612: K.vale2612, modoPara2612: K.modoPara2612, casa2612: false, FIM_DA_VOZ_2612: F.FIM_DA_VOZ_2612, repartirFim2612: F.repartirFim2612, conferirFim2612: F.conferirFim2612, FIM_DA_VOZ_EVENTO_2612: F.FIM_DA_VOZ_EVENTO_2612, avatarMode: false, hasUserVoice: false, voicePilot: false, faladoPrevisto2611: false, scaledScript: roteiro, language: 'pt', maxDuration: 300, inicioDaRota2212: Date.now(), generateTTS: async (s, v, ...r) => { tts.push([s, v, r.at(-1)]); return { s: 15.1, t: nova } }, velocidadeDoAudio0912: 1, vertical: 'x', narrationTier: 'x', generoDoNarrador: null, estimateMp3DurationSeconds: (b) => b.s, transcreverNoIdiomaDoFilme: async (b) => ouvida(b.t), uploadVoiceoverToSupabase: async () => 'nova', user: { id: 'u' }, chaveDaVozBoa2212: 'k', ritmoDaVoz2212: 1, explicitSpeed: undefined, storeCachedVoiceover: async (...a2) => { guardou.push(a2) }, writeServerEvent: async (e) => { ev.push(puro(e)) }, authenticatedUserId: 'u', generationId: 'g', duration: 15, console: { warn() {} }, ...extra }; const f = new Function(...Object.keys(x), js)(...Object.values(x)); return { s: await f(14.6, ouvida(curto)), ev, tts, guardou } }
    { const { s, ev, tts, guardou } = await monta(inteira); assert.equal(s.voiceoverUrl, 'nova'); assert.equal(s.realAudioDuration, 15.1); assert.equal(s.whisperWords.at(-1).word, 'minutos'); assert.deepEqual(puro(tts), [[roteiro, 1, { novaTomada: true }]]); assert.equal(guardou.length, 1); assert.equal(ev.length, 1); assert.equal(ev[0].metadata.trocou, true); assert.equal(ev[0].metadata.antes.estado, 'falta'); assert.ok(!/padeiro|minutos|loja/.test(JSON.stringify(ev)), 'o evento não leva texto da pessoa') }
    { const { s, ev, guardou } = await monta(curto); assert.equal(s.voiceoverUrl, 'velha'); assert.equal(s.realAudioDuration, 14.6, 'o áudio inteiro que há'); assert.equal(guardou.length, 0); assert.equal(ev[0].metadata.trocou, false) }
    // a regravação da fala embolada, pela linha da rota: só vira a voz guardada se fala o roteiro E chega ao fim
    { const de = t.indexOf('if (chaveDaVozBoa2212 && ritmoDaVoz2212 === 1 && conferida2212.depois?.estado'), linha = t.slice(de, t.indexOf('\n', de)), g = async (fala) => { const guardou = []; const x = { chaveDaVozBoa2212: 'k', ritmoDaVoz2212: 1, conferida2212: { depois: { estado: 'ok' }, trocar: { audio: 'a', palavras: ouvida(fala), segundos: 15 } }, FIM_DA_VOZ_2612: F.FIM_DA_VOZ_2612, vale2612: K.vale2612, casa2612: false, fimDaVoz2612: F.fimDaVoz2612, scaledScript: roteiro, whisperWords: ouvida(fala), realAudioDuration: 15, language: 'pt', storeCachedVoiceover: async (...a2) => { guardou.push(a2); return true } }; await new Function(...Object.keys(x), 'return (async () => { let guardou2212; ' + linha + ' })()')(...Object.values(x)); return guardou.length }; assert.ok(de > 0); assert.equal(await g(inteira), 1); assert.equal(await g(curto), 0, 'sem o fim, não é guardada') }
    for (const k of ['avatarMode', 'hasUserVoice', 'voicePilot', 'faladoPrevisto2611']) { const { tts, ev } = await monta(inteira, { [k]: true }); assert.equal(tts.length + ev.length, 0, k) }
    assert.ok(t.includes('if (cacheable && !embolada2212 && !semFim2612 && voiceoverCacheKey'), 'a voz sem o fim não vira a guardada'); assert.ok(lf(fs.readFileSync('app/api/events/route.ts', 'utf8')).includes("  'fim_da_voz_2612',")) }
}
await provar()
const MUTANTES = [
  muda(MOD, "FIM_DA_VOZ_2612: ModoFimDaVoz2612 = 'public'", "FIM_DA_VOZ_2612: ModoFimDaVoz2612 = 'off'"), muda(MOD, 'PEQUENOS[w] ?? w', 'w'), muda(MOD, 'filter((w) => /[\\p{L}\\p{N}]/u.test(w))', 'filter(Boolean)'), muda(MOD, 'if (parecidas(w, cauda[c]) >= 0.6', 'if (parecidas(w, cauda[c]) >= 0.95'), muda(MOD, ' || (c > 0 && parecidas(w, cauda[c - 1] + cauda[c]) >= 0.6)', ''),
  muda(MOD, ' && parecidas(v + w, cauda[c]) > parecidas(v, cauda[c])', ''), muda(MOD, 'lugar[i] = k; ate = k', 'lugar[i] = k'), muda(MOD, ' && cauda.length - 1 - lugar[n] <= 2', ''), muda(MOD, 'noFim && !irma &&', 'noFim &&'), muda(MOD, 'achadas * 2 > n - numeros }', 'true }'), muda(MOD, 'achadas * 2 > n - numeros }', 'achadas * 2 > n }'),
  muda(MOD, 't.segundos <= p.segundos * 1.2', 'true'), muda(MOD, "const serve = depois.estado === 'inteira' &&", 'const serve ='), muda(MOD, "t.segundos <= p.segundos * 1.2 && notaDaVoz2212(p.roteiro, t.palavras, p.lingua).estado !== 'embolada'", 't.segundos <= p.segundos * 1.2'), muda(MOD, "if (!(espera > 5_000)) return fica", ''), muda(MOD, " || notaDaVoz2212(p.roteiro, p.palavras, p.lingua).estado === 'embolada') return fica", ') return fica'), muda(MOD, ' || escritaDivergente([...lista], texto)', ''),
  muda(ROTA, " && !(vale2612(FIM_DA_VOZ_2612, casa2612) && fimDaVoz2612(scaledScript, whisperWords, realAudioDuration, language).estado === 'falta')", ''), muda(ROTA, '          realAudioDuration = fim2612.trocar.segundos\n', ''), muda(ROTA, '          whisperWords = fim2612.trocar.palavras\n', ''), muda(ROTA, 'generoDoNarrador, { novaTomada: true }); return { audio, segundos', 'generoDoNarrador, {}); return { audio, segundos'),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { try { await provar(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: fim da voz (${CASOS.length} leituras, ${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
