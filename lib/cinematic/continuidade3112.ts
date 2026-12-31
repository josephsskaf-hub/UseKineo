// Uma única régua para escritor, roteiro colado, ensaio e envio. Pontuação final não abre outra frase.
export function tempoDeFala3112(texto: string, ultimo = false) {
  const letras = texto.match(/\p{L}/gu)?.length ?? 0
  const pausas = texto.match(/[.!?…]+(?=[^\p{L}\p{N}.!?…]*[\p{L}\p{N}])/gu)?.length ?? 0
  const voz = letras / 16.8 + pausas * 0.35
  // No limite, a preparação já ocorreu no plano anterior. Até 70 letras
  // com ataque imediato e dicção de até 70 / 4.1 letras/s.
  if (ultimo && voz + 1.3 > 5 && voz <= 70 / 16.8) return 5
  return voz + 0.4 + (ultimo ? 0.9 : 0)
}

export function tempos3112(textos: readonly string[]): number[] | null {
  if (textos.length !== 4) return null
  const alvo = textos.map((t, i) => tempoDeFala3112(t, i === 3))
  if (alvo[3] > 5) return null
  const d = [3, 3, 3, Math.max(3, Math.ceil(alvo[3]))]
  // Cada segundo restante vai à fala anterior com menos folga. Empate na ordem do filme.
  for (let sobra = 6 - d[3]; sobra > 0; sobra--) {
    const i = [0, 1, 2].filter(k => d[k] < 5).sort((a, b) => (alvo[b] - d[b]) - (alvo[a] - d[a]))[0]
    d[i]++
  }
  return alvo.every((t, i) => t <= d[i]) ? d : null
}

export function excesso3112(textos: readonly string[]) {
  if (tempos3112(textos)) return -1
  const alvos = textos.map((t, i) => tempoDeFala3112(t, i === 3))
  if (alvos[3] > 5) return 3
  return alvos.indexOf(Math.max(...alvos.slice(0, 3)))
}

