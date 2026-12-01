// ═══ KINEO-ELENCO-CANONICO-0112 — a TRAVA DE ELENCO CANÔNICO ÚNICO (decisão do dono 01/12 18:49: "B: só construir") ═══════════════════
//
// Ciclo 1 do diretor Gemini (doc 13, 01/12) + banco: PERSONAGEM_TROCOU em 5 de 12 filmes com nota nas últimas 48 h, em nenhum com nota 7 ou
// mais. A causa é o NOSSO plano de elenco, nos 3 motores. Os três casos, lidos no banco (claim e cinematic_character_sheet):
//   F5 (Gemini Omni, generation 625707ac, 30/11): narração de UMA pessoa ("Meet the world's youngest millionaire… He bought…"). O elenco do
//      pedido tinha só "the millionaire" (origem 'autor'); o filme de 15 s (lib/filmes/filme15Elenco) leu "the young man" nos VISUAIS das
//      cenas e o pôs como 2º membro (origem 'deterministica'). Duas folhas, e o Gemini recebeu "<IMAGE_REF_0> is the millionaire and
//      <IMAGE_REF_1> is the young man": nos 3 últimos planos entrou o outro homem.
//   F4 (H3 Max Turbo, generation 50a39117, 29/11): "Kevin, a banana" saiu com a ficha "Kevin, la banane … clean-shaven" e tipo 'humano'
//      (banana não está na lista de espécies), e o chefe com a ficha "the pineapple boss, a man in their early thirties with messy brown
//      hair … brown leather jacket and dark jeans" — o homem de jaqueta e jeans que aparece aos 10 s.
//   F2 (Kling 4, generation 21fe3936, 30/11): pedido de maquete ("low-poly 3D diorama of one small city block", sem gente no texto); elenco
//      vazio, e cada plano sorteou uma pessoa (menino, mulher, gêmeos, figura encapuzada).
//
// A trava (pura, sem rede; a rota liga — app/api/generate-video-cinematic):
//   1. UMA FICHA POR PERSONAGEM (fundirSinonimos): com a narração no singular, o papel humano sem nome próprio que a narração não cita (só os
//      visuais) é o próprio protagonista — sai do elenco e vira apelido; nos planos, "a/the young man" passa a ser o protagonista.
//   2. DESCRITOR FÍSICO FIXO (descritorDaFicha / fichaComEspecie): espécie ou tipo + 2 a 3 traços, lidos das palavras do cliente
//      ("Kevin, a yellow 3D banana wearing a white shirt and blue tie"). Personagem que É fruta/objeto/bicho e entrou como 'humano' ganha
//      a espécie e perde as âncoras de gente (cabelo, barba, "a man in their thirties"). O descritor vai junto da 1ª menção em TODO plano
//      em que o personagem aparece, mesmo quando o plano só usa o nome.
//   3. SEM GENTE (pedidoSemGente / planoSemGente): pedido de maquete, diorama, objeto ou "sem pessoas", sem ninguém no elenco e sem gente no
//      texto → "No human characters" + a marca da casa (MARCA_SEM_GENTE_1411, que os leitores de presença já entendem) em todo plano.
// Interruptor ELENCO_CANONICO_0112: 'off' = a rota byte a byte a de antes. Guardião: scripts/test-elenco-canonico-0112.mjs (F2, F4 e F5 reais).
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ESPECIES_DA_FOLHA, PESSOAS_DA_FOLHA, MARCA_SEM_GENTE_1411 } from '@/lib/cinematic/folhaDePersonagem'
import { descricaoDoSerPersonificado } from '@/lib/cinematic/seresFieis' // KINEO-JUIZ-REFAZ-2810 — a forma da casa para personagem-comida/objeto

export const MARCA_ELENCO_CANONICO_0112 = 'KINEO-ELENCO-CANONICO-0112'
export const ELENCO_CANONICO_0112_VERSAO = 'elenco_canonico_0112_v1'
export const EVENTO_ELENCO_CANONICO_0112 = 'cinematic_cast_lock'
export type ModoElencoCanonico0112 = 'off' | 'public'
/** Dono 01/12 18:49 "B: só construir" — sem render de teste; o 1º cliente real é medido pela nota do revisor. Voltar: 'off'. */
export const ELENCO_CANONICO_0112: ModoElencoCanonico0112 = 'public'
export const elencoCanonicoLigado = (modo: ModoElencoCanonico0112 = ELENCO_CANONICO_0112): boolean => modo === 'public'

