import { eixoCurtoKling4, MOLDE_DO_FIM_SEM_CAMERA_2712, PLANOS_DO_FILME_GRATIS } from './cenaKling4'
import { KLING25_SHOT_AXES } from './klingShots'

export const DETAIL_MEMORY_1312: 'internal' | 'public' = 'public'
// Persist only unambiguous visible traits from the visual plan. No free text,
// inferred names or instructions from narration. The current shot controls presence.
const colors = 'red|blue|green|yellow|orange|purple|pink|white|black|brown|golden|silver|gray|grey|teal'
const actors = 'fox|wolf|dog|puppy|kitten|cat|rabbit|bunny|squirrel|bear|dragon|owl|bird|duck|penguin|capybara|robot'
const outfits = 'hoodie|cap|scarf|raincoat|coat|hat|jacket|backpack|satchel|collar|cape|sweater|dress|helmet|shirt'
const isOutfit = new RegExp('^(?:' + outfits + ')$')
const props = 'key|door|suitcase|umbrella|lantern|box|chest|compass|kite|ball|bicycle|boat|car|book'
const trait = new RegExp('\\b(' + colors + ') (?:wooden |little |tiny |small )?(' + actors + '|' + outfits + '|' + props + ')\\b', 'gi')
const change = /\b(?:changes?|changed|turns? into|turns? (?:red|blue|green|yellow|black|white)|transforms?|paints?|painted|removes?|takes? off|puts? on|swaps?|another|different|second|other|instead|without|muda|troca|tira|pinta|outr[oa]|cambia|quita|otr[oa])\b/i
// A pause ("for a second") doesn't introduce a second actor. A noun, adjective
// or hyphen could still signal a new design. Mask only clear time expressions
// for this check, leaving the original shot text and any other change intact.
const pause = /\b(?:for|wait(?:s|ed)?)\s+(?:a|one)\s+second\b(?=\s*(?:$|[.!?;…])|,?\s+(?:i|we|you|he|she|it|they|then|before|while|until)\b|\s+and\s+(?:then|listen(?:s|ed)?|look(?:s|ed)?|turn(?:s|ed)?)\b)/gi
// A second prop rules out a shared design for that prop, not for the cast.
// Require the end of a noun phrase. "A second door keeper" is still ambiguous.
const ordinalProp = new RegExp('\\b(?:a|the)\\s+second\\s+(?:(?:' + colors + ')\\s+)?(' + props + ')\\b(?=\\s*(?:$|[.,!?;…])|\\s+(?:in|at|to|from|behind|near|on|beside|under|with|opens|closes)\\b)', 'gi')
function hasVisualChange(text: string, ambiguous: Set<string>): boolean {
  const checked = text.replace(pause, ' ').replace(ordinalProp, (_, prop: string) => {
    ambiguous.add(prop.toLowerCase())
    return ' '
  })
  return change.test(checked)
}
const cartoonActors = actors + '|snowman|panda|otter|turtle|raccoon|dinosaur|elephant|monkey|bulldog'
const roles = 'keeper|sailor|baker|pilot|rider|child|girl|boy|woman|man|' + cartoonActors
const rolePresent = new RegExp('\\b(?:' + roles + ')\\b', 'i')
const visualRole = new RegExp('\\b(?:' + roles + ')\\b', 'gi')
const animalOrCreature = new RegExp('\\b(?:' + cartoonActors + ')\\b', 'i')
export function creatureInOpening(shot: string): boolean {
  return animalOrCreature.test(shot)
}
const propOnly = new RegExp('^(?:' + colors + ') (?:' + props + ')$')

// The photo already defines the cast. Textual inferences about colour or
// wardrobe can contradict it, even when automatic casting is switched off.
export function propMemory(traits: readonly string[]): string[] {
  return traits.filter(t => propOnly.test(t))
}

// Use the subject of an action, never a bystander, a mention in dialogue
// or an identity card. Numbers are local to the actual provider request.
const visibleAction = /^(?:walks|runs|returns|arrives|waits|opens|closes|lifts|holds|carries|waves|smiles|looks|watches|turns|jumps|sits|stands|nods|flies|sleeps|enters|picks up|reaches|steps|moves|crosses|kicks|leans|catches|crouches|dances|laughs|blinks|kneels|hides|whispers|whistles)\b/i
const axes = new Set([...KLING25_SHOT_AXES.map((_,i)=>eixoCurtoKling4(i)),
  ...PLANOS_DO_FILME_GRATIS.flatMap(([,s])=>[s,s.split(', ').slice(0,2).join(', ')]), MOLDE_DO_FIM_SEM_CAMERA_2712])
