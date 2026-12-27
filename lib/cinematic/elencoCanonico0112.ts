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
import { elencoSemContradicao2412, type MotivoDaFicha2412 } from '@/lib/cinematic/fichaSemContradicao2412' // KINEO-FICHA-SEM-CONTRADICAO-2412
import { especieDoBichoNaIdeia, bichoNovo0212, temEspecieNaFrase0212, SEM_PREPOSICAO_0212 } from '@/lib/cinematic/especieDoBicho0212' // KINEO-ESPECIE-DO-BICHO-0212 — a espécie que a ideia diz do nome (peixe, tubarão, raça, PT/ES), quando as listas da casa não a têm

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
/** [revisor 01/12, bloqueio 2] criatura de corpo de GENTE (bruxa, mago, gigante, anjo, elfo, anão, vampiro, gênio, fada, sereia, lobisomem, troll, gnomo,
 *  goblin, zumbi, demônio, fantasma) segue gente: só entram as de corpo não humano (dragão, robô, dinossauro, unicórnio, monstro, alien…). */
const CORPO_DE_GENTE = new Set(['witch', 'wizard', 'giant', 'angel', 'elf', 'dwarf', 'vampire', 'genie', 'fairy', 'mermaid', 'werewolf', 'troll', 'gnome', 'goblin', 'zombie', 'demon', 'ghost'])
const CRIATURAS_LISTA = ESPECIES_DA_FOLHA.criaturas.split('|').filter((c) => !CORPO_DE_GENTE.has(c)).join('|')
const TRADUCAO_ALT = Object.keys(TRADUCAO).map(escapaRe).join('|')
const TIPO_RE = new RegExp(`${SEM_LETRA_ANTES}(${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA}|${TRADUCAO_ALT})(?:s|es)?${SEM_LETRA_DEPOIS}`, 'iu')
/** Gente: os papéis da folha + família, trabalho e indefinidos ("someone"). Usado para achar OUTRA pessoa na narração e gente no pedido. */
const PESSOA_RE = new RegExp(`${SEM_LETRA_ANTES}(?:${PESSOAS_DA_FOLHA}|person|people|lady|gentleman|guy|millionaire|billionaire|worker|employee|colleague|boss|ceo|buyer|seller|customer|owner|founder|entrepreneur|investor|trader|businessman|businesswoman|narrator|wife|husband|dad|mom|mum|grandpa|grandma|uncle|aunt|cousin|partner|boyfriend|girlfriend|suspect|victim|mentor|coach|lawyer|attorney|agent|manager|landlord|landlady|rival|assistant|mentee|therapist|someone|somebody|everyone|anyone|crowd|family|families|troops|passengers?|commuters?|tourists?|pedestrians?|residents?|inhabitants?|citizens?|audience|staff|soldiers?|shopkeeper|clerk|waiter|waitress|nurse)s?${SEM_LETRA_DEPOIS}`, 'iu')
export const PESSOA_AMPLA_0112_RE = PESSOA_RE // KINEO-UM-ROSTO-POR-PAPEL-1012 — a mesma lista larga de gente, lida pelo passe final (lib/cinematic/fichaSoOndeCita3011)
const tipoEmIngles = (w: string): string => { const b = w.toLowerCase().replace(/(?:es|s)$/u, ''); return TRADUCAO[w.toLowerCase()] ?? TRADUCAO[b] ?? (new RegExp(`^(?:${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA})$`, 'iu').test(w) ? w.toLowerCase() : b) }
const tipoDoSer = (k: string): Ficha['tipo'] => (new RegExp(`^(?:${ANIMAIS_LISTA})$`, 'iu').test(k) || bichoNovo0212(k) /* KINEO-ESPECIE-DO-BICHO-0212 — só as espécies novas (disjuntas das listas da casa): as de antes, byte a byte */ ? 'animal' : 'criatura')
const ehCoisa = (k: string) => new RegExp(`^(?:${COISAS})$`, 'iu').test(k)

/** Traço físico que vale no descritor (cor, tamanho, material, acabamento). "angry", "suspicious" e "funny" não são aparência. */
const TRACO_RE = /^(?:yellow|red|green|blue|pink|purple|orange|brown|black|white|grey|gray|golden|silver|tan|cream|ginger|spotted|striped|ripe|shiny|fluffy|furry|round|tall|short|tiny|small|little|big|large|giant|huge|chubby|plump|skinny|wooden|metal|glass|clay|plush|knitted|3d|old|young|baby|bearded)$/i
/** [revisor 01/12, bloqueio 2] personificação EXPLÍCITA no pedido ("anthropomorphic fruit characters", "talking teapot", "fruit characters"). Sem curinga:
 *  "living room", "walking tour" e filme desenhado sozinho não fazem de ninguém uma fruta. */
const PERSONIFICADO_RE = /\b(?:anthropomorphic|personified|talking)\s+(?:[a-z-]+\s+){0,2}?(?:fruits?|foods?|vegetables?|objects?|toys?|animals?|characters?|creatures?)\b|\b(?:fruit|food|vegetable|object|toy|animal)\s+characters?\b/i
const personificadoDoTipo = (texto: string, k: string) => PERSONIFICADO_RE.test(texto) || new RegExp(`\\b(?:anthropomorphic|personified|talking)\\s+(?:[\\p{L}-]+\\s+){0,2}?${escapaRe(k)}${SEM_LETRA_DEPOIS}`, 'iu').test(texto)
const filmeDesenhado = (s: Estilo | null | undefined) => !!s && s.look !== 'photoreal' && s.look !== 'noir'
const tracos3d = (s: Estilo | null | undefined) => !!s && (s.look === 'animated3d' || /\b3D\b/.test(String(s.lookPhrase ?? '')))

const nomeProprio = (f: Pick<Ficha, 'nome'>) => /^\p{Lu}/u.test(semArtigo(f.nome)) && !/^(?:the|a|an)\s/i.test(limpa(f.nome))

// ═══ 1. A espécie de quem não é gente ══════════════════════════════════════════════════════════════════════════════════
export interface EspecieDoPersonagem { especie: string; tracos: string[]; roupa: string | null; fonte: 'nome' | 'ficha' | 'pedido' }
const ADJS = "((?:[\\p{L}0-9'-]+[\\s,]+){0,3}?)"
/** [revisor 01/12, bloqueio 2] a espécie FECHA a frase: depois dela vem pontuação, fim, ou wearing/with/named/called/who/that/"in a". "Sam, a dog trainer",
 *  "Lucas, the dog's owner", "Kevin is a banana farmer", "Maria is a wolf in sheep's clothing" e "Ana is a cat person" não fecham: são gente. */
