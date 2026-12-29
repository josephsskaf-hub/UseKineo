// DOIS-BICHOS-2912. O elenco do filme pode incluir quem só chega amanhã.
// A presença e a quantidade vêm da ação da abertura, sem cabeçalhos nem fichas.
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'
import { especieCanonica } from '@/lib/cinematic/seresFieis'
import { seresDaPalavra2612, type FichaLida2612 } from '@/lib/cinematic/figurasDaFoto2612'

type Modo = 'off' | 'casa' | 'public'
export const DOIS_BICHOS_2912: Modo = 'casa'
const REFORCO = /Main subject clearly visible in frame:\s*([^.\n]+)\.?\s*/gi
const aliases: Record<string, string> = {
  kitten: 'cat', kitty: 'cat', duckling: 'duck', pony: 'horse', puppy: 'dog', doggy: 'dog', bunny: 'rabbit', foxes: 'fox', puppies: 'dog', bunnies: 'rabbit',
  chat: 'cat', chaton: 'cat', gato: 'cat', gatinho: 'cat', gatito: 'cat', katze: 'cat', kätzchen: 'cat', gatto: 'cat',
  chien: 'dog', chiot: 'dog', cachorro: 'dog', cão: 'dog', perro: 'dog', perrito: 'dog', hund: 'dog', cane: 'dog',
  renard: 'fox', raposa: 'fox', zorro: 'fox', fuchs: 'fox', volpe: 'fox',
  lapin: 'rabbit', coelho: 'rabbit', conejo: 'rabbit', kaninchen: 'rabbit', coniglio: 'rabbit',
  robô: 'robot', roboter: 'robot', passarinho: 'bird', pássaro: 'bird', oiseau: 'bird', vogel: 'bird', pájaro: 'bird', uccello: 'bird',
}
const conhecidas = new Set([...ESPECIES_DA_FOLHA.animais.split('|'), ...ESPECIES_DA_FOLHA.criaturas.split('|'), 'kangaroo', 'rhino', 'hippo', 'walrus', 'bat', 'badger', 'beaver', 'sloth'])
const grupo = new Set(['rodent', 'big_cat', 'bird', 'insect', 'sheep_or_goat', 'whale_or_dolphin', 'monster', 'fish', 'horse', 'lizard'])
function especie(p: string) {
  if (Object.hasOwn(aliases, p)) return aliases[p]
  const chave = especieCanonica(p)
  if (chave && conhecidas.has(chave) && chave !== 'giant') return aliases[chave] ?? chave
  const tipos = seresDaPalavra2612(p)
  if (tipos?.length !== 1 || ['thing', 'other', 'toy_or_doll'].includes(tipos[0])) return null
  return grupo.has(tipos[0]) ? p.replace(/s$/, '') : tipos[0]
}
const qtd: Record<string, number> = { two: 2, three: 3, four: 4, '2': 2, '3': 3, '4': 4, deux: 2, dois: 2, dos: 2, zwei: 2, due: 2 }
const quantidade = (antes: string) => qtd[antes.match(/\b(two|three|four|[234]|deux|dois|dos|zwei|due)\s+(?:[\p{L}-]+\s+){0,2}$/u)?.[1] ?? ''] ?? 1
function lista(acao: string, elenco: readonly FichaLida2612[]) {
  const texto = acao.toLowerCase().replace(/\b(?:hot dogs?|prairie dogs?|sea lions?|dog food|cat food|dog toys?|cat toys?)\b/g, ' ')
  const nomes = new Map<string, string>()
  for (const f of elenco) {
    const nome = f.nome.toLowerCase()
    if (!/^\p{L}+$/u.test(nome) || !f.nucleo) continue
    const s = f.tipo === 'humano' ? 'human' : especie(f.nucleo.toLowerCase())
    if (s) nomes.set(nome, s)
  }
  const vistos = new Map<string, number>()
  for (const m of texto.matchAll(/[\p{L}-]+/gu)) {
    const antes = texto.slice(0, m.index)
    const s = nomes.get(m[0]) ?? especie(m[0])
    if (!s || /\b(?:without|no|absent|missing|imagines|picture of|photo of|statue of|painting of|waiting for|looking for)\s+(?:an? |the )?$/u.test(antes)) continue
    const n = quantidade(antes)
    vistos.set(s, Math.max(n, vistos.get(s) ?? 0))
  }
  return [...vistos].flatMap(([s, n]) => Array<string>(n).fill(s))
}

