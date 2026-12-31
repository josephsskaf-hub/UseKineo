// KINEO-DUPLA-3-3012 — quem são os dois que conversam, lidos da IDEIA pelo código, antes de chamar o modelo.
// A medida de 30/12 (24 pedidos, 10 saíram) mostrou o modelo escrevendo "first animal" no lugar do bicho, pondo o espantalho para falar e dando 4 anos a um cachorro. Aqui o elenco sai do
// texto da pessoa: nome, bicho ou objeto, adjetivos, roupa e ofício. O modelo recebe os dois prontos e só escreve as falas (falasDaDupla3012.ts).
//
// O leitor anda palavra a palavra e só responde quando entende a frase. Os dois são bicho, criatura ou objeto do vocabulário fechado da casa (naoHumano2412), o mesmo que a rota do filme lê
// depois. Gente, palavra desconhecida no lugar de quem fala ou mais de uma leitura possível = null, e a chamada antiga decide, com as réguas dela. Nunca adivinha.
// Ele NÃO é a trava: criança, filhote, figura conhecida e marca são lidas na ideia inteira pelo escritor, antes e depois. Puro: sem rede, sem banco.
import { adjetivo, apostoDoBicho2412, bichoComOficio2412, naoHumano2412 } from '@/lib/cinematic/bichoFala2412'
import { formaDeGente2512 } from '@/lib/cinematic/quemFala2512'
import { apostoDeQuemFala2412 } from '@/lib/cinematic/dialogoVira2412'
import { rotuloDaDupla3012 } from '@/lib/cinematic/genteDaDupla3012'
import { comCerteza3012 } from '@/lib/cinematic/certezaDaDupla3012'
import { ABRE, ACHA, ADVERBIO, AUX_PLURAL, CALAR, COISA_COM_NOME_DE_BICHO, COISA_FAZ, CORPO, COM_ALGUEM, CONVERSA, DAR, DET, DE_BRINQUEDO, DIRETO, FALAR, FILME, GENTE, GRUDA, IRREGULAR, LACO, LIDA_COM_BICHO, LUGAR_NATURAL, NAO_E_ALGUEM, NAO_E_NOME, NAO_SE_LEVA, NAO_SE_VE_EM, NOME_E_COISA, AOS_PARES, NO_CORPO_3012, OFICIO, OFICIO_COM_MAN, PARA, PARENTE, PORCAO, PREPOSICAO, RELACAO, ROUPA, SEM_PLURAL, SENTE, SINGULAR, SO_GOSTO, SO_IMAGINA, SUBORDINA, TITULO, VASILHA, VERBO, VISTO, singular, animado, artigo, auxiliar, bicho, gente, maiuscula, pessoa } from '@/lib/cinematic/palavrasDaDupla3012'

/** Quem escolhe os dois. 'off' = a chamada antiga em tudo, como antes de 30/12 (é o que desfaz esta obra). */
export const DUPLA_PELO_CODIGO_3012 = 'on' as 'on' | 'off'

export type Personagem3012 = {
  nome: string | null // o que a ideia dá, sem título: "Mrs. Bramble" = Bramble
  especie: string // a palavra do vocabulário, no singular: "rabbit", "bear", "vacuum"
  papel: string // com o que gruda nela: "polar bear", "coffee cup", "robot vacuum"
  adjetivos: string[] // "small", "white"
  traje: string // "a red scarf"; vazio quando a ideia não veste ninguém
  oficio: string // "taxi driver"
  genero: 'man' | 'woman' | null
  idade?: number // só para gente com prova no próprio papel
  ini: number; fim: number // o trecho da ideia que o apresenta
}
export type DoisDaIdeia3012 = { a: Personagem3012; b: Personagem3012; iguais: boolean /* dois do mesmo bicho */ }

type Token = { w: string; cru: string; ini: number; fim: number; p: boolean }
type Nucleo = { mods: string[]; palavra: string; especie: string; plural: boolean; oficio: string; fim: number; posse: boolean }
type Nome = { nome: string; titulo: string; fim: number }
/** O verbo que pode vir depois de alguém: "argues", "argue", ou qualquer um quando ele veio solto ("Owl refuses coffee", "Toaster and fridge argue"). */
type Forma = 's' | 'base' | 'ambas'
/** Um personagem lido no texto. `fim` = a palavra seguinte. `det` = o artigo dele. `bem` = veio com nome ou artigo, não solto. */
type Grupo = { quem: Personagem3012; fim: number; quantos: 1 | 2 | 9; det: string; bem: boolean; dorme: boolean }
type Par = { dois: [Personagem3012, Personagem3012]; fim: number }

/** "A CAT AND A DOG ARGUE", "A Cat and a Dog Share a Flat": quando até o verbo ou o artigo vem com maiúscula, ela não diz quem tem nome, e o texto é lido sem ela. */
function semCaixa(T: readonly Token[]): boolean {
  const meio = T.filter((t, i) => i > 0 && !t.p && t.w !== 'i' && !/^[.!?:\n]$/.test(T[i - 1].cru)), maioria = (l: readonly Token[]): boolean => l.filter((t) => /^\p{Lu}/u.test(t.cru)).length > l.length / 2
  return maioria(meio.filter((t) => VERBO.has(t.w) || adjetivo(t.w))) || maioria(meio.filter((t) => PARA.has(t.w) || DET.has(t.w)))
}
function separar(texto: string): Token[] {
  texto = texto.replace(/"[^"\n]*"|“[^”\n]*”/gu, (dito) => ' '.repeat(dito.length)) // o que está entre aspas é fala, não é a história
  const lidos = [...texto.matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*|[.,;:!?()—–\n&]|(?<=\s)-(?=\s)/gu)]
    .map((m) => ({ w: m[0] === '&' ? 'and' : m[0].toLowerCase().replace(/’/g, "'"), cru: m[0], ini: m.index, fim: m.index + m[0].length, p: m[0] !== '&' && !/[\p{L}\p{N}]/u.test(m[0]) }))
  return lidos.filter((t, i) => !(t.cru === '.' && i > 0 && /^(?:mr|mrs|ms|dr|vs|sgt|prof|capt)$/.test(lidos[i - 1].w))) // o ponto de "Mrs." não acaba a frase; o de "Meet Captain.", sim
}
function lerTokens(texto: string): Token[] {
  const T = separar(texto)
  return semCaixa(T) ? T.map((t) => ({ ...t, cru: t.cru.toLowerCase() })) : T
}

