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
export function doorRevealDirection(speech: readonly string[]): string {
  const story = speech.join(' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  if (/\b(?:other|another|two|second|doors|hatches|outra|otra|duas|portas|puertas|segunda|again|novamente|vez|volta|if|never|not|nao|nunca|tries|tenta|intenta|imagina|would|could|might|will)\b|n['’]t\b|\?/.test(story)) return ''
  const opening = /\b(?:opens|opened|abriu|abre|abrio)\s+(?:(?:the|a|an|o|la|el)\s+)?(?:(?:blue|wooden|small|tiny|old)\s+){0,2}(?:door|hatch|porta|puerta|trampilla)\b/g
  const actions = Array.from(story.matchAll(opening))
  if (actions.length !== 1) return ''
  const after = story.slice((actions[0].index ?? 0) + actions[0][0].length)
  if (!/\b(?:inside|beyond|dentro|adentro|interior)\b/.test(after) ||
      /\b(?:clos\w*|shut\w*|slam\w*|fech\w*|cerr\w*|cierr\w*|before|antes|depois de|tranc\w*)\b/.test(after)) return ''
  const useKey = /\b(?:key|chave|llave)\b/.test(story) &&
    !/\b(?:keys|chaves|llaves|lost|disappears|drops|without|sem|sin|sumiu|perdeu|perdio|deixou)\b/.test(story)
  return (useKey ? 'Track the same key visibly. Show any handoff before the handle moves. ' : '') +
    'Open the door exactly once at the narrated action. Start the opening immediately in that shot, with the key turn already underway if scripted. Show the interior before the next beat. Keep it open and show the revealed interior through the last frame. Never replay the reach or reset the door.'
}

// The provider adds technical negatives ("no speaking", "no readable text")
// after the scene. Only these exact trailing directions may be separated.
// Keep real negations, ambiguous references and quoted instructions intact.
const stockTail = /(?:\.? The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame\.)?(?:,? no readable text, letters, numbers, labels or signage anywhere in the frame\.?)?(?: Mouth closed, no speaking\.)?$/

export function reconcileShots(visuals: readonly string[], speech: readonly string[]): string[] {
  if (visuals.length !== speech.length) return [...visuals]
  const words = speech.map(text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase())
  const beats = words.map(beat)
  const places = new Set(beats.map(b => b.place).filter(Boolean))
  const single = places.size === 1 && !beats.some(b => b.ambiguous) &&
    !speech.some(s => /\b(?:doors|hatches|portas|puertas|trampillas|trapdoor)\b/i.test(s))
  const reveal = beats.findIndex(b => b.opens)
  const colors = new Set(beats.map(b => b.color).filter(Boolean))
  const sameDoor = single && colors.size < 2
  return visuals.map((original, i) => {
    if (!speech[i]) return original
    const t = words[i]
    const b = beats[i]
    const tail = stockTail.exec(original)?.[0] ?? ''
    const core = original.slice(0, original.length - tail.length)
    if (!core.trim() || /@(?:image|audio|video)|<image_ref_|\b(?:caption|sign says|reads|written|dialogue)\b|[?”“"]/i.test(core)) return original
    let shot = core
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
