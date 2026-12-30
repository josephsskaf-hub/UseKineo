import { scenePlace } from './scenePlace'

// Canonical terms shared by the direction pass and the independent final check.
// Resolve the Spanish nouns before folding the tilde. Nina and Nino can
// be other people's names, not the child established by a previous card.
export const fold = (s: string) => s.normalize('NFC').toLowerCase().replace(/\bniñ([ao])\b/g, 'menin$1')
  .normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ')
export const actors = ['fox|raposa|zorro|zorra','dog|cachorro|cao|perro','cat|gato|gata','rabbit|coelho|conejo','girl|menina','boy|menino','woman|mulher|mujer','man|homem|hombre','robot|robo','squirrel|esquilo|ardilla','bear|urso|oso','bird|passaro|pajaro','capybara|capivara|carpincho','pilot|piloto','dragon|dragao|dragoncito','wolf|lobo|loba','penguin|pinguim|pinguino','snowman|boneco de neve|muneco de nieve','owl|coruja|buho','puppy|cachorrinho|cachorrinha']
export const items = ['umbrella|guarda-chuva|paraguas','suitcase|mala|maleta','book|livro|libro','box|caixa|caja','chest|bau|cofre','door|porta|puerta','lantern|lanterna|farol','key|chave|llave','kite|pipa|cometa','ball|bola|pelota','bicycle|bicicleta','backpack|mochila','scarf|cachecol|bufanda','hat|chapeu|sombrero','jacket|jaqueta|chaqueta','collar|coleira','coat|casaco|abrigo','helmet|capacete|casco','cape|capa','raincoat|impermeable']
export const colors = ['red|vermelh[oa]|roj[oa]','blue|azul','green|verde','yellow|amarel[oa]|amarill[oa]','white|branc[oa]|blanc[oa]','black|pret[oa]|negr[oa]','purple|rox[oa]|morad[oa]','pink|rosa','orange|laranja|naranja','brown|marrom|marron','golden|dourad[oa]|dorad[oa]']
export const english = (options: string[]) => options.map(entry => entry.split('|')[0]).join('|')
export const vocab = (options: string[]) => options.map(entry => ({ word:entry.split('|')[0], test:new RegExp('^(?:' + entry + ')$') }))
export const cast = vocab(actors), objects = vocab(items), hues = vocab(colors)

// The final check uses the same closed vocabulary as the direction pass.
// Never return an arbitrary name, customer text or an unrecognised adjective.
function shotTerm(kind: 'actor' | 'object' | 'color', token: string) {
  const words = kind === 'actor' ? cast : kind === 'object' ? objects : hues
  const value = fold(token)
  return words.find(t => t.test.test(value))?.word
}

const actions = [
  'opens|opened|abre|abriu|abrió', 'closes|closed|fecha|fechou|cierra|cerró',
  'watches|looks at|observes|olha para|observa|mira', 'lifts|levanta|ergue',
  'carries|carrega|leva|lleva', 'holds|segura|sostiene', 'gives|hands|entrega|dá|da',
  'kicks|chuta|patea', 'picks up|pega|recoge', 'keeps|mantém|mantiene',
  'waits|espera', 'smiles|sorri|sonríe', 'arrives|chega|llega',
]
const verbs = new Map(actions.flatMap(group => {
  const entries = group.split('|')
  return entries.map(word => [word, entries[0]] as const)
}))
const clause = new RegExp('^(.{1,30}?) ('+actions.join('|')+')(?: (.+))?$','u')
const stripArticle = (text: string) => text.replace(/^(?:the|a|an|o|um|uma|el|la|un|una) /u, '')

// The camera adapter appends this exact safety instruction for a book.
// It belongs to the rendering suffix, never to the subject or the narration.
export function withoutPageDirection(visual: string) {
  return visual.replace(/ (?:Every page is clean blank paper|Clean paper, blurry print lines)\.$/, '')
}

export const fields = ['actor','action','object','recipient','place','color','state'] as const
type Field = typeof fields[number]
export type Beat = { actor: string; action: string } & Partial<Record<Field,string>>