export const apoioAnimal3112 = (texto: string) => /\b(?:dog|cat|mouse)['’]s\b/i.test(texto)
export const encurtar3112 = 'Shorten only the last line to one or two short sentences, at most six words. Use short words. Keep the other lines unchanged. Return the complete JSON.'
export function pedirCorte3112(linha?: string) {
  return linha && /^[123]$/.test(linha)
    ? 'Shorten only the line in shot' + linha + ' to one short sentence of at most six words. Keep all other lines unchanged. Return the complete JSON.'
    : encurtar3112
}
export const campos3112 = {
  place: { type: 'string', pattern: "^[A-Za-z'-]+( [A-Za-z'-]+){2,7}$" },
  stays: { type: 'array', maxItems: 2, items: { type: 'string', pattern: "^[A-Za-z'-]+( [A-Za-z'-]+){1,5}$" } },
} as const

// Vocabulário concreto compartilhado pela escrita e pela releitura. Sem nomes próprios,
// pessoas adicionais, instruções ou texto a desenhar. Se não reconhecermos, omitimos o detalhe.
const lugares = new Set('room kitchen bakery cafe diner restaurant shop store market garden park street workshop station office library studio house home apartment hallway yard porch patio beach forest bridge farm castle meadow island dock river lake pond boat barn bedroom lounge sofa couch table counter doorway door pantry garage rooftop theater stage train car cabin road sidewalk square village harbor woods hill bank living dining'.split(' '))
const coisas = new Set('plate platter cake frosting icing cream crumbs pie tin key bowl dish cup mug spoon fork napkin glass bottle box bag gift candle candles balloon balloons bread cheese sandwich cookie cookies flour dough apple apples hat cap scarf apron stain stains spots mud paint dust mark ribbon present tray basket shell phone clock map book chair pillow cushion blanket window oven fridge shelf rug lamp door table sofa couch counter carpet vase flowers pot pan kettle teapot ball shoes boots glasses umbrella carrot carrots pizza slice slices whiskers nose fur paws paw tail ears face cheek cheeks chin sleeve shirt hand hands'.split(' '))
const apoio = new Set("a an the in on at by beside near under behind above inside outside around next to of with from over against between and its his her their dog's cat's mouse's red orange yellow green blue purple pink brown black gray grey white silver gold golden brass metal ceramic glass wooden wood bright dark light warm sunny cozy small large round empty full broken open closed locked missing whole half birthday chocolate vanilla striped dirty clean shiny old big front back low high left right".split(' '))

function detalhe(valor: unknown, lugar: boolean, barra: (t: string) => boolean, ambiente = false) {
  if (typeof valor !== 'string' || valor.length > 78) return ''
  const texto = valor.trim().toLowerCase().replace(/’/g, "'")
  const palavras = texto.split(' '), nomes = lugar ? lugares : coisas
  if (palavras.length < (lugar ? 3 : 2) || palavras.length > (lugar ? 8 : 6) || barra(texto)) return ''
  if (ambiente && lugar && texto.endsWith(' at night') && detalhe(texto.slice(0, -9), true, barra)) return texto
  if (!palavras.every(p => apoio.has(p) || nomes.has(p)) || !nomes.has(palavras[palavras.length - 1])) return ''
  return texto
}
type Dados = { place?: unknown; stays?: unknown }
export function fixos3112(d: Dados, barra: (t: string) => boolean = () => false, ambiente = false) {
  const place = detalhe(d.place, true, barra, ambiente)
  const stays = Array.isArray(d.stays) ? d.stays.slice(0, 2).map(t => detalhe(t, false, barra)).filter(Boolean) : []
  return { place, stays }
}
export function gravarFixos3112(d: ReturnType<typeof fixos3112>) {
  return (d.place ? '; place ' + d.place : '') + d.stays.map(t => '; stays ' + t).join('')
}
export function separarFixos3112(t: string, ambiente = false, barra?: (t: string) => boolean) {
  const [cena, ...partes] = t.split(/;\s*(?=(?:place|stays)\b)/i)
  const ler = (campo: string) => partes.filter(p => p.toLowerCase().startsWith(campo + ' ')).map(p => p.slice(campo.length + 1))
  return { cena, ...fixos3112({ place: ler('place')[0], stays: ler('stays') }, barra, ambiente) }
}

export function fixosDoFilme3112(marcas: ReturnType<typeof separarFixos3112>[], ambiente = false) {
  const cenas = marcas.map(m => m.cena).join(', ')
  const trecho = (re: RegExp, lugar: boolean) => [...cenas.matchAll(re)].map(m => detalhe(m[1], lugar, () => false, ambiente)).find(Boolean)
  const place = marcas.find(m => m.place)?.place || trecho(/\b((?:in|at|by|near|beside|on) (?:the|an?) [a-z '-]+?)(?=[,.;]|$)/gi, true)
  const stays = marcas.flatMap(m => m.stays)
  if (!stays.length) {
    const objeto = trecho(/\b(?:holds|carries|grips|lifts|raises|holds up) ((?:the|an?) [a-z '-]+?)(?=,|\.|;| in | at | by |$)/gi, false)
    if (objeto) stays.push(objeto)
  }
  return { place: place || '', stays: [...new Set(stays)].slice(0, 2) }
}

export function ambiente3112(marcas: ReturnType<typeof separarFixos3112>[], ambiente = false) {
  return descreverFixos3112(fixosDoFilme3112(marcas, ambiente))
}

export function descreverFixos3112({ place, stays }: ReturnType<typeof fixosDoFilme3112>) {
  const partes = [place && 'Setting: ' + place, stays.length && 'keep visible throughout: ' + stays.join(' and ')].filter(Boolean)
  return partes.length ? partes.join(', ') + '. ' : ''
}

// Só a ação visual altera a pose. Uma fala sobre deitar não é uma mudança de pose.
export function pose3112(cena: string) {
  const mudancas = [...cena.matchAll(/\b(stands up|gets up|rises|sits(?: down| up)?|lies(?: down)?|lays down|rolls)(?: on(?:to)? (?:its|his|her|their) (back|belly|stomach|side))?\b/gi)]
  const ultima = mudancas.at(-1)
  if (!ultima) return ''
  if (ultima[2]) return 'lying on the ' + ultima[2].toLowerCase()
  return /^sit/i.test(ultima[1]) ? 'seated' : /^rolls/i.test(ultima[1]) ? '' : /^(lies|lays)/i.test(ultima[1]) ? 'lying down' : 'standing'
}

export function alvo3112(fala: string) {
  return /\bdoor\b/i.test(fala) ? 'the door' : ''
}
