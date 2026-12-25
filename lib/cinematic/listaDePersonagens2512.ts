// KINEO-LISTA-DE-PERSONAGENS-2512 — quem cola um roteiro completo descreve o elenco em lista, uma linha por pessoa: "OWEN (Main Character): Teenage boy with
// black hair, red raincoat, grey pants." Nenhum leitor do pedido lia essa forma (só "Owen, a teenage boy…" e "a boy named Owen"): a ficha saía sem aparência,
// a folha do personagem desenhava uma pessoa qualquer e a leitura da folha escrevia essa pessoa em toda cena, contra o que o cliente pediu.
// Regra fechada: uma única linha com o nome no começo, seguida de texto que descreve um ser (quem é + cabelo, pele ou roupa). Fala, pergunta, ação sem
// aparência, nome repetido com descrições diferentes ou outra pessoa do elenco na mesma frase = nada muda. Módulo puro.
export type ModoListaDePersonagens2512 = 'off' | 'public'
/** 'off' = a ficha de antes, byte a byte. */
export const LISTA_DE_PERSONAGENS_2512: ModoListaDePersonagens2512 = 'public'
export const LISTA_DE_PERSONAGENS_2512_VERSAO = 'lista_de_personagens_2512_v1'
const TETO = 200

const limpa = (s: string) => s.replace(/\s+/g, ' ').trim()
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const lista = (palavras: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${palavras})(?![\\p{L}\\p{N}])`, 'iu')
/** O traço que se vê: cabelo, pele, olhos, barba, pelo ou o que veste. */
const TRACO = lista('hair|haired|[\\p{L}]+-haired|braids?|bald|beard|bearded|moustache|mustache|freckles|skin|[\\p{L}]+-skinned|eyes|fur|feathers|mane|collar|wearing|dressed in|coat|raincoat|jacket|hoodie|sweater|shirt|t-shirt|blouse|dress|skirt|suit|uniform|robe|cloak|cape|armou?r|hat|cap|helmet|mask|scarf|apron|overalls|jeans|pants|trousers|shorts|boots|sneakers|shoes|glasses|cabelos?|tranças|barba|bigode|careca|pele|olhos|vestindo|usando|casaco|jaqueta|camisa|camiseta|vestido|saia|terno|calça|chapéu|boné|máscara|óculos|pelo|pelagem|cabello|trenzas|bigote|piel|ojos|vistiendo|llevando|chaqueta|abrigo|falda|traje|pantalones?|sombrero|gorra|gafas|pelaje')
/** Linha de fala ou de narração: quem descreve um personagem não fala com ninguém. Só vale para a frase aproveitada. */
const FALA = /["“”«»?!]|(?<![\p{L}\p{N}])(?:I|I'm|I’m|I'll|I’ll|you|your|my|me|we|our|us|let's|let’s|eu|você|vocês|meu|minha|nós|yo|tú|usted|mi|nosotros)(?![\p{L}\p{N}])/iu
/** A frase que conta um acontecimento e não um retrato. */
const ACAO = lista('then|suddenly|when|while|after|before|walks|runs|opens|looks|turns|enters|finds|picks|takes|grabs|puts|sees|says|smiles|stands|sits|holds|pulls|removes|então|quando|enquanto|entra|corre|abre|olha|pega|entonces|cuando|mientras|mira|toma')

/** O trecho que descreve `nome` na lista de personagens do pedido, ou null. `outros` = os demais nomes do elenco. */
export function descricaoNaLista2512(pedido: string, nome: string, outros: ReadonlyArray<string> = [], modo: ModoListaDePersonagens2512 = LISTA_DE_PERSONAGENS_2512): string | null {
  const alvo = limpa(String(nome ?? '')).replace(/^the\s+/i, '') // "the father" na ficha, "Father:" na lista
  if (modo !== 'public' || !pedido || alvo.length < 2) return null
  const linha = new RegExp(`^[\\s*•·#>\\-–—]*(?:\\d{1,2}[.)]\\s*)?\\**(?:(?:main )?character\\s*[—–:-]\\s*|personagem principal\\s*[—–:-]\\s*|the\\s+)?${escapa(alvo).replace(/ /g, '\\s+')}\\**\\s*(?:\\([^()\\n]{1,60}\\)\\s*)?\\**\\s*(?::|[–—]|-(?=\\s))\\**[^\\S\\n]*\\n?[^\\S\\n]*(\\S[^\\n]*)$`, 'gimu')
  const achadas = new Set<string>()
  for (const m of pedido.matchAll(linha)) {
    const frases = limpa(m[1].replace(/\*/g, '')).split(/(?<=[.;])\s+/u).filter((f) => TRACO.test(f) && !FALA.test(f) && !ACAO.test(f))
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