export function readBeat(text: string): Beat | undefined {
  const normalized = text.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!]$/,'')
    .replace(/\binside the station$/, 'at the station')
  const atOffice = / (?:inside the office|in the office|no escritório|en la oficina)$/
  const location = atOffice.test(normalized)
    ? { core: normalized.replace(atOffice,''), place: 'office' } : scenePlace(normalized)
  const m = clause.exec(location.core)
  if (!m) return
  const actor = shotTerm('actor',stripArticle(m[1]))
  const action = verbs.get(m[2])
  if (!actor || !action) return
  const beat: Beat = { actor, action, place: location.place }
  if (['waits','smiles','arrives'].includes(action)) return !m[3] ? beat : undefined
  if (!m[3]) return
  let noun = stripArticle(m[3])
  if (action === 'gives') {
    const pair = /^(.+?) (?:to|a|ao|à|para|al) (.+)$/.exec(noun)
    if (!pair) return
    beat.recipient = shotTerm('actor',stripArticle(pair[2]))
    if (!beat.recipient || beat.recipient === actor) return
    noun = pair[1]
  }
  if (action === 'keeps') {
    const state = / (open|closed|abert[oa]|abiert[oa]|fechad[oa]|cerrad[oa])$/.exec(noun)
    if (!state) return
    beat.state = /^(?:open|ab)/.test(state[1]) ? 'open' : 'closed'
    noun = noun.slice(0,state.index)
  }
  const words = noun.split(' ')
  if (words.length > 2) return
  if (words.length === 2) {
    const first = shotTerm('color',words[0])
    beat.color = first ?? shotTerm('color',words[1])
    if (!beat.color) return
    noun = first ? words[1] : words[0]
  }
  beat.object = shotTerm('object',noun)
  if (!beat.object || noun === 'farol') return
  if (action === 'opens' || action === 'closes') beat.state = action === 'opens' ? 'open' : 'closed'
  return beat
}

