// ═══ KINEO-META95-PERSONAGEM-2010 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — A FOLHA DE PERSONAGEM ═══
//
// O DEFEITO (docs/DIAGNOSTICO-META-95-2026-10-19.md, causa C5 + §3): o MESMO personagem troca de cara, de espécie ou some
// entre as 3 cenas. Caso real: o Dino (render b3732cf0, 19/10) é "Dino" nos três prompts e em NENHUM deles alguém diz o que
// o Dino É — o still da cena 3 saiu um menino humano. a0b58200: a protagonista com 3 rostos. 5a114e02: o menino da moto
// nunca aparece. Hoje cada still FLUX é um pedido INDEPENDENTE (lib/hollywood/anchors generateCinematicSceneStill): a única
// continuidade é a semente compartilhada e a ficha de TEXTO (deriveStoryCharacter / derivarElenco), que só existe quando o
// autor descreveu o personagem — e um nome nu ("Dino") não vira descrição.
//
// O QUE OS LÍDERES FAZEM (docs/CONSISTENCIA-COMO-OS-LIDERES-GARANTEM-2026-10-19.md, M7): referência travada — ficha de
// personagem (InVideo), Soul ID (Higgsfield), Popcorn (imagens consistentes que viram start frame). Uma imagem de referência
// gerada UMA vez e reutilizada em toda cena. É o que a casa já faz na "Estrela do filme" (lib/estrelaDoFilme) com as FOTOS do
// cliente — aqui a "foto" é uma FOLHA gerada do roteiro.
//
// O DESENHO (fase 1, 20/10 — só conta interna, por pedido):
//   1. ELENCO: lê o roteiro e acha o(s) personagem(ns) (no máximo 2): nome com papel de sujeito/possessivo/fala ("Dino heard",
//      "Ravan's face", "Dino:"), ou protagonista sem nome ("a sad Indian boy", "a young man"). Cada um ganha UMA descrição
//      canônica determinística (espécie/idade/cor/roupa; mesmo roteiro → mesma ficha), e o gpt-4o-mini (1 chamada, ~US$ 0,0005,
//      6 s) só REFINA a descrição mantendo nome e espécie — falhou, fica a determinística. A ficha do autor (deriveExplicitCharacter)
//      vence as duas.
//   2. FOLHA: 1 imagem de referência por personagem (FLUX dev, o mesmo gerador do still de hoje, ~US$ 0,015), corpo inteiro,
//      fundo neutro, com a descrição canônica e o look do filme.
//   3. CENAS: cada cena que cita o personagem (nome, papel ou pronome em continuação) tem o still gerado pelo
//      fal-ai/nano-banana-pro/edit com a folha como image_urls (o MESMO endpoint e o mesmo corpo da Estrela, US$ 0,15), com o
//      prompt final da cena + a instrução de identidade. Cena sem personagem: o still FLUX de sempre.
//   4. TEXTO: a descrição canônica entra no prompt de TODA cena que cita o personagem (ficha → policy.character / elenco — a
//      mesma trilha de KINEO-SEEDANCE-FICHA / PARCEIRO-EYEBIBLE-2), no still e no clipe i2v.
//   5. JUIZ: o crítico do still (lib/cinematic/criticoStill) recebe a folha como 2ª imagem e o critério IDENTITY; still
//      reprovado é refeito UMA vez (edit com a folha, instrução positiva) antes do clipe pago.
//   Sem personagem no roteiro (documentário sem pessoa): nada muda. Desligado: nada roda — fluxo e JSON de sempre.
//
// Módulo PURO (sem rede): o guardião scripts/test-meta95-personagem-2010.mjs transpila e EXECUTA este arquivo com os roteiros
// REAIS do Dino, do Ravan e da biblioteca da meia-noite. A rede (folha FLUX, edit, crítico) fica na rota e em
// lib/estrelaServer (gerarStillsDaEstrela, reutilizado com a folha no lugar das fotos).
import { coladoNaCoisa2612 } from '@/lib/cinematic/papelDeBicho2612' // KINEO-PAPEL-DE-BICHO-2612
import { textoParaAchar2612 } from '@/lib/cinematic/papelDoNome2612' // KINEO-PAPEL-DO-NOME-2612
import { deriveExplicitCharacter, type PapelDoElenco, type StyleAnchor } from '@/lib/cinematic/sceneStyle'
import { GENTE_ADULTA_2812 } from '@/lib/cinematic/estiloBlocos2412'
import { ESTRELA_EDIT_SLUG, buildEstrelaEditInput } from '@/lib/estrelaDoFilme'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { DO_PEDIDO_2612, FICHA_FIEL_2612 } from '@/lib/cinematic/fichaFielChave2612' // KINEO-FICHA-FIEL-2612
import {
  descricaoFielDoSer, nomesPersonificados, descricaoDoSerPersonificado,
  PEIXE_0312_RE, CETACEO_0312_RE, POLVO_0312_RE, AVE_0312_RE, COBRA_0312_RE,
  LAGARTA_0312_RE, CRUSTACEO_0312_RE, CARACOL_0312_RE, ARANHA_0312_RE,
  INSETO_ALADO_0312_RE, INSETO_0312_RE,
} from '@/lib/cinematic/seresFieis' // KINEO-JUIZ-REFAZ-2810 // KINEO-POSE-FOLHA-BICHO-0412
import { semRotulosDeSecao, PALAVRAS_DE_SECAO, pessoasPossessivas } from '@/lib/cinematic/pessoasDaNarracao' // KINEO-ELENCO-MARCADOR-2910
import { GRUPOS_NAO_NOME, PALAVRAS_NUNCA_NOME, nomeSoCitado } from '@/lib/cinematic/citadoNaoAge' // KINEO-CITADO-NAO-AGE-0311 // KINEO-SO-GENTE-NA-FICHA-0411

export const MARCA_PERSONAGEM = 'KINEO-META95-PERSONAGEM-2010'
export const PERSONAGEM_VERSAO = 'personagem_v1'
/** Um evento por filme com a folha ligada. session_id = generation_id. */
export const PERSONAGEM_EVENTO = 'cinematic_character_sheet'
/** O item de `formatFlags` que liga a folha num pedido de conta interna. */
export const PERSONAGEM_FLAG = 'personagem'
/** INTERRUPTOR PÚBLICO — false = só conta interna, por pedido (formatFlags). Vira true depois dos 3 filmes de teste do fundador. */
export const PERSONAGEM_PUBLIC = false
/** O edit com referência: o MESMO endpoint da Estrela do filme (validado em produção desde 01/10). */
export const PERSONAGEM_EDIT_SLUG: string = ESTRELA_EDIT_SLUG
/** Motores com still por cena na estrada clássica (KINEO-ANCORA-3-MOTORES). Hollywood/s25/sora/fast ficam de fora na fase 1. */
export const PERSONAGEM_MOTORES = ['seedance', 'kling', 'veo'] as const
export const PERSONAGEM_MAX_PERSONAGENS = 2
/** Teto de stills com folha por filme (custo: 90 s no Veo planeja até ~14 planos). KINEO-ELENCO-ATE-O-FIM-0511 [TRAVA 8.2 — fundador 05/11, vendo o filme do Roland: "são pessoas diferentes"]: era 9; num filme de 11 cenas as 2 últimas saíam sem a folha, com outro rosto bem no desfecho. */
export const PERSONAGEM_MAX_STILLS = 14
/** Custos de log (US$): a folha é um FLUX dev 9:16 (0,59 MP × US$ 0,025/MP); o still com folha é um Nano Banana Pro 1K; o
 *  crítico com 2 imagens em detail 'low' (2 × 2.833 tokens + texto) ≈ US$ 0,001; o casting ≈ US$ 0,0005. */
export const PERSONAGEM_FOLHA_USD = 0.015
export const PERSONAGEM_STILL_USD = 0.15
export const PERSONAGEM_CRITICO_USD = 0.001
export const PERSONAGEM_CASTING_USD = 0.0005
export const PERSONAGEM_CASTING_MODELO: string = AI_TEXT_MODELS.scenePlannerLight
export const PERSONAGEM_CASTING_PRAZO_MS = 6_000

// ═══ 0. O interruptor ═════════════════════════════════════════════════════════════════════════════════════════════
/** `formatFlags` (lista ou texto "a,b") contém 'personagem'? Qualquer outra forma = false. */
export function pedidoDePersonagem(raw: unknown): boolean {
  const itens = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[,\s]+/) : []
  return itens.some((x) => typeof x === 'string' && x.trim().toLowerCase() === PERSONAGEM_FLAG)
}

export interface DecisaoPersonagem { ativo: boolean; motivo: string }

/**
 * Liga a folha neste pedido? Tudo tem de ser verdade: pedido de conta interna (ou PERSONAGEM_PUBLIC), motor clássico com still
 * por cena, âncora ligada, sem Estrela (a Estrela JÁ é uma folha, com fotos reais) e sem a tag [faceless] (quem a escreve não
 * quer personagem em cena). Cliente que manda o campo: ignorado (motivo registrado, nada muda).
 */
export function decidirPersonagem(args: {
  interna: boolean
  pedido: unknown
  engine: unknown
  anchorEnabled: boolean
  estrelaAtiva: boolean
  tagFaceless: boolean
}): DecisaoPersonagem {
  const pediu = pedidoDePersonagem(args.pedido)
  if (!pediu && !PERSONAGEM_PUBLIC) return { ativo: false, motivo: 'nao_pedido' }
  if (pediu && !args.interna && !PERSONAGEM_PUBLIC) return { ativo: false, motivo: 'conta_de_fora' }
  const motor = typeof args.engine === 'string' && args.engine.trim() ? args.engine.trim().toLowerCase() : 'seedance'
  if (!(PERSONAGEM_MOTORES as readonly string[]).includes(motor)) return { ativo: false, motivo: `motor_sem_folha:${motor}` }
  if (!args.anchorEnabled) return { ativo: false, motivo: 'ancora_desligada' }
  if (args.estrelaAtiva) return { ativo: false, motivo: 'estrela_ativa' }
  if (args.tagFaceless) return { ativo: false, motivo: 'tag_faceless' }
  return { ativo: true, motivo: pediu ? 'pedido_interno' : 'publico' }
}

// ═══ 1. O ELENCO (determinístico) ════════════════════════════════════════════════════════════════════════════════
export type TipoDePersonagem = 'humano' | 'animal' | 'criatura'
// Per-shot override generated on the server. It cannot be set by a JSON
// request or persisted in the character catalog.
export const EDITOR_SHOT_OUTFIT = Symbol('editorShotOutfit')
export interface FichaDePersonagem {
  [EDITOR_SHOT_OUTFIT]?: string
  /** Como o roteiro chama ("Dino", "Ravan") ou, sem nome, o papel ("boy", "young man"). */
  nome: string
  /** Como a cena o cita: o nome ou o substantivo-núcleo do papel ("boy"). */
  nucleo: string
  tipo: TipoDePersonagem
  /** A descrição canônica em inglês (espécie/idade/cor/roupa) — vai na folha, em toda cena e no crítico. */
  canonica: string
  origem: 'autor' | 'deterministica' | 'modelo'
  protagonista: boolean
  /** 'man' | 'woman' | null — para o pronome em continuação. */
  genero: 'man' | 'woman' | null
}

