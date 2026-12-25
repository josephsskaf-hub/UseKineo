// KINEO-ABERTURA-SEM-GENTE-2512 — a cena que só mostra uma coisa não ganha gente inventada; a que pode ter alguém nunca o perde. Offline, frases inventadas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/aberturaSemGente2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const COISAS = ['A night train halts at a small station amidst a dense forest, its windows glowing softly.', 'An empty platform covered in fog.', 'The old suitcase creaks open in dim light, revealing a map.', 'A tower rises over a river.', 'A glass jar of honey sits on a wooden table, glistening in warm sunlight.', 'Close-up of an old radio on a wooden table, its needle trembling.', 'A wooden door stands half open.', 'An old train arrives at the station.', 'Rain falls on an empty street.', 'Waves crash against the dark rocks.']
const GENTE = ['A lone passenger steps onto the platform.', 'Two rival kite makers tie strings in a field.', 'A widow lights a candle.', 'A gardener waters a tree.', 'A commuter runs past a train.', 'A bride walks into a hall.', 'A thief climbs a wall.', 'A clown juggles.', 'A shepherd looks over a valley.', 'A drunk beside a door.', 'A house where Marta waits.', 'A blacksmith heats iron near a fire.', 'A peasant sleeps in a field.', 'A train, and a monk on the platform.', 'The door opens and he steps out.', 'Hands open a brass box.',
  // os casos do Gemini: papel sem terminação de ofício e nome no começo da frase
  'A detective opens a wooden door.', 'A witch lights a candle.', 'An architect sketches a bridge.', 'A samurai draws a sword.', 'A sheriff watches the train.', 'A wife opens an envelope.', 'Elena opens a wooden door.', 'Noah checks a glowing phone.', 'Mateo finds a brass key.',
  // a mesma falha por outro lado
  'A forest witch opens a door.', 'Rose opens a wooden door.', 'Crystal opens a door.', 'Sunny opens the gate.', 'The old wait near a fire.', 'A train passes a sheriff.', 'A door closes behind the bride.', 'Two open the gate.', 'A lantern burns. Elena waits.', 'A portrait hangs on the wall.', 'A train passes the old near a gate.']