// A generated portrait followed by one separate action. Only peel off a
// one-person description made entirely of visual traits. Never treat a name,
// another clause, a reference or a second actor as part of the wardrobe.
const portrait = /^Identity: (?:a|an|the) (girl|boy|woman|man|fox|rabbit|dog|cat|dragon) (?:with|wearing|in) ([a-z ,'-]{1,180})\. (?:Shot action: )?(The [a-z -]+\.)$/
const trait = /^(?:a|an|and|with|wearing|short|long|curly|straight|wavy|small|big|round|dark|light|ginger|blond|blonde|brown|black|white|gray|grey|blue|green|yellow|orange|red|purple|pink|hair|braids|eyes|fur|tail|ears|spots|stripes|hat|jacket|hoodie|dress|shirt|scarf|coat|collar|backpack|shoes)$/
export const portraitTraits = (s: string) => s.split(/[, ]+/).every(token => trait.test(token))
export function portraitAction(shot: string) {
  const card = portrait.exec(shot)
  if (!card || !/\b(?:hair|eyes|fur|tail|ears|braids|spots|stripes|jacket|shirt|dress|scarf|coat|collar)\b/.test(card[2]) ||
      !portraitTraits(card[2])) return
  const beat = readBeat(card[3])
  if (!beat || beat.actor !== card[1]) return
  return { beat, action: card[3], prefix: shot.slice(0, -card[3].length) }
}

// The audit can compare partial information. Authorizing a repair requires a
// stronger proof: a complete, ordered, affirmative clause for every shot.
// Work only with the fixed vocabulary above. Do not change voice-over text.
const plain = (s: string) => s.normalize('NFC').trim().replace(/\s+/g,' ')
const past = / (?:opened|closed|abriu|abrió|fechou|cerró) /
function evidence(sentence: string) {
  if (sentence.length > 180 || !/^(?:The|O|A|El|La) [\p{Ll} -]+[.!]?$/u.test(sentence) ||
      past.test(sentence)) return
  const beat = readBeat(sentence)
  if (!beat || (sentence.startsWith('A ') && sentence.startsWith('A '+beat.actor+' '))) return
  // A new article can introduce a *different* individual. Preserve grammatical
  // distinctions that readBeat intentionally folds for diagnostics.
  if (beat.recipient && !/ (?:to the|ao|à|al|a la|para [oa]) [\p{Ll}-]+[.!]?$/u.test(sentence)) return
  const tail = clause.exec(scenePlace(sentence.toLowerCase().replace(/[.!]$/,'')).core)?.[3]
  // The same letter "a" is definite in Portuguese and indefinite in English.
  const article = tail?.split(' ',1)[0]
  const indefinite = article === 'a' ? sentence.startsWith('The ') : /^(an|um|uma|un|una)$/.test(article ?? '')
  if (beat.object && !indefinite && !/^(the|a|o|el|la)$/.test(article ?? '')) return
  const variant = sentence.match(/\b(?:zorra|gata|loba|cachorrinha|cachorrinho|dragoncito|cometa|cofre|collar|capa)\b/gu)
  return { beat, variant: variant?.join(' '), indefinite }
}

// Repeated props require a definite article and an unambiguous role.
export function definiteBeat(sentence: string) {
  const detail = evidence(sentence)
  if (detail && !detail.indefinite && !detail.variant) return detail.beat
}

// Only a single, fully evidenced return can be corrected. Both roles must
// already have appeared in matching shots. Reuse the earlier actor's own
// portrait (or none) and the current action. Never pull prose from the script.
export function restoreReturningSubject(shots: string[], lines: readonly string[]) {
  if (shots.length < 3 || shots.length !== lines.length) return
  const known = new Map<string,string>()
  let replacement: { index: number; shot: string } | undefined
  for (const [i,visual] of shots.entries()) {
    if (i < shots.length - 1 && !/[.!]$/.test(lines[i].trim())) return
    const requested = evidence(plain(lines[i]))?.beat
    const card = portraitAction(visual)
    const shown = card?.beat ?? (/^The [a-z -]+\.$/.test(visual) ? readBeat(visual) : undefined)
    if (!requested || !shown || requested.recipient || fields.some(k => k !== 'actor' && requested[k] !== shown[k])) return
    const prefix = card?.prefix ?? ''
    if (known.has(shown.actor) && known.get(shown.actor) !== prefix) return
    if (requested.actor === shown.actor) {
      known.set(shown.actor,prefix)
      continue
    }
    const prior = known.get(requested.actor)
    if (!card || replacement || prior === undefined || !known.has(shown.actor) ||
        !card.action.startsWith('The '+shown.actor+' ')) return
    const action = card.action.replace('The '+shown.actor+' ', 'The '+requested.actor+' ')
    replacement = { index:i, shot:prior+action }
  }
  if (replacement) shots[replacement.index] = replacement.shot
  // A shared direction such as "red shirt" would detach it from its owner.
  // The individual portraits already describe each outfit at its own cuts.
  return known.size > 1 ? [...known.values()].filter(Boolean) : undefined
}

// Expand a subject for comparison only. A name, another character, a handoff,
// a pronoun of a different gender or a clause we cannot read vetoes the whole
// inference. A temporal clause ("Before ...") is never a simple connector.
const pronouns: Record<string,RegExp> = {
  'The girl': /^She /, 'The woman': /^She /, 'The boy': /^He /, 'The man': /^He /,
  'A menina': /^Ela /, 'A mulher': /^Ela /, 'O menino': /^Ele /, 'O homem': /^Ele /,
  'La niña': /^Ella /, 'La mujer': /^Ella /, 'El niño': /^Él /, 'El hombre': /^Él /,
}
export function comparisonLines(lines: readonly string[]): readonly string[] {
  if (lines.length < 2 || lines.length > 24 || lines.some(s=>s.length>240)) return lines
  const first = plain(lines[0])
  const role = Object.keys(pronouns).find(key => first.startsWith(key+' '))
  if (!role) return lines
  const resolved = [first]
  const opening = evidence(first)
  if (!opening || opening.beat.recipient) return lines
  let hasProp = !!opening.beat.object
  for (const item of lines.slice(1)) {
    const clause = plain(item).replace(/^(?:Then|Então|Em seguida|Luego|Después),? (\p{L})/u, (_,c:string)=>c.toUpperCase())
    const line = clause.replace(pronouns[role],role+' ')
    if (!line.startsWith(role+' ')) return lines
    const part = evidence(line)
    if (!part || part.beat.recipient) return lines
    // In "A menina ergue a bola. Ela chega.", either might arrive.
    // After a prop, infer only a human reaction from the closed vocabulary.
    if (hasProp && line !== clause && part.beat.action !== 'smiles') return lines
    hasProp ||= !!part.beat.object
    resolved.push(line)
  }
  return resolved
}

export function sameVisualSequence(request: string, original: string | null | undefined, lines: readonly string[]) {
  if (lines.length < 2 || lines.length > 24 || lines.some(line => !line || line.length > 240)) return false
  const narrated = comparisonLines(lines).map(line => evidence(plain(line)))
  if (narrated.some(b => !b)) return false
  return [request,original].every(text => {
    if (!text) return true
    if (text.length > 6000) return false
    const ordered = comparisonLines(plain(text).split(/(?<=[.!]) /))
    return ordered.length === lines.length && ordered.every((sentence,i) => {
      const want = evidence(sentence), said = narrated[i]
      return !!want && !!said && want.variant === said.variant && want.indefinite === said.indefinite &&
        fields.every(key => want.beat[key] === said.beat[key])
    })
  })
}