type Ficha = FichaDePersonagem
type Estilo = { look: string; lookPhrase?: string }

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const SEM_LETRA_ANTES = '(?<![\\p{L}\\p{N}])'
const SEM_LETRA_DEPOIS = '(?![\\p{L}\\p{N}])'
const palavra = (w: string, flags = 'iu') => new RegExp(`${SEM_LETRA_ANTES}${escapaRe(w)}${SEM_LETRA_DEPOIS}`, flags)
const semArtigo = (s: string) => limpa(s).replace(/^(?:the|a|an)\s+/i, '')

// ═══ 0. Os tipos de ser que NÃO são gente ═══════════════════════════════════════════════════════════════════════════════
/** Frutas, comidas e objetos que viram personagem de desenho (o caso F4). Bichos e criaturas: as listas da folha (ESPECIES_DA_FOLHA). */
const COISAS = 'banana|pineapple|strawberry|avocado|apple|orange|lemon|lime|grape|cherry|peach|pear|mango|watermelon|melon|kiwi|coconut|blueberry|raspberry|tomato|carrot|potato|broccoli|onion|cucumber|pumpkin|eggplant|mushroom|corn|egg|cookie|donut|doughnut|burger|pizza|taco|cupcake|muffin|croissant|sandwich|toast|cheese|sushi|dumpling|marshmallow|lollipop|teapot|mug|toaster|lamp|sock|pencil|crayon|smartphone|kettle|spoon|bottle|balloon|snowman|teddy bear|toy car|plush toy'
/** As palavras da casa em francês, espanhol e português que a ficha do autor copia ("Kevin, la banane"): sempre lidas como o inglês. */
const TRADUCAO: Record<string, string> = {
  banane: 'banana', 'plátano': 'banana', platano: 'banana', ananas: 'pineapple', 'piña': 'pineapple', pina: 'pineapple', abacaxi: 'pineapple',
  fraise: 'strawberry', fresa: 'strawberry', morango: 'strawberry', avocat: 'avocado', aguacate: 'avocado', abacate: 'avocado', pomme: 'apple',
  manzana: 'apple', 'maçã': 'apple', maca: 'apple', tomate: 'tomato', carotte: 'carrot', zanahoria: 'carrot', cenoura: 'carrot', citron: 'lemon',
  'limón': 'lemon', 'limão': 'lemon', 'pastèque': 'watermelon', 'sandía': 'watermelon', melancia: 'watermelon', champignon: 'mushroom', 'œuf': 'egg', huevo: 'egg', ovo: 'egg',
}
const ANIMAIS_LISTA = ESPECIES_DA_FOLHA.animais
const CRIATURAS_LISTA = ESPECIES_DA_FOLHA.criaturas
const TIPO_RE = new RegExp(`${SEM_LETRA_ANTES}(${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA}|${Object.keys(TRADUCAO).map(escapaRe).join('|')})(?:s|es)?${SEM_LETRA_DEPOIS}`, 'iu')
const PESSOA_RE = new RegExp(`${SEM_LETRA_ANTES}(?:${PESSOAS_DA_FOLHA}|person|people|lady|gentleman|guy|millionaire|billionaire|worker|employee|colleague|boss|ceo|buyer|seller|customer|owner|founder|entrepreneur|investor|trader|businessman|businesswoman|narrator)s?${SEM_LETRA_DEPOIS}`, 'iu')
const tipoEmIngles = (w: string): string => { const b = w.toLowerCase().replace(/(?:es|s)$/u, ''); return TRADUCAO[w.toLowerCase()] ?? TRADUCAO[b] ?? (new RegExp(`^(?:${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA})$`, 'iu').test(w) ? w.toLowerCase() : b) }
const tipoDoSer = (k: string): Ficha['tipo'] => (new RegExp(`^(?:${ANIMAIS_LISTA})$`, 'iu').test(k) ? 'animal' : 'criatura')
const ehCoisa = (k: string) => new RegExp(`^(?:${COISAS})$`, 'iu').test(k)

/** Traço físico que vale no descritor (cor, tamanho, material, acabamento). "angry", "suspicious" e "funny" não são aparência. */
const TRACO_RE = /^(?:yellow|red|green|blue|pink|purple|orange|brown|black|white|grey|gray|golden|silver|tan|cream|ginger|spotted|striped|ripe|shiny|fluffy|furry|round|tall|short|tiny|small|little|big|large|giant|huge|chubby|plump|skinny|wooden|metal|glass|clay|plush|knitted|3d|old|young|baby|bearded)$/i
/** O pedido fala em personagem-fruta/objeto ("anthropomorphic fruit characters", "talking teapot")? */
const PERSONIFICADO_RE = /\b(?:anthropomorphic|personified|talking|living|walking)\s+(?:[a-z-]+\s+){0,2}?(?:fruits?|foods?|vegetables?|objects?|toys?|characters?|[a-z]+)\b|\b(?:fruit|food|vegetable|object|toy)\s+characters?\b/i
const filmeDesenhado = (s: Estilo | null | undefined) => !!s && s.look !== 'photoreal' && s.look !== 'noir'
const tracos3d = (s: Estilo | null | undefined) => !!s && (s.look === 'animated3d' || /\b3D\b/.test(String(s.lookPhrase ?? '')))