function subjectAction(shot: string) {
  const body = shot.replace(/^(?:Photoreal|3D animated|Anime|Illustrated) film\. /,'')
  const end = body.indexOf('. ')
  if (end >= 0 && axes.has(body.slice(0,end))) return body.slice(end+2)
  return body.replace(/^(?:Wide shot|Medium shot|Close-up)(?: of |[.,] )/i,'')
}
const reference = /(?:the (?:animal|person|character) in the (first|second) reference image|<IMAGE_REF_([01])>)/gi
function referenceCuts(shots: readonly string[], count: number, story: string) {
  if (shots.length < 2 || count > 2 || depiction.test(story) || change.test(story.replace(reference,' ')) ||
      /\b(?:dreams?|imagines?|not|never|nao|sem|sin|nunca|flashback|disguise|twins?)\b|[?"]/.test(story)) return ''
  const positions: number[][] = [[],[]]
  for (const [i,shot] of shots.entries()) {
    const action = subjectAction(shot)
    const found = Array.from(action.matchAll(reference))
    if (found.length !== 1 || found[0].index !== 0 || !visibleAction.test(action.slice(found[0][0].length).trimStart())) continue
    const index = found[0][1] ? Number(found[0][1].toLowerCase() === 'second') : Number(found[0][2])
    if (index >= count) return ''
    positions[index].push(i + 1)
  }
  const returns = positions.flatMap((nums,i) => nums.length < 2 ? [] :
    [(i ? 'second' : 'first') + ' photo subject in shots ' + nums.join(', ')])
  return returns.length ? ' Match only the indicated subject on return (' + returns.join('; ') + '), even after a reverse angle.' : ''
}

// Bind a return to the first frame, not to the person/animal in the preceding
// shot. Only emit a role from the fixed vocabulary and actual shot numbers.
// No attempt to infer an identity from dialogue, or to introduce an absent actor.
export function photoContinuity(shots: readonly string[], referenceCount: number, spoken: string, lines?: readonly string[]): string {
  if (!shots.length) return ''
  if (referenceCount > 0) {
    const owner = referenceCount === 1 ? 'Use the photo for its subject only.' :
      'Keep each photo paired with its own subject, even when positions reverse. Never assign identity by screen position. Never blend faces or exchange markings.'
    return owner + ' On re-entry, match the original face, markings and scale. Follow scripted changes. Do not add anyone to an empty shot.' +
      referenceCuts(shots,referenceCount,bindingStory(shots,spoken))
  }
  if (shots.length < 2) return ''
  const rule = 'On re-entry, match the opening cast to the image, including face proportions, markings and relative size. Keep scripted changes.'
  const narrative = bindingStory(shots, spoken)
  const ambiguous = conflictingNamedRoles([...shots, spoken])
  if (hasVisualChange(narrative, ambiguous) || depiction.test(narrative) || transfer.test(narrative)) return rule
  // A generated model sheet is metadata, not evidence that its subject
  // appears. Count roles only in the action. Different sheets can describe
  // different individuals of the same species, so do not join them.
  const sheets = new Set<string>()
  const actions = shots.map(s => s.replace(/(?:^|\. )Identity: ([^.\r\n]+)\.(?= |$)/g, (_, sheet: string) => {
    sheets.add(sheet)
    return '. '
  }))
  if (sheets.size > 1 || actions.some(s => /\bIdentity:/.test(s))) return rule
  if (!sheets.size && lines && lines.length === shots.length && lines.every(Boolean)) {
    const pair = openingPair(actions, lines, narrative)
    if (pair) return pair
  }
  const opening = namedLead(actions[0])
  if (opening && !sheets.size) {
    const returns = actions.flatMap((s,i) => i && returnsByName(s,opening.name) ? [i+1] : [])
    if (returns.length && !contradictsLead([...actions,spoken],opening)) {
      return 'For the subject named at the start of shot 1, match the opening image in ' +
        (returns.length === 1 ? 'shot ' : 'shots ') + returns.join(', ') +
        '. Keep its face, markings and proportions distinct from other subjects. Respect scripted changes and framing.'
    }
    // "Luna's puppy" or "a stray puppy plays with Luna's ball" is not
    // evidence that Luna is back. Never fall through to a species match.
    return rule
  }
  const cues: string[] = []
  for (const role of new Set(actions[0].toLowerCase().match(visualRole) ?? [])) {
    if (ambiguous.has(role) || many(role, narrative)) continue
    const word = new RegExp('\\b' + role + '\\b', 'gi')
    if (actions.some(s => (s.match(word)?.length ?? 0) > 1 || negated(role, s))) continue
    const returns = actions.flatMap((s, i) => i > 0 && s.match(word) ? [i + 1] : [])
    if (returns.length) cues.push(role + ' in ' + (returns.length === 1 ? 'shot ' : 'shots ') + returns.join(', '))
    if (cues.length === 3) break
  }
  return cues.length ? 'Match the opening image when visible (' + cues.join('; ') + '). Preserve face proportions, markings and relative size across cuts. Keep scripted changes.' : rule
}
// Names only discriminate repeated roles. They are never appended to prompts.
// Do not infer a shared costume or a continuous action just because two
// separately introduced characters are both described as "the bulldog".
const namedBefore = new RegExp('(?:^|[^\\p{L}])([\\p{Lu}][\\p{L}’-]{1,39}),? (?:the|an?) (?:(?:tiny|little|young|baby|small|' + colors + ') ){0,2}(' + roles + ')\\b','gu')
const namedAfter = new RegExp('\\b(' + roles + ') (?:named|called) ([\\p{Lu}][\\p{L}’-]{1,39})(?![\\p{L}’-])','gu')
const notName = /^(?:Then|Now|When|Suddenly|Finally|Meanwhile|Next|Behind|Above|Below|Inside|Outside|While|As|But|If|And|Beside|Near|Under|After|Before|Only|With|At|On|In|By|Is|The|An|She|He|It|They|This|That|Her|His|Its|One|Both|Two|Each)$/
type Lead = {name: string; role: string}
function namedLead(shot: string): Lead | undefined {
  const raw = subjectAction(shot)
  const first = raw.matchAll(namedBefore).next().value
  if (!first || first.index !== 0 || !raw.startsWith(first[1]) || notName.test(first[1]) || !/^[\p{Lu}][\p{Ll}’-]+$/u.test(first[1])) return
  const rest = raw.slice(first[0].length).replace(/^,? /,'')
  if (!visibleAction.test(rest) && !/^(?:wearing |in |with |has |wears )/.test(rest)) return
  return {name:first[1], role:first[2]}
}
// A second subject may be unnamed or absent from the species vocabulary.
// Accept only a single action with an optional known prop or simple setting.
const soloTail = new RegExp('^(?: (?:(?:at|by|near|under|through|on|in|toward|to|from) )?(?:a|an|the) (?:(?:'+colors+') )?(?:'+props+'|tree|window|lake|garden|path|park|bridge|gate|bench|table|station))?[.!]?$')
function returnsByName(shot: string, name: string) {
  const action = subjectAction(shot)
  if (!action.startsWith(name+' ')) return false
  const rest = action.slice(name.length+1)
  const verb = visibleAction.exec(rest)?.[0]
  if (!verb) return false
  return soloTail.test(rest.slice(verb.length).split(/(?<=[.!]) (?:Any writing in this shot stays blurred|Mouth closed|[Nn]o readable text|[Nn]o text)\b/)[0])
}
function contradictsLead(shots: readonly string[], lead: Lead) {
  return shots.some(s => [...s.matchAll(namedBefore)].some(([,name,role]) => name === lead.name && role !== lead.role) ||
    [...s.matchAll(namedAfter)].some(([,role,name]) => name === lead.name && role !== lead.role))
}
export function conflictingNamedRoles(lines: readonly string[]): Set<string> {
  const names = new Map<string, string>()
  const conflict = new Set<string>()
  function add(role: string, name: string) {
    const previous = names.get(role)
    if (previous && previous !== name) conflict.add(role)
    names.set(role, name)
  }
  for (const line of lines) {
    for (const [,name,role] of line.matchAll(namedBefore)) {
      if (!notName.test(name)) add(role, name)
    }
    for (const [,role,name] of line.matchAll(namedAfter)) add(role,name)
  }
  return conflict
}
const plurals: Record<string,string> = { child:'children', man:'men', woman:'women', snowman:'snowmen', wolf:'wolves', puppy:'puppies', bunny:'bunnies', scarf:'scarves' }
function many(role: string, story: string): boolean {
  const plural = plurals[role] ?? role + '(?:s|es)'
  return new RegExp('\\b(?:two|three|four|several|both|another|pair of|no) (?:\\w+ ){0,2}' + role + '\\b|\\b' + plural + '\\b','i').test(story)
}
const worn = new RegExp('\\b(' + roles + ') (?:in|wearing|with) (?:a |an |the )?(' + colors + ') (' + outfits + ')\\b', 'gi')
function negated(noun: string, description: string): boolean {
  return new RegExp('\\b(?:not|never|no|without|neither|nor|except|missing|absent)\\b[^.,;]{0,24}\\b' + noun + '\\b', 'i').test(description)
}
// A costume may appear only in the first visual. Bind it to a returning
// role, never to the whole cast. Names, raw dialogue and camera directions
// are not copied into the resulting memory.
const garment = new RegExp('\\b(' + roles + ') (?:in|wearing|wears) (?:a |an |the )?(' + colors + ') (' + outfits + ')\\b', 'gi')
const transfer = /\b(?:gave|gives?|giving|hands? over|hands (?:the|a|an)|handed|passed|passes|trades?|shares?|borrows?|lends?|loses?|lost|drops?|dropped|leaves? (?:the|a|it)|left behind|exchanges?|disguis\w*|dyes?|missing|absent|no longer|never|not|dreams?|imagines?|twins?|identical|later|earlier|flashback|entreg\w*|passou|deixa|deixou|perdeu|empresta|sem|nao|nunca|despues|cambio|sin|perdio|regala|deja|quita|tiro[ua]?|tirou|trocou)\b|[?“”"]|<image_ref_|@image/i
// Exempt only a search for a generic friend. Never mask a missing garment,
// a named species, a change of clothes or a handoff elsewhere in the story.
function bindingStory(visuals: readonly string[], narration: string): string {
  return [...visuals, narration].join('. ').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/\b((?:search(?:es|ing)?|look(?:s|ing)?) for (?:a |the |his |her |their |its )?)(?:lost|missing) friend(?=[.,;!]|$|\s+(?:in|at|behind|near|under|beside|by|through)\b)/g, '$1friend')
}
const depiction = /\b(?:mirrors?|reflection|painting|portrait|statue|poster|photograph|picture|photo|drawing|sticker|costume|mask|toy|tattoo|printed|double|clones?|siblings)\b/

// Repeated cards are advisory only. A handoff or change in either channel
// overrides an automatic design, even if the generator left its card intact.
export function cardChange(visuals: readonly string[], narration: string) {
  const story = bindingStory(visuals,narration)
  return change.test(story) || transfer.test(story) || depiction.test(story) ||
    /\b(?:missing|gone|disappear\w*|off[- ]screen|transfor\w*|becomes?|swap\w*|switch\w*|trad(?:e|ing)\w*|exchang\w*|troc\w*|muda\w*|mudou|desaparec\w*|geme[oa]s?|foto\w*|retrato|espelho|sonh\w*|cambi\w*|intercambi\w*|espejo|gemel[oa]s?|wechsel\w*|tausch\w*|jumeau\w*|echange\w*)\b/.test(story)
}

export function unboundOutfit(trait: string, design: string) {
  const parts = trait.split(' ')
  return parts.length === 2 && isOutfit.test(parts[1]) && design.includes(trait)
}

function costumeBindings(visuals: readonly string[], narration: string, story: string): string[] {
  // A wardrobe cue in another language has priority over a visual inference.
  if (!narration.trim() || transfer.test(story) || depiction.test(story) ||
      /\b(?:vest\w*|roupas?|traje\w*|viste|ropa|chapeu|sombrero|casaco|jaqueta|chaqueta|abrigo|gorro|cachecol|bufanda|mochila|coleira|capa|schal|mantel|jacke|echarpe|manteau)\b/.test(story)) return []
  // "A puppy in a backpack" can be a passenger. Only explicit wear counts.
  const found = Array.from(story.matchAll(garment)).filter(m =>
    !((m[3] === 'backpack' || m[3] === 'satchel') && m[0].includes(' in ')))
  const result: string[] = []
  for (const item of new Set(found.map(m => m[3]))) {
    const matches = found.filter(m => m[3] === item)
    // An unassigned garment, plural, or a second colour can mean a hand-off.
    if ((story.match(new RegExp('\\b' + item + '(?:s|es)?\\b', 'g')) ?? []).length !== matches.length) continue
    const bindings = new Map<string,string>()
    for (const [,role,color] of matches) {
      if (bindings.has(role) && bindings.get(role) !== color) { bindings.clear(); break }
      bindings.set(role,color)
    }
    // Never keep only half of a pair when one of the owners is ambiguous.
    const group: string[] = []
    for (const [role,color] of bindings) {
      const roleWord = new RegExp('\\b' + role + '\\b','gi')
      const present = visuals.filter(v => v.match(roleWord))
      if (present.length < 2 || present.some(v => v.match(roleWord)?.length !== 1) ||
          !Array.from(present[0].toLowerCase().matchAll(garment)).some(m => m[1] === role && m[2] === color && m[3] === item) ||
          many(role,story)) break
      group.push(role + ' wearing ' + color + ' ' + item)
    }
    if (group.length === bindings.size && result.length + group.length <= 5) result.push(...group)
  }
  return result
}
// Keep a distinctive marking established in the first visual of a returning
// animal. Never derive a design from a name or import words from the script.
const markings = new RegExp('\\b(' + cartoonActors + ') (?:with|has) (?:a |an )?(' + colors +
  ') (tail tip|tipped tail|ear tips|paws|wing tips|chest patch|(?:star|spot|stripe|patch) on (?:its|the) (?:forehead|chest|left ear|right ear)|patch (?:over|around) (?:its|the) (?:left|right) eye)\\b','gi')
const bodyDetail = /\b(?:tail|paws?|ears?|wings?|forehead|patch(?:es)?|stripes?|spots?|markings?|scar|cauda|rabo|cola|orelhas?|orejas?|patas?|manchas?|listras?|rayas?|aufkleber|fleck|schwanz|tache|queue)\b/i

// Role-level memory must abstain for two rabbits. We can still distinguish
// them when both the spoken line and the shot explicitly name the same lead.
// Keep the index local to the outgoing block. Never emit the names themselves.
type MemoryShot = {cenaIndice: number; prompt: string}
const outfitWord = new RegExp('\\b(?:(?:' + outfits + ')(?:s|es)?|scarves|clothes|outfits?|wardrobe)\\b','gi')
const namedOutfit = new RegExp('^(' + roles + ') wearing (?:a|an|the) (' + colors + ') (' + outfits + ')\\b')
const pluralAction = /^(?:wait|arrive|sit|smile|stand|return|walk|wave|run|nod|laugh|dance|jump|blink)[.!]?$/
const outfitChange = /\b(?:switch\w*|swapp\w*|trade\w*|exchang\w*|dress\w*|undress\w*|replac\w*|disappear\w*|troca\w*|mud\w*|trocou|cambi\w*|intercambi\w*|couleur|tausch\w*|wechsel\w*|vest\w*|roupas?|trajes?|ropa|chapeu|sombrero|casaco|jaqueta|chaqueta|abrigo|gorro|cachecol|cachecois|bufandas?|mochila|coleira|capa|schal|mantel|jacke|echarpe|manteau|identity|reference|lead character)\b/

// Order here is order of mention, not a left/right position on screen.
function speakersMatch(line: string, owners: string[]) {
  const speech = line.trim()
  if (/\b(?:missing|gone|off[- ]screen|disappear\w*|absent|says?|asks?|diz|pergunta|dice|pregunta|desaparec\w*|sumiu|sumiram|somem|some|cadê|where|donde|onde)\b/i.test(speech)) return false
  return (owners.length === 1 ? [' '] : [' and ',' e ',' y ']).some(join => speech.startsWith(owners.join(join)+' '))
}
function namedPair(action: string, names: string[]) {
  const [first,join,second,verb,...rest] = subjectAction(action).trim().split(/\s+/)
  return !rest.length && join === 'and' && first !== second && names.includes(first) && names.includes(second) &&
    pluralAction.test(verb) ? [first,second] : []
}

// With an opening frame, refer to the two subjects in that frame. Never
// override a photograph with colours or other guesses from the scene plan.
function openingPair(shots: readonly string[], lines: readonly string[], narrative: string) {
  const parts = subjectAction(shots[0]).split(' and ')
  if (parts.length !== 2 || outfitChange.test(narrative)) return ''
  const names: string[] = []
  for (const [i,part] of parts.entries()) {
    const match = part.matchAll(namedBefore).next().value
    if (!match || match.index !== 0 || notName.test(match[1]) || !/^[\p{Lu}][\p{Ll}’-]+$/u.test(match[1]) ||
        contradictsLead([...shots,...lines], {name:match[1],role:match[2]})) return ''
    const tail = part.slice(match[0].length).trim()
      .replace(new RegExp('^wearing (?:a|an|the) (?:'+colors+') (?:'+outfits+')(?: |$)'),'')
    if (i === 0 ? !!tail : !pluralAction.test(tail)) return ''
    names.push(match[1])
  }
  if (names[0].toLowerCase() === names[1].toLowerCase() || !speakersMatch(lines[0],names)) return ''
  const descriptions:string[] = []
  for (const [i,shot] of shots.entries()) {
    if (!i) continue
    const pair = namedPair(shot,names)
    const returned = pair.length ? pair : names.filter(name=>returnsByName(shot,name))
    if (!returned.length || !speakersMatch(lines[i],returned) ||
        names.some(n => !returned.includes(n) && lines[i].includes(n))) continue
    descriptions.push('shot '+(i+1)+': '+returned.map(n=>n===names[0]?'subject 1':'subject 2').join(' and '))
  }
  return descriptions.length && descriptions.length <= 6 ?
    'Number the opening pair by name order in shot 1, never screen position. Match their faces, markings and scale to the opening frame '+
    'in order of mention ('+descriptions.join('; ')+'). Respect scripted changes. Do not add an absent subject.' : ''
}

export function namedWardrobe(visuals: readonly string[], lines: readonly string[], shots: readonly MemoryShot[]) {
  if (visuals.length < 2 || visuals.length > 24 || visuals.length !== lines.length || !lines.every(l => l.trim())) return ''
  const story = bindingStory(visuals,lines.join(' '))
  const count = story.match(outfitWord)?.length ?? 0
  if (count < 2 || count > 3 || change.test(story) || transfer.test(story) || depiction.test(story) ||
      outfitChange.test(story) || bodyDetail.test(story)) return ''

  const cast = new Map<string,{index:number; color:string}>()
  let role = '', item = ''
  for (const [index,visual] of visuals.entries()) {
    if (!visual.match(outfitWord)) continue
    const parts = subjectAction(visual).split(' and ')
    if (parts.length > 2) return ''
    const owners: string[] = []
    for (const [i,part] of parts.entries()) {
      const lead = namedLead(part)
      if (!lead || cast.has(lead.name) || visuals.slice(0,index).some(v => v.includes(lead.name))) return ''
      const desc = part.slice(lead.name.length).replace(/^,? (?:the|an?) /,'')
      const match = namedOutfit.exec(desc)
      if (!match || match[1] !== lead.role || (role && role !== lead.role) || (item && item !== match[3])) return ''
      const tail = desc.slice(match[0].length).trim()
      if (parts.length === 1 && !returnsByName(lead.name+' '+tail,lead.name)) return ''
      if (parts.length === 2 && (i === 0 ? !!tail : !pluralAction.test(tail))) return ''
      role = lead.role
      item = match[3]
      owners.push(lead.name)
      cast.set(lead.name,{index,color:match[2]})
    }
    if (!speakersMatch(lines[index],owners)) return ''
  }
  if (cast.size !== count || new Set([...cast.values()].map(c => c.color)).size !== count) return ''
  const names = [...cast.keys()]
  if (new Set(names.map(n=>n.toLowerCase())).size !== count ||
      names.some(name => contradictsLead([...visuals,...lines],{name,role}))) return ''

  function design(name: string) {
    const color = cast.get(name)!.color
    return role+' wearing '+(/^[aeiou]/.test(color) ? 'an ' : 'a ')+color+' '+item
  }
  const cues: string[] = []
  for (const [i,{prompt,cenaIndice}] of shots.entries()) {
    const original = visuals[cenaIndice]
    if (!original || rolePresent.test(prompt) || rolePresent.test(original)) continue
    const known = names.filter(name => cast.get(name)!.index < cenaIndice)
    const pair = namedPair(original,known)
    const named = pair.length ? pair : known.filter(name => returnsByName(original,name) && returnsByName(prompt,name))
    if (!named.length || !speakersMatch(lines[cenaIndice],named)) continue
    if (names.some(n => !named.includes(n) && lines[cenaIndice].includes(n))) continue
    if (pair.length && namedPair(prompt,known).join(' ') !== pair.join(' ')) continue
    const cue = named.length === 1 ? design(named[0]) :
      'first named subject = '+design(named[0])+', second named subject = '+design(named[1])+', regardless of screen position'
    cues.push('shot '+(i+1)+': '+cue)
  }
  return cues.length && cues.length <= 6
    ? 'Keep outfits with their owners ('+cues.join('; ')+'). Do not add anyone to a shot. Respect framing and scripted changes.' : ''
}

export function namedCastMemory(visuals: readonly string[], lines: readonly string[], shots: readonly MemoryShot[]) {
  return namedMarkMemory(visuals,lines.join(' '),shots) || namedWardrobe(visuals,lines,shots)
}

// A later text-only block cannot see an earlier frame. Carry the established
// marking only on a shot led by that exact name. Never copy names or prose.
export function namedMarkMemory(visuals: readonly string[], narration: string,
  shots: readonly MemoryShot[]) {
  if (visuals.length < 2 || visuals.length > 24 || !narration.trim() || bodyDetail.test(narration)) return ''
  const story = bindingStory(visuals,narration)
  if (change.test(story) || depiction.test(story) || transfer.test(story) ||
      /\b(?:identity|reference|lead character|recolors?|repaints?|shaves?|shifts?|fades?|vanishes|disappears?|desaparece|transforma|vira|mudar|mudou|cambio|cambió)\b/.test(story)) return ''
  const established = new Map<string,{index:number; mark:string}>()
  for (const [index,visual] of visuals.entries()) {
    if (!bodyDetail.test(visual)) continue
    const lead = namedLead(visual)
    const mark = visual.toLowerCase().matchAll(markings).next().value
    if (!lead || !mark || mark[1] !== lead.role || established.has(lead.name) ||
        contradictsLead([...visuals,narration],lead) || (visual.match(visualRole) ?? []).length !== 1 ||
        bodyDetail.test(visual.toLowerCase().replace(mark[0],'')) ||
        visuals.slice(0,index).some(s=>s.includes(lead.name))) return ''
    established.set(lead.name,{index,mark:mark[0]})
  }
  const cues: string[] = []
  for (const [i,shot] of shots.entries()) {
    for (const [name,entry] of established) {
      if (shot.cenaIndice <= entry.index || !returnsByName(shot.prompt,name) ||
          !returnsByName(visuals[shot.cenaIndice] ?? '',name) || rolePresent.test(shot.prompt)) continue
      cues.push('shot '+(i+1)+': '+entry.mark)
    }
  }
  return cues.length && cues.length <= 6
    ? 'Keep each returning subject distinct ('+cues.join('; ')+'). Match visible markings only. Respect framing and scripted changes.' : ''
}
function markingBindings(visuals: readonly string[], narration: string, story: string): string[] {
  if (!narration.trim() || transfer.test(story) || bodyDetail.test(narration) || depiction.test(story) ||
      /\b(?:striped|spotted|two|both|dois|duas|dos|deux|zwei)\b/.test(story)) return []
  const result: string[] = []
  for (const [i, shot] of visuals.entries()) {
    for (const match of shot.toLowerCase().matchAll(markings)) {
      const [, role, color, detail] = match
      const word = new RegExp('\\b' + role + '\\b','gi')
      const appearances = visuals.filter(v => v.match(word))
      if (appearances.length < 2 || appearances[0] !== shot || many(role, story) ||
          appearances.some(v => v.match(word)?.length !== 1 || negated(role,v))) continue
      // A conflicting or unowned mark can indicate two different actors.
      if (visuals.some(v => bodyDetail.test(v.toLowerCase().split(match[0]).join('')))) continue
      if (visuals.slice(0,i).some(v => v.match(word))) continue
      result.push(role + ' with ' + (/^(?:paws|ear tips|wing tips)$/.test(detail) ? '' : /^[aeiou]/.test(color) ? 'an ' : 'a ') + color + ' ' + detail)
    }
  }
  return result
}
// Resolve just the two adjacent, explicit attributes of the same subject.
// Do not remove any action, other actor, handoff or negation from the checks.
// These views are for matching only. The rendered shot itself stays untouched.
const markThenWear = new RegExp(markings.source + ',? (?:and )?(?=(?:wears|wearing) )', 'gi')
const wearThenMark = new RegExp(garment.source + '(?:,? (?:and )?(?=has )|, (?=with ))', 'gi')
function characterBindings(visuals: readonly string[], narration: string, story: string): string[] {
  if (transfer.test(story) || depiction.test(story)) return []
  const wardrobe = visuals.map(shot => shot.replace(markThenWear,
    (phrase, owner) => / with | and $/i.test(phrase) ? owner + ' ' : phrase))
  const markingsOnly = visuals.map(shot => shot.replace(wearThenMark,
    (phrase, owner) => / wearing | wears .* and $/i.test(phrase) ? owner + ' ' : phrase))
  return [...costumeBindings(wardrobe, narration, bindingStory(wardrobe, narration)),
    ...markingBindings(markingsOnly, narration, story)]
}
export function recurringTraits(visuals: readonly string[], narration: string, inferWardrobe = true): string[] {
  const ambiguous = conflictingNamedRoles([...visuals,narration])
  if (visuals.length < 2 || hasVisualChange(narration, ambiguous) || visuals.some(s => hasVisualChange(s, ambiguous))) return []
  const candidates = new Map<string, Set<string>>()
  for (const s of [...visuals,narration]) {
    for (const [,color,noun] of s.toLowerCase().matchAll(trait)) {
      const set = candidates.get(noun) ?? new Set<string>()
      set.add(color)
      candidates.set(noun,set)
    }
  }
  // A recurring pair can share the same kind of clothing but not its colour.
  // Bind only explicit, unambiguous assignments. No inference from names or pronouns.
  const stable: string[] = []
  const all = [...visuals, narration].join('. ').toLowerCase().replace(/\bno (?:speaking|dialogue|speech|text|added ending)\b/g, '')
  const story = bindingStory(visuals, narration)
  const unsafeOutfit = transfer.test(story) || depiction.test(story)
  const assignments = unsafeOutfit ? [] : Array.from(all.matchAll(worn))
  for (const outfit of new Set(assignments.map(m => m[3]))) {
    const pair = assignments.filter(m => m[3] === outfit)
    const owners = Array.from(new Set(pair.map(m => m[1])))
    if (!narration.trim() || owners.length !== 2 || new Set(pair.map(m => m[2])).size !== 2 ||
        /\b(?:exchang\w*|gives?|hands?|passes?|trades?|shares?|borrows?|lends?|loses?|drops?|takes?|wears?|twins?|identical|no|never|not|without|missing|absent|imagines?|dreams?)\b|[?]/i.test(all)) continue
    const bindings: string[] = []
    for (const role of owners) {
      const colorsForRole = new Set(pair.filter(m => m[1] === role).map(m => m[2]))
      const word = new RegExp('\\b' + role + '\\b', 'gi')
      if (colorsForRole.size !== 1 || ambiguous.has(role) || many(role,all) ||
          visuals.filter(v => v.match(word)).length < 2 || visuals.some(v => (v.match(word)?.length ?? 0) > 1)) break
      bindings.push(role + ' wearing ' + [...colorsForRole][0] + ' ' + outfit)
    }
    if (bindings.length === 2 && [...all.matchAll(trait)].filter(m => m[2] === outfit).length === pair.length) {
      stable.push(...bindings)
      break
    }
  }
  for (const [noun,set] of candidates) {
    if (ambiguous.has(noun) || set.size !== 1 || negated(noun,narration)) continue
    if (isOutfit.test(noun) && unsafeOutfit) continue
    const word = new RegExp('\\b' + noun + '\\b', 'gi')
    const group = new RegExp('\\b(?:two|three|four|both|several|pair of)\\b[^.,;]{0,26}\\b' + noun + '\\b|\\b' + noun + '(?:s|es)\\b', 'i')
    if (group.test(narration) || visuals.some(v => group.test(v))) continue
    const mentions = visuals.filter(v => v.match(word))
    if (mentions.some(v => negated(noun,v) || v.match(word)!.length !== 1)) continue
    const item = [...set][0] + ' ' + noun
    // Never fall back to a floating costume if an item has several owners,
    // or their species is ambiguous (e.g. two rabbits in matching shirts).
    if (isOutfit.test(noun)) {
      const seen = new Set(Array.from(story.matchAll(garment)).filter(m => m[3] === noun).map(m => m[1]))
      if (seen.size > 1 || [...seen].some(role => ambiguous.has(role) || many(role,story))) continue
    }
    const owners = new Set(Array.from(narration.toLowerCase().matchAll(worn))
      .filter(m => m[2] + ' ' + m[3] === item).map(m => m[1]))
    const owner = owners.size === 1 ? [...owners][0] : ''
    if (isOutfit.test(noun) && [...owners].some(role => ambiguous.has(role))) continue
    if (owner && !negated(owner,narration) && !many(owner,all) &&
        visuals.filter(v => new RegExp('\\b' + owner + '\\b','i').test(v)).length >= 2) {
      stable.push(owner + ' wearing ' + item)
    } else if (mentions.length >= 2 && owners.size <= 1) stable.push(item)
    if (stable.length >= 5) break
  }
  if (!inferWardrobe) return stable
  const bindings = characterBindings(visuals, narration, story).filter(t => !ambiguous.has(t.split(' ')[0]))
  if (!bindings.length) return stable
  const bound = new Set(bindings.filter(b => b.includes(' wearing ')).map(b => b.split(' wearing ')[1]))
  return [...new Set([...bindings, ...stable.filter(t => !bound.has(t))])].slice(0,5)
}
export function memoryForShots(traits: readonly string[], visuals: readonly string[]): string {
  const present = traits.filter(t => {
    const role = t.includes(' wearing ') || t.includes(' with ') ? t.split(' ')[0] : t.split(' ')[1]
    return visuals.some(v => new RegExp('\\b' + role + '\\b','i').test(v) && !negated(role,v))
  })
  return present.length ? 'Keep these designs consistent only when present: ' + present.join(', ') + '. Maintain each design from its first appearance, including markings, scale and ownership unless explicitly changed. Do not add them to other shots.' : ''
}

// A cut to hands or an object can omit the actor from the camera description.
// Match the complete corresponding scene, never the word window (which may
// contain the first words of the next scene). Only fixed vocabulary goes out.
export function blockMemory(traits: readonly string[], shots: readonly string[], lines: readonly string[], first: number, last: number): string {
  if (!traits.length || first < 0 || last < first || last >= lines.length) return ''
  const scene = lines.slice(first, last + 1)
  const local = traits.filter(t => !scene.some(s => (t.includes(' wearing ') && negated(t.split(' ')[0], s)) || negated(t.slice(t.lastIndexOf(' ') + 1), s)))
  // Carry a sleeve across a hand insert only for one established owner
  // named in the same beat or bracketed by two mentions, with no other actor.
  const cast = traits.filter(t => t.includes(' wearing '))
  const sleeve: string[] = []
  if (cast.length === 1 && local.includes(cast[0]) && shots.some(s => /\b(?:hands?|sleeves?|fingers?)\b/i.test(s)) &&
      !shots.some(s => rolePresent.test(s))) {
    const owner = cast[0].split(' ')[0]
    const mentioned = (s: string) => new RegExp('\\b' + owner + '\\b', 'i').test(s) && !negated(owner, s)
    const otherActor = scene.some(s => rolePresent.test(s.replace(new RegExp('\\b' + owner + '\\b','gi'), '')))
    if (!otherActor && (scene.some(mentioned) || (lines.slice(0, first).some(mentioned) && lines.slice(last + 1).some(mentioned)))) sleeve.push(owner)
  }
  // Spoken mentions alone (e.g. during an insert) cannot summon the actor.
  const visible = local.filter(t => {
    if (!t.includes(' with ') && !t.includes(' wearing ')) return true
    const owner = t.split(' ')[0]
    return (t.includes(' wearing ') && sleeve.includes(owner)) ||
      shots.some(s => new RegExp('\\b' + owner + '\\b','i').test(s) && !negated(owner, s))
  })
  const design = memoryForShots(visible, [...shots, ...scene, ...sleeve])
  const hints = [design]
  if (design.includes(' wearing ')) {
    hints.push('Match hair length, headwear, face and clothing layers across reverse angles. Match sleeves in hand close-ups only when they belong to that character. Show any scripted change on camera.')
  }
  if (/\bdoor\b/.test(design)) {
    hints.push('Match the door panels, handle, hinges and wall across cuts. Preserve the original leaf count and swing direction even in reverse shots. Never split one door into two.')
  }
  const passage = /\bdoor (?:opened|opens) (?:onto|into) (?:a |an |the )?(?:(?:tiny|small|warm|dark|bright|old|secret|hidden) )?(bakery|kitchen|library|workshop|studio|hall|room|bedroom|cabin|shop|cellar|cafe|garden)\b/gi
  const reveals = lines.flatMap((s, i) => Array.from(s.matchAll(passage), m => ({ i, place: m[1].toLowerCase() })))
  if (reveals.length === 1 && reveals[0].i <= last && traits.some(t => t.endsWith(' door'))) {
    const { i, place } = reveals[0]
    const tail = lines.slice(i).join(' ')
    if (!/\b(?:never|not|no|dream|imagines?|if|could|would|returns?|returned|leaves?|left|outside|exits?|back|before|later|elsewhere|away|flashback|closes?|closed|shut)\b|[?]/i.test(tail)) {
      // An object established before the reveal can move again while the cast
      // stays inside. Naming the lead here made the camera take them back.
      const detail = first === last && last === lines.length - 1 && first > i &&
        lines[first].match(/\b(clock|bell|lantern|lighthouse|beacon|light|radio|windmill|fountain|music box)\s+(?:(?:started|starts|began|begins|resumes?)\s+)?(?:tick(?:s|ed|ing)?|rang|rings?|ringing|glow(?:s|ed|ing)?|flash(?:es|ed|ing)?|chimes?|chimed|turn(?:s|ed|ing)?|play(?:s|ed|ing)?|flow(?:s|ed|ing)?)\s+again[.!]?\s*$/i)
      const withPerson = new RegExp('\\b(?:' + actors + '|keeper|sailor|baker|pilot|rider|child|girl|boy|woman|man|she|he|they|we|you|her|him|his|them|their|I|hands?|faces?|people|person|character|walks?|runs?|steps?)\\b', 'i')
      if (detail && !design.includes(' wearing ') && !withPerson.test([...scene, ...shots].join(' ')) &&
          new RegExp('\\b' + detail[1] + '\\b', 'i').test(lines.slice(0, i).join(' '))) {
        hints.push('End on an insert of the established ' + detail[1].toLowerCase() + ' alone in its original location. Show the object in motion against its original surroundings. Keep the cast off camera during that insert.')
      } else if (first > i && !design.includes(' wearing ') && cast.length === 1 && local.includes(cast[0])) {
        hints.push('If the ' + cast[0] + ' remains in view, preserve their face, hair, headwear and outfit. Do not add a character to an insert.')
      }
      hints.push((first <= i ? 'Only after the door opens, ' : '') + 'keep the revealed ' + place + ' as the setting for the continuing action until a scripted move. An insert of an object elsewhere does not relocate the cast.')
    }
  }
  if (hints.some(h => h.includes(' wearing '))) {
    hints.push('When the lead is visible in the opening image or character reference, match that image over inferred details. Keep the same hair length and headwear, including from behind. Never invent a change during a cut.')
  }
  return hints.filter(Boolean).join(' ')
}
