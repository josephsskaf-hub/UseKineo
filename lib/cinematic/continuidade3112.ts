import { ROUPA } from './palavrasDaDupla3012'

export const trajeDeCena = (s: string) => ROUPA.has(s.toLowerCase().split(' ').at(-1) ?? '')

// O vocabulário do elenco inclui personagens e abstratos. Aqui só cabem objetos e lugares físicos.
const concretos = new Set((
  'kitchen bakery office forest park street garden room shop market station beach village library house workshop cafe bedroom cabin ' +
  'castle harbor dock bridge meadow apartment restaurant garage warehouse studio store hotel field farm hallway courtyard ' +
  'box flag spoon key cup lamp paddle cushion boat jar table basket chair bell coin phone wheel shelf bottle plate bowl pan pot ' +
  'mug teapot kettle door window desk tool hammer wrench brush pen pencil notebook map bag suitcase lantern radio microphone ' +
  'hat scarf coat raincoat jacket apron shirt belt glove boot shoe sweater vest helmet tie'
).split(' '))
const tamanho = /\b(?:small|little|tiny) ((?:(?:knitted|cozy|cosy|wooden|flooded|metal|woolen|paper|glass|leather|red|blue|green|yellow|white|black|brown|gold|silver) ){0,3}([a-z]+))(?=$|[,.;!?\]]| (?:and|with|on|in|at|by|from|to|of|while|under|near)\b)/g

export function tamanhoDaCena0101(texto: string) {
  return texto.replace(tamanho, (todo, grupo, nome) => concretos.has(nome) ? grupo : todo)
}

// Na ideia livre, só um complemento de lugar ou assunto. Nunca interprete marcas como cenas.
export function tamanhoNaIdeia0101(texto: string) {
  if (/[\[\]]/.test(texto)) return texto
  return texto.replace(tamanho, (todo, grupo, nome, i) =>
    concretos.has(nome) && /\b(?:in|inside|at|near|beside|over|about|on|under) (?:a|the) $/i.test(texto.slice(0, i)) ? grupo : todo)
}

export const idadeNasMarcas0101 = (s: string) => s.replace(/\[Pexels:[^\]]+\]/gi, tamanhoDaCena0101)

export function idadeDaDupla0101(roteiro: string, ideia: string, gerado: boolean, pedido = ideia) {
  const cena = gerado ? idadeNasMarcas0101(roteiro) : roteiro
  const originais = [...new Set([ideia, pedido])].filter(t => t !== roteiro)
  return [cena, ...originais.map(tamanhoNaIdeia0101)].join('\n')
}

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

export const apoioAnimal3112 = (texto: string) => /\b(?:(?:dog|cat|mouse)['’]s|paws?|tails?|wings?|beaks?|whiskers|flippers?)\b/i.test(texto)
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

// Restrições comuns às marcas escritas e editadas. O vocabulário do objeto é livre.
export const quebraCena3112 = (s: string) =>
  /\b(?:subtitles?|captions?|titles?|logos?|watermarks?|signs?|banners?|texts?|lettering|labels?|zooms?|cameras?|cut to|instructions?|ignores?|previous|crowds?|strangers?|children|child|kids?|bab(?:y|ies)|third character|passers?by|waiters?|soldiers?|couples?|new (?:cat|dog|character)|schools?|classrooms?|playgrounds?|kisses|kiss(?:ing)?|romance|blood(?:y)?|guns?|knives|nike|adidas|coca[ -]?cola|disney|mickey mouse|elon musk)\b/i.test(s)

export const semPersonagem3112 = (s: string) =>
  !/\b(?:people|persons?|humans?|m[ae]n|wom[ae]n|boys?|girls?|characters?|faces?|heads?|mouths?|eyes?|hands?|fingers?|arms?|feet|body|bodies|animals?|pets?|birds?|dogs?|cats?|mice|mouse|rabbits?|owls?|fish|letters?|screens?|displays?|reflections?|portraits?|pessoa|mão|rosto|bicho|texto|tela)\b/i.test(s) && !apoioAnimal3112(s)

function detalhe(valor: unknown, lugar: boolean, barra: (t: string) => boolean, ambiente = false) {
  if (typeof valor !== 'string' || valor.length > 78 || /[\r\n]/.test(valor)) return ''
  const texto = valor.trim().toLowerCase().replace(/’/g, "'")
  const n = texto.split(' ').length
  if (n < (lugar ? 3 : 2) || n > (lugar ? 8 : 6) || !/^[a-z]+(?:[' -][a-z]+)*$/.test(texto) || quebraCena3112(texto) || barra(texto)) return ''
  if (lugar && (!/^(?:in|at|on|by|near|beside|behind|under|inside|outside|next to|along|above|across|around|a|an|the) /.test(texto) || !semPersonagem3112(texto))) return ''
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
  const place = marcas.find(m => m.place)?.place || marcas.map(m => {
    const local = /(?:^|, )((?:in|at|by|near|beside|on) (?:the|an?) [a-z '-]+?)(?=[,.;]|$)/i.exec(m.cena)?.[1]
    return local && !trajeDeCena(local) ? detalhe(local, true, () => false, ambiente) : ''
  }).find(Boolean)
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