const nomeProprio = (f: Pick<Ficha, 'nome'>) => /^\p{Lu}/u.test(semArtigo(f.nome)) && !/^(?:the|a|an)\s/i.test(limpa(f.nome))

// ═══ 1. A espécie de quem não é gente ══════════════════════════════════════════════════════════════════════════════════
export interface EspecieDoPersonagem { especie: string; tracos: string[]; roupa: string | null; fonte: 'nome' | 'ficha' | 'pedido' }
const ADJS = "((?:[\\p{L}0-9'-]+[\\s,]+){0,3}?)"
/** As frases do pedido em que o personagem é dito: "Kevin the banana", "Kevin, a yellow banana", "a yellow banana office worker named Kevin",
 *  "Kevin is a …", "His boss is an angry pineapple". Devolve a espécie (inglês), os traços físicos e a roupa (até 8 palavras). */
function especieNoPedido(f: Ficha, texto: string): { especie: string; tracos: string[]; roupa: string | null } | null {
  const alvo = nomeProprio(f) ? escapaRe(semArtigo(f.nome)) : escapaRe(String(f.nucleo || semArtigo(f.nome)))
  const T = `(${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA}|${Object.keys(TRADUCAO).map(escapaRe).join('|')})`
  const padroes = [
    new RegExp(`${SEM_LETRA_ANTES}${alvo}\\s*,?\\s+(?:the|a|an|la|le|el|o)\\s+${ADJS}${T}(?:s)?${SEM_LETRA_DEPOIS}(?!\\s+(?:seller|vendor|farmer|picker|grower|merchant|man|woman|boy|girl|lover|eater|shop|stand|farm|tree|field|plantation|company|juice|bread|cake|pie|split))`, 'iu'),
    new RegExp(`${SEM_LETRA_ANTES}(?:a|an|the)\\s+${ADJS}${T}(?:\\s+[\\p{L}-]+){0,3}?\\s+(?:named|called)\\s+${alvo}${SEM_LETRA_DEPOIS}`, 'iu'),
    new RegExp(`${SEM_LETRA_ANTES}${alvo}\\s+(?:is|was|as)\\s+(?:a|an|the)\\s+${ADJS}${T}${SEM_LETRA_DEPOIS}`, 'iu'),
  ]
  // todas as frases que dizem o personagem ("Kevin la banane" no roteiro E "A yellow banana … named Kevin" no pedido): a espécie da 1ª, os traços de todas
  let especie: string | null = null
  const tracos: string[] = []
  for (const re of padroes) {
    for (const m of texto.matchAll(new RegExp(re.source, 'giu'))) {
      const k = tipoEmIngles(m[2])
      if (especie && k !== especie) continue
      especie = k
      for (const w of m[1].split(/[\s,]+/)) if (TRACO_RE.test(w)) { const t = /^3d$/i.test(w) ? '3D' : w.toLowerCase(); if (!tracos.includes(t)) tracos.push(t) }
    }
  }
  return especie ? { especie, tracos, roupa: roupaNoPedido(f, especie, texto) } : null
}
/** A roupa dita no pedido: "Kevin wears a white shirt and blue tie", "an angry pineapple wearing a black suit". Só até o fim da frase/vírgula. */
function roupaNoPedido(f: Ficha, especie: string | null, texto: string): string | null {
  const alvos = [nomeProprio(f) ? semArtigo(f.nome) : null, especie].filter((x): x is string => !!x)
  for (const a of alvos) {
    const m = new RegExp(`${SEM_LETRA_ANTES}${escapaRe(a)}(?:\\s+[\\p{L}-]+){0,4}?\\s+(?:wears|is wearing|wearing|dressed in|in)\\s+((?:a|an|the)\\s+[^.;,\\n]{3,60}?)(?=[.;,\\n]|$)`, 'iu').exec(texto)
    if (m) { const r = limpa(m[1]).split(' ').slice(0, 8).join(' '); if (!PESSOA_RE.test(r)) return r }
  }
  return null
}

