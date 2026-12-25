// KINEO-ESTILO-BLOCOS-2412 — "personagem de blocos" é um estilo, e a negação em lista também nega.
// (1) O pedido de filme com avatares de jogo de blocos ("a Roblox character", "blocky town square", "personajes de bloque") só era reconhecido
//     colado a "-style" ou em "blocky character": o resto nascia com gente real, e o reconhecido nascia no 3D arredondado da casa, onde o
//     personagem vira boneco comum ou pessoa no meio do filme.
// (2) "NOT an AI slideshow, cartoon or animated illustration": a janela da negação para na vírgula, e o "cartoon" da lista virava pedido de desenho.
// Quem só FALA do jogo ("she logs out of Roblox") continua como estava: é preciso o personagem ou o mundo de blocos. Módulo puro.

export type ModoEstiloBlocos2412 = 'off' | 'public'
/** 'off' = a leitura de estilo de antes, byte a byte. */
export const ESTILO_BLOCOS_2412: ModoEstiloBlocos2412 = 'public'
export const ESTILO_BLOCOS_2412_VERSAO = 'estilo_blocos_2412_v1'

const FIGURA = String.raw`(?:characters?|avatars?|noobs?|hero(?:es)?|heroines?|figures?|humanoids?|villagers?|zombies?|creepers?|people|kids?|boys?|girls?|man|woman|family|animals?|pets?|noob)`
const MUNDO = String.raw`(?:worlds?|town|city|village|stadium|landscape|valley|universe|short|animation|horror|movie|film|cartoon)`

/** O personagem ou o mundo do filme é de blocos. */
export const PEDE_BLOCOS_2412: readonly RegExp[] = [
  new RegExp(String.raw`\b(?:roblox|minecraft)\s+(?:${FIGURA}|${MUNDO})\b`, 'i'),
  new RegExp(String.raw`\bblocky\s+(?:(?:[a-z]+)\s+){0,2}(?:${FIGURA}|${MUNDO})\b`, 'i'),
  /(?<!\p{L})(?:personajes?|personagens?|personagem|mundo|cidade|ciudad)\s+(?:(?:de|do|em|en|estilo)\s+)?(?:roblox|minecraft|lego|bloques?|blocos?)(?!\p{L})/iu,
  /(?<!\p{L})bloques?\s+personajes?(?!\p{L})/iu,
  /(?<!\p{L})(?:estilo|style|stile|stil)\s+(?:roblox|minecraft|lego)(?!\p{L})/iu,
  /\b(?:roblox|minecraft|lego)[- ]style\b|\bvoxel\b/i,
]

export function pedeBlocos2412(texto: string | null | undefined, modo: ModoEstiloBlocos2412 = ESTILO_BLOCOS_2412): boolean {
  return modo === 'public' && PEDE_BLOCOS_2412.some((re) => re.test(String(texto ?? '')))
}

/** Entra no lugar da frase do 3D da casa. Até 160 letras: é o teto do despacho (dispatchScenes). */
export const LOOK_BLOCOS_2412 = 'blocky 3D game animation look, toy-like figures with square heads and block limbs, block-built world and props, not photorealistic'
export const LOOK_BLOCOS_ESCURO_2412 = 'blocky 3D game animation look, toy-like figures with square heads and block limbs, moody low-key lighting, not photorealistic'

// KINEO-BLOCOS-EM-TODA-CENA-2512 — o cabeçalho do pedido diz "blocos", mas cada cena do Gemini começava só com "3D animated film.": o close de um objeto comum
// (telefone, mesa) virava filmagem real no meio do filme. A marca entra em cada plano, objetos e mãos incluídos, no último passo antes do envio: nenhuma
// ação é cortada para abrir espaço e as travas que leem o começo do plano continuam lendo o texto de antes.
export type ModoBlocosEmTodaCena2512 = 'off' | 'public'
/** 'off' = o texto de antes, byte a byte. */
export const BLOCOS_EM_TODA_CENA_2512: ModoBlocosEmTodaCena2512 = 'public'
export const BLOCOS_EM_TODA_CENA_2512_VERSAO = 'blocos_em_toda_cena_2512_v1'
export const MARCA_DO_PLANO_2512 = 'Blocky 3D game look in this shot too: block-built set and props, every object made of simple blocks, any person or hand is a block figure with a square head and block limbs, never real footage.'
const TETO_DO_PEDIDO_2512 = 20_000
const PLANO_2512 = /^((?:\d+(?:\.\d+)?-\d+(?:\.\d+)? s \(shot \d+(?:, hard cut)?\): )(?:Scene \d+: [^.]{0,90}\. )?(?:3D animated film\. )?)/gmu

/** Põe a marca de blocos em cada plano do texto do Gemini quando o estilo do filme é o de blocos. Sem plano, sem blocos ou sem espaço = o mesmo texto. */
export function blocosEmTodaCena2512(texto: string, estilo: string | null | undefined, modo: ModoBlocosEmTodaCena2512 = BLOCOS_EM_TODA_CENA_2512): string {
  if (modo !== 'public' || typeof texto !== 'string' || !/blocky 3D game animation look/i.test(String(estilo ?? '')) || texto.includes(MARCA_DO_PLANO_2512)) return texto
  const saida = texto.replace(PLANO_2512, (inicio: string) => `${inicio}${MARCA_DO_PLANO_2512} `)
  return saida.length <= TETO_DO_PEDIDO_2512 ? saida : texto
}
/** O texto sem a marca, para quem compara o plano com a cena. */
export const semBlocosEmTodaCena2512 = (texto: string): string => String(texto ?? '').split(`${MARCA_DO_PLANO_2512} `).join('')

// a lista negada: negador, um item, mais itens separados por vírgula e o último com "or/nor/ou/o/ni/oder". Item que começa com artigo ou verbo é
// frase nova ("not scary, a cartoon for kids") e não entra. Com "but/instead…" ou com o real dentro da lista, não decide nada.
const ITEM = String.raw`(?!\s*(?:an?|the|um|uma|una?|make|use|in|with|but|just|only|instead|rather)\b)[^.,;:!?\n]{1,40}`
const LISTA_NEGADA_RE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:no|not|never|without|avoid|sem|sin|não|nao|sans|ohne|senza)\s[^.,;:!?\n]{1,40}(?:,${ITEM}){1,5}?,?\s+(?:or|nor|and|ou|e|o|y|ni|oder|et)\s+(?:[\p{L}\p{N}'’-]+[ \t]?){1,3}`, 'giu')
const NAO_DECIDE_RE = /\b(?:but|just|only|instead|rather|yet|mas|pero|sino)\b|\b(?:photo-?)?realis\w*|\blive[- ]action\b/iu

/** Tira do texto a lista negada que cita estilo (`ehEstilo` = a régua de quem chama). */
export function semListaNegada2412(texto: string, ehEstilo: (trecho: string) => boolean, modo: ModoEstiloBlocos2412 = ESTILO_BLOCOS_2412): string {
  if (modo !== 'public') return texto
  // em português 'no estilo anime' é 'em o estilo anime', não negação
  return texto.replace(/(?<!\p{L})no(?=\s+estilo(?!\p{L}))/giu, 'em').replace(LISTA_NEGADA_RE, (lista: string) => (ehEstilo(lista) && !NAO_DECIDE_RE.test(lista) ? ' ' : lista))
}
