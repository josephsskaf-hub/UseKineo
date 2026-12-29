// DOIS-BICHOS-2912. O elenco do filme pode incluir quem só chega amanhã.
// A presença e a quantidade vêm da ação da abertura, sem cabeçalhos nem fichas.
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'
import { especieCanonica } from '@/lib/cinematic/seresFieis'
import { seresDaPalavra2612, type FichaLida2612 } from '@/lib/cinematic/figurasDaFoto2612'
import { comPrazo2812, ehPreta2812, textoDaEscolha2812, type CenaDaEscolha2812 } from '@/lib/cinematic/duasFotos2812'
import { DOIS_LEITORES_2712 } from '@/lib/cinematic/olhoDoConferente2712'
import { LEITORES_2712, olharPelaFal2712, RESERVA_USD_2712 } from '@/lib/cinematic/olhoDaFal2712'

type Modo = 'off' | 'casa' | 'public'
export const DOIS_BICHOS_2912: Modo = 'casa'
export const PRAZO_2912 = 6_000
export const SEEDREAM_USD_2912 = 0.0675 // app/api/images/generate/route.ts, uma imagem
const FLUX = 0.015, TETO = 0.15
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

export function abertura2912(o: { casa: boolean; comoCliente: boolean; pedido: unknown; protegido: boolean; visual: string; elenco: readonly FichaLida2612[] }, modo: Modo = DOIS_BICHOS_2912) {
  if (o.protegido || modo === 'off' || (modo === 'casa' && (!o.casa || (o.comoCliente && o.pedido !== true && o.pedido !== 'todas'))) || (o.casa && o.pedido === false)) return null
  const acao = o.visual.replace(REFORCO, '').trim()
  if (/\b(?:turns? into|transforms? into|hybrid|half[- ]\w+ half|dressed as|disguised as|in a (?:dog|cat) costume)\b/i.test(acao)) return null
  const especies = lista(acao, o.elenco)
  if (especies.includes('human') || new Set(especies).size < 2 || especies.length > 6) return null
  return { especies, acao }
}
type Abertura = NonNullable<ReturnType<typeof abertura2912>>
const corpo: Record<string, string> = {
  cat: 'short feline muzzle, triangular ears, natural feline coat (ginger if unspecified)', dog: 'projecting canine muzzle, broad nose, canine ears, natural dog coat (tan if unspecified)',
  fox: 'narrow muzzle, bushy tail, natural fox coat (russet if unspecified)', rabbit: 'long ears, small nose, natural rabbit coat (gray if unspecified)',
  robot: 'mechanical joints and metal casing', bird: 'beak, wings and natural plumage (brown if unspecified)',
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
  const original = plano.replace(/The only person in this shot is the same main character \([^]*?\); any other person described below is replaced by this same character\.\s*/g, '')
    .replace(/The same main character appears in this scene, consistent design:/g, 'Character design:')
    .replace(/\b(?:bright green|sky blue|warm orange|soft purple|sunny yellow|teal) (?=[\w-]+ (?:with true [\w-]+ anatomy|— ))/gi, (cor, offset: number, texto: string) =>
      a.acao.toLowerCase().includes(texto.slice(offset).split(/ with true | — /)[0].toLowerCase()) ? cor : '')
  return 'Exactly ' + a.especies.length + ' separate characters. Unless specified otherwise in the scene, arrange them as follows. ' + mapa + '. Keep the specified colors and positions. Keep background colors off their bodies. Distinct heads and silhouettes, no duplicated or blended species. ' + original
}

// A ação da pessoa fica intacta. Só sai a frase automática que traz o par de volta.
export function semRepetir2912(a: Abertura, plano: string) {
  return plano.replace(REFORCO, (t, frase: string) => assuntoDaDupla2912(a, frase) ? '' : t)
}

export function assuntoDaDupla2912(a: Abertura, frase: string) {
  const pedidos = lista(frase, []).filter(s => a.especies.includes(s))
  return new Set(pedidos).size >= 2
}

