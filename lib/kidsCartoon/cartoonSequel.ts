import {
  cartoonCharacters, kidsCharacter, isKidsCartoonDuration, isKidsCartoonLanguage,
  KIDS_IDEA_MAX_CHARS, type KidsCharacterId, type KidsCartoonDuration, type KidsCartoonLanguage,
} from './kidsCartoon'
import type { CartoonReturnDraft } from './cartoonReturnDraft'
import type { SeriesPlan } from './seriesPlan'

export type CartoonMemory = {
  character: KidsCharacterId
  cast: KidsCharacterId[]
  guests?: Guest[]
  ending: string
  language: KidsCartoonLanguage
  duration: KidsCartoonDuration
  captions: boolean
}

type Input = { character: unknown; script: unknown; duration: unknown; language: unknown; captions: unknown }
type Local = 'en' | 'pt' | 'es'

// A name is not a catalog ID. Keep explicit guest descriptions in the delivered
// language. A guest is text only and can never unlock a selectable character.
type Guest = { name: string; kind: string }
const guestIntro = /(?<![\p{L}\p{M}])(\p{Lu}[\p{Ll}\p{M}]{1,19}),?\s+(?:(?:is|é|es)\s+)?(?:the|a|an|o|um|uma|la|el|un|una)\s+(?=([\p{L}\p{M}-]+(?:\s+[\p{L}\p{M}-]+){0,3}))/gu
const species = /^(?:squirrel|chipmunk|rabbit|bunny|fox|dragon|dog|puppy|cat|kitten|bird|bear|cub|owl|mouse|hedgehog|raccoon|frog|turtle|deer|elephant|wolf|dinosaur|capybara|otter|duck|girl|boy|esquil(?:[oa](?:zinh[oa])?|inh[oa])|ardill(?:a|ita)|coelh(?:o|a|inho|inha)|conej(?:o|a|ito|ita)|raposa|zorr[oa]|dragão|dragón|cachorr(?:o|a|inho|inha)|perr(?:o|a|ito|ita)|gat(?:o|a|inho|inha|ito|ita)|pássaro|pájaro|urso|oso|coruja|búho|rato|ratón|elefante|lob[oa]|capivara|capibara|menin[oa]|niñ[oa])$/u
const color = /^(?:golden|brown|red|white|black|blue|pink|orange|yellow|silver|gray|grey|green|dourad[oa]|dorad[oa]|marrom|marrón|castanh[oa]|castañ[oa]|branc[oa]|blanc[oa]|azul|roj[oa]|vermelh[oa])$/u
const modifier = /^(?:tiny|little|small|baby|young|curious|friendly|happy|shy|pequen[oa]|pequeñ[oa])$/u

function narratedGuests(script: string, lead: string) {
  const guests = new Map<string, string>()
  for (const [, name, phrase] of script.matchAll(guestIntro)) {
    if (name === lead || guests.has(name) || /^(?:Then|When|As|And|But|Once|With|Now|Suddenly|Soon|Finally|Even|At|In|On|Como|Com|Cuando|Quando|Então|Después|Depois|Pero|Con|En|Mas|Por|Para|Era|Foi|Uma|The)$/.test(name)) continue
    const words = phrase.toLowerCase().split(/\s+/)
    const at = words.findIndex(word => species.test(word))
    if (at < 0 || at > 2 || !words.slice(0, at).every(word => color.test(word) || modifier.test(word))) continue
    const kind = words.slice(0, at + (color.test(words[at + 1]) ? 2 : 1)).join(' ')
    if (kind.length <= 32) guests.set(name, kind)
  }
  return guests
}

