// KINEO-CRITICO-ORIENTACAO-NUDEZ-0612 — projeção histórica exata da camada 06/12 em lib/cinematic/criticoStill.ts.
// Só para guardiões históricos (test-critico-observa-0911 e cadeia desfaz-critico-observa-0911); nunca usar em lib/app.
// Edição desconhecida, parcial ou a mais continua reprovando com "fonte divergente".
import { createHash } from 'node:crypto'
import { semContaObjeto2612 } from './desfaz-conta-objeto-2612.mjs' // KINEO-CONTA-O-OBJETO-2612 — a camada mais nova sai primeiro, com recibo exato

const FILE = 'lib/cinematic/criticoStill.ts'
const MARCA = 'KINEO-CRITICO-ORIENTACAO-NUDEZ-0612'
const BEFORE_SHA = '97ef8a88b009842fa65cdee63e002595d25222f15f08598d8d07908e1443c11c'
const AFTER_SHA = 'fd449044000858f04f66c337bca0d639e4045fc05fb531b047575b66be267ad6'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const sha = (t) => createHash('sha256').update(t).digest('hex')
const rel = (f) => String(f ?? '').replace(/\\/g, '/')

const HUNKS = [
  {
    after: `// KINEO-CRITICO-ORIENTACAO-NUDEZ-0612 [Missão 10x · 06/12: 0512-1846/0512-1029 quadro girado 90° + 0612-0559 busto/figura sem roupa]:
// Faz o crítico do still (modos observador e veredito) reprovar explicitamente como "artifact" (artefato):
// (a) quadro inteiro girado 90° de lado ou de ponta-cabeça (horizonte vertical); (b) pessoa ou estátua/escultura nua ou sem roupa.
// Na regeração, reforça instrução POSITIVA ("upright photograph with a level horizontal horizon ... any visible figure fully clothed"),
// sem nomear "statue" nem usar palavras negativas. Chave desligada = origin/main 0982cde96 byte a byte.
export const CRITICO_ORIENTACAO_NUDEZ_0612: boolean = true
const PROBLEMA_ORIENTACAO_NUDEZ_0612: Record<string, ProblemaStill> = { rotated: 'artefato', sideways: 'artefato', orientation: 'artefato', upside_down: 'artefato', nudity: 'artefato', nude: 'artefato', unclothed: 'artefato', naked: 'artefato' }
// KINEO-CRITICO-OBJETO-FLUTUANDO-0612 [Item 18 · 06/12 · caso real 0512-1833 Kapa]:
// Reprova como "artifact" (artefato) objetos/placas flutuando no ar ou desconectados desafiando a gravidade
// (ex.: placa de madeira flutuando sobre o mar em 00:00–00:02 de 0512-1833). Chave false = b35946cce byte a byte.
export const CRITICO_OBJETO_FLUTUANDO_0612: boolean = true
const PROBLEMA_OBJETO_FLUTUANDO_0612: Record<string, ProblemaStill> = { floating: 'artefato', floating_object: 'artefato', levitating: 'artefato', disconnected: 'artefato', disconnected_object: 'artefato' }
const PROBLEMA_DO_MODELO: Record<string, ProblemaStill> = { anatomy: 'anatomia', text: 'texto', subject: 'sujeito', artifact: 'artefato', mascot: 'sujeito', missing: 'sujeito', missing_character: 'sujeito' } // KINEO-JUIZ-REFAZ-2810 — "mascot"/"missing" (se o modelo os escrever) são SUJEITO errado; era: só os 4`,
    before: `const PROBLEMA_DO_MODELO: Record<string, ProblemaStill> = { anatomy: 'anatomia', text: 'texto', subject: 'sujeito', artifact: 'artefato', mascot: 'sujeito', missing: 'sujeito', missing_character: 'sujeito' } // KINEO-JUIZ-REFAZ-2810 — "mascot"/"missing" (se o modelo os escrever) são SUJEITO errado; era: só os 4`,
  },
  {
    after: `const STILL_CRITIC_IDENTIDADE_BASE_0612 = // KINEO-META95-PERSONAGEM-2010
  ' When a CHARACTER REFERENCE image is given, also apply (5) IDENTITY — the named character in the still is CLEARLY a different character from the reference: another species or kind of creature, a different sex or apparent age group, a clearly different body shape, different fur/skin/scale colour, different hair or a different outfit (a different pose, angle, expression, lighting or background is fine; the reference is a design sheet, not the shot). ' + // KINEO-META95-PERSONAGEM-2010
  'For (5) use the issue name "identity". Deliberate anatomy of a creature or mythical figure shown in the reference, such as the demon king Ravan with ten heads, is its identity and is not an anatomy defect.' // KINEO-META95-PERSONAGEM-AJUSTE-2010 — integração 21/10 (ideia da versão Codex): as 10 cabeças do Ravan não são defeito de anatomia; era: 'For (5) use the issue name "identity".'
export const STILL_CRITIC_IDENTIDADE = CRITICO_ORIENTACAO_NUDEZ_0612
  ? STILL_CRITIC_IDENTIDADE_BASE_0612 +
    ' Also flag as "artifact" if the entire image or horizon is rotated 90 degrees sideways or upside-down (gravity pulling left/right/up), or if any human figure or statue/sculpture is nude or unclothed.' +
    (CRITICO_OBJETO_FLUTUANDO_0612 ? ' Also flag as "artifact" any floating or disconnected objects defying gravity (such as a sign, board or prop hovering unsupported in mid-air).' : '')
  : STILL_CRITIC_IDENTIDADE_BASE_0612`,
    before: `export const STILL_CRITIC_IDENTIDADE = // KINEO-META95-PERSONAGEM-2010
  ' When a CHARACTER REFERENCE image is given, also apply (5) IDENTITY — the named character in the still is CLEARLY a different character from the reference: another species or kind of creature, a different sex or apparent age group, a clearly different body shape, different fur/skin/scale colour, different hair or a different outfit (a different pose, angle, expression, lighting or background is fine; the reference is a design sheet, not the shot). ' + // KINEO-META95-PERSONAGEM-2010
  'For (5) use the issue name "identity". Deliberate anatomy of a creature or mythical figure shown in the reference, such as the demon king Ravan with ten heads, is its identity and is not an anatomy defect.' // KINEO-META95-PERSONAGEM-AJUSTE-2010 — integração 21/10 (ideia da versão Codex): as 10 cabeças do Ravan não são defeito de anatomia; era: 'For (5) use the issue name "identity".'`,
  },
  {
    after: `  const mapa0612 = {
    ...PROBLEMA_DO_MODELO,
    ...(CRITICO_ORIENTACAO_NUDEZ_0612 ? PROBLEMA_ORIENTACAO_NUDEZ_0612 : {}),
    ...(CRITICO_OBJETO_FLUTUANDO_0612 ? PROBLEMA_OBJETO_FLUTUANDO_0612 : {}),
  }
  const problemas = Array.from(new Set(lista.map((x) => (comIdentidade ? { ...mapa0612, ...PROBLEMA_IDENTIDADE } : mapa0612)[String(x ?? '').trim().toLowerCase()]).filter((x): x is ProblemaStill => Boolean(x)))) // KINEO-META95-PERSONAGEM-2010 — era: só PROBLEMA_DO_MODELO`,
    before: `  const problemas = Array.from(new Set(lista.map((x) => (comIdentidade ? { ...PROBLEMA_DO_MODELO, ...PROBLEMA_IDENTIDADE } : PROBLEMA_DO_MODELO)[String(x ?? '').trim().toLowerCase()]).filter((x): x is ProblemaStill => Boolean(x)))) // KINEO-META95-PERSONAGEM-2010 — era: só PROBLEMA_DO_MODELO`,
  },
  {
    after: `const STILL_CRITIC_SISTEMA_OBSERVA_BASE_0612 =
  'You inspect ONE still image that will become the first frame of a shot in a narrated short film. First LOOK and REPORT what is actually in the image; do not guess what the film wanted. ' +
  'Report only what you can clearly see. Reply ONLY with JSON: {"seen":"<max 10 words: what the image actually shows>",' +
  '"medium":"photo"|"3d_animation"|"2d_cartoon_or_anime"|"painting_or_illustration"|"toy_plush_doll_figurine_or_clay"|"other" (how the main subject is rendered: a real photographed person or animal is "photo"; a plush toy, doll, figurine or clay model, even when photographed, is "toy_plush_doll_figurine_or_clay"),' +
  '"people_visible":<integer, people whose body or face is clearly visible; ignore tiny distant silhouettes>,' +
  '"anatomy_defect":<true only for a clearly deformed body or face: extra/missing/fused fingers or limbs, melted or duplicated face>,' +
  '"garbled_text":<true only when readable letters, words or numbers appear that are misspelled, nonsense or invented>,' +
  '"artifact":<true only for split screen, collage, panels, border, watermark, merged objects, heavy noise, blank or corrupted image>,' +
  '"subject_kind_ok":<false only when the KIND of main subject is clearly wrong: a different species, object or category than the shot must show (e.g. a car instead of a person, a dog instead of a hen, an empty room when a person or animal must appear), or a cute cartoon mascot, plush toy, chibi or generic smiling creature standing in for a requested person, god, hero, mythical figure or named character. Names cannot be recognised: any person or animal of the requested kind counts as the named character. Pose, angle, framing, hair or clothing details, lighting, and missing secondary details never make it false>,' +
  '"era_violation":<true only when something clearly visible was invented or became common or fashionable only after the stated period: jeans or denim, hoodies, sneakers, puffer jackets, modern streetwear or haircuts, a smartwatch or modern wristwatch, a smartphone, earbuds, a present-day car, LED screens or lights — judge each item against the stated year: anything already common in that year is period-accurate and fine (e.g. in 1997 jeans, hoodies, sneakers and puffer jackets are fine); when unsure it is false; false when no period is stated>,' +
  '"main_person_looks":"<max 6 words: apparent skin tone and facial features of the main person, empty if no person>","origin_mismatch":<compare main_person_looks with the stated origin: true only when a clearly visible main person clearly looks from a different part of the world than the stated origin; false when no origin is stated or when unsure>,' +
  '"reason":"<max 10 words naming the defect, empty if none>"}'
export const STILL_CRITIC_SISTEMA_OBSERVA = CRITICO_ORIENTACAO_NUDEZ_0612
  ? STILL_CRITIC_SISTEMA_OBSERVA_BASE_0612.replace(
      '"artifact":<true only for split screen, collage, panels, border, watermark, merged objects, heavy noise, blank or corrupted image>,',
      '"artifact":<true only for split screen, collage, panels, border, watermark, merged objects, heavy noise, blank or corrupted image, an image rotated 90 degrees sideways or upside-down where gravity pulls sideways, or any nude/unclothed human figure or bare-chested/unclothed statue or sculpture' +
        (CRITICO_OBJETO_FLUTUANDO_0612 ? ', or floating or disconnected objects defying gravity in mid-air without support' : '') +
        '>,',
    )
  : STILL_CRITIC_SISTEMA_OBSERVA_BASE_0612`,
    before: `export const STILL_CRITIC_SISTEMA_OBSERVA =
  'You inspect ONE still image that will become the first frame of a shot in a narrated short film. First LOOK and REPORT what is actually in the image; do not guess what the film wanted. ' +
  'Report only what you can clearly see. Reply ONLY with JSON: {"seen":"<max 10 words: what the image actually shows>",' +
  '"medium":"photo"|"3d_animation"|"2d_cartoon_or_anime"|"painting_or_illustration"|"toy_plush_doll_figurine_or_clay"|"other" (how the main subject is rendered: a real photographed person or animal is "photo"; a plush toy, doll, figurine or clay model, even when photographed, is "toy_plush_doll_figurine_or_clay"),' +
  '"people_visible":<integer, people whose body or face is clearly visible; ignore tiny distant silhouettes>,' +
  '"anatomy_defect":<true only for a clearly deformed body or face: extra/missing/fused fingers or limbs, melted or duplicated face>,' +
  '"garbled_text":<true only when readable letters, words or numbers appear that are misspelled, nonsense or invented>,' +
  '"artifact":<true only for split screen, collage, panels, border, watermark, merged objects, heavy noise, blank or corrupted image>,' +
  '"subject_kind_ok":<false only when the KIND of main subject is clearly wrong: a different species, object or category than the shot must show (e.g. a car instead of a person, a dog instead of a hen, an empty room when a person or animal must appear), or a cute cartoon mascot, plush toy, chibi or generic smiling creature standing in for a requested person, god, hero, mythical figure or named character. Names cannot be recognised: any person or animal of the requested kind counts as the named character. Pose, angle, framing, hair or clothing details, lighting, and missing secondary details never make it false>,' +
  '"era_violation":<true only when something clearly visible was invented or became common or fashionable only after the stated period: jeans or denim, hoodies, sneakers, puffer jackets, modern streetwear or haircuts, a smartwatch or modern wristwatch, a smartphone, earbuds, a present-day car, LED screens or lights — judge each item against the stated year: anything already common in that year is period-accurate and fine (e.g. in 1997 jeans, hoodies, sneakers and puffer jackets are fine); when unsure it is false; false when no period is stated>,' +
  '"main_person_looks":"<max 6 words: apparent skin tone and facial features of the main person, empty if no person>","origin_mismatch":<compare main_person_looks with the stated origin: true only when a clearly visible main person clearly looks from a different part of the world than the stated origin; false when no origin is stated or when unsure>,' +
  '"reason":"<max 10 words naming the defect, empty if none>"}'`,
  },
  {
    after: `  if (sim(j.artifact) || (CRITICO_ORIENTACAO_NUDEZ_0612 && (sim(j.rotated_or_sideways) || sim(j.orientation_defect) || sim(j.unclothed_figure) || sim(j.nudity_defect))) || (CRITICO_OBJETO_FLUTUANDO_0612 && (sim(j.floating_object) || sim(j.disconnected_object)))) problemas.push('artefato')`,
    before: `  if (sim(j.artifact)) problemas.push('artefato')`,
  },
  {
    after: `  artefato: CRITICO_ORIENTACAO_NUDEZ_0612 ? 'One clean, coherent upright photograph with a level horizontal horizon, every object whole, solid and separate, and any visible figure fully clothed.' + (CRITICO_OBJETO_FLUTUANDO_0612 ? ' Every prop and object physically grounded on solid surfaces.' : '') : 'One clean, coherent photograph, every object whole, solid and separate.',`,
    before: `  artefato: 'One clean, coherent photograph, every object whole, solid and separate.',`,
  },
]

export function semCritico0612(source, file) {
  if (typeof source !== 'string' || rel(file) !== FILE) return source
  const text = lf(semContaObjeto2612(source, file)), hash = sha(text)
  if (hash === BEFORE_SHA || !text.includes(MARCA)) return source
  if (hash !== AFTER_SHA) throw Error('desfaz-critico-0612: fonte divergente ' + FILE)
  let result = text
  for (const h of HUNKS) {
    if (result.split(h.after).length !== 2) throw Error('desfaz-critico-0612: trecho ausente/ambiguo ' + FILE)
    result = result.replace(h.after, () => h.before)
  }
  if (sha(result) !== BEFORE_SHA) throw Error('desfaz-critico-0612: resultado divergente ' + FILE)
  return source.includes('\r\n') ? result.replace(/\n/g, '\r\n') : result
}
