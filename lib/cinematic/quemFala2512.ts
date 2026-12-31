// KINEO-QUEM-FALA-2512 [CEO 25/12] — quem diz se o falante é personagem conhecido, marca ou criança é o PRÓPRIO escritor de diálogo, num campo fechado, na mesma
// chamada de sempre. A lista de palavras vira só a peneira do óbvio (Mickey, Elsa, "a Nike sneaker argues").
// Por quê: em 327 pedidos reais de desenho ou fala (60 dias), as travas de palavra lidas no pedido inteiro deixavam 5 chegarem ao escritor. Um nome próprio, "bedtime",
// "for children" ou um número solto recusava o filme; marca e personagem conhecido eram 5 recusas.
// Filhote de bicho fala, com voz adulta. Criança humana não fala. Puro: sem rede, sem banco.
import { DUPLA_GENTE_BICHO_3112 } from './modoLeitor3012'
import { adjetivo, naoHumano2412 } from '@/lib/cinematic/bichoFala2412'
import { acaoDeGente2512 } from '@/lib/cinematic/conhecidoNoDesenho2412'

export const QUEM_FALA_2512 = ['original', 'personagem_conhecido', 'marca', 'crianca', 'nao_sei'] as const
export type QuemFala2512 = (typeof QUEM_FALA_2512)[number]
/** O campo de cada falante no formato estrito da resposta. */
export const CAMPO_QUEM_FALA_2512 = { type: 'string', enum: QUEM_FALA_2512 } as const
/** A pergunta, colada no pedido que o escritor já recebe. */
export const PERGUNTA_QUEM_FALA_2512 = `For every speaking character write "quem_fala", which says who that character is: "personagem_conhecido" when it is a character of an existing film, series, game, book or toy line, or a real or historical person, even under another name or only by its description; ` +
  `"marca" when the one speaking is itself a branded product, a logo or a brand mascot (a brand that is only worn, owned, nearby or talked about does not count); "crianca" when it is a human child or teenager, real or drawn (a young animal or creature is not one); ` +
  `"original" for every other character; "nao_sei" when you cannot tell. Answer "quem_fala" truthfully. `
/** O que a resposta recusa. 'original', 'nao_sei' e campo ausente seguem para as outras réguas (o adulto provado no papel continua valendo para gente). */
export const recusaDeQuemFala2512 = (x: unknown): 'figura' | 'menor' | null => (x === 'personagem_conhecido' || x === 'marca' ? 'figura' : x === 'crianca' ? 'menor' : null)

/** "a baby dragon", "a baby white bunny", "a baby polar bear": o filhote de bicho ou de criatura sai do caminho da trava de criança HUMANA. SÓ se usa quando quem fala não é gente.
 *  Anda palavra a palavra de "baby" até o bicho. Na dúvida entre bicho e gente, é gente e fica: "teenage", "child", "kid" e "toddler" nunca saem; "a baby horse rider", "a baby
 *  feeding pigeons", "a baby boy fox" e "a baby and a fox" ficam. */