const ANIMAIS = 'bunny|rabbit|bear|fox|mouse|puppy|dog|kitten|cat|owl|turtle|elephant|lion|zebra|giraffe|penguin|duck|duckling|frog|monkey|tiger|wolf|deer|whale|dolphin|bee|butterfly|horse|pony|pig|cow|sheep|goat|chicken|hen|rooster|parrot|eagle|hawk|squirrel|hedgehog|raccoon|panda|koala|otter|seal|crab|octopus|snake|lizard|hamster|donkey|camel'
const CRIATURAS = 'dinosaur|dino|dragon|robot|unicorn|monster|ghost|demon|alien|fairy|elf|dwarf|troll|goblin|zombie|vampire|werewolf|mermaid|giant|golem|witch|wizard|genie|angel|yeti|gnome|t-rex|trex|raptor'
export const ESPECIES_DA_FOLHA = { animais: ANIMAIS, criaturas: CRIATURAS } as const // KINEO-LEITOR-DO-ELENCO-2411 — as mesmas listas, lidas pelo leitor do elenco (elencoEFigurino2411); nada aqui muda
const PESSOAS = 'boy|girl|man|woman|kid|child|baby|toddler|teen|teenager|student|captain|soldier|knight|king|queen|prince|princess|farmer|fisherman|sailor|pilot|doctor|nurse|teacher|scientist|detective|explorer|astronaut|pirate|cowboy|monk|priest|keeper|traveler|traveller|stranger|hunter|climber|miner|engineer|chef|artist|painter|writer|singer|dancer|player|runner|mother|father|grandmother|grandfather|sister|brother|son|daughter|friend|neighbor|neighbour|villager|warrior|hero|heroine|librarian|guard|officer|driver|rider|nomad|shepherd|merchant|thief|widow|bride|groom|designer|storyteller'
const ANIMAL_RE = new RegExp(`\\b(${ANIMAIS})s?\\b`, 'i')
const CRIATURA_RE = new RegExp(`\\b(${CRIATURAS})s?\\b`, 'i')
const PESSOA_RE = new RegExp(`\\b(${PESSOAS})\\b`, 'i')
const QUALIFICADOR = '(?:sad|happy|young|little|tiny|small|big|old|elderly|teenage|brave|clever|lonely|curious|shy|kind|poor|rich|tall|short|scared|sleepy|sneaky|cheerful|grumpy|mysterious|friendly|wise|[A-Z][a-z]+)'
/** Protagonista sem nome: "a sad Indian boy", "A young man", "a little girl", "the brave fox". O 1º do roteiro. */
// KINEO-ELENCO-AVIAO-LUGAR-0111 — revisor 01/11: "a ghost flight" (voo fantasma) virava o protagonista "the ghost" e fantasmas
// tomavam todas as cenas do filme do avião sumido. A criatura usada como ADJETIVO de um substantivo comum não é personagem.
const SER_COMO_ADJETIVO = String.raw`(?!\s+(?:flights?|planes?|ships?|boats?|trains?|towns?|cit(?:y|ies)|villages?|stor(?:y|ies)|tales?|lights?|hunts?|hunters?|tours?|signals?|cars?|houses?|armies|army|fleets?|crews?|stations?|sightings?|frequenc(?:y|ies)|nets?|writers?|images?|fruits?|lil(?:y|ies)|sharks?|crabs?|peppers?|orchids?|particles?|stars?|money|market|economy|economies|fleet)\b)` // KINEO-ELENCO-AVIAO-LUGAR-0111
// KINEO-CENA-FORA-DO-PEDIDO-1111 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — revisor 10/11 (2176bed6, 1º filme grátis de 15 s):
// KINEO-CENA-FORA-DO-PEDIDO-1111 — o visual "a giant carrot is dramatically uprooted" virava o personagem "the giant" ("a towering giant with a rough weathered
// KINEO-CENA-FORA-DO-PEDIDO-1111 — face, enormous hands and crude cloth garments") e o homem barbudo entrava nas imagens-chave 2 e 3 do filme do ursinho.
// KINEO-CENA-FORA-DO-PEDIDO-1111 — Volta 2 (revisão adversarial 11/11): o padrão continua o da base — "giant" É o ser. Só é adjetivo com PROVA: colado a uma
// KINEO-CENA-FORA-DO-PEDIDO-1111 — COISA óbvia de conto infantil (legume, fruta, doce, planta), com no máximo cor/adjetivo de lista fechada no meio ("a giant,
// KINEO-CENA-FORA-DO-PEDIDO-1111 — glowing carrot", "giant orange carrots", "giant-sized pumpkin"). Volta 3: a vírgula só vale ANTES de cor/adjetivo — "The giant, cake in hand" é o ser;
// KINEO-CENA-FORA-DO-PEDIDO-1111 — e palavra que também é verbo ficou FORA da lista (egg, seed, balloon, cake, bean, leaf, flower, tree, puddle, mushroom, sandwich, snowball, cheese,
// KINEO-CENA-FORA-DO-PEDIDO-1111 — candy, cabbage, berry, peach, rock, wave, plant): "The giant eggs him on" é o ser. LIMITE DECLARADO: "The giant, golden carrot in hand, runs." tem a
// KINEO-CENA-FORA-DO-PEDIDO-1111 — mesma forma de "a giant, glowing carrot" e perde a ficha do gigante (ele continua escrito na cena).
const COISA_GIGANTE = 'carrot|pumpkin|sunflower|apple|strawberry|strawberrie|tomato|tomatoe|potato|potatoe|turnip|radish|radishe|onion|beanstalk|vegetable|cherry|cherrie|banana|watermelon|melon|pear|lemon|pineapple|coconut|cookie|cupcake|lollipop|donut|doughnut|pizza|snowman|acorn|pea|rainbow|statue' // KINEO-CENA-FORA-DO-PEDIDO-1111
const COR_OU_ADJETIVO_DA_COISA = 'orange|red|yellow|green|blue|purple|pink|golden|white|brown|glowing|shiny|sparkling|magical|magic|enormous|huge|juicy|ripe|bright|colorful|colourful|carved|chocolate|birthday|wooden' // KINEO-CENA-FORA-DO-PEDIDO-1111
const GIGANTE_DE_COISA = String.raw`(?!(?<=\bgiant)(?:-sized?)?(?:,?\s+(?:and\s+)?(?:${COR_OU_ADJETIVO_DA_COISA}))*\s+(?:${COISA_GIGANTE})s?\b)` // KINEO-CENA-FORA-DO-PEDIDO-1111
const SEM_NOME_RE = new RegExp(`\\b(?:a|an|the)\\s+((?:${QUALIFICADOR}\\s+){0,3}(?:${PESSOAS}|${ANIMAIS}|${CRIATURAS}))\\b${SER_COMO_ADJETIVO}${GIGANTE_DE_COISA}`, 'i') // KINEO-ELENCO-AVIAO-LUGAR-0111 — + SER_COMO_ADJETIVO // KINEO-CENA-FORA-DO-PEDIDO-1111 — + GIGANTE_DE_COISA
/** Palavras com maiúscula que NÃO são nome de personagem (início de frase, marcadores, pronomes, interjeições). */
const NAO_NOME = new Set(('the|a|an|it|its|he|she|they|we|you|i|his|her|their|our|this|that|these|those|there|here|when|then|but|and|or|so|if|as|at|in|on|of|to|for|with|from|by|one|two|three|first|next|last|now|today|tonight|tomorrow|yesterday|midnight|noon|morning|night|day|suddenly|instead|everyone|everybody|nobody|someone|something|nothing|oh|wow|hey|yes|no|okay|ok|wait|look|good|bad|hook|micro|reward|escalation|payoff|rhythm|pexels|scene|cut|intro|outro|cta|voiceover|narrator|narration|caption|title|style|camera|visual|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|bhai|mbak|mommy|mom|dad|daddy|sir|madam|mr|mrs|ms|dr|just|only|what|why|how|where|who|which|while|after|before|because|once|until|every|each|all|some|most|many|more|less|little|big|new|old').split('|'))
/** Um nome vira personagem quando age: sujeito de verbo ("Dino heard"), possessivo ("Ravan's face") ou fala ("Dino:"). */
const VERBO_RE = /^(?:is|was|has|had|does|did|can|could|will|would|says|said|took|ran|sat|saw|went|got|felt|came|heard|opened|stood|looked|stares?|rolls?|smiles?|cries|screams?|laughs?|turns?|walks?|runs?|finds?|found|knows|knew|wants|loves|hates|lives|lived|sees|hears|thinks|thought|feels|holds|held|takes|gives|gave|makes|made|asks|asked|answers|whispers|shouts|jumps|flies|flew|swims|hides|hid|waits|sleeps|wakes|woke|[a-z]{3,}(?:ed|s))\b/

const limpa = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const baixa = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'")

/** FNV-1a de 32 bits: o mesmo nome escolhe sempre o mesmo traço (determinístico, como lib/cinematic/elencoDaHistoria). */
function hash(texto: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}
function escolhe(lista: readonly string[], semente: number, usados: Set<string>): string {
  for (let i = 0; i < lista.length; i++) { const op = lista[(semente + i) % lista.length]; if (!usados.has(op)) { usados.add(op); return op } }
  return lista[semente % lista.length]
}
const CORES = ['bright green', 'sky blue', 'warm orange', 'soft purple', 'sunny yellow', 'teal']
const BARRIGA = ['a cream belly', 'a pale yellow belly', 'a white chest patch', 'a lighter belly']
const CABELO = ['short dark hair', 'messy brown hair', 'curly black hair', 'straight sandy-blond hair', 'wavy chestnut hair', 'short reddish hair']
const ROUPA_CRIANCA = ['a red t-shirt and blue shorts', 'a yellow hoodie and dark jeans', 'a green striped shirt and khaki shorts', 'a blue jacket over a white t-shirt', 'a purple sweater and grey trousers']
const ROUPA_ADULTO = ['a dark blue jacket over a grey t-shirt', 'a brown leather jacket and dark jeans', 'a white shirt with rolled sleeves and dark trousers', 'an olive field jacket and jeans', 'a grey wool coat and a black scarf']
const ROSTO = ['round face and big expressive eyes', 'narrow face and sharp eyes', 'freckles and a small nose', 'thick eyebrows and a warm smile', 'high cheekbones and dark eyes']

const FEM_RE = /\b(?:girl|woman|queen|princess|mother|mom|grandmother|sister|daughter|heroine|witch|mermaid|fairy|bride|widow|nurse|she|her|hers|herself)\b/i
const MASC_RE = /\b(?:boy|man|king|prince|father|dad|grandfather|brother|son|hero|wizard|cowboy|monk|priest|groom|he|him|his|himself)\b/i
const CRIANCA_RE = /\b(?:boy|girl|kid|child|baby|toddler|little|young|teen|teenager|student)\b/i
const VELHO_RE = /\b(?:old|elderly|grandmother|grandfather|grandma|grandpa|veteran|senior)\b/i

// KINEO-PRONOME-DO-OBJETO-1212 — "Peruggia tried selling her in Florence": o "her" é o QUADRO. Quando o roteiro tem uma coisa que o inglês chama de
// "her" (quadro, navio, estátua…), o "her" OBJETO (seguido de preposição, pontuação ou fim) deixa de contar como gênero do personagem; o possessivo
// ("raised her sword") e o "she" continuam contando. Sem essa coisa no roteiro, nada muda. E o ofício composto diz o gênero ("an Italian handyman").
const COISA_ELA_RE = /\b(?:painting|paintings|portrait|canvas|masterpiece|artwork|picture|statue|sculpture|ship|boat|yacht|vessel|schooner|steamer|liner|car|plane|locomotive|guitar|violin|mona lisa|gioconda)\b/i
const HER_OBJETO_RE = /\bher(?=\s*(?:[.,;:!?…]|$|\s(?:in|into|to|at|on|off|out|away|back|again|across|past|through|from|for|with|over|under|down|up|around|home|abroad|safely)\b))/gi
/** O texto sem o "her" objeto quando o roteiro tem uma coisa que o inglês chama de "her"; senão, o mesmo texto. */
export function semHerDeCoisa(texto: string, roteiro: string): string {
  return COISA_ELA_RE.test(roteiro) ? texto.replace(HER_OBJETO_RE, 'it') : texto
}

function generoDe(texto: string): 'man' | 'woman' | null {
  const f = (texto.match(/\b(?:she|her|hers|herself|girl|woman|sister|daughter|mother|queen|princess|policewoman|businesswoman|noblewoman|chairwoman|saleswoman|horsewoman|craftswoman)\b/gi) ?? []).length // KINEO-PRONOME-DO-OBJETO-1212 (ofícios)
  const m = (texto.match(/\b(?:he|him|his|himself|boy|man|brother|son|father|king|prince|handyman|fisherman|policeman|businessman|craftsman|workman|nobleman|chairman|salesman|fireman|postman|watchman|gentleman|horseman|clergyman|statesman|woodsman|seaman)\b/gi) ?? []).length // KINEO-PRONOME-DO-OBJETO-1212 (ofícios)
  return f > m ? 'woman' : m > f ? 'man' : null
}

/** As frases do roteiro que citam o nome (janela para espécie e pronomes). */
function frasesCom(texto: string, nome: string): string[] {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(nome)}(?![\\p{L}\\p{N}])`, 'iu')
  return texto.split(/(?<=[.!?…])\s+|\n+/).filter((f) => re.test(f))
}

/** As palavras coladas ao nome (12 antes, 25 depois — "little Dino", "Ravan rolls his"): é delas que saem idade e gênero do nomeado. */
function janelasDoNome(texto: string, nome: string): string {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(nome)}(?![\\p{L}\\p{N}])`, 'giu')
  const janelas: string[] = []
  for (const m of texto.matchAll(re)) janelas.push(texto.slice(Math.max(0, (m.index ?? 0) - 12), (m.index ?? 0) + nome.length + 25))
  return janelas.join(' ')
}

/** Tipo pelo que o roteiro diz perto do nome (e, sem pista, pelo roteiro inteiro); humano por padrão. */
function tipoDoNome(texto: string, nome: string): { tipo: TipoDePersonagem; especie: string | null } {
  const perto = frasesCom(texto, nome).join(' ')
  const nomeBaixo = nome.toLowerCase()
  // "Dino" é apelido de dinossauro; "Leo the Lion"
  const pelaForma = CRIATURA_RE.exec(nomeBaixo) ?? ANIMAL_RE.exec(nomeBaixo)
  for (const fonte of [perto, texto]) {
    const c = CRIATURA_RE.exec(fonte)
    if (c) return { tipo: 'criatura', especie: c[1].toLowerCase() === 'dino' ? 'dinosaur' : c[1].toLowerCase() }
    const a = ANIMAL_RE.exec(fonte)
    if (a) return { tipo: 'animal', especie: a[1].toLowerCase() }
    if (PESSOA_RE.test(fonte)) break
  }
  if (pelaForma) { const e = pelaForma[1].toLowerCase(); return { tipo: CRIATURA_RE.test(e) ? 'criatura' : 'animal', especie: e === 'dino' ? 'dinosaur' : e } }
  return { tipo: 'humano', especie: null }
}

