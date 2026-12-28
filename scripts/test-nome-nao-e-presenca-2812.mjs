#!/usr/bin/env node
// NOME-NAO-E-PRESENCA-2812 e MONTADO-TEM-PILOTO-2812 — a fala que só cita o nome não põe a personagem no plano dos outros, e moto que anda leva piloto.
// Histórias nossas, sem rede e sem custo. Rodar: node scripts/test-nome-nao-e-presenca-2812.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { createOfflineLoader } = await import('./test-support/offline-ts-loader.mjs')
const FICHA = 'lib/cinematic/fichaSoOndeCita3011.ts', AJUSTE = 'lib/cinematic/personagemAjuste.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const carrega = (f = {}) => createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), env: {} })
const CORPO = 'a man in his early thirties, with straight dark hair, a brown leather jacket and a silver chain'
const crane = { nome: 'Victor Crane', nucleo: 'suspect', origem: 'modelo', tipo: 'humano', protagonista: true, canonica: 'Victor Crane, ' + CORPO }
const plano = (acao, nome = 'Victor Crane') => '3D animated film. Period setting: 1992 (1990s). Everyone shown has the natural features of American people. ' + acao + ' The same main character appears in this scene, consistent design: ' + nome + ', ' + CORPO + '. no readable text, letters, numbers, labels or signage anywhere in the frame.'
const INTERVISTA = { fala: 'Crane admitted giving a stranger a ride but denied going to the desert.', marcador: 'police interview room', acao: 'Inside a stark interview room, Crane nervously tells his story.' }
// [o que é, fala, marcador, ação do plano, a ficha fica?]
const CASOS = [
  ['posse do nome no laboratório', "Scientists examined the samples. The evidence in Crane's truck now connected his pickup to one single tree.", 'scientists examining plant samples', 'Scientists in lab coats examine two seed samples under bright lights.', false],
  ['posse com apóstrofo curvo', 'Researchers compared the fibers with Crane’s jacket for three weeks.', 'laboratory', 'Researchers lean over a microscope in a dim laboratory.', false],
  ['assunto: a man named', 'Alma Reyes was found at dawn. Nearby, detectives discovered a pager linked to a man named Victor Crane.', 'desert police investigation', "Detectives gather around a scene in the desert, examining the ground where Alma Reyes's body was found, a pager glinting nearby.", false],
  ['assunto: evidence against', 'Slowly, detectives built the evidence against Crane.', 'office at night', 'Detectives pin maps to a wall in a smoky office.', false],
  ['assunto: linked to', 'The officers traced the number back to Victor Crane.', 'phone records', 'Police officers read long phone records at a desk.', false],
  ['ele age', 'Crane walked into the laboratory and asked for coffee.', 'laboratory', 'Scientists in lab coats look up from a microscope.', true],
  ['ele sofre a ação', 'At dawn, officers arrested Crane outside his house.', 'house at dawn', 'Police officers surround a small house at dawn.', true],
  ['o pronome é dele', "Scientists examined Crane's truck while he waited outside.", 'laboratory', 'Scientists in lab coats examine two seed samples.', true],
  ['a ação mostra ele', "The evidence in Crane's truck was enough.", 'courtroom', 'Crane lowers his head while officers stand behind him.', true],
  ['uma menção é dele agindo', "The detectives opened Crane's truck. Crane said nothing.", 'garage', 'Detectives search a pickup truck in a garage.', true],
  ['ninguém mais na ação', "The evidence in Crane's truck was small.", 'truck bed', 'Two seedpods lie in the bed of a pickup truck.', true],
  ['espanhol não muda', 'Los científicos compararon la prueba con la camioneta de Crane.', 'laboratorio', 'Scientists in lab coats examine two seed samples.', true],
]
const VISUAIS = [
  ['A dirt bike speeds along a rugged trail, kicking up dust under the bright sun.', /One rider in riding gear and a closed helmet rides it/], ['A motorcycle roars down an empty highway at dusk', /One rider/], ['a red bicycle slowly crosses the old bridge', /One rider is on it/],
  ['A small kayak glides across a still lake at dawn.', /One person paddles it/], ['a snowmobile races over the ridge', /closed helmet/],
  ['A motorcycle parked outside a diner in the rain.', null], ['An abandoned bicycle leaning on a wall', null], ['A riderless motorcycle speeds along the road, a ghost story.', null], ['A pickup truck speeds along a desert road.', null], ['Wild horses gallop across the plain.', null],
  ['A dusty road and a broken bike under a bush.', null], ['An empty motorcycle rolls and moves by itself.', null], ['Waves rush at the shore at sunset.', null],
]
function suite(f = {}) {
  const load = carrega(f), { fichaSoOndeCita } = load(FICHA), { quemMonta2812, ajustarPromptsDoElenco, CLAUSULA_SEM_GENTE } = load(AJUSTE)
  const passa = (casos) => fichaSoOndeCita({ planos: casos.map((c) => plano(c.acao)), textos: casos.map((c) => ({ fala: c.fala, marcador: c.marcador })), elenco: [crane], roteiro: casos.map((c) => c.fala).join(' '), umRosto: true })
  for (const [oque, fala, marcador, acao, fica] of CASOS) {
    const r = passa([INTERVISTA, { fala, marcador, acao }])
    assert.equal(r.planos[1].includes(CORPO), fica, oque + ': ' + JSON.stringify(r.relato.sem_ficha)); assert.ok(r.planos[1].includes(acao), oque + ': a ação fica inteira')
    assert.ok(r.planos[0].includes(CORPO), oque + ': a entrevista continua com ele')
    if (!fica) assert.equal(r.relato.sem_ficha.map((x) => x.plano + ' ' + x.motivo).join(), '2 outro_age', oque)
  }
  // só neste plano ele é citado: a ficha não some do filme
  const [, fala, marcador, acao] = CASOS[0]; assert.ok(passa([{ fala, marcador, acao }]).planos[0].includes(CORPO), 'único plano: nada muda')
  for (const [v, quer] of VISUAIS) { const q = quemMonta2812(v); if (quer) assert.match(q ?? '', quer, v); else assert.equal(q, null, v) }
  const filme = ajustarPromptsDoElenco({ prompts: ['Shot. ' + VISUAIS[0][0], 'Shot. Two seedpods on the sand.'], visuals: [VISUAIS[0][0], 'Two seedpods on the sand.'], falas: ['It began with a ride in the desert.', 'Two seedpods.'], elenco: [crane] })
  assert.ok(/closed helmet/.test(filme.prompts[0]) && !filme.prompts[0].includes(CLAUSULA_SEM_GENTE.trim()), 'a moto leva piloto, sem "No people"'); assert.ok(filme.prompts[1].includes(CLAUSULA_SEM_GENTE.trim()), 'a cena de objeto continua sem gente'); assert.equal(filme.semGente.join(), '2')
}
suite()
const muda = (arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return [de, { [arq]: t.replace(de, () => para) }] }
const MUTANTES = [
  muda(FICHA, 'NOME_NAO_E_PRESENCA_2812: boolean = true', 'NOME_NAO_E_PRESENCA_2812: boolean = false'), muda(FICHA, 'POSSE_2812_RE.test(depois) || ', ''), muda(FICHA, ' || ASSUNTO_2812_RE.test(antes)', ''), muda(FICHA, 'mencoes.every(', 'mencoes.some('),
  muda(FICHA, 'nomeSoDeAssunto2812(textos[k], p) && ', ''), muda(FICHA, 'outroAgeSemOPersonagem0312(semCorpoDeOutro2812(plano, p), p))', 'true)'), muda(FICHA, 'semCorpoDeOutro2812(plano, p), p))', 'plano, p))'), muda(FICHA, "if (soCitado.some(Boolean) && c.some((x, k) => x && !soCitado[k])) soCitado.forEach((t, k) => { if (t) { c[k] = false; porOutro0312[k]", "if (soCitado.some(Boolean)) soCitado.forEach((t, k) => { if (t) { c[k] = false; porOutro0312[k]"),
  muda(AJUSTE, ' || PARADO_2812_RE.test(visual)', ''), muda(AJUSTE, 'if (monta) return out.includes(monta.trim())', 'if (false) return out.includes(monta!.trim())'), muda(AJUSTE, 'if (m[2]) return', 'if (false) return'),
]
const vivos = []
for (const [de, f] of MUTANTES) { let caiu = false; try { suite(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 90)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log('ok: ' + CASOS.length + ' planos, ' + VISUAIS.length + ' cenas com montaria, ' + MUTANTES.length + ' contraprovas reprovadas')
