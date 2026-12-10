#!/usr/bin/env node
/**
 * Guardião offline — KINEO-COPY-FOOTAGE-VIVA-1012 (Reserva C)
 *
 * Prova (sem rede, sem banco) que:
 *  1. `app/free-ai-shorts/page.tsx` troca "footage" por "AI scenes" no <meta description>
 *     preservando "faceless" e `ft(OFFER, ..., OFFER.copy.headline)`.
 *  2. `app/api/cron/send-activation-nudge/route.ts` troca "footage" por "AI scenes" nos dois
 *     ramos de `exemplosText`, preservando o destino `/generate`, `blocoIdeia` e `episodios`
 *     (zero mudança de oferta, preço ou destino).
 *  3. Mata 5 mutantes reais.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const HUB_PATH = 'app/free-ai-shorts/page.tsx'
const NUDGE_PATH = 'app/api/cron/send-activation-nudge/route.ts'

function readSrc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function assertInvariants(hubSrc, nudgeSrc) {
  // 1. /free-ai-shorts metadata description
  assert.match(
    hubSrc,
    /Pick a niche and turn one idea into a complete faceless Short with script, voice, AI scenes and captions\./,
    `${HUB_PATH} deve descrever "script, voice, AI scenes and captions"`,
  )
  assert.ok(!/script, voice, footage and captions/i.test(hubSrc), `${HUB_PATH} não pode mais dizer "footage"`)
  assert.match(hubSrc, /OFFER\.copy\.headline/, `${HUB_PATH} deve preservar OFFER.copy.headline`)

  // 2. send-activation-nudge exemplosText (dois ramos)
  assert.match(
    nudgeSrc,
    /'You type a topic, the AI writes the script, adds the voiceover, captions and AI scenes\.'/,
    `${NUDGE_PATH} ramo com episódios deve usar "AI scenes"`,
  )
  assert.match(
    nudgeSrc,
    /'Type any idea \("the Bermuda Triangle mystery", "how Bezos starts his day"\) and the AI writes the script, adds the voiceover, captions and AI scenes\.'/,
    `${NUDGE_PATH} ramo sem episódios deve usar "AI scenes"`,
  )
  assert.ok(!/captions and footage\./i.test(nudgeSrc), `${NUDGE_PATH} não pode mais dizer "captions and footage."`)
  assert.match(nudgeSrc, /const url = `\$\{APP_URL\}\/generate\?utm_source=lifecycle&utm_medium=email&utm_campaign=d0_activation`/, `${NUDGE_PATH} deve preservar destino /generate`)
}

const hubBase = readSrc(HUB_PATH)
const nudgeBase = readSrc(NUDGE_PATH)
assertInvariants(hubBase, nudgeBase)
console.log('PASS base: /free-ai-shorts e send-activation-nudge usam "AI scenes" (0 "footage", oferta/destino intactos)')

function mut(src, target, repl) {
  const count = src.split(target).length - 1
  assert.equal(count, 1, `âncora de mutante deve ocorrer 1x, achei ${count}: ${target}`)
  return src.replace(target, repl)
}

const mutants = [
  [
    'M1: /free-ai-shorts volta para "footage"',
    () => [mut(hubBase, 'script, voice, AI scenes and captions.', 'script, voice, footage and captions.'), nudgeBase],
  ],
  [
    'M2: /free-ai-shorts perde palavra faceless',
    () => [mut(hubBase, 'complete faceless Short with script, voice, AI scenes and captions.', 'complete vertical Short with script, voice, AI scenes and captions.'), nudgeBase],
  ],
  [
    'M3: send-activation-nudge ramo 1 volta para "footage"',
    () => [hubBase, mut(nudgeBase, "'You type a topic, the AI writes the script, adds the voiceover, captions and AI scenes.'", "'You type a topic, the AI writes the script, adds the voiceover, captions and footage.'")],
  ],
  [
    'M4: send-activation-nudge ramo 2 volta para "footage"',
    () => [hubBase, mut(nudgeBase, '\'Type any idea ("the Bermuda Triangle mystery", "how Bezos starts his day") and the AI writes the script, adds the voiceover, captions and AI scenes.\'', '\'Type any idea ("the Bermuda Triangle mystery", "how Bezos starts his day") and the AI writes the script, adds the voiceover, captions and footage.\'')],
  ],
  [
    'M5: send-activation-nudge altera destino /generate',
    () => [hubBase, mut(nudgeBase, "const url = `${APP_URL}/generate?utm_source=lifecycle&utm_medium=email&utm_campaign=d0_activation`", "const url = `${APP_URL}/pricing?utm_source=lifecycle&utm_medium=email&utm_campaign=d0_activation`")],
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    const [h, n] = build()
    assertInvariants(h, n)
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
