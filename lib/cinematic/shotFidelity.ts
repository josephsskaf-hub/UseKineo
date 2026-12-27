import { repairContact } from './propPlacement'
import { cabecalhoDaCena2612 } from './enquadramento2612' // KINEO-ENQUADRAMENTO-CABE-2612
import { alignDoor } from './sceneAnchor'
import { correctActionInPlace, scenePlace } from './scenePlace'
import { actors, items, colors, english, fold, vocab, cast, objects, hues, readBeat, definiteBeat, fields, withoutPageDirection, comparisonLines, type Beat } from './shotBeat'

// Only fixed vocabulary crosses the narration → image boundary. Keep references,
// framing, approved wording and safety edits intact. Never paste a line of speech.
export const SHOT_DIRECTION = [
  'Match the request and this exact voiceover beat. Start with one short sentence showing the requested subject, action and object. Put framing and light after it.',
  'Track who acts, who receives and what changes. Start each cut from the preceding result. Do not replay an earlier action or reveal the outcome too soon.',
  'Each time a character returns, repeat its species or role and a distinctive visible trait instead of a pronoun. Keep markings, outfit and props tied to their owner.',
  'Respect exits, handoffs, deliberate changes and time jumps. Keep object inserts free of unrequested people. Show the final action completing once and hold the visible result. An opened object stays open until the story closes it, and vice versa. For a still moment preserve stillness.',
].join(' ')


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
const garment = '(?:(?:'+english(colors)+') )?(?:scarf|hat|collar|cape|helmet|coat|jacket|dress|raincoat|sweater|hoodie)'
const leadRole = '(?:the |a |an )?(?:(?:little|tiny|young|small|white|brown|black|orange|red|grey|gray) ){0,2}('+english(actors)+')'
const lead = leadRole+'(?: (?:in|wearing) (?:a |an |the )?'+garment+')?'
const modifiers = '(?:(?:(?:'+english(colors)+'|wooden|small|old|little|brass|leather|silver) ){0,2}|(?:small|old|little) (?:'+english(colors)+') (?:wooden|leather) )'
const singleAction = new RegExp('^'+camera+lead+' (looks at|stares at|watches|stands beside|stands by|gazes at|opens|closes) (?:the |a |an )'+modifiers+'('+english(items)+')[.!]?$', 'i')
// Only for an exact, confirmed script and an automatic plan without a
// reference. Looking at a prop does not imply picking it up or opening it.
// Keep this separate from enact: the early adapter cannot verify authorship.
const observation = new RegExp('^'+article+'('+actors.join('|')+') (?:only |apenas |solo )?(?:watches|looks at|observes|observa|olha para|mira) '+article+'('+modifiers+')('+items.join('|')+')[.!]$')
const handling = new RegExp('^'+camera+lead+' (opens|closes|lifts|picks up) (?:the |an? )('+modifiers+')('+english(items)+')[.!]?$', 'i')
const definiteSubject = new RegExp('^'+camera+'the ', 'i')
function actionSubject(visual: string, verb: string) {
  const before = visual.indexOf(' '+verb+' ')
  return before < 0 ? '' : visual.slice(0,before).replace(new RegExp('^'+camera,'i'),'').toLowerCase().replace(/^(?:the|an?) /,'')
}
function restoreObservation(shot: string, speech: string, card?: { label: string; design: string }, wrapper: RegExp = prefix) {
  const start = (wrapper.exec(shot)?.[0].length ?? 0) + (card?.label.length ?? 0)
  const end = suffix.exec(shot)?.index ?? shot.length
  const core = shot.slice(start,end)
  const next = correctActionInPlace(core,core,fold(speech),(visual,spoken) => {
    const requested = observation.exec(spoken)
    const shown = handling.exec(visual)
    if (!requested || !shown || requested[3] === 'farol' || shown[3].toLowerCase() !== requested[2]) return
    const role = shown[1].toLowerCase()
    // "A girl" might introduce someone else. Portuguese "a menina"
    // instead refers back to the already identified girl.
    if (card && (!definiteSubject.test(visual) || !/^(?:the|a|o|el|la) /.test(spoken) ||
        spoken.startsWith('a '+role+' '))) return
    if (actionSubject(visual,shown[2]) !== (card?.design ?? role) ||
        cast.find(t => t.test.test(requested[1]))?.word !== role ||
        objects.find(t => t.test.test(requested[3]))?.word !== shown[4].toLowerCase()) return
    return visual.replace(' '+shown[2]+' ', ' watches ')
  })
  return next === core ? shot : shot.slice(0,start)+next+shot.slice(end)
}