/** A descrição canônica determinística de um personagem (mesmo roteiro → mesmo texto). */
/** KINEO-PROTAGONISTA-SEEDANCE-0111 — exportada: o elenco semântico (lib/cinematic/elencoSemantico) gera a ficha com o MESMO gerador. */
export function canonicaDeterministica(nome: string, tipo: TipoDePersonagem, especie: string | null, contexto: string, usados: Set<string>): string {
  const h = hash(nome.toLowerCase())
  if (tipo !== 'humano') {
    // KINEO-JUIZ-REFAZ-2810 — era o MASCOTE: `${nome}, a ${porte} ${cor} ${especieTxt} with ${barriga}, big round friendly eyes and a short tail, no clothes` — o Krishna "small and chubby soft purple demon with a cream belly" de 27/10 era literalmente este texto. Agora a anatomia da espécie (lib/cinematic/seresFieis); o fofo só quando o roteiro é de criança (a mesma pista que decidia o porte).
    const cor = escolhe(CORES, h, usados)
    void BARRIGA // KINEO-JUIZ-REFAZ-2810 — a barriga de cor fazia parte do mascote; a lista fica para o casting (lerCasting a reconhece), a ficha não a usa mais
    const infantil = CRIANCA_RE.test(contexto) || /\b(?:tiny|little|small|baby)\b/i.test(contexto) // KINEO-JUIZ-REFAZ-2810
    const corDita = new RegExp(`\\b(red|blue|green|yellow|purple|violet|orange|pink|brown|black|white|gray|grey|golden|gold|silver|teal|turquoise|lilac|crimson|scarlet|indigo|magenta)\\s+(?:[a-z-]+\\s+)?(?:${especie ? escapaRe(especie) + '|' : ''}${escapaRe(nome)})\\b`, 'i').exec(contexto)?.[1]?.toLowerCase() ?? null // KINEO-JUIZ-REFAZ-2810 — só a cor colada ao ser ("the blue dragon Mishu"), nunca a da "golden light" da frase
    return descricaoFielDoSer({ nome, tipo, especie, corDita, corSorteada: cor, pequeno: infantil, infantil }) // KINEO-JUIZ-REFAZ-2810
  }
  // idade e gênero vêm do PRÓPRIO papel ("young man", "little girl") ou, no nome, das palavras coladas a ele — nunca de
  // outra pessoa da mesma frase (o Ravan não vira menino porque "a sad Indian boy" está na frase dele)
  const papel = contexto.split(' | ')[0]
  const genero = generoDe(papel) ?? generoDe(contexto)
  const crianca = /\b(?:boy|girl|kid|child|baby|toddler|little|tiny)\b/i.test(papel)
  const adolescente = /\b(?:teen|teenager|student)\b/i.test(papel)
  const jovem = /\b(?:young|younger)\b/i.test(papel)
  const velho = VELHO_RE.test(papel)
  const idade = crianca ? 'about nine years old' : adolescente ? 'about sixteen years old' : jovem ? 'in their early twenties' : velho ? 'in their late sixties' : 'in their early thirties'
  const pessoa = genero === 'woman' ? (crianca ? 'girl' : velho ? 'elderly woman' : 'woman') : genero === 'man' ? (crianca ? 'boy' : velho ? 'elderly man' : 'man') : crianca ? 'child' : 'person'
  const cabelo = escolhe(CABELO, h, usados)
  const rosto = escolhe(ROSTO, h >>> 2, usados)
  const roupa = escolhe(crianca ? ROUPA_CRIANCA : ROUPA_ADULTO, h >>> 4, usados)
  return `${nome}, a ${pessoa} ${idade} with ${cabelo}, ${rosto}, wearing ${roupa}`
}

/** Candidatos a nome: maiúscula fora de início de frase OU com papel de sujeito/possessivo/fala. */
function nomesDoRoteiro(script: string): string[] {
  const texto = semRotulosDeSecao(script.replace(/\[[^\]]*\]/g, ' ')) // KINEO-ELENCO-MARCADOR-2910
  const contagem = new Map<string, { atua: number; total: number }>()
  const re = /(^|[^\p{L}\p{N}'’])(\p{Lu}[\p{Ll}]{2,})(?:'s|’s)?(?=($|[^\p{L}\p{N}]))/gu
  for (const m of texto.matchAll(re)) {
    const nome = m[2]
    if (NAO_NOME.has(nome.toLowerCase()) || (PALAVRAS_DE_SECAO as readonly string[]).includes(nome.toLowerCase()) || GRUPOS_NAO_NOME.includes(nome.toLowerCase()) || PALAVRAS_NUNCA_NOME.includes(nome.toLowerCase())) continue // KINEO-ELENCO-MARCADOR-2910 // KINEO-CITADO-NAO-AGE-0311 // KINEO-SO-GENTE-NA-FICHA-0411
    const fim = (m.index ?? 0) + m[0].length
    const depois = texto.slice(fim, fim + 40).replace(/^[\s]+/, '')
    const possessivo = /(?:'s|’s)$/.test(m[0])
    const fala = /^:/.test(depois)
    const verbo = VERBO_RE.test(depois)
    const adjetivo = new RegExp(`^(?:${PESSOAS}|${ANIMAIS}|${CRIATURAS}|effigy|village|city|street|food|dish|style|flag|border|army|empire|temple|ocean|river|forest)s?\\b`, 'i').test(depois)
    const atual = contagem.get(nome) ?? { atua: 0, total: 0 }
    atual.total += 1
    if ((possessivo || fala || verbo) && !adjetivo) atual.atua += 1
    contagem.set(nome, atual)
  }
  return [...contagem.entries()].filter(([, c]) => c.atua >= 1 && c.total >= 2).sort((a, b) => b[1].atua - a[1].atua || b[1].total - a[1].total).map(([n]) => n)
}

/**
 * O elenco determinístico do roteiro: até 2 personagens, o 1º é o protagonista. Nome com papel de sujeito/possessivo/fala
 * primeiro; senão (ou além), o protagonista sem nome ("a sad Indian boy"). A ficha do autor (deriveExplicitCharacter) vira a
 * canônica do protagonista. Roteiro sem personagem → [].
 */
// KINEO-ELENCO-PROVA-DE-GENTE-1211 — espelho de elencoEpoca.nomeDeEspecie (sem import: os guardiões carregam este arquivo com módulos fixos)
const NOME_DE_ESPECIE_1211 = /^\p{Lu}\p{Ll}{2,}(?:saurus|sauros|raptor|ceratops|odon|therium|pithecus|mimus|titan|venator|suchus|pteryx|nychus|dactylus|rhynchus|cephale|lophus)$/u
/** KINEO-ELENCO-PROVA-DE-GENTE-1211 — o nome caiu no "humano por padrão": há prova de gente perto dele? Papel de pessoa colado ao nome,
 *  ou pronome/papel com gênero na frase do nome ou na seguinte ("Luca moved in. After three days he…"). Sem prova = fora do elenco. */
function temProvaDeGente(semTags: string, nome: string, generoDoNome?: (nome: string) => 'man' | 'woman' | null): boolean {
  if (PESSOA_RE.test(janelasDoNome(semTags, nome))) return true
  if (new RegExp(`(?<![\\p{L}])(?:dr|mr|mrs|ms|miss|sir|madam|lady|lord|professor|prof|uncle|aunt|grandma|grandpa|sr|sra|dona|seu|señor|señora|signor|signora|herr|frau)\\.?\\s+${escapaRe(nome)}(?![\\p{L}\\p{N}])`, 'iu').test(semTags)) return true // título colado ao nome ("Dr. Smith")
  const fs = semTags.split(/(?<=[.!?…])\s+|\n+/)
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(nome)}(?![\\p{L}\\p{N}])`, 'iu')
  const perto = fs.flatMap((f, i) => (re.test(f) ? [f, fs[i + 1] ?? ''] : [])).join(' ')
  // a folha lê o pedido na língua ORIGINAL (a camada elencoEpoca lê a tradução): pronome pessoal de 3ª pessoa das línguas do catálogo também prova gente
  return generoDe(perto) !== null || PRONOME_DE_GENTE_1211.test(perto) || (!!generoDoNome && generoDoNome(nome) !== null) // + o primeiro nome da tabela fixa (Amna, Gabriel…: elencoEpoca.generoDoNome, por injeção — este arquivo não importa a camada de época)
}
const PRONOME_DE_GENTE_1211 = /(?<![\p{L}\p{N}])(?:ele|ela|dele|dela|él|ella|lui|lei|egli|ella|er|ihm|ihn|il|elle|он|она|его|её|ему|ей|його|її|він|вона|ona)(?![\p{L}\p{N}])/iu // KINEO-ELENCO-PROVA-DE-GENTE-1211 — pt, es, it, de, fr, ru, uk, pl/cs; ambíguo só AUMENTA a prova (fica no elenco, como hoje)
export type ProvaDeGenteDaFolha = boolean | { generoDoNome?: (nome: string) => 'man' | 'woman' | null } // KINEO-ELENCO-PROVA-DE-GENTE-1211
export function elencoDeterministico(script: string, provaDeGente: ProvaDeGenteDaFolha = false): FichaDePersonagem[] { // KINEO-ELENCO-PROVA-DE-GENTE-1211: provaDeGente (falso = byte a byte o de antes)
  const bruto = limpa(semRotulosDeSecao(String(script ?? ''))).slice(0, 8000) // KINEO-ELENCO-MARCADOR-2910 — limpa antes de perder as quebras que delimitam seções.
  if (!bruto) return []
  // as janelas e as frases leem o texto SEM as tags [Pexels: …] (a tag "cartoon boy shock" colada ao "Ravan:" fazia o Ravan virar menino);
  // o tipo ainda lê o texto inteiro (a tag "dinosaur blanket" é a única pista de espécie do Dino)
  const semTags = limpa(bruto.replace(/\[[^\]]*\]/g, ' '))
  const usados = new Set<string>()
  const elenco: FichaDePersonagem[] = []
  const personificados = nomesPersonificados(semTags) // KINEO-SERES-PERSONIFICADOS-3010
  for (const nome of nomesDoRoteiro(bruto)) {
    if (elenco.length >= PERSONAGEM_MAX_PERSONAGENS) break
    if (nomeSoCitado(semTags, nome, VERBO_RE)) continue // KINEO-CITADO-NAO-AGE-0311 — "A mystery woman filmed Kennedy's assassination": Kennedy é citado; a protagonista sem nome entra logo abaixo
    // KINEO-SERES-PERSONIFICADOS-3010 — "Broccoli opens his eyes": a ficha é o brócolis com rosto, nunca um homem de cabelo cacheado
    if (personificados.has(nome.toLowerCase())) { elenco.push({ nome, nucleo: nome, tipo: 'criatura', canonica: descricaoDoSerPersonificado(nome, nome), origem: 'deterministica', protagonista: elenco.length === 0, genero: null }); continue }
    if (provaDeGente && NOME_DE_ESPECIE_1211.test(nome)) continue // KINEO-ELENCO-PROVA-DE-GENTE-1211 — gênero científico é o bicho, nunca ficha de gente
    // KINEO-ELENCO-PROVA-DE-GENTE-1211 — "giant tortoise", "giant squid": "giant" colado a outra palavra que não é verbo é ADJETIVO, não o ser
    // "giant" (a ficha dele é rosto, mãos e roupa de pano). O verbo continua sendo o ser ("The giant eggs him on", a regra do gigante de 11/11).
    const { tipo, especie } = tipoDoNome(provaDeGente ? bruto.replace(/\bgiants?\s+([a-z]{3,})\b/gi, (m, w: string) => (VERBO_RE.test(w.toLowerCase()) ? m : w)) : bruto, nome)
    if (provaDeGente && tipo === 'humano' && !temProvaDeGente(semTags, nome, typeof provaDeGente === 'object' ? provaDeGente.generoDoNome : undefined)) continue // KINEO-ELENCO-PROVA-DE-GENTE-1211 — sem prova de gente, nada de cabelo/rosto/roupa inventados
    const semTagsGenero = semHerDeCoisa(semTags, semTags) // KINEO-PRONOME-DO-OBJETO-1212 — o "her" do quadro não vira gênero do Peruggia
    const contexto = `${janelasDoNome(semTagsGenero, nome)} | ${frasesCom(semTagsGenero, nome).join(' ')}`
    const canonica = canonicaDeterministica(nome, tipo, especie, contexto, usados)
    elenco.push({ nome, nucleo: nome, tipo, canonica, origem: 'deterministica', protagonista: elenco.length === 0, genero: tipo === 'humano' ? generoDe(janelasDoNome(semTagsGenero, nome)) ?? generoDe(contexto) : null })
  }
  if (elenco.length < PERSONAGEM_MAX_PERSONAGENS) {
    const achado = papelSemNome2612(semTags) // KINEO-FICHA-LIMPA-2612
    if (achado) {
      const { papel } = achado, m = { index: achado.index }
      const nucleo = papel.split(' ').pop()!.toLowerCase()
      // KINEO-ELENCO-PROVA-DE-GENTE-1211 — "Argentinosaurus was 35 meters long — a huge giant": com um nome de gênero científico no texto, "giant"
      // é o tamanho DESSE bicho, não um gigante de rosto, mãos e roupa de pano (o ser que a ficha de "giant" desenha)
      const giganteDoBicho = provaDeGente && nucleo === 'giant' && nomesDoRoteiro(bruto).concat(semTags.match(/\p{Lu}\p{Ll}{2,}/gu) ?? []).some((n) => NOME_DE_ESPECIE_1211.test(n))
      const jaTem = giganteDoBicho || elenco.some((e) => baixa(e.canonica).includes(nucleo) || e.nucleo.toLowerCase() === nucleo) // KINEO-ELENCO-PROVA-DE-GENTE-1211: giganteDoBicho
      if (!jaTem) {
        const tipo: TipoDePersonagem = CRIATURA_RE.test(nucleo) ? 'criatura' : ANIMAL_RE.test(nucleo) ? 'animal' : 'humano'
        const contexto = `${papel} | ${frasesCom(semTags, nucleo).join(' ')}`
        const genero = tipo === 'humano' ? generoDe(contexto) : null
        const det = canonicaDeterministica(`the ${papel.toLowerCase()}`, tipo, tipo === 'humano' ? null : nucleo, contexto, usados)
        const ficha: FichaDePersonagem = { nome: `the ${papel.toLowerCase()}`, nucleo, tipo, canonica: det, origem: 'deterministica', protagonista: elenco.length === 0, genero }
        // o protagonista sem nome entra na FRENTE quando aparece antes do nomeado (o Ravan vem depois do menino)
        const primeiroNomeado = elenco[0] ? semTags.search(new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(elenco[0].nome)}(?![\\p{L}\\p{N}])`, 'iu')) : -1
        if (elenco[0] && (m.index ?? 0) < primeiroNomeado) { elenco[0].protagonista = false; ficha.protagonista = true; elenco.unshift(ficha) } else elenco.push(ficha)
      }
    }
  }
  // KINEO-ELENCO-MARCADOR-2910 — "the little girl's teddy bear" inclui a menina na ficha; mantém o teto de folhas existente.
  for (const pessoa of pessoasPossessivas(semTags)) {
    if (elenco.some((f) => f.nucleo === pessoa.nucleo)) continue
    if (elenco.length >= PERSONAGEM_MAX_PERSONAGENS) break
    elenco.push({ nome: `the ${pessoa.papel}`, nucleo: pessoa.nucleo, tipo: 'humano', canonica: pessoa.descricao, origem: 'deterministica', protagonista: elenco.length === 0, genero: pessoa.genero })
  }
  const autor = deriveExplicitCharacter(bruto)
  if (autor && elenco[0]) {
    const p = elenco.find((e) => e.protagonista) ?? elenco[0]
    p.canonica = p.tipo === 'humano' || !/\b(?:man|woman|boy|girl)\b/i.test(autor) ? `${p.nome}, ${autor}` : p.canonica
    if (p.canonica.startsWith(`${p.nome}, ${autor}`)) p.origem = 'autor'
  }
  return elenco
}

