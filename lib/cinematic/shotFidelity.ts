import { alignDoor } from './sceneAnchor'
import { correctActionInPlace, scenePlace } from './scenePlace'

// Only fixed vocabulary crosses the narration → image boundary. Keep references,
// framing, approved wording and safety edits intact. Never paste a line of speech.
export const SHOT_DIRECTION = [
  'Match the request and this exact voiceover beat. Start with one short sentence showing the requested subject, action and object. Put framing and light after it.',
  'Track who acts, who receives and what changes. Start each cut from the preceding result. Do not replay an earlier action or reveal the outcome too soon.',
  'Each time a character returns, repeat its species or role and a distinctive visible trait instead of a pronoun. Keep markings, outfit and props tied to their owner.',
  'Respect exits, handoffs, deliberate changes and time jumps. Keep object inserts free of unrequested people. Show the final action completing once and hold the visible result. An opened object stays open until the story closes it, and vice versa. For a still moment preserve stillness.',
].join(' ')

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
const actors = ['fox|raposa|zorro|zorra','dog|cachorro|cao|perro','cat|gato|gata','rabbit|coelho|conejo','girl|menina|nina','boy|menino|nino','woman|mulher|mujer','man|homem|hombre','robot|robo','squirrel|esquilo|ardilla','bear|urso|oso','bird|passaro|pajaro','capybara|capivara|carpincho','pilot|piloto','dragon|dragao|dragoncito','wolf|lobo|loba','penguin|pinguim|pinguino','snowman|boneco de neve|muneco de nieve','owl|coruja|buho','puppy|cachorrinho|cachorrinha']
const items = ['umbrella|guarda-chuva|paraguas','suitcase|mala|maleta','book|livro|libro','box|caixa|caja','chest|bau|cofre','door|porta|puerta','lantern|lanterna|farol','key|chave|llave','kite|pipa|cometa','ball|bola|pelota','bicycle|bicicleta','backpack|mochila','scarf|cachecol|bufanda','hat|chapeu|sombrero','jacket|jaqueta|chaqueta','collar|coleira','coat|casaco|abrigo','helmet|capacete|casco','cape|capa','raincoat|impermeable']
const colors = ['red|vermelh[oa]|roj[oa]','blue|azul','green|verde','yellow|amarel[oa]|amarill[oa]','white|branc[oa]|blanc[oa]','black|pret[oa]|negr[oa]','purple|rox[oa]|morad[oa]','pink|rosa','orange|laranja|naranja','brown|marrom|marron','golden|dourad[oa]|dorad[oa]']
const english = (options: string[]) => options.map(entry => entry.split('|')[0]).join('|')
const vocab = (options: string[]) => options.map(entry => ({ word:entry.split('|')[0], test:new RegExp('^(?:' + entry + ')$') }))
const cast = vocab(actors), objects = vocab(items), hues = vocab(colors)
const article = '(?:(?:a|an|the|um|uma|o|un|una|el|la) )?'
const change = /\b(?:another|other|both|second|two|different|changes?|changed|swaps?|switches|replaces?|turns?|takes? off|puts? on|hands over|trades?|gives?|drops?|leaves?|removes?|loses?|paints?|painted|new|later|next day|before|after|meanwhile|flashback|imagines?|dreams?|without|not|never|no|missing|except|instead|if|might|would|could|wants?|tries|outr[oa]|otr[oa]|nov[oa]|nuev[oa]|dois|duas|dos|segund[oa]|troca|muda|tira|pinta|larga|deixa|perde|entrega|depois|mais tarde|nao|sem|nunca|antes|sonha|cambia|quita|deja|despues|sin|talvez|tal vez|si|se)\b|n['’]t\b|[?"“”]/i
const guarded = /@(?:image|video|audio)|<image_ref_|https?:|(?:^|\s)(?:no|avoid) (?:extra )?(?:people|humans|characters)|\b(?:caption|reads|written|lettering|sign says|dialogue:)\b/i

// An exact narrated action wins over a passive placeholder only if both subject
// and object are already visible. No entity creation, no free-form extraction.
const action = new RegExp('^'+article+'('+actors.join('|')+') (?:finally |finalmente )?(opens|opened|abre|abriu|abrio|closes|closed|fecha|fechou|cierra|cerro|lifts|levanta|levantou|levanto|kicks|chuta|chutou|patea|pateo|reads|le|leu|lee|leyo|throws|lanca|lanz[ao]|picks up|picked up|recoge|recogio|pega|pegou|apanha|apanhou) '+article+'(?:('+colors.join('|')+') )?('+items.join('|')+')(?: ('+colors.join('|')+'))?[.!]?$')
const camera = '(?:(?:close-up|medium shot|wide shot|tracking shot)(?: of |[:,] ))?'
// Keep framing and light outside the match. Permit only simple, unambiguous
// modifiers. Never infer a subject from a pronoun, quote or a different shot.
// Keep the actor's clothing separate from the object of the action.
const clothing = '(?: (?:in|wearing) (?:a |an |the )?(?:(?:'+english(colors)+') )?(?:scarf|hat|collar|cape|helmet|coat|jacket|dress|raincoat|sweater|hoodie))?'
const singleAction = new RegExp('^'+camera+'(?:the |a |an )?(?:(?:little|tiny|young|small|white|brown|black|orange|red|grey|gray) ){0,2}('+english(actors)+')'+clothing+' (looks at|stares at|watches|stands beside|stands by|gazes at|opens|closes) (?:the |a |an )(?:(?:'+english(colors)+'|wooden|small|old|little|brass|leather|silver) ){0,2}('+english(items)+')[.!]?$', 'i')
// When the script both opens and closes a prop, only the ordered Cartoon
// pass has the brief and the complete sequence. An early repair would bypass
// its intent checks, including on the second pass through the provider adapter.
function reversibleStates(lines: readonly string[]) {
  const states = new Set<string>()
  for (const raw of lines) {
    const beat = action.exec(scenePlace(fold(raw)).core)
    if (!beat) continue
    const item = objects.find(t => t.test.test(beat[4]))?.word
    if (!item) continue
    if (/^(open|ab)/.test(beat[2])) states.add('opens ' + item)
    if (/^(clos|fe|ci|ce)/.test(beat[2])) states.add('closes ' + item)
  }
  return states
}
function enact(shot: string, line: string, states: ReadonlySet<string>): string {
  const requested = action.exec(line)
  const m = singleAction.exec(shot)
  if (!requested || !m) return shot
  const actor = cast.find(t => t.test.test(requested[1]))?.word
  const object = objects.find(t => t.test.test(requested[4]))?.word
  if (!actor || !object || m[1].toLowerCase() !== actor || m[3].toLowerCase() !== object) return shot
  if (requested[3] && requested[5]) return shot
  const hue = hues.find(t => t.test.test(requested[3] ?? requested[5] ?? ''))?.word
  const v = requested[2]
  const verb = /^(open|ab)/.test(v) ? 'opens' : /^(clos|fe|ci|ce)/.test(v) ? 'closes' : /^(kick|chu|pa)/.test(v) ? 'kicks'
    : /^(reads|le|leu|lee|leyo)$/.test(v) ? 'reads' : /^(throws|lanc|lanz)/.test(v) ? 'throws'
    : /^(picks|picked|recog|pega|pegou|apanh)/.test(v) ? 'picks up' : 'lifts'
  // Correct a reversed state only for an explicit matching actor and prop.
  // Never substitute a different active gesture (e.g. picking up an open book).
  const shown = m[2].toLowerCase()
  if ((shown === 'opens' || shown === 'closes') && verb !== 'opens' && verb !== 'closes') return shot
  if (shown !== verb && states.has(shown + ' ' + object)) return shot
  if ((verb === 'kicks' || verb === 'throws') && object !== 'ball') return shot
  if (verb === 'reads' && object !== 'book') return shot
  if (verb === 'picks up' && !['book','ball','key','hat','lantern','umbrella'].includes(object)) return shot
  if ((verb === 'opens' || verb === 'closes') && !['box','book','chest','door','suitcase','umbrella','backpack'].includes(object)) return shot
  if (object === 'door' && verb !== 'opens' && verb !== 'closes') return shot
  // Change only the object after the verb. A red fox can open a blue door.
  // Leave complex materials, ambiguous colors and names untouched.
  if (hue) {
    const simple = new RegExp(' (?:the|a|an) (?:('+english(colors)+') )?'+object+'[.!]?$', 'i')
    const part = simple.exec(shot)
    if (!part) return shot
    const noun = part[0].slice(part[0].lastIndexOf(' ') + 1)
    const det = /^ the /i.test(part[0]) ? 'the' : /^[aeiou]/.test(hue) ? 'an' : 'a'
    shot = shot.slice(0,part.index) + ' '+det+' '+hue+' '+noun
  }
  return shot.replace(' '+m[2]+' ', ' '+verb+' ')
}

// Require the same single owner and object. Never infer a change from lighting,
// another character's wardrobe or a prop mentioned elsewhere in the story.
const context = '(?:'+article+'('+actors.join('|')+') (?:carries|holds|opens|wears|lifts|finds|has|carrega|segura|leva|abre|usa|encontra|tem|lleva|sostiene|viste|encuentra|tiene) )?'+article
const spokenColor = new RegExp('^'+context+'(?:('+colors.join('|')+') ('+items.join('|')+')|('+items.join('|')+') ('+colors.join('|')+'))[.!]?$')
const same = new RegExp('^'+context+'(?:same|mesm[oa]|mism[oa]) ('+items.join('|')+')[.!]?$')
const visualColor = new RegExp('^'+camera+'(?:(?:the |an? )?('+english(actors)+') (?:carries|holds|opens|wears|lifts|finds|has|with) )?(?:the |an? )?('+english(colors)+') ('+english(items)+')(?:(?: inside| in| at| outside) (?:a |the )?(?:cafe|office|garden|park|room|house|station|forest))?[.!]?$', 'i')
// Only remove known camera/style wrappers for matching. Preserve every byte
// around the action, including speech restrictions added by the provider adapter.
const prefix = /^(?:(?:Photoreal|3D animated|Anime|Illustrated) film\. )?(?:(?:Medium shot, subject centered and clearly readable|Close-up on a telling detail of the action, shallow depth of field|Clear well-lit shot of the final moment with the subject fully recognizable, slow pull-back)\. )?/
const suffix = /(?:, (?:slow push-in|shallow depth of field|warm light|soft daylight|natural light|soft lighting|gentle tracking shot)(?:, (?:warm light|soft daylight|natural light|soft lighting))?\.)?(?: (?:Warm light|Soft daylight|Natural light|Slow push-in|Shallow depth of field|Static camera)\.)*(?: The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame\.)?(?:,? no readable text, letters, numbers, labels or signage anywhere in the frame\.?)?(?: Mouth closed, no speaking\.)?$/
type Fact = { owner: string | undefined; item: string; hue: string }
export function alignVisualFacts(shots: readonly string[], lines: readonly string[]): string[] {
  if (shots.length !== lines.length || !lines.every(l => typeof l === 'string')) return [...shots]
  const states = reversibleStates(lines)
  let prior: Fact | undefined
  return shots.map((original, i) => {
    const line = fold(lines[i])
    const last = prior
    prior = undefined
    // "no chão" is a Portuguese location. Keep the negation guard everywhere else.
    const withoutPlace = scenePlace(line).core
    const location = withoutPlace.replace(/\bporta no (chao|piso)\b/g, 'porta em $1')
    if (!line || change.test(location) || guarded.test(original)) return original
    const start = prefix.exec(original)?.[0].length ?? 0
    const end = suffix.exec(original)?.index ?? original.length
    const subject = original.slice(start, end)
    const rewrap = (value: string) => original.slice(0, start) + value + original.slice(end)
    if (!subject || change.test(subject)) return original
    const anchored = alignDoor(subject, line)
    if (anchored !== subject) return rewrap(anchored)
    if (change.test(withoutPlace)) return original
    const directed = correctActionInPlace(subject, subject, line,
      (picture, spoken) => enact(picture, spoken, states))
    const seen = visualColor.exec(directed)
    const adjusted = directed === subject ? original : rewrap(directed)
    if (!seen) return adjusted
    const m = spokenColor.exec(line)
    const back = same.exec(line)
    if (!m && !back) return adjusted
    const owner = cast.find(t => t.test.test(m?.[1] ?? back?.[1] ?? ''))?.word
    const item = objects.find(t => t.test.test(m?.[3] ?? m?.[4] ?? back?.[2] ?? ''))?.word
    if (!item || item !== seen[3].toLowerCase() || owner !== seen[1]?.toLowerCase()) return adjusted
    const hue = m ? hues.find(t => t.test.test(m[2] ?? m[5]))?.word
      : last && last.item === item && last.owner === owner ? last.hue : undefined
    if (!hue) return adjusted
    prior = {owner, item, hue}
    const old = seen[2]
    if (hue === old.toLowerCase()) return adjusted
    const replacement = /^[A-Z]/.test(old) ? hue[0].toUpperCase()+hue.slice(1) : hue
    return rewrap(directed.replace(old, replacement))
  })
}

// Only apply a per-shot correction if the complete script proves the mapping.
// Never reconstruct narration from word counts or cross a reference boundary.
export function directNarratedShots(shots: readonly string[], lines: readonly string[], narration: string, hasReference: boolean): string[] {
  const clean = (s: string) => s.trim().replace(/\s+/g,' ')
  if (hasReference || typeof narration !== 'string' || !shots.length || shots.length !== lines.length ||
      shots.some(s => typeof s !== 'string' || !s.trim()) || lines.some(l => typeof l !== 'string' || !l.trim()) ||
      clean(lines.join(' ')) !== clean(narration)) return [...shots]
  return alignVisualFacts(shots, lines)
}
