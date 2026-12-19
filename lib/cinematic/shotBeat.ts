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
  return visual.replace(/ Every page is clean blank paper\.$/, '')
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