// Only discount complete background sentences when checking an observation.
// "Leaves" can still be a departure, and a character or object can turn.
// Keep the original text for every other decision, including timing.
const ambientSentence = /(^|[.!] )(?:(?:the )?(?:(?:morning|evening) )?(?:light|sunlight) turns (?:gold|golden|red|pink|orange)(?: on the (?:garden )?wall)?|(?:the |autumn )leaves (?:fall|rustle|flutter)(?: in the wind)?)(?=[.!](?: |$))/gi
// With no stock camera text left to drop, drop optional light notes from the end instead.
function semLuzOpcional(shot: string, limit: number): string {
  let s = shot
  while (Array.from(s).length > limit && / (?:Warm light|Soft daylight|Natural light|Soft lighting)\.(?= Mouth closed, no speaking\.$|$)/.test(s)) s = s.replace(/ (?:Warm light|Soft daylight|Natural light|Soft lighting)\.(?= Mouth closed, no speaking\.$|$)/, '')
  return s
}
export function restoreObservations(shots: string[], lines: readonly string[],
    framing?: { axis: (index: number) => string; limit: number }) {
  if (shots.length !== lines.length || shots.some(s => guarded.test(s)) ||
      unconfirmedClaim(lines.join(' ')) || !independentBeats(lines.map(l => l.replace(ambientSentence, '$1ambient')))) return
  // Longer films rotate through stock camera instructions. Match only the
  // exact direction for this index, not an arbitrary camera request.
  const headers = shots.map((shot,i) => {
    if (!framing) return
    const medium = /^(?:Photoreal|3D animated|Anime|Illustrated) film\. /.exec(shot)?.[0]
    if (!medium) return
    const full = cabecalhoDaCena2612(shot, medium, framing.axis(i))
    if (full) return { medium, full }
  })
  const bodies = shots.map((shot,i) => shot.slice(headers[i]?.full.length ?? 0))
  // A card never supplies a missing subject. Only use a repeated outfit
  // immediately after the same solo introduction in both script and plan.
  const recurring = returningCast(bodies,lines)
  const card = recurring?.introduced && recurring.soloOpening && recurring.expectedOutfit && recurring.cards[1]
    ? { label: recurring.cards[1][0], design: recurring.design } : undefined
  const restored = new Set<number>()
  for (let i = 0; i < shots.length; i++) {
    const next = restoreObservation(bodies[i], lines[i], i === 1 ? card : undefined, framing ? prefix : freePrefix) // no framing = the free 15 s film
    if (next === bodies[i]) continue
    const header = headers[i]
    const framed = (header?.full ?? '') + next
    // As in promptDaCenaKling4, leave out optional camera text if it would
    // truncate a corrected action, its location or the safety instructions.
    shots[i] = framing && header && Array.from(framed).length > framing.limit ? semLuzOpcional(header.medium + next, framing.limit) : framed
    restored.add(i)
  }
  return restored
}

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
function enact(shot: string, line: string, states: ReadonlySet<string>): string | undefined {
  const requested = action.exec(line)
  const m = singleAction.exec(shot)
  if (!requested || !m) return
  const actor = cast.find(t => t.test.test(requested[1]))?.word
  const object = objects.find(t => t.test.test(requested[4]))?.word
  if (!actor || !object || m[1].toLowerCase() !== actor || m[3].toLowerCase() !== object) return
  if (requested[3] && requested[5]) return
  const hue = hues.find(t => t.test.test(requested[3] ?? requested[5] ?? ''))?.word
  const v = requested[2]
  const verb = /^(open|ab)/.test(v) ? 'opens' : /^(clos|fe|ci|ce)/.test(v) ? 'closes' : /^(kick|chu|pa)/.test(v) ? 'kicks'
    : /^(reads|le|leu|lee|leyo)$/.test(v) ? 'reads' : /^(throws|lanc|lanz)/.test(v) ? 'throws'
    : /^(picks|picked|recog|pega|pegou|apanh)/.test(v) ? 'picks up' : 'lifts'
  // Correct a reversed state only for an explicit matching actor and prop.
  // Never substitute a different active gesture (e.g. picking up an open book).
  const shown = m[2].toLowerCase()
  if ((shown === 'opens' || shown === 'closes') && verb !== 'opens' && verb !== 'closes') return
  if (shown !== verb && states.has(shown + ' ' + object)) return
  if ((verb === 'kicks' || verb === 'throws') && object !== 'ball') return
  if (verb === 'reads' && object !== 'book') return
  if (verb === 'picks up' && !['book','ball','key','hat','lantern','umbrella'].includes(object)) return
  if ((verb === 'opens' || verb === 'closes') && !['box','book','chest','door','suitcase','umbrella','backpack'].includes(object)) return
  if (object === 'door' && verb !== 'opens' && verb !== 'closes') return
  // Change only the object after the verb. A red fox can open a blue door.
  // Leave complex materials, ambiguous colors and names untouched.
  if (hue) {
    const simple = new RegExp(' (the|a|an) ((?:(?:small|old|little) )?)(?:('+english(colors)+') )?((?:wooden |leather )?'+object+'[.!]?)$', 'i')
    const part = simple.exec(shot)
    if (!part) return
    const noun = part[2]+hue+' '+part[4]
    const det = part[1].toLowerCase()==='the' ? 'the' : /^[aeiou]/i.test(noun) ? 'an' : 'a'
    shot = shot.slice(0,part.index) + ' '+det+' '+noun
  }
  return shown === verb ? shot : shot.replace(' '+m[2]+' ', ' '+verb+' ')
}

