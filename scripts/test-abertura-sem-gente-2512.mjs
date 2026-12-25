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
const COISAS = ['A night train halts at a small station amidst a dense forest, its windows glowing softly.', 'An empty platform covered in fog.', 'The old suitcase creaks open in dim light, revealing a map.', 'A tower rises over a river.', 'A glass jar of honey sits on a wooden table, glistening in warm sunlight.', 'Close-up of an old radio on a wooden table, its needle trembling.']
const GENTE = ['A lone passenger steps onto the platform.', 'Two rival kite makers tie strings in a field.', 'A widow lights a candle.', 'A gardener waters a tree.', 'A commuter runs past a train.', 'A bride walks into a hall.', 'A thief climbs a wall.', 'A clown juggles.', 'A shepherd looks over a valley.', 'A drunk beside a door.', 'A house where Marta waits.', 'A blacksmith heats iron near a fire.', 'A peasant sleeps in a field.', 'A train, and a monk on the platform.', 'The door opens and he steps out.', 'Hands open a brass box.']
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
  // quem já mostra gente, e filme sem o convite, ficam byte a byte
  const p = `Film look. A woman opens a door.${convite}`; assert.equal(M.planosSemGenteInventada2512({ prompts: [p], visuals: ['A woman opens a door.'], falas: [''] }).prompts[0], p)
  assert.equal(M.planosSemGenteInventada2512({ prompts: ['Film look. A train.'], visuals: ['A train.'], falas: [''] }).prompts[0], 'Film look. A train.')
  // a rota: só sem elenco lido, depois da trava de sempre
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8')), l = rota.split('\n').find((x) => x.includes('const semGente2512 = planosSemGenteInventada2512('))
  assert.ok(l); for (const x of ['!personagemCenas', 'elencoDoAjuste.length === 0', '!estrelaFicha', '!qualidadeHerdada', "classicVisualMode === 'character_story'", 'classicScenePrompts[i] = semGente2512.prompts[i]']) assert.ok(l.includes(x), x)
  assert.ok(rota.indexOf('const personagemCenas = ') < rota.indexOf(l))
}
prova()
const contra = [
  [MOD, "ModoAberturaSemGente2512 = 'public'", "ModoAberturaSemGente2512 = 'off'"],
  [MOD, '|| duvida(v) ', ''],
  [MOD, ' || duvida(fala)', ''],
  [MOD, "const duvida = (texto: string): boolean => GENTE.test(texto) || ", 'const duvida = (texto: string): boolean => '],
  [MOD, 'palavras(sujeito).slice(0, 6)', 'palavras(v)'],
  [MOD, "|| visualMostraAlguem(v) ", ''],
  [MOD, "let out = p.split(CLAUSULA_PERFORMANCE).join('')", 'let out = p'],
  [ROTA, "elencoDoAjuste.length === 0 && !estrelaFicha", '!estrelaFicha'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: abertura sem gente (${contra.length}/${contra.length} contraprovas reprovadas)`)