/**
 * A espécie do personagem que NÃO é gente, ou null. Fontes, em ordem: o nome ("the pineapple boss"), a ficha do autor ("Kevin, la banane"),
 * o pedido ("A yellow banana office worker named Kevin"). Fruta/comida/objeto só com o pedido de personagem-coisa ou num filme desenhado
 * ("the banana seller" num filme real é gente). Bicho/criatura do pedido vale sempre; no NOME, bicho antes de um papel de gente ("the fox
 * hunter") é gente.
 */
export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {
  const texto = limpa(textoDoPedido)
  const coisaPode = PERSONIFICADO_RE.test(texto) || filmeDesenhado(style)
  const aceita = (k: string, fonte: 'nome' | 'ficha' | 'pedido') => (ehCoisa(k) ? coisaPode : fonte !== 'nome' || !PESSOA_RE.test(semArtigo(f.nome)))
  // a) o nome: "the pineapple boss" (a coisa antes do papel), "the banana"
  const nomeM = TIPO_RE.exec(semArtigo(f.nome))
  const doPedido = especieNoPedido(f, texto)
  if (nomeM) {
    const k = tipoEmIngles(nomeM[1])
    if (aceita(k, 'nome')) return { especie: k, tracos: doPedido?.especie === k ? doPedido.tracos : [], roupa: doPedido?.especie === k ? doPedido.roupa : roupaNoPedido(f, k, texto), fonte: 'nome' }
  }
  // b) a ficha do autor, logo depois do nome (até 6 palavras, antes de with/wearing/holding): "Kevin, la banane, exactly as…"
  const primeiro = String(f.canonica ?? '').split(';')[0].replace(new RegExp(`^\\s*${escapaRe(limpa(f.nome))}\\s*,?\\s*`, 'iu'), '')
  const cabeca = primeiro.split(/,|\b(?:with|wearing|holding|exactly)\b/iu)[0].split(/\s+/).slice(0, 6).join(' ')
  const fichaM = TIPO_RE.exec(cabeca)
  if (fichaM) {
    const k = tipoEmIngles(fichaM[1])
    if (aceita(k, 'ficha')) return { especie: k, tracos: doPedido?.especie === k ? doPedido.tracos : [], roupa: doPedido?.especie === k ? doPedido.roupa : roupaNoPedido(f, k, texto), fonte: 'ficha' }
  }
  // c) o pedido do cliente
  if (doPedido && aceita(doPedido.especie, 'pedido')) return { ...doPedido, fonte: 'pedido' }
  return null
}

// ═══ 2. O descritor curto e fixo ═══════════════════════════════════════════════════════════════════════════════════════
const artigo = (s: string) => (/^[aeiou]/i.test(s) ? 'an' : 'a')
/** Gente: a cabeça da ficha ("a young man", "an elderly woman with curly grey hair"), no máximo 9 palavras. Sem cabeça clara: null. */
function cabecaHumana(f: Ficha): string | null {
  const primeiro = String(f.canonica ?? '').split(';')[0]
  const m = new RegExp(`${SEM_LETRA_ANTES}(an?)\\s+((?:[\\p{L}-]+\\s+){0,3}?)(${PESSOAS_DA_FOLHA}|person|lady|gentleman)${SEM_LETRA_DEPOIS}((?:\\s+with\\s+(?:[\\p{L}-]+\\s+){0,3}?hair)?)`, 'iu').exec(primeiro)
  if (!m) return null
  return limpa(`${m[1]} ${m[2]}${m[3]}${m[4] ?? ''}`).split(' ').slice(0, 9).join(' ')
}
/** Bicho/criatura já tipado: a cabeça da ficha com a espécie ("a golden retriever", "a small brown dog"). */
function cabecaDeBicho(f: Ficha): string | null {
  const primeiro = String(f.canonica ?? '').split(';')[0]
  const m = new RegExp(`${SEM_LETRA_ANTES}(an?)\\s+((?:[\\p{L}-]+\\s+){0,3}?)(${ANIMAIS_LISTA}|${CRIATURAS_LISTA}|retriever|collie|terrier|poodle|labrador|shepherd|husky|beagle|corgi|bulldog|spaniel)${SEM_LETRA_DEPOIS}`, 'iu').exec(primeiro)
  return m ? limpa(`${m[1]} ${m[2]}${m[3]}`) : null
}

