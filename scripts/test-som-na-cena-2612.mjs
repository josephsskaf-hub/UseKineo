#!/usr/bin/env node
// KINEO-SOM-NA-CENA-2612 — no filme narrado, o que só se ouve sai da descrição da cena; o que se vê fica. Frases inventadas, sem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/cinematic/somNaCena2612.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const SAI = [
  ["Close-up of two metal reels turning under a lamp, with her voice audible in the background warning about the lights.","Close-up of two metal reels turning under a lamp."],
  ["A made bed and a glowing wooden radio, as the radio broadcasts her missing status.","A made bed and a glowing wooden radio."],
  ["The knight kneels before the dragon, exclaiming, 'Master!' in the rain.","The knight kneels before the dragon in the rain."],
  ["A boy stands at the door while a soft voice whispers his name behind him, rain on the glass.","A boy stands at the door, rain on the glass."],
  ["A pilot looks up, shouting: “It’s over!” as snow falls.","A pilot looks up as snow falls."],
  ["A teacher points at the board, asking \"What is this?\" as hands go up.","A teacher points at the board as hands go up."],
  ["A paper dragon floats over the valley, its voice echoing softly.","A paper dragon floats over the valley."],
  ["A small robot bows to the old gardener, exclaiming, 'Captain!'","A small robot bows to the old gardener."],
  ["Two brothers jump off the pier, waving and shouting 'Goodbye!'","Two brothers jump off the pier, waving."],
  ["A grandmother opens the door in her slippers, murmuring 'Come in, little one'.","A grandmother opens the door in her slippers."],
  ["A diver looks up through green water, with Maya's distant voice heard above.","A diver looks up through green water."],
]
// som que não é voz, tela, gesto e o que vem depois de "and": a frase fica inteira
const FICA = [
  "A girl hugs her teddy bear as a voice whispers her name just before the lights go out.",
  "The driver grips the wheel as the radio broadcasts a warning just before the bridge collapses.",
  "A guard looks up as the radio announces the storm until the window breaks.",
  "A cat hides as a deep voice calls its name after the door slams.",
  "A dragon, its voice echoing softly.",
  "Leo waits at the gate, a voice calling his name from the house, a dog at his feet.",
  "The audience applauds as the speaker announces the winner and hands her the trophy.",
  "The whole audience applauds as the speaker announces the winner.",
  "A couple dances with music playing and the candles lit around them.",
  "She wipes the counter while the old radio plays jazz and steam rises from her mug.",
  "Leo waits at the old gate, a voice calling his name and waking the dog.",
  "A family sits at dinner while the old radio plays as it glows in the dark.",
  "A boy sits up in bed while a soft voice whispers his name and pulls the blanket.",
  "She closes her eyes while listening to the voices singing.",
  "The dog runs to the voice calling from the porch.",
  "An actor on stage, shouting his lines at the crowd.",
  "A girl enters the room and dances to the music playing softly.",
  "A girl crosses the room while dancing to the music playing softly.",
  "A crowd runs from the sirens echoing across the square.",
  "Nora turns toward the window as a man near the radio plays cards.",
  "A singer leans into the microphone, holding a smiling voice whispers note.",
  "A couple dances in the living room with music playing softly and candles burning.",
  "A couple dances with candles burning, flowers on the table and music.",
  "Two friends laugh as a dog and a voice calls them home.",
  "She smiles while a man or his voice singing fills the hall.",
  "He walks into the dark room while the TV plays a soccer match glowing blue across his face.",
  "She kneels on the floor while her phone plays a video of her daughter.",
  "A boy lies on the rug while the television plays cartoons and his dog sleeps beside him.",
  "Nora walks down the alley, and footsteps echoing behind her make her spin around and drop her keys.",
  "A child hides under the bed, while distant sirens fading outside cast red flashes on the ceiling.",
  "In the dark hallway a voice calls out and she turns toward the stairs.",
  "He enters the dark kitchen with a lantern, and his voice echoing off the tiles startles a cat.",
  "A couple dances with music playing and candles lit around them.",
  "A crowd with their voices calling fills the square.",
  "The door opens. A voice says hello and a man steps in.",
  "A girl holds a phone to her ear, listening.",
  "A radio plays on a shelf beside a sleeping cat.",
  "The baker's daughter opens the shop's door.",
  "She whispers to her sister under a blanket.",
  "A crowd claps as the singer bows on stage.",
  "He says, \"It's over,\" and closes the book.",
  "Tom reads a sign that says 'Open' above the shop.",
  "The old man's radio sits in the window as snow falls.",
  "A man shouts across the river, arms raised.",
  "Footsteps echo.",
  "Two men, music playing.",
  "",
  "Uma mulher ouve o rádio, com a voz do pai ao fundo.",
  "Ida hums at the oven, music playing softly.",
  "An old man sits by the window while the answering machine plays a message from his son.",
  "Two sisters hide in a barn, with distant sirens heard across the field, holding hands.",
  "An empty hallway lit by one bulb. A voice whispers her name.",
  "A couple dances in the living room with candles burning and music playing softly.",
  "A boy eats soup while his dog sleeps and a distant siren echoing outside, rain on the glass.",
  "A boy taps his foot and hums along with the song playing.",
  "A girl sits by the window, with soft music playing as she sketches her dog in a notebook.",
  "She wipes the counter while the old radio plays jazz and her dog sleeps on the mat.",
  "A crowd waits on the platform as the loudspeaker announces a train.",
  "A musician sits on a park bench with a violin, music playing softly while children gather around.",
  "Two detectives lean forward as the recording plays on the monitor showing a red car fleeing the scene.",
  "The guests watch silently as the speakers announce the winners, bow and leave the stage.",
  "A farmer listens as the radio announces rain and waves at the sky.",
]
const suite = (f) => { const F = createOfflineLoader({ source: (rel, t) => (f && rel === MOD ? f(t.replace(/\r\n/g, '\n')) : t) })(MOD)
  for (const [a, b] of SAI) { assert.equal(F.semSomNaCena2612(a), b); assert.equal(F.semSomNaCena2612(b), b, 'uma vez só') }
  for (const t of FICA) assert.equal(F.semSomNaCena2612(t), t); assert.equal(F.semSomNaCena2612(SAI[0][0], 'off'), SAI[0][0]); assert.equal(F.semSomNaCena2612(undefined), undefined) }
