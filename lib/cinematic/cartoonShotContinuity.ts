import { FRASE_ACAO_ATE_O_FIM } from '../acaoAteOFim3011'
import { FRASE_DO_FINAL } from '../kling4PlanoFinal'
import { KLING4_ORCAMENTO_DA_CAMADA, PLANOS_DO_FILME_GRATIS } from './cenaKling4'
import { scriptVisualMarkers } from '../scriptParser'
import { correctActionInPlace, scenePlace } from './scenePlace'
import { enquadramentoCabe2612 } from './enquadramento2612' // KINEO-ENQUADRAMENTO-CABE-2612
import { independentBeats, unconfirmedClaim, visualClaims } from './shotFidelity'
import { sameVisualSequence } from './shotBeat'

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
  'snowman|boneco de neve|muñeco de nieve|schneemann|bonhomme de neige', 'wolf|lobo|loba|loup',
  'duck|pato|canard|ente', 'bird|pássaro|pájaro|oiseau|vogel', 'robot|robô|roboter',
])

// Read the design, never infer a species from a name or a catalog id.
const castRoles = vocabulary([
  'dragon|dragãozinho|dragão|dragoncito|dragón', 'rabbit|bunny|coelhinha|coelho|conejo',
  'dog|puppy|bulldog|cão|cachorra|cachorro|perro|perra', 'cat|kitten|gato|gatinho|gatito',
  'girl|menina|niña|fille|mädchen', 'boy|menino|niño|garçon|junge',
  'dinosaur|dinossauro|dinosaurio', 'elephant|elefante|éléphant|elefant',
  'pumpkin|abóbora|calabaza|citrouille|kürbis', 'jaguar|onça', 'macaw|arara|guacamayo',
  'otter|lontra|nutria|loutre', 'armadillo|tatu|tatou|gürteltier', 'axolotl|axolote|ajolote', 'cloud|nuvem|nube|nuage|wolke',
])
const roleOf = (s: string) => castRoles.get(s) ?? animals.get(s)
export function designRole(sheet: string) {
  const description = normalize(sheet.slice(sheet.indexOf(',') + 1)).split(/\b(?:with|wearing|holding|carrying)\b|,/)[0]
  const roles = new Set(description.split(/[^a-z]+/).map(roleOf).filter(Boolean))
  return roles.size === 1 ? [...roles][0] : undefined
}
const items = vocabulary([
  'chest|baú|cofre|coffre|truhe', 'box|caixa|caja|boîte|kiste', 'door|porta|puerta|porte|tür',
  'book|livro|libro|livre|buch', 'umbrella|guarda-chuva|paraguas|parapluie|regenschirm',
  'key|chave|llave|clé|schlüssel|chiave', 'lantern|lanterna|farol|linterna|lanterne|laterne',
  'window|janela|ventana|fenêtre|fenster|finestra', 'gate|portão|portón|portail|cancello',
  'ball|bola|pelota|balle|palla', 'suitcase|mala|maleta|valise|koffer|valigia',
])
const verbs = vocabulary([
  'opens|opened|abre|abriu|abrió|ouvre|öffnet|apre', 'closes|closed|shuts|fecha|fechou|cierra|cerró|ferme|schließt|chiude',
  'lifts|lifted|ergue|ergueu|eleva|levanta|levantou|levantó|soulève|hebt', 'lowers|lowered|abaixa|abaixou|baixou|baja|bajó|abaisse|senkt',
  'picks up|picked up|pega|pegou|recolhe|recolheu|recoge|recogió|ramasse', 'puts down|put down|posa|pousa|pousou|dépose',
])
const editorVerbs = vocabulary([
  'puts down|solta|suelta',
])
const opposites = new Map<string, string>()
for (const [a, b] of [['opens', 'closes'], ['lifts', 'lowers'], ['picks up', 'puts down']]) {
  opposites.set(a, b)
  opposites.set(b, a)
}