const FALAS_COM_GENTE = [['A wooden door stands half open.', 'Un hombre abre la puerta despacio.'], ['An old train arrives at the station.', 'Une jeune fille descend du train.'], ['A wooden door stands half open.', 'Um menino abre a porta.'], ['A wooden door stands half open.', 'Elena never came back.'], ['A wooden door stands half open.', 'Rose opened the door.'], ['A wooden door stands half open.', 'I left the key inside.'], ['A wooden door stands half open.', 'The old never went inside.'], ['An empty street.', 'Мальчик ушёл.']]
const FALAS_SEM = ['The door opened again at midnight.', 'It never stopped.', 'In 1907, the clock stopped.', '']
const base = createOfflineLoader({})('lib/cinematic/personagemAjuste.ts')
const convite = base.CLAUSULA_PERFORMANCE, sem = base.CLAUSULA_SEM_GENTE.trim()
function prova(troca) {
  const M = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) })(MOD)
  const roda = (visuals, falas = visuals.map(() => '')) => M.planosSemGenteInventada2512({ prompts: visuals.map((v) => `Film look. ${v}${convite}, 9:16`), visuals, falas })
  const c = roda(COISAS)
  assert.equal(c.semGente.length, COISAS.length); for (const p of c.prompts) { assert.ok(!p.includes(convite)); assert.ok(p.includes(sem)) }
  const g = roda(GENTE)
  assert.equal(g.semGente.length, 0, 'gente apagada: ' + g.semGente.map((n) => GENTE[n - 1]).join(' | ')); for (const [i, p] of g.prompts.entries()) { assert.ok(!p.includes(sem)); assert.ok(p.includes(GENTE[i].slice(0, 12))) }
  // a fala cita alguém: o plano perde só o convite
  const f = roda([COISAS[0]], ['The conductor never came back.']); assert.equal(f.semGente.length, 0); assert.deepEqual([...f.semConvite], [1]); assert.ok(!f.prompts[0].includes(convite))
  for (const [v, fala] of FALAS_COM_GENTE) { const q = roda([v], [fala]); assert.equal(q.semGente.length, 0, fala); assert.deepEqual([...q.semConvite], [1], fala) }
  for (const fala of FALAS_SEM) assert.equal(roda(['A wooden door stands half open.'], [fala]).semGente.length, 1, fala)
  // a cena que junta duas partes: a marcação de uma delas mostra gente, e o plano dela herdaria o "No people"
  const partes = [{ pexelsQuery: 'old train at night', voiceover: 'The train stopped.' }, { pexelsQuery: 'woman waiting', voiceover: 'It was midnight.' }, { pexelsQuery: 'empty tracks', voiceover: 'Rain covered the tracks.' }]
  const juntas = ['The train stopped. It was midnight.', 'Rain covered the tracks.'], marcas = M.marcasPorCena2512(partes, juntas)
  assert.deepEqual([...marcas].map((m) => [...m]), [['old train at night', 'woman waiting'], ['empty tracks']])
  const j = M.planosSemGenteInventada2512({ prompts: ['A train.' + convite, 'The tracks.' + convite], visuals: ['An old train arrives at the station.', 'The empty tracks shine.'], falas: juntas, marcas }); assert.deepEqual([...j.semGente], [2]); assert.deepEqual([...j.semConvite], [1, 2])
  assert.equal(M.marcasPorCena2512(partes, ['Another line.'])[0].length, 3) // sem casar, todas valem
  // no FIM da linha: o texto curto que vai ao motor, depois da moldura, do elenco e do corte
  const L = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) }), style = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story')
  const vis = ['An old train arrives at the station.', 'A detective opens a wooden door.', 'A wooden door stands half open.'], ditas = ['The train stopped at midnight.', 'The door opened again.', 'Un hombre abre la puerta despacio.']
  const planos = M.planosSemGenteInventada2512({ prompts: vis.map((v, i) => L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(v, { mode: 'character_story', style, aspect: '9:16', opening: i === 0 })), visuals: vis, falas: ditas }).prompts
  const finais = L('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme({ prompts: planos, falas: ditas, contextoOriginal: ditas.join(' '), contextoFiltro: null, modo: 'character_story', tagFaceless: false, style }).prompts.map((x, i) => L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(x, style, i))
  assert.deepEqual([...finais].map((x) => x.includes(sem)), [true, false, false]); finais.forEach((x, i) => { assert.ok(x.includes(vis[i]), x); assert.doesNotMatch(x, /act naturally/) })
  // quem já mostra gente, e filme sem o convite, ficam byte a byte
  const p = `Film look. A woman opens a door.${convite}`; assert.equal(M.planosSemGenteInventada2512({ prompts: [p], visuals: ['A woman opens a door.'], falas: [''] }).prompts[0], p)
  assert.equal(M.planosSemGenteInventada2512({ prompts: ['Film look. A train.'], visuals: ['A train.'], falas: [''] }).prompts[0], 'Film look. A train.')
  // a rota: só sem elenco lido, depois da trava de sempre
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8')), l = rota.split('\n').find((x) => x.includes('const semGente2512 = planosSemGenteInventada2512('))
  assert.ok(l); for (const x of ['!personagemCenas', 'elencoDoAjuste.length === 0', '!estrelaFicha', 'marcas: marcasPorCena2512(parsedScript.segments,', '!qualidadeHerdada', "classicVisualMode === 'character_story'", 'classicScenePrompts[i] = semGente2512.prompts[i]']) assert.ok(l.includes(x), x)
  assert.ok(rota.indexOf('const personagemCenas = ') < rota.indexOf(l))
}
prova()
const contra = [
  [MOD, 'marcas.every(marcaSemNinguem) && ', ''], // a marcação da parte juntada deixa de ser lida
  [MOD, '?? todas)', '?? [])'],
  [MOD, "ModoAberturaSemGente2512 = 'public'", "ModoAberturaSemGente2512 = 'off'"],
  [MOD, ".split('-').every(conhecida)))) return false", '.length > 0))) return false'], // defeito plantado: palavra desconhecida passa
  [MOD, ' && frases(String(fala ?? \'\').slice(0, 1200)).every((x) => fraseSemNinguem(x, false))', ''], // a fala deixa de ser lida
  [MOD, 'f.every((x) => fraseSemNinguem(x, true))', 'fraseSemNinguem(f[0], true)'], // só a 1ª frase é lida
  [MOD, "if (!COISA.has(p) && !EM_VOLTA.has(p)) return false", ''], // "the old" vira coisa
  [MOD, '(temArtigo || n > 0 || SEM_ARTIGO.test(assunto))', 'true'], // "Rose opens…" vira flor
  [MOD, "return (COISA.has(assunto) || (!plano && EM_VOLTA.has(assunto)))", 'return (true)'], // "Sunny opens…"
  [MOD, "|| visualMostraAlguem(v) ", ''],
  [MOD, "let out = p.split(CLAUSULA_PERFORMANCE).join('')", 'let out = p'],
  [ROTA, "elencoDoAjuste.length === 0 && !estrelaFicha", '!estrelaFicha'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: abertura sem gente (${contra.length}/${contra.length} contraprovas reprovadas)`)