// Use the delivered narration, not the page title or the original example. Kids scripts
// often end with a question for the viewer. Pick the last story beat before it.
export function cartoonMemory(input: Input, coraAllowed = false): CartoonMemory | null {
  const { script, duration, language, captions } = input
  const lead = kidsCharacter(input.character, coraAllowed)
  if (!lead || typeof script !== 'string' || !script.trim() || typeof captions !== 'boolean' ||
      !isKidsCartoonDuration(duration) || !isKidsCartoonLanguage(language)) return null
  const lines = script.trim().split(/(?<=[.!?])\s+|(?<=[。！？])\s*|\n+/u).filter(Boolean)
  const action = lines.filter(line => !/[?？]$/.test(line) && !/^(?:the end|fim|fin)[.!]?$/i.test(line))
  const lesson = /^(?:kindness|sharing|friendship|together we|always remember|a amizade|a bondade|dividir é|la amistad|la bondad|compartir es)\b|\b(?:learn(?:ed|t)|aprendeu|aprenderam|aprendió|aprendieron) (?:that|que)\b/iu
  while (action.length > 1 && lesson.test(action.at(-1)!)) action.pop()
  const last = action.at(-1)
  if (!last?.trim()) return null
  const cast = [lead.id]
  const descriptions = narratedGuests(script, lead.name)
  const words = new Set(script.match(/[\p{L}\p{M}]+/gu))
  for (const friend of cartoonCharacters(coraAllowed)) {
    if (friend.id === lead.id || !words.has(friend.name)) continue
    // In Portuguese a paper kite is also called “pipa”. It isn't a pumpkin guest.
    if (friend.id === 'pipa' && language === 'pt' && /\bpipa (?:de papel|voa|voou)\b/i.test(script) &&
        !/abóbora|chapéu/i.test(script)) continue
    const kind = descriptions.get(friend.name)
    if (kind && !Object.values(friend.kind).some(label => label.toLowerCase() === kind)) continue
    if (!kind && (friend.id === 'mia' || friend.id === 'leo')) {
      descriptions.set(friend.name, '')
      continue
    }
    descriptions.delete(friend.name)
    cast.push(friend.id)
  }
  const guests = Array.from(descriptions, ([name, kind]) => ({ name, kind }))
  return { character: lead.id, cast, ...(guests.length ? { guests } : {}), ending: last.replace(/\s+/g, ' ').trim(), duration, language, captions }
}

type Beat = readonly [string, string]
type Trio = readonly [Beat, Beat, Beat]
type Paths = Record<Local, Trio>
const moon: Paths = {
  en: [
    ['The fallen moon', 'A piece of moonlight falls into a leaf. Can it be carried back to the sky?'],
    ['A second glow', 'A second moon blinks in the trees. It’s a family of lost fireflies.'],
    ['Shadow show', 'Moonlight turns little shadows into giants. Put on a show for the forest.'],
  ],
  pt: [
    ['Um pedaço de lua', 'Um raio de luar cai numa folha. Como levar a luz de volta ao céu?'],
    ['O segundo brilho', 'Outra lua pisca entre as árvores. É uma família de vaga-lumes perdidos.'],
    ['Teatro de sombras', 'O luar cria sombras gigantes. É hora de fazer um teatro para a floresta.'],
  ],
  es: [
    ['Un trozo de luna', 'Un rayo de luna cae en una hoja. ¿Cómo devolver la luz al cielo?'],
    ['Otro destello', 'Otra luna parpadea entre los árboles. Es una familia de luciérnagas perdidas.'],
    ['Teatro de sombras', 'La luna crea sombras gigantes. Es hora de montar una obra para el bosque.'],
  ],
}
const snow: Paths = {
  en: [
    ['The warmest flake', 'One snowflake refuses to melt. Find the little cloud it came from.'],
    ['Tiny tracks', 'Follow a trail of tiny prints to a mitten with a sleepy mouse inside.'],
    ['A snowy surprise', 'Build a tiny snow town. At sunset a window lights up all by itself.'],
  ],
  pt: [
    ['Um floco teimoso', 'Um floco de neve não derrete. De qual nuvenzinha ele veio?'],
    ['Pegadas na neve', 'Siga pegadas até uma luva que virou a cama de um ratinho.'],
    ['Uma luz na neve', 'Numa vila feita de neve, uma janela se acende sozinha ao pôr do sol.'],
  ],
  es: [
    ['El copo testarudo', 'Un copo no se derrite. ¿De qué nubecita vino?'],
    ['Huellas diminutas', 'Unas huellas llevan a un guante donde duerme un ratoncito.'],
    ['Una luz en la nieve', 'En un pueblo de nieve, una ventana se enciende sola al anochecer.'],
  ],
}
const water: Paths = {
  en: [
    ['The paper boat', 'A paper boat drifts back upstream with a tiny invitation inside.'],
    ['Ripple code', 'Tap out a rhythm on the water. Something under a lily pad taps back.'],
    ['The upside-down sky', 'A rainbow appears only in the reflection. Find where it begins.'],
  ],
  pt: [
    ['O barquinho', 'Um barco de papel volta contra a corrente com um convite lá dentro.'],
    ['Recado na água', 'Bata um ritmo na água. Algo sob uma folha responde no mesmo ritmo.'],
    ['O céu ao contrário', 'Um arco-íris aparece só no reflexo. Onde será que ele começa?'],
  ],
  es: [
    ['El barquito', 'Un barco de papel vuelve a contracorriente con una invitación dentro.'],
    ['Ritmo en el agua', 'Marca un ritmo en el agua. Algo bajo una hoja responde al compás.'],
    ['El cielo al revés', 'Un arcoíris aparece solo en el reflejo. ¿Dónde empieza?'],
  ],
}
const surprise: Paths = {
  en: [
    ['One little change', 'The next morning everything seems the same, except for one tiny golden key. What does it open?'],
    ['The missing piece', 'Retrace the last adventure to return a little button someone left behind.'],
    ['A surprise encore', 'Tell the adventure with paper puppets. One puppet decides to change the ending.'],
  ],
  pt: [
    ['O que mudou?', 'De manhã, tudo parece igual, exceto por uma chave dourada. O que ela abre?'],
    ['A peça perdida', 'Refaça o caminho da aventura para devolver um botão esquecido.'],
    ['Mais uma vez', 'Recontem a aventura com bonecos de papel. Um deles decide mudar o final.'],
  ],
  es: [
    ['Un pequeño cambio', 'Al despertar, todo sigue igual salvo una llave dorada. ¿Qué abre?'],
    ['La pieza perdida', 'Recorre el camino de la aventura para devolver un botón olvidado.'],
    ['Otra función', 'Cuenta la aventura con títeres de papel. Uno decide cambiar el final.'],
  ],
}