// Whole affirmative clauses only. No pronouns, questions, dialogue, conditions,
// negations, multiple actions or descriptions of an action in a picture.
const article = '(?:(?:a|an|the|o|um|uma|el|la|un|una|le|une|der|die|das|den|ein|eine|einen|il|lo) )?'
const colors = 'red|blue|green|yellow|orange|purple|pink|white|black|brown|golden|silver|gray|grey|teal'
const clothing = 'scarf|hat|cap|cape|coat|raincoat|vest|collar|backpack|jacket|sweater|satchel'
const dressed = '(?: (?:wearing|in) (?:a |an |the )?(' + colors + ') (' + clothing + '))?'
const object = article + '(?:(' + colors + '|wooden|brass|tiny|small|old) )?([a-z-]+)'
const action = new RegExp('^' + article + '(boneco de neve|muneco de nieve|bonhomme de neige|[a-z]+)' + dressed +
  ' (picks up|picked up|puts down|put down|[a-z]+) ' + object + '[.!]?$')
const insert = new RegExp('^(?:insert shot\\. )?(?:only )?' + object +
  ' (?:glitters|shines|rolls|falls|rests|lies)(?: on the (?:table|floor|ground))?[.!]?$')

// Read through only the exact stock wrappers. Never rewrite these, the
// no-text direction or the mouth guard in the actual request.
const framing = PLANOS_DO_FILME_GRATIS.flatMap(([, text]) => {
  const short = text.split(', ').slice(0, 2).join(', ')
  return [short + '. ', short.replace(/, slow pull-back$/, '') + '. ']
})
/** Repair only a generated, standalone camera directive. "An anime poster",
 * quotes, negations and other props are story content, never style switches. */
export function cartoonMedium(shot: string) {
  return shot.replace(/^((?:3D animated film\. |Film visual medium: [^.]+\. )?)(?:Style: )?(?:photoreal(?:istic)?(?: film| live[- ]action)?|live[- ]action(?: film)?|2D animated film|anime film|illustrated film)\. +(?=\S)/i,
    (_, header: string) => header || '3D animated film. ')
}

