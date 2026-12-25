// KINEO-LISTA-DE-PERSONAGENS-2512 — quem cola um roteiro completo descreve o elenco em lista, uma linha por pessoa: "OWEN (Main Character): Teenage boy with
// black hair, red raincoat, grey pants." Nenhum leitor do pedido lia essa forma (só "Owen, a teenage boy…" e "a boy named Owen"): a ficha saía sem aparência,
// a folha do personagem desenhava uma pessoa qualquer e a leitura da folha escrevia essa pessoa em toda cena, contra o que o cliente pediu.
// Regra fechada: uma única linha com o nome no começo, seguida de um retrato: ou ele COMEÇA dizendo quem é a pessoa ("teenage boy", "menino"), ou o papel vem
// entre parênteses; e o retrato não tem verbo conjugado ("The red raincoat hung by the door" é fala). Fala, pergunta, ação, nome repetido com descrições diferentes ou outra pessoa do elenco na mesma frase = nada muda. Módulo puro.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { canonicaLiteral, figuraConhecidaJuiz } from '@/lib/cinematic/juizFicha'
import { figuraConhecida } from '@/lib/cinematic/personagemAjuste'

export type ModoListaDePersonagens2512 = 'off' | 'public'
/** 'off' = a ficha de antes, byte a byte. */
export const LISTA_DE_PERSONAGENS_2512: ModoListaDePersonagens2512 = 'public'
export const LISTA_DE_PERSONAGENS_2512_VERSAO = 'lista_de_personagens_2512_v2'
const TETO = 200
const CORTE_DA_TELA = 600