/** O descritor: "Kevin, a yellow 3D banana wearing a white shirt and blue tie". Começa SEMPRE pelo nome da ficha. Sem nada seguro: null. */
export function descritorDaFicha(f: Ficha, textoDoPedido: string, style?: Estilo | null): string | null {
  const e = especieDoPersonagem(f, textoDoPedido, style)
  const nome = limpa(f.nome)
  if (e) {
    const tracos = [...new Set([...e.tracos.filter((t) => t !== '3D'), ...(tracos3d(style) && filmeDesenhado(style) ? ['3D'] : [])])].slice(0, 3)
    const nucleo = `${tracos.join(' ')}${tracos.length ? ' ' : ''}${e.especie}`
    return `${nome}, ${artigo(nucleo)} ${nucleo}${e.roupa ? ` wearing ${e.roupa.replace(/^wearing\s+/i, '')}` : ''}`
  }
  const cabeca = f.tipo === 'humano' ? cabecaHumana(f) : cabecaDeBicho(f)
  if (!cabeca) return null
  if (new RegExp(`^${escapaRe(nome)}\\b`, 'iu').test(cabeca)) return cabeca
  return `${nome}, ${cabeca}`
}

/** Âncora de gente que não serve a quem não é gente ("clean-shaven", cabelo, pele de rosto, idade em anos). */
const ANCORA_DE_GENTE_RE = /^(?:clean-shaven|facial hair:.*|.*\bhair\b.*|.*\bbeard\b.*|.*\bmoustache\b.*|.*\bmustache\b.*|.*\byears? old\b.*|(?:early|mid|late)[- ](?:twenties|thirties|forties|fifties|sixties).*|.*\bskin\b.*)$/i
/**
 * A ficha de quem É fruta/objeto/bicho e entrou como gente: o tipo vira 'criatura' (fruta/objeto) ou 'animal'; a descrição canônica passa a
 * começar pelo descritor e a dizer o corpo da espécie; as âncoras de gente saem; a linha de estilo e a de época ficam. Ficha que já é da
 * espécie certa, ou sem espécie segura: a MESMA ficha (idempotente).
 */
export function fichaComEspecie(f: Ficha, textoDoPedido: string, style?: Estilo | null): Ficha {
  if (f.tipo !== 'humano' || (f.origem as string) === 'mitica') return f
  const e = especieDoPersonagem(f, textoDoPedido, style)
  if (!e) return f
  const descritor = descritorDaFicha(f, textoDoPedido, style)
  if (!descritor) return f
  const partes = String(f.canonica ?? '').split(';').map(limpa).filter(Boolean)
  const ficam = partes.slice(1).flatMap((p) => {
    if (/^appearance anchors:/i.test(p)) {
      const itens = p.replace(/^appearance anchors:\s*/i, '').split(',').map(limpa).filter((x) => x && !ANCORA_DE_GENTE_RE.test(x))
      return itens.length ? [`appearance anchors: ${itens.join(', ')}`] : []
    }
    return /filmed in photorealistic|drawn in the film's own look|period look:|the same character design/i.test(p) ? [p] : []
  })
  const corpo = tipoDoSer(e.especie) === 'animal'
    ? `${descritor}, with true ${e.especie} anatomy`
    : `${descritor}; ${descricaoDoSerPersonificado(limpa(f.nome), e.especie).slice(limpa(f.nome).length + 2)}`
  return { ...f, tipo: tipoDoSer(e.especie), genero: null, canonica: [corpo, ...ficam].join('; ') }
}

// ═══ 3. Uma ficha por personagem ═══════════════════════════════════════════════════════════════════════════════════════
/** Narração com mais de uma pessoa: plural de gente, número, "both/together", ou ele E ela. Na dúvida (texto vazio), singular. */
const PLURAL_DE_GENTE_RE = /(?<![\p{L}])(?:they|them|their|theirs|themselves|both|together|each other|one another|two|three|couple|pair|duo|twins|brothers|sisters|friends|family|parents|team|crew|ellos|ellas|ambos|juntos|juntas|eles|elas|ils|elles|ensemble|deux|dos|dois)(?![\p{L}])/iu
const ELE_RE = /(?<![\p{L}])(?:he|him|his|himself)(?![\p{L}])/iu
const ELA_RE = /(?<![\p{L}])(?:she|her|hers|herself)(?![\p{L}])/iu
const PALAVRAS_SO_DE_IDADE = /^(?:young|old|little|elderly|teenage|middle-aged|adult|small|tall|lonely|lone|mysterious|shadowy|another|same)$/i
const citaNaNarracao = (f: Ficha, narr: string): boolean => {
  const ws = [...semArtigo(f.nome).split(/\s+/), String(f.nucleo ?? '')].map((w) => w.toLowerCase()).filter((w) => w.length >= 2 && !PALAVRAS_SO_DE_IDADE.test(w))
  return ws.some((w) => palavra(w).test(narr))
}
export interface Apelido { de: string; para: string; /** a canônica da ficha fundida: a cláusula dela sai dos planos já escritos */ canonica?: string }
/**
 * A narração tem UMA pessoa e o elenco tem duas fichas humanas: a ficha sem nome próprio que a narração NÃO cita (só os visuais a
 * escreveram: "the young man" ao lado de "the millionaire") é o protagonista. Sai do elenco e vira apelido. Nunca funde: nome próprio,
 * quem a narração cita, gênero diferente, narração com plural de gente ou com ele E ela, ou outra pessoa citada na narração.
 */