// ═══ FICHA-VESTE-A-HISTORIA-3112 ═══
// Quem não teve a roupa descrita ganhava uma destas roupas de hoje no rascunho, e quem escreve a ficha a copiava: monge de jaqueta de couro, astronauta de camisa social.
// Ligado, o rascunho vai sem ela e a mesma chamada veste a pessoa pelo ofício, lugar, época e clima da história. Se a chamada falha, vale o rascunho inteiro, como antes.
export type ModoFichaVeste3112 = 'off' | 'internal' | 'public'
export const FICHA_VESTE_A_HISTORIA_3112: ModoFichaVeste3112 = 'public' // 31/12: 24 historias medidas em producao
/** As roupas sorteadas da camada de época (elencoEpoca.ts). Sem import: os guardiões carregam este arquivo com módulos fixos. O guardião confere as duas listas. */
export const ROUPAS_DA_EPOCA_3112 = ['a red tunic and blue trousers', 'a yellow dress with a small embroidered collar', 'a green striped shirt and khaki shorts', 'a blue jacket over a white shirt', 'a purple sweater and grey trousers',
  'a dark blue jacket over a grey shirt', 'a brown coat and dark trousers', 'a white shirt with rolled sleeves and dark trousers', 'an olive jacket and plain trousers', 'a grey wool coat and a dark scarf',
  'a long loose cream tunic and a woven shawl', 'a brown cardigan over a white shirt', 'a grey waistcoat and a wool cap', 'a long dark coat and a flat cap'] as const
const ROUPA_SORTEADA_3112_RE = new RegExp(`,?\\s+wearing\\s+(?:${[...ROUPA_CRIANCA, ...ROUPA_ADULTO, ...ROUPAS_DA_EPOCA_3112].map(escapaRe).join('|')})(?=\\s*(?:[;,.]|$))`, 'i')
/** Criança e adolescente seguem com a roupa de hoje no rascunho: ali ela também é proteção. */
const MENOR_NO_RASCUNHO_3112_RE = /\b(?:girl|boy|child|kid|baby|toddler|teen\w*|student|about (?:nine|sixteen) years old)\b/i
/** O rascunho de adulto sem a roupa sorteada. Ficha do autor, menor, bicho, criatura e figurino de época ficam como estão. */
export const rascunhoSemRoupa3112 = (e: Pick<FichaDePersonagem, 'tipo' | 'origem' | 'canonica'>): string => (e.tipo === 'humano' && e.origem !== 'autor' && !MENOR_NO_RASCUNHO_3112_RE.test(e.canonica.split(/ wearing /i)[0]) ? e.canonica.replace(ROUPA_SORTEADA_3112_RE, '') : e.canonica)
const REGRA_DA_ROUPA_3112 = 'A human draft that names no outfit needs one from you: dress that person for THIS story, from their job, place, century and weather (scrubs for a night nurse, a habit for a monk, a flight suit for an astronaut in orbit, a wool tunic for a medieval villager). If the script or the request says what they wear, keep exactly those garments. If it says nothing about job, place or time, choose plain everyday clothes. Keep every outfit modest. '
// ═══ 2. O CASTING (gpt-4o-mini refina a descrição; a rede fica no chamador) ═══════════════════════════════════════
export function mensagensDoCasting(script: string, elenco: ReadonlyArray<FichaDePersonagem>, veste = false /* FICHA-VESTE-A-HISTORIA-3112 */): Array<{ role: 'system' | 'user'; content: string }> {
  const lista = elenco.map((e) => `- ${e.nome} (${e.tipo === 'humano' ? 'human' : e.tipo === 'animal' ? 'animal' : 'creature'}): draft "${veste ? rascunhoSemRoupa3112(e) : e.canonica}"`).join('\n')
  return [
    {
      role: 'system',
      content:
        'You are the casting director of a short narrated film. For EACH listed character, write ONE canonical visual description in English (25-45 words) that an image model can reproduce identically in every scene: species or human; apparent age; body size and shape; skin/fur/scale colour; hair; eyes; ONE fixed outfit with colours (or "no clothes" for animals); one distinctive detail. ' +
        (veste ? REGRA_DA_ROUPA_3112 : '') +
        'Keep the character NAME and the species/human kind exactly as listed. Use the script only to pick what fits the story (era, culture, mood); never invent a second character, never describe the scene or the action, never use the words "reference", "photo" or "same". ' +
        'Reply ONLY with JSON: {"characters":[{"name":"<as listed>","description":"<25-45 words>"}]}',
    },
    { role: 'user', content: `SCRIPT:\n${limpa(script).slice(0, 2400)}\n\nCHARACTERS:\n${lista}` },
  ]
}

/** Lê a resposta do casting: só descrições de nomes listados, 12-70 palavras, sem termo de referência. Qualquer dúvida → a determinística fica. */
export function lerCasting(raw: string, elenco: ReadonlyArray<FichaDePersonagem>): FichaDePersonagem[] {
  let parsed: unknown
  try { parsed = JSON.parse(String(raw ?? '')) } catch { return elenco.map((e) => ({ ...e })) }
  const lista = parsed && typeof parsed === 'object' && Array.isArray((parsed as { characters?: unknown }).characters) ? ((parsed as { characters: unknown[] }).characters) : []
  return elenco.map((e) => {
    const item = lista.find((c) => c && typeof c === 'object' && typeof (c as { name?: unknown }).name === 'string' && limpa((c as { name: string }).name).toLowerCase() === e.nome.toLowerCase()) as { description?: unknown } | undefined
    const d = item && typeof item.description === 'string' ? limpa(item.description).replace(/[\s.;,]+$/, '') : ''
    const palavras = d ? d.split(' ').length : 0
    if (!d || palavras < 12 || palavras > 70 || /\b(?:reference|photo|same|scene)\b/i.test(d)) return { ...e }
    if (e.origem === 'autor') return { ...e }
    // criatura/animal descrita como gente ("a little boy with a dinosaur plush") não passa; "the size of a child" é tamanho, não espécie
    const humanoNaDescricao = /\b(?:man|woman|boy|girl|person|teen|teenager|elderly|human|lady|guy)\b/i.test(d) || (e.tipo === 'humano' && /\bchild\b/i.test(d))
    const especie = e.tipo === 'humano' ? humanoNaDescricao : new RegExp(`\\b(?:${ANIMAIS}|${CRIATURAS})s?\\b`, 'i').test(d) && !humanoNaDescricao
    if (!especie) return { ...e }
    const semNome = d.replace(new RegExp(`^${escapaRe(e.nome)}[\\s,:-]*(?:is\\s+)?`, 'i'), '')
    return { ...e, canonica: `${e.nome}, ${semNome.charAt(0).toLowerCase()}${semNome.slice(1)}`, origem: 'modelo' }
  })
}

/**
 * Uma chamada por filme (só quando a folha está ligada): refina as descrições; falhou (sem chave, prazo, HTTP, JSON) → o
 * elenco determinístico, igual. `fetchImpl` existe para o guardião offline.
 */
export async function elencoComCasting(script: string, elenco: ReadonlyArray<FichaDePersonagem>, opts?: { timeoutMs?: number; fetchImpl?: typeof fetch; apiKey?: string }): Promise<{ elenco: FichaDePersonagem[]; casting: 'modelo' | 'falhou' | 'sem_chave' | 'sem_elenco'; ms: number }> {
  const t0 = Date.now()
  if (elenco.length === 0) return { elenco: [], casting: 'sem_elenco', ms: 0 }
  const key = opts?.apiKey ?? (typeof process !== 'undefined' ? process.env.OPENAI_API_KEY : undefined)
  if (!key) return { elenco: elenco.map((e) => ({ ...e })), casting: 'sem_chave', ms: 0 }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts?.timeoutMs ?? PERSONAGEM_CASTING_PRAZO_MS)
  try {
    const doFetch = opts?.fetchImpl ?? fetch
    const res = await doFetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: PERSONAGEM_CASTING_MODELO, temperature: 0, max_tokens: 400, response_format: { type: 'json_object' }, messages: mensagensDoCasting(script, elenco) }),
    })
    if (!res.ok) return { elenco: elenco.map((e) => ({ ...e })), casting: 'falhou', ms: Date.now() - t0 }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const lido = lerCasting(data.choices?.[0]?.message?.content ?? '', elenco)
    return { elenco: lido, casting: lido.some((e) => e.origem === 'modelo') ? 'modelo' : 'falhou', ms: Date.now() - t0 }
  } catch {
    return { elenco: elenco.map((e) => ({ ...e })), casting: 'falhou', ms: Date.now() - t0 }
  } finally {
    clearTimeout(timer)
  }
}

// ═══ 3. A FOLHA (o prompt da imagem de referência) ═══════════════════════════════════════════════════════════════
/** O prompt da folha: corpo inteiro, de frente, pose neutra, fundo liso, no look do filme. Uma folha por personagem. */
// KINEO-FICHA-SEM-NOME-2511 [CEO 25/11, Bolt addef2b6 e ab9a1d7a: duas folhas com o nome "Bolt", duas com cabeça de cachorro] — a classe da regra de 14/11
// (nome de personagem de marca não vai ao motor). PROVADO pela sonda (25/11 04:02, 2 de 2 sementes): com "Bolt" o FLUX desenha bicho, sem ele o robô do autor.
// Volta 4 [CEO 25/11 05:02, docs/semana-2/DECISAO-FICHA-SEM-NOME-2511.md: o código NÃO adivinha o ser — a regra do sujeito errou uma frase por volta]:
// cada ocorrência do nome próprio FORA das aspas do autor (inteiro, e cada parte com maiúscula de 3+ letras, com fronteira de palavra e o hífen como parte
// da palavra) vira "this character" ("Bolt's" → "this character's"); gente com gênero conhecido no elenco, "this male character" / "this female character"
// — sem idade, sem profissão. Quem diz o que o personagem É continua sendo a descrição do autor, que segue inteira. O texto entre aspas (retas e curvas)
// nunca é tocado; papel sem nome próprio ("the boy", "The Captain") fica. Só a folha muda: as cenas, o crítico, a fala e o Kling seguem com o nome.
// Sem o pedido (semNome falso) = byte a byte o de antes.
// Volta 5 [CEO 25/11, sonda 2 às 05:31: "this character" deu o robô certo (2 de 2) e o Elias certo, mas a Mara SEM gênero virou um rapaz; com "this
// female character" saiu a moça do filme]: a troca só onde está provada — bicho e criatura, "this character"; gente COM gênero no elenco, "this male /
// female character"; gente SEM gênero conhecido MANTÉM O NOME (a ficha é byte a byte a de hoje). O gênero nunca é deduzido do nome.
export const PESSOAS_DA_FOLHA = PESSOAS // KINEO-FICHA-SEM-NOME-2511 — a lista de gente, lida pelo conferente da folha (o ser "person")
/** KINEO-FICHA-LIMPA-2612 — o papel de quem não tem nome: artigo + até 3 qualificadores + o SER, e para ali. A expressão de antes é "i", então o seu [A-Z][a-z]+ aceitava qualquer palavra: "A boy pedals his grandfather's
 *  bicycle" virava "the boy pedals his grandfather" e "A baker hugs his son", "the baker hugs his son". Maiúscula aqui é maiúscula; "robot dog" e "boy king" (dois seres colados) seguem inteiros. */