const limpa = (s: string) => s.replace(/\s+/g, ' ').trim()
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const lista = (palavras: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${palavras})(?![\\p{L}\\p{N}])`, 'iu')
/** O traço que se vê: cabelo, pele, olhos, barba, pelo ou o que veste. */
const TRACOS = 'hair|haired|[\\p{L}]+-haired|braids?|bald|beard|bearded|moustache|mustache|freckles|skin|[\\p{L}]+-skinned|eyes|fur|feathers|mane|collar|wearing|dressed in|coat|raincoat|jacket|hoodie|sweater|shirt|t-shirt|blouse|dress|skirt|suit|uniform|robe|cloak|cape|armou?r|hat|cap|helmet|mask|scarf|apron|overalls|jeans|pants|trousers|shorts|boots|sneakers|shoes|glasses|cabelos?|tranças|barba|bigode|careca|pele|olhos|vestindo|usando|casaco|jaqueta|camisa|camiseta|vestido|saia|terno|calça|chapéu|boné|máscara|óculos|pelo|pelagem|cabello|trenzas|bigote|piel|ojos|vistiendo|llevando|chaqueta|abrigo|falda|traje|pantalones?|sombrero|gorra|gafas|pelaje'
const TRACO = lista(TRACOS)
export const TRACO_2512 = TRACO
/** Linha de fala ou de narração: quem descreve um personagem não fala com ninguém. Só vale para a frase aproveitada. */
const FALA = /["“”«»?!]|(?<![\p{L}\p{N}])(?:I|I'm|I’m|I'll|I’ll|you|your|my|me|we|our|us|let's|let’s|eu|você|vocês|meu|minha|nós|yo|tú|usted|mi|nosotros)(?![\p{L}\p{N}])/iu
/** A frase que conta um acontecimento e não um retrato. */
const ACAO = lista('is|are|was|were|has|had|have|does|did|will|would|can|could|hung|hangs|suits|fits|looked|wore|walked|ran|opened|stood|sat|held|came|comes|goes|went|made|makes|left|lost|loves?|loved|hates?|hated|needs?|wants?|likes?|smells?|feels?|felt|knows?|knew|thinks?|said|told|gave|gives|kept|keeps|é|era|está|estava|tem|tinha|foi|ficou|fica|caiu|cai|combina|es|fue|tiene|tenía|estaba|quedó|cayó|then|suddenly|when|while|after|before|walks|runs|opens|looks|turns|enters|finds|picks|takes|grabs|puts|sees|says|smiles|stands|sits|holds|pulls|removes|então|quando|enquanto|entra|corre|abre|olha|pega|entonces|cuando|mientras|mira|toma')

/** Quem é a pessoa, dito logo no começo: "teenage boy", "a tall, weary woman", "menino de 9 anos". O que vem depois só pode ser vírgula, ligação ou o fim. */
const SER = 'man|woman|boy|girl|kid|child|baby|toddler|teen|teenager|male|female|person|guy|lady|gentleman|elder|grandmother|grandfather|grandma|grandpa|mother|father|mom|dad|son|daughter|brother|sister|robot|creature|dragon|monster|alien|fairy|elf|wizard|witch|dog|cat|puppy|kitten|fox|bear|rabbit|bunny|mouse|bird|owl|wolf|lion|horse|homem|mulher|menino|menina|garoto|garota|criança|bebê|rapaz|moça|jovem|senhor|senhora|idoso|idosa|avó|avô|mãe|pai|robô|criatura|dragão|cachorro|gato|gata|raposa|urso|coelho|hombre|mujer|niño|niña|chico|chica|joven|anciano|anciana|abuela|abuelo|madre|padre|perro|zorro|oso|conejo|character|figure|hero|heroine|warrior|knight|king|queen|prince|princess|detective|student|teacher|doctor|soldier|personagem|personaje|guerreiro|guerrero|rei|rainha|rey|reina|princesa|príncipe'
const COMECA_POR_QUEM = new RegExp(`^(?:(?:an?|the|um|uma|o|a|un|una|el|la)\\s+)?(?:(?!(?:hair|coat|raincoat|jacket|dress|hat|eyes|skin|of|with|in|on|and|to|for|by)(?![\\p{L}]))[\\p{L}\\p{N}'’-]+,?\\s+){0,5}(?:${SER})(?=\\s*(?:$|[,.;:(–—-]|(?:with|in|wearing|dressed|who|aged|around|about|and|from|of|named|com|de|vestindo|usando|que|con|vestido|vestida|vistiendo)(?![\\p{L}])))`, 'iu')
/** A frase seguinte do retrato: "Black hair and a red coat.", "Wearing a blue robe." Depois do traço, a mesma régua: vírgula, ligação ou o fim. */
const COMECA_POR_TRACO = new RegExp(`^(?:(?:wearing|dressed|vestindo|usando|vistiendo|llevando)(?![\\p{L}])|(?:[\\p{L}\\p{N}'’-]+,?\\s+){0,5}(?:${TRACOS})(?=\\s*(?:$|[,.;:(–—-]|(?:with|in|and|of|on|com|de|e|con|y)(?![\\p{L}]))))`, 'iu')
/** O papel entre parênteses depois do nome: "(Main Character)", "(35)", "(the mother)". "(whispering)" é jeito de falar. */
const PAPEL = lista(`main|lead|character|protagonist|antagonist|hero|heroine|villain|friend|narrator|supporting|principal|personagem|personaje|protagonista|vilão|amigo|amiga|\\d{1,3}|${SER}`)

/** O texto onde a lista é lida: o pedido inteiro, quando se tem; senão o que a tela mandou, sem a última linha se ela foi cortada no meio. */
export function pedidoParaALista2512(ideiaDaTela: unknown, inteiro?: string | null): string {
  const texto = String((typeof inteiro === 'string' && inteiro) || (typeof ideiaDaTela === 'string' ? ideiaDaTela : '')).replace(/\r\n?/g, '\n')
  const cortado = !inteiro && texto.length === CORTE_DA_TELA && !/[.!?\n]\s*$/u.test(texto)
  return (cortado ? texto.slice(0, Math.max(0, texto.lastIndexOf('\n'))) : texto).replace(/\[[^\]\n]{0,400}\]/g, ' ')
}

/** A linha "NOME (papel): descrição" da lista. */
const linhaDoNome = (alvo: string): RegExp => new RegExp(`^[^\\S\\n]*(?:[*•·#>\\-–—][*•·#>\\-–— \\t]*)?(?:\\d{1,2}[.)][* \\t]*)?(?:(?:main )?character\\s*[—–:-]\\s*|personagem principal\\s*[—–:-]\\s*|the\\s+)?${escapa(alvo).replace(/ /g, '\\s+')}[* \\t]*(?:\\(([^()\\n]{1,60})\\)[* \\t]*)?(?::|[–—]|-(?=\\s))[* \\t]*(?:\\n[^\\S\\n]*)?(\\S[^\\n]*)$`, 'gimu')
/** As linhas da lista que começam por este nome, com o papel entre parênteses e o corpo, para quem lê outras formas de retrato. */
export function linhasDaLista2512(pedido: string, nome: string): Array<{ papel: string; corpo: string }> {
  const alvo = limpa(String(nome ?? '')).replace(/^the\s+/i, '')
  return alvo.length < 2 ? [] : [...String(pedido ?? '').matchAll(linhaDoNome(alvo))].map((m) => ({ papel: m[1] ?? '', corpo: limpa(m[2].slice(0, 1200).replace(/\*/g, '')) }))
}

/** O trecho que descreve `nome` na lista de personagens do pedido, ou null. `outros` = os demais nomes do elenco. */
export function descricaoNaLista2512(pedido: string, nome: string, outros: ReadonlyArray<string> = [], modo: ModoListaDePersonagens2512 = LISTA_DE_PERSONAGENS_2512): string | null {
  const alvo = limpa(String(nome ?? '')).replace(/^the\s+/i, '') // "the father" na ficha, "Father:" na lista
  if (modo !== 'public' || !pedido || alvo.length < 2) return null
  const linha = linhaDoNome(alvo)
  const achadas = new Set<string>()
  for (const m of pedido.matchAll(linha)) {
    const temPapel = PAPEL.test(m[1] ?? ''), corpo = limpa(m[2].slice(0, 1200).replace(/\*/g, ''))
    if (!temPapel && !COMECA_POR_QUEM.test(corpo)) continue
    const frases = limpa(m[2].slice(0, 1200).replace(/\*/g, '')).split(/(?<=[.;])\s+/u).filter((f) => (COMECA_POR_QUEM.test(f) || COMECA_POR_TRACO.test(f)) && TRACO.test(f) && !FALA.test(f) && !ACAO.test(f))
    // a frase com o retrato; as outras ("Curious and brave.") falam do jeito da pessoa
    const retrato = limpa(frases.join(' ')).replace(/[.;]+(?=\s)/gu, ',').replace(/[\s.,;:]+$/u, '')
    if (retrato.split(' ').length < 3) continue
    achadas.add(retrato)
  }
  if (achadas.size !== 1) return null
  let [retrato] = [...achadas]
  if (outros.some((o) => { const n = limpa(String(o ?? '')); return n.length > 1 && n.replace(/^the\s+/i, '').toLowerCase() !== alvo.toLowerCase() && lista(escapa(n)).test(retrato) })) return null
  if (retrato.length > TETO) { const v = retrato.slice(0, TETO).lastIndexOf(','); if (v < 30) return null; retrato = retrato.slice(0, v) }
  // "Teenage boy…" no meio da ficha começa em minúscula; nome próprio e sigla ficam
  return /^\p{Lu}\p{Ll}+ \p{Ll}/u.test(retrato) ? retrato[0].toLowerCase() + retrato.slice(1) : retrato
}

/** O elenco com a linha que o cliente escreveu na lista: ela vence a ficha sorteada e a que só tinha o papel. Figura conhecida ou mítica fica como está.
 *  `trocas` = [ficha de antes, ficha nova], para os planos já escritos. Nunca mexe no objeto recebido. */
export function elencoComListaDoPedido2512(ideiaDaTela: unknown, elenco: ReadonlyArray<FichaDePersonagem>, inteiro?: string | null): { elenco: FichaDePersonagem[]; trocas: Array<[string, string]> } {
  const pedido = pedidoParaALista2512(ideiaDaTela, inteiro), nomes = elenco.map((f) => f.nome), trocas: Array<[string, string]> = []
  const saida = elenco.map((f) => {
    if ((f.origem as string) === 'mitica' || figuraConhecidaJuiz(f.nome) || figuraConhecida(f.nome)) return { ...f }
    const linha = descricaoNaLista2512(pedido, f.nome, nomes)
    if (!linha || f.canonica.includes(linha)) return { ...f }
    const canonica = canonicaLiteral(f, linha, null, null)
    trocas.push([f.canonica, canonica])
    return { ...f, canonica, origem: 'autor' as FichaDePersonagem['origem'] }
  })
  return { elenco: saida, trocas }
}