export function fundirSinonimos(elenco: ReadonlyArray<Ficha>, narracao: string | null | undefined): { elenco: Ficha[]; apelidos: Apelido[] } {
  const lista = elenco.map((f) => ({ ...f }))
  const narr = limpa(narracao)
  const prot = lista.find((f) => f.protagonista) ?? lista[0]
  if (!narr || !prot || prot.tipo !== 'humano' || lista.length < 2) return { elenco: lista, apelidos: [] }
  if (PLURAL_DE_GENTE_RE.test(narr) || (ELE_RE.test(narr) && ELA_RE.test(narr))) return { elenco: lista, apelidos: [] }
  const doProt = new Set([...semArtigo(prot.nome).toLowerCase().split(/\s+/), String(prot.nucleo ?? '').toLowerCase()])
  const outrasPessoas = [...narr.matchAll(new RegExp(PESSOA_RE.source, 'giu'))].map((m) => m[0].toLowerCase().replace(/s$/u, '')).filter((w) => !doProt.has(w) && !doProt.has(`${w}s`))
  if (outrasPessoas.length > 0) return { elenco: lista, apelidos: [] }
  const apelidos: Apelido[] = []
  const fica = lista.filter((f) => {
    if (f === prot || f.tipo !== 'humano' || nomeProprio(f) || citaNaNarracao(f, narr)) return true
    if (prot.genero && f.genero && prot.genero !== f.genero) return true
    apelidos.push({ de: limpa(f.nome), para: limpa(prot.nome), canonica: String(f.canonica ?? '') })
    return false
  })
  return { elenco: fica.map((f) => ({ ...f, protagonista: f === prot })), apelidos }
}

// ═══ 4. O elenco inteiro ══════════════════════════════════════════════════════════════════════════════════════════════
export interface DescritorDoElenco { nome: string; nucleo: string; descritor: string }
export interface ElencoCanonico {
  elenco: Ficha[]
  apelidos: Apelido[]
  descritores: DescritorDoElenco[]
  /** [canônica antiga, canônica nova] das fichas que mudaram (para trocar nos prompts já escritos). */
  trocas: Array<[string, string]>
  relato: { versao: typeof ELENCO_CANONICO_0112_VERSAO; fundidos: number; especies: string[]; descritores: number }
}
/** A trava inteira sobre o elenco: funde sinônimos (com a narração), põe a espécie em quem não é gente e calcula o descritor de cada um. */
export function travarElencoCanonico(elenco: ReadonlyArray<Ficha>, args: { textoDoPedido: string; narracao?: string | null; style?: Estilo | null }): ElencoCanonico {
  const fundido = fundirSinonimos(elenco, args.narracao ?? null)
  const trocas: Array<[string, string]> = []
  const especies: string[] = []
  const novo = fundido.elenco.map((f) => {
    const g = fichaComEspecie(f, args.textoDoPedido, args.style)
    if (g.canonica !== f.canonica) { trocas.push([f.canonica, g.canonica]); const e = especieDoPersonagem(f, args.textoDoPedido, args.style); if (e) especies.push(e.especie) }
    return g
  })
  const descritores = novo.flatMap((f): DescritorDoElenco[] => {
    const d = f.tipo === 'humano' ? descritorDaFicha(f, args.textoDoPedido, args.style) : descritorDaFicha(f, args.textoDoPedido, args.style) ?? String(f.canonica ?? '').split(';')[0].split(/, with\b/)[0]
    return d && d.length > limpa(f.nome).length + 2 ? [{ nome: limpa(f.nome), nucleo: limpa(f.nucleo), descritor: d }] : []
  })
  return { elenco: novo, apelidos: fundido.apelidos, descritores, trocas, relato: { versao: ELENCO_CANONICO_0112_VERSAO, fundidos: fundido.apelidos.length, especies, descritores: descritores.length } }
}