// Pistas em inglês. Só aceitamos dois grupos nominais completos, ligados por
// uma ação concreta. A capitalização do substantivo é parte da evidência.
const artigo = /^(?:[Aa]n?|[Tt]he|[Tt]wo|[Tt]hree|[Ff]our|[234])$/
const atributo = /^(?:tiny|little|small|large|big|young|old|baby|adult|tall|short|fluffy|furry|striped|spotted|tabby|ginger|white|black|gr[ae]y|tan|brown|silver|golden|orange|red|yellow|blue|green|pink|purple|hungry|sleepy|happy|sad|lost|wet|friendly|curious|playful|brave|shy|injured|wounded|scared|tired)$/
const plural: Record<string, string> = { mice: 'mouse', wolves: 'wolf', foxes: 'fox', puppies: 'puppy', bunnies: 'bunny', butterflies: 'butterfly', sheep: 'sheep', deer: 'deer', fish: 'fish' }
function animal(palavra: string, n: number) {
  if (!/^[a-z-]+$/.test(palavra)) return null
  const p = n === 1 ? palavra : Object.hasOwn(plural, palavra) ? plural[palavra] : palavra.endsWith('s') ? palavra.slice(0, -1) : ''
  if (!(conhecidas.has(p) || /^(?:bird|fish|kitty|doggy)$/.test(p))) return null
  return especie(p)
}
const conjunta = /^(?:run|walk|play|share|open|carry|build|dance|race|pull|push|lift|chase|jump|cross|sing|swim|fight|hug|climb|roll|eat|fly|ride|hold|catch|hide|laugh|skip|work|help|rescue|sit|sleep|stand|look|watch|face|meet|travel|row|read|paint|cook|dig|sail|skate|march|bounce|slide|tug|explore)\b/
const individual = /^(?:runs|walks|plays|opens|carries|builds|dances|races|pulls|pushes|lifts|chases|jumps|crosses|sings|swims|fights|hugs|climbs|rolls|eats|flies|rides|holds|catches|hides|laughs|skips|helps|sits|sleeps|stands|looks|watches|faces|barks|follows|meows|purrs|hops|splashes|waves|chirps|lands|drives|reads|paints|cooks|digs|sails|skates|marches|bounces|slides|tugs|waits|leaps|wags|smiles|turns|blinks|squeaks)\b/
// O segundo bicho precisa ser o objeto, o destinatário ou um participante
// localizado na cena. Não aceitar "of a ..." como ligação genérica de imagem.
const direta = /^(?:chases?|follows?|helps?|guides?|hugs?|nudges?|faces?|rides?|pulls?|pushes?|shelters?|lifts?|taps?|watches|watch|carries|carry|races?|joins?|greets?|meets?|rescues?|feeds?|tickles?|touches?|holds?|catches|catch|kisses|protects?|leads?|visits?|comforts?|surprises?|wakes?|licks?|sniffs?|pets?|brushes?|approaches|saves?|cuddles?|teaches|invites?|passes?|gives?|offers?|hands?)$/
const relacao = /^(?:(?:looks?|waves?|barks?|smiles?|points?) at|(?:listens?|talks?|speaks?|sings?) to|(?:plays?|runs?|walks?|sits?|dances?|swims?|jumps?|lands?|stands?|flies|hops?|hides?|sleeps?|skates?) (?:with|beside|near|behind|alongside|towards?|next to|over|around|in front of)|(?:offers?|gives?|hands?|brings?|passes?|tosses|throws?|rolls?|drops?|shares?|shows?|sends?|kicks?|blows?|holds?|carries|slides?|pushes?) (?:[a-z-]+ ){1,6}(?:to|for|towards?|beside|with|near|at)|(?:dries|washes|brushes|cleans|holds) (?:the )?(?:wings|paws|tail|ears|fur|beak) of)$/
function emCena(acao: string, elenco: readonly FichaLida2612[]) {
  const texto = acao.replace(/[.!?]$/, '').trim()
  if (!/^[a-zA-Z0-9 -]+$/.test(texto) || texto.length > 400) return null
  const palavras = texto.split(/\s+/)
  const pares: { inicio: number; fim: number; nome: string; n: number }[] = []
  for (let i = 0; i < palavras.length; i++) {
    if (!artigo.test(palavras[i])) continue
    let j = i + 1
    while (atributo.test(palavras[j])) j++
    const n = qtd[palavras[i].toLowerCase()] ?? 1
    const nome = animal(palavras[j] ?? '', n)
    if (nome) pares.push({ inicio: i, fim: j + 1, nome, n })
  }
  if (pares.length !== 2) return null
  const [a, b] = pares
  if (a.inicio !== 0 || a.nome === b.nome || a.n + b.n > 6) return null
  const meio = palavras.slice(a.fim, b.inicio).join(' ').replace(/^on the (?:left|right) /, '').replace(/^[a-z]+ly /, '')
  const fim = palavras.slice(b.fim).join(' ')
  const verbo = (n: number, t: string) => (n > 1 ? conjunta : individual).test(t)
  const juntos = meio === 'and' && conjunta.test(fim)
  const separados = / (?:while|and|as)$/.test(meio) && verbo(a.n, meio) && verbo(b.n, fim)
  const objeto = (direta.test(meio) || relacao.test(meio)) &&
    (!fim || /^(?:in|at|on|beside|by|through|across|over|under|with|from|near|to|into|around|along|down|up|outside|inside|home|away|back|out|off|towards?|behind|past|forward|jump|cross|climb|fly|swim|run|escape)\b/.test(fim))
  if (!juntos && !separados && !objeto) return null
  // Uma espécie adicional, pessoa ou representação torna a pista ambígua.
  if (/\b(?:screen|tv|poster|canvas|mural|painting|picture|photo|video|film|mirror|drawing|print|portrait|statue|reflection|image|toy|costume|mask|puppet|figurine|sticker|sign|logo|cartoon|book|game|shadow|without|not|no)\b/i.test(texto)) return null
  const especies = pares.flatMap(p => Array<string>(p.n).fill(p.nome))
  if (lista(texto, elenco).some(s => !especies.includes(s))) return null
  return especies
}

