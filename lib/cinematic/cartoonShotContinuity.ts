import { FRASE_ACAO_ATE_O_FIM } from '../acaoAteOFim3011'
import { FRASE_DO_FINAL } from '../kling4PlanoFinal'
import { PLANOS_DO_FILME_GRATIS } from './cenaKling4'
import { scriptVisualMarkers } from '../scriptParser'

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
const editorVerbs = vocabulary([
  'opens|opened|abriu|abrió', 'closes|closed|shuts',
  'lifts|lifted|levanta|levantou|levantó', 'lowers|lowered|baixou|abaixou|bajó',
  'picks up|picked up|pega|pegou|recogió', 'puts down|put down|pousa|pousou|solta|suelta',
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

// Author intent takes precedence even when the writer left it out of the
// narration. Only the decision (never the brief) reaches the shot director.
const clothingInBrief = new RegExp('\\b(?:' + clothing +
  '|outfit|costume|wardrobe|clothes|clothing|wear\\w*|dress\\w*|scarves|uniform|hoodie|hood|beanie|cloak|parka|muffler|sciarpa|colour|color|cor|farben?|change\\w*|swap\\w*' +
  '|roupa|figurino|traje|fantasia|cachecol|lenco|gorro|chapeu|bone|capa|casaco|colete|coleira|mochila|jaqueta|sueter|bolsa|vest\\w*|muda\\w*|troca\\w*' +
  '|ropa|atuendo|disfraz|bufanda|panuelo|sombrero|gorra|abrigo|impermeable|chaleco|chaqueta|jersey|bolso|cambi\\w*' +
  '|vetement|tenue|echarpe|foulard|chapeau|casquette|manteau|gilet|collier|sac|veste|pull|cartable|habill\\w*' +
  '|kleid\\w*|schal|halstuch|hut|mutze|umhang|mantel|regenmantel|weste|halsband|rucksack|jacke|pullover|tasche|wechsel\\w*|farbe)(?:s|es)?\\b')
// Requests can contain instructions and infinitives. They can veto an edit,
// never trigger one. Keep these forms out of the affirmative narration grammar.
const instructions = vocabulary([
  'opens|open|opened|opening|abrir|abra|abrindo|abriendo|ouvrez|ouvrir|öffnen|öffne|auf',
  'closes|close|closed|closing|shut|fechar|feche|fechando|cerrar|cierre|cerrando|fermer|fermez|schließen|schließe|zu',
  'lifts|lift|lifted|lifting|raise|raises|levanta|levantar|erguer|elevar|soulever|heben',
  'lowers|lower|lowered|lowering|abaixar|baixar|bajar|abaisser|senken',
  'picks up|pick up|picked up|picking up|recolher|pegar|recoger|ramasser|aufheben',
  'puts down|put down|putting down|deixar|soltar|dejar|déposer|ablegen',
])
export function cartoonShotPolicy(request: unknown, original: unknown, literal: boolean, plan: readonly unknown[]) {
  if (literal !== false || !Array.isArray(plan) || plan.length || typeof request !== 'string' || !request.trim() ||
      (original != null && typeof original !== 'string')) return false
  const brief = [request, original].filter(Boolean).join('\n')
  if (scriptVisualMarkers(brief).length) return false
  const text = normalize(brief).replace(/\s+/g, ' ')
  // A negative instruction may exclude the narrated action itself.
  if (/\b(?:no|not|never|without|nao|nunca|sem|sin|ne|pas|jamais|sans|nicht|nie|ohne|kein\w*)\b|n['’]t\b/.test(text)) return false
  const requested = new Set<string>()
  for (const word of text.match(/\b(?:pick(?:s|ed|ing)? up|put(?:s|ting)? down|[a-z]+)\b/g) ?? []) {
    const verb = verbs.get(word) ?? instructions.get(word)
    if (verb) requested.add(verb)
  }
  return { costume: !clothingInBrief.test(text), requested }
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

// The visual plan is generated, but the dedicated editor has already confirmed
// the exact narration. Limit edits to the selected, named lead. Only recognized
// values can reach an image prompt, never a slice of the customer's text.
const wears = new RegExp('^([a-z]+) (?:now )?(?:wears|puts on|changes into) ' + article +
  '(' + colors + ') (' + clothing + ')[.!]?$')

function garmentChoice(color: string, garment: string) {
  return {
    garment,
    description: color + ' ' + garment,
    pattern: new RegExp('\\b(?:' + colors + ') ' + garment + '\\b', 'i'),
  }
}

export function alignEditorBeats(shots: readonly string[], speech: readonly string[], name: string) {
  const lead = normalize(name)
  let outfit: ReturnType<typeof garmentChoice> | undefined
  return shots.map((visual, i) => {
    const core = subject(visual)
    const line = normalize(speech[i].trim())
    const prop = propInsert(core)
    if (prop && prop === propInsert(line)) return { visual, onlyObject: true, outfit: undefined }

    const seen = action.exec(core)
    const said = action.exec(line)
    const standalone = wears.exec(line)
    const named = said?.[1] === lead && items.has(said[6])
    const verb = named ? verbs.get(said[4]) ?? editorVerbs.get(said[4]) : undefined
    const hasAction = named && (verb || /^(?:finds|holds|sees|carries)$/.test(said[4]))
    if (standalone?.[1] === lead) {
      outfit = garmentChoice(standalone[2], standalone[3])
    } else if (hasAction && said[2]) {
      outfit = garmentChoice(said[2], said[3])
    } else if (!hasAction) {
      // Do not carry a costume across a possible exchange or another owner.
      outfit = undefined
    }

    if (seen?.[1] === lead && hasAction && items.get(said[6]) === seen[6] && said[5] === seen[5] &&
        verb && verb === opposites.get(seen[4])) {
      visual = visual.replace(new RegExp(' ' + seen[4] + ' ', 'i'), ' ' + verb + ' ')
    }
    if (outfit && (seen?.[1] === lead && seen[3] === outfit.garment || wears.exec(core)?.[1] === lead)) {
      visual = visual.replace(outfit.pattern, outfit.description)
    }
    return { visual, onlyObject: false, outfit }
  })
}

export function alignCartoonShots(shots: string[], speech: readonly string[], identity: boolean, requested: ReadonlySet<string>): void {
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
    if (verb && verb === opposites.get(motion) && !requested.has(motion)) {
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
