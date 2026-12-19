import { visualClaims } from './shotFidelity'

// Reconcile high-confidence visual facts before appending camera instructions.
// Only closed vocabularies reach the image model. Never copy raw speech or
// reintroduce names, URLs or directions removed by the upstream filters.
type Place = 'tree' | 'ground'
const palette: Record<string, string> = {
  azul:'blue', blue:'blue', vermelha:'red', roja:'red', red:'red', verde:'green', green:'green',
  amarela:'yellow', amarilla:'yellow', yellow:'yellow', preta:'black', negra:'black', black:'black',
  branca:'white', blanca:'white', white:'white',
}
type Beat = { place?: Place; color?: string; closed: boolean; opens: boolean; ambiguous: boolean }

// Match diminutives in the analysis copy only. Never rewrite narration or captions.
function doorWords(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\bportinha(s?)\b/g, 'porta$1').replace(/\bpuertita(s?)\b/g, 'puerta$1')
}

function beat(text: string): Beat {
  const t = text
  const hue = /\b(blue|red|green|yellow|black|white) (?:wooden )?(?:door|hatch)\b|\b(?:porta|puerta) (azul|vermelha|roja|verde|amarela|amarilla|preta|negra|branca|blanca)\b/.exec(t)
  const color = hue && palette[hue[1] ?? hue[2]]
  const subject = t.replace(/\b(porta|puerta) (?:azul|vermelha|roja|verde|amarela|amarilla|preta|negra|branca|blanca)\b/g, '$1')
  // A colour and a state can both qualify one noun ("porta azul fechada no
  // tronco"). Parse the location without discarding the state for the hold.
  const located = subject.replace(/\b(porta|puerta|trampilla) (?:fechada|trancada|cerrada) (?=no |na |en )/g, '$1 ')
    .replace(/^(a porta|la puerta) (?:fica|esta) (?=(?:no chao|en el suelo)(?: do jardim| del jardin)?[.!]?$)/, '$1 ')
  const tree = /\b(?:door|hatch|porta|puerta|trampilla) (?:set |carved |embutida |tallada )?(?:in|on|into|no|na|en) (?:the |a |an |el |la )?(?:old |ancient |velho |viejo )?(?:oak|tree|trunk|arvore|tronco|arbol|carvalho|roble)\b/.test(located)
  const ground = /\b(?:door|hatch|porta|puerta|trampilla) (?:in|on|no|en) (?:the |el )?(?:floor|ground|chao|suelo|piso)\b/.test(located)
  const closed = /\b(?:stays?|remains?|still|is|was|keeps? it|kept it) (?:tightly )?(?:closed|shut|locked|sealed)\b|\b(?:segue|continua|permanece|sigue|esta|fica) (?:bem |bien )?(?:fechada|trancada|cerrada)\b|\b(?:closed|locked|sealed) (?:\w+ )?door\b|\b(?:porta|puerta) (?:fechada|trancada|cerrada)\b/.test(subject)
  const opens = /\b(?:opens?|opened|abre|abriu|abrio) (?:the |a |an |o |la |el |her |his |its )?(?:[\p{L}]+ ){0,2}(?:door|hatch|porta|puerta|trampilla)\b|\b(?:door|hatch|porta|puerta|trampilla) (?:finally |se )?(?:opens|opened|swings open|abre|abriu|abrio)\b/u.test(t)
  const ambiguous = (tree && ground) || (opens && closed) ||
    /\b(?:not|never|no(?! (?:tronco|carvalho|chao|piso)\b)|nao|nunca|another|other|second|two|outra|otra|segunda|duas|dos|unless|if|talvez|maybe|dreams?|imagines?|wishes|tries|might|could|would|will|before|until|antes|ate|hasta|intenta|tenta|quer|quiere)\b|n['’]t\b|\?/.test(t) ||
    (t.match(/\b(?:door|hatch|porta|puerta|trampilla)\b/g) ?? []).length > 1
  return { color: color || undefined, place: tree ? 'tree' : ground ? 'ground' : undefined, closed, opens, ambiguous }
}

const doorway = /\b(?:door|hatch|porta|puerta|trampilla)\b/i
const treeLocation = /\b(?:in|on|into) the (?:old |ancient )?(?:tree trunk|oak trunk|oak tree|tree|oak|trunk)\b/i
const floorLocation = /\b(?:in|on|into) the (?:wooden )?(?:ground|floor|earth)\b/i
// Anchor location edits to the doorway. A key lying on the floor must stay there.
const misplaced = /\b(door|hatch)( (?:opens|swings open|is set|is carved))? ((?:in|on|into) the (?:old |ancient |wooden )?(?:tree trunk|oak trunk|oak tree|tree|oak|trunk|ground|floor|earth))\b(?! (?:floor|door|panel|table|deck|of))/gi

function reconcileDoor(visual: string, place: Place | undefined, hold: boolean, color?: string): string {
  if (!doorway.test(visual) || /\b(?:doors|hatches)\b/i.test(visual) || (visual.match(/\b(?:door|hatch|trapdoor)\b/gi) ?? []).length !== 1 ||
      /\b(?:another|other|second|two|not|never|without|no|instead|before|until)\b|n['’]t\b/i.test(visual)) return visual
  let shot = visual
  if (place) {
    shot = shot.replace(misplaced, (whole, noun: string, verb: string | undefined, location: string) => {
      if (place === 'tree' ? !floorLocation.test(location) : !treeLocation.test(location)) return whole
      return (place === 'tree' ? 'door' : noun) + (verb ?? '') + (place === 'tree' ? ' in the tree trunk' : ' in the ground')
    })
  }
  if (color && !/\b(?:paints?|turns|changes?)\b|\b(?:orange|purple|golden|silver|gray|grey|pink|brown|violet|colou?red) (?:wooden )?(?:door|hatch)\b|\bdoor (?:handle|knob|frame|lock|key)\b/i.test(shot)) {
    shot = shot.replace(/\b(?:(?:blue|red|green|yellow|black|white) )?(wooden )?(door|hatch)\b/i,
      (_, material: string | undefined, noun: string) => color + ' ' + (material ?? '') + noun)
  }
  if (!hold) return shot
  return shot
    .replace(/\b(door|hatch)( (?:in|on) the (?:tree trunk|oak|tree|ground|floor))? (?:swings open|opens(?: up)?|is opened|is wide open|is open)\b/gi, '$1$2 stays closed')
    .replace(/\b(?:opens|opened|pushes open|pulls open) (the (?:[a-z]+ ){0,2}(?:door|hatch))\b/gi, 'pauses at $1, still closed')
}

const counts = [
  ['two','dois','duas'], ['three','tres'], ['four','quatro','cuatro'],
  ['five','cinco'], ['six','seis'], ['seven','sete','siete'], ['eight','oito','ocho'],
  ['nine','nove','nueve'], ['ten','dez','diez'],
]
const subjects = [
  ['ducklings','patinhos','patitos'], ['kittens','gatinhos','gatitos'],
  ['puppies','cachorrinhos','cachorros'], ['birds','passaros','pajaros'], ['boats','barcos','botes'],
  ['dogs','cachorras','perros','perras'], ['cats','gatos','gatas'], ['rabbits','coelhos','conejos'],
  ['foxes','raposas','zorros'], ['dragons','dragoes','dragones'], ['squirrels','esquilos','ardillas'],
]
const numberWords = counts.flat().join('|')
const countInStory = new RegExp('\\b(' + numberWords + '|10|[2-9]) (' + subjects.flat().join('|') + ')\\b', 'g')
function reconcileCount(shot: string, t: string): string {
  // Portuguese location, not a Spanish negation. Keep actual "no" protected.
  t = t.replace(/\bno (?:parque|quintal|jardim|lago|bosque|condominio|campo)\b/g, ' ')
  const matches = Array.from(t.matchAll(countInStory))
  if (matches.length !== 1 || /\b(?:no|not|never|nao|nunca|only|except|one of|um dos|uno de|menos|mais|more|fewer|left|return\w*|volta\w*|regresa\w*|out of|of the|if|unless|without|would|could|might|maybe|se|si|sem|sin|talvez|apenas|solo|restam|quedan|faltam|missing|remain\w*)\b|n['’]t\b|[?"“”]/.test(t)) return shot
  const [, count, animal] = matches[0]
  const english = subjects.find(row => row.includes(animal))![0]
  const n = Number(count) || counts.findIndex(row => row.includes(count)) + 2
  if (shot.toLowerCase().split(english).length !== 2 || /\b(?:no|not|never|only|some|other|remaining|more|of the|one of|another|few|missing|among|behind|than|except|without|reflection|picture|drawing|painting|photo|sign|poster|caption|reads)\b|[?"“”]/i.test(shot)) return shot
  const otherCount = new RegExp('\\b(?:' + counts.map(row => row[0]).join('|') + '|10|[2-9]) ' + english + '\\b', 'i')
  if (otherCount.test(shot)) return shot.replace(otherCount, (match, index: number) => {
    const word = counts[n - 2][0]
    return (index === 0 && /^[A-Z]/.test(match) ? word[0].toUpperCase() + word.slice(1) : word) + ' ' + english
  })
  // If the plan omitted a count, only qualify a bare group. Never edit a subset.
  return shot.replace(new RegExp('\\b(her |his |their |the |^)' + english + '\\b', 'i'),
    (_, prefix: string) => prefix + counts[n - 2][0] + ' ' + english)
}

// A reveal must survive the rest of the cut. The renderer sometimes resets
// the door to its first pose, even when all of the shot descriptions agree.
const crossingCue = /\b(?:(?:sai|saiu|voa|voou|passa|passou) pela (?:mesma )?porta|(?:sale|salio|vuela|volo|pasa|paso) por la (?:misma )?puerta|(?:flies|flew|comes|came|passes|passed|emerges|emerged) (?:out )?(?:through|from) the (?:same )?(?:open )?door(?:way)?)\b/
function uncertainDoor(speech: readonly string[], claims: readonly string[]) {
  return speech.some((line,i) => line !== claims[i] &&
    /\b(?:doors?|doorway|hatch|portas?|puertas?|trampilla|inside|beyond|dentro|adentro|interior)\b/.test(doorWords(line)))
}
function doorSequence(speech: readonly string[]) {
  const story = doorWords(speech.join(' '))
  // The opening and crossing can straddle shots. A retracted opening
  // cannot serve as proof that a door must remain open across cuts.
  if (uncertainDoor(speech, visualClaims(speech))) return null
  if (/\b(?:nadie|ninguem|nobody|no one|almost|quase|casi)\b/.test(story)) return null
  if (/\b(?:other|another|two|second|doors|hatches|outra|otra|duas|portas|puertas|segunda|again|novamente|vez|volta|if|never|not|nao|nunca|tries|tenta|intenta|imagina|would|could|might|will)\b|n['’]t\b|\?/.test(story)) return null
  const opening = /\b(?:opens|opened|abriu|abre|abrio)\s+(?:(?:the|a|an|o|la|el|uma|una)\s+)?(?:(?:blue|wooden|small|tiny|old)\s+){0,2}(?:door|hatch|porta|puerta|trampilla)\b|\b(?:porta|puerta|trampilla) se (?:abre|abriu|abrio)\b|\b(?:door|hatch) swings open\b/g
  const actions = Array.from(story.matchAll(opening))
  if (actions.length !== 1 || !speech.every(s => s.trim())) return null
  const after = story.slice((actions[0].index ?? 0) + actions[0][0].length)
  if (/\b(?:stays|remains) (?:tightly )?(?:locked|shut)\b/.test(after)) return null
  // A visible crossing implies an open passage even without the word "inside".
  // Do not force this state in a negation, a story with a second door or a reset.
  if (/\b(?:no (?:se )?(?:abre|abrio|sale|salio|pasa|paso|vuela|volo)|sin abrir|sem abrir|without opening|noutra|volvio|de novo|de nuevo|once more|talvez|maybe|dreams?|sonha|imagines?|quiere|quer|wanted to|antes de abrir|se abrir|si abre)\b/.test(story)) return null
  const doors = story.split(/[.!?;,]|\b(?:and|e|y)\b/).map(beat)
  if (new Set(doors.map(d => d.color).filter(Boolean)).size > 1 ||
      new Set(doors.map(d => d.place).filter(Boolean)).size > 1) return null
  const crossing = crossingCue.test(after)
  if ((!crossing && !/\b(?:inside|beyond|dentro|adentro|interior)\b/.test(after)) ||
      /\b(?:clos\w*|shut\w*|slam\w*|fech\w*|cerr\w*|cierr\w*|before|antes|depois de|tranc\w*)\b/.test(after)) return null
  const openingAt = actions[0].index ?? 0
  // A key seen earlier may recur, but it need not open this door.
  const priorKey = /\b(?:key|chave|llave)\b/.test(story.slice(0, openingAt)) &&
    !/\b(?:keys|chaves|llaves|lost|disappears|drops|without|sem|sin|sumiu|perdeu|perdio|deixou|no usa|no uso)\b/.test(story)
  return { priorKey, crossing, openingAt }
}

// Indexed to the actual source scene, not to an assumed time per block.
// Never tell a later part to open a door again or introduce one in a cutaway.
export function crossingScene(speech: readonly string[]): number {
  const plan = doorSequence(speech)
  if (!plan?.crossing) return -1
  let start = 0
  for (const [index, line] of speech.entries()) {
    const text = doorWords(line)
    const hit = crossingCue.exec(text)
    if (hit && start + hit.index > plan.openingAt) return index
    start += text.length + 1
  }
  return -1
}

export function doorRevealDirection(speech: readonly string[]): string {
  const plan = doorSequence(speech)
  if (!plan) return ''
  const { priorKey, crossing } = plan
  return (priorKey ? 'If it reappears, keep the same key design. ' : '') +
    'Open the door exactly once at the narrated action. Show the interior before the next beat. Keep it open ' +
    (crossing
      ? 'across cuts. Keep the same hinge side and camera axis. Show the subject crossing the clear gap between the frame and the open door, never through the solid panel.'
      : 'with the same hinge side and camera axis. Show the interior through the last frame without replaying the opening.')
}

// The provider adds technical negatives ("no speaking", "no readable text")
// after the scene. Only these exact trailing directions may be separated.
// Keep real negations, ambiguous references and quoted instructions intact.
const stockTail = /(?:\.? The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame\.)?(?:,? no readable text, letters, numbers, labels or signage anywhere in the frame\.?)?(?: Mouth closed, no speaking\.)?$/

// Only the generated one-sentence card has an unambiguous boundary. If the
// card is clipped or composite, leave camera/contact inference off for the shot.
export function identityBoundary(shot: string) {
  if (!shot.includes('Identity: ')) return
  const card = /(?:^|\. )Identity: ([^.\r\n]{1,220})\. (?=(?:The|A|An) [a-z])/i.exec(withoutStockTail(shot))
  if (!card || /\b(?:dr|mr|mrs|ms|prof|jr|sr)$/i.test(card[1]) ||
      shot.indexOf('Identity: ') !== shot.lastIndexOf('Identity: ') || /(?:Visible(?:, seen from behind)?:|<IMAGE_REF_|@Image)/i.test(shot)) return
  return {start: shot.indexOf('Identity: '), end: card.index + card[0].length, design: card[1]}
}

export function shotWithoutTechnicalTail(shot: string): string {
  if (!shot.includes('Identity: ')) return withoutStockTail(shot)
  const card = identityBoundary(shot)
  if (!card) return ''
  // A second descriptive sentence or relative clause can attribute the
  // action to a toy or another subject. Skip optional camera/contact hints.
  const action = withoutStockTail(shot.slice(card.end))
  if (/[.!?]\s+\S|\b(?:that|which|who)\b/i.test(action)) return ''
  return shot.slice(0,card.start)+action
}

function withoutStockTail(shot: string) {
  // The 512-character adapter may shorten just the signage suffix.
  return shot.replace(stockTail, '')
    .replace(/,? no readable text, letters, numbers, labels or signage(?: anywhere in the frame)?(?:, no subtitles)?(?:, no watermarks)?\.?$/, '')
}

// A close-up of a landing may invent a human face for "his nose".
// Require the explicit species in the script and a prior matching design.
// A name alone never selects a catalog identity. Change only the target.
function landingOwner(visuals: readonly string[], lines: readonly string[]): string | undefined {
  if (lines.length < 2 || !lines.every(s => s.trim())) return
  const story = lines.join(' ')
  if (/\b(?:transfor\w*|turns? into|becomes?|became|morph\w*|vira|virou|torna|tornou|convi\w*|sonha\w*|dream\w*|imagina\w*|not|nao|nunca|never|without|another|other|outr[ao]|otr[ao]|two|both|dois|duas|dos|human\w*|boys?|girls?|child\w*|kids?|meninos?|meninas?|criancas?|nin[ao]s?)\b|n['’]t\b|[?!"“”]/.test(story) ||
      visuals.some(s => /@(?:image|video|audio)|<image_ref_|https?:/i.test(s))) return
  const target = /\b(?:pous(?:a|ou) no (?:nariz|focinho) (?:do|da) |(?:lands?|landed|settles?) on (?:the )?(?:little |baby )?|se posa en (?:la nariz|el hocico) (?:del |de la ))(dragon(?:cito)?|dragao(?:zinho)?|fox|raposa|zorr[ao]|dog|cao|cachorr[ao]|perr[oa]|cat|gat[ao]|rabbit|coelho|conejo)(?:['’]s (?:nose|snout))?\.?$/.exec(lines[lines.length - 1])
  if (!target || !/\b(?:nariz|focinho|nose|snout|hocico)\b/.test(target[0]) || /\b(?:no se posa|no aterriza|sem pousar|if|could|would|maybe|talvez|quiza|tenta|tries|wishes|quer|quiere|sonha|finge|before|antes)\b/.test(story)) return
  const species = /^(dragon|dragao)/.test(target[1]) ? 'dragon'
    : /^(fox|raposa|zorr)/.test(target[1]) ? 'fox' : /^(dog|cao|cachorr|perr)/.test(target[1]) ? 'dog'
    : /^(cat|gat)/.test(target[1]) ? 'cat' : 'rabbit'
  const prior = visuals.slice(0,-1).map(s => s.replace(stockTail, '')).join(' ')
  if (/\b(?:twins?|two|both|another|other|several|dragons|foxes|dogs|cats|rabbits|kids?|child\w*|boys?|girls?|people|humans?|turns? into|transforms?|becomes?|no|never|not|without)\b/i.test(prior)) return
  return new RegExp('\\b' + species + '\\b', 'i').test(prior) ? species : undefined
}

// Editor only. Match a single camera cue, a small flying animal, an optional
// doorway crossing and one landing. Keep the actual approach and camera words.
// A second actor, a quote or an unrelated action makes the whole match fail.
const approach = /^(?:(?:close-up|close shot)(?: of| on|:)? )?(?:(?:the|a|an) )?(?:(?:little|tiny|bright|yellow|blue|red|golden|small) ){0,3}(?:butterfly|bird|ladybug|moth|bee) (?:(?:flies|flutters|glides) through the (?:open )?(?:(?:blue|green|red|yellow|golden|wooden) )?(?:doorway|door)(?:, then| and) )?(?:(?:gently )?(?:lands|landing|settles|perches)(?: gently)? on|flies onto) /i
const contact = /^(?:(?:the |a )?(?:(?:little|small|young|smiling) ){0,2}(?:boy|girl|child|kid)['’]s|his|her|its) (nose|snout)(, making (?:him|her) smile)?([.!]?)$/i
const invertedContact = /^the (nose|snout) of (?:the |a )?(?:(?:little|small|young|smiling) ){0,2}(?:boy|girl|child|kid)([.!]?)$/i

function correctLanding(shot: string, owner: string, editor: boolean): string {
  if (editor) {
    const prefix = approach.exec(shot)?.[0]
    if (!prefix) return shot
    const target = shot.slice(prefix.length)
    const match = contact.exec(target) ?? invertedContact.exec(target)
    if (!match) return shot
    return prefix + 'the same ' + owner + "'s " + match[1] + match.slice(2).join('')
  }
  // Exact, single-action camera descriptions only. No free-form substitution.
  return shot.replace(/^((?:Close-up (?:of |on )?)?(?:the |a |an )?(?:little |tiny |yellow |blue |red |golden )?(?:butterfly|bird|ladybug|moth|bee) (?:lands|settles|perches) on )(?:(?:(?:the |a )?(?:young |little )?(?:boy|girl|child|kid)['’]s)|his|her|its) (nose|snout)([.!]?)$/i,
    (_, start, part, end) => start + 'the same ' + owner + "'s " + part + end)
}

// A catalog role is a veto, never evidence by itself. Script and preceding
// shots must independently identify that same animal before a face can change.
export function reconcileShots(visuals: readonly string[], speech: readonly string[], autoCast: boolean | string = false): string[] {
  if (visuals.length !== speech.length) return [...visuals]
  const claims = visualClaims(speech)
  const complete = claims.every((line,i) => line === speech[i])
  const words = claims.map(doorWords)
  const owner = autoCast && complete ? landingOwner(visuals, words) : undefined
  const returning = typeof autoCast === 'string' && owner !== autoCast ? undefined : owner
  const beats = words.map(beat)
  const places = new Set(beats.map(b => b.place).filter(Boolean))
  const single = places.size === 1 && !beats.some(b => b.ambiguous) && !uncertainDoor(speech,claims) &&
    !speech.some(s => /\b(?:doors|hatches|portas|puertas|trampillas|trapdoor)\b/i.test(s))
  const reveal = beats.findIndex(b => b.opens)
  const colors = new Set(beats.map(b => b.color).filter(Boolean))
  const sameDoor = single && colors.size < 2
  return visuals.map((original, i) => {
    if (!claims[i]) return original
    const t = words[i]
    const b = beats[i]
    const tail = stockTail.exec(original)?.[0] ?? ''
    const core = original.slice(0, original.length - tail.length)
    if (!core.trim() || /@(?:image|audio|video)|<image_ref_|\b(?:caption|sign says|reads|written|dialogue)\b|[?”“"]/i.test(core)) return original
    let shot = returning && i === visuals.length - 1 ? correctLanding(core, returning, typeof autoCast === 'string') : core
    if (!b.ambiguous && doorway.test(t) && !/\b(?:doors|hatches|portas|puertas|trampillas)\b/.test(t)) {
      const place = b.place ?? (sameDoor ? beats.find(v => v.place)?.place : undefined)
      const hold = b.closed || (sameDoor && reveal > i && !/\b(?:open|ajar|aberta|abierta)\b/.test(t))
      shot = reconcileDoor(shot, place, hold, b.color ?? (sameDoor ? beats.find(v => v.color)?.color : undefined))
    }
    const light = t.split(/[.!;]/).find(part => /\b(?:lighthouse|farol|faro)\b/.test(part)) ?? ''
    if (/\b(?:lighthouse (?:went|goes|is|was) dark|farol (?:se )?apagou|faro se apago)\b/.test(light) &&
        !/\b(?:if|never|not|nao|no|again|relit|back on|voltou|volvio|reacendeu)\b|\?/.test(light) &&
        /\blighthouse\b/i.test(shot)) {
      shot = shot.replace(/\bits (?:bright )?beam (?:sweeping|sweeps|rotating|rotates|shining|shines)(?: (?:over|across|on) the (?:harbou?r|water|waves|sea|ocean))?\b/gi, 'its lantern dark and still')
    }
    return reconcileCount(shot, t) + tail
  })
}