export function abertura2912(o: { casa: boolean; comoCliente: boolean; pedido: unknown; protegido: boolean; visual: string; elenco: readonly FichaLida2612[] }, modo: Modo = DOIS_BICHOS_2912) {
  if (o.protegido || modo === 'off' || (modo === 'casa' && (!o.casa || (o.comoCliente && o.pedido !== true && o.pedido !== 'todas'))) || (o.casa && o.pedido === false)) return null
  const acao = o.visual.replace(REFORCO, '').trim()
  if (/\b(?:turns? into|transforms? into|hybrid|half[- ]\w+ half|dressed as|disguised as|in a (?:dog|cat) costume)\b/i.test(acao)) return null
  const especies = emCena(acao, o.elenco)
  if (!especies) return null
  return { especies, acao }
}
type Abertura = NonNullable<ReturnType<typeof abertura2912>>
const corpo: Record<string, string> = {
  cat: 'short feline muzzle, triangular ears, natural feline coat (ginger if unspecified)', dog: 'projecting canine muzzle, broad nose, canine ears, natural dog coat (tan if unspecified)',
  fox: 'narrow muzzle, bushy tail, natural fox coat (russet if unspecified)', rabbit: 'long ears, small nose, natural rabbit coat (gray if unspecified)',
  robot: 'mechanical joints and metal casing', bird: 'beak, wings and natural plumage (brown if unspecified)',
}
function semTrocarParceiro(plano: string) {
  return plano.replace(/The only person in this shot is the same main character \([^]*?\); any other person described below is replaced by this same character\.\s*/g, '')
    .replace(/The same main character appears in this scene, consistent design:/g, 'Character design:')
}

export function pintar2912(a: Abertura, plano: string) {
  const posicoes = a.especies.length === 2 ? ['left', 'right'] : a.especies.length === 3 ? ['left', 'center', 'right'] : a.especies.map((_, i) => 'position ' + (i + 1) + ' from left')
  // Um lado ou uma cor especificados não disputam a atenção com um padrão nosso.
  const lado = /\b(?:left|right|esquerda|direita|gauche|droite|links|rechts|izquierda|derecha)\b/i.test(a.acao)
  const cores = /\b(?:white|black|gr[ae]y|tan|brown|silver|golden|orange|ginger|blue|red|pink|green|violet|purple|yellow|teal|striped|spotted)\b/i.test(a.acao)
  const mapa = a.especies.map((s, i) => {
    const partes = corpo[s] ?? 'natural ' + s + ' anatomy and colors'
    const posicao = lado ? 'as positioned in scene, character ' + (i + 1) : posicoes[i]
    return posicao + ' — one ' + s + ', ' + (cores ? partes.replace(/ \(\w+ if unspecified\)/, '') : partes)
  }).join('. ')
  // Só a instrução automática de substituir o coadjuvante e as cores inventadas da ficha infantil.
  const original = semTrocarParceiro(plano)
    .replace(/\b(?:bright green|sky blue|warm orange|soft purple|sunny yellow|teal) (?=[\w-]+ (?:with true [\w-]+ anatomy|— ))/gi, (cor, offset: number, texto: string) =>
      a.acao.toLowerCase().includes(texto.slice(offset).split(/ with true | — /)[0].toLowerCase()) ? cor : '')
  return 'Exactly ' + a.especies.length + ' separate characters. Unless specified otherwise in the scene, arrange them as follows. ' + mapa + '. Keep the specified colors and positions. Keep background colors off their bodies. Distinct heads and silhouettes, no duplicated or blended species. ' + original
}

// A presença vem da descrição da cena, nunca da ficha automática que a envolve.
// Quando a injeção cortou o plano, recuperar a versão inteira antes de corrigi-la.
export function semRepetir2912(a: Abertura, plano: string, visual?: string | null, inteiro?: string) {
  let repetiu = false
  const limpo = plano.replace(REFORCO, (t, frase: string) => {
    const pedidos = lista(frase, []).filter(s => a.especies.includes(s))
    if (new Set(pedidos).size < 2) return t
    repetiu = true
    return ''
  })
  if (!repetiu) return plano
  const original = inteiro ?? limpo
  if (lista((visual || original).replace(REFORCO, ''), []).some(s => a.especies.includes(s))) return original
  const par = a.especies.map((s, i) => (i ? 'the ' : 'The ') + s).join(' and ') + ' are in this shot.'
  return (par + ' ' + semTrocarParceiro(original)).trim()
}
