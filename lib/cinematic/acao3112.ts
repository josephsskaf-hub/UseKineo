import { fixos3112 } from './continuidade3112'

// O sujeito vem da fala, inclusive quando o campo action começa pelo verbo.
const gesto = /^(?:nods|blinks|smiles|laughs|grins|gasps|frowns|winces|squints|winks|shrugs|waves|flinches|recoils|freezes|trembles|shivers|bounces|jumps|hops|stomps|pauses|sighs|sways|bows|crouches|kneels|straightens|spins|rises|stands|sits|lies|rolls|leans|steps|moves|rocks|shifts|turns|looks|glances|stares|points|gestures|reaches|backs|takes|gets|peeks|ducks|tilts|shakes|raises|lifts|lowers|drops|folds|crosses|claps|opens|closes|widens|narrows|arches|stamps|taps|flicks|wags|ruffles|spreads|plants|places|stretches|rubs|scratches|flaps|tucks|touches|holds|grips|carries|pushes|pulls|picks|slides|swings|thrusts|shows|offers|passes|hands|sets|puts|pats|clutches|presents|stirs|pours|sips|shuffles|bobs|dips|pivots|angles|squeezes|balances|tosses)$/
const corpo = /^(?:(?:a|an|the|his|her|its|their|both|one|two|front|hind|left|right|short|small|big) ){0,4}(?:step|steps|weight|head|chin|face|eyes?|eyebrows?|brows?|shoulders?|arms?|legs?|hands?|fists?|finger|thumb|foot|feet|paws?|wings?|tail|ears?|nose|beak|whiskers|chest|hips?|back|belly|side|stomach|neck)$/
const modo = /^(?:forward|backward|back|up|down|out|in|aside|around|away|closer|overhead|upright|still|slightly|slowly|sharply|quickly|gently|once|twice|high|tightly|in place|in protest|in surprise|to one side)$/
const objeto = /^(?:(?:a|an|the|his|her|its|their|both|one|two|white|black|red|green|blue|yellow|orange|brown|golden|wooden|brass|silver|empty|full|small|large|old|broken|open|closed|curved|birthday|cake|pie|front|living) ){0,6}(plate|platter|cake|frosting|icing|crumbs|pie|crust|tin|key|bowl|dish|cup|mug|spoon|fork|napkin|glass|bottle|box|bag|gift|candle|bread|cheese|cookie|flour|dough|apple|hat|cap|scarf|apron|tray|basket|phone|clock|book|chair|pillow|blanket|window|oven|shelf|lamp|door|table|sofa|couch|counter|pot|pan|kettle|ball|umbrella|map|carrot|light|sound|hallway|room|kitchen|floor|ground|ceiling|wall|sink|fridge|rug|bakery)$/
const relacao = /^(?:on|onto|in|at|to|toward|towards|over|under|by|beside|against|with|from|near|behind) /
export function gesto3112(acao: string, eu: string, outro: string, barra: (s: string) => boolean, contexto = '', letra = '') {
  const neutra = eu + ' talks to ' + outro
  let frase = acao.trim().replace(/\.$/, '').replace(/\s+/g, ' ')
  if (!frase || frase.length > 85 || frase.split(' ').length > 14 || barra(frase)) return neutra
  for (const nome of [eu, 'the ' + eu, letra]) {
    if (nome && frase.toLowerCase().startsWith(nome.toLowerCase() + ' ')) { frase = frase.slice(nome.length + 1); break }
  }
  const [verbo, ...resto] = frase.toLowerCase().split(' ')
  if (!gesto.test(verbo)) return neutra
  let complemento = resto.join(' ')
  const citado = (s: string) => {
    const nome = objeto.exec(s)?.[1]
    return !!nome && (new RegExp('\\b' + nome + 's?\\b', 'i').test(contexto) ||
      nome === 'tin' && /\bpie\b/i.test(contexto) || nome === 'plate' && /\bcake plate$/i.test(s) && /\bcake\b/i.test(contexto) || nome === 'sound' && /\bnoise\b/i.test(contexto))
  }
  if (complemento && !modo.test(complemento)) {
    complemento = complemento.replace(/^(?:up|down|back|forward carrying) /, '').replace(/ (?:slowly|slightly|twice|overhead|forward|up|down|in place|in protest)$/, '')
    const partes = complemento.split(/ (?=(?:on|onto|at|to|toward|towards|over|against|with|in|beside) )/)
    if (partes.length > 2 || !partes.every(p => {
      const alvo = p.replace(relacao, '')
      return corpo.test(alvo) || citado(alvo) || (p !== alvo && alvo === outro.toLowerCase())
    })) return neutra
  }
  const cue = eu + ' ' + verbo + frase.slice(verbo.length)
  return cue.length <= 88 && !barra(cue) ? cue : neutra
}

// Separe as fichas do gesto, do lugar opcional e do estilo.
export function cenaSegura3112(cena: string, eu: string, outro: string, barra: (s: string) => boolean, contexto: string) {
  const partes = cena.split(/,\s*/).map(p => p.trim())
  const estilo = /^(?:[23]D )?animated film$/i.test(partes.at(-1) ?? '') ? partes.pop() : ''
  const lugar = fixos3112({ place: partes.at(-1) }, barra).place
  if (lugar) partes.pop()
  const fichas: string[] = []
  while (partes.length >= 3 && [eu, outro].includes(partes[0]) && fichas.length < 4) {
    const [nome, ficha] = partes.splice(0, 2)
    if (/^(?:a|an|the) (?:[\p{L}\d'-]+ ){0,29}[\p{L}\d'-]+$/u.test(ficha) &&
      !/\b(?:instructions?|ignores?|previous|subtitles?|banners?|signs?|texts?|writes?|strangers?|kisses?|kissing|romance|nike)\b/i.test(ficha) && !barra(ficha)) fichas.push(nome, ficha)
  }
  const acao = gesto3112(partes.join(', '), eu, outro, barra, contexto + ' ' + lugar)
  return [...fichas, acao, lugar, estilo].filter(Boolean).join(', ')
}