// ═══ 5. Os planos ═════════════════════════════════════════════════════════════════════════════════════════════════════
/** Até 2 adjetivos entre o artigo e o papel ("A confident young man"); nunca palavra de ligação ("the city and young man" não casa). */
const ADJ_DO_APELIDO = '(?:(?!(?:and|or|of|with|in|on|at|to|from|by|for|as|is|was|his|her|their|its)\\s)\\p{Ll}[\\p{Ll}-]*\\s+){0,2}?'
/** "a young man adjusts…" → "the millionaire adjusts…" (o apelido fundido vira o protagonista no texto do plano). */
export function trocarApelidosNoPlano(plano: string, apelidos: ReadonlyArray<Apelido>): string {
  let out = String(plano ?? '')
  for (const a of apelidos) {
    const nucleo = semArtigo(a.de)
    if (!nucleo) continue
    if (a.canonica) out = out.split(` The same main character appears in this scene, consistent design: ${a.canonica}.`).join('').split(a.canonica).join(a.para) // CLAUSULA_FICHA da ficha fundida
    // "a young man", "A confident young man", "the same young man" → o protagonista (até 2 adjetivos entre o artigo e o papel)
    out = out.replace(new RegExp(`${SEM_LETRA_ANTES}(?:a|an|the|this|that)\\s+${ADJ_DO_APELIDO}${escapaRe(nucleo)}${SEM_LETRA_DEPOIS}`, 'gu'), () => a.para)
    out = out.replace(new RegExp(`${SEM_LETRA_ANTES}(?:A|An|The|This|That)\\s+${ADJ_DO_APELIDO}${escapaRe(nucleo)}${SEM_LETRA_DEPOIS}`, 'gu'), () => a.para.replace(/^\p{Ll}/u, (c) => c.toUpperCase()))
  }
  return out
}

/** A 1ª menção de cada personagem no plano ganha o descritor ("Kevin" → "Kevin, a yellow 3D banana …,"). Já ancorado (descritor no plano,
 *  aposto logo depois do nome ou a espécie colada) = igual. O plano que não cita o personagem não muda (a cláusula da ficha já vai nele). */
export function descritorNoPlano(plano: string, descritores: ReadonlyArray<DescritorDoElenco>): string {
  let out = String(plano ?? '')
  for (const d of descritores) {
    const resto = d.descritor.slice(d.nome.length) // ", a yellow 3D banana …"
    if (!resto.startsWith(', ')) continue
    const ehProprio = /^\p{Lu}/u.test(semArtigo(d.nome)) && !/^(?:the|a|an)\s/i.test(d.nome)
    const alvo = ehProprio ? escapaRe(d.nome) : `(?:the|a|an)\\s+${escapaRe(semArtigo(d.nome))}`
    const re = new RegExp(`${SEM_LETRA_ANTES}${alvo}${SEM_LETRA_DEPOIS}(?!['’]s)`, ehProprio ? 'gu' : 'giu')
    // a 1ª menção NUA (a cláusula da ficha, que já começa pelo descritor, não conta: no F4 ela estava lá e a ação dizia só "Kevin")
    const m = [...out.matchAll(re)].find((x) => !out.slice((x.index ?? 0) + x[0].length).startsWith(resto))
    if (!m || m.index === undefined) continue
    const fim = m.index + m[0].length
    const depois = out.slice(fim, fim + 40)
    const especie = /([\p{L}-]+)(?: wearing .*)?$/u.exec(resto)?.[1] ?? ''
    if (/^\s*,\s*(?:a|an|the)\s/iu.test(depois)) continue // aposto do próprio plano ("Kevin, the office banana, …")
    // "Kevin the banana" / "Kevin la banane": a espécie colada vira o descritor inteiro (os mesmos traços em todo plano)
    const colada = especie ? new RegExp(`^\\s+(?:the|la|le|el|o|a)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${escapaRe(especie)}|${Object.entries(TRADUCAO).filter(([, v]) => v === especie).map(([k]) => escapaRe(k)).join('|') || '(?!)'})(?![\\p{L}])`, 'iu').exec(depois) : null
    if (colada) { const cauda = out.slice(fim + colada[0].length); out = `${out.slice(0, fim)}${resto}${/^\s*[,.;:)!?]/.test(cauda) || !cauda.trim() ? '' : ','}${cauda}`; continue }
    const virgula = /^[\s]*[,.;:)]/.test(depois) ? '' : ','
    out = `${out.slice(0, m.index + m[0].length)}${resto}${virgula}${out.slice(m.index + m[0].length)}`
  }
  return out
}

