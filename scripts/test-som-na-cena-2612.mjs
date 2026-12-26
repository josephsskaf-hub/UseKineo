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
  ['Close-up of two metal reels turning under a lamp, with her voice audible in the background warning about the lights.', 'Close-up of two metal reels turning under a lamp.'], ['A made bed and a glowing wooden radio, as the radio broadcasts her missing status.', 'A made bed and a glowing wooden radio.'],
  ["The knight kneels before the dragon, exclaiming, 'Master!' in the rain.", 'The knight kneels before the dragon in the rain.'], ['A boy stands at the door while a soft voice whispers his name behind him, rain on the glass.', 'A boy stands at the door, rain on the glass.'],
  ['Ida hums at the oven, music playing softly.', 'Ida hums at the oven.'], ['A pilot looks up, shouting: “It’s over!” as snow falls.', 'A pilot looks up as snow falls.'], ['An old man sits by the window while the phone plays a message from his son.', 'An old man sits by the window.'], ['Two sisters hide in a barn, with distant sirens heard across the field, holding hands.', 'Two sisters hide in a barn, holding hands.'], ['An empty hallway lit by one bulb. A voice whispers her name.', 'An empty hallway lit by one bulb.'],
]
const FICA = ['A girl holds a phone to her ear, listening.', 'A radio plays on a shelf beside a sleeping cat.', "The baker's daughter opens the shop's door.", 'She whispers to her sister under a blanket.', 'A crowd claps as the singer bows on stage.', 'He says, "It\'s over," and closes the book.', "Tom reads a sign that says 'Open' above the shop.", "The old man's radio sits in the window as snow falls.", 'A man shouts across the river, arms raised.', 'Footsteps echo.', 'Two men, music playing.', '', 'Uma mulher ouve o rádio, com a voz do pai ao fundo.']
const suite = (f) => { const F = createOfflineLoader({ source: (rel, t) => (f && rel === MOD ? f(t.replace(/\r\n/g, '\n')) : t) })(MOD)
  for (const [a, b] of SAI) { assert.equal(F.semSomNaCena2612(a), b); assert.equal(F.semSomNaCena2612(b), b, 'uma vez só') }
  for (const t of FICA) assert.equal(F.semSomNaCena2612(t), t); assert.equal(F.semSomNaCena2612(SAI[0][0], 'off'), SAI[0][0]); assert.equal(F.semSomNaCena2612(undefined), undefined) }
suite()
const r = lf('app/api/generate-video-cinematic/route.ts'); for (const s of ['!COM_VOZ_NA_CENA_2612.has(visualPolicy) ? best.map((d) => semSomNaCena2612(d)) : best', "if (faladoPedido2511 && typeof COM_VOZ_NA_CENA_2612 !== 'undefined') COM_VOZ_NA_CENA_2612.add(classicVisualPolicy)"]) assert.equal(r.split(s).length, 2, 'a rota perdeu: ' + s)
assert.ok(r.indexOf('COM_VOZ_NA_CENA_2612.add(classicVisualPolicy)') < r.indexOf('? generateCinematicDescriptions('), 'marcado antes da primeira descrição')
const muda = (a, b) => { assert.equal(lf(MOD).split(a).length, 2, 'alvo único: ' + a); return (t) => t.replace(a, () => b) }
const M = [muda("SOM_NA_CENA_2612: ModoSomNaCena2612 = 'public'", "SOM_NA_CENA_2612: ModoSomNaCena2612 = 'off'"), muda("palavras(t) >= 4 ? t : descricao", 't'), muda("\\s+)${FALANDO}", '\\s+|)${DIZ}'), muda('footsteps|sirens?|', ''), muda('(?:broadcasts?|announces?', '(?:announces?'), muda(".replace(/([.!?])[.,;]+/g, '$1')", '')]
const vivos = M.map((m, i) => { try { suite(m); return i } catch { return -1 } }).filter((i) => i >= 0); assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: som na cena (${SAI.length} saem, ${FICA.length} ficam, ${M.length}/${M.length} contraprovas reprovadas)`)