function storyPaths(ending: string) {
  if (/\b(?:moon(?:light)?|lua[r]?|luna)\b/i.test(ending)) return moon
  if (/\b(?:snow\w*|ice|neve|gelo|nieve|hielo)\b/i.test(ending)) return snow
  if (/(?:^|\s)(?:sea|river|lake|pond|water|boat|mar|rio|río|lago|água|agua|barco|barquinho)\b/i.test(ending)) return water
  return surprise
}

export function nextCartoonIdeas(memory: CartoonMemory, ui: Local) {
  const paths = storyPaths(memory.ending)
  const lang = memory.language === 'pt' || memory.language === 'es' ? memory.language : 'en'
  const cast = memory.cast.map((id, i) => {
    const friend = kidsCharacter(id, true)!
    return i > 0 && memory.cast.length <= 3 ? friend.name + ' (' + friend.kind[lang].toLowerCase() + ')' : friend.name
  })
  // Leave room for the previous scene even with a large cast.
  const names = cast.slice(0, 1)
  const participants = [
    ...(memory.guests ?? []).map(({ name, kind }) => kind ? name + ' (' + kind + ')' : name),
    ...cast.slice(1),
  ]
  for (const participant of participants) {
    if ([...names, participant].join(' & ').length <= 120) names.push(participant)
  }
  const stem = { en: 'Continue with', pt: 'Continue com', es: 'Continúa con' }[lang] + ' ' + names.join(' & ') + '. '
  return paths[ui].map(([title, hint], index) => {
    const beat = stem + paths[lang][index][1]
    // Spend the character budget on cast and plot first. Preserve the tail even in CJK.
    const cap = KIDS_IDEA_MAX_CHARS - beat.length - 1
    const tail = memory.ending.length > cap ? '…' + memory.ending.slice(1 - cap).replace(/^[\uDC00-\uDFFF]/, '').trimStart() : memory.ending
    return { title, hint, idea: tail + '\n' + beat, beat, tail }
  })
}

export type NextCartoon = ReturnType<typeof nextCartoonIdeas>[number]
export function nextCartoonDraft(memory: CartoonMemory, choice: NextCartoon, id: string): CartoonReturnDraft {
  const plan: SeriesPlan = {
    id, name: choice.title, character: memory.character, previousEnding: choice.tail,
    episodes: [['', '', choice.tail], [choice.beat, '', '']],
  }
  return { character: memory.character, language: memory.language, duration: memory.duration,
    captions: memory.captions, idea: choice.idea, ideaId: null, stage: 'idle', script: '', caption: '', series: JSON.stringify(plan) }
}
