#!/usr/bin/env node
// KINEO-ENQUADRAMENTO-CABE-2612 — lê a linha final que o gerador de vídeo recebe, em dez histórias inventadas, e procura o que briga com a cena:
//   L · enquadramento que não cabe na ação (bem de perto em quem se vira, sujeito pequeno em quem pega um objeto), plano por cima do que o roteiro já disse, "outro lugar" sem o roteiro
//       mudar, fecho fora da última parte, duas regras de embalagem. Nas linhas dos blocos, nos textos curtos, nas fotos e no filme grátis.
//   A · frases de fora das histórias, para a regra não valer só para o que ela já viu.   R · a rota.   M · contraprovas. Rodar: node scripts/test-plano-cabe-na-acao-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { brigas, montadorDaLinhaFinal } from './test-support/linha-final-2612.mjs'
import { HISTORIAS_2612 } from './test-support/historias-2612.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const E = 'lib/cinematic/enquadramento2612.ts', K = 'lib/cinematic/cenaKling4.ts', Q = 'lib/cinematic/filmQuality.ts', P = 'lib/cinematic/planoPorParte2412.ts', B = 'lib/cinematic/embalagemDoMaterial2612.ts', S = 'lib/cinematic/superficieSemTexto.ts', G = 'lib/cinematic/veoShots.ts', F = 'lib/cinematic/shotFidelity.ts'
const le = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PERTO = 'Extreme close-up on a telling detail of the subject', LONGE = 'Wide establishing shot, subject small against a vast environment', COSTAS = 'Rear three-quarter view following the subject forward'
const NAO_E_DETALHE = ['June holds one headphone to her ear and slowly turns toward a steel door', 'the desk lamp and every dial go dark around June', 'Nora picks up a small old photograph from a white pillow', 'Amir unlocks a rusty gate with an old key', 'She pours tea into a chipped cup', 'The letter burns in the fireplace', 'The old photograph falls from the wall as the house shakes',
  'Candles go out one after another', 'The key turns by itself in the lock', 'the ring rolls across the floor and under the bed', 'A cup of coffee trembles as the train passes', 'Maps cover every wall of the room', 'A book lies open in front of a sleeping child', 'A flower field stretches to the horizon', 'A ring of fire surrounds the lion', 'A plate of pasta on a table for two in a crowded restaurant', 'the watchman patrols the pier', 'Marta, um relógio na mão, olha para a porta', 'una mano toca la puerta', 'Nora beside old letters on the table', 'every candle on the table goes out', 'a ring on the floor as the house shakes', 'A photo on a table. Nora picks it up and runs outside.', 'His hands grab the woman and pull her out the door.', 'A hand slams the door shut', 'a brass key beside a sleeping child', '']
const DETALHE = ['a cracked pocket watch on a velvet cloth', 'two gold rings on a wooden table', 'his trembling hands', 'A single red petal on the snow', 'a brass key in an open palm', 'a torn photograph on the floor', 'wrinkled fingers hover above piano keys', 'a spoonful of dark red sauce', 'a silver ring resting in white sand.', 'A brass key rests on a table']
const NAO_E_ABERTA = ['Marcus wipes the wet window of the train', 'Nils lights a huge lamp at the top of a lighthouse', 'a brass key on a kitchen table', 'The man reads in the park', 'a tall green door', 'Clara walks into the small kitchen.', 'A man runs across the cramped bedroom.', 'A guard steps into the prison cell.', 'Ida walks across a kitchen', 'Nils lights a huge lamp on the beach', 'Clara walks down a narrow street']

