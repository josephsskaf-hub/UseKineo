import { FRASE_ACAO_ATE_O_FIM } from '../acaoAteOFim3011'
import { FRASE_DO_FINAL } from '../kling4PlanoFinal'
import { PLANOS_DO_FILME_GRATIS } from './cenaKling4'

// Cartoon 3D, narrated 15 s. Resolve only an explicit contradiction between a
// narration beat and its paired shot. Never paste narration, names or commands
// into the video request. Keep the camera, timing and actor list unchanged.
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss')
function vocabulary(rows: readonly string[]) {
  const entries = new Map<string, string>()
  for (const row of rows) {
    const [label, ...words] = row.split('|')
    for (const word of [label, ...words]) entries.set(normalize(word), label)
  }
  return entries
}
const animals = vocabulary([
  'fox|raposa|zorro|zorra|renard|fuchs', 'dragon|dragão|dragón|drache',
  'squirrel|esquilo|ardilla|écureuil|eichhörnchen', 'capybara|capivara|carpincho|capibara|wasserschwein',
  'rabbit|coelho|conejo|lapin|kaninchen', 'dog|cachorro|cachorra|cão|perro|perra|chien|hund',
  'cat|gato|gata|chat|katze', 'bear|urso|oso|ours|bär', 'owl|coruja|búho|hibou|eule',
  'duck|pato|canard|ente', 'bird|pássaro|pájaro|oiseau|vogel', 'robot|robô|roboter',
])
const items = vocabulary([
  'chest|baú|cofre|coffre|truhe', 'box|caixa|caja|boîte|kiste', 'door|porta|puerta|porte|tür',
  'book|livro|libro|livre|buch', 'umbrella|guarda-chuva|paraguas|parapluie|regenschirm',
  'key|chave|llave|clé|schlüssel', 'lantern|lanterna|farol|linterna|lanterne|laterne',
  'ball|bola|pelota|balle', 'suitcase|mala|maleta|valise|koffer',
])
const verbs = vocabulary([
  'opens|abre|abriu|abrió|ouvre|öffnet', 'closes|fecha|fechou|cierra|cerró|ferme|schließt',
  'lifts|ergue|eleva|soulève|hebt', 'lowers|abaixa|baja|abaisse|senkt',
  'picks up|recolhe|recoge|ramasse', 'puts down|posa|dépose',
])
const opposites = new Map<string, string>()
for (const [a, b] of [['opens', 'closes'], ['lifts', 'lowers'], ['picks up', 'puts down']]) {
  opposites.set(a, b)
  opposites.set(b, a)
}

// Whole affirmative clauses only. No pronouns, questions, dialogue, conditions,
// negations, multiple actions or descriptions of an action in a picture.
const article = '(?:(?:a|an|the|o|um|uma|el|la|un|una|le|une|der|die|das|den|ein|eine|einen) )?'
const colors = 'red|blue|green|yellow|orange|purple|pink|white|black|brown|golden|silver|gray|grey|teal'
const clothing = 'scarf|hat|cap|cape|coat|raincoat|vest|collar|backpack|jacket|sweater|satchel'
const dressed = '(?: (?:wearing|in) (?:a |an |the )?(' + colors + ') (' + clothing + '))?'
const object = article + '(?:(' + colors + '|wooden|brass|tiny|small|old) )?([a-z-]+)'
const action = new RegExp('^' + article + '([a-z]+)' + dressed +
  ' (picks up|puts down|[a-z]+) ' + object + '[.!]?$')
const insert = new RegExp('^(?:insert shot\\. )?(?:only )?' + object +
  ' (?:glitters|shines|rolls|falls|rests|lies)(?: on the (?:table|floor|ground))?[.!]?$')

