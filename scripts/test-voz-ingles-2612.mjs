#!/usr/bin/env node
// VOZ-INGLES-TEMPO-2612 — em inglês, a voz Gemini dura o que a régua dos filmes espera: cada texto perde só a pausa que sobra; a fala não perde uma amostra. Offline, som sintético.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const SOM = 'lib/audioPcm2212.ts', VOZ = 'lib/vozGemini2212.ts', GRAVA = 'lib/vozGeminiServidor2212.ts', MONTA = 'app/api/compose/route.ts', PEDE = 'app/api/generate-video-cinematic/route.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), TAXA = 24_000, Q = 480
/** [som?, quadros de 20 ms]. Cada amostra de som é única na ordem: dá para provar que nenhuma sumiu. */
const onda = (partes) => { const a = []; let k = 0; for (const [som, n] of partes) for (let i = 0; i < n * Q; i++) a.push(som ? (k++ % 2 ? -1 : 1) * (4000 + (k % 20000)) : (i % 3) - 1); return { amostras: Int16Array.from(a), taxa: TAXA } }
const soSom = (a) => Array.from(a).filter((x) => Math.abs(x) > 1000), dura = (p) => p.amostras.length / p.taxa, r3 = (x) => Math.round(x * 1000) / 1000
/** A regra das outras línguas, letra por letra. */
function ANTES({ amostras, taxa }, pausaMax = 0.5) {
  const q = Math.round(taxa * 0.02), quadros = Math.floor(amostras.length / q), fala = []
  for (let i = 0; i < quadros; i++) { let s = 0; for (let k = i * q; k < (i + 1) * q; k++) s += amostras[k] * amostras[k]; fala.push(Math.sqrt(s / q) > 300) }
  const primeira = fala.indexOf(true), ultima = fala.lastIndexOf(true); if (primeira < 0) return []
  const max = Math.round(pausaMax / 0.02), partes = []; let de = Math.max(0, primeira - 5)
  for (let i = primeira; i <= ultima; i++) { if (fala[i]) continue; let fim = i; while (!fala[fim]) fim++; if (fim - i > max) { const meia = max >> 1; partes.push(amostras.subarray(de * q, (i + meia) * q)); de = fim - (max - meia) } i = fim }
  partes.push(amostras.subarray(de * q, Math.min(amostras.length, (ultima + 4) * q)))
  return [...partes.flatMap((p) => Array.from(p)), ...new Array(Math.round(taxa * 0.12)).fill(0)]
}
function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n') }), S = load(SOM), V = load(VOZ)
  let s = 26122026; const sorteia = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return s % n }
  for (let k = 0; k < 3; k++) { // sem aperto: igual à regra das outras línguas
    const p = []; for (let i = 0; i < 3 + sorteia(6); i++) p.push([true, 1 + sorteia(6)], [false, 1 + sorteia(45)]); p.push([true, 2])
    const x = onda(p); assert.deepEqual(Array.from(S.enxugarPausas2212(x).amostras), ANTES(x)); assert.deepEqual(soSom(S.enxugarPausas2212(x, 0.5, 0.3).amostras), soSom(x.amostras), 'a fala não perde uma amostra')
    const inteira = dura(S.enxugarPausas2212(x)), curta = dura(S.enxugarPausas2212(x, 0.5, 0.3))
    // cabe: fica como a voz disse. Sobra pausa: corta até caber, sem passar. Não cabe nem no mínimo: acelera o resto, até o teto.
    const larga = S.caberNoTempo2612(x, inteira + 1); assert.deepEqual([Array.from(larga.amostras), larga.passo], [ANTES(x), 1])
    if (inteira - curta > 0.1) { const alvo = (inteira + curta) / 2, r = S.caberNoTempo2612(x, alvo); assert.ok(dura(r) <= alvo + 1e-9 && alvo - dura(r) < 0.09 + (inteira - curta) * 0.02 && r.passo === 1, `${dura(r)} x ${alvo}`); assert.deepEqual(soSom(r.amostras), soSom(x.amostras)) }
    const pouco = S.caberNoTempo2612(x, curta / 1.05); assert.equal(r3(dura(pouco)), r3(curta)); assert.ok(Math.abs(pouco.passo - 1.05) < 0.002)
    assert.equal(S.caberNoTempo2612(x, curta / 2).passo, 1.1, 'nunca acelera além do teto')
  }
  const pausa = (n, aperto) => r3(dura(S.enxugarPausas2212(onda([[true, 10], [false, n], [true, 10]]), 0.5, aperto)) - 0.52)
  assert.deepEqual([[25, 1], [25, 0.3], [21, 0.3], [8, 0.3], [5, 0.3], [100, 0.3], [100, 1]].map(([n, x]) => pausa(n, x)), [0.5, 0.26, 0.24, 0.16, 0.1, 0.5, 0.5], "pausa curta fica, a média encurta, a longa tem o mesmo teto")
  // o alvo: 2,85 palavras por segundo, ano vale três, só em inglês
  const alvo = (t, l = 'en') => { const a = V.alvoDaFala2612(t, l); return a === null ? null : r3(a * 2.85) }
  assert.deepEqual([alvo('The ink is still wet.'), alvo("June, it's me. Open the door."), alvo('1962. June records the static.'), alvo('12 keys, 3 doors'), alvo('Hello', 'EN')], [5, 6, 7, 4, 1])
  for (const l of ['pt', 'es', 'ar', 'ja', null, undefined, '']) assert.equal(V.alvoDaFala2612('The ink is still wet.', l), null)
  assert.equal(alvo(' … '), null)
  assert.deepEqual([V.ritmoGemini2212('Charon', 1), V.ritmoGemini2212('Kore', 1), V.ritmoGemini2212('Kore', 1, 1), V.ritmoGemini2212('Kore', 0.92, 1.05)].map(r3), [1.04, 1.1, 1, 0.966])
  // sem língua declarada o filme conta como inglês: texto de outra língua não ganha o narrador de inglês nem a régua dele
  const DE_FORA = ['El viejo faro se apagó una noche de tormenta y nadie volvió a ver al hombre que lo cuidaba', 'O velho farol apagou numa noite de tempestade e ninguém voltou a ver o homem que cuidava dele', 'Der alte Leuchtturm ging in einer stürmischen Nacht aus und niemand hat den Mann je wieder gesehen',
    'Le vieux phare s’est éteint une nuit de tempête et personne n’a revu l’homme qui le gardait', 'De oude vuurtoren ging uit in een stormachtige nacht en niemand zag de man die hem bewaakte ooit terug', 'Stara latarnia zgasła w burzliwą noc i nikt już nie zobaczył człowieka który jej pilnował', 'Старый маяк погас', 'המגדלור הישן כבה']
  const EM_INGLES = ['The old lighthouse went dark on a stormy night, and no one ever saw the keeper again.', 'Alone at a desert radio station, June records the static. Tonight there is a voice on the tape.', 'No map. No words. Just a dance that has worked for millions of years.', 'Three wells. Two cousins. One deed nobody would sign for the water under the ridge.', 'Stay awake.', 'Café, façade, naïve: 3 words English borrowed and never gave back to the French']
  assert.deepEqual(DE_FORA.map((t) => [V.pareceIngles2612(t), V.alvoDaFala2612(t, 'en'), /Native English/.test(V.estiloGemini2212('en', t))]), DE_FORA.map(() => [false, null, false]))
  assert.deepEqual(EM_INGLES.map((t) => [V.pareceIngles2612(t), V.alvoDaFala2612(t, 'en') > 0, V.estiloGemini2212('en', t)]), EM_INGLES.map(() => [true, true, 'Native English narrator, natural storytelling voice, clear and lively pace']))
  assert.equal(V.estiloGemini2212('es', DE_FORA[0]), V.estiloGemini2212('es'), 'língua declarada não muda')
  // o inglês liga e desliga por uma chave só; sem língua, a voz de antes
  assert.deepEqual(['en', 'EN', 'pt', null, undefined, '', 'xx'].map((l) => V.usaVozGemini2212(l)), [true, true, true, false, false, false, false])
  const g = f[GRAVA] ?? lf(GRAVA)
  for (const t of ['alvo === null ? enxugarPausas2212(cru) : caberNoTempo2612(cru, alvo)', 'alvo = alvoDaFala2612(texto, lingua)']) assert.equal(g.split(t).length, 2, t)
  assert.equal(g.split('ritmoGemini2212(voz, p.velocidade, pcm.passo)').length, 3, 'as duas saídas usam o passo da tomada')
  assert.equal(g.split('estiloGemini2212(p.lingua, texto)').length + g.split('estiloGemini2212(lingua, texto)').length, 4)
  // a voz medida é a voz montada: a marca vem do pedido assinado, troca a chave guardada e a gravação
  const c = f[MONTA] ?? lf(MONTA), trecho = c.slice(c.indexOf("            model: `${model}|engine=${VOICEOVER_ENGINE_VERSION}`,"), c.indexOf('          if (cachedVoiceover && rejectVoiceForReuse'))
  assert.ok(trecho.indexOf('voiceoverCacheKey = chaveDaReserva2212(voiceoverCacheKey)') > 0 && trecho.indexOf('voiceoverCacheKey = chaveDaReserva2212(voiceoverCacheKey)') < trecho.indexOf('lookupCachedVoiceover(voiceoverCacheKey)'))
  const marca = new Function('cinematicBirthClaim', 'return ' + /const vozDaReserva2612 = ([^\n]+)/.exec(c)[1].replace(/ as \{[^)]*\) *\?/, ')?').replace(/ as [^)]*\)/, ')'))
  assert.deepEqual([{ response: { kling4_trial: { narration_fit: { reserva: true } } } }, { response: { kling4_trial: { narration_fit: { reserva: 'true' } } } }, { response: { kling4_trial: {} } }, { response: {} }, null].map(marca), [true, false, false, false, false])
  assert.ok(trecho.includes('prenderNaReserva2612()'), 'toda regravação deste filme fica na voz medida')
  assert.deepEqual(['x', 'x-reserva'].map(V.chaveDaReserva2212), ['x-reserva', 'x-reserva'], 'o sufixo é um só')
  assert.deepEqual([V.chaveDaVozGemini2212('Charon', 'en', 'onyx'), V.chaveDaVozGemini2212('Charon', 'en', 'echo'), V.chaveDaVozGemini2212('Charon', 'pt', 'onyx')], ['gemini38:Charon:en:v1:onyx', 'gemini38:Charon:en:v1:echo', 'gemini38:Charon:pt:v1'], 'a reserva de uma voz nunca serve a outra')
  const rota = f[PEDE] ?? lf(PEDE); assert.equal(rota.split("genero: typeof generoPedido0112 !== 'undefined' ? generoPedido0112 : null").length, 5, 'as quatro medidas falam a voz pedida')
   assert.ok(rota.indexOf('let falaAntes2612') < rota.indexOf('falaAntes2612 = fala2312') && rota.indexOf('falaAntes2612 = fala2312') < rota.indexOf('falaAntes2612?.reserva ? { reserva: true } : {}'))
  assert.equal(lf('app/api/admin/rede-janeiro/route.ts').split("{ reserva: true })]").length, 3, 'a prova do dono compara com a voz de antes de verdade')
}
suite()
{ const off = lf(VOZ).replace('VOZ_GEMINI_INGLES_2612 = true', 'VOZ_GEMINI_INGLES_2612 = false'); const V = createOfflineLoader({ source: (rel, t) => (rel === VOZ ? off : t.replace(/\r\n/g, '\n')) })(VOZ); assert.deepEqual(['en', 'pt'].map((l) => V.usaVozGemini2212(l)), [false, true]) }
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(SOM, 'if (dura(r) > alvo) {', 'if (false) {'), muda(SOM, '> alvo) ate = meio; else de = meio', '> alvo) de = meio; else ate = meio'), muda(SOM, 'r = enxugarPausas2212(x, 0.5, de)', 'r = enxugarPausas2212(x, 0.5, ate)'), muda(SOM, 'let de = minimo, ate = 1', 'let de = 0, ate = 1'),
  muda(SOM, 'Math.min(passoMax, Math.max(1, dura(r) / alvo))', 'Math.max(1, dura(r) / alvo)'), muda(SOM, 'Math.max(1, dura(r) / alvo)', 'dura(r) / alvo'), muda(SOM, 'k < 7', 'k < 1'), muda(SOM, 'Math.round((n - curta) * aperto)', '(n - curta)'), muda(SOM, 'de = fim - (fica - meia)', 'de = fim'),
  muda(VOZ, "if (narrationLanguage(lingua) !== 'en' || ", "if ("), muda(VOZ, '? 3 : 1), 0)', '? 1 : 1), 0)'), muda(VOZ, "(?:['’][\\p{L}]+)*", ''), muda(VOZ, 'palavras > 0 ?', 'palavras >= 0 ?'), muda(VOZ, 'v)) * passo))', 'v)) * VOZ_GEMINI_PASSO_2212[voz]))'), muda(VOZ, "(codigo !== 'en' || VOZ_GEMINI_INGLES_2612)", "codigo !== 'en'"), muda(VOZ, 'codigo !== null && (', '('),
  muda(VOZ, '/ p.length >= 0.18', '/ p.length >= 0'), muda(VOZ, '/ p.length >= 0.18', '/ p.length >= 0.4'), muda(VOZ, "|| !pareceIngles2612(texto)) return null", ') return null'), muda(VOZ, 'p.length < 8 ?', 'p.length < 0 ?'), muda(MONTA, '?.narration_fit?.reserva === true', '?.narration_fit?.reserva === false'), muda(MONTA, '; prenderNaReserva2612()', ''), muda(VOZ, "(chave.endsWith('-reserva') ? chave : ", '('), muda(PEDE, 'falaAntes2612 = fala2312', 'void fala2312'), muda(VOZ, "${vozDaCasa && narrationLanguage(lingua) === 'en' ? `:${vozDaCasa}` : ''}", ''),
  muda(GRAVA, 'alvo === null ? enxugarPausas2212(cru) : caberNoTempo2612(cru, alvo)', 'enxugarPausas2212(cru)'), muda(GRAVA, 'const ritmo = ritmoGemini2212(voz, p.velocidade, pcm.passo)', 'const ritmo = ritmoGemini2212(voz, p.velocidade)'),
]
const vivos = []; MUTANTES.forEach((m, i) => { let caiu = false; try { suite(m) } catch { caiu = true } if (!caiu) vivos.push(i) })
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: voz em inglês no tempo do filme (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