function subject(s: string) {
  const body = s.replace(FRASE_DO_FINAL, '').replace(FRASE_ACAO_ATE_O_FIM, '')
    .replace(/ Mouth closed, no speaking\.$/, '')
    .replace(/,? no readable text, letters, numbers, labels or signage(?: anywhere in the frame)?(?:, no subtitles)?(?:, no watermarks)?\.?$/, '')
    .trim().replace(/^(?:3D animated film|Film visual medium: [^.]+)\. +/, '')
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
// An explicit single setting, not a keyword such as "knight", "old" or "Rome".
// Do not impose a period on mixed timelines, modern references or reenactments.
const settings = [
  ['ancient Rome', /\b(?:ancient rome|roma antiga|roma antigua|rome antique|antiken rom)\b/],
  ['ancient Egypt', /\b(?:ancient egypt|egito antigo|egipto antiguo|egypte antique|alten agypten)\b/],
  ['medieval Europe', /\b(?:medieval europe|europa medieval|europe medievale|mittelalterlichen europa)\b/],
  ['Victorian London', /\b(?:victorian london|londres vitoriana|londres victoriana|londres victorien|viktorianischen london)\b/],
] as const
function singleSetting(text: string) {
  if (/\d|\b(?:modern\w*|today|hoje|hoy|heute|nowadays|present|atual|actual|heutig\w*|future\w*|futur\w*|zukunft|time\W*(?:travel\w*|machine)|tempo|tiempo|temps|zeitreise\w*|portal|flashback|dream|sonho|museum|museu|museo|musee|cosplay|costume|fantasia|disfraz|film set|screen|reenact\w*|party|themed|painting|photo\w*|game|robot\w*|cars?|phones?|smartphone\w*|cameras?|comput\w*|aut(o|omovel)s?|celular\w*|internet|versus|vs|between|entre|alternate|other eras?)\b/.test(text)) return
  const matches = settings.filter(([, pattern]) => pattern.test(text))
  if (matches.length !== 1) return
  const [period, pattern] = matches[0]
  const rest = text.replace(new RegExp(pattern.source, 'g'), '')
  if (/\b(?:ancient|antig\w*|medieval|victorian\w*|century|seculo|siglo|siecle|jahrhundert|renaissance|viking\w*|roman\w*|pharaoh\w*|middle ages|idade media|edad media)\b/.test(rest)) return
  return period
}

// Three exact conflicts in an automatically generated plan. Require the
// current brief AND its narration to agree. No free text from either source
// may be copied into the visual. Edit a single span in the generated shot.
const paths = vocabulary([
  'cross the bridge|atravessam a ponte|cruzam a ponte|cruzan el puente',
  'run together|correm juntos|corren juntos',
  'walk together|caminham juntos|caminan juntos',
  'play together|brincam juntos|juegan juntos',
])
const plurals: Record<string,string> = { fox:'foxes', wolf:'wolves', snowman:'snowmen' }
const animalPlurals = new Map([...animals.values()].map(a => [plurals[a] ?? a + 's', a]))
const pairAction = new RegExp('^' + article + '([a-z]+) (?:and|e|y) ' + article + '([a-z]+) ([a-z ]{3,35})[.!]?$')
const gift = /^(\p{Lu}\p{Ll}{1,23}) (?:gives|hands|passes|entrega|d[aá]|pasa) (?:the|a|o|la|el) ([\p{L}]+) (?:to|a|ao|para|para a|para o) (\p{Lu}\p{Ll}{1,23})[.!]?$/u
const keyAlone = /^(?:(?:insert shot|close-up|plano detalhe|plano detalle)[.,]? )?(?:only|apenas|so|solo) (?:the |a |uma |una |la )?(golden )?(key|chave|llave)(?: (dourada|dorada))?(?: on the table| na mesa| en la mesa)?[.!]?$/

function plannerFact(text: string) {
  const value = normalize(text.trim())
  const pair = pairAction.exec(value)
  if (pair) {
    const first = animals.get(pair[1]), second = animals.get(pair[2]), path = paths.get(pair[3])
    if (first && second && first !== second && path) return { kind:'pair' as const, first, second, path }
  }
  const alone = keyAlone.exec(value)
  if (alone) return { kind:'key' as const, gold: !!(alone[1] || alone[3]) }
  const handoff = gift.exec(text.trim())
  const pronoun = /^(?:he|she|we|you|they|her|him|them|ele|ela|eles|elas|voce|eu|nos|el|ella|ellas|ellos|usted|yo|tu|me|it)$/
  if (handoff && handoff[1] !== handoff[3] &&
      !pronoun.test(normalize(handoff[1])) && !pronoun.test(normalize(handoff[3]))) {
    const item = items.get(normalize(handoff[2]))
    if (item) return { kind:'handoff' as const, giver:handoff[1], receiver:handoff[3], item }
  }
}

type PlannerFact = NonNullable<ReturnType<typeof plannerFact>>
function agreesWith(fact: PlannerFact, text: string) {
  const other = plannerFact(text)
  switch (fact.kind) {
    case 'pair': return other?.kind === 'pair' && fact.first === other.first && fact.second === other.second && fact.path === other.path
    case 'key': return other?.kind === 'key' && fact.gold === other.gold
    case 'handoff': return other?.kind === 'handoff' && fact.giver === other.giver && fact.receiver === other.receiver && fact.item === other.item
  }
}

function repairFact(visual: string, fact: PlannerFact) {
  const core = subject(visual)
  const pos = visual.toLowerCase().indexOf(core)
  if (pos < 0 || pos !== visual.toLowerCase().lastIndexOf(core)) return visual
  const body = visual.slice(pos, pos + core.length)
  let fixed: string
  if (fact.kind === 'pair') {
    const doubled = /^two ([a-z]+) ([a-z ]+)[.!]?$/.exec(core)
    if (!doubled || doubled[2] !== fact.path) return visual
    const repeated = animalPlurals.get(doubled[1])
    if (repeated !== fact.first && repeated !== fact.second) return visual
    fixed = body.replace(/^Two [a-z]+ /i, 'The ' + fact.first + ' and the ' + fact.second + ' ')
  } else if (fact.kind === 'key') {
    const held = /^(?:a|the) hand holds (?:a|the) (golden )?key on the table[.!]?$/.exec(core)
    if (!held || !!held[1] !== fact.gold) return visual
    fixed = 'Only the ' + (fact.gold ? 'golden ' : '') + 'key rests on the table. Object-only insert. No hands or characters in frame.'
  } else {
    const reversed = /^(\p{Lu}\p{Ll}{1,23})( (?:gives|hands|passes) the ([a-z]+) to )(\p{Lu}\p{Ll}{1,23})([.!]?)$/u.exec(body)
    if (!reversed || reversed[1] !== fact.receiver || reversed[4] !== fact.giver || reversed[3] !== fact.item) return visual
    fixed = reversed[4] + reversed[2] + reversed[1] + reversed[5]
  }
  return visual.slice(0, pos) + fixed + visual.slice(pos + core.length)
}

export function matchPlannerFact(shots: string[], lines: readonly string[], policy: ReturnType<typeof cartoonShotPolicy>, firstFrame: boolean) {
  if (!policy || !policy.fact || shots.length !== lines.length || lines.some(line => !line.trim())) return
  const fact = policy.fact
  const matches = lines.map(line => agreesWith(fact, line))
  const i = matches.indexOf(true)
  if (i < 0 || (i === 0 && firstFrame) || matches.lastIndexOf(true) !== i) return
  shots[i] = repairFact(shots[i], fact)
}

// A detail is not a new actor. Accept only a closed, object-only clause.
// Keep the full motion and qualifiers so a falling key cannot match a resting one.
function detailBeat(text: string) {
  const clause = text.replace(/^insert shot\. /, '').replace(/[.!]$/, '')
  const key = keyAlone.exec(clause)
  if (key) return (key[1] || key[3] ? 'golden key' : 'key') + (/(?:on the table|na mesa|en la mesa)$/.test(clause) ? ' on table' : '')
  if (clause.startsWith('only ') && propInsert(clause)) return clause
}

// Read through a short generated card only if it names the same species
// and matches the opening card exactly. Keep that card intact on the wire.
const leadCard = new RegExp('^identity: (?:[a-z]+, )?(?:a |an |the )?(?:(?:tiny|little|young|baby|small|' + colors +
  ') ){0,2}([a-z]+)(?: with (?:a |an )?(?:' + colors + ') (?:tail|tail tip|ears|paws|fur|eyes|markings|spots))?\\. ')

// A verb can belong to a different beat ("opens ... closes"). Require a
// complete, ordered agreement with the brief, never just a keyword match.
function beatAction(s: string) {
  const text = normalize(s.trim())
  const detail = detailBeat(text)
  if (detail) return {actor: undefined, verb: undefined, item: detail, place: undefined}
  const {core,place} = scenePlace(text)
  const m = action.exec(core)
  if (!m || m[2] || m[5]) return
  const actor = animals.get(m[1]), verb = verbs.get(m[4]), item = items.get(m[6])
  if (actor && verb && item) return {actor, verb, item, place}
}
type Beat = NonNullable<ReturnType<typeof beatAction>>
function sameAction(a: Beat, b: Beat | undefined) {
  return !!b && a.actor === b.actor && a.verb === b.verb && a.item === b.item && a.place === b.place
}
function canCheckOrder(order: readonly Beat[], visuals: readonly string[]) {
  if (order.every(a => a.actor)) return true
  // A replay after an insert is safe only when the final picture repeats
  // the opening beat and the same actor uses the same prop in the same place.
  // The single-drift check below also requires every detail to match exactly.
  const first = order[0], last = order[order.length - 1]
  return !!first.actor && first.actor === last.actor && first.item === last.item && first.place === last.place &&
    order.slice(1,-1).every(a => !a.actor) && sameAction(first,beatAction(visuals[visuals.length - 1]))
}
function orderedActions(request: string, original: string | null | undefined) {
  const split = (s: string) => s.trim().split(/(?:[.!]\s+|\r?\n)+/, 7).map(beatAction)
  const order = split(request)
  if (order.length < 2 || order.length > 6 || !order.every((a): a is Beat => !!a)) return
  if (original) {
    const prior = split(original)
    if (prior.length !== order.length || !order.every((a,i) => sameAction(a, prior[i]))) return
  }
  return order
}

export function cartoonShotPolicy(request: unknown, original: unknown, literal: boolean, plan: readonly unknown[]) {
  if (literal !== false || !Array.isArray(plan) || plan.length || typeof request !== 'string' || !request.trim() ||
      (original != null && typeof original !== 'string')) return false
  const brief = [request, original].filter(Boolean).join('\n')
  if (scriptVisualMarkers(brief).length) return false
  const text = normalize(brief).replace(/\s+/g, ' ')
  // A negative instruction may exclude the narrated action itself.
  // A Portuguese place may also sit between subject and verb. Mask only
  // that adjunct for the veto, without rewriting the brief or matching "no abre".
  const statements = text.split(/[.!]/).map(s => scenePlace(s.trim()).core).join(' ')
    .replace(/\b(a|o|uma?|as|os) ([a-z]+) no (?:jardim|parque|bosque|quarto)(?= [a-z])/g, '$1 $2')
  if (/\b(?:no|not|never|without|nao|nunca|sem|sin|ne|pas|jamais|sans|nicht|nie|ohne|kein\w*)\b|n['’]t\b/.test(statements)) return false
  const requested = new Set<string>()
  for (const word of text.match(/\b(?:pick(?:s|ed|ing)? up|put(?:s|ting)? down|[a-z]+)\b/g) ?? []) {
    const verb = verbs.get(word) ?? instructions.get(word)
    if (verb) requested.add(verb)
  }
  // Permit a species correction only for an unambiguous single-lead request.
  const leads = [request, original].filter((s): s is string => typeof s === 'string' && !!s.trim()).map(s => {
    const lead = /^(?:(?:(?:tell|write|make|create) )?(?:a )?(?:story|cartoon) about )?(?:a|an|the|uma?|a|o|el|la|un|una|le|une|der|die|das) ([a-z]+)[.!]?$/.exec(normalize(s.trim()))
    return lead && animals.get(lead[1])
  })
  const solo = leads[0] && leads.every(l => l === leads[0]) ? leads[0] : undefined
  const fact = plannerFact(request)
  const confirmed = fact && (!original || agreesWith(fact, original))
  // Keep the brief internal. No inference from a shared keyword or a reordered line.
  const exact = (s: string) => s.normalize('NFC').trim().replace(/\s+/g,' ')
  const confirmsSequence = (lines: readonly string[], scope?: 'motion') =>
    (exact(request) === exact(lines.join(' ')) && (!original || exact(original) === exact(request))) ||
    (scope === 'motion' && sameVisualSequence(request, original, lines))
  return { costume: !clothingInBrief.test(text), requested, solo, period: singleSetting(text), fact: confirmed ? fact : undefined, confirmsSequence,
    order: orderedActions(request, original) }
}

export function periodDirection(policy: ReturnType<typeof cartoonShotPolicy>, lines: readonly string[]) {
  if (!policy || !policy.period || !lines.length || lines.some(line => !line.trim())) return
  const period = singleSetting(policy.period.toLowerCase() + ' ' + normalize(lines.join(' ')))
  if (period && period === policy.period) {
    return 'Set every shot in ' + period + '. Keep architecture, clothing, transport and props period-accurate. Exclude modern equipment.'
  }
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

function alignMotion(visual: string, core: string, line: string, shown: string, verb: string) {
  return correctActionInPlace(visual, core, line, picture =>
    shown === verb ? picture : picture.replace(new RegExp(' ' + shown + ' ', 'i'), ' ' + verb + ' '))
}

export function alignEditorBeats(shots: readonly string[], speech: readonly string[], name: string, role?: string, confirmedScript = false, allowMotion = true) {
  const lead = normalize(name)
  // The Cartoon editor approves narration verbatim. Only the server supplies
  // the pictures here. Keep the named lead, not a possible second actor.
  const claims = visualClaims(speech)
  const solo = allowMotion && confirmedScript && !!role && independentBeats(speech) && !unconfirmedClaim(speech.join(' '))
  let outfit: ReturnType<typeof garmentChoice> | undefined
  return shots.map((visual, i) => {
    const core = subject(visual)
    const line = normalize(speech[i].trim())
    const prop = propInsert(core)
    // A static insert ("Only the golden key.") has no motion verb. Require
    // agreement on both the finish and location before omitting the lead.
    // An early return also preserves the outfit for the next character shot.
    const detail = detailBeat(normalize(core))
    if ((prop && prop === propInsert(line)) || (detail && detail === detailBeat(line))) {
      return { visual, onlyObject: true, outfit: undefined }
    }

    const seen = action.exec(scenePlace(core).core)
    const said = spokenAction(scenePlace(line).core)
    const standalone = wears.exec(line)
    // Only a single catalog lead may answer both to its name and its role.
    const sameLead = (actor: string, raw: string) => actor === lead || (!!role &&
      !/\bnin[ao]\b/i.test(raw.normalize('NFC')) && roleOf(actor) === role)
    const named = !!said && sameLead(said[1], speech[i]) && items.has(said[6])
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

    if (allowMotion && claims[i] === speech[i].trim() && seen && sameLead(seen[1], visual) && hasAction && items.get(said[6]) === seen[6] && said[5] === seen[5] &&
        verb && (verb === seen[4] || verb === opposites.get(seen[4]))) {
      visual = alignMotion(visual, core, line, seen[4], verb)
    } else if (solo && seen && said && seen[1] === lead && said[1] === lead && !seen[2] && !said[2] &&
        /^(?:watches|observa|mira)$/.test(said[4]) && /^(?:opens|closes|lifts|picks up)$/.test(seen[4]) &&
        said[6] !== 'farol' && items.get(said[6]) === seen[6] && said[5] === seen[5]) {
      // Change only the verb. Lengthening it or appending a missing place
      // can push child-safety and no-text guidance past the shot cap. Keep
      // the place comparison when the image already has a setting.
      const match = scenePlace(core).place ? line : scenePlace(line).core
      visual = alignMotion(visual, core, match, seen[4], 'views')
    }
    if (outfit && (seen?.[1] === lead && seen[3] === outfit.garment || wears.exec(core)?.[1] === lead)) {
      visual = visual.replace(outfit.pattern, outfit.description)
    }
    return { visual, onlyObject: false, outfit }
  })
}

// Match the adjective next to a known prop, never an actor's name or outfit.
// Only the action can be repaired. A color mismatch is ambiguous (two props).
const propColors = vocabulary([
  'blue|azul|bleu|bleue|blu|blaue|blauen', 'red|vermelha|vermelho|roja|rojo|rouge|rossa|rosso|rote|roten',
  'green|verde|vert|verte|grüne|grünen', 'yellow|amarela|amarelo|amarilla|amarillo|jaune|gialla|giallo|gelbe|gelben',
  'black|preta|preto|negra|negro|noir|noire|nera|nero|schwarze|schwarzen',
  'white|branca|branco|blanca|blanco|blanc|blanche|bianca|bianco|weiße|weißen',
  'purple|roxa|roxo|morada|morado|violet|violette|viola', 'golden|dourada|dourado|dorada|dorado|dorée|doré',
])
function spokenAction(line: string) {
  const end = / ([a-z-]+) ([a-z-]+)([.!]?)$/.exec(line)
  if (end) {
    const last = items.has(end[1]) && propColors.get(end[2])
    const first = items.has(end[2]) && propColors.get(end[1])
    if (last || first) return action.exec(line.slice(0,end.index) + ' ' + (last || first) + ' ' + (last ? end[1] : end[2]) + end[3])
  }
  return action.exec(line)
}

// The long editor passes through a camera adapter before the block planner.
// Require its exact catalog card, not just a name embedded in a visual.
// Return only a verified verb swap. No other part of the shot is rewritten.
export function catalogGesture(visual: string, speech: string, lead: { name?: string; sheet: string }, axis: string) {
  if (!lead.name || !visual.endsWith(' Mouth closed, no speaking.')) return
  const role = designRole(lead.sheet)
  // promptDaCenaKling4 drops the optional axis for a long catalog card.
  const camera = axis + '. '
  // KINEO-ENQUADRAMENTO-CABE-2612: it also drops an axis that does not fit the action.
  const omit = visual.startsWith('3D animated film. Lead character: ') &&
    (Array.from(visual + camera).length > KLING4_ORCAMENTO_DA_CAMADA || !enquadramentoCabe2612(axis, visual.slice('3D animated film. '.length)))
  const header = '3D animated film. ' + (omit ? '' : camera) + 'Lead character: ' + lead.sheet + '. '
  if (!role || !visual.startsWith(header)) return
  const before = visual.slice(header.length).split(/\. (?:Story continuity in every scene: |9:16 vertical framing, gentle child-friendly scene, )|, no readable text, /,1)[0]
  const name = lead.name + ' '
  if (!before.startsWith(name) || !speech.trim().startsWith(name) || /[.!?]/.test(before)) return
  const picture = scenePlace(normalize(before)), spoken = scenePlace(normalize(speech.trim()))
  if (spoken.place && spoken.place !== picture.place) return
  const seen = action.exec(picture.core)
  const said = spokenAction(spoken.core)
  if (!seen || !said || seen[2] || said[2] || said[6] === 'farol') return
  const after = alignEditorBeats([before], [speech], lead.name, role, true)[0].visual
  if (before === after || ![opposites.get(seen[4]), 'views'].some(verb =>
      verb && after === before.replace(name + seen[4] + ' ', name + verb + ' '))) return
  return { before, after }
}

/** Only a proven matching actor and prop, in the same location. No new actors or free text. */
export function alignLongCartoonBeat(visual: string, speech: string, lead?: string) {
  const core = subject(visual)
  const line = normalize(speech.trim())
  const seen = action.exec(scenePlace(core).core)
  const said = spokenAction(scenePlace(line).core)
  if (!seen || !said || !items.has(seen[6]) || items.get(said[6]) !== seen[6] || seen[5] !== said[5]) return visual
  const named = lead && normalize(lead) === seen[1] && seen[1] === said[1]
  const role = animals.has(seen[1]) && animals.get(said[1]) === seen[1]
  const verb = verbs.get(said[4])
  if (!(named || role) || !verb || (verb !== seen[4] && verb !== opposites.get(seen[4]))) return visual
  return alignMotion(visual, core, line, seen[4], verb)
}

export function alignCartoonShots(shots: string[], speech: readonly string[], identity: boolean, requested: ReadonlySet<string>, solo?: string, order?: readonly Beat[]): void {
  if (shots.length < 2 || shots.length > 6 || shots.length !== speech.length || speech.some(s => !s.trim())) return
  // Carry an outfit only across a proven single-object cutaway. Any other
  // intervening beat (including an exchange or change of clothes) resets it.
  const visuals = shots.map(subject)
  const lines = speech.map(s => normalize(s.trim()))
  // Protect the opening frame. One reversed action may be repaired only when
  // every other shot is in place and the same action is requested elsewhere.
  const ordered = identity && order?.length === lines.length && order.every((a,i) => sameAction(a, beatAction(lines[i])))
  const drift = ordered && canCheckOrder(order, visuals) ? visuals.flatMap((v,i) => sameAction(order[i], beatAction(v)) ? [] : [i]) : []
  // Both the customer and every spoken beat agree. Change one isolated
  // substitution, never a hand-off, outfit, photo, second lead or a new action.
  const lead = solo || (ordered && order.every(a => !a.actor || a.actor === order[0].actor) ? order[0].actor : undefined)
  if (identity && lead && shots.length >= 3) {
    const substitutions: number[] = []
    const openingCard = leadCard.exec(visuals[0])
    const card = openingCard?.[1] === lead ? openingCard[0] : undefined
    const actors = visuals.map(v => card && v.startsWith(card) ? v.slice(card.length) : v)
    const anchored = visuals.every((scene, i) => {
      const detail = detailBeat(scene)
      if (detail) return i > 0 && detail === detailBeat(lines[i])
      const picture = scenePlace(actors[i]), speech = scenePlace(lines[i])
      const seen = action.exec(picture.core)
      const said = action.exec(speech.core)
      if (picture.place !== speech.place || !seen || !said || seen[2] || said[2] ||
          animals.get(seen[1]) !== seen[1] || animals.get(said[1]) !== lead ||
          !items.has(seen[6]) || items.get(said[6]) !== seen[6] || seen[5] !== said[5] ||
          !verbs.has(said[4]) || verbs.get(said[4]) !== seen[4]) return false
      if (seen[1] !== lead) substitutions.push(i)
      return true
    })
    if (anchored && substitutions.length === 1 && substitutions[0] > 0) {
      const i = substitutions[0]
      shots[i] = correctActionInPlace(shots[i], actors[i], lines[i], picture =>
        picture.replace(/^(the )[a-z]+(?= )/i, (_, article: string) => article + lead))
    }
  }
  let outfit: Outfit | undefined
  for (let i = 0; i < shots.length; i++) {
    const scene = visuals[i]
    const line = lines[i]
    const prop = propInsert(scene)
    if ((prop && prop === propInsert(line)) || (keyAlone.test(scene) && detailBeat(scene) === detailBeat(line))) {
      if (/^(?:insert shot\. |only )/.test(scene)) {
        shots[i] += ' Object-only insert. Keep the cast off camera. No extra people or animals.'
      }
      continue
    }
    const prior: Outfit | undefined = outfit
    outfit = undefined
    const visual = action.exec(scenePlace(scene).core)
    const spoken = spokenAction(scenePlace(line).core)
    if (!visual || !spoken) continue
    const [, actor, color, garment, motion, qualifier, item] = visual
    if (!animals.has(actor) || animals.get(spoken[1]) !== actor || !items.has(item) ||
        items.get(spoken[6]) !== item || spoken[5] !== qualifier) continue

    const verb = verbs.get(spoken[4])
    const repeated = drift.length === 1 && i > 0 && i === drift[0] && !garment && !qualifier &&
      order?.some(a => a.actor === actor && a.item === item && a.verb === motion)
    if (verb && ((identity && verb === motion) || (verb === opposites.get(motion) && (!requested.has(motion) || repeated)))) {
      shots[i] = alignMotion(shots[i], scene, line, motion, verb)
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