const O = 'lib/cinematic/omniMultiBloco0612.ts'
const anterior = createOfflineLoader({ source:(f,t)=>f===O?t.replace('if (!eixo || !repetido) return','return'):t })
const brutas = montadorDaLinhaFinal(anterior)
const eixos = anterior('lib/cinematic/klingShots.ts').KLING25_SHOT_AXES.map((_,i)=>anterior(K).eixoCurtoKling4(i)+'. ')
const numeros = { linhas: 0, com: 0, repetidas: 0 }
function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => (f[rel] ? f[rel](t.replace(/\r\n/g, '\n')) : t) }), linhas = montadorDaLinhaFinal(load), M = load(E)
  numeros.linhas = 0; numeros.com = 0; numeros.repetidas = 0
  // L
  for (const h of HISTORIAS_2612) {
    const r = linhas(h), g = linhas({ ...h, juntas: Math.ceil(h.partes.length / 3) }, { gratis: true })
    assert.equal(r.linhas.length, h.partes.length, h.id + ': uma linha por parte')
    const origem = brutas(h).linhas
    let ultimo
    for (const [i,l] of r.linhas.entries()) {
      const eixo = eixos.find(e=>origem[i].includes(e))
      const repetido = eixo && eixo===ultimo
      assert.equal(l,repetido ? origem[i].replace(eixo,'') : origem[i],h.id+' plano '+i)
      if(repetido) numeros.repetidas++
      ultimo = repetido ? undefined : eixo
    }
    for (const l of r.linhas) { numeros.linhas++; if (/ (?:shot|view|close-up)[ ,]/i.test(l.slice(0, 110).replace(/\(shot \d+, hard cut\)/, ''))) numeros.com++ }
    for (const [onde, x] of [['blocos', r.linhas], ['curtas', r.curtas], ['fotos', r.fotos], ['grátis', g.linhas], ['grátis curtas', g.curtas], ['grátis fotos', g.fotos]]) assert.deepEqual(brigas(h, x), [], `${h.id} · ${onde}`)
  }
  assert.ok(numeros.repetidas > 0 && (numeros.com + numeros.repetidas) * 3 >= numeros.linhas, 'a câmera cobre um terço antes do corte e só repetições adjacentes saem')
  // A
  for (const t of NAO_E_DETALHE) assert.equal(M.enquadramentoCabe2612(PERTO, t), false, 'não é detalhe: ' + t)
  for (const t of DETALHE) { assert.equal(M.enquadramentoCabe2612(PERTO, t), true, 'é detalhe: ' + t); assert.equal(M.enquadramentoCabe2612(LONGE, t), false, 'não é aberta: ' + t) }
  for (const t of NAO_E_ABERTA) assert.equal(M.enquadramentoCabe2612(LONGE, t), false, 'não é aberta: ' + t)
  for (const t of ['an empty theatre with one light on the seats', 'the night train rushes through a forest', 'Ida hurries through a snowy park']) assert.equal(M.enquadramentoCabe2612(LONGE, t), true, 'é aberta: ' + t)
  assert.deepEqual([M.enquadramentoCabe2612(COSTAS, 'June walks down a hallway'), M.enquadramentoCabe2612(COSTAS, 'June sits at a desk'), M.enquadramentoCabe2612(COSTAS, 'Elena crosses her arms in anger.'), M.enquadramentoCabe2612(COSTAS, 'Flies buzz over the plate.'), M.enquadramentoCabe2612(COSTAS, 'Elena crosses the bridge.')], [true, false, false, false, true])
  for (const t of ['close-up of June pressing her headphones', 'Nora walks down a hallway, seen from behind', 'over the shoulder of Yara', 'June from above, asleep']) for (const x of [PERTO, LONGE, 'Medium shot, subject centered and clearly readable']) assert.equal(M.enquadramentoCabe2612(x, t), false, 'o roteiro já disse: ' + t)
  // a ficha, a época e as proteções do plano não são a cena
  assert.equal(M.enquadramentoCabe2612(PERTO, `Film visual medium: photorealistic. Period setting: 1962. two gold rings on a wooden table. Identity: Tomas, a man who walks and turns. no readable text, letters. Every page is clean blank paper.`), true)
  for (const [a, b, x] of [['A man walks on a beach', 'The man stands in a dark cave', true], ['Ida kneads bread in a small bakery', 'Ida sits in a snowy park', true], ['June in a radio station at night', 'June stands facing a steel door', false], ['Ida in her bakery', 'Ida at the shop door', false], ['A boy on a boat at sea', 'The boy on the deck of the ship', false], ['Nora in a motel room', 'Nora in the motel hallway', false], ['A cook in a restaurant', 'The cook in the kitchen', false], ['Mara walks on a beach', 'Mara holds the lantern under the moon', false], ['Mara walks on a beach', 'An astronaut stands on the moon', true], ['Ida in a small bakery', 'Ida waves as a train passes', false]]) assert.equal(M.mudouDeLugar2612(a, b), x, `${a} → ${b}`)
  // o plano que só planoQueACenaJaTem conhece ("the camera pans") também é do roteiro
  { const C = load(K), estilo = load('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x'), curto = (x) => C.promptDaCenaKling4('Film visual medium: photorealistic, ultra-detailed. ' + x, estilo, 0); assert.ok(!curto('The camera pans across a green hill.').includes('Medium shot')); assert.ok(curto('Ida walks across a green hill.').includes('Medium shot')) }
  { const C = load(K), estilo = load('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x'), f3 = (x) => C.eixosDoFilmeGratis(['Ida opens a door.', x, 'Ida smiles.'], estilo)[1]; assert.equal(f3('A bridge viewed from below.'), 'A bridge viewed from below.', 'o plano dito fica intocado'); assert.match(f3('A brass key rests on a table.'), /^Close-up on a telling detail/) }
  // última cena com duas partes: o fecho é só da última, e as duas formas dele saem
  for (const fecho of ['final moment of the story, a different angle from the opening shot, showing how it ends, ', 'final moment of the story, a different place and angle from the opening shot, showing how it ends, ']) {
    const partes = [['June stands still in the dark room, facing the door', 'Then a knock comes.'], ['a heavy grey steel door in the dark, moonlight under it', 'Open the door, says her own voice.']].map(([pexelsQuery, voiceover]) => ({ pexelsQuery, voiceover }))
    const p = load(P).planosDasPartes2412({ partes, grupo: [0, 1], visualDaCena: partes[0].pexelsQuery + '.', planoPronto: `Film visual medium: photorealistic. ${fecho}${partes[0].pexelsQuery}. no readable text.` })
    assert.deepEqual(p.map((x) => x.prompt.includes('final moment')), [false, true]); assert.equal(p[0].prompt, `Film visual medium: photorealistic. ${partes[0].pexelsQuery}. no readable text.`)
  }
  // Kling 2.5 e Veo passam por outro ponto
  const A = load(G); assert.equal(A.veoApplyShotAxis('June slowly turns toward a steel door.', 2), 'June slowly turns toward a steel door.'); { const longo = 'June slowly turns toward a steel door. ' + 'The room stays quiet and nothing else moves. '.repeat(70), x = A.veoApplyShotAxis(longo, 2); assert.ok(x.length <= 2500 && x.startsWith('June slowly turns'), 'acima do teto também') } assert.match(A.veoApplyShotAxis('two gold rings on a wooden table.', 2), /^Extreme close-up/)
  assert.equal(load(Q).limitarPromptDoFilmeKling25('June slowly turns toward a steel door. ' + 'x y z. '.repeat(500), 2).includes('Extreme close-up'), false, 'o corte do limite não devolve o enquadramento')
  // quem corrige a ação ainda reconhece a cena que a regra deixou sem enquadramento, e só ela
  { const m = 'Photoreal film. ', c = M.cabecalhoDaCena2612; assert.deepEqual([c(m + PERTO + '. June turns.', m, PERTO), c(m + 'June turns.', m, PERTO), c(m + 'two gold rings on a wooden table.', m, PERTO), c('June turns.', m, PERTO)], [m + PERTO + '. ', m, '', '']) }
  { const p = ['Photoreal film. The girl smiles.', 'Photoreal film. The girl lifts the box.']; load(F).restoreObservations(p, ['The girl smiles.', 'A menina observa a caixa.'], { axis: () => PERTO, limit: 415 }); assert.equal(p[1], 'Photoreal film. The girl watches the box.', 'a correção de gesto continua')
    // o filme grátis de 15 s: sem a lista do rodízio, com o plano que entrou no lugar do close
    const g = ['Photoreal film. Medium shot, subject centered and clearly readable. The girl smiles.', 'Photoreal film. Tracking shot gliding alongside the subject, steady lateral travelling. The girl lifts the box.']; load(F).restoreObservations(g, ['The girl smiles.', 'A menina observa a caixa.']); assert.equal(g[1], 'Photoreal film. Tracking shot gliding alongside the subject, steady lateral travelling. The girl watches the box.', 'e no filme grátis') }
  // a frase do material não cabe: a cor lisa sai do mesmo jeito
  const X = load(B), liso = 'A shelf. Every bottle, box and package is one plain solid colour. Mouth closed, no speaking.'
  assert.equal(X.comEmbalagemDoFilme2612(liso, true), 'A shelf. Every bottle, box and package keeps its described material and colour, unprinted. Mouth closed, no speaking.'); assert.equal(X.comEmbalagemDoFilme2612(liso, true, liso.length), 'A shelf. Mouth closed, no speaking.'); assert.equal(X.comEmbalagemDoFilme2612(liso, false), liso)
}
suite()
const { linhas: total, com } = numeros
// R
const rota = le('app/api/generate-video-cinematic/route.ts')
for (const s of ['filmeComMaterial2612([...classicScenePrompts, ...parsedScript.segments.map((s) => s.pexelsQuery), prompt])', 'classicScenePrompts[i] = embalagem2612(classicScenePrompts[i])', '? embalagem2612(daCena) : daCena', 'enquadramentoCabe2612(kling25ShotAxis(sceneIndex), promptDaCena)', '? embalagem2612(daParte, KLING4_PROMPT_MAX) : daParte', 'embalagem2612(comSuperficieNoPlano(p), KLING4_PROMPT_MAX)', 'scene.prompt = comEmbalagemDoFilme2612(scene.prompt, true, 2500)']) assert.equal(rota.split(s).length, 2, 'a rota perdeu: ' + s)
// M
const muda = (f, a, b) => { assert.equal(le(f).split(a).length, 2, 'alvo único: ' + a.slice(0, 80)); return { [f]: (t) => t.replace(a, () => b) } }
const MUTANTES = [
  muda(O, 'eixo === anterior','false'), muda(O, 'eixo === anterior','true'),
  muda(E, "ENQUADRAMENTO_CABE_2612: ModoEnquadramento2612 = 'public'", "ENQUADRAMENTO_CABE_2612: ModoEnquadramento2612 = 'off'"),
  muda(E, 'if (PLANO_DITO_2612.test(cena)) return false', ''), muda(E, 'if (PERTO.test(eixo)) return cenaDeDetalhe2612(cena)', ''), muda(E, 'if (ABERTO.test(eixo)) return cenaAberta(cena)', ''), muda(E, 'if (PELAS_COSTAS.test(eixo)) return ANDA.test(cena)', ''),
  muda(E, 'if (COMECA_COM_NOME.test(c)) return false', ''), muda(E, 'AMBIENTE.test(t) || ', ''), muda(E, ' || OUTRA_HISTORIA.test(depois)', ''), muda(E, 'return PARADA.test(depois) || ', 'return true || '), muda(E, 'if (GENTE.test(depois)) return false', ''), muda(E, ' || GENTE.test(cena) || COMECA_COM_NOME.test(cena)', ''), muda(E, '!TEM_COISA.test(cena) && ', ''),
  muda(E, 'f && !NAO_E_CENA.test(f)', 'f'), muda(E, 'a.size > 0 && b.size > 0 && ', ''), muda(E, 'if (CORPO.test(resto) || GENTE.test(resto) || ANDA.test(resto)) return false', ''), muda(K, 'if (!cabem.length) return p', ''), muda(E, '.matchAll(ONDE)]', '.matchAll(new RegExp(`(${LUGARES.source})`, "gi"))]'), muda(E, "(modo === 'public' ? texto.replace(FECHO_RE_2612, '') : texto)", 'texto'),
  muda(K, ' && enquadramentoCabe2612(eixo, prompt))', ')'), muda(K, '!planoQueACenaJaTem(prompt, style) && ', ''), muda(K, 'lista.filter((f) => enquadramentoCabe2612(FRASE[f], p))', '[...lista]'),
  muda(Q, 'mudouDeLugar2612(variedAdj[0], p)', 'true'), muda(Q, 'return tinha ? ', 'return true ? '), muda(G, 'const cabe = enquadramentoCabe2612(kling25ShotAxis(index), prompt)', 'const cabe = true'), muda(E, '&& !enquadramentoCabe2612(eixo, resto) ? meio', '? meio'), muda(F, 'framing ? prefix : freePrefix', 'prefix'), muda(G, 'cabe ? pronto : kling25StripShotAxis(pronto)', 'pronto'), muda(E, ' && !FORCA.test(depois)', ''), muda(E, ' && !APERTADO.test(cena)', ''), muda(F, 'const full = cabecalhoDaCena2612(shot, medium, framing.axis(i))', "const full = medium + framing.axis(i) + '. '"),
  muda(P, 'ultimo ? antes : semFecho2612(antes)', 'antes'), muda(B, 'if (!temMaterial || typeof', 'if (typeof'), muda(B, 'Array.from(novo).length <= teto ? novo : ', 'true ? novo : '),
]
const vivos = []
MUTANTES.forEach((m, i) => { try { suite(m); vivos.push(i) } catch { /* reprovada, como deve */ } })
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: o enquadramento cabe na ação (${HISTORIAS_2612.length} histórias, ${total} linhas finais, ${com} com enquadramento, 0 brigas, ${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