const DEPOIS_DO_SER_2612 = SEM_NOME_RE.source.split(`${CRIATURAS}))\\b`)[1] ?? '' // o que não pode vir depois do ser ("a ghost flight"), lido da expressão de sempre
const SER_2612 = new RegExp('^(?:' + PESSOAS + '|' + ANIMAIS + '|' + CRIATURAS + ')$', 'i')
/** Entre o artigo e o ser cabe qualquer adjetivo ("the old bearded sailor"), nunca verbo, possessivo ou palavra de ligação. */
const NUNCA_QUALIFICA_2612 = /^(?:his|her|hers|their|its|my|your|our|a|an|the|this|that|these|those|and|or|but|of|to|in|on|at|by|with|for|from|as|into|over|under|who|which|when|while|is|was|are|were|be|been|has|had|have|he|she|they|it|not|no|took|gave|made|found|met|saw|left|lost|kept|told|sent|led|hid|held|brought|caught|taught|became|came|went|ran|won|said|heard|knew|felt|let|put|hit|cut|set|shot|fed|broke|chose|drew|drove|threw|wore|wrote|stole)$/i
const qualifica2612 = (w: string): boolean => /^[A-Za-z]+$/.test(w) && !NUNCA_QUALIFICA_2612.test(w) && (/^[A-Z]/.test(w) || !/s$/.test(w) || /(?:ous|less|ss|us)$/.test(w))
export function papelSemNome2612(texto: string): { papel: string; index: number } | null {
  for (const a of texto.matchAll(/(?<![\p{L}])(?:a|an|the)\s+/giu)) {
    const ws = [...texto.slice(a.index + a[0].length, a.index + a[0].length + 120).matchAll(/[A-Za-z][A-Za-z-]*|[^\sA-Za-z]+/g)].slice(0, 6).map((m) => m[0])
    let k = 0
    while (k < 3 && k < ws.length && !SER_2612.test(ws[k]) && qualifica2612(ws[k])) k++
    if (!SER_2612.test(ws[k] ?? '')) continue
    while (k + 1 < ws.length && SER_2612.test(ws[k + 1])) k++
    if (PESSOA_RE.test(ws[k]) && coladoNaCoisa2612(ws[k], ws.slice(k + 1).join(' '))) continue // KINEO-PAPEL-DE-BICHO-2612 — "the king cobra", "a cowboy hat"
    const papel = ws.slice(0, k + 1).join(' ')
    // o ser usado como adjetivo ("a ghost flight", "a giant squid") continua fora
    if (!new RegExp('^(?:a|an|the)\\s+' + papel.split(' ').map(escapaRe).join('\\s+') + '\\b' + DEPOIS_DO_SER_2612, 'i').test(texto.slice(a.index))) continue
    return { papel, index: a.index }
  }
  return null
}
/** O que entra no lugar do nome na folha: "this character", ou o gênero que o elenco conhece, só para gente. */
export function quemNaFolha(ficha: Pick<FichaDePersonagem, 'tipo'> & { genero?: FichaDePersonagem['genero'] }): string {
  if (ficha.tipo === 'humano' && ficha.genero === 'man') return 'this male character'
  if (ficha.tipo === 'humano' && ficha.genero === 'woman') return 'this female character'
  return 'this character'
}
export function canonicaSemNome(ficha: Pick<FichaDePersonagem, 'nome' | 'canonica' | 'tipo'> & { genero?: FichaDePersonagem['genero'] }): string {
  const nome = limpa(ficha.nome), c = String(ficha.canonica ?? '')
  if (!/^\p{Lu}/u.test(nome) || /^the\s/i.test(nome)) return c
  if (ficha.tipo === 'humano' && ficha.genero !== 'man' && ficha.genero !== 'woman') return c // volta 5: gente sem gênero conhecido fica com o nome
  const partes = [nome, ...nome.split(' ').filter((p) => p.length >= 3 && /^\p{Lu}/u.test(p) && p !== nome)]
  const fonte = `(?<![\\p{L}\\p{N}-])(?:${partes.map(escapaRe).join('|')})(?![\\p{L}\\p{N}-])`
  const quem = quemNaFolha(ficha)
  return c.split(/("[^"]*"|“[^”]*”)/).map((p, i) => (i % 2 === 0 ? p.replace(new RegExp(fonte, 'gu'), quem) : p)).join('') // ímpares = o texto do autor, intocado
}
// KINEO-POSE-FOLHA-BICHO-0412 [CEO 04/12, V11] — a folha de referência não pede "from head to feet, standing" para peixe, ave, cobra, crustáceo, bicho de quatro patas ou objeto/criatura não bípede.
// Para 'humano' (ou chave desligada): byte a byte a origin/main.
export const POSE_FOLHA_BICHO_0412: boolean = true // desligar = false
const AQUATICO_EXTRA_0412_RE = /\b(?:seahorses?|starfish(?:es)?|manatees?|narwhals?|seals?|walrus(?:es)?|mermaids?)\b/
const QUADRUPEDE_CRIATURA_0412_RE = /\b(?:dragons?|unicorns?|griffins?)\b/
const POSE_HUMANO_FOLHA_0412 = 'Full body visible from head to feet, standing, facing the camera, neutral relaxed pose, centered, plain light grey studio background, soft even lighting, '

export function poseDaFolha0412(ficha: Pick<FichaDePersonagem, 'tipo' | 'nome' | 'nucleo' | 'canonica'>, ativo: boolean = POSE_FOLHA_BICHO_0412): string {
  if (!ativo || ficha.tipo === 'humano') return POSE_HUMANO_FOLHA_0412
  const texto = `${ficha.nome ?? ''} ${ficha.nucleo ?? ''} ${ficha.canonica ?? ''}`
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (PEIXE_0312_RE.test(texto) || CETACEO_0312_RE.test(texto) || AQUATICO_EXTRA_0412_RE.test(texto)) {
    return 'Full body visible in a natural side-profile swimming pose from head to tail fin, no legs or feet, centered, plain light grey studio background, soft even lighting, '
  }
  if (POLVO_0312_RE.test(texto)) {
    return 'Full body visible in a natural floating swimming pose with all tentacles clear, no legs or feet, centered, plain light grey studio background, soft even lighting, '
  }
  if (COBRA_0312_RE.test(texto) || LAGARTA_0312_RE.test(texto)) {
    return 'Full body visible coiled naturally on the ground from head to tail, legless, centered, plain light grey studio background, soft even lighting, '
  }
  if (AVE_0312_RE.test(texto)) {
    return 'Full body visible perched naturally on its two thin legs with wings folded, three-quarter view, centered, plain light grey studio background, soft even lighting, '
  }
  if (CRUSTACEO_0312_RE.test(texto) || CARACOL_0312_RE.test(texto) || ARANHA_0312_RE.test(texto) || INSETO_ALADO_0312_RE.test(texto) || INSETO_0312_RE.test(texto)) {
    return 'Full body visible in its natural three-quarter species posture with all natural body parts clear, centered, plain light grey studio background, soft even lighting, '
  }
  if (ficha.tipo === 'animal' || QUADRUPEDE_CRIATURA_0412_RE.test(texto)) {
    return 'Full body visible in a natural three-quarter animal posture on all fours from head to tail, neutral relaxed pose, centered, plain light grey studio background, soft even lighting, '
  }
  return 'Full body visible in its natural character proportions and neutral relaxed pose, facing the camera, centered, plain light grey studio background, soft even lighting, '
}

// COISA-COM-ROSTO-2612 — "the star, a star … natural character proportions, facing the camera" saiu um menino: "star" também é gente famosa, e a pose pedia um corpo. Quando quem age na história é uma
// coisa, a folha diz que a coisa é o corpo inteiro. Só a folha: os planos e o crítico seguem com a ficha de sempre.
const COISA_COM_ROSTO_2612 = /^(?:star|moon|sun|cloud|raindrop|snowflake|leaf|flower|tree|mushroom|rock|stone|pebble|wave|bubble|seed|acorn|candle|lantern|lamp|kite|balloon|book|clock|umbrella|pencil|crayon|sock|teapot|car|train|truck|boat|plane|rocket)$/
// O que o autor disse vence, em qualquer língua: a "estrella sin rostro" não ganha rosto, e a "star with a human body" não perde o corpo. O que ele não disse continua dito por nós.
const ROSTO_DITO_2612 = /(?<![\p{L}])(?:face(?:s|d|less)?|eye(?:s|d|less)?|mouths?|smil\p{L}*|nose|cheeks?|rostos?|rostros?|car(?:a|inha|ita)s?|olh(?:os?|inhos)|ojos?|ojitos|bocas?|sorri\p{L}*|sonri\p{L}*|nariz|visages?|yeux|bouche|souri\p{L}*|gesicht\p{L}*|augen|mund|lächel\p{L}*|vis[oi]|volt[oi]|facci[ae]|occhi|bocc[ah]e?|лиц\p{L}*|глаз\p{L}*)(?![\p{L}])/iu
const CORPO_DITO_2612 = /(?<![\p{L}])(?:anthropomorphic|humanoid|human(?:s|e|es|oid)?|bod(?:y|ies)|arms?|legs?|hands?|feet|torso|wear(?:s|ing)|dressed|person|people|boys?|girls?|m[ae]n|wom[ae]n|child(?:ren)?|kids?|cuerpos?|human[oa]s?|brazos?|piernas?|manos?|pies|vestid[oa]s?|personas?|niñ[oa]s?|corpos?|braços?|pernas?|mãos?|pés|pessoas?|menin[oa]s?|corps|humaine?s?|bras|jambes?|mains?|personnes?|enfants?|körper\p{L}*|menschlich\p{L}*|menschen\p{L}*|armen?|beinen?|händen?|uman[oaie]|bracci[oa]|gamb[ae]|mani|тел\p{L}*|рук\p{L}*|ног\p{L}*|человек\p{L}*)(?![\p{L}])/iu
// De que gênero é a história, em inglês, espanhol, português, francês, alemão, italiano, russo e hebraico. O gênero dito ("a macabre tale", "un cuento de miedo") tira a carinha sempre. A palavra sombria no meio dela ("a haunted
// house", "an evil king") tira do desenho e do conto, não do filme que se diz para criança. Medo que alguém sente ("the star was scared", "a estrelinha com medo do escuro") não é gênero: não tira nada.
const TERROR_2612 = /(?<!\p{L})(?:horror\p{L}*|horrif\p{L}*|horrip\p{L}*|horreur\p{L}*|orror\p{L}*|terror\p{L}*|macabr\p{L}*|makab\p{L}*|макабр\p{L}*|хоррор\p{L}*|ужас(?:ы|ов|тик\p{L}*)|gor[ey]|gruesome|grisly|ghastly|slashers?|creepypastas?|(?:de|di|da)\s+(?:miedo|medo|paura|peur)|que\s+da\s+miedo|qui\s+(?:fait|font)\s+peur|grusel\p{L}*|schauer(?:geschicht|märchen|roman)\p{L}*|אימה|מקברי\p{L}*)(?!\p{L})/iu
const SOMBRIO_2612 = /(?<!\p{L})(?:scary|spooky|creepy|eerie|sinister|terrifying|chilling|disturbing|morbid\p{L}*|dread\p{L}*|gothic|dark\s+(?:\p{L}+\s+)?(?:tale|story|stories|fable|legend|fantasy|comedy|cartoon|film|movie|short|fairy\s?tale)|ghost\s+stor(?:y|ies)|(?:historia|história|cuento|conto|relato|leyenda|lenda|histoire|conte|storia|racconto)s?\s+(?:muy\s+|muito\s+|très\s+|molto\s+)?(?:oscur|sombr|cup|negr)\p{L}*|düster\p{L}*|мрачн\p{L}*|\p{L}*thrillers?|триллер\p{L}*|מותחן|suspense|g[oó]tic[oa]s?|готич\p{L}*|кров(?:ь|и|ав)\p{L}*|blut(?:ig)?\p{L}*|(?:en)?sanglant\p{L}*|de\s+suspens[oe]|sombr[ií][oa]s?|sombres?|zomb(?:ies?|is?)|zumbis?|зомби|זומבי\p{L}*|vampir\p{L}*|вампир\p{L}*|ערפד\p{L}*|werewol(?:f|ves)|werw[oö]lf\p{L}*|lobisome[mn]s?|hombres?\s+lobos?|loups?[\s-]garous?|lup[io]\s+mannar[io]|оборот(?:ень|н)\p{L}*|apo[ck]al[iy]p\p{L}*|апокалипс\p{L}*|אפוקליפס\p{L}*|ghouls?|asylum|e[sx]orci\p{L}*|satan\p{L}*|psychopath\p{L}*|haunt\p{L}*|nightmar\p{L}*|d[eéäê]m[oô]n\p{L}*|possessed|pose[ií]d\p{L}*|possu[ií]d\p{L}*|possédé\p{L}*|besessen\p{L}*|curse[ds]?|corpses?|undead|murder\p{L}*|m[oö]rder\p{L}*|mord(?:e|es|fall)?|meurtr\p{L}*|убий\p{L}*|רוצח\p{L}*|kill(?:s|ed|er|ers|ing)?|blood(?!hound)\p{L}*|evil|grim(?:ly)?|pesadill\p{L}*|pesadelo\p{L}*|maldit\p{L}*|maldi[cç]\p{L}*|amaldiço\p{L}*|maudit\p{L}*|verflucht\p{L}*|maledett\p{L}*|maledizion\p{L}*|прокл[яи]\p{L}*|מקולל\p{L}*|sangr\p{L}*|sangue|assombr\p{L}*|assustador\p{L}*|aterrador\p{L}*|tenebros\p{L}*|siniestr\p{L}*|sinistr\p{L}*|embrujad\p{L}*|asesin\p{L}*|assassin\p{L}*|cad[aá]ver\p{L}*|épouvant\p{L}*|effrayant\p{L}*|cauchemar\p{L}*|hantée?s?|schrecklich\p{L}*|unheimlich\p{L}*|albtr[aä]um\p{L}*|spuk\p{L}*|spaventos\p{L}*|incub[oi]|страшн\p{L}*|кошмар\p{L}*|зловещ\p{L}*|жутк\p{L}*|מפחיד\p{L}*|סיוט\p{L}*)(?!\p{L})/iu
/** "A funny vampire story", "Cuento infantil: …", "make it for kids": a história se diz leve, ou para criança, e a palavra sombria é só o tema dela. Vale quando é do filme que a frase fala: abre a frase, vem depois do pedido, ou fecha a frase
 *  como aposto. A história que alguém lê, conta ou odeia dentro do filme não é o filme (GPT, 27/12). */
const historiaLeve2612 = (() => {
  const leve = 'cute|adorable|kawaii|funny|silly|goofy|cheerful|sweet|co[sz]y|wholesome|heartwarming|light-?hearted|playful|gentle|fof(?:o|a|inho|inha)s?|engraçad[oa]s?|divertid[oa]s?|gracios[oa]s?|tiern[oa]s?|drôles?|mignon(?:ne)?s?|rigolo(?:te)?s?|süße?[rsnm]?|niedliche?[rsnm]?|lustige?[rsnm]?|divertent[ei]|dolc[ei]|carin[oaie]|buff[oaie]|tener[oaie]|мил(?:ый|ая|ое|ые|ую)|забавн\\p{L}*|смешн\\p{L}*|חמוד\\p{L}*|מצחיק\\p{L}*'
  const deCrianca = "(?:kids|children|toddlers?)['’]?s?|bedtime|nursery|infanti[ls]|детск\\p{L}*", para = "for\\s+(?:(?:my|our|young|little|small|all|the)\\s+){0,2}(?:kids?|child|children|toddlers?|preschoolers?|babies|son|daughter|nieces?|nephews?|grand(?:son|daughter|kids|children)|\\d+[\\s-]*year[\\s-]*olds?)|(?:para|de)\\s+(?:(?:mis?|los|las)\\s+)?(?:niñ[oa]s?|hij[oa]s?|peques?)|para\\s+(?:(?:as|os|minhas?|meus?)\\s+)?(?:crianças?|filh[oa]s?)|(?:pour|d['’])\\s*(?:(?:les|mes|mon|ma)\\s+)?(?:enfants?|fils|fille)|für\\s+(?:(?:kleine|meine?n?)\\s+)?(?:kinder|kind|sohn|tochter)|per\\s+(?:(?:i|mio|mia)\\s+)?(?:bambin[oi]|figli[oa])|для\\s+(?:детей|малышей|сына|дочки|дочери)|לילדים"
  const varias = 'stories|tales|cartoons|films|movies|videos|shorts|animations|adventures|rhymes|historias|histórias|cuentos|contos|desenhos|filmes|histoires|contes|dessins|\\p{L}*geschichten|storie|racconti|истори[ий]|сказ(?:ки|ок)|мультик(?:и|ов)', historia = varias + '|story|tale|cartoon|film|movie|video|short|animation|adventure|rhyme|special|episode|series|clip|avv?entura|abenteuer|приключени\\p{L}*|historia|história|cuento|conto|corto|curta|película|filme|animaci[oó]n|animação|dibujos?(?:\\s+animados)?|desenho(?:\\s+animado)?|histoire|conte|dessin(?:\\s+animé)?|aventure|\\p{L}*geschichte|\\p{L}*märchen|\\p{L}*film|storia|racconto|fiaba|favola|cartone|истори[яю]|сказк[ау]|мульт\\p{L}*|фильм|סיפור\\p{L}*|סרט\\p{L}*'
  const artigo = "an?|the|one|my|our|una?|el|la|los|las|unos|mi|uma?|o|os|as|meu|minha|une|le|les|ma|mon|eine?[nrsm]?|der|die|das|meine?|il|lo|uno", pedido = "please|make|create|generate|write|produce|give|show|want|need|would|like|can|could|you|i|i['’]d|we|me|us|mir|uns|moi|nous|nos|mi|it|is|this|it['’]s|to|haz(?:me)?|crea(?:me)?|genera|quiero|necesito|hacer|crear|es|esta|esto|faça|faz|fazer|cria|crie|criar|gere|gera|quero|preciso|é|esta|este|isso|(?:fais|faites|crée[zr]?|génère)(?:-(?:moi|nous))?|je|veux|voudrais|c['’]est|mach|mache|erstelle?|ich|möchte|will|brauche|ist|fai|voglio|vorrei|è|questa|сделай(?:те)?|создай(?:те)?|хочу|мне|это|צור|אני|רוצה|זה"
  const liga = artigo + '|of|in|on|at|from|with|by|into|inside|under|over|near|beside|while|when|who|whose|that|which|where|because|then|as|about|her|his|their|its|some|every|each|all|de|del|en|con|por|que|mientras|cuando|donde|su|sus|do|da|dos|em|no|na|com|enquanto|quando|onde|seu|sua|dans|avec|qui|quand|où|sur|sous|son|sa|ses|des|du|im|am|mit|von|den|dem|wenn|während|nel(?:la)?|che|di|в|на|с|из|у|про|о|когда|где|עם|של', w = "[\\p{L}\\p{N}'’-]+", fim = '(?![\\p{L}])'
  // o nome da história: "cute (…) cartoon", "children's story", "story for kids", "cuento infantil", "Kinderfilm", "historinha"
  const nome = new RegExp("(?<![\\p{L}'’])(?:(?:" + leve + '|' + deCrianca + ')\\s+(?:' + w + '\\s+){0,2}?(?:' + historia + ')|(?:' + historia + ')\\s+(?:(?!(?:' + liga + ')' + fim + ')' + w + '\\s+){0,2}?(?:' + leve + '|' + deCrianca + '|' + para + ')|historinhas?|kinder(?:geschicht|film|märchen|video|serie)\\p{L}*|gute-?nacht-?geschicht\\p{L}*)' + fim, 'giu')
  const adjetivos = (n: number) => '(?:(?!(?:' + liga + ')' + fim + ')' + w + ',?\\s+){0,' + n + '}(?:\\p{L}+-)?' // "a spooky-cute cartoon"
  const abre = (n: number) => new RegExp('^\\s*(?:(?:' + pedido + ')\\s+)*(?:(?:' + artigo + ')\\s+)?' + adjetivos(n) + '$', 'iu'), comArtigo = abre(3), semArtigo = abre(1) /* russo e hebraico não têm artigo que mostre onde o nome começa */, pede = new RegExp('^\\s*(?:(?:' + pedido + ')\\s+)*$', 'iu'), aposto = new RegExp(',\\s*(?:(?:' + artigo + ')\\s+)?' + adjetivos(2) + '$', 'iu')
  const segue = new RegExp('^\\s*(?:$|[^\\p{L}\\s]|(?:about|of|for|where|in|with|on|that|which|who|featuring|starring|and|but|sobre|de|del|donde|con|en|para|que|y|com|em|onde|e|sur|d|avec|où|pour|qui|et|du|des|au|aux|über|mit|von|vom|zum|zur|für|wo|im|am|und|su|di|del\\p{L}*|dal\\p{L}*|do|da|dos|das|dove|per|про|о|об|где|с|для|и|על|עם|video|film|movie|series|episode|short|clip|animation)' + fim + ')', 'iu'), segueAposto = new RegExp('^\\s*(?:$|(?:about|' + para + ')' + fim + ')', 'iu')
  const muitas = new RegExp('(?<!\\p{L})(?:' + varias + ')' + fim, 'iu'), doFilme = new RegExp('(?:^|,|(?<!\\p{L})(?:it|this|one|that|esto|isso|isto|ça|das|questo|это)(?:\\s+(?:is|es|é|est|ist|è))?)\\s*(?:' + para + ')\\s*$|^\\s*(?:' + para + ')\\s*(?:$|,)', 'iu')
  const estilo = new RegExp("(?:(?:kids|children)['’]?s?\\s+(?:picture\\s*)?book|storybook|picture\\s*book)[\\s-]+(?:style|illustrations?|look|art)|style\\s+of\\s+(?:an?\\s+)?(?:(?:kids|children)['’]?s?\\s+(?:picture\\s*)?book|storybook)|estilo\\s+(?:de\\s+)?(?:libro|livro|cuento|conto)\\s+infantil|style\\s+(?:de\\s+)?livre\\s+(?:pour|d['’])\\s*enfants?|kinderbuch-?\\s*stil", 'iu')
  const crianca = new RegExp('(?<!\\p{L})(?:' + deCrianca + '|' + para + '|historinhas?|kinder\\p{L}*|gute-?nacht\\p{L}*)' + fim, 'iu')
  return (texto: string): 'crianca' | 'leve' | null => {
    if (estilo.test(texto)) return 'crianca'
    let achou: 'leve' | null = null, vistos = 0
    for (const frase of texto.split(/[.!?:;\n«»"“”()]+|\s[-–—]\s/)) {
      if (doFilme.test(frase)) return 'crianca'
      for (const m of frase.matchAll(nome)) {
        if (++vistos > 40) return achou // um roteiro que repete a mesma palavra não segura o pedido
        const antes = frase.slice(0, m.index), depois = frase.slice((m.index ?? 0) + m[0].length), pedindo = pede.test(antes)
        const dela = pedindo || (!muitas.test(m[0]) && (/[\u0400-\u04ff\u0590-\u05ff]/.test(m[0]) ? semArtigo.test(antes) && !/(?:ую|юю)(?!\p{L})/u.test(m[0]) : comArtigo.test(antes))) ? segue.test(depois) : !muitas.test(m[0]) && aposto.test(antes) && segueAposto.test(depois)
        if (!dela) continue
        if (crianca.test(m[0])) return 'crianca'
        achou = 'leve'
      }
    }
    return achou
  }
})()
const CONTO_2612 = /(?<!\p{L})(?:fairy\s?tales?|fables?|once\s+upon\s+a\s+time|cuentos?|(?:había|habia|érase|erase)\s+una\s+vez|contos?\s+de\s+fadas?|era\s+uma\s+vez|contes?|il\s+était\s+une\s+fois|märchen|es\s+war\s+einmal|fiab[ae]|favol[ae]|c['’]era\s+una\s+volta|сказк\p{L}*|жил[аио]?[\s-]+был[аио]?|היה\s+היה)(?!\p{L})/iu
/** "Not a horror story", "no blood, gore or violence", "nada de terror": o que o pedido nega não é o gênero dele. */
const NEGADO_2612 = /(?<!\p{L})(?:not|no|non|never|without|nothing|free\s+of|sem|sin|sans|pas|nada\s+de|kein\p{L}*|nicht|ohne|senza|без|не|בלי|ללא)\s+(?:(?:an?|the|too|very|really|any|de|una?|uma?|eine?[nrs]?|muy|muito|trop|zu|troppo|слишком)\s+)*[\p{L}-]+(?:(?:\s*,\s*[\p{L}-]+){0,3}\s*,?\s+(?:or|nor|ou|o|ni|nem|oder|или)\s+[\p{L}-]+)?/giu
/** KINEO-FOTO-COM-FICHA-2612 — a folha da coisa que age, com a chave 'texto' aberta para a conta: a história inteira, para saber de que gênero ela é. Ausente = o pedido de sempre. */
export interface FolhaDaCasa2612 { historia: string }
export function coisaNaFolha2612(ficha: Pick<FichaDePersonagem, 'tipo' | 'nucleo' | 'canonica'>, casa: FolhaDaCasa2612 | null = null, lookPhrase = ''): string {
  const n = limpa(ficha.nucleo).toLowerCase().split(' ').pop() ?? ''
  if (!casa) {
    if (ficha.tipo !== 'criatura' || !COISA_COM_ROSTO_2612.test(n) || /anthropomorphic|(?<![\p{L}])face(?![\p{L}])/iu.test(ficha.canonica)) return ''
    return `The character is a ${n === 'star' ? 'star shape with five points' : `${n} shape`} with a small cute face on it: the ${n} itself is the whole body, no human body, no person. `
  }
  const dito = ficha.canonica.split(/;\s/)[0], corpo = CORPO_DITO_2612.test(dito), [pedido, historia] = [casa.historia, `${casa.historia} ${dito}`].map((t) => t.replace(NEGADO_2612, ' ')), tom = historiaLeve2612(pedido)
  const carinha = !ROSTO_DITO_2612.test(dito) && !TERROR_2612.test(historia) && (tom === 'crianca' || ((/not photorealistic/i.test(lookPhrase) || CONTO_2612.test(historia)) && (!SOMBRIO_2612.test(historia) || tom === 'leve')))
  if (ficha.tipo !== 'criatura' || !COISA_COM_ROSTO_2612.test(n) || (corpo && !carinha)) return ''
  return `The character is a ${n === 'star' ? 'star shape with five points' : `${n} shape`}${carinha ? ' with a small cute face on it' : ''}${corpo ? '' : `: the ${n} itself is the whole body, no human body, no person`}. `
}

/** a PESSOA é criança? Lido só no que ela é (até a 1ª vírgula, "with", "wearing" ou "in"): "a woman wearing a baby blue coat" e "a baby-faced man" são adultos. A idade escrita manda na palavra. */
export function ehCrianca2612(f: Pick<FichaDePersonagem, 'nome' | 'canonica'>): boolean {
  const c = limpa(f.canonica), resto = c.startsWith(f.nome) ? c.slice(f.nome.length).replace(/^\s*,\s*/, '') : c, cabeca = (resto || c).split(/,|;|\s(?:with|wearing|in|holding|and|who|from)\s/i)[0]
  const n = /\b(\d{1,3})[- ]?(?:years?[- ]?old|yo|yrs?)\b/i.exec(cabeca)?.[1], extenso = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ]years?[- ]old\b/i.test(cabeca)
  if (n) return Number(n) <= 12
  if (/\b(?:man|woman|men|women|adult|lady|gentleman|elderly|teen|teenager|teenage)\b/i.test(cabeca)) return false
  return extenso || /\b(?:boy|girl|child|kid|toddler|baby)\b(?!-)/i.test(cabeca)
}
// FOLHA-ADULTA-2912 — "Character reference sheet" com "3D animated film look … not photorealistic" sai boneco: cabeça grande, topete, olho redondo. No filme em 3D de gente grande ("lifelike proportions and faces")
// ele destoava dos outros, que não têm folha e saem gente. Só a folha de gente, só nesse estilo: o tom do filme (luz, cor) fica, e a pessoa passa a ser descrita como a de um filme com atores.
// Criança fica como era: a folha dela ainda sai desenho com este texto, e o conferente a recusaria.
export function lookDaFolha2912(lookPhrase: string, ficha: { nome: string; canonica: string; tipo?: unknown }): string {
  if (!lookPhrase.includes(GENTE_ADULTA_2812) || ficha.tipo !== 'humano' || ehCrianca2612(ficha)) return lookPhrase
  const tom = lookPhrase.split(/,\s*/).filter((p) => p && !/^(?:cinematic 3D animated film look|realistic environments|not photorealistic)$/i.test(p) && p !== GENTE_ADULTA_2812)
  return ['high-end realistic 3D film render of a real human being of exactly the described age, the same person an actor would play', 'true head size', 'natural eyes', 'natural skin texture', 'hair as described or an ordinary everyday hairstyle', GENTE_ADULTA_2812, ...tom].join(', ') +
    '. Not a caricature, not a doll, no oversized head, no big cartoon eyes'
}

export function promptDaFolha(ficha: FichaDePersonagem, look: Pick<StyleAnchor, 'lookPhrase'> | null | undefined, semNome = false /* KINEO-FICHA-SEM-NOME-2511 */, casa: FolhaDaCasa2612 | null = null /* KINEO-FOTO-COM-FICHA-2612 */): string {
  const lookPhrase = limpa(look?.lookPhrase ?? 'photorealistic, ultra-detailed')
  return (
    `Character reference sheet, exactly one character, nobody else: ${semNome ? canonicaSemNome(ficha) : ficha.canonica}. ` +
    coisaNaFolha2612(ficha, casa, lookPhrase) +
    poseDaFolha0412(ficha) +
    `${lookDaFolha2912(lookPhrase, ficha)}, sharp focus, no text, no letters, no watermark, no logo, one single frame, no split screen, no collage`
  )
}

// ═══ 4. AS CENAS que citam o personagem ═══════════════════════════════════════════════════════════════════════════
// ═══ KINEO-QUEM-ESTA-NA-CENA-1411 [CEO 14/11, Earhart refeita (72f3b718): homem de chapéu na ilha, outra mulher na cena dos navios, Amelia sem ficha] ═══
// (i) Gente NEGADA não é gente no plano. "Wide shot of Howland Island… with no other objects or people" e "Aerial view of navy ships… no other objects
//     or people": a palavra "people" contava como alguém no quadro, a ilha não era marcada sem gente (a roupa da época entrou e saiu um homem de
//     chapéu) e, na cena dos navios, a regra da fala pôs a Amelia que a narração cita ("Where did Amelia Earhart go") — sem folha, com outro rosto.
//     Antes de procurar gente, o texto perde a gente negada ("no other objects or people", "no people seen from behind as distant silhouettes",
//     "without any people", "no signs of life", "nobody", "uninhabited") e a silhueta que é de coisa ("their silhouettes visible against the waves",
//     os navios do render 9a8cc918). A marca do código ("No people, no human figures and no faces anywhere in this shot") continua valendo como
//     "ninguém": prompt já marcado não ganha gente em nenhuma passada seguinte.
// (iii) O primeiro nome e o sobrenome casam a ficha ("Amelia climbs into her plane" = Amelia Earhart), só quando nenhum outro do elenco tem essa
//     palavra no nome e a palavra não está colada a outro nome com maiúscula ("Amelia Johnson" é outra pessoa).
// Interruptor QUEM_ESTA_NA_CENA_1411: 'off' = byte a byte o de antes.
export type ModoQuemEstaNaCena = 'off' | 'all'
export const QUEM_ESTA_NA_CENA_1411: ModoQuemEstaNaCena = 'all'
export const quemEstaNaCenaLigado = (modo: ModoQuemEstaNaCena = QUEM_ESTA_NA_CENA_1411) => modo === 'all'
/** A marca que o código põe no plano sem gente (lib/cinematic/personagemAjuste CLAUSULA_SEM_GENTE, sem o espaço). */
export const MARCA_SEM_GENTE_1411 = 'No people, no human figures and no faces anywhere in this shot.'
/** Gente negada: "no" (ou without/nor/devoid of/empty of/free of) + até 4 itens de lista ou adjetivos ("other objects or", "animals,", "foreground
 *  human") + palavra de gente; e "nobody", "uninhabited", "unpopulated". O item de lista só passa com vírgula, "or" ou "and" depois: "no cars but
 *  many people walking" não é gente negada. */
const GENTE_NEGADA_RE_1411 = /(?<![\p{L}])(?:no|without(?:\s+any)?|nor|devoid\s+of|empty\s+of|free\s+of|not\s+(?:a\s+single|one|another|any))\s+(?:(?:other|more|visible|living|human|foreground|background|distant|single|[\p{Ll}-]+(?:\s*,|\s+or|\s+and))\s+){0,4}(?:people|persons?|humans?|human\s+figures?|figures?|faces?|one|anyone|someone|crowds?|passers-?by|pedestrians|souls?|characters?|inhabitants?|life|signs?\s+of\s+(?:life|people|anyone))(?:\s+(?:seen\s+from\s+behind(?:\s+as\s+distant\s+silhouettes)?|in\s+sight|around|visible|present|anywhere(?:\s+in\s+this\s+shot)?))?(?![\p{L}-])|(?<![\p{L}])(?:nobody|uninhabited|unpopulated)(?![\p{L}])/giu
/** v2 [bloqueio do revisor 14/11: "silhouettes of dancers/fishermen/riders/monks/workers/kids/two lovers" sumiam] — a silhueta só é de COISA com prova:
 *  "silhouette(s) of" + só artigo, número, adjetivo de tamanho/cor ou nome próprio + uma COISA desta lista (navio, avião, montanha, ilha, baleia…);
 *  e "its/their silhouette(s)" só quando o antecedente na mesma frase (o último plural antes) é coisa da lista ("navy ships and planes…, their
 *  silhouettes"). Fora disso a silhueta segue gente, como na main: a lista só tira, nunca põe gente a menos por exclusão. */
const COISA_DA_SILHUETA_1411 = 'ships?|boats?|vessels?|planes?|aircraft|jets?|helicopters?|mountains?|hills?|peaks?|cliffs?|rocks?|trees?|palms?|forests?|buildings?|towers?|skyscrapers?|skylines?|city|cities|islands?|ruins|castles?|temples?|pyramids?|domes?|spires?|cranes?|bridges?|lighthouses?|windmills?|volcano(?:es)?|whales?|birds?|horses?|camels?|cars?|trucks?|trains?'
const SILHUETA_DE_COISA_RE_1411 = new RegExp(`(?<![\\p{L}])silhouettes?\\s+of\\s+(?:(?:the|a|an|its|two|three|four|five|six|seven|eight|nine|ten|several|many|few|distant|dark|black|tall|old|ancient|small|large|huge|giant|\\d+|\\p{Lu}[\\p{L}-]*)\\s+){0,2}(?:${COISA_DA_SILHUETA_1411})(?![\\p{L}])`, 'giu')
const SILHUETA_DELA_RE_1411 = /(?<![\p{L}])their\s+(?:dark\s+|black\s+|distant\s+)?silhouettes?(?![\p{L}])/giu
const COISA_RE_1411 = new RegExp(`^(?:${COISA_DA_SILHUETA_1411})$`, 'iu')
/** Gente que JÁ NÃO está ali: "the empty space where the crew once stood" (Mary Celeste, 45d83f0e — o ensaio no corpus achou). */
const GENTE_QUE_FOI_RE_1411 = /(?<![\p{L}])(?:where|that|which)\s+(?:the\s+|a\s+|an\s+|its\s+|their\s+|his\s+|her\s+)?(?:[\p{Ll}-]+\s+){0,2}once\s+\p{Ll}+/giu
/** O plano sem a gente que ele nega, sem a que já foi e sem a silhueta de coisa — o texto em que se procura quem aparece. Desligado: o mesmo texto. */
export function semGenteNegada(texto: string, modo: ModoQuemEstaNaCena = QUEM_ESTA_NA_CENA_1411): string {
  const t = String(texto ?? '')
  if (!quemEstaNaCenaLigado(modo)) return t
  // v2: "their silhouettes" só sai quando o último PLURAL antes, na mesma frase, é coisa ("navy ships and planes…, their silhouettes"); "two lovers walk on
  // the bridge, their silhouettes" fica (o plural é "lovers"); sem plural antes ("Their silhouettes dance"), fica
  const dela = (m: string, ...r: unknown[]) => { const i = r.find((x) => typeof x === 'number') as number; const palavras = (t.slice(0, i).split(/[.!?;]/u).pop() ?? '').match(/\p{L}+/gu) ?? []; for (let k = palavras.length - 1; k >= 0; k--) { const w = palavras[k].toLowerCase(); if (w.length > 3 && /s$/u.test(w) && !/(?:ss|us|is)$/u.test(w)) return COISA_RE_1411.test(w) ? ' ' : m } return m }
  return t.replace(GENTE_NEGADA_RE_1411, ' ').replace(GENTE_QUE_FOI_RE_1411, ' ').replace(SILHUETA_DE_COISA_RE_1411, ' ').replace(SILHUETA_DELA_RE_1411, dela)
}
/** O plano nega gente (a marca do código ou gente negada que o detector antigo não lia)? */
export function planoNegaGente(texto: string, modo: ModoQuemEstaNaCena = QUEM_ESTA_NA_CENA_1411): boolean {
  if (!quemEstaNaCenaLigado(modo)) return false
  const t = String(texto ?? '')
  return t.includes(MARCA_SEM_GENTE_1411) || new RegExp(GENTE_NEGADA_RE_1411.source, 'iu').test(t)
}
/** v2 [revisor 14/11: "Rose petals", "Will the storm pass", "June 2, 1937", "In June the rains came", "May 1937", "Grace fills", "Hope fades", "A Bill of
 *  sale"] — parte do nome que também é palavra comum não casa sozinha. Só RESTRINGE o casamento novo: dentro da lista vale o de antes (nome inteiro/núcleo). */
const PARTE_QUE_E_PALAVRA_1411 = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|rose|lily|daisy|iris|violet|ivy|poppy|holly|hazel|heather|jasmine|olive|pearl|ruby|amber|crystal|jade|grace|hope|faith|joy|charity|patience|prudence|mercy|honor|honour|glory|destiny|harmony|melody|summer|autumn|winter|spring|dawn|sky|rain|river|storm|star|sunny|angel|love|will|mark|bill|art|pat|rob|jack|frank|grant|chase|hunter|mason|page|bishop|king|rich|sage|brook|cliff|dale|glen|lane|stone|wood|ford|gray|grey|green|brown|white|black|rice|bush|young|long|little|bell|hall|hill|wolf|fox|bird|crow|swan|lake|field|marsh|moon|sun|rock|sterling|victory|liberty|justice|china|india|georgia|virginia|paris|london|florence|sydney|austin|dallas|houston|chelsea|brooklyn|dakota|carolina|savannah|jordan|israel|asia|africa|america|washington|lincoln|victoria)$/iu
/** v2: a parte do nome só casa em PAPEL DE PESSOA logo depois dela: verbo de gente (com advérbio e is/was opcionais), aposto (", the pilot") ou
 *  posse de corpo ("Mara's hands"). "Earhart's silver plane" (a coisa dela) e "June 2" (data) não casam. Fora disso, o de antes. */
const VERBO_DE_GENTE_1411 = '(?:climb|smile|walk|stand|sit|look|turn|wave|open|close|grab|read|speak|shout|whisper|laugh|nod|kneel|jump|pilot|ride|board|step|enter|watch|stare|gaze|check|adjust|wear|push|pull|lift|raise|hug|kiss|dance|sleep|wake|wait|lean|reach|point|frown|sigh|gasp|aim|kick|play|work|cook|bake|paint|pray|peek|examine|sign|pack|land|pick|place|pour|start|finish|sail|row|steer|salute|march|bow|grin|scream|yell|call|answer|ask|listen|decide|remember|notice|follow|help|rescue|crouch|tie|hold|hand|fix|repair|load|carry|study|cry|fly|drive|write|run|sit|leave|take|give|sing|eat|drink|swim|fight|throw|catch|hide|weep|tell|think|hear|see|find|lose|lead|say)(?:s|es|ed|d|ing)?|stood|sat|held|read|wrote|spoke|said|knelt|flew|drove|rode|left|wore|carried|studied|cried|ran|took|gave|sang|ate|drank|swam|fought|threw|caught|hid|wept|told|thought|heard|saw|found|lost|led|put|puts|putting'
const PAPEL_DE_PESSOA_DEPOIS_1411 = new RegExp(`^(?:\\s+(?:(?:slowly|quickly|quietly|then|now|still|finally|also|gently|carefully|suddenly|again|nervously|calmly|bravely|silently)\\s+)?(?:(?:is|was)\\s+)?(?:${VERBO_DE_GENTE_1411})(?![\\p{L}])|,\\s+(?:a|an|the|her|his|who)\\s|['’]s\\s+(?:[\\p{Ll}-]+\\s+)?(?:hands?|feet|foot|face|eyes?|hair|arms?|shoulders?|fingers?|head|lips|smile|gaze|voice|legs?|body)(?![\\p{L}]))`, 'u')
const TITULO_NAO_E_NOME_1411 = /^(?:mr|mrs|ms|miss|dr|sir|lady|lord|king|queen|prince|princess|captain|general|saint|st|president|doctor|professor|uncle|aunt|grandma|grandpa|granny|officer|detective|agent|sergeant|colonel|major|father|mother|sister|brother|pope|emperor|empress|count|countess|duke|duchess|baron|van|von|de|da|del|della|di|du|le|la|el|al|bin|ben|the|young|old|little|big|baby)$/iu
/** As partes do nome próprio que casam a ficha sozinhas ("Amelia", "Earhart"): só nome de 2+ palavras com maiúscula, sem título, e que nenhum outro
 *  do elenco tem. */
export function partesDoNome1411(ficha: Pick<FichaDePersonagem, 'nome'>, elenco: ReadonlyArray<Pick<FichaDePersonagem, 'nome'>>): string[] {
  const palavras = String(ficha.nome ?? '').trim().split(/\s+/u)
  if (palavras.length < 2 || !palavras.every((w) => /^\p{Lu}/u.test(w))) return []
  const outros = elenco.filter((e) => e.nome !== ficha.nome).flatMap((e) => String(e.nome ?? '').toLowerCase().split(/[\s-]+/u))
  return palavras.filter((w) => /^\p{Lu}[\p{L}'’-]{2,}$/u.test(w) && !TITULO_NAO_E_NOME_1411.test(w) && !PARTE_QUE_E_PALAVRA_1411.test(w) && !outros.includes(w.toLowerCase()))
}
/** O plano cita esta parte do nome sozinha (não colada a outro nome com maiúscula: "Amelia Johnson" é outra pessoa)? */
function citaParteDoNome1411(visual: string, ficha: Pick<FichaDePersonagem, 'nome'>, parte: string): boolean {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(parte)}(?![\\p{L}\\p{N}])`, 'gu')
  const doNome = String(ficha.nome ?? '').split(/\s+/u)
  for (const m of visual.matchAll(re)) {
    const i = m.index ?? 0
    const depois = /^\s+(\p{Lu}[\p{L}'’-]*)/u.exec(visual.slice(i + parte.length))
    const antes = /(\p{Lu}[\p{L}'’-]*)\s+$/u.exec(visual.slice(Math.max(0, i - 30), i))
    const colado = (w: string | undefined) => !!w && !doNome.includes(w) && !TITULO_NAO_E_NOME_1411.test(w)
    if (colado(depois?.[1]) || (colado(antes?.[1]) && !/^(?:A|An|The|In|At|On|As|When|Then|And|But|Now|Later|Meanwhile|Here|There)$/u.test(antes?.[1] ?? ''))) continue
    if (PAPEL_DE_PESSOA_DEPOIS_1411.test(visual.slice(i + parte.length))) return true // v2 — só em papel de pessoa
  }
  return false
}
// ═══ fim KINEO-QUEM-ESTA-NA-CENA-1411 (bloco) ═══

const SEM_GENTE_RE = /\b(?:no (?:people|person|humans?|human figures?|one|foreground human faces?)|without (?:people|humans?|anyone)|nobody|empty (?:scene|street|room|beach|landscape|city)|unpopulated|deserted)\b/i

function citaNaCena(visual: string, ficha: FichaDePersonagem, elenco: ReadonlyArray<FichaDePersonagem> = []): boolean {
  const v = baixa(textoParaAchar2612(String(visual ?? ''), ficha, elenco)) // KINEO-PAPEL-DO-NOME-2612 — "a young man named Ali" não apresenta "the man"
  if (quemEstaNaCenaLigado() && partesDoNome1411(ficha, elenco).some((p) => citaParteDoNome1411(String(visual ?? ''), ficha, p))) return true // KINEO-QUEM-ESTA-NA-CENA-1411 (iii) — "Amelia climbs…" casa a Amelia Earhart
  const nomeRe = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(ficha.nome.toLowerCase().replace(/^the\s+/, ''))}(?![\\p{L}\\p{N}])`, 'u')
  if (nomeRe.test(v)) return true
  if (ficha.nucleo.toLowerCase() !== ficha.nome.toLowerCase()) {
    const nucleoRe = new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(ficha.nucleo.toLowerCase())}(?:'s)?(?![\\p{L}\\p{N}])`, 'u')
    if (nucleoRe.test(v)) return true
  }
  return false
}

/** Por cena (índice alinhado ao plano), os personagens que ela cita — nome, papel, ou pronome que continua a cena anterior. */
export function cenasComPersonagem(visuals: ReadonlyArray<string>, elenco: ReadonlyArray<FichaDePersonagem>): Array<{ indice: number; nomes: string[] }> {
  let anterior: string[] = []
  return visuals.map((visual, indice) => {
    const v = String(visual ?? '')
    if (!v.trim()) { anterior = []; return { indice, nomes: [] } }
    // quem é CITADO está na cena ("a young Indian boy … in a deserted street": o menino está lá); a negação de gente só corta o pronome em continuação
    const nomes = elenco.filter((f) => citaNaCena(v, f, elenco)).map((f) => f.nome) // KINEO-QUEM-ESTA-NA-CENA-1411 (iii) — o elenco decide se a parte do nome é só dele
    if (nomes.length === 0 && (SEM_GENTE_RE.test(v) || planoNegaGente(v))) { anterior = []; return { indice, nomes: [] } } // KINEO-QUEM-ESTA-NA-CENA-1411 (i) — "no other objects or people" também corta o pronome
    if (nomes.length === 0 && anterior.length > 0) {
      // "He opens a book…" / "his face" — o pronome continua o personagem da cena anterior (só humanos com gênero conhecido ou o único do elenco)
      const ele = /\b(?:he|him|his|himself)\b/i.test(v)
      const ela = /\b(?:she|her|hers|herself)\b/i.test(v)
      for (const nome of anterior) {
        const f = elenco.find((e) => e.nome === nome)
        if (!f) continue
        if ((ele && f.genero === 'man') || (ela && f.genero === 'woman') || ((ele || ela) && elenco.length === 1 && f.tipo !== 'humano')) nomes.push(nome)
      }
    }
    anterior = nomes
    return { indice, nomes }
  })
}

// ═══ 5. O TEXTO em toda cena e o pedido ao edit ═══════════════════════════════════════════════════════════════════
/** A ficha que vai à política da estrada clássica (policy.character) — o protagonista; a mesma trilha de KINEO-SEEDANCE-FICHA. */
export function fichaDoProtagonista(elenco: ReadonlyArray<FichaDePersonagem>): string | null {
  const p = elenco.find((e) => e.protagonista) ?? elenco[0]
  return p ? p.canonica : null
}
/** Os outros personagens, no formato do elenco de KINEO-PARCEIRO-EYEBIBLE-2 (comElencoNaCena cola a ficha na cena que cita o papel). */
export function elencoSecundario(elenco: ReadonlyArray<FichaDePersonagem>): PapelDoElenco[] {
  const p = elenco.find((e) => e.protagonista) ?? elenco[0]
  return elenco.filter((e) => e !== p).map((e) => ({ papel: e.nome.toLowerCase().replace(/^the\s+/, ''), ficha: e.canonica.replace(new RegExp(`^${escapaRe(e.nome)},\\s*`, 'i'), '') }))
}

const PERSONAGEM_IDENTIDADE = 'The character(s) named above must be EXACTLY the character shown in the reference image: same species, same body shape and size, same colours, same face, same hair and same outfit. Do not copy the reference pose or background; place the character in the described scene doing the described action, framed as described.'
const PERSONAGEM_UM_QUADRO = 'One single continuous composition filling the whole frame, no split screen, no collage, no picture-in-picture, no text, no letters, no watermark, no logo.'
const PROMPT_MAX = 2400

/** KINEO-FICHA-FIEL-2612 — a cena passou do teto: sai primeiro a ficha que o pedido repete logo abaixo ("Character in this scene"), e o corte cai no fim de uma frase, nunca no meio da palavra. Antes a
 *  segunda ficha comia a época e as proteções da foto. */
function cenaQueCabe2612(cena: string, fichas: ReadonlyArray<Pick<FichaDePersonagem, 'canonica'>>, max: number): string {
  if (cena.length <= max) return cena
  let c = cena
  for (const f of fichas) { const x = limpa(f.canonica); if (x) c = c.split(` The same main character appears in this scene, consistent design: ${x}.`).join('') }
  if (c.length <= max) return c
  const curta = c.slice(0, max), fim = Math.max(curta.lastIndexOf('. '), curta.lastIndexOf(', '))
  return fim > max * 0.6 ? curta.slice(0, fim + 1).replace(/,$/, '.') : curta
}

/** O prompt do still com folha: a cena (prompt final) + quem está nela + a instrução de identidade. */
export function promptDoStillComFolha(scenePrompt: string, fichas: ReadonlyArray<FichaDePersonagem>): string {
  const doPedido2612 = FICHA_FIEL_2612 === 'public' && fichas.some((f) => f.canonica.includes(DO_PEDIDO_2612)) && !fichas.some((f) => f[EDITOR_SHOT_OUTFIT]) // a cena editada e a ficha que não veio do pedido seguem como antes
  const cena = doPedido2612 ? cenaQueCabe2612(limpa(scenePrompt), fichas, PROMPT_MAX - 700) : limpa(scenePrompt).slice(0, PROMPT_MAX - 700)
  const quem = fichas.map((f) => `${f.nome} is ${f.canonica.replace(new RegExp(`^${escapaRe(f.nome)},\\s*`, 'i'), '')}`).join('; ')
  const edited = fichas.find(f => f[EDITOR_SHOT_OUTFIT])
  if (edited) {
    const identity = PERSONAGEM_IDENTIDADE.replace('same colours, same face, same hair and same outfit.',
      () => `same face, same hair, same colours and same outfit except for the scripted ${edited[EDITOR_SHOT_OUTFIT]} worn by ${edited.nome} in this scene.`)
    return `${cena}\n\nCharacter in this scene: ${quem}.\n${identity} ${PERSONAGEM_UM_QUADRO}`
  }
  return `${cena}\n\nCharacter in this scene: ${quem}.\n${PERSONAGEM_IDENTIDADE} ${PERSONAGEM_UM_QUADRO}`
}

/** O corpo do edit: o MESMO da Estrela (lib/estrelaDoFilme buildEstrelaEditInput), com a folha no lugar das fotos. */
export function buildPersonagemEditInput(prompt: string, folhaUrl: string, aspect: unknown): Record<string, unknown> {
  return buildEstrelaEditInput(prompt, [folhaUrl], aspect)
}

// ═══ 6. Custo e relato ════════════════════════════════════════════════════════════════════════════════════════════
export interface CustoPersonagem { folhas: number; stills: number; criticos: number; regeracoes: number; usd: number }
/** O custo extra por filme (sem o clipe): folhas FLUX + stills com folha (no lugar de stills FLUX de US$ 0,015) + crítico + regerações. */
export function custoDoPersonagemUsd(args: { folhas: number; stills: number; criticos: number; regeracoes: number }): CustoPersonagem {
  const usd = args.folhas * PERSONAGEM_FOLHA_USD + args.stills * (PERSONAGEM_STILL_USD - 0.015) + args.criticos * PERSONAGEM_CRITICO_USD + args.regeracoes * (PERSONAGEM_STILL_USD + PERSONAGEM_CRITICO_USD) + (args.folhas > 0 ? PERSONAGEM_CASTING_USD : 0)
  return { ...args, usd: Math.round(usd * 1000) / 1000 }
}

export interface RelatoPersonagem {
  version: string
  engine: string
  elenco: Array<{ nome: string; tipo: TipoDePersonagem; origem: FichaDePersonagem['origem']; palavras: number }>
  casting: string
  folhas: number
  folhas_falhadas: number
  cenas: number
  cenas_com_personagem: number
  stills_ok: number
  fallback: number
  critico: Array<{ cena: number; veredito: string; problemas: string[]; regerou: boolean; escolhida: string }>
  extra_usd: number
  ms: number
}
/** Metadado do evento cinematic_character_sheet — contagens e vereditos, nunca URL nem texto do cliente. */
export function relatoDoPersonagem(args: {
  engine: string
  elenco: ReadonlyArray<FichaDePersonagem>
  casting: string
  folhas: number
  folhasFalhadas: number
  cenas: number
  cenasComPersonagem: number
  stillsOk: number
  critico: ReadonlyArray<{ cena: number; veredito: string; problemas: ReadonlyArray<string>; regerou: boolean; escolhida: string }>
  ms: number
}): RelatoPersonagem {
  const regeracoes = args.critico.filter((c) => c.regerou).length
  const custo = custoDoPersonagemUsd({ folhas: args.folhas, stills: args.stillsOk, criticos: args.critico.length, regeracoes })
  return {
    version: PERSONAGEM_VERSAO,
    engine: args.engine,
    elenco: args.elenco.map((e) => ({ nome: e.nome, tipo: e.tipo, origem: e.origem, palavras: e.canonica.split(' ').length })),
    casting: args.casting,
    folhas: args.folhas,
    folhas_falhadas: args.folhasFalhadas,
    cenas: args.cenas,
    cenas_com_personagem: args.cenasComPersonagem,
    stills_ok: args.stillsOk,
    fallback: Math.max(0, args.cenasComPersonagem - args.stillsOk),
    critico: args.critico.map((c) => ({ cena: c.cena, veredito: c.veredito, problemas: [...c.problemas], regerou: c.regerou, escolhida: c.escolhida })),
    extra_usd: custo.usd,
    ms: Math.max(0, Math.round(args.ms)),
  }
}

/** O que o ensaio de $0 (dry_run) mostra: o elenco, as cenas com folha e a estimativa — nada é gerado. */
export function ensaioDoPersonagem(args: { engine: string; elenco: ReadonlyArray<FichaDePersonagem>; casting: string; visuals: ReadonlyArray<string>; look: Pick<StyleAnchor, 'lookPhrase'> | null | undefined }) {
  const cenas = cenasComPersonagem(args.visuals, args.elenco)
  const comPersonagem = cenas.filter((c) => c.nomes.length > 0).length
  return {
    version: PERSONAGEM_VERSAO,
    engine: args.engine,
    casting: args.casting,
    elenco: args.elenco.map((e) => ({ nome: e.nome, tipo: e.tipo, origem: e.origem, canonica: e.canonica, protagonista: e.protagonista })),
    folhas: args.elenco.map((e) => promptDaFolha(e, args.look)),
    cenas: cenas.map((c) => ({ cena: c.indice + 1, personagens: c.nomes })),
    cenas_com_personagem: comPersonagem,
    custo_estimado_usd: custoDoPersonagemUsd({ folhas: args.elenco.length, stills: Math.min(comPersonagem, PERSONAGEM_MAX_STILLS), criticos: Math.min(comPersonagem, PERSONAGEM_MAX_STILLS), regeracoes: 0 }).usd,
    custo_pior_caso_usd: custoDoPersonagemUsd({ folhas: args.elenco.length, stills: Math.min(comPersonagem, PERSONAGEM_MAX_STILLS), criticos: Math.min(comPersonagem, PERSONAGEM_MAX_STILLS), regeracoes: Math.min(comPersonagem, PERSONAGEM_MAX_STILLS) }).usd,
  }
}