suite()
const r = lf('app/api/generate-video-cinematic/route.ts'); for (const s of ['!COM_VOZ_NA_CENA_2612.has(visualPolicy) ? best.map((d) => semSomNaCena2612(d)) : best', "if (faladoPedido2511 && typeof COM_VOZ_NA_CENA_2612 !== 'undefined') COM_VOZ_NA_CENA_2612.add(classicVisualPolicy)"]) assert.equal(r.split(s).length, 2, 'a rota perdeu: ' + s)
assert.ok(r.indexOf('COM_VOZ_NA_CENA_2612.add(classicVisualPolicy)') < r.indexOf('? generateCinematicDescriptions('), 'marcado antes da primeira descrição')
const muda = (a, b) => { assert.equal(lf(MOD).split(a).length, 2, 'alvo único: ' + a); return (t) => t.replace(a, () => b) }
const M = [muda("SOM_NA_CENA_2612: ModoSomNaCena2612 = 'public'", "SOM_NA_CENA_2612: ModoSomNaCena2612 = 'off'"), muda('palavras(t) >= 4 ? t : descricao', 't'), muda("!/[.!?]$/.test(t)) t += '.'", "false) t += '.'"), muda('${DONO}(?:voices?|whispers?)', '(?:[^,.]+ )?(?:voices?|whispers?)'), muda('and|or|but|as|while|when|whenever|before', 'or|but|as|while|when|whenever|before'), muda('|before|after|until|', '|'), muda('}(?![\\\\p{L}])${CAUDA}|', '}(?![\\\\p{L}])${ATE}|'), muda('radio\\\\s+(?:broadcasts?|announces?|says?)', '(?:radio|speakers|recording)\\\\s+(?:broadcasts?|announces?|says?|plays?)'), muda('|\\\\s+(?:as|while|when)\\\\s+(?!its?\\\\s))', '|\\\\s)'), muda(")${FALANDO}", "|\\\\s+)(?:says?|${FALANDO})")]
const vivos = M.map((m, i) => { try { suite(m); return i } catch { return -1 } }).filter((i) => i >= 0); assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: som na cena (${SAI.length} saem, ${FICA.length} ficam, ${M.length}/${M.length} contraprovas reprovadas)`)