// [revisor 01/12, volta 2, item 3] "with" de metáfora ("a lion with a heart of gold", "a bear with a huge heart") não fecha: é gente
const FECHO = "(?=\\s*(?:[,.;:!?)\\n]|$)|\\s+(?:wearing|named|called|who|that|in\\s+(?:a|an|his|her|its))\\b|\\s+with\\s+(?!(?:a|an|the|his|her)?\\s*(?:[\\p{L}-]+\\s+){0,2}?(?:heart|soul|mind|spirit|attitude|temper|personality|passion|dream|courage|will|grit|nerves?)\\b))"
/** As frases do pedido em que o personagem é dito: "Kevin, a yellow banana", "Juno, a golden dog with…", "His boss is an angry pineapple wearing…" e, só
 *  com personificação explícita, "a yellow banana office worker named Kevin". A espécie da 1ª, os traços físicos de todas, a roupa (até 8 palavras). */
function especieNoPedido(f: Ficha, texto: string, personificado: boolean): { especie: string; tracos: string[]; roupa: string | null } | null {
  const alvo = nomeProprio(f) ? escapaRe(semArtigo(f.nome)) : escapaRe(String(f.nucleo || semArtigo(f.nome)))
  const T = `(${COISAS}|${ANIMAIS_LISTA}|${CRIATURAS_LISTA}|${TRADUCAO_ALT})`
  const padroes = [
    // KINEO-ESPECIE-DO-BICHO-0212 volta 1 [revisão Gemini 02/12: BLOQUEIA 2] — nome depois de preposição não é sujeito do aposto ("Beside Anna, a stray dog… barked")
    new RegExp(`${SEM_PREPOSICAO_0212}${SEM_LETRA_ANTES}${alvo}\\s*,?\\s+(?:the|a|an|la|le|el|o)\\s+${ADJS}${T}(?:s)?${FECHO}`, 'iu'),
    new RegExp(`${SEM_LETRA_ANTES}(?:a|an|the)\\s+${ADJS}${T}\\s+(?:named|called)\\s+${alvo}${SEM_LETRA_DEPOIS}`, 'iu'),
    new RegExp(`${SEM_LETRA_ANTES}${alvo}\\s+(?:is|was|as)\\s+(?:a|an|the)\\s+${ADJS}${T}${FECHO}`, 'iu'),
    ...(personificado ? [new RegExp(`${SEM_LETRA_ANTES}(?:a|an|the)\\s+${ADJS}${T}(?:\\s+[\\p{L}-]+){1,3}?\\s+(?:named|called)\\s+${alvo}${SEM_LETRA_DEPOIS}`, 'iu')] : []),
  ]
  // todas as frases que dizem o personagem: a espécie da 1ª, os traços de todas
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
 * A espécie do personagem que NÃO é gente, ou null. [revisor 01/12, bloqueio 2] Fontes, em ordem:
 *   a) o NOME de papel (nunca nome próprio: "Bear Grylls", "Peach", "Dino" e "Angel" ficam gente): a espécie como núcleo ("the banana", "the old dog");
 *      fruta/objeto ANTES de um papel ("the pineapple boss") só com personificação explícita no pedido; bicho antes de papel ("the dog walker") nunca;
 *   b) a cabeça da ficha logo depois do nome, terminando na espécie ("Kevin, la banane"; "Tom, the robot engineer" não);
 *   c) o pedido, com a espécie fechando a frase (especieNoPedido).
 * Fruta/comida/objeto vindo do pedido ou do nome só com personificação explícita; da ficha (o texto que já vai ao motor) vale.
 */