// Os leitores contam os indivíduos, inclusive repetidos. O código compara multiconjuntos.
// Não se usa o "better" para decidir se a espécie está correta.
const sistema = 'Count visible characters in each picture independently. Report the actual species of each, left to right, one lowercase English label per individual. Repeat labels for duplicates. Never infer missing characters from the text. Use cat for kitten, dog for puppy, rabbit for bunny. Use the supplied labels where applicable, "other" for a different species, "unknown" if uncertain. Then prefer the picture showing the requested action, objects and setting with fewer defects. Reply ONLY JSON with arrays of species "one" (picture 1), "two" (picture 2), and "better" ("1", "2" or "same").'
export function erros2912(esperados: string[], vistos: unknown): number | null {
  if (!Array.isArray(vistos) || vistos.some(x => typeof x !== 'string' || !/^[a-z_ -]+$/.test(x) || x === 'unknown')) return null
  const faltam = [...esperados]
  let sobram = 0
  for (const s of vistos) {
    const i = faltam.indexOf(especie(s) ?? s)
    if (i < 0) sobram++
    else faltam.splice(i, 1)
  }
  return faltam.length + sobram
}
export type Escolha2912 = {
  escolhida: 1 | 2 | 3
  como: 'especies' | 'terceira' | 'preta' | 'prazo' | 'sem_resposta'
  usd: number
  ms: number
  erros: (number | null)[][]
  tentou: boolean
}

export async function comparar2912(a: Abertura, cena: CenaDaEscolha2812, fotos: [string, string], inicio: number, tentar: (fim: number) => Promise<string | null>) {
  // Inclui a espera da segunda. Reserva tempo para o agendamento do timer no Windows.
  const fim = inicio + PRAZO_2912 - 250
  const resta = () => Math.max(0, fim - Date.now())
  const e: Escolha2912 = { escolhida: 1, como: 'prazo', usd: 0, ms: 0, erros: [], tentou: false }
  const fechar = (url = fotos[e.escolhida - 1]) => ({ url, e: { ...e, ms: Date.now() - inicio } })
  const texto = 'Expected in this shot: ' + a.especies.join(', ') + '.\n' + textoDaEscolha2812(cena)

  // Uma ordem por leitor. A mesma dupla confere a terceira contra a melhor das duas.
  const olhar = (par: [string, string]) => comPrazo2812(Promise.all(DOIS_LEITORES_2712.map(async (leitor, i) => {
    const r = await olharPelaFal2712({
      leitor, sistema, texto, imagem: par[i], referencias: [par[1 - i]],
      detalhe: 'high', pensa: LEITORES_2712[leitor].pensa, maxTokens: 180,
    }, { timeoutMs: Math.min(2400, resta()) })
    try {
      const j = JSON.parse(r.conteudo ?? '') as { one: unknown; two: unknown; better: unknown }
      const erros = [erros2912(a.especies, j.one), erros2912(a.especies, j.two)]
      const voto = j.better === '1' ? i : j.better === '2' ? 1 - i : null
      return { erros: i ? erros.reverse() : erros, voto, usd: r.usd }
    } catch { return { erros: [null, null], voto: null, usd: r.usd } }
  })), resta())

  const preta = await comPrazo2812(Promise.all(fotos.map(x => ehPreta2812(x))), Math.min(750, resta()))
  if (preta?.some(Boolean)) {
    e.como = 'preta'
    e.escolhida = preta[0] && !preta[1] ? 2 : 1
    return fechar()
  }
  if (!resta()) return fechar()
  const votos = await olhar(fotos)
  if (!votos) return fechar()
  e.usd = votos.reduce((total, v) => total + v.usd, 0)
  e.erros = votos.map(v => v.erros)
  const validos = votos.filter(v => !v.erros.includes(null))
  if (!validos.length) { e.como = 'sem_resposta'; return fechar() }
  e.como = 'especies'
  const soma = (i: number) => validos.reduce((n, v) => n + Number(v.erros[i]), 0)
  if (soma(1) < soma(0) || (soma(1) === soma(0) && validos.every(v => v.voto === 1))) e.escolhida = 2

  // Uma única nova imagem. Reservar as leituras antes de pedir, inclusive em timeout ambíguo.
  const reserva = DOIS_LEITORES_2712.length * RESERVA_USD_2712
  const custo = FLUX + Math.max(e.usd, reserva) + SEEDREAM_USD_2912 + reserva
  const ambasErradas = validos.length === 2 && validos.every(v => v.erros.every(n => Number(n) > 0))
  if (!ambasErradas || custo > TETO || resta() <= 800) return fechar()
  e.tentou = true
  e.usd += SEEDREAM_USD_2912
  const outra = await comPrazo2812(tentar(fim), resta())
  if (!outra || !resta()) return fechar()
  const revisao = await olhar([fotos[e.escolhida - 1], outra])
  if (!revisao) return fechar()
  e.usd += revisao.reduce((total, v) => total + v.usd, 0)
  if (!revisao.every(v => v.erros[1] === 0) || !resta()) return fechar()
  e.escolhida = 3
  e.como = 'terceira'
  return fechar(outra)
}