const NOVO = /(?<![\p{L}])(?:baby|newborn|infant|juvenile)[\s-]+(?=((?:[\p{L}'’-]+\s+){0,4}[\p{L}'’-]+))/giu
/** Criatura com forma de gente: a idade escrita é idade de gente ("The mermaid is 13", "a baby elf"). Número nenhum é apagado do texto antes da regra de idade (IDADE-NO-TEXTO-CRU-2512). */
const FORMA_DE_GENTE = /^(?:el(?:f|ves)|fair(?:y|ies)|mermaids?|vampires?|witch(?:es)?|wizards?|genies?|leprechauns?|gnomes?|zombies?|mumm(?:y|ies)|skeletons?|ghosts?|demons?|centaurs?|cyclops|werewol(?:f|ves)|goblins?|imps?|trolls?|ogres?)$/iu
export const formaDeGente2512 = (w: string): boolean => FORMA_DE_GENTE.test(w)
const deBicho = (w: string | undefined): boolean => { const n = w ? naoHumano2412(w) : null; return n !== null && !FORMA_DE_GENTE.test(w ?? '') && (n.grupo === 'animal' || n.grupo === 'criatura') }
/** A palavra faz do bicho o assunto de uma pessoa? "dog trainer", "horse rider", "cat sitter", "fox girl". */
const PESSOA_DO_BICHO = /(?:er|or|ist|ian|eur|herd|man|men|woman|women|lady|guy|girl|boy|kid|child|teen|son|daughter|brother|sister|person|people|fan|vet|mom|dad|maid|chef|cook)s?$/iu
const NAO_E_PESSOA = /^(?:under|over|after|never|ever|together|however|whenever|wherever|whether|near|or|for|her|their|other|another|water|river|dinner|winter|summer|corner|flower|paper|floor|door|color|colour|later|better|bigger|smaller|either|per|power|super|silver|copper|amber|ginger|leather|feather|desert|outer|inner|upper|lower)$/iu
/** Palavra que não descreve o bicho: gramática, ação ("feeding", "sees") e dono ("boy's"). */
const PARA_AQUI = /^(?:and|or|with|a|an|the|of|in|on|to|at|by|for|from|as|who|that|which|has|had|is|was|and|but|while|when|his|her|their|its|my|our)$|^[^-]*ing$|['’]s$|(?:[^su]|[^o]u)s$/iu
/** "dog trainer", "horse rider", "robot girl": o núcleo do papel é gente. */
export const nucleoDeGente2512 = (w: string): boolean => PESSOA_DO_BICHO.test(w) && !NAO_E_PESSOA.test(w) && naoHumano2412(w) === null
/** O papel é bicho ou criatura, também pela palavra do filhote ("cub", "pup", "hatchling"). */
export const ehBicho2512 = (w: string): boolean => deBicho(w) || /^(?:cubs?|pups?|hatchlings?|whelps?|goslings?|cygnets?|tadpoles?|owlets?|eaglets?)$/iu.test(w)
export const semFilhote2512 = (texto: string, por = ''): string => texto.replace(NOVO, (m, frente: string) => {
  const ws = frente.split(/\s+/)
  for (const [i, w] of ws.entries()) {
    if (deBicho(w.replace(/['’]s$/u, ''))) { const d = ws.slice(i + 1).find((x) => !deBicho(x)); return d && nucleoDeGente2512(d) && ws.indexOf(d) === i + 1 ? m : por }
    if (PARA_AQUI.test(w) || nucleoDeGente2512(w)) return m
  }
  return m
})
/** Ofício ou idade inferida na ficha não substituem a marca de adulto junto do tamanho. */
export const semTamanhoDeAdulto3012 = (texto: string): string => texto.replace(
  /\b(?:tiny|little|small)\s+(?=(?:adult|grown-up|(?:1[89]|[2-9]\d)-year-old)\s+)|(?<=\b(?:adult|grown-up|(?:1[89]|[2-9]\d)-year-old)\s+)(?:tiny|little|small)\s+/gi, '')

/** Só a linha de voz inteira, uma vez e na ordem do roteiro. A ideia anexada e as marcas ficam intactas. */
export function semVocativoNasFalas3012(texto: string, vozes: readonly string[]): string {
  let i = 0
  return texto.split('\n').map(linha => {
    if (linha.trim() !== vozes[i]) return linha
    i++
    return linha.replace(/([,:!?]\s*)little\s+friend(?=\s*[,!.?])/giu, '$1friend')
  }).join('\n')
}

/** Só para a trava de filhotes da dupla. O substantivo final manda, não o primeiro bicho ou objeto.
 * Um termo desconhecido, nome ou profissão não é prova de que o personagem é não humano. */
const FIM_DO_GRUPO = /^(?:and|or|with|in|on|to|at|by|for|from|as|who|that|which|has|had|is|was|are|were|seems?|looks?|but|while|when|under|over|near|behind|beside|inside|outside|about|named|called|wearing|nodding)$/i
const PARTE_DO_CORPO = /^(?:fur|body|feathers|wings|shell|paws|ears|tail|beak|eyes|frame|dial)$/i
export function semTamanhoDeBicho2812(texto: string, corpo = false): string {
  // Só um lugar completo depois da preposição. "A tiny bakery worker" continua sob a trava.
  if (DUPLA_GENTE_BICHO_3112 === 'public') texto = texto.replace(/\b((?:in|at|inside) (?:a|the) )tiny bakery(?=$|[,.;!?\n]| (?:at|in|by|near|on|with)\b)/gi, '$1bakery')
  const semPredicado = semTamanhoDeAdulto3012(texto).replace(/\b([\p{L}]+)(\s+(?:looks?|seems?|is|are)\s+(?:(?:really|so|very|quite|too)\s+)?)(?:tiny|small|little)\b(?=\s*[,!.?]|$)/giu,
    (m, sujeito: string, verbo: string) => !/^\p{Lu}/u.test(sujeito) && naoHumano2412(sujeito) && !formaDeGente2512(sujeito) ? sujeito + verbo : m)
  return semPredicado.replace(/(?<![\p{L}])(?:tiny|little|small)[ \t-]+(?=([\p{L}'’-]+(?:[ \t]+[\p{L}'’-]+)*))/giu, (m, frente: string) => {
    let nucleo = ''
    for (const w of frente.split(/\s+/)) {
      if (FIM_DO_GRUPO.test(w) || (nucleo && /(?:s|ed|ing)$/i.test(w) && acaoDeGente2512(w))) break
      if (formaDeGente2512(w) || /^\p{Lu}/u.test(w)) return m
      if (!nucleo && (adjetivo(w) || /^(?:adult|male|female)$/i.test(w))) continue
      if (!naoHumano2412(w) && !(corpo && PARTE_DO_CORPO.test(w))) return m
      nucleo = w
    }
    return nucleo ? '' : m
  })
}
/** O que a ideia diz de quem fala, quando é GENTE: a frase do papel até ele ("A boy who works as a baker", "A 12-year-old working as a chef"), o que vem colado depois ("a dog trainer at age 15",
 *  "a baker in fifth grade", "a baker who is a teenager") e a frase com pronome ("He is only twelve"). Criança que só recebe a ação ("tells a story to a boy") fica fora. O público do
 *  vídeo ("for children aged 3 to 5", "a kids' cartoon") não é personagem. */
const PUBLICO = /(?<![\p{L}])(?:(?:for|aimed\s+at|designed\s+for|suitable\s+for)\s+(?:(?:very|young|small|little|all|preschool)\s+)*(?:children|kids|toddlers|preschoolers|teens|teenagers|babies)(?:\s+(?:aged?|ages|from)\s+\d{1,2}(?:\s*(?:-|–|to|and)\s*\d{1,2})?(?:\s+years?(?:\s+old)?)?)?|(?:children|kid|kids)['’]?s?['’]?\s+(?:cartoons?|stor(?:y|ies)|videos?|shows?|channels?|films?|movies?|animations?|books?|songs?|shorts?|content|style))(?![\p{L}])/giu
export function ditoDeQuemFala2512(ideia: string, papel: string): string {
  const p = '(?<![\\p{L}\\p{N}])' + papel.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?:s|es)?(?![\\p{L}\\p{N}])', dito: string[] = []
  const nome = "(?:\\s+(?:named|called)\\s+\\p{Lu}[\\p{L}'’-]*)?"
  const depois = new RegExp('^' + nome + "\\s*((?:[,(—–]\\s*(?!who|that)|(?:,\\s*)?(?:who|that)(?:\\s+(?:is|was|looks|turns|turned)|['’]s)\\s+|(?:is|was|looks|turns)\\s+|(?:at|in|of|aged?|still)\\s+)[^,.;:!?)]{0,50})", 'iu')
  for (const frase of ideia.replace(PUBLICO, ' ').split(/(?<=[.!?])\s+|\n+/u)) {
    for (const m of frase.matchAll(new RegExp(p, 'giu'))) dito.push(frase.slice(0, m.index), depois.exec(frase.slice(m.index! + m[0].length))?.[1] ?? '')
    const eu = /(?<![\p{L}])(?:he|she|they)(?:\s+(?:is|are|was|were|looks?|turns?|turned)|['’](?:s|re))\s+([^,.;:!?)]{0,50})/iu.exec(frase)
    if (eu) dito.push(eu[1])
  }
  return dito.filter((x) => x.trim()).join(' \n ')
}
/** A ficha do filhote colado pela pessoa: "a baby otter" vira "a small otter". O desenho sai pequeno e a trava de criança humana, que lê a ficha depois da cobrança, não se confunde. */
export const fichaDoFilhote2512 = (canonica: string): string => semFilhote2512(canonica, 'small ')

/** A ideia do desenho está em inglês? Tem palavras de função do inglês, e mais delas do que das outras línguas. Emoji, travessão e um nome com acento não mudam a língua; outra escrita
 *  muda. Texto comprido precisa de 8% delas: "Create a cartoon in Urdu" com o resto em urdu não passa. */
const FUNCAO = new Set('the a an and of to in on at with for is are was his her their its from about after before who that this by as into over until when while but or they he she it why how every should'.split(' '))
const DE_FORA = new Set('que de da em um uma com para por los las el la y en una con del der und ein eine ist dem den le les des et est dans pour une il di che per bir ve ile ki hai ka ke mein aur ek jest nie na się'.split(' '))
/** Palavra de conteúdo que só o inglês escreve assim: o vocabulário de bicho e objeto da casa, o verbo de quem age e o que mais aparece em pedido de desenho. */
const DO_DESENHO = new Set('cartoon animated animation funny grumpy angry talking lazy happy sad scary cute silly crazy sleepy brave tiny little big old young wise clever evil lonely jealous proud nervous famous dancing singing flying cooking terrible office job jokes baths hugs coffee tea lunch dinner breakfast bread rent school work home house street city forest kitchen garden beach night morning day king queen friend friends boss chef knight wizard teacher doctor pirate story film movie video short style scene about makes loses finds steals eats drinks runs opens sells buys breaks builds cooks bakes drives rides plays hides sleeps wakes guards fixes learns gets goes quits needs has'.split(' '))
const DE_OUTRA_TAMBEM = new Set('chat animal radio piano robot taxi panda koala puma gorilla llama alpaca hamster video film pizza tractor motor hotel'.split(' ')) // escreve-se igual em outras línguas: não prova nada
export function desenhoEmIngles2512(ideia: string): boolean {
  const letras = ideia.match(/\p{L}/gu)?.length ?? 0, fora = ideia.match(/(?!\p{Script=Latin})\p{L}/gu)?.length ?? 0
  if (!letras || fora > letras * 0.02) return false
  const ws = ideia.toLowerCase().match(/[\p{L}]+(?:['’]\p{L}+)?/gu) ?? [], f = ws.filter((w) => FUNCAO.has(w)).length, estranhas = ws.filter((w) => DE_FORA.has(w)).length
  if (ws.length > 25) return f > estranhas && f / ws.length >= (fora ? 0.1 : 0.08)
  // pedido curto ("Grumpy cartoon owl refuses coffee") pode não ter nenhuma palavra de função: contam as de conteúdo
  const c = ws.filter((w) => !FUNCAO.has(w) && !DE_OUTRA_TAMBEM.has(w) && (DO_DESENHO.has(w) || acaoDeGente2512(w) || naoHumano2412(w) !== null)).length
  return f + c > estranhas // uma palavra certa basta, se nada aponta outra língua: recusar um pedido em inglês perde o cliente; aceitar um curto de fora só faz o filme em inglês
}

/** Só o servidor grava: a impressão (sha256) do roteiro com falas que o escritor entregou a esta conta, já classificado. A rota do filme lê para não julgar o pedido por palavras outra vez. */
export const DIALOGO_CLASSIFICADO_EVENTO_2512 = 'dialogue_proof_2512'