export function especieDoPersonagem(f: Ficha, textoDoPedido: string, style?: Estilo | null): EspecieDoPersonagem | null {
  const texto = limpa(textoDoPedido)
  const doPedidoDe = (k: string | null) => { const d = especieNoPedido(f, texto, k ? personificadoDoTipo(texto, k) : PERSONIFICADO_RE.test(texto)); return d && (!k || d.especie === k) ? d : null }
  const com = (k: string, fonte: EspecieDoPersonagem['fonte']): EspecieDoPersonagem => { const d = doPedidoDe(k); return { especie: k, tracos: d?.tracos ?? [], roupa: d?.roupa ?? roupaNoPedido(f, k, texto), fonte } }
  // a) o nome de papel
  if (!nomeProprio(f)) {
    const palavras = semArtigo(f.nome).split(/\s+/)
    const ultima = palavras[palavras.length - 1] ?? ''
    const nucleoM = new RegExp(`^${TIPO_RE.source}$`, 'iu').exec(ultima)
    // [revisor 01/12, volta 2, item 2] bicho como núcleo de expressão ("the black sheep", "the lone wolf", "the night owl"): só num filme desenhado ou com o
    // pedido dizendo o bicho como personagem; fruta/objeto, só com personificação explícita
    if (nucleoM) { const k = tipoEmIngles(nucleoM[1]); if (ehCoisa(k) ? personificadoDoTipo(texto, k) : (filmeDesenhado(style) || !!doPedidoDe(k))) return com(k, 'nome') }
    else {
      const modM = TIPO_RE.exec(palavras.slice(0, -1).join(' '))
      if (modM) { const k = tipoEmIngles(modM[1]); if (ehCoisa(k) && personificadoDoTipo(texto, k)) return com(k, 'nome') }
    }
  }
  // b) a cabeça da ficha, terminando na espécie
  const primeiro = String(f.canonica ?? '').split(';')[0].replace(new RegExp(`^\\s*${escapaRe(limpa(f.nome))}\\s*,?\\s*`, 'iu'), '')
  // [revisor 01/12, volta 2, bloqueio 1] a cabeça INTEIRA é "artigo + traços + espécie" ("la banane", "a small brown dog"); qualquer outra palavra ("a rugged
  // man riding a horse", "a small boy in a dinosaur costume", "a woman selling mangoes") = é gente com uma coisa por perto
  const cabeca = limpa(primeiro.split(/,|;|\b(?:with|wearing|holding|exactly)\b/iu)[0]).split(/\s+/).filter(Boolean)
  const fichaM = cabeca.length >= 1 && cabeca.length <= 5 && !PESSOA_RE.test(cabeca.join(' ')) && cabeca.slice(0, -1).every((w, i) => (i === 0 && /^(?:a|an|the|la|le|el|o|un|une|una|um|uma)$/i.test(w)) || TRACO_RE.test(w))
    ? new RegExp(`^${TIPO_RE.source}$`, 'iu').exec(cabeca[cabeca.length - 1]) : null
  if (fichaM) return com(tipoEmIngles(fichaM[1]), 'ficha')
  // c) o pedido
  const d = doPedidoDe(null)
  if (d && (!ehCoisa(d.especie) || personificadoDoTipo(texto, d.especie))) return { ...d, fonte: 'pedido' }
  // d) KINEO-ESPECIE-DO-BICHO-0212 — a ideia do cliente diz o que o personagem de NOME PRÓPRIO é, numa espécie fora das listas da casa ou numa forma que
  // o (c) não lê ("Flippy, a little adventurous fish" do T3 d87c98fd; "Max, a golden retriever"; "a shark named Bruce"; "Luna the owl watches"; "Flippy,
  // um peixinho"; "un pez llamado Flippy"). Só quando a…c não acharam nada; na dúvida, null (a ficha de hoje, byte a byte).
  // volta 1 [revisão Gemini 02/12: BLOQUEIA 2] — ficha que já diz GENTE ("Anna, a 28-year-old woman") nunca vira bicho por esta camada.
  const fichaDizGente0212 = f.tipo === 'humano' && (PESSOA_RE.test(primeiro) || /\b\d{1,3}[- ]?(?:year|yr)s?[- ]old\b/i.test(primeiro))
  if (nomeProprio(f) && !fichaDizGente0212) {
    const x = especieDoBichoNaIdeia(semArtigo(f.nome), texto)
    if (x && !ehCoisa(x.especie)) {
      const tracos = x.adjetivos.flatMap((w) => (TRACO_RE.test(w) ? [/^3d$/i.test(w) ? '3D' : w.toLowerCase()] : []))
      return { especie: x.especie, tracos: [...new Set(tracos)], roupa: roupaNoPedido(f, x.especie, texto), fonte: 'pedido' }
    }
  }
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
  if ((f.origem as string) === 'mitica') return f
  // KINEO-ESPECIE-DO-BICHO-0212 — bicho/criatura de NOME PRÓPRIO cuja ficha não diz espécie nenhuma ("Flippy, a small animal …": o leitor do elenco leu
  // o tipo sem a espécie, porque o roteiro só tem o nome) ganha a espécie NOVA que a ideia diz. Ficha do autor, ficha que já diz uma espécie, ou sem
  // espécie lida pela camada nova: a MESMA ficha (as fichas não humanas de antes ficam byte a byte).
  if (f.tipo !== 'humano') {
    const cabeca0212 = String(f.canonica ?? '').split(';')[0].replace(new RegExp(`^\\s*${escapaRe(limpa(f.nome))}\\s*,?`, 'iu'), '')
    if (f.origem === 'autor' || !nomeProprio(f) || TIPO_RE.test(cabeca0212) || temEspecieNaFrase0212(cabeca0212)) return f
    if (!especieDoBichoNaIdeia(semArtigo(f.nome), limpa(textoDoPedido))) return f
  }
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
/** Narração com mais de uma pessoa: plural de gente, número, "both/together", ou ele E ela. */
const PLURAL_DE_GENTE_RE = /(?<![\p{L}])(?:they|them|their|theirs|themselves|both|together|each other|one another|two|three|couple|pair|duo|twins|brothers|sisters|friends|family|parents|team|crew|we|us|our)(?![\p{L}])/iu
const ELE_RE = /(?<![\p{L}])(?:he|him|his|himself)(?![\p{L}])/iu
const ELA_RE = /(?<![\p{L}])(?:she|her|hers|herself)(?![\p{L}])/iu
/** [revisor 01/12, bloqueio 1] só o papel GENÉRICO que o escritor de cenas inventa é apelido; profissão, parentesco e papel com função ("the suspect",
 *  "the shopkeeper", "the father") são outra pessoa. */
const NUCLEO_GENERICO_RE = /^(?:man|woman|boy|girl|person|guy|lady|gentleman|kid|child|teen|teenager|youth|figure)$/i
/** [revisor 01/12, bloqueio 1] as guardas leem inglês: a fusão só roda com a narração em inglês (PT, ES e FR ficam com as fichas de hoje). */
const PALAVRA_EN_RE = /(?<![\p{L}])(?:the|and|he|she|his|her|is|was|of|to|in|with|at|by|it|this|that|today|just)(?![\p{L}])/giu
const PALAVRA_OUTRA_RE = /(?<![\p{L}])(?:de|que|el|los|las|um|uma|não|nao|y|es|une|les|est|et|il|elle|ele|ela|una|del|com|por|para|en|se|su|seu|sua|le|dans|pour|mais|pero|muy|muito)(?![\p{L}])/giu
export function narracaoEmIngles(narr: string): boolean {
  const en = (String(narr ?? '').match(PALAVRA_EN_RE) ?? []).length, outra = (String(narr ?? '').match(PALAVRA_OUTRA_RE) ?? []).length
  return en >= 3 && outra * 3 <= en
}
const PALAVRAS_SO_DE_IDADE = /^(?:young|old|little|elderly|teenage|middle-aged|adult|small|tall|lonely|lone|mysterious|shadowy|another|same)$/i
const citaNaNarracao = (f: Ficha, narr: string): boolean => {
  const ws = [...semArtigo(f.nome).split(/\s+/), String(f.nucleo ?? '')].map((w) => w.toLowerCase()).filter((w) => w.length >= 2 && !PALAVRAS_SO_DE_IDADE.test(w))
  return ws.some((w) => palavra(w).test(narr))
}
/** O visual cita o personagem pelo papel/nome (com até 2 adjetivos depois do artigo). */
const citaNoVisual = (f: Ficha, visual: string): boolean => {
  const n = semArtigo(f.nome)
  if (!n) return false
  return new RegExp(`${SEM_LETRA_ANTES}(?:(?:a|an|the|this|that)\\s+${ADJ_DO_APELIDO})?${escapaRe(n)}${SEM_LETRA_DEPOIS}`, 'iu').test(visual) || (!!f.nucleo && f.nucleo.toLowerCase() !== n.toLowerCase() && !NUCLEO_GENERICO_RE.test(f.nucleo) && palavra(f.nucleo).test(visual))
}
/** A faixa de idade que o texto diz: 'velho' (old, elderly, grey-haired…) ou 'jovem' (young, youngest, teen, kid…); as duas ou nenhuma = null. */
function idadeDe(t: string): 'velho' | 'jovem' | null {
  const v = /(?<![\p{L}])(?:old|older|elderly|aged|middle-aged|grey-haired|gray-haired|white-haired|senior|retired|grandfather|grandmother|grandpa|grandma)(?![\p{L}])/iu.test(t)
  const j = /(?<![\p{L}])(?:young|younger|youngest|teen|teenage|teenager|kid|child|boy|girl|youth|twenty-?\w*|twenties|adolescent)(?![\p{L}])/iu.test(t)
  return v === j ? null : v ? 'velho' : 'jovem'
}
export interface Apelido { de: string; para: string; /** a canônica da ficha fundida: a cláusula dela sai dos planos já escritos */ canonica?: string }
/**
 * A narração tem UMA pessoa e o elenco tem uma 2ª ficha humana que é só o papel genérico que o escritor de cenas pôs nos visuais ("the young man" ao lado
 * de "the millionaire"): ela é o protagonista, sai do elenco e vira apelido. [revisor 01/12, bloqueio 1] Só funde quando TUDO vale: narração em inglês;
 * ficha 'deterministica' com núcleo genérico (man/woman/boy/girl/person…), sem nome próprio e que a narração não cita; nenhum visual mostra os dois juntos;
 * a narração sem plural de gente, sem ele E ela, sem outra pessoa (pai, esposa, "someone"…); e o gênero do apelido bate com o pronome da narração.
 */
export function fundirSinonimos(elenco: ReadonlyArray<Ficha>, narracao: string | null | undefined, visuais: ReadonlyArray<string> = []): { elenco: Ficha[]; apelidos: Apelido[] } {
  const lista = elenco.map((f) => ({ ...f }))
  const narr = limpa(narracao)
  const prot = lista.find((f) => f.protagonista) ?? lista[0]
  const nada = { elenco: lista, apelidos: [] as Apelido[] }
  if (!narr || !prot || prot.tipo !== 'humano' || lista.length < 2 || !narracaoEmIngles(narr)) return nada
  const ele = ELE_RE.test(narr), ela = ELA_RE.test(narr)
  if (PLURAL_DE_GENTE_RE.test(narr) || (ele && ela)) return nada
  const doProt = new Set([...semArtigo(prot.nome).toLowerCase().split(/\s+/), String(prot.nucleo ?? '').toLowerCase()])
  const outrasPessoas = [...narr.matchAll(new RegExp(PESSOA_RE.source, 'giu'))].map((m) => m[0].toLowerCase().replace(/s$/u, '')).filter((w) => !doProt.has(w) && !doProt.has(`${w}s`))
  if (outrasPessoas.length > 0) return nada
  const apelidos: Apelido[] = []
  const fica = lista.filter((f) => {
    if (f === prot || f.tipo !== 'humano' || nomeProprio(f) || (f.origem as string) !== 'deterministica' || !NUCLEO_GENERICO_RE.test(String(f.nucleo ?? ''))) return true
    if (citaNaNarracao(f, narr) || visuais.some((v) => citaNoVisual(f, String(v ?? '')) && citaNoVisual(prot, String(v ?? '')))) return true
    if (prot.genero && f.genero && prot.genero !== f.genero) return true
    if ((f.genero === 'man' && !(ele && !ela)) || (f.genero === 'woman' && !(ela && !ele))) return true
    // [revisor 01/12, volta 2, item 4] idade que contradiz: "An elderly man smiles proudly" não é o "youngest millionaire"
    const idadeProt = idadeDe(`${prot.nome} ${String(prot.canonica ?? '').split(';')[0]} ${narr}`), idadeApelido = idadeDe(`${f.nome} ${String(f.canonica ?? '').split(';')[0]}`)
    if (idadeProt && idadeApelido && idadeProt !== idadeApelido) return true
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
  relato: { versao: typeof ELENCO_CANONICO_0112_VERSAO; fundidos: number; especies: string[]; descritores: number; /** KINEO-FICHA-SEM-CONTRADICAO-2412 — só os motivos, nunca texto do cliente */ contradicoes?: MotivoDaFicha2412[] }
}
/** A trava inteira sobre o elenco: funde sinônimos (com a narração e os visuais), põe a espécie em quem não é gente e calcula o descritor de quem NÃO é
 *  gente ([revisor 01/12, item 5] em gente o descritor só repetia o substantivo: "The woman, a woman, walks"; a ficha de gente já vai em todo plano). */
export function travarElencoCanonico(elenco: ReadonlyArray<Ficha>, args: { textoDoPedido: string; narracao?: string | null; visuais?: ReadonlyArray<string>; style?: Estilo | null; /** KINEO-FICHA-SEM-CONTRADICAO-2412 — ausente = byte a byte o de antes; os nomes são de quem não se mexe */ semContradicao?: { intocaveis: ReadonlyArray<string> } | null }): ElencoCanonico {
  const fundido = fundirSinonimos(elenco, args.narracao ?? null, args.visuais ?? [])
  const trocas: Array<[string, string]> = []
  const especies: string[] = []
  const convertidos = new Set<string>()
  const comEspecie = fundido.elenco.map((f) => {
    const g = fichaComEspecie(f, args.textoDoPedido, args.style)
    if (g.canonica !== f.canonica) { trocas.push([f.canonica, g.canonica]); convertidos.add(g.nome); const e = especieDoPersonagem(f, args.textoDoPedido, args.style); if (e) especies.push(e.especie) }
    // [revisor 01/12, volta 3] na rota o gancho 1 já converteu (antes do snapshot): no gancho 2 a ficha chega com a forma que fichaComEspecie escreve e
    // continua sendo "convertida" (senão o "Kevin freezes" do F4 ficava sem o descritor)
    else if (g.tipo !== 'humano') { const d = descritorDaFicha(g, args.textoDoPedido, args.style); if (d && (g.canonica.startsWith(`${d}; an anthropomorphic `) || g.canonica.startsWith(`${d}, with true `))) convertidos.add(g.nome) }
    return g
  })
  // KINEO-FICHA-SEM-CONTRADICAO-2412 — depois da espécie: quem continua gente tem idade, gênero, roupa e traço conferidos contra o pedido
  const conferido = args.semContradicao ? elencoSemContradicao2412(comEspecie, args.textoDoPedido, args.semContradicao.intocaveis) : null
  const novo = conferido ? conferido.elenco : comEspecie
  if (conferido) trocas.push(...conferido.trocas)
  // [revisor 01/12, volta 2, item 5] só quem a trava CONVERTEU (o "Kevin" que entrou como gente) ganha descritor nos planos: o bicho já tipado ("the dog")
  // ganhava "The dog, a dog, chases" e quebrava "Recurring characters…: the dog is a small brown dog"
  const descritores = novo.flatMap((f): DescritorDoElenco[] => {
    if (f.tipo === 'humano' || !convertidos.has(f.nome)) return []
    const d = descritorDaFicha(f, args.textoDoPedido, args.style)
    return d && d.length > limpa(f.nome).length + 2 ? [{ nome: limpa(f.nome), nucleo: limpa(f.nucleo), descritor: d }] : []
  })
  return { elenco: novo, apelidos: fundido.apelidos, descritores, trocas, relato: { versao: ELENCO_CANONICO_0112_VERSAO, fundidos: fundido.apelidos.length, especies, descritores: descritores.length, ...(conferido?.motivos.length ? { contradicoes: conferido.motivos } : {}) } }
}

// ═══ 5. Os planos ═════════════════════════════════════════════════════════════════════════════════════════════════════
/** [revisor 01/12, bloqueio 3] o texto das FICHAS no plano é intocável (a ficha do protagonista, a ordem "The only person in this shot…", a de outro
 *  personagem): trocarFichaNoPrompt e fichaSoOndeCita3011 casam por texto exato depois daqui. Apelido e descritor só mexem no resto (a ação). */
function foraDasFichas(plano: string, fichas: ReadonlyArray<string>, fn: (t: string) => string): string {
  const guardadas: string[] = []
  let t = String(plano ?? '')
  // a ficha inteira e a forma sem o nome na frente (a que o sceneStyle escreve: "the dog is a small brown dog …")
  const formas = fichas.flatMap((x) => { const c = String(x ?? ''); const semNome = /^[^,;]{1,40},\s+([\s\S]+)$/u.exec(c)?.[1] ?? ''; return [c, semNome] })
  for (const c of [...new Set(formas.filter((x) => x.length >= 8))].sort((a, b) => b.length - a.length)) {
    if (!t.includes(c)) continue
    t = t.split(c).join(`\u0000${guardadas.length}\u0000`)
    guardadas.push(c)
  }
  const feito = fn(t)
  return feito.replace(/\u0000(\d+)\u0000/g, (_m, i) => guardadas[Number(i)] ?? '')
}
/** Até 2 adjetivos entre o artigo e o papel ("A confident young man"); nunca palavra de ligação ("the city and young man" não casa). */
const ADJ_DO_APELIDO = '(?:(?!(?:and|or|of|with|in|on|at|to|from|by|for|as|is|was|his|her|their|its)\\s)\\p{Ll}[\\p{Ll}-]*\\s+){0,2}?'
/** "a young man adjusts…" → "the millionaire adjusts…" (o apelido fundido vira o protagonista no texto do plano); a cláusula da ficha fundida sai. */
export function trocarApelidosNoPlano(plano: string, apelidos: ReadonlyArray<Apelido>, fichas: ReadonlyArray<string> = []): string {
  let out = String(plano ?? '')
  for (const a of apelidos) {
    const nucleo = semArtigo(a.de)
    if (!nucleo) continue
    if (a.canonica) out = out.split(` The same main character appears in this scene, consistent design: ${a.canonica}.`).join('').split(a.canonica).join(a.para) // CLAUSULA_FICHA da ficha fundida
    out = foraDasFichas(out, fichas, (t) => t
      .replace(new RegExp(`${SEM_LETRA_ANTES}(?:a|an|the|this|that)\\s+${ADJ_DO_APELIDO}${escapaRe(nucleo)}${SEM_LETRA_DEPOIS}`, 'gu'), () => a.para)
      .replace(new RegExp(`${SEM_LETRA_ANTES}(?:A|An|The|This|That)\\s+${ADJ_DO_APELIDO}${escapaRe(nucleo)}${SEM_LETRA_DEPOIS}`, 'gu'), () => a.para.replace(/^\p{Ll}/u, (c) => c.toUpperCase())))
  }
  return out
}

/** A 1ª menção NUA de cada personagem no plano (fora das fichas) ganha o descritor ("Kevin" → "Kevin, a yellow 3D banana …,"). Aposto do próprio
 *  plano = igual; a espécie colada ("Kevin the banana") vira o descritor inteiro. O plano que não cita o personagem não muda. */
export function descritorNoPlano(plano: string, descritores: ReadonlyArray<DescritorDoElenco>, fichas: ReadonlyArray<string> = []): string {
  return foraDasFichas(String(plano ?? ''), fichas, (texto) => {
    let out = texto
    for (const d of descritores) {
      const resto = d.descritor.slice(d.nome.length) // ", a yellow 3D banana …"
      if (!resto.startsWith(', ')) continue
      const ehProprio = /^\p{Lu}/u.test(semArtigo(d.nome)) && !/^(?:the|a|an)\s/i.test(d.nome)
      const alvo = ehProprio ? escapaRe(d.nome) : `(?:the|a|an)\\s+${escapaRe(semArtigo(d.nome))}`
      const re = new RegExp(`${SEM_LETRA_ANTES}${alvo}${SEM_LETRA_DEPOIS}(?!['’]s)`, ehProprio ? 'gu' : 'giu')
      const m = [...out.matchAll(re)].find((x) => !out.slice((x.index ?? 0) + x[0].length).startsWith(resto))
      if (!m || m.index === undefined) continue
      const fim = m.index + m[0].length
      const depois = out.slice(fim, fim + 40)
      const especie = /([\p{L}-]+)(?: wearing .*)?$/u.exec(resto)?.[1] ?? ''
      if (/^\s*,\s*(?:a|an|the)\s/iu.test(depois) || /^\s+(?:is|was)\s+(?:a|an|the)\s/iu.test(depois)) continue // aposto ou "Kevin is a …" do próprio plano: já descrito
      const colada = especie ? new RegExp(`^\\s+(?:the|la|le|el|o|a)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${escapaRe(especie)}|${Object.entries(TRADUCAO).filter(([, v]) => v === especie).map(([k]) => escapaRe(k)).join('|') || '(?!)'})(?![\\p{L}])`, 'iu').exec(depois) : null
      if (colada) { const cauda = out.slice(fim + colada[0].length); out = `${out.slice(0, fim)}${resto}${/^\s*[,.;:)!?]/.test(cauda) || !cauda.trim() ? '' : ','}${cauda}`; continue }
      const virgula = /^\s*[,.;:)]/.test(depois) ? '' : ','
      out = `${out.slice(0, fim)}${resto}${virgula}${out.slice(fim)}`
    }
    return out
  })
}

// ═══ 6. Pedido sem gente ═════════════════════════════════════════════════════════════════════════════════════════════
/** [revisor 01/12, bloqueio 4] maquete de verdade: diorama, maquete, modelo em escala ou de arquitetura, planta. "Tilt-shift", "isometric", "product
 *  shot" e "miniature" sozinhos não dizem que não há gente ("tiny commuters rush", "on a wrist"). Ou o cliente diz "sem pessoas". */
const MAQUETE_RE = /\b(?:dioramas?|maquettes?|maquetas?|maquetes?|scale models?|architectural (?:models?|renders?|visuali[sz]ations?)|floor ?plans?|blueprints?)\b/i
// KINEO-FILTROS-2-3-0112 (b) [dono 01/12 22:47, Mesa do Gemini] — a cena CONCEITUAL também é sem gente quando ninguém é escrito: a maquete em inglês
// ("mockup"), a animação/visualização/render de conceito, o infográfico, o corte e a vista explodida. "Isometric", "tilt-shift" e "product shot" sozinhos seguem fora.
const CONCEITO_SEM_GENTE_RE = /\b(?:mock-?ups?|concept(?:ual)? (?:animations?|visuali[sz]ations?|renders?|art|explainers?)|infographics?|cross-sections?|cutaways?|exploded views?)\b/i
const SEM_PESSOAS_DITO_RE = /\b(?:no (?:people|humans?|persons?|characters|human characters|faces)|without (?:any )?(?:people|humans?|characters)|sin (?:personas|gente|personajes)|sem (?:pessoas|gente|personagens)|sans (?:personnages?|personne))\b/i
/** Frases que falam da VOZ, da música ou da legenda: o "adult male narrator" não é gente em cena. */
const FRASE_DE_VOZ_RE = /\b(?:narrat(?:or|ion|e)|voice(?:-?over)?|voz|narrador|narradora|narração|narración|locutor|music|música|soundtrack|subtitles?|captions?|accent|sotaque|acento)\b/i
/** Gente escrita no pedido (fora das frases de voz): os papéis, "you/I/we", e gente em PT/ES/FR (inclusive plural e coletivo). */
const GENTE_NO_PEDIDO_RE = new RegExp(`${PESSOA_RE.source}|(?<![\\p{L}])(?:he|she|his|her|him|they|them|you|your|i|me|my|we|us|our|você|vocês|tú|usted|ustedes|yo|eu|nós|nosotros|hombres?|mujer(?:es)?|niños?|niñas?|homens?|homem|mulher(?:es)?|meninos?|meninas?|crianças?|pessoas?|personas?|gente|família|familia|tropas|soldados|passageiros|pasajeros|turistas|personne|personnes|homme|hommes|femme|femmes|enfants?|foule|multidão|multitud)(?![\\p{L}])`, 'iu')
/** Nome próprio de gente que age no pedido ("com Napoleão comandando"): maiúscula no meio da frase seguida de verbo em -ing/-ndo. */
const NOME_QUE_AGE_RE = /(?<=[\p{Ll},]\s)\p{Lu}[\p{Ll}]+\s+(?:\p{Ll}+ing|\p{Ll}+ndo)\b/u
/**
 * O filme não tem gente: o pedido é diorama/maquete/modelo (ou diz "sem pessoas"), o elenco está vazio, não há Estrela (a foto do cliente é gente) e o
 * pedido não escreve ninguém (frases de narrador, voz e música não contam). Na dúvida, false (o plano fica como está).
 */
export function pedidoSemGente(textoDoPedido: string, elenco: ReadonlyArray<Pick<Ficha, 'tipo'>>, opts: { estrela?: boolean } = {}): boolean {
  if (elenco.length > 0 || opts.estrela) return false
  const frases = String(textoDoPedido ?? '').split(/(?<=[.!?\n])\s+|\n+/u).map(limpa).filter(Boolean).filter((s) => !FRASE_DE_VOZ_RE.test(s))
  const texto = frases.join(' ')
  if (!MAQUETE_RE.test(texto) && !CONCEITO_SEM_GENTE_RE.test(texto) && !SEM_PESSOAS_DITO_RE.test(texto)) return false // KINEO-FILTROS-2-3-0112 (b) + a cena conceitual
  const semNegada = texto.replace(new RegExp(SEM_PESSOAS_DITO_RE.source, 'giu'), ' ')
  if (NOME_QUE_AGE_RE.test(semNegada)) return false
  // "slightly taller than its neighbors" (os prédios do F2): só "its neighbo(u)rs" é de coisa; "its passengers" é gente
  return ![...semNegada.matchAll(new RegExp(GENTE_NO_PEDIDO_RE.source, 'giu'))].some((m) => !(/^neighbou?rs?$/iu.test(m[0]) && /(?<![\p{L}])its\s+$/iu.test(semNegada.slice(Math.max(0, (m.index ?? 0) - 8), m.index ?? 0))))
}
export const FRASE_SEM_GENTE_0112 = 'No human characters: only the places, buildings and objects of the scene.'
/** A origem da gente que a rota põe em plano sem ficha ("The main person, if one is shown in this shot, is Spanish…"): sem gente, sai. */
const ORIGEM_DA_PESSOA_RE = /The main person, if one is shown in this shot, is [^.]*\.\s*/g
/** O plano sem gente: a frase positiva na frente, a marca da casa no fim, sem a frase de origem de pessoa. Idempotente. Com teto (Kling 4: 512),
 *  o corpo é cortado no fim, nunca a frase nem a marca. */
export function planoSemGente(plano: string, max?: number): string {
  let out = String(plano ?? '')
  if (out.includes(FRASE_SEM_GENTE_0112)) return out
  out = out.replace(ORIGEM_DA_PESSOA_RE, '')
  out = `${FRASE_SEM_GENTE_0112} ${out.trim()}`
  if (!out.includes(MARCA_SEM_GENTE_1411)) out = `${out.replace(/\s+$/, '')} ${MARCA_SEM_GENTE_1411}`
  if (typeof max === 'number' && max > 0 && Array.from(out).length > max) {
    const cabe = max - MARCA_SEM_GENTE_1411.length - 1
    const corpo = Array.from(out.replace(` ${MARCA_SEM_GENTE_1411}`, '')).slice(0, cabe).join('').replace(/\s+\S*$/, '')
    out = Array.from(corpo).length >= FRASE_SEM_GENTE_0112.length ? `${corpo} ${MARCA_SEM_GENTE_1411}` : String(plano ?? '') // teto menor que a frase: o plano fica como estava
  }
  return out
}

/** PARTE-DO-AUTOR-2612 — o plano SEM as frases de "sem gente", para o corte dos 512 trabalhar no texto de antes. Com elas na frente o corte não reconhecia o estilo do filme, guardava-o duas vezes e tirava a CENA: num
 *  desenho "sem pessoas" todo plano saía só com o estilo. As frases voltam depois do corte, por planoSemGente(…, max). Sem a frase: o mesmo texto. */
export function semFraseSemGente2612(plano: string): string {
  const antes = String(plano ?? '')
  return antes.includes(FRASE_SEM_GENTE_0112) ? antes.replace(`${FRASE_SEM_GENTE_0112} `, '').replace(FRASE_SEM_GENTE_0112, '').split(` ${MARCA_SEM_GENTE_1411}`).join('').trim() : antes
}

/** A passada final num plano: apelidos → protagonista, descritor na 1ª menção nua, e (sem gente) a frase. O texto das fichas não muda. [revisor 01/12,
 *  item 6] Com teto, o RESULTADO inteiro cabe: sem o descritor se precisar; se nem assim couber, o plano de entrada (só a frase sem gente, que corta o corpo). */
export function planoComElencoCanonico(plano: string, args: { apelidos?: ReadonlyArray<Apelido>; descritores?: ReadonlyArray<DescritorDoElenco>; semGente?: boolean; soBichos?: boolean; max?: number; fichas?: ReadonlyArray<string> }): string {
  const antes = String(plano ?? '')
  const cabe = (t: string) => typeof args.max !== 'number' || Array.from(t).length <= args.max
  const comApelido = trocarApelidosNoPlano(antes, args.apelidos ?? [], args.fichas ?? [])
  const comDescritor = descritorNoPlano(comApelido, args.descritores ?? [], args.fichas ?? [])
  let out = cabe(comDescritor) ? comDescritor : cabe(comApelido) ? comApelido : antes
  if (args.semGente) out = planoSemGente(out, args.max)
  else if (args.soBichos) out = planoSoDeBichos(out, args.max) // KINEO-FILTROS-2-3-0112 (b)
  return cabe(out) ? out : antes
}

// ═══ 7. KINEO-FILTROS-2-3-0112 (b) [dono 01/12 22:47, Mesa do Gemini: "roteiro de animal … nenhum personagem humano padrão injetado"] ══════════════
// A trava acima cobre a maquete SEM elenco (planoSemGente). Faltava o filme de BICHO: o elenco tem o bicho (ou o pedido escreve um bicho), ninguém do
// pedido é gente e o texto não escreve gente como substantivo (pronome não conta: "he wags his tail" é o cachorro). Aí (1) os visuais não acrescentam
// gente ao elenco do filme de 15 s (semGenteInventada0112: sai o humano que NÃO veio do autor) e (2) todo plano leva "Natural animal anatomy, no human
// limbs, no human characters." na frente, sem a frase de origem de pessoa ("The main person, if one is shown…", a gente padrão da rota). A marca
// MARCA_SEM_GENTE_1411 NÃO entra: ela diz "no faces", e bicho tem cara. Na dúvida, false (o plano fica como está).
export const FRASE_SO_BICHOS_0112 = 'Natural animal anatomy, no human limbs, no human characters.'
const ANIMAL_NO_PEDIDO_RE = new RegExp(`${SEM_LETRA_ANTES}(?:${ANIMAIS_LISTA})(?:s|es)?${SEM_LETRA_DEPOIS}`, 'iu')
/** Gente escrita como SUBSTANTIVO (os papéis e os coletivos em PT/ES/FR), sem os pronomes de GENTE_NO_PEDIDO_RE. */
// volta 3 [revisor independente 02/12]: o `\p{L}` dentro do template literal virava `p{L}` (o "inteligente" casava "gente", o "abandonado" casava "dono").
// Agora `\\p{L}`: a fronteira de palavra vale de novo.
const GENTE_SUBSTANTIVO_RE = new RegExp(`${PESSOA_RE.source}|(?<![\\p{L}])(?:hombres?|mujer(?:es)?|niños?|niñas?|homens?|homem|mulher(?:es)?|meninos?|meninas?|crianças?|pessoas?|personas?|gente|família|familia|tropas|soldados|passageiros|pasajeros|turistas|personne|personnes|homme|hommes|femme|femmes|enfants?|foule|multidão|multitud|fazendeiros?|granjeros?|donos?|donas?|tutora?s?)(?![\\p{L}])`, 'iu')
const AMIGO_DE_BICHO_RE = /(?<![\p{L}])(?:best\s+)?(?:friends?|friendship|buddies|buddy|pals?|companions?|amig[oa]s?|amizade|compañer[oa]s?)(?![\p{L}])/giu
// KINEO-FILTROS-2-3-0112 (b) volta 2 [revisor independente 02/12: VOLTA] — "a dog and his friends", "a puppy and the mailman", "a dog rescued by
// firefighters", "my dog and me", "a dog and her best friend Sarah" davam bicho só; "Tiger Woods", "bear market" e "The Wolf of Wall Street" davam bicho.
// Agora: qualquer humano no elenco do pedido (autor, determinística ou modelo) barra; gente escrita como substantivo (+ os papéis de bicho: dono, tutor,
// carteiro, veterinário, bombeiro, "his human"), nome próprio de gente e "me/my/I/we" barram; "friends" só é amizade de bicho com 2 bichos ou mais;
// expressões e nomes próprios com nome de bicho não contam como bicho.
const GENTE_DO_BICHO_RE = new RegExp(`(?<![\\p{L}])(?:humans?|mail(?:man|men)|post(?:man|men)|vets?|veterinarians?|fire(?:fighters?|man|men)|masters?|surfers?|lifeguards?|zookeepers?|trainers?|caretakers?|police(?:man|men)?|cops?|rangers?|keepers?|riders?|tutor(?:a|es|as)?|carteir[oa]s?|veterinári[oa]s?|bombeir[oa]s?|domador(?:a|es)?|` +
  // volta 3 [revisor independente 02/12]: a bruxa, o samurai, o jóquei… sumiam do filme. A lista ajuda, mas a TRAVA é o leitor do elenco (abaixo).
  `samurais?|ninjas?|jockeys?|hikers?|swimmers?|divers?|climbers?|runners?|skaters?|skiers?|gladiators?|warriors?|knights?|witch(?:es)?|wizards?|sorcer(?:er|ers|ess|esses)|` +
  `couples?|santa|santa claus|elves|elf|campers?|cyclists?|bikers?|travell?ers?|explorers?|hunters?|fishermen|fisherman|farmers?|shepherds?|sailors?|pirates?|cowboys?|` +
  `kings?|queens?|princes?|princess(?:es)?|monks?|priests?|nuns?|scientists?|astronauts?|teachers?|students?|kids?|children|child|boys?|girls?|men|man|women|woman|` +
  `bruxas?|bruxos?|samurais?|cavaleiros?|caçador(?:a|es)?|pescador(?:a|es)?|marinheiros?|piratas?|reis?|rainhas?|príncipes?|princesas?|velhinh[oa]s?|casal|ciclistas?|brujas?|caballeros?|cazador(?:a|es)?|pescador(?:a|es)?)(?![\\p{L}])`, 'iu')
const EU_NO_PEDIDO_RE = /(?<![\p{L}])(?:i|me|my|mine|myself|we|us|our|ours|eu|meu|minha|meus|minhas|comigo|nós|nosso|nossa|yo|mi|mis|conmigo|nosotros|nuestro|nuestra)(?![\p{L}])/iu
/** Expressões e nomes próprios com nome de bicho que NÃO são bicho em cena. */
const BICHO_DE_EXPRESSAO_RE = /(?<![\p{L}])(?:bear\s+markets?|bull\s+(?:markets?|runs?)|bear\s+runs?|tiger\s+woods|wolf\s+of\s+wall\s+street|lone\s+wolf|cash\s+cows?|dark\s+horses?|black\s+swans?|paper\s+tigers?|elephant\s+in\s+the\s+room|top\s+dogs?|underdogs?|hot\s+dogs?|copycats?|fat\s+cats?|night\s+owls?|early\s+birds?|guinea\s+pigs?|red\s+herrings?|white\s+elephants?)(?![\p{L}])/giu
/** Palavras com maiúscula que não são nome de gente (início de frase, títulos, lugares comuns). */
const MAIUSCULA_COMUM_RE = /^(?:A|An|The|He|She|It|They|Him|Them|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Dois|Duas|Três|Tres|Cinco|And|Or|But|In|On|At|To|Of|For|With|By|From|When|While|After|Before|Once|One|Every|This|That|These|Those|His|Her|Its|Their|Our|Your|What|Why|How|Who|Where|Um|Uma|Os|As|O|E|No|Na|Em|De|Do|Da|El|La|Los|Las|Un|Una|Y|En|Del|Story|Film|Video|Short|Cartoon|Animated|Cute|Funny|Sad|Happy|Little|Big|Old|Young|Brave|Lost|Lonely|Hungry|Tiny|Giant|Christmas|Halloween|Easter|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Africa|Asia|Europe|America|Amazon|Arctic|Antarctica|Sahara|Paris|London|Tokyo|Japan|Brazil|India|China|Australia)$/u
const contaBichos = (t: string): number => [...t.matchAll(new RegExp(ANIMAL_NO_PEDIDO_RE.source, 'giu'))].length
/** Nome próprio de GENTE no texto: palavra com maiúscula que não é comum nem bicho, e que não é o nome do bicho ("Max the dog", "a dog named Max",
 *  "Max, a puppy", o nome de bicho do elenco). */
function nomeDeGenteNoTexto(texto: string, nomesDeBicho: ReadonlyArray<string>): boolean {
  const bichos = new Set(nomesDeBicho.map((n) => semArtigo(n).toLowerCase()).filter(Boolean))
  for (const m of texto.matchAll(/(?<![\p{L}\p{N}'’])(\p{Lu}[\p{Ll}'’-]+)(?![\p{L}])/gu)) {
    const w = m[1], i = m.index ?? 0
    if (MAIUSCULA_COMUM_RE.test(w) || bichos.has(w.toLowerCase()) || new RegExp(`^(?:${ANIMAIS_LISTA})(?:s|es)?$`, 'iu').test(w)) continue
    const antes = texto.slice(Math.max(0, i - 12), i), depois = texto.slice(i + w.length, i + w.length + 40)
    if (/(?:named|called|chamad[oa]|llamad[oa])\s+$/iu.test(antes)) continue
    if (new RegExp(`^(?:,?\\s+(?:the|a|an|o|a|el|la|um|uma|un|una)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${ANIMAIS_LISTA})(?:s|es)?(?![\\p{L}]))`, 'iu').test(depois)) continue
    return true
  }
  return false
}
/** O que o leitor semântico do elenco devolve (ResultadoDoLeitor de lib/cinematic/elencoSemantico, só os campos lidos aqui). */
export type LeituraDoElenco0112 = { elenco: { protagonist: { kind?: string | null } | null; supporting?: ReadonlyArray<{ kind?: string | null } | null> | null } | null }
/** O leitor rodou e só leu bicho ou objeto (ninguém, também vale: o texto ainda precisa do bicho). Qualquer outra coisa = false. */
export function leitorSoDeBichos0112(leitura: LeituraDoElenco0112 | null | undefined): boolean {
  const e = leitura?.elenco
  if (!e || typeof e !== 'object') return false
  const lidos = [e.protagonist, ...(Array.isArray(e.supporting) ? e.supporting : [])].filter((p): p is { kind?: string | null } => !!p)
  return lidos.every((p) => p.kind === 'animal' || p.kind === 'object')
}
/** O filme é de bicho e de ninguém mais: sem Estrela, nenhum humano no elenco do pedido (qualquer origem), com bicho de verdade (no elenco ou no texto,
 *  fora das expressões) e sem gente escrita: substantivo, papel de bicho, nome próprio de gente ou "me/my/I/we".
 *  volta 3 [revisor independente 02/12: "A cat and a witch fly at night" — o elencoDoRoteiro só vê o gato e a bruxa sumia]: a TRAVA é o leitor semântico
 *  do elenco (pedirElencoSemantico). Só vale quando ele RODOU (elenco lido, não null) e não leu ninguém que não seja bicho ou objeto (humano ou criatura
 *  = não). Sem leitor, com prazo estourado ou falha: false (o filme fica como estava). */
export function pedidoSoDeBichos(textoDoPedido: string, elenco: ReadonlyArray<Pick<Ficha, 'tipo' | 'origem'> & { nome?: string }>, opts: { estrela?: boolean; leitura?: LeituraDoElenco0112 | null } = {}): boolean {
  if (opts.estrela) return false
  if (!leitorSoDeBichos0112(opts.leitura)) return false
  if (elenco.some((f) => f.tipo === 'humano')) return false
  const semVoz = String(textoDoPedido ?? '').split(/(?<=[.!?\n])\s+|\n+/u).map(limpa).filter(Boolean).filter((s) => !FRASE_DE_VOZ_RE.test(s)).join(' ')
  const semExpressao = semVoz.replace(BICHO_DE_EXPRESSAO_RE, ' ')
  const bichos = contaBichos(String(textoDoPedido ?? '').replace(BICHO_DE_EXPRESSAO_RE, ' ')) // o bicho conta no texto inteiro ("a dog story told by a male narrator")
  if (!elenco.some((f) => f.tipo === 'animal') && bichos === 0) return false
  if (EU_NO_PEDIDO_RE.test(semExpressao) || GENTE_DO_BICHO_RE.test(semExpressao)) return false
  if (nomeDeGenteNoTexto(semExpressao, elenco.filter((f) => f.tipo !== 'humano').map((f) => String(f.nome ?? '')))) return false
  // "a fox and a rabbit become friends": amizade entre bichos só com 2 bichos ou mais no texto; com 1 bicho, "his friends" é gente
  const semAmizade = bichos >= 2 ? semExpressao.replace(AMIGO_DE_BICHO_RE, ' ') : semExpressao
  return !GENTE_SUBSTANTIVO_RE.test(semAmizade)
}
/** O elenco do 15 s sem a gente que os VISUAIS das cenas puseram: sai só o humano que não está no elenco do pedido (pelo nome); quem veio do pedido fica
 *  sempre. O 1º que sobra é o protagonista. Nada a tirar = o mesmo elenco. */
export function semGenteInventada0112<T extends Pick<Ficha, 'tipo' | 'protagonista'> & { nome: string }>(elenco: ReadonlyArray<T>, elencoDoPedido: ReadonlyArray<{ nome: string }>): T[] {
  const doPedido = new Set(elencoDoPedido.map((f) => limpa(f.nome).toLowerCase()))
  const fica = elenco.filter((f) => !(f.tipo === 'humano' && !doPedido.has(limpa(f.nome).toLowerCase())))
  if (fica.length === elenco.length) return [...elenco]
  return fica.map((f, i) => ({ ...f, protagonista: i === 0 }))
}
/** O plano do filme de bicho: a frase na frente, sem a origem de pessoa. Idempotente. Com teto (Kling 4 grátis: 512), sai PRIMEIRO a frase nova — nunca
 *  um pedaço da ação nem a cauda " Mouth closed, no speaking."; sem a frase, o plano sem a origem de pessoa (que só encurta). */
export function planoSoDeBichos(plano: string, max?: number): string {
  const antes = String(plano ?? '')
  if (antes.includes(FRASE_SO_BICHOS_0112)) return antes
  const semOrigem = antes.replace(ORIGEM_DA_PESSOA_RE, '').replace(/[ \t]{2,}/g, ' ').trim() // volta 3: sem espaço duplo onde a origem saiu
  const out = `${FRASE_SO_BICHOS_0112} ${semOrigem}`
  const cabe = (t: string) => typeof max !== 'number' || !(max > 0) || Array.from(t).length <= max
  return cabe(out) ? out : cabe(semOrigem) ? semOrigem : antes
}
/** volta 3 [revisor independente 02/12: a frase entrava no plano clássico ANTES do corte dos 512 do Kling 4 e o corte comia a ação — 435 → 419, sem
 *  "both animals freezing as a gust of wind…"]: o plano clássico SEM a frase, para o corte do Kling 4 trabalhar no texto de antes; a frase volta
 *  depois, por planoSoDeBichos(…, KLING4_PROMPT_MAX), que só a põe se couber. Sem a frase: o mesmo texto. */
export function semFraseSoDeBichos0112(plano: string): string {
  const antes = String(plano ?? '')
  return antes.includes(FRASE_SO_BICHOS_0112) ? antes.replace(`${FRASE_SO_BICHOS_0112} `, '').replace(FRASE_SO_BICHOS_0112, '').trim() : antes
}
/** O plano do Kling 4 de um filme de bicho: o corte do motor (promptDaCenaKling4) no plano SEM a frase, e a frase depois, só se couber. */
export function planoKling4SoDeBichos0112(plano: string, cortar: (p: string) => string, max: number): string {
  return planoSoDeBichos(cortar(semFraseSoDeBichos0112(plano)), max)
}
/** O evento do filme de bicho (só contagens). */
export const EVENTO_SO_BICHOS_0112 = 'cinematic_animals_only'