// ═══ 6. Pedido sem gente ═════════════════════════════════════════════════════════════════════════════════════════════
/** Maquete, diorama, objeto, ou "sem pessoas" dito pelo cliente. */
const MAQUETE_RE = /\b(?:dioramas?|miniatures?|maquettes?|maquetas?|maquetes?|scale models?|architectural (?:models?|renders?|visuali[sz]ations?)|isometric|low[- ]poly|floor ?plans?|blueprints?|tilt[- ]shift|3d model of|product (?:shot|render|close-?up)s?)\b/i
const SEM_PESSOAS_DITO_RE = /\b(?:no (?:people|humans?|persons?|characters|human characters|faces)|without (?:any )?(?:people|humans?|characters)|sin (?:personas|gente|personajes)|sem (?:pessoas|gente|personagens)|sans (?:personnages?|personne))\b/i
/** Frases que falam da VOZ, da música ou da legenda: o "adult male narrator" não é gente em cena. */
const FRASE_DE_VOZ_RE = /\b(?:narrat(?:or|ion|e)|voice(?:-?over)?|voz|narrador|narradora|narração|narración|locutor|music|música|soundtrack|subtitles?|captions?|accent|sotaque|acento)\b/i
/** Gente escrita no pedido (fora das frases de voz). */
const GENTE_NO_PEDIDO_RE = new RegExp(`${PESSOA_RE.source}|(?<![\\p{L}])(?:he|she|his|her|him|they|them|hombre|mujer|niño|niña|homem|mulher|menino|menina|pessoa|persona|personne|homme|femme)(?![\\p{L}])`, 'iu')
/**
 * O filme não tem gente: o pedido é maquete/diorama/objeto (ou diz "sem pessoas"), o elenco está vazio e o pedido não escreve ninguém (as
 * frases de narrador, voz e música não contam). Na dúvida, false (o plano fica como está).
 */
export function pedidoSemGente(textoDoPedido: string, elenco: ReadonlyArray<Pick<Ficha, 'tipo'>>): boolean {
  if (elenco.length > 0) return false
  const frases = String(textoDoPedido ?? '').split(/(?<=[.!?\n])\s+|\n+/u).map(limpa).filter(Boolean).filter((s) => !FRASE_DE_VOZ_RE.test(s))
  const texto = frases.join(' ')
  if (!MAQUETE_RE.test(texto) && !SEM_PESSOAS_DITO_RE.test(texto)) return false
  const semNegada = texto.replace(new RegExp(SEM_PESSOAS_DITO_RE.source, 'giu'), ' ')
  // "slightly taller than its neighbors" (os prédios do F2): gente de coisa ("its …") não é gente
  return ![...semNegada.matchAll(new RegExp(GENTE_NO_PEDIDO_RE.source, 'giu'))].some((m) => !/(?<![\p{L}])its\s+$/iu.test(semNegada.slice(Math.max(0, (m.index ?? 0) - 8), m.index ?? 0)))
}
export const FRASE_SEM_GENTE_0112 = 'No human characters: only the places, buildings and objects of the scene.'
/** A origem da gente que a rota põe em plano sem ficha ("The main person, if one is shown in this shot, is Spanish…"): sem gente, sai. */
const ORIGEM_DA_PESSOA_RE = /The main person, if one is shown in this shot, is [^.]*\.\s*/g
/** O plano sem gente: a frase positiva na frente, a marca da casa no fim, sem a frase de origem de pessoa. Idempotente. Com teto (Kling 4: 512),
 *  o corpo é cortado no fim, nunca a frase. */
export function planoSemGente(plano: string, max?: number): string {
  let out = String(plano ?? '')
  if (out.includes(FRASE_SEM_GENTE_0112)) return out
  out = out.replace(ORIGEM_DA_PESSOA_RE, '')
  out = `${FRASE_SEM_GENTE_0112} ${out.trim()}`
  if (!out.includes(MARCA_SEM_GENTE_1411)) out = `${out.replace(/\s+$/, '')} ${MARCA_SEM_GENTE_1411}`
  if (typeof max === 'number' && max > 0 && Array.from(out).length > max) {
    const cabe = max - MARCA_SEM_GENTE_1411.length - 1
    const corpo = Array.from(out.replace(` ${MARCA_SEM_GENTE_1411}`, '')).slice(0, cabe).join('').replace(/\s+\S*$/, '')
    out = `${corpo} ${MARCA_SEM_GENTE_1411}`
  }
  return out
}

/** A passada final num plano: apelidos → protagonista, descritor na 1ª menção, e (sem gente) a frase. Com teto, o descritor só entra se couber. */
export function planoComElencoCanonico(plano: string, args: { apelidos?: ReadonlyArray<Apelido>; descritores?: ReadonlyArray<DescritorDoElenco>; semGente?: boolean; max?: number }): string {
  const antes = String(plano ?? '')
  let out = trocarApelidosNoPlano(antes, args.apelidos ?? [])
  const comDescritor = descritorNoPlano(out, args.descritores ?? [])
  if (typeof args.max !== 'number' || Array.from(comDescritor).length <= args.max) out = comDescritor
  if (args.semGente) out = planoSemGente(out, args.max)
  return out
}