// Require the same single owner and object. Never infer a change from lighting,
// another character's wardrobe or a prop mentioned elsewhere in the story.
const context = '(?:'+article+'('+actors.join('|')+') (?:carries|holds|opens|wears|lifts|finds|has|carrega|segura|leva|abre|usa|encontra|tem|lleva|sostiene|viste|encuentra|tiene) )?'+article
const spokenColor = new RegExp('^'+context+'(?:('+colors.join('|')+') ('+items.join('|')+')|('+items.join('|')+') ('+colors.join('|')+'))[.!]?$')
const same = new RegExp('^'+context+'(?:same|mesm[oa]|mism[oa]) ('+items.join('|')+')[.!]?$')
const visualColor = new RegExp('^'+camera+'(?:(?:the |an? )?('+english(actors)+') (?:carries|holds|opens|wears|lifts|finds|has|with) )?(?:the |an? )?('+english(colors)+') ('+english(items)+')(?:(?: inside| in| at| outside) (?:a |the )?(?:cafe|office|garden|park|room|house|station|forest))?[.!]?$', 'i')
// Only remove known camera/style wrappers for matching. Preserve every byte
// around the action, including speech restrictions added by the provider adapter.
const prefix = /^(?:(?:Photoreal|3D animated|Anime|Illustrated) film\. )?(?:(?:Medium shot, subject centered and clearly readable|Close-up on a telling detail of the action, shallow depth of field|Clear well-lit shot of the final moment with the subject fully recognizable(?:, slow pull-back)?)\. )?/
// KINEO-CAMERA-DO-MOLDE-2712: the closing direction also reaches this step without its "slow pull-back" (lib/acaoAteOFim3011.ts removes it).
// KINEO-ENQUADRAMENTO-CABE-2612: the free film may carry any of its six stock directions. Longer films match theirs by index (restoreObservations), so they keep the short list.
const freePrefix = /^(?:(?:Photoreal|3D animated|Anime|Illustrated) film\. )?(?:(?:Medium shot, subject centered and clearly readable|Close-up on a telling detail of the action, shallow depth of field|Clear well-lit shot of the final moment with the subject fully recognizable(?:, slow pull-back)?|Tracking shot gliding alongside the subject, steady lateral travelling|Low-angle shot looking up at the subject, slow upward tilt|High-angle shot looking down over the scene, slow descending crane move)\. )?/
const suffix = /(?:, (?:slow push-in|shallow depth of field|warm light|soft daylight|natural light|soft lighting|gentle tracking shot)(?:, (?:warm light|soft daylight|natural light|soft lighting))?\.)?(?: (?:Warm light|Soft daylight|Natural light|Slow push-in|Shallow depth of field|Static camera)\.)*(?: The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame\.)?(?:,? no readable text, letters, numbers, labels or signage anywhere in the frame\.?)?(?: Mouth closed, no speaking\.)?$/
type Fact = { owner: string | undefined; item: string; hue: string }
function uncertainBeat(line: string) {
  return change.test(scenePlace(fold(line)).core)
}
export function independentBeats(lines: readonly string[]) {
  if (!lines.every((s,i) => !!s && (i === lines.length-1 || /[.!]$/.test(s)))) return false
  if (!lines.some(uncertainBeat)) return true
  // Portuguese "dos" can be part of a background sound. Only discount that
  // specific token in the ambiguity check. A possible returning subject,
  // another plural, a quotation or a negation still rules out the sequence.
  const ambient = /\b(?:ouve|escuta) o (?:som|barulho|canto) dos (?:passaros|sinos)\b/g
  const checked = lines.map(line => fold(line).replace(ambient, 'ambient sound'))
  return !checked.some(s => uncertainBeat(s) ||
    /\b(?:passaros?|pajaros?|birds?|sinos?|campanas?|bells?|nem|tampouco|jamais|ni|tampoco|jamas)\b/.test(s))
}

// A narrator can ask about an action or explicitly deny a report of it.
// Never turn that speech into a new visual instruction. Keep the narration
// intact, even when the question mark or denial falls in the next shot.
export function unconfirmedClaim(text: string) {
  const s = fold(text)
  // A modal in a later clause ("she drew it before it could disappear")
  // does not invalidate the action that already happened.
  return /[?¿？؟]|^(?:e se|if|what if|even if)\b|\b(?:rumou?rs?|boatos?|rumores|perhaps|maybe|possibly|talvez|tal vez|quizas?|puede que|pode ser que)\b/.test(s) ||
    /\b(?:(?:is|was|es|era|e|foi|fue) (?:false|untrue|fals[oa]|(?:(?:uma|una) )?mentira|a lie)|(?:is|was) not true|nao e verdade|no es verdad)\b/.test(s)
}