/** O leitor de uma ideia: cada função recebe a posição de uma palavra e devolve o que leu dali, ou null. */
function leitor(texto: string) {
  const T = lerTokens(texto)
  const w = (i: number): string => T[i]?.w ?? '', cru = (i: number): string => T[i]?.cru ?? ''
  const acaba = (i: number): boolean => i >= T.length || /^[.!?;:\n]$/.test(cru(i))
  const comMaiuscula = (i: number): boolean => /^\p{Lu}[\p{L}'’-]*$/u.test(cru(i)) && !PARA.has(w(i)) && !DET.has(w(i)) && !NAO_E_NOME.has(w(i))

  /** A palavra depois do bicho já é o verbo (ou um advérbio)? A concordância decide: de um só vem "argues" ('s'), de dois vem "argue" ('base'). Assim "coach" em "an eagle life coach" é ofício, e
   *  "a magpie watch a parade", depois de um "and", é verbo. */
  function verboAqui(i: number, cabeca: number, forma: Forma): boolean {
    const x = w(i), seguinte = w(i + 1)
    if (x === 'vacuum') return false // "a robot vacuum"
    const flexao = !VERBO.has(x) || /ing$/.test(x) ? '' : SINGULAR.has(x) ? (/s$/.test(x) ? 's' : '') : 'base', verbo = VERBO.has(x) && (!flexao || forma === 'ambas' || flexao === forma)
    if (bicho(x)) return verbo && (forma === 's' || animado(bicho(w(cabeca))?.palavra ?? '') || DET.has(seguinte))
    if (verbo || /ly$/.test(x) || ADVERBIO.has(x)) return true
    if (x === 'passenger' || pessoa(x)) return false
    if (/(?:ing|ed)$/.test(x) && x.length > 4) return !/^(?:pudding|building|ceiling|painting|clothing|icing|topping|wedding|darling|dumpling|stocking)s?$/.test(x)
    // verbo que a lista não tem: "a cheetah and a bicycle settle it"
    return forma !== 's' && /^(?:it|them|each|a|an|the|their|his|her|its|who|how|whether|what|why|about|over)$/.test(seguinte)
  }
  /** "meets", e "met" quando não há artigo antes: "a love struck moth" é adjetivo. */
  const conjugado = (x: string, solto: boolean): boolean => !bicho(x) && ((/s$/.test(x) && SINGULAR.has(x)) || (solto && IRREGULAR.has(x) && !/^(?:lost|left|stuck|felt|broke|cut|split|hurt)$/.test(x)))
  /** "small white rabbit", "snail taxi driver", "robot vacuum cleaner": os adjetivos, o bicho e o ofício. A última palavra tem de ser conhecida: em "fish tank" quem manda é o tanque. */
  function nucleo(i: number, forma: Forma = 's'): Nucleo | null {
    let ini = i, k = i, ult = -1, posse = false
    for (; k < T.length && k - ini < 9; k++) {
      if (T[k].p || PARA.has(w(k)) || (k > ini && DET.has(w(k))) || (w(k) === 'next' && w(k + 1) === 'door')) break // "the skunk next door"
      if (ult < 0 && conjugado(w(k), !DET.has(w(i - 1)))) return null // "Pip meets Olive": o verbo não é adjetivo da azeitona
      if (/'s$/.test(w(k))) { if (ult >= 0) return null; ini = k + 1; posse = true; continue } // "the farmer's old cow"; "a crow's best spoon" é da colher
      if (ult >= 0 && (w(k) === w(ult) || verboAqui(k, ult, forma) || (/^\p{Lu}/u.test(cru(k)) && !/^\p{Lu}/u.test(cru(ult))))) break // "from a flamingo flamingo is scared"
      if (bicho(w(k))) ult = k
      if (ult === k && animado(bicho(w(k))!.palavra) && bicho(w(k))!.palavra !== w(k) && !SEM_PLURAL.has(w(k)) && !/'s$/.test(w(k + 1)) && bicho(w(k + 1)) === null && !gente(w(k + 1)) && !gente(w(k + 2))) { k++; break } // depois de um bicho no plural o nome acabou: "two rabbits | model hats"
    }
    const vivo = T.slice(ini, ult).findIndex((t) => animado(bicho(t.w)?.palavra ?? '')) + ini
    if (ult >= 0 && vivo >= ini && k > ult + 1 && pessoa(w(k - 1)) && w(ult) !== 'vacuum') ult = vivo // "a snail taxi driver", "a mouse piano teacher": o ofício leva a coisa junto
    const nh = ult < 0 ? null : bicho(w(ult))
    if (!nh || (posse && bicho(w(ini - 1)))) return null
    const mods = T.slice(ini, ult).map((t) => t.w)
    if (mods.some((m) => GENTE.test(m) || /^(?:all|every|each|most|few|several|many|more|other|another)$/.test(m) || (m === 'whole' && !/^an?$/.test(w(ini - 1))))) return null
    let resto = T.slice(ult + 1, k).map((t) => t.w), fim = ult + 1, oficio = ''
    if (nh.palavra === 'vacuum' && resto[0] === 'cleaner') { resto = resto.slice(1); fim++ }
    if (resto.length && !nomeDepois(fim)) { // sobrou um substantivo: é o ofício do bicho ("mouse chef"), ou a coisa é outra ("dog trainer", "fish tank")
      const cargo = resto.join(' ')
      const ultimo = resto[resto.length - 1], motorista = /^(?:(?:taxi|cab|bus|truck|train|delivery|limo) )?driver$/.test(cargo)
      const dele = cargo === 'passenger' || motorista || OFICIO_COM_MAN.test(ultimo) || (resto.length <= 3 && (OFICIO.has(singular(ultimo)) || /^(?:customer|tourist|guest|host|bodybuilder|instructor)s?$/.test(ultimo) || (resto.length > 1 && pessoa(ultimo))) && (resto.length > 1 || !LIDA_COM_BICHO.test(ultimo)) && bichoComOficio2412(nh.palavra + ' ' + ultimo))
      if (!animado(nh.palavra) || !dele) return null
      oficio = nh.palavra !== w(ult) || /[^s]s$/.test(ultimo) ? cargo.replace(/([^s])s$/, '$1') : cargo; fim = k
    }
    return { mods, palavra: w(ult), especie: nh.palavra, plural: nh.palavra !== w(ult) && !SEM_PLURAL.has(w(ult)), oficio, fim, posse }
  }
  /** "in a red scarf", ", wearing round glasses", "with a blue cap and boots". Lugar e assunto ("in the rain", "with a secret") não vestem ninguém. */
  function vestido(i: number): { traje: string; fim: number } {
    const nada = { traje: '', fim: i }
    let k = cru(i) === ',' ? i + 1 : i
    if (/^(?:who|that)$/.test(w(k))) k++
    if (w(k) === 'is' && w(k + 1) === 'wearing') k++
    if (!/^(?:in|with|wearing|wears|sporting|has|carrying|holding)$/.test(w(k)) || (w(k) === 'has' && !/^(?:who|that)$/.test(w(k - 1)))) return nada
    const item = (j: number): number => { // onde acaba "two metal arms", ou 0
      if (/^(?:no|either|neither|zero)$/.test(w(j))) return 0 // "with no hat"
      let q = DET.has(w(j)) || /^(?:two|three|four|five|six|seven|eight|nine|ten)$/.test(w(j)) ? j + 1 : j, fim = 0
      for (let n = 0; n < 6 && q < T.length && !T[q].p && !PARA.has(w(q)) && !DET.has(w(q)); q++, n++) { if (!fim && /^(?:wearing|holding|carrying|named|called|dressed)$/.test(w(q))) return 0; if (NO_CORPO_3012.has(w(q))) fim = q + 1; else if (fim) break }
      return fim
    }
    const levado = (j: number): number => { let q = DET.has(w(j)) ? j + 1 : 0; const ini = q; while (q && q < ini + 4 && q < T.length && !T[q].p && !PARA.has(w(q)) && !DET.has(w(q)) && !(q > ini && VERBO.has(w(q)))) q++; return q > ini ? q : 0 } // "carrying a crumb"
    const deTodos = (j: number, f: number): boolean => ROUPA.has(singular(w(f - 1))) && singular(w(f - 1)) !== w(f - 1) && !AOS_PARES.has(w(f - 1)) && !/^(?:two|three|four|five|six|seven|eight|nine|ten)$/.test(w(j)) || /^(?:matching|identical|same|similar)$/.test(w(j)) || /^(?:matching|identical|same|similar)$/.test(w(j + 1))
    const um = item(k + 1) || (/^(?:carrying|holding)$/.test(w(k)) ? levado(k + 1) : 0), dois = um && w(um) === 'and' ? item(um + 1) : 0
    if (!um || (/^(?:carrying|holding)$/.test(w(k)) && (NAO_SE_LEVA.test(w(um - 1)) || NAO_SE_VE_EM.has(w(um - 1)))) || deTodos(k + 1, um) || [0, 1].some((n) => w((dois || um) + n) === 'respectively')) return nada
    let fim = dois && !(bicho(w(dois - 1))?.palavra === w(dois - 1) && SINGULAR.has(w(dois))) ? dois : um
    if (/^(?:on|around|over|in)$/.test(w(fim)) && /^(?:his|her|its|their|the|one)$/.test(w(fim + 1)) && (CORPO.has(w(fim + 2)) || /^(?:head|neck|back|mouth|hand|hands|lap)$/.test(w(fim + 2)))) fim += 3
    return { traje: texto.slice(T[k + 1].ini, T[fim - 1].fim).replace(/\s+/g, ' ').toLowerCase().replace(/(?<= (?:on|around|over|in) )(?:his|her|its|their)(?= )/, 'the'), fim }
  }
  /** "rex" em "a dog named rex", "reginald" em "named sir reginald": digitado sem maiúscula. */
  const nomeMinusculo = (k: number): Nome | null => {
    const serve = (j: number): boolean => /^[a-z][a-z'-]+$/.test(w(j)) && !PARA.has(w(j)) && !DET.has(w(j)) && !ADVERBIO.has(w(j)), j = w(k) in TITULO && serve(k + 1) && !VERBO.has(w(k + 1)) ? k + 1 : k
    return serve(j) ? { nome: maiuscula(w(j)), titulo: j > k ? w(k) : '', fim: j + 1 } : null
  }
  /** O nome logo depois do bicho: "a dog Rex". "A Snail Taxi Driver" é o ofício, e "A Dog Share…" é o verbo. */
  const nomeDepois = (k: number): boolean => {
    let j = k
    while (j < k + 3 && comMaiuscula(j) && !VERBO.has(w(j))) j++
    return j > k && !pessoa(w(j - 1))
  }
  /** "Pip", "Mrs. Bramble", "max" em "max the dog". */
  function nome(i: number): Nome | null {
    let k = i, titulo = ''
    if (w(k) in TITULO && (/^\p{Lu}/u.test(cru(k + 1)) || (/^(?:mr|mrs|ms|mister|dr)$/.test(w(k)) && nomeMinusculo(k + 1)))) { titulo = w(k); k++ }
    const partes: string[] = []
    while (partes.length < 3 && comMaiuscula(k) && !(partes.length && VERBO.has(w(k)))) partes.push(cru(k++)) // "Rusty Meets a Hen": o nome acaba no verbo
    if (!partes.length && titulo) { if (PARA.has(w(k)) || DET.has(w(k))) return null; partes.push(cru(k++)) } // "mr. fox"
    if (!partes.length && (w(k + 1) === 'the' || (/^(?:is|was)$/.test(w(k + 1)) && /^an?$/.test(w(k + 2)))) && /^[a-z][a-z'-]+$/.test(w(k)) && !PARA.has(w(k)) && !DET.has(w(k)) && !VERBO.has(w(k)) && !NAO_E_NOME.has(w(k)) && (!bicho(w(k)) || NOME_E_COISA.has(w(k)))) partes.push(cru(k++))
    return partes.length ? { nome: partes.map((x) => (/\p{Ll}/u.test(x.slice(1)) && /^\p{Lu}/u.test(x) ? x : maiuscula(x))).join(' '), titulo, fim: k } : null
  }
  function montar(n: Nucleo, ini: number, fim: number, traje: string, quem: { nome: string | null; titulo: string }): Personagem3012 {
    const mods = n.mods.filter((m) => !DET.has(m) && !/^(?:talking|speaking|cartoon|animated|3d|2d|female|male|last|first|second|next|only|same|own|favorite)$|-style$/.test(m) && !(m in TITULO && m === quem.titulo))
    let corte = mods.length
    while (corte > 0 && !adjetivo(mods[corte - 1]) && (GRUDA.has(mods[corte - 1]) || bicho(mods[corte - 1]))) corte--
    if (corte === mods.length && /^(?:bald eagle|red panda)$/.test(mods[corte - 1] + ' ' + n.especie)) corte-- // o nome do bicho é o par inteiro
    const jeito = mods.slice(0, corte), antes = animado(n.especie) ? jeito.filter((m) => pessoa(m) && !adjetivo(m)) : [] // "a pirate parrot": o ofício veio antes do bicho; "a grandfather clock" é só um relógio
    const titulo = quem.titulo ? TITULO[quem.titulo] : null
    return { nome: quem.nome, especie: n.especie, papel: [...mods.slice(corte), n.especie].join(' '), adjetivos: jeito.filter((m) => !antes.includes(m)), traje, oficio: n.oficio || antes.join(' ') || titulo?.[1] || '',
      genero: titulo?.[0] ?? (n.mods.includes('female') ? 'woman' : n.mods.includes('male') ? 'man' : null), ini, fim }
  }
  const comNome = (n: Nome, i: number, j: number, fecha: string, segundo: boolean): Grupo | null => { // o nome e, a partir de `j`, quem ele é
    const c = nucleo(j, segundo ? 'base' : 's')
    if (!c || c.plural || c.posse) return null
    const depois = !n.nome && /^(?:named|called)$/.test(w(c.fim)) ? nome(c.fim + 1) ?? nomeMinusculo(c.fim + 1) : null // "her neighbor, a goat named Theo"
    const v = vestido(depois?.fim ?? c.fim), fim = fecha && cru(v.fim) === fecha ? v.fim + 1 : v.fim
    return { quem: montar(c, T[i].ini, T[(fecha === ')' ? fim : v.fim) - 1].fim, v.traje, depois ?? (n.nome ? n : { nome: null, titulo: '' })), fim, quantos: 1, det: '', bem: true, dorme: false }
  }
  /** "dogs | Tank and Peanut argue", "dogs | named Tank and Peanut": dois nomes, e não três. */
  const doisNomesEm = (k: number): boolean => { const lista = cru(k) === ',', x = nome(lista || /^(?:named|called)$/.test(w(k)) ? k + 1 : k), y = x && w(x.fim) === 'and' ? nome(x.fim + 1) : null; return !!x && !!y && !bicho(w(x.fim - 1)) && !bicho(w(y.fim - 1)) && w(y.fim) !== 'and' && !(cru(y.fim) === ',' && (comMaiuscula(y.fim + 1) || w(y.fim + 1) === 'and')) && (!lista || cru(y.fim) === ',' || acaba(y.fim)) }
  /** Um personagem apresentado a partir daqui. `segundo` = é o que vem depois do "and", e o verbo dele está no plural. */
  function grupo(i: number, segundo = false): Grupo | null {
    if (i >= T.length || T[i].p) return null
    const n = nome(i)
    if (n) {
      const s = cru(n.fim), artigo = DET.has(w(n.fim + 1))
      const lido = w(n.fim) === 'the' ? comNome(n, i, n.fim + 1, '', segundo) // "Lila the white rabbit"
        : /^[,—–-]$/.test(s) && artigo ? comNome(n, i, n.fim + 2, s, segundo) // "Pip, a small white rabbit in a red scarf,"
        : s === '(' ? comNome(n, i, n.fim + (artigo ? 2 : 1), ')', segundo) // "Hugo (a hippo)"
        : /^(?:is|was)$/.test(w(n.fim)) && /^(?:a|an|the)$/.test(w(n.fim + 1)) ? comNome(n, i, n.fim + 2, '', segundo) : null // "Juniper is a fox"
      if (lido) return lido
      if (!bicho(w(n.fim - 1)) && VERBO.has(w(n.fim)) && !bicho(w(n.fim)) && !/ing$/.test(w(n.fim))) return null // "Pip visited Olive": só o nome de alguém
      if (n.titulo && bicho(n.nome.toLowerCase())) { // "Professor Owl"
        const especie = bicho(n.nome.toLowerCase())!.palavra
        return { quem: montar({ mods: [], palavra: especie, especie, plural: false, oficio: '', fim: n.fim, posse: false }, T[i].ini, T[n.fim - 1].fim, '', { nome: null, titulo: n.titulo }), fim: n.fim, quantos: 1, det: 'the', bem: true, dorme: false }
      }
    }
    let j = i, quantos: 1 | 2 | 9 = 1, det = ''
    if (/^(?:the|my|our|these|those|his|her|their)$/.test(w(j)) && /^(?:two|twin)$/.test(w(j + 1))) j++
    if (/^(?:two|twin|both)$/.test(w(j))) { quantos = 2; j += w(j + 1) === 'of' && DET.has(w(j + 2)) ? 3 : 1 }
    else if (w(j) === 'a' && /^(?:pair|couple|duo)$/.test(w(j + 1)) && w(j + 2) === 'of') { quantos = [3, 4, 5].some((n) => w(j + n) === 'scissors') ? 1 : 2; det = quantos === 1 ? 'a' : ''; j += 3 }
    else if (/^(?:three|four|five|six|seven|eight|nine|ten|twenty|several|many|dozens|hundreds|all|most|few|some|every|each|no|whole)$/.test(w(j))) { quantos = 9; j++ }
    else if (DET.has(w(j))) det = w(j++)
    if (quantos === 1 && PORCAO.has(w(j)) && w(j + 1) === 'of') j += DET.has(w(j + 2)) ? 3 : 2
    if (det) { // "his friend, a parrot," · "her neighbor the owl"
      let r = j
      while (r < j + 3 && !T[r]?.p && !(RELACAO.test(w(r)) || (cru(r + 1) === ',' && DET.has(w(r + 2)) && gente(w(r)) && !PARENTE.test(w(r)) && !GENTE.test(w(r))))) r++
      const amigo = r < j + 3 && !T[r]?.p && (w(r + 1) === 'the' ? r + 2 : cru(r + 1) === ',' && DET.has(w(r + 2)) ? r + 3 : 0)
      if (amigo) { const x = comNome({ nome: '', titulo: '', fim: 0 }, i, amigo, cru(r + 1) === ',' ? ',' : '', segundo), o = (RELACAO.test(w(r)) && !OFICIO.has(w(r))) || /^(?:patient|client|customer|guest|owner)$/.test(w(r)) || !gente(w(r)) ? '' : T.slice(j, r + 1).map((t) => t.w).join(' '); return x && { ...x, quem: { ...x.quem, oficio: x.quem.oficio || o }, det: 'a' } }
    }
    if (/^(?:the|my|our|a|an)$/.test(det)) { // "the barber is a purple octopus"
      let r = j; while (r < j + 3 && !gente(w(r)) && !T[r]?.p) r++
      if (gente(w(r)) && !PARENTE.test(w(r)) && !GENTE.test(w(r)) && !RELACAO.test(w(r)) && /^(?:is|was)$/.test(w(r + 1)) && /^an?$/.test(w(r + 2))) { const x = comNome({ nome: '', titulo: '', fim: 0 }, i, r + 3, '', segundo); return x && { ...x, quem: { ...x.quem, oficio: x.quem.oficio || (/^(?:patient|client|customer|guest|owner|neighbor)$/.test(w(r)) ? '' : T.slice(j, r + 1).map((t) => t.w).join(' ')) }, det: 'a' } }
    }
    if (!det && quantos === 1 && VERBO.has(w(j)) && !bicho(w(j)) && !/(?:ing|ed)$/.test(w(j))) return null // "to invite banana": o verbo não é adjetivo dela
    const c = nucleo(j, segundo || quantos !== 1 ? 'base' : det ? 's' : 'ambas')
    if (!c) return null
    const solto = !det && quantos === 1 && !c.posse
    if (solto && comMaiuscula(c.fim - 1) && (i > 0 && !acaba(i - 1) || (c.fim === i + 1 && NOME_E_COISA.has(c.palavra) && !(/^(?:and|vs|versus|meets)$/.test(w(c.fim)) && bicho(w(c.fim + 1)) && !comMaiuscula(c.fim + 1))))) return null // "Rose and Lily", "Olive is jealous" é nome de alguém; "Fox and raccoon", não
    if (quantos === 1 && c.plural) quantos = doisNomesEm(c.fim) ? 2 : 9
    let fim = c.fim, conteudo = '', quem: { nome: string | null; titulo: string } = { nome: null, titulo: '' }
    const chamado = quantos !== 1 ? null : /^(?:named|called)$/.test(w(fim)) ? nome(fim + 1) ?? nomeMinusculo(fim + 1) : cru(fim) === '(' ? nome(fim + 1) : nomeDepois(fim) ? nome(fim) : null
    if (chamado) { quem = chamado; fim = chamado.fim + (cru(fim) === '(' && cru(chamado.fim) === ')' ? 1 : 0) }
    else if (w(fim) === 'of' && VASILHA.has(c.especie) && /^[a-z]+$/.test(w(fim + 1)) && !DET.has(w(fim + 1))) { conteudo = w(fim + 1); fim += 2 } // "a cup of coffee" = "a coffee cup"
    const v = quantos === 1 ? vestido(fim) : { traje: '', fim }, personagem = montar(c, T[i].ini, T[v.fim - 1].fim, v.traje, quem)
    if (conteudo) personagem.papel = conteudo + ' ' + personagem.papel
    return { quem: personagem, fim: v.fim, quantos, det, bem: !solto, dorme: c.mods.some((m) => /^(?:sleeping|snoring|silent|mute|dead|napping)$/.test(m)) }
  }
  return { T, w, cru, acaba, grupo, nome, comMaiuscula }
}
export type Leitor = ReturnType<typeof leitor>

const mesmo = (x: Personagem3012, y: Personagem3012): boolean => (x.nome && y.nome ? x.nome === y.nome : x.especie === y.especie)
/** O "and" que liga alguém ao próximo, com lugar ou oração no meio: "a crow on a wire and a cat". null = não há, ou um verbo veio antes e o "and" liga duas orações. `cheio` = há outra coisa no meio, e o "and" pode
 *  ser dela. */
function ligacao({ T, w, cru, acaba, grupo }: Leitor, i: number): { e: number; cheio: boolean } | null {
  let relativa = false, cheio = false
  for (let k = i, n = 0; !acaba(k) && n < 16; k++, n++) {
    if (/^(?:and|plus|vs|versus)$/.test(w(k))) return { e: k, cheio }
    if (/^(?:who|that|which)$/.test(w(k))) relativa = true
    else if (cru(k) === ',') { if (w(k + 1) !== 'and') relativa = false }
    else if (relativa) continue
    else if (auxiliar(w(k)) || (SINGULAR.has(w(k)) && !DET.has(w(k - 1)) && (/s$/.test(w(k)) || !/^(?:in|on|by|as|of|with|under|at|behind|between)$/.test(w(k + 1))))) return null
    else if (DET.has(w(k)) && !PREPOSICAO.has(w(k - 1)) && !VERBO.has(w(k - 1)) && grupo(k)) return null // "a fox a rabbit and an owl": lista sem vírgula
    if (!T[k].p) cheio = true
  }
  return null
}
/** Depois do segundo há um verbo no plural ("argue", "are")? É o que prova que os dois são o sujeito em "a crow on a wire and a cat on a fence argue". */
function verboNoPlural({ T, w, acaba }: Leitor, i: number): boolean {
  for (let k = i, n = 0; !acaba(k) && n < 12; k++, n++) {
    if (T[k].p || DET.has(w(k - 1))) continue
    if (/^(?:is|was|has|does)$/.test(w(k))) return false
    if (AUX_PLURAL.has(w(k)) || (VERBO.has(w(k)) && (!SINGULAR.has(w(k)) || /ing$/.test(w(k))))) return true
  }
  return false
}
/** "a black cat and | a white one": outro do mesmo bicho, com o jeito dito. */
function umDeles({ T, w }: Leitor, i: number, primeiro: Grupo): Grupo | null {
  let k = i + 1; while (k < i + 4 && VISTO.has(w(k))) k++
  if (!/^an?$/.test(w(i)) || k === i + 1 || w(k) !== 'one') return null
  const quem: Personagem3012 = { ...primeiro.quem, nome: null, adjetivos: T.slice(i + 1, k).map((t) => t.w), traje: '', oficio: '', genero: null, ini: T[i].ini, fim: T[k].fim }
  return { quem, fim: k + 1, quantos: 1, det: 'a', bem: true, dorme: false }
}
/** "X and Y", "two X", "X vs Y", "Max and Ruby, a beagle and a cat", a partir daqui. 'muitos' = três ou mais; 'duvida' = há alguém que o leitor não conhece. */
function juntos(L: Leitor, i: number): Par | 'muitos' | 'duvida' | null {
  const { T, w, cru, acaba, grupo, nome, comMaiuscula } = L
  const alguem = (k: number): boolean => DET.has(w(k)) || comMaiuscula(k)
  const n1 = nome(i), n2 = n1 && w(n1.fim) === 'and' ? nome(n1.fim + 1) : null
  if (n1 && n2 && (/^[,(—–-]$/.test(cru(n2.fim)) || (w(n2.fim) === 'are' && /^(?:two|a|an)$/.test(w(n2.fim + 1))))) {
    const par = juntos(L, n2.fim + 1)
    if (!par || typeof par === 'string') return 'duvida'
    const [x, y] = par.dois, junto = { ini: T[i].ini, fim: T[par.fim - 1].fim }
    return { dois: [{ ...x, ...junto, nome: n1.nome }, { ...y, ...junto, nome: n2.nome }], fim: /^[,)—–-]$/.test(cru(par.fim)) ? par.fim + 1 : par.fim }
  }
  if (/^(?:two|these|the|my|our)$/.test(w(i))) { // "Two old friends, a cat and a dog, …"
    let r = i + 1
    while (r < i + 5 && !T[r]?.p && !RELACAO.test(w(r))) r++
    if (RELACAO.test(w(r)) && /s$/.test(w(r)) && /^[,:—–(-]$/.test(cru(r + 1))) return juntos(L, r + 2)
  }
  if (w(i) === 'both' && DET.has(w(i + 1))) return juntos(L, i + 1) // "both the old rooster and the new clock"
  const g = grupo(i)
  if (!g) return null
  if (g.dorme) return null
  if (g.quantos === 9) return 'duvida'
  /** Mais um na lista. É recusa sem chamada, então só com o verbo de todos ("a dog, a cat and a mouse argue"). Em "two raccoons and a pizza", a pizza é a pizza: null = é só cena. */
  const maisUm = (x: Grupo | null, outros: readonly Grupo[]): 'muitos' | 'duvida' | null => (!x || x.quantos === 9 ? 'duvida' : AUX_PLURAL.has(w(x.fim)) || (VERBO.has(w(x.fim)) && !SINGULAR.has(w(x.fim)) && !/ing$/.test(w(x.fim))) ? 'muitos' : !animado(x.quem.especie) && outros.every((y) => animado(y.quem.especie)) ? null : 'duvida')
  if (g.quantos === 2) {
    const x = cru(g.fim) === ',' ? grupo(g.fim + 1) : null
    if (x && w(x.fim) === 'and') return 'duvida' // "two birds, a crow and an owl": a primeira palavra não era quem fala
    const terceiro = w(g.fim) === 'and' && alguem(g.fim + 1) ? maisUm(grupo(g.fim + 1, true), [g]) : null
    return terceiro ?? { dois: [g.quem, { ...g.quem }], fim: g.fim }
  }
  const itens = [g]
  let k = g.fim
  while (cru(k) === ',' && alguem(k + 1)) { // "a dog, a cat and a mouse"
    const x = grupo(k + 1)
    if (!x) {
      let v = k + 1
      while (!acaba(v) && cru(v) !== ',') v++
      if (itens.length === 1 && cru(v) === ',' && (SINGULAR.has(w(v + 1)) || auxiliar(w(v + 1)))) return null // "Agatha the owl, a retired librarian, shushes…": ainda é ela
      return 'duvida'
    }
    if (x.quantos !== 1) break
    itens.push(x); k = x.fim
  }
  const l = ligacao(L, k)
  if (l) {
    const x = grupo(l.e + 1, true) ?? umDeles(L, l.e + 1, itens[0])
    if (x && (x.bem || itens.every((y) => !y.bem) || /^(?:vs|versus)$/.test(w(l.e)))) {
      if (x.quantos !== 1) return maisUm(x, itens) ?? 'duvida'
      if (x.dorme || (l.cheio && !verboNoPlural(L, x.fim))) return itens.length > 1 ? 'duvida' : null
      itens.push(x); k = x.fim
      const outroNome = itens.length === 2 && itens[1].quem.nome && !itens[0].quem.nome && w(k) === 'and' ? nome(k + 1) : null
      const terceiro = itens.length === 2 && w(k) === 'and' && alguem(k + 1) && !(outroNome && !/^(?:the|is)$/.test(w(outroNome.fim)) && !(cru(outroNome.fim) === ',' && DET.has(w(outroNome.fim + 1)))) ? maisUm(grupo(k + 1, true), itens) : null
      if (terceiro) return terceiro
    } else if (alguem(l.e + 1) || itens.length > 1) return 'duvida' // "a cat and a spatula"
  }
  if (itens.length > 2) { const r = maisUm(itens[2], itens.slice(0, 2)); if (r || itens.length > 3) return r ?? 'duvida' }
  return itens.length < 2 || (mesmo(itens[0].quem, itens[1].quem) && itens[1].det === 'the') ? null : { dois: [itens[0].quem, itens[1].quem], fim: k }
}

/** No episódio seguinte, o pedido da pessoa vem dentro da nossa moldura ("Original idea: …", "Story so far: Pip: …"). Quem são os dois se lê só no pedido; o resto vira espaço, e as posições no texto não mudam. */
const soOPedido = (texto: string): string => {
  const linhas = texto.split('\n'), tem = linhas.some((x) => x.startsWith('Original idea: '))
  return linhas.map((x) => ((tem ? x.startsWith('Original idea: ') : !/^(?:Story so far|Previous ending): /.test(x)) ? x.replace(/^Original idea: /, (p) => ' '.repeat(p.length)) : ' '.repeat(x.length))).join('\n')
}

/** Quem são os dois. 'muitos' = a ideia põe três ou mais para falar; null = o código não tem certeza. Um texto que quebre a leitura também é null: o pedido da pessoa segue pela chamada antiga. */
export function doisDaIdeia3012(ideia: string): DoisDaIdeia3012 | 'muitos' | null {
  try { return lerOsDois(ideia) } catch { return null }
}
function lerOsDois(ideia: string): DoisDaIdeia3012 | 'muitos' | null {
  const historia = soOPedido(ideia), L = leitor(historia), { T, w, cru, acaba } = L
  if (T.length < 3 || T.length > 420) return null
  const frases: Array<[number, number]> = []
  for (let i = 0, ini = 0; i <= T.length; i++) if (acaba(i)) { if (i > ini) frases.push([ini, i]); ini = i + 1 }
  /** Pula "Make a funny 3D cartoon about", "My cartoon is about", "An awkward first date between". */
  const comeco = ([ini, fim]: [number, number]): number => {
    if (/^(?:it's|its)$/.test(w(ini)) && w(ini + 1) === 'about') return ini + 2
    if (w(ini) === 'it' && w(ini + 1) === 'is' && w(ini + 2) === 'about') return ini + 3
    for (let k = ini; k < Math.min(fim, ini + 12); k++) {
      if (FILME.has(w(k)) && (/^(?:about|of|where|in|with|featuring|starring|between|that)$/.test(w(k + 1)) || cru(k + 1) === ',')) { let j = k + 2; if (w(j) === 'which') j++; return j }
      if (FILME.has(w(k)) && w(k + 1) === 'is') return w(k + 2) === 'about' ? k + 3 : k + 2
      if (bicho(w(k))) break
    }
    return ini
  }
  /** O que vem antes de quem age é só cenário: "On a rainy night, ", "In the kitchen ", "There are ". */
  const cenario = (ini: number, i: number): boolean => {
    if (i === ini) return true
    const antes = T.slice(ini, i).filter((t) => !t.p).map((t) => t.w), anterior = w(i - 1)
    if (ABRE.test(antes.join(' '))) return true
    if (anterior === 'by') return antes.some(auxiliar) && antes.some((x) => /(?:ed|en|ht)$/.test(x)) // "is fought over by a raccoon and a fox"
    if (anterior === 'between') return T.slice(0, i).some((t) => CONVERSA.has(t.w))
    if (PREPOSICAO.has(anterior)) return false
    if (cru(i - 1) === ',' && SUBORDINA.has(antes[0])) return true // "After the party is over, "
    const verbo = antes.some((x, n) => (auxiliar(x) || SINGULAR.has(x)) && !DET.has(antes[n - 1] ?? ''))
    return !verbo && (cru(i - 1) === ',' || PREPOSICAO.has(antes[0]) || NAO_E_NOME.has(antes[0]) || /(?:ly|ing)$/.test(antes[0]) || /^(?:late|early|deep|high|far|one|so)$/.test(antes[0]))
  }
  /** Alguém pode ser apresentado aqui: no começo, com artigo, com nome, ou logo depois do cenário. */
  const abre = (ini: number, i: number): boolean => !T[i].p && cenario(ini, i)
    && (i === ini || DET.has(w(i)) || L.comMaiuscula(i) || /^(?:two|twin|both)$/.test(w(i)) || w(i) in TITULO || T[i - 1].p || ABRE.test(T.slice(ini, i).map((t) => t.w).join(' ')))
  let par: Par | null = null, lado = true
  for (const f of frases.slice(0, 5)) {
    const ini = comeco(f)
    for (let i = ini; i < f[1] && !par; i++) {
      if (!abre(ini, i)) continue
      const r = juntos(L, i)
      if (r === 'muitos' || r === 'duvida') return r === 'muitos' ? 'muitos' : null
      if (r && !(w(i - 1) === 'between' && r.dois.every((x) => LUGAR_NATURAL.has(x.especie)) && !T.slice(f[0], i).some((t) => CONVERSA.has(t.w)))) par = r
    }
    if (par) break
  }
  if (!par) { par = apresentados(L) ?? umEOutro(L, frases, comeco, abre); lado = false }
  if (!par) return null
  const [a, b] = par.dois
  if ([a, b].some((p) => animado(p.especie) && COISA_COM_NOME_DE_BICHO.test([...p.adjetivos, p.papel].join(' ')))) return null // "a hot dog", "a computer mouse"
  if (a.nome && b.nome && a.nome.split(' ').some((x) => b.nome!.split(' ').includes(x))) return null
  const certos = comCerteza3012(L, historia, [a, b], lado)
  return certos && { a: certos[0], b: certos[1], iguais: a.especie === b.especie }
}

/** "Max is a dog. Ruby is a cat. They argue about dinner.", "Max and Ruby argue. Ruby is the cat, Max is the dog.": cada um dito na sua oração, e os dois juntos na conversa. */
function apresentados({ T, w, cru, acaba, grupo, nome }: Leitor): Par | null {
  const ditos: Grupo[] = []
  for (let i = 0; i < T.length; i++) {
    if (T[i].p || !(i === 0 || T[i - 1].p || /^(?:and|but|while)$/.test(w(i - 1)))) continue
    const n = nome(i)
    if (!n || !n.nome || !/^(?:is|was)$/.test(w(n.fim)) || !/^(?:a|an|the)$/.test(w(n.fim + 1))) continue
    const g = grupo(i)
    if (!g || g.quantos !== 1 || g.dorme || g.quem.nome !== n.nome || !(acaba(g.fim) || cru(g.fim) === ',' || /^(?:and|but|while)$/.test(w(g.fim)))) return null
    ditos.push(g); i = g.fim - 1
  }
  if (ditos.length !== 2) return null
  const [x, y] = ditos.map((g) => g.quem), ultima = (p: Personagem3012): string => p.nome!.toLowerCase().split(' ').at(-1)!
  if (ultima(x) === ultima(y)) return null
  /** Aqui acaba "they", "the two", "Max and Ruby"? */
  const eles = (k: number): boolean => /^(?:they|they're|they've|both)$/.test(w(k)) || (w(k) === 'two' && /^(?:the|these|those)$/.test(w(k - 1))) || ([x, y].some((p) => ultima(p) === w(k)) && [1, 2, 3].some((n) => w(k - n) === 'and' && [x, y].some((p) => ultima(p) === w(k - n - 1))))
  const conversam = T.some((_, k) => FALAR.has(w(k)) && !SINGULAR.has(w(k)) && [1, 2, 3, 4].some((n) => eles(k - n) && !T.slice(Math.max(0, k - n), k).some((t) => t.p)))
  return conversam ? { dois: [x, y], fim: ditos[1].fim } : null
}

/** O verbo de quem acabou em `i`, com lugar, oração e advérbio no meio: "the goat from accounting offers", "the broom just got". */
function verboDele({ T, w, acaba }: Leitor, i: number): { verbo: string; sente: boolean } {
  let relativa = false
  if (/^(?:he|she|it|they|we|you|i)$/.test(w(i))) return { verbo: '', sente: false } // "the best oyster he ever ate": quem age é "he"
  for (let k = i, n = 0; !acaba(k) && n < 10; k++, n++) {
    if (T[k].p) { relativa = false; continue }
    if (/^(?:who|that|which)$/.test(w(k))) { relativa = true; continue }
    if (!relativa && (auxiliar(w(k)) || (VERBO.has(w(k)) && !DET.has(w(k - 1)) && !PREPOSICAO.has(w(k - 1))))) return { verbo: w(k), sente: [1, 2, 3].some((d) => !acaba(k + d) && SENTE.test(w(k + d))) || adjetivo(w(k + 1)) }
    if (/^(?:and|but|while|when|because|so|until)$/.test(w(k))) break
  }
  return { verbo: '', sente: false }
}
/** "A fox argues with a crow", "Gus the turtle teaches Pip the bird", "A frog waits. A snail tells him…": quem age e o outro, em outro ponto da ideia. Só quando ela tem exatamente dois. */
function umEOutro(L: Leitor, frases: ReadonlyArray<[number, number]>, comeco: (f: [number, number]) => number, abre: (ini: number, i: number) => boolean): Par | null {
  const { T, w, cru, grupo, comMaiuscula } = L
  let primeiro: Grupo | null = null
  for (const f of frases.slice(0, 4)) {
    const ini = comeco(f)
    for (let i = ini; i < f[1] && !primeiro; i++) {
      if (!abre(ini, i)) continue
      const g = grupo(i, /^(?:make|have|let|watch|see|show|hear)$/.test(w(i - 1)))
      if (g) { if (g.quantos !== 1 || g.dorme) return null; primeiro = g }
      else if ((DET.has(w(i)) && !/^(?:night|day|morning|evening|week|weekend|year|hour|minute|other|last)$/.test(w(i + 1))) || (comMaiuscula(i) && i > ini)) return null // quem age primeiro não é bicho nem objeto que o leitor conhece
    }
    if (primeiro) break
  }
  if (!primeiro) return null
  let outro: Grupo | null = null, verbo = ''
  for (let i = primeiro.fim; i < T.length; i++) {
    if (T[i].p) continue
    const antes = w(i - 1)
    if (VERBO.has(w(i)) && !DET.has(antes)) { if (SO_IMAGINA.has(w(i))) return null; if (!/ing$/.test(w(i)) || auxiliar(antes) || !verbo) verbo = w(i) }
    const oracao = T[i - 1].p || /^(?:and|but|while|when|because|so|until|if|where|then|that)$/.test(antes) || ACHA.has(antes) // aqui pode começar outro sujeito
    const acao = VERBO.has(antes) || (w(i - 2) === 'to' && !DET.has(antes)) || (/[^s'u]s$/.test(antes) && !bicho(antes) && !PARA.has(antes) && !DET.has(antes) && !NO_CORPO_3012.has(antes)) // "offers to dry a seal", "serenades a turtle"
    const ligado = /^(?:with|to|against|at|from|for|of|by)$/.test(antes)
    if (!(DET.has(w(i)) || comMaiuscula(i) || oracao || acao || ligado)) continue
    const g = grupo(i, /^(?:lets?|makes?|helps?|watch(?:es)?|sees?|hears?)$/.test(antes)) /* "lets a pigeon know" */, fala = /^(?:with|to|against|at)$/.test(antes) && COM_ALGUEM.has(verbo)
    if (!g) {
      if (!outro && DET.has(w(i)) && (DIRETO.has(antes) || (fala && antes !== 'at')) && !NAO_E_ALGUEM.has(w(i + 1))) return null // fala com alguém que o leitor não conhece
      continue
    }
    const direto = i - 1 === primeiro.fim, anterior = w(i - 2), quem = g.quem, vivo = animado(quem.especie)
    const comWho = w(g.fim) === 'who' || (cru(g.fim) === ',' && w(g.fim + 1) === 'who') // "a coin who says…": quem é "who" é personagem
    i = Math.max(i, g.fim - 1)
    if (mesmo(quem, primeiro.quem) && !/^(?:a|an|another)$/.test(g.det)) continue // "the fox" outra vez
    if (outro && mesmo(quem, outro.quem)) continue
    const { verbo: faz, sente } = verboDele(L, g.fim), sujeito = oracao && !g.dorme && !!faz && !CALAR.has(faz) && (vivo || (auxiliar(faz) ? sente : FALAR.has(faz) || !COISA_FAZ.has(faz)))
    if (sujeito && antes === 'and' && VERBO.has(faz) && !SINGULAR.has(faz)) return null // "…and the spoon argue": o verbo no plural é de uma lista que o leitor perdeu
    const espelho = quem.especie === 'camera' || (/^(?:mirror|phone|telephone|television|radio)$/.test(quem.especie) && /^(?:to|at|into)$/.test(antes))
    const agente = antes === 'by' && /(?:ed|en)$/.test(anterior) // "gets interrupted by an old radio"
    const brinquedo = vivo && /\b(?:stuffed|toy|plush|fake|cardboard|imaginary|invisible|painted|dead)\b/.test(quem.adjetivos.join(' ') + ' ' + quem.papel)
    const assunto = g.dorme || espelho || brinquedo || auxiliar(antes) || /^(?:about|over|like|than|as|into|past|without|between)$/.test(antes) || (/^(?:in|on|near|behind|under|inside|of)$/.test(antes) && !comWho) || (antes === 'by' && !agente && !comWho)
    const recebe = acao && (DIRETO.has(antes) || (DAR.has(antes) && (DET.has(w(g.fim)) || /^(?:tips|advice|directions|lessons|help|orders|grief)$/.test(w(g.fim)))) || (comWho && FALAR.has(w(cru(g.fim) === ',' ? g.fim + 2 : g.fim + 1))) || (/^(?:lets?|letting)$/.test(antes) && w(g.fim) === 'know') || (/^(?:gets?|getting)$/.test(antes) && w(g.fim) === 'to') || (/^talk(?:s|ing)?$/.test(antes) && /^(?:out|into)$/.test(w(g.fim)))) // "describes a salmon" não é conversa com o salmão
    const junto = fala || agente || comWho || (/^(?:with|against)$/.test(antes) && LACO.test(anterior)) || (antes === 'with' && vivo && !/^(?:love|obsessed|familiar|infatuated|fascinated|angry|mad|annoyed|bored|done|fed|up|busy|happy|unhappy|pleased|impressed|disappointed|jealous|compared|confused|covered|filled|photo|picture|selfie)$/.test(anterior)) || (antes === 'from' && /^(?:lessons?|advice|directions|tips)$/.test(anterior)) || (antes === 'to' && (direto || (vivo && DAR.has(verbo) && !/^(?:wri|wro|sen|rea|sing|sang|bak|mak|buy|bou)/.test(verbo)))) /* "a bucket to a mop: …" */
    if (assunto && !sujeito) continue
    if (!(sujeito || recebe || junto)) { if (vivo) return null; continue } // um bicho em cena, sem se saber se fala
    if (outro || g.quantos !== 1) return null
    outro = g
  }
  return outro && { dois: [primeiro.quem, outro.quem], fim: outro.fim }
}

// ── a folha de cada um ──
/** O ofício do bicho vai também na roupa (era regra do pedido antigo). Fora da lista, fica só na palavra. */
const ROUPA_DO_OFICIO: ReadonlyArray<readonly [RegExp, string]> = [[/driver$/, 'a flat driver cap'], [/passenger|tourist|traveler/, 'a brown travel bag'], [/baker|barista|cashier|clerk/, 'a white apron'], [/chef|cook/, 'a tall white chef hat'], [/waiter|waitress|butler/, 'a black bow tie'], [/detective|spy/, 'a brown trench coat'], [/captain|sailor/, 'a white captain hat'],
  [/pirate/, 'a black pirate hat'], [/doctor|nurse|scientist|dentist/, 'a white lab coat'], [/police|cop|guard|sheriff/, 'a blue uniform cap'], [/professor|teacher|librarian/, 'round glasses'], [/farmer|gardener/, 'a straw hat'], [/firefighter/, 'a red helmet'], [/astronaut/, 'a silver space suit'], [/pilot/, 'brown pilot goggles'], [/knight/, 'a silver helmet'],
  [/judge|lawyer|banker|boss|manager/, 'a dark blue tie'], [/builder|plumber|mechanic|electrician/, 'a yellow hard hat'], [/ninja/, 'a black headband'], [/cowboy/, 'a brown cowboy hat'], [/artist|painter/, 'a red beret'], [/rapper|dj/, 'big headphones'], [/coach/, 'a silver whistle']]
const roupaDe = (p: Personagem3012): string => p.traje || (p.oficio ? ROUPA_DO_OFICIO.find(([re]) => re.test(p.oficio))?.[1] ?? '' : '')
/** Dois que ficariam iguais no desenho ganham uma diferença que se vê: o primeiro de cachecol, o segundo de óculos. A roupa que a ideia dá fica, e a diferença se soma a ela. */
const DIFERENCA = ['a red scarf', 'round glasses', 'a blue cap', 'a yellow bow tie'] as const
const diferentes = (roupa: string): [string, string] => { const tem = new Set(roupa.split(/[^a-z]+/).map(singular)), [x, y] = DIFERENCA.filter((d) => !tem.has(singular(d.split(' ').at(-1)!))); return roupa ? [roupa + ' and ' + x, roupa + ' and ' + y] : [x, y] }
const aosOlhos = (p: Personagem3012): string => [p.papel, ...p.adjetivos.filter((x) => VISTO.has(x) && !SO_GOSTO.has(x)).sort()].join(' ')

export type Ficha3012 = { rotulo: string; aposto: string /* a folha, na marca do roteiro */; apresentacao: string /* o que o modelo lê */; semNome: boolean; palavras: readonly string[] /* como uma ação pode chamá-lo: "old broom", "snail driver" */ }
export type Elenco3012 = { fichas: readonly [Ficha3012, Ficha3012]; historia: string /* a ideia com cada um pelo rótulo, para a direção de cena */ }

export function elencoDosDois3012(ideia: string, { a, b, iguais }: DoisDaIdeia3012, duplaLeitor = false): Elenco3012 {
  const numerados = iguais && !(a.nome && b.nome), roupas = [roupaDe(a), roupaDe(b)] as const
  const trajes = iguais && roupas[0] === roupas[1] && aosOlhos(a) === aosOlhos(b) ? diferentes(roupas[0]) : roupas
  const ficha = (p: Personagem3012, i: 0 | 1): Ficha3012 => {
    const especie = maiuscula(p.especie), rotulo = p.nome ?? (numerados ? (i ? 'Second ' : 'First ') + especie : especie), traje = trajes[i], oficio = p.oficio
    if (p.idade !== undefined) {
      const filho = /^(?:son|daughter)$/.test(p.especie)
      const nome = rotuloDaDupla3012(a.especie, b.especie, i)
      const papel = [...p.adjetivos, p.papel].join(' ')
      const aposto = apostoDeQuemFala2412(nome, filho ? p.genero! : papel, { idade: p.idade, genero: p.genero, traje })
      return { rotulo: nome, aposto, semNome: true, palavras: (nome + ' ' + papel).toLowerCase().split(' '),
        apresentacao: 'the ' + (numerados ? (i ? 'second ' : 'first ') : '') + p.idade + '-year-old ' + papel + (traje ? ', with ' + traje : '') }
    }
    const adjetivos = formaDeGente2512(p.especie) && !p.adjetivos.some((x) => /^(?:old|ancient|elderly)$/.test(x)) ? [...p.adjetivos, 'adult'] : p.adjetivos // bruxa, fada e elfo saem adultos no desenho
    const papel = (oficio && !p.papel.includes(oficio) ? oficio + ' ' : '') + p.papel
    const inteiro = apostoDoBicho2412(rotulo, p.papel, { genero: p.genero, traje: traje || 'x', adjetivos, duplaLeitor }).replace(new RegExp(p.papel + '(?= with )'), papel)
    const aposto = (traje ? inteiro : inteiro.split(' with ')[0]).replace(p.papel.split(' ').some((x) => DE_BRINQUEDO.has(x)) || p.adjetivos.some((x) => DE_BRINQUEDO.has(x)) ? / adult(?= )/ : /$^/, '')
    const um = (x: string): string => (/(?:scissors|pliers|tweezers|pants|jeans|glasses|headphones)$/.test(x) ? 'a pair of ' : artigo(x) + ' ') + x, visto = um([...p.adjetivos, p.papel].join(' ')) + (oficio ? ' who is ' + um(oficio) : '') + (traje ? ', with ' + traje : '')
    const palavras = [rotulo, p.nome ?? '', p.especie, p.papel, p.oficio, ...p.adjetivos, p.especie === 'vacuum' ? 'cleaner' : ''].join(' ').toLowerCase().split(/\s+/).filter(Boolean)
    return { rotulo, palavras, aposto: aposto.replace(/(?<=, |with |and )an? (?=(\S+))/g, (_, x: string) => artigo(x) + ' '), semNome: !p.nome, apresentacao: (p.nome ?? 'the ' + (numerados ? (i ? 'second ' : 'first ') : '') + p.especie + ' (it has no name)') + ', ' + visto }
  }
  const fichas = [ficha(a, 0), ficha(b, 1)] as const
  return { fichas, historia: historiaPorRotulo(ideia, a, b, fichas) }
}
/** A ideia com cada apresentação trocada pelo rótulo. Depois dela, "the rabbit" também é ele. "He" e "She" no começo da frase: quem a ideia diz ser ("Mrs."), ou o sujeito único da frase anterior; na dúvida, ninguém. */
function historiaPorRotulo(texto: string, a: Personagem3012, b: Personagem3012, [fa, fb]: Elenco3012['fichas']): string {
  const ideia = semCaixa(separar(texto)) ? texto.toLowerCase() : texto
  const troca = (t: string, p: Personagem3012, r: string): string => t.slice(0, p.ini) + r + t.slice(p.fim)
  let t = a.ini === b.ini ? troca(ideia, a, fa.rotulo + ' and ' + fb.rotulo) : a.ini < b.ini ? troca(troca(ideia, b, fb.rotulo), a, fa.rotulo) : troca(troca(ideia, a, fa.rotulo), b, fb.rotulo)
  if (a.especie !== b.especie) for (const [p, f] of [[a, fa], [b, fb]] as const) t = t.replace(new RegExp('(?<![\\p{L}])the\\s+' + p.especie + "(?![\\p{L}'’-])(?!\\s+(?:trainer|owner|driver|sitter|holder|shop|stop|station))", 'giu'), f.rotulo)
  for (const [p, f] of [[a, fa], [b, fb]] as const) if (p.nome && !texto.includes(p.nome)) t = t.replace(new RegExp('(?<![\\p{L}])' + p.nome + '(?![\\p{L}])', 'giu'), f.rotulo) // digitado sem maiúscula
  const quemE = (pronome: string): string => { const g = /^she$/i.test(pronome) ? 'woman' : 'man'; return a.genero === b.genero ? '' : a.genero === g || (a.genero === null && b.genero !== g) ? fa.rotulo : fb.rotulo }
  let sujeito = ''
  return t.split(/(?<=[.!?;])\s+/).map((frase) => {
    const pronome = /^(?:he|she)(?=\s)/i.exec(frase)
    if (pronome) return (quemE(pronome[0]) || sujeito || 'Somebody') + frase.slice(pronome[0].length)
    const quem = [fa.rotulo, fb.rotulo].find((r) => frase.startsWith(r + ' ') || frase.startsWith(r + ', '))
    sujeito = quem && !new RegExp('^' + quem + ',? (?:and|with|vs|versus) ').test(frase) ? quem : ''
    return frase.replace(/^(?:In|On|At|By|Near|Beside|Down)(?= )/, (x) => x.toLowerCase()) // o lugar vai para o meio da marca: "…, in the kitchen, …"
  }).join(' ').replace(/\s+/g, ' ').trim()
}