// Read through only the exact stock wrappers. Never rewrite these, the
// no-text direction or the mouth guard in the actual request.
const framing = PLANOS_DO_FILME_GRATIS.flatMap(([, text]) => {
  const short = text.split(', ').slice(0, 2).join(', ')
  return [short + '. ', short.replace(/, slow pull-back$/, '') + '. ']
})
function subject(s: string) {
  const body = s.replace(FRASE_DO_FINAL, '').replace(FRASE_ACAO_ATE_O_FIM, '')
    .replace(/ Mouth closed, no speaking\.$/, '')
    .replace(/,? no readable text, letters, numbers, labels or signage(?: anywhere in the frame)?(?:, no subtitles)?(?:, no watermarks)?\.?$/, '')
    .trim().replace(/^3D animated film\. +/, '')
  const frame = framing.find(prefix => body.startsWith(prefix))
  if (frame) return body.slice(frame.length).toLowerCase()
  return body.replace(/^(?:wide shot|medium shot|close[- ]up|full shot|wide angle|tracking shot)[.:,] /i, '')
    .trim().toLowerCase()
}

function propInsert(s: string): string | undefined {
  const match = insert.exec(s)
  return match ? items.get(match[2]) : undefined
}

type Outfit = { actor: string; garment: string; color: string }
function isolatedDrift(visuals: readonly string[], lines: readonly string[], outfit: Outfit): boolean {
  const { actor, garment, color } = outfit
  const mention = new RegExp('\\b' + garment + '\\b')
  let diverging = 0
  for (const [index, scene] of visuals.entries()) {
    const line = lines[index]
    if (mention.test(line)) {
      const cue = action.exec(line)
      if (!cue || cue[1] !== actor || cue[2] !== color || cue[3] !== garment) return false
    }
    if (!mention.test(scene)) continue
    const seen = action.exec(scene)
    if (!seen || seen[1] !== actor || seen[3] !== garment) return false
    if (seen[2] !== color) diverging++
  }
  // Repeated colour changes can be intentional. Never shift the change to a later shot.
  return diverging === 1
}

export function alignCartoonShots(shots: string[], speech: readonly string[], identity: boolean): void {
  if (shots.length < 2 || shots.length > 6 || shots.length !== speech.length || speech.some(s => !s.trim())) return
  // Carry an outfit only across a proven single-object cutaway. Any other
  // intervening beat (including an exchange or change of clothes) resets it.
  const visuals = shots.map(subject)
  const lines = speech.map(s => normalize(s.trim()))
  let outfit: Outfit | undefined
  for (let i = 0; i < shots.length; i++) {
    const scene = visuals[i]
    const line = lines[i]
    const prop = propInsert(scene)
    if (prop && prop === propInsert(line)) continue
    const prior: Outfit | undefined = outfit
    outfit = undefined
    const visual = action.exec(scene)
    const spoken = action.exec(line)
    if (!visual || !spoken) continue
    const [, actor, color, garment, motion, qualifier, item] = visual
    if (!animals.has(actor) || animals.get(spoken[1]) !== actor || !items.has(item) ||
        items.get(spoken[6]) !== item || spoken[5] !== qualifier) continue

    const verb = verbs.get(spoken[4])
    if (verb && verb === opposites.get(motion)) {
      shots[i] = shots[i].replace(new RegExp(' ' + motion + ' ', 'i'), ' ' + verb + ' ')
    }
    if (!identity || !garment) continue
    if (color === spoken[2] && garment === spoken[3] &&
        (verb === motion || (spoken[4] === motion && /^(?:finds|holds|sees|carries)$/.test(motion)))) {
      outfit = { actor, color, garment }
    } else if (prior && prior.actor === actor && prior.garment === garment && color !== prior.color &&
        !spoken[2] && scene.startsWith('the ') && line.startsWith('the ') &&
        verb && (verb === motion || verb === opposites.get(motion)) && isolatedDrift(visuals, lines, prior)) {
      shots[i] = shots[i].replace(new RegExp(color + ' ' + garment, 'i'), prior.color + ' ' + garment)
    }
  }
}