// A complete statement can be withdrawn in the next sentence. Do not
// discard unrelated actions just because a later sentence asks a question.
function retractsPrevious(lines: readonly string[], start: number) {
  if (start >= lines.length) return false
  // A cut may split even a short denial ("It was" / "a lie."). Look ahead
  // only from each sentence boundary, never across the next statement.
  let end = start
  while (end + 1 < lines.length && !/[.!?？؟]["'”’»)\]]{0,3}$/.test(lines[end].trim())) end++
  const next = fold(lines.slice(start,end+1).join(' '))
  return /^(?:(?:it|that|this|the previous statement) (?:was|is) (?:a lie|false|untrue|not true)|(?:(?:isso|isto|eso|esto) )?(?:(?:era|foi|fue|e|es) (?:(?:(?:uma|una) )?mentira|fals[oa])|nao e verdade|no es verdad))(?:[.!]|$)/.test(next)
}

// A question can straddle shots or follow a complete fact in one shot.
// Keep each confirmed fragment in its original shot. These lines are for
// visual inference only, never for audio or subtitles.
export function visualClaims(lines: readonly string[]) {
  const result = lines.map(() => '')
  const parts = lines.flatMap((line, i) => line.split(/(?<=[.!?？؟]["'”’»)\]]{0,3})\s+/).map(text => ({i,text})))
  const fragments = parts.map(p => p.text)
  let start = 0
  for (let j=0; j<parts.length; j++) {
    if (j < parts.length-1 && !/[.!?？؟]["'”’»)\]]{0,3}$/.test(parts[j].text)) continue
    const sentence = parts.slice(start,j+1)
    // A stated result can have a speculative cause. Keep only the result.
    if (sentence.length === 1 && !/[?¿？؟]/.test(sentence[0].text)) {
      sentence[0].text = sentence[0].text.replace(/,\s+(?:(?:perhaps|maybe|possibly) because|talvez por|(?:tal vez|quiz[aá]s?) por)\b.*/iu, '.')
    }
    if (!retractsPrevious(fragments,j+1) && !unconfirmedClaim(sentence.map(p => p.text).join(' '))) {
      for (const {i,text} of sentence) result[i] = (result[i] + ' ' + text).trim()
    }
    start = j+1
  }
  return result
}

// A word-aligned cut can separate a negation from the gesture it qualifies.
function ambiguousFragments(lines: readonly string[]) {
  const skip = new Set<number>()
  let start = 0
  for (let i=0; i<lines.length; i++) {
    if (i < lines.length-1 && !/[.!?？؟]["'”’»)\]]{0,3}$/.test(lines[i].trim())) continue
    const parts = lines.slice(start,i+1)
    if (retractsPrevious(lines,i+1) || unconfirmedClaim(parts.join(' ')) || (start < i && parts.some(uncertainBeat))) {
      for (let j=start; j<=i; j++) skip.add(j)
    }
    start = i+1
  }
  return skip
}
// Correct only a single, isolated fact with an established lead. Rendering
// tokens come from the closed vocabulary, never from arbitrary narration.
function restoreDetail(visual: string, want: Beat, seen: Beat) {
  if (want.object !== seen.object || !visual.startsWith('The '+seen.actor+' ')) return
  const diff = fields.filter(k => want[k] !== seen[k])
  const only = (key: keyof Beat) => diff.length === 1 && diff[0] === key
  // Holding something still and raising it are distinct on screen. Only
  // correct an isolated hand motion, never a handoff, pickup or prior state.
  if (only('action') && /^(holds|lifts)$/.test(want.action) && /^(holds|lifts)$/.test(seen.action) &&
      /^(key|book|lantern|box|ball|umbrella|suitcase)$/.test(want.object ?? '') && !want.place &&
      /^The \w+ (?:holds|lifts) the (?:\w+ )?\w+[.!]$/.test(visual)) {
    return visual.replace(' '+seen.action+' ', ' '+want.action+' ')
  }
  if (only('actor') && /^(lifts|holds|carries|watches|picks up)$/.test(want.action) &&
      !seen.place && !seen.recipient && /^(?:The \w+) (?:lifts|holds|carries|watches|picks up) the (?:\w+ )?\w+[.!]$/.test(visual)) {
    return visual.replace('The '+seen.actor+' ', 'The '+want.actor+' ')
  }
  // A handoff is one directed relation. Require both roles, reversed exactly.
  if (diff.length === 2 && want.action === 'gives' && seen.action === 'gives' &&
      want.actor === seen.recipient && want.recipient === seen.actor &&
      /^The \w+ (?:gives|hands) the (?:\w+ )?\w+ to the \w+[.!]$/.test(visual)) {
    return visual.replace('The '+seen.actor+' ', 'The '+want.actor+' ')
      .replace(' to the '+seen.recipient, ' to the '+want.recipient)
  }
  if (only('place') && want.action === 'waits' && seen.place && want.place &&
      /^The \w+ waits (?:in|inside|at) the [a-z ]+[.!]$/.test(visual)) {
    const place = want.place === 'office' ? 'inside the office'
      : want.place === 'at the station' && visual.includes(' inside ') ? 'inside the station' : want.place
    return visual.slice(0,visual.indexOf(' waits '))+' waits '+place+visual.slice(-1)
  }
  if (only('color') && want.color && seen.color && /^(holds|carries|lifts)$/.test(want.action) &&
      !seen.place && /^(umbrella|suitcase|book|box|key|lantern|kite|ball|bicycle)$/.test(want.object ?? '') &&
      visual.endsWith(' '+seen.color+' '+seen.object+visual.slice(-1))) {
    const article = /^[aeiou]/.test(want.color) ? 'an' : 'a'
    return visual.replace(' '+seen.color+' ', ' '+want.color+' ').replace(/ an? /, ' '+article+' ')
  }
  if (diff.length === 2 && diff.includes('action') && diff.includes('state') &&
      want.action === 'keeps' && want.state && /^(opens|closes)$/.test(seen.action) &&
      /^(door|box|chest)$/.test(want.object ?? '') &&
      /^The \w+ (opens|closes) the (?:\w+ )?\w+[.!]$/.test(visual)) {
    return visual.slice(0,-1).replace(' '+seen.action+' ', ' keeps ')+' '+want.state+visual.slice(-1)
  }
}

const wardrobe = new RegExp('^Identity: the ('+english(actors)+') wears (?:a|an) '+garment+'\\. ', 'i')
function isolatedDetail(shots: readonly string[], lines: readonly string[]) {
  // Require a simple complete scene on BOTH sides of every cut. Unresolved
  // pronouns, off-screen instructions and intentional changes abstain.
  let lead: string | undefined
  let repair: { index: number; text: string; prop?: string } | undefined
  const otherProps = new Set<string>()
  for (const [i,shot] of shots.entries()) {
    const line = lines[i].trim()
    if (!/^(?:The|A|O|El|La) [\p{L} -]+[.!]$/u.test(line)) return
    const start = freePrefix.exec(shot)?.[0].length ?? 0
    const end = suffix.exec(shot)?.index ?? shot.length
    const core = withoutPageDirection(shot.slice(start,end))
    const card = i === 0 ? wardrobe.exec(core) : undefined
    const visual = core.slice(card?.[0].length ?? 0)
    if (!/^The [a-z ]+[.!]$/.test(visual)) return
    const want = readBeat(line), seen = readBeat(visual)
    if (!want || !seen || line.startsWith('A '+want.actor+' ') || (card && card[1].toLowerCase() !== want.actor)) return
    if (!i) lead = want.actor
    if (want.actor !== lead) return
    if (fields.every(k => want[k] === seen[k])) {
      // Other concrete actions are safe only on independent objects.
      if (want.place || want.recipient) return
      if (want.object && /^(lifts|holds|carries|watches|picks up)$/.test(want.action)) otherProps.add(want.object)
      else if (!/^(arrives|smiles|waits)$/.test(want.action)) return
      continue
    }
    if (!i || repair) return
    if (want.recipient && !/ (?:to the|ao|à|al|a la|para [oa]) [\p{L}]+[.!]$/u.test(line)) return
    const next = restoreDetail(visual,want,seen)
    if (!next) return
    const check = readBeat(next)
    if (!check || fields.some(k => check[k] !== want[k])) return
    repair = { index:i, text:shot.slice(0,start)+next+shot.slice(start+core.length), prop:want.object }
  }
  return repair?.prop && otherProps.has(repair.prop) ? undefined : repair
}

// A middle shot may repeat its neighbour or misdirect a handoff. Require
// one discrepancy, the same prop on both sides and the explicit outcome.
// Never infer an absent role from a name or a pronoun.
export function repeatedMiddleBeat(shots: readonly string[], lines: readonly string[], axis?: (index: number) => string) {
  if (shots.length < 3 || shots.length > 24 || shots.length !== lines.length ||
      shots.some(s => typeof s !== 'string' || s.length > 512 || guarded.test(s)) ||
      lines.some(l => typeof l !== 'string' || l.length > 180 || !/[.!]$/.test(l))) return
  const contact = repairContact(shots, lines, axis)
  if (contact) return contact
  const beats: Beat[] = []
  const actions: string[] = []
  let gap = -1
  let gapOffset = 0
  for (const [i,shot] of shots.entries()) {
    const head = /^(?:Photoreal|3D animated|Anime|Illustrated) film\. /.exec(shot)?.[0] ?? ''
    const camera = axis && head ? axis(i)+'. ' : ''
    const start = head.length + (shot.startsWith(head+camera) ? camera.length : 0)
    // Only a standalone camera label can prefix a literal action. Preserve
    // its exact spelling and the article when splicing the correction back.
    const visual = withoutPageDirection(shot.slice(start).replace(/ Mouth closed, no speaking\.$/,''))
    const cue = /^(?:Close-up|Tracking shot|Medium shot|Wide shot): (?=[Tt]he )/.exec(visual)?.[0] ?? ''
    const body = cue ? visual.slice(cue.length).replace(/^the /, 'The ') : visual
    const want = definiteBeat(lines[i]), seen = definiteBeat(body)
    if (!want || !seen || want.place || seen.place || !/^The [a-z ]+[.!]$/.test(body)) return
    if (fields.some(k => want[k] !== seen[k])) {
      if (gap !== -1 || !i || i === shots.length-1) return
      gap = i
      gapOffset = start + cue.length
    }
    beats.push(want)
    actions.push(body)
  }
  if (gap < 1) return
  const from = beats[gap-1], step = beats[gap], to = beats[gap+1]
  if (!step.object || !/^(key|ball|lantern|book|box|suitcase|umbrella)$/.test(step.object) ||
      [from,to].some(b => b.object !== step.object || b.color !== step.color || b.recipient ||
        !/^(holds|carries|lifts)$/.test(b.action) || b.action === step.action) ||
      beats.some((b,i) => Math.abs(i-gap)>1 && (b.object === step.object || b.recipient)) ||
      from.actor !== step.actor || to.actor !== (step.recipient ?? step.actor)) return
  if (step.action !== 'gives' && step.action !== 'lifts' &&
      !(/^(opens|closes)$/.test(step.action) && /^(box|suitcase|book|umbrella)$/.test(step.object))) return
  const item = (step.color ? step.color+' ' : '')+step.object
  let next = 'The '+step.actor+' '+step.action+' the '+item+(step.recipient ? ' to the '+step.recipient : '')+'.'
  const inverse = step.action === 'opens' ? 'closes' : step.action === 'closes' ? 'opens' : undefined
  const body = actions[gap]
  const stop = body.slice(-1)
  if (body !== actions[gap-1] && body !== actions[gap+1] && !step.recipient) {
    // Only one literal discrepancy. Changing the object, a second role or a
    // qualifier is not an inversion. A zoom ("closes in") is not an action.
    if (from.state || to.state) return
    const seen = definiteBeat(body)
    if (!seen || seen.object !== step.object || seen.recipient ||
        ![step.action, inverse].includes(seen.action)) return
    const sameVerb = seen.action === step.action
    const actorChange = seen.actor !== step.actor
    const colorChange = seen.color !== step.color
    if (Number(!sameVerb) + Number(actorChange) + Number(colorChange) !== 1) return
    // A colour must be explicit on both sides. Never erase a character
    // who also appears in the story, or borrow a colour from another prop.
    if (sameVerb && (!seen.color || !step.color ||
        beats.some(b => b.actor !== step.actor || b.recipient || (b.object && b.object !== step.object)))) return
    const shown = (seen.color ? seen.color+' ' : '')+seen.object
    if (body !== 'The '+seen.actor+' '+seen.action+' the '+shown+stop) return
    next = next.slice(0,-1)+stop
  } else if (body !== actions[gap-1] && body !== actions[gap+1]) {
    // With no identifying colour, only repair an exact reversal of the two
    // holders confirmed in the adjacent shots. Never add or drop a colour.
    const handoff = /^The ([a-z]+) (gives|hands) the (?:([a-z]+) )?([a-z]+) to the ([a-z]+)([.!])$/.exec(actions[gap])
    if (!handoff || step.action !== 'gives' || !step.recipient || handoff[4] !== step.object) return
    const [,giver,verb,hue,,receiver,stop] = handoff
    const seen = definiteBeat(actions[gap])
    if (!seen || seen.actor !== giver || seen.recipient !== receiver || seen.color !== hue) return
    const roles = Number(giver !== step.actor) + Number(receiver !== step.recipient)
    if (Boolean(hue) !== Boolean(step.color) || (!hue && roles !== 2)) return
    if (roles && hue !== step.color) return
    if (roles === 2 && (giver !== step.recipient || receiver !== step.actor)) return
    next = 'The '+step.actor+' '+verb+' the '+item+' to the '+step.recipient+stop
  }
  const check = readBeat(next)
  if (!check || fields.some(k => check[k] !== step[k])) return
  const original = shots[gap]
  if (original.startsWith('the ', gapOffset)) next = 'the ' + next.slice(4)
  const text = original.slice(0, gapOffset) + next + original.slice(gapOffset + actions[gap].length)
  if (text.length <= 512) return { index: gap, text }
}

// Use after a single, generated opening frame and exact script confirmation.
// Preserve the opening, camera, style, narration and all manual decisions.
export function directAfterOpening(shots: string[], lines: readonly string[], axis?: (index: number) => string) {
  const changed = new Set<number>()
  if (shots.length !== lines.length || shots.length < 2 ||
      shots.some(s => typeof s !== 'string' || guarded.test(s)) ||
      lines.some(l => typeof l !== 'string') || unconfirmedClaim(lines.join(' '))) return changed
  // Strip only a verified camera prefix; preserve it byte for byte in the result.
  const heads = shots.map((s,i) => {
    if (!axis) return ''
    const medium = /^(?:Photoreal|3D animated|Anime|Illustrated) film\. /.exec(s)?.[0]
    return medium ? cabecalhoDaCena2612(s, medium, axis(i)) : ''
  })
  const visuals = shots.map((s,i) => s.slice(heads[i].length))
  const repair = isolatedDetail(visuals,comparisonLines(lines))
  if (repair) {
    shots[repair.index] = heads[repair.index] + repair.text
    return changed.add(repair.index)
  }
  if (!independentBeats(lines)) return changed
  const candidates = alignVisualFacts(visuals, lines)
  restoreObservations(candidates, lines)
  for (let i = 1; i < shots.length; i++) {
    const original = shots[i].slice(heads[i].length)
    if (original === candidates[i]) continue
    const from = / (opens|closes|lifts|picks up) /.exec(original)
    if (!from) continue
    const alternatives = ['watches']
    if (from[1] === 'opens') alternatives.push('closes')
    if (from[1] === 'closes') alternatives.push('opens')
    if (!alternatives.some(v => original.replace(from[0], ' '+v+' ') === candidates[i])) continue
    shots[i] = heads[i] + candidates[i]
    changed.add(i)
  }
  return changed
}

export function alignVisualFacts(shots: readonly string[], lines: readonly string[]): string[] {
  if (shots.length !== lines.length || !lines.every(l => typeof l === 'string')) return [...shots]
  const states = reversibleStates(lines)
  const skip = ambiguousFragments(lines)
  let prior: Fact | undefined
  return shots.map((original, i) => {
    const line = fold(lines[i])
    const last = prior
    prior = undefined
    if (skip.has(i)) return original
    // "no chão" is a Portuguese location. Keep the negation guard everywhere else.
    const withoutPlace = scenePlace(line).core
    const location = withoutPlace.replace(/\bporta no (chao|piso)\b/g, 'porta em $1')
    if (!line || change.test(location) || guarded.test(original)) return original
    const start = freePrefix.exec(original)?.[0].length ?? 0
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

// A repeated design card may sit between the framing and the real action.
// Only change a passive verb. Never use the card itself to supply a missing actor,
// rewrite the opening frame, repaint a prop, or change an explicit action.
const singleCard = new RegExp('^Identity: '+lead+'[.] ', 'i')
const visibleOutfit = new RegExp('^'+camera+leadRole+' (?:in|wearing|wears|is wearing|has on) (?:a |an |the )?('+garment+')\\b', 'i')
const introduction = new RegExp('^(?:([a-z]{2,32}), )?'+article+'('+actors.join('|')+')(?= |,|[.!])')
const garmentNoun = new RegExp('^'+garment+'$')
const outfitNouns = vocab([...items, 'dress|vestido', 'sweater|sueter', 'hoodie']).filter(t => garmentNoun.test(t.word))
const arrival = '(?:arrives|chega|llega|waits|espera|smiles|sorri|sonrie)'
const afterArrival = new RegExp('^(?:, )?'+arrival+' ')
const wearing = new RegExp('^(?:in|wearing|de|del|com|con|usando) '+article+'([a-z]+)(?: ([a-z]+))?(?=,|[.!]| '+arrival+'\\b)')
const simpleArrival = new RegExp('^'+arrival+'[.!]$')

// Resolve only the very next subject after a one-actor introduction. The
// visual card and the first shot must independently identify the same role.
// A conflict vetoes the card. No proof leaves ordinary role matching intact.
function introducedLead(line: string, role: string, outfit?: string) {
  const core = scenePlace(fold(line)).core
  const intro = introduction.exec(core)
  if (!intro) return undefined
  if (cast.find(entry => entry.test.test(intro[2]))?.word !== role) return false
  let rest = core.slice(intro[0].length).trimStart()
  const beforeOutfit = afterArrival.exec(rest)?.[0] ?? ''
  const worn = wearing.exec(rest.slice(beforeOutfit.length))
  if (worn) {
    const words = worn.slice(1).filter(Boolean)
    const item = outfitNouns.find(entry => words.some(w => entry.test.test(w)))?.word
    const hue = hues.find(entry => words.some(w => entry.test.test(w)))?.word
    if (!item) return undefined // A carried prop isn't a change of clothing.
    if ((words.length > 1 && !hue) || [hue,item].filter(Boolean).join(' ') !== outfit?.toLowerCase()) return false
    rest = beforeOutfit.trimEnd()+rest.slice(beforeOutfit.length+worn[0].length).trimStart()
  }
  if (intro[1]) {
    if (!/^\p{Lu}\p{Ll}{1,31}, /u.test(line) || !rest.startsWith(', ') ||
        cast.some(entry => entry.test.test(intro[1])) || /^(he|she|it|ela|ele|ella|el)$/.test(intro[1])) return undefined
    rest = rest.slice(2)
  }
  if (!simpleArrival.test(rest)) return undefined
  return {name:intro[1],role}
}
// Both the material and the prop must survive byte for byte. Only a missing
// color may be supplied, never a competing color or a reused prop.
function fillsMissingHue(tail: string, directed: string, shots: readonly string[], lines: readonly string[], index: number) {
  const plain = /^ the (?:(?:small|old|little) )?(wooden|leather) ([a-z]+)[.!]?$/.exec(tail)
  if (!plain || !hues.some(h => directed.endsWith(tail.replace(plain[1]+' ', h.word+' '+plain[1]+' ')))) return false
  const names = items.find(entry => entry.split('|')[0] === plain[2])
  if (!names) return false
  const mentioned = new RegExp('\\b(?:'+names+')(?:s|es)?\\b')
  return !shots.some((s,i) => {
    if (i === index) return false
    const text = fold(s+' '+lines[i])
    return mentioned.test(text) || mentioned.test(text.replace(/(?:inh|it)([oa]s?)\b/g,'$1'))
  })
}
function returningCast(shots: readonly string[], lines: readonly string[]) {
  if (shots.length !== lines.length || shots.length < 2) return
  // "No jardim" is a place, but "não abre" still vetoes the whole sequence.
  if (!independentBeats(lines) || unconfirmedClaim(lines.join(' '))) return
  const cards = shots.map(s => singleCard.exec(s.slice(freePrefix.exec(s)?.[0].length ?? 0)))
  const first = cards[0]
  if (!first || cards.some((c,i) => (c && c[0] !== first[0]) ||
      /(?:Identity|Visible)\b[^.:\n]*:|@(?:Image|Video|Audio)|<IMAGE_REF_/i.test(c ? shots[i].replace(c[0],'') : shots[i]))) return
  const design = first[0].slice('Identity: '.length,-2).toLowerCase().replace(/^(?:the|an?) /,'')
  const expectedOutfit = visibleOutfit.exec(design)?.[2]
  const opening = shots[0].split(first[0])[1].replace(suffix,'').toLowerCase().replace(/^(?:the|an?) /,'')
  const subject = opening.startsWith(design+' ') ? design : first[1].toLowerCase()
  // A bare role may omit wardrobe, but a conflicting outfit or second
  // subject cannot establish who returns. Require an actual opening verb.
  if (!opening.startsWith(subject+' ') ||
      !/^(?:arrives|waits|stands|sits|enters|walks|runs|smiles|waves|looks|watches|gazes|holds|finds|sees|carries|steps|approaches|stops|kneels|leans|opens|closes)\b/.test(opening.slice(subject.length+1))) return
  const introduced = introducedLead(lines[0],first[1].toLowerCase(),expectedOutfit)
  if (introduced === false) return
  const soloOpening = /^(?:arrives|waits|smiles)[.!]$/.test(opening.slice(subject.length+1))
  return { cards, first, design, expectedOutfit, introduced, soloOpening }
}
export function directReturningAction(shots: string[], lines: readonly string[], allowMissingHue = false) {
  const context = returningCast(shots,lines)
  if (!context) return
  const { cards, first, design, expectedOutfit, introduced, soloOpening } = context
  const states = reversibleStates(lines)
  const confirmed = new Set<number>()
  for (let i=1; i<shots.length; i++) {
    const card = cards[i]
    const shot = shots[i]
    const line = fold(lines[i])
    // An intervening shot can introduce a different lead even if the
    // planner repeated the old card. A prop cutaway alone proves no change.
    const body = shot.slice(freePrefix.exec(shot)?.[0].length ?? 0)
    const shown = visibleOutfit.exec(body.slice(card?.[0].length ?? 0))
    if (shown && shown[1].toLowerCase() === first[1].toLowerCase() && shown[2].toLowerCase() !== expectedOutfit) break
    if (!card || guarded.test(shot)) continue
    const start = shot.indexOf(card[0])+card[0].length
    const core = shot.slice(start,suffix.exec(shot)?.index ?? shot.length)
    const next = correctActionInPlace(core,core,line,(visual,spoken) => {
      const seen = singleAction.exec(visual)
      if (!seen || card[1].toLowerCase() !== seen[1].toLowerCase()) return
      const before = visual.indexOf(' '+seen[2]+' ')
      if (actionSubject(visual,seen[2]) !== design) return
      let comparison = spoken
      if (i === 1 && introduced && soloOpening) {
        const token = spoken.split(' ',1)[0]
        const agrees = /^(girl|woman)$/.test(introduced.role) ? /^(she|ela|ella)$/.test(token)
          : /^(boy|man)$/.test(introduced.role) && /^(he|ele|el)$/.test(token)
        if (agrees || token === introduced.name) comparison = introduced.role+spoken.slice(token.length)
      }
      const directed = enact(visual,comparison,states)
      if (!directed) return
      const tail = visual.slice(before+seen[2].length+1)
      if (!directed.endsWith(tail) && !(allowMissingHue && fillsMissingHue(tail,directed,shots,lines,i))) return
      // An exact active gesture is already right. Protect it from a later
      // reversal but never rewrite it or override another explicit action.
      if (/^(opens|closes)$/i.test(seen[2])) {
        if (directed === visual) confirmed.add(i)
        return
      }
      confirmed.add(i)
      return directed
    })
    if (next !== core) shots[i] = shot.slice(0,start)+next+shot.slice(start+core.length)
  }
  return confirmed
}

// Only a synthetic continuation can hold a completed action. Never substitute
// the original shot, a different object, or a gesture inferred from a name.
export function holdConfirmedResult(visual: string, speech: string): string | undefined {
  if (guarded.test(visual)) return
  const start = freePrefix.exec(visual)?.[0].length ?? 0
  const end = suffix.exec(visual)?.index ?? visual.length
  const core = visual.slice(start,end)
  const line = fold(speech)
  if (!core || change.test(scenePlace(line).core) || change.test(core)) return
  const held = correctActionInPlace(core,core,line,(shot,spoken) => {
    const seen = singleAction.exec(shot)
    if (!seen || !/^(opens|closes)$/i.test(seen[2]) || enact(shot,spoken,new Set()) !== shot) return
    const state = seen[2].toLowerCase() === 'opens' ? 'open' : 'closed'
    return shot.replace(' '+seen[2]+' ',' keeps ').replace(/([.!]?)$/, ' '+state+'$1')
  })
  return held === core ? undefined : visual.slice(0,start)+held+visual.slice(end)
}

// Only apply a per-shot correction if the complete script proves the mapping.
// Never reconstruct narration from word counts or cross a reference boundary.
export function directNarratedShots(shots: readonly string[], lines: readonly string[], narration: string, hasReference: boolean,
    options?: { allowMissingVisuals: boolean }): string[] {
  const clean = (s: string) => s.trim().replace(/\s+/g,' ')
  if (hasReference || typeof narration !== 'string' || !shots.length || shots.length !== lines.length ||
      shots.some(s => typeof s !== 'string') || lines.some(l => typeof l !== 'string' || !l.trim()) ||
      clean(lines.join(' ')) !== clean(narration)) return [...shots]
  if (shots.every(s => s.trim())) return alignVisualFacts(shots, lines)
  // Setting cleanup can empty a neighboring picture. Keep its slot and all
  // narration (even a retraction split across cuts). Never fill the gap or
  // infer a pose, color or location from another picture or a search hint.
  if (!options?.allowMissingVisuals) return [...shots]
  const candidates = alignVisualFacts(shots, lines)
  return shots.map((shot, i) => {
    const shown = singleAction.exec(shot)?.[2]
    if (shown !== 'opens' && shown !== 'closes') return shot
    const opposite = shot.replace(' ' + shown + ' ', shown === 'opens' ? ' closes ' : ' opens ')
    return candidates[i] === opposite ? opposite : shot
  })
}
