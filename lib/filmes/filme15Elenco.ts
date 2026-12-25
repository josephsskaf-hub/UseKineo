// [TRAVA 8.2 — vai do fundador 26/10 "o maior defeito é que ele não segue o personagem… tinha que seguir o menino depressivo"]
// KINEO-FILME15-ELENCO-2610 — O ELENCO DO FILME GRÁTIS DE 15 s: em qualquer língua, e o protagonista em TODA cena.
//
// Dois furos medidos em 26/10, com a folha de personagem já ligada (KINEO-FILME15-ROSTO-2610):
//   1. "Uma menina encontra… o avô" (render a9cf79be): nenhuma folha. O elenco sai de elencoDoRoteiro(prompt), que só lê inglês
//      (artigos a/an/the + papéis em inglês) e só pega UM papel sem nome. Pedido em português/espanhol = elenco vazio = sem folha.
//      Conserto: quando o pedido não dá elenco, ler os VISUAIS das cenas (o escritor de cenas os escreve em inglês) — cada visual
//      pelo mesmo extrator, juntando papéis diferentes (até PERSONAGEM_MAX_PERSONAGENS = 2: a menina E o avô).
//   2. "Por que os problemas parecem piores à noite" (supercellgamea40, 26/10 16:56Z): o rapaz das cenas 1-2 some e a cena 3 mostra
//      "uma mulher na janela com luz". A cena que não cita o protagonista ganhava outra pessoa. Conserto: no 15 s, cena sem
//      ninguém do elenco passa a mostrar o PROTAGONISTA (o visual ganha o nome dele na frente, então a folha entra nela também; o
//      prompt final ganha a ordem "a única pessoa do quadro é o personagem principal").
// Peças puras (o extrator e o casador de cenas entram por parâmetro): testáveis sem rede. Só roda no filme de 15 s com a folha.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { dizOSozinho2512, quantaGentePorPlano2512, type TextoDoPlano2512 } from '@/lib/cinematic/maisGente2512' // KINEO-UMA-PESSOA-SO-2512

export const FILME15_ELENCO_MAX = 2

// O escritor de cenas às vezes escreve o visual na língua do filme ("Uma menina de cabelos cacheados segura uma chave", teste
// 6b454f92 de 26/10) e o extrator só lê inglês: nenhuma folha. A GLOSA troca, só para LER o elenco, "artigo + (até 2 palavras) +
// pessoa" em português/espanhol pelo equivalente inglês ("a girl", "the grandfather"). O visual enviado ao motor não muda.
const PESSOA_PT_ES_EN: Record<string, string> = {
  menina: 'girl', garota: 'girl', menino: 'boy', garoto: 'boy', rapaz: 'young man', moça: 'young woman', moca: 'young woman',
  mulher: 'woman', homem: 'man', avô: 'grandfather', avo: 'grandfather', avó: 'grandmother', vovô: 'grandfather', vovó: 'grandmother',
  pai: 'father', mãe: 'mother', mae: 'mother', filho: 'son', filha: 'daughter', irmão: 'brother', irmã: 'sister',
  criança: 'child', crianca: 'child', bebê: 'baby', bebe: 'baby', arqueóloga: 'archaeologist', arqueologa: 'archaeologist', arqueólogo: 'archaeologist',
  arqueologo: 'archaeologist', cientista: 'scientist', médico: 'doctor', medico: 'doctor', médica: 'doctor', medica: 'doctor', soldado: 'soldier',
  pescador: 'fisherman', faroleiro: 'lighthouse keeper', rei: 'king', rainha: 'queen', princesa: 'princess', príncipe: 'prince', principe: 'prince',
  professor: 'teacher', professora: 'teacher', estudante: 'student', velho: 'old man', velha: 'old woman', idoso: 'elderly man', idosa: 'elderly woman',
  niña: 'girl', nina: 'girl', niño: 'boy', nino: 'boy', chica: 'girl', chico: 'boy', abuelo: 'grandfather', abuela: 'grandmother',
  hombre: 'man', mujer: 'woman', madre: 'mother', hijo: 'son', hija: 'daughter', hermano: 'brother', hermana: 'sister',
}
const ARTIGO_INDEFINIDO = new Set(['um', 'uma', 'un', 'una'])
const ARTIGO_DEFINIDO = new Set(['o', 'a', 'el', 'la', 'seu', 'sua', 'su'])
/** Só para o extrator: "uma menina de cabelos" → "a girl de cabelos"; "seu avô" → "the grandfather". Texto sem pessoa PT/ES: igual. */
export function glosaDePessoas(texto: string): string {
  const partes = String(texto ?? '').split(/(\s+)/)
  const saida: string[] = []
  for (let i = 0; i < partes.length; i++) {
    const w = partes[i]
    const art = w.toLowerCase()
    if (!ARTIGO_INDEFINIDO.has(art) && !ARTIGO_DEFINIDO.has(art)) { saida.push(w); continue }
    // procura a pessoa até 2 palavras depois do artigo
    let achou = -1
    for (let j = i + 2, n = 0; j < partes.length && n < 3; j += 2, n++) {
      const limpo = partes[j].toLowerCase().replace(/[^\p{L}]/gu, '')
      if (PESSOA_PT_ES_EN[limpo]) { achou = j; break }
    }
    if (achou < 0) { saida.push(w); continue }
    const nome = PESSOA_PT_ES_EN[partes[achou].toLowerCase().replace(/[^\p{L}]/gu, '')]
    const resto = partes[achou].replace(/^[\p{L}]+/u, '')
    saida.push(`${ARTIGO_INDEFINIDO.has(art) ? 'a' : 'the'} ${nome}${resto}`)
    i = achou
  }
  return saida.join('')
}

/** O elenco do 15 s: o do pedido quando existe; senão, o dos visuais das cenas (papéis distintos, até 2, o 1º é o protagonista). */
export function elencoDoFilme15(args: {
  elencoDoPedido: ReadonlyArray<FichaDePersonagem>
  visuals: ReadonlyArray<string>
  extrair: (texto: string) => FichaDePersonagem[]
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 — quem os visuais podem acrescentar ao elenco do pedido. Padrão (true): as regras de sempre. false:
   *  ninguém. Função: com o elenco SEMÂNTICO (lib/cinematic/elencoSemantico aceitaPapelDasCenas), só o papel que ela aceita — "the bright
   *  pink unicorn" da peruca do BRO não entra; "the grandfather" do pedido em português entra. */
  completar?: boolean | ((ficha: FichaDePersonagem, chave: string) => boolean)
}): { elenco: FichaDePersonagem[]; origem: 'pedido' | 'pedido+cenas' | 'cenas' | 'nenhum' } {
  const doPedido = args.elencoDoPedido.slice(0, FILME15_ELENCO_MAX).map((f) => ({ ...f }))
  if (doPedido.length >= FILME15_ELENCO_MAX) return { elenco: doPedido, origem: 'pedido' }
  if (args.completar === false && doPedido.length > 0) return { elenco: doPedido.map((f, i) => ({ ...f, protagonista: i === 0 })), origem: 'pedido' } // KINEO-PROTAGONISTA-SEEDANCE-0111
  const aceitaDasCenas = typeof args.completar === 'function' && doPedido.length > 0 ? args.completar : null // KINEO-PROTAGONISTA-SEEDANCE-0111
  // 1. Por cena, os papéis que o extrator acha. Ele pega UM papel sem nome por texto: tira o papel achado e lê de novo
  //    ("the girl hands the key to an elderly man" → girl, depois man).
  const porCena: Array<Array<{ chave: string; ficha: FichaDePersonagem }>> = args.visuals.map((visual) => {
    let resto = glosaDePessoas(String(visual ?? '')) // visual em PT/ES: a glosa deixa o extrator (inglês) achar a pessoa
    const achados: Array<{ chave: string; ficha: FichaDePersonagem }> = []
    for (let volta = 0; volta < 3; volta++) {
      const f = args.extrair(resto).find((x) => nucleoDe(x) && !achados.some((a) => a.chave === nucleoDe(x)))
      if (!f) break
      achados.push({ chave: nucleoDe(f), ficha: f })
      resto = semPalavra(resto, nucleoDe(f))
    }
    return achados
  })
  // 2. O protagonista: o 1º papel da 1ª cena que tem gente. Os outros só entram se aparecem em 2+ cenas OU na mesma cena que o
  //    protagonista (o avô que recebe a chave da menina). Quem aparece uma vez, sozinho, é INTRUSO (a "mulher na janela" que
  //    tomou o lugar do rapaz) — não entra no elenco, e a cena dele passa a mostrar o protagonista.
  //    Com elenco do pedido (a menina descrita pelo autor), ele é o protagonista e os visuais só COMPLETAM (o avô que recebe a chave
  //    — teste "chave azul" 26/10: a folha saiu só para a menina e o avô mudava de cara).
  const primeiro = doPedido.length > 0
    ? { chave: nucleoDe(doPedido[0]), ficha: doPedido[0] }
    : porCena.find((c) => c.length > 0)?.[0]
  if (!primeiro) return { elenco: [], origem: 'nenhum' }
  const elenco: FichaDePersonagem[] = doPedido.length > 0 ? doPedido.map((f, i) => ({ ...f, protagonista: i === 0 })) : [{ ...primeiro.ficha, protagonista: true }]
  const contagem = new Map<string, number>()
  for (const c of porCena) for (const a of c) contagem.set(a.chave, (contagem.get(a.chave) ?? 0) + 1)
  const antes = elenco.length
  for (const c of porCena) {
    for (const a of c) {
      if (elenco.length >= FILME15_ELENCO_MAX) break
      if (a.chave === primeiro.chave || elenco.some((e) => nucleoDe(e) === a.chave) || citaPalavra(String(primeiro.ficha.nome ?? ''), a.chave)) continue
      if (aceitaDasCenas && !aceitaDasCenas(a.ficha, a.chave)) continue // KINEO-PROTAGONISTA-SEEDANCE-0111
      const comOProtagonista = c.some((x) => x.chave === primeiro.chave || citaPalavra(String(primeiro.ficha.nome ?? ''), x.chave))
      if ((contagem.get(a.chave) ?? 0) >= 2 || comOProtagonista) elenco.push({ ...a.ficha, protagonista: false })
    }
  }
  return { elenco, origem: doPedido.length > 0 ? (elenco.length > antes ? 'pedido+cenas' : 'pedido') : 'cenas' }
}

const nucleoDe = (f: FichaDePersonagem): string => String(f.nucleo || f.nome.split(' ').pop() || '').trim().toLowerCase()
/** Palavras do texto (letras Unicode), em minúsculas: "man" nunca casa "woman". */
const palavras = (t: string): string[] => String(t ?? '').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean)
const citaPalavra = (t: string, w: string): boolean => !!w && palavras(t).includes(w)
/** Tira a palavra inteira do texto (para o extrator achar o próximo papel). */
const semPalavra = (t: string, w: string): string => String(t ?? '').split(/(\p{L}+)/u).map((p) => (p.toLowerCase() === w ? ' ' : p)).join('')
/** A cena cita alguém do elenco? Só pela palavra do papel/nome inteira ("man" não casa "woman"). */
export function cenaCitaElenco(visual: string, elenco: ReadonlyArray<FichaDePersonagem>): boolean {
  return elenco.some((f) => citaPalavra(visual, nucleoDe(f)))
}

// KINEO-PROTAGONISTA-SEEDANCE-0111 — título/tratamento/adjetivo do nome que, sozinho, não cita ninguém ("the ship captain", "an old woman").
const TITULOS_DO_NOME_15 = new Set(['the', 'a', 'an', 'captain', 'capt', 'old', 'young', 'little', 'big', 'mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'sir', 'lady', 'lord', 'king', 'queen', 'prince', 'princess', 'uncle', 'aunt', 'auntie', 'grandma', 'grandpa', 'granny', 'professor', 'prof', 'detective', 'officer', 'sergeant', 'sgt', 'general', 'colonel', 'major', 'lieutenant', 'agent', 'saint', 'st', 'father', 'mother', 'brother', 'sister', 'baby'])
/**
 * KINEO-PROTAGONISTA-SEEDANCE-0111 — a cena cita alguém do elenco pelo NOME PRÓPRIO ("BRO dons…" cita o BRO, cujo núcleo é a espécie
 * "pigeon"; "Ahab stands…" cita o "Captain Ahab"). SÓ com o elenco semântico (protagonistaEmTodaCena porNome) — sem ele, o casador é o
 * de sempre (cenaCitaElenco), byte a byte. Conta: o nome inteiro; ou o primeiro nome sem o título, escrito com maiúscula na cena; ou o
 * sobrenome com maiúscula quando não vem depois de OUTRO nome ("Jack Collins" não cita "Emma Collins"). Título/adjetivo sozinho nunca
 * ("Old Tom" × "an old woman"; "Captain Ahab" × "the ship captain"). Ficha sem nome próprio (papel): nada a acrescentar.
 */
/** KINEO-PROTAGONISTA-SEEDANCE-0111 (rodada 8) — artigo/preposição de lugar colado antes do nome: "of Paris", "the Sydney…", "in Aspen". */
const LUGAR_ANTES_DO_NOME_15 = new Set(['the', 'of', 'in', 'at', 'from', 'to', 'near', 'over', 'across', 'into', 'through', 'toward', 'towards', 'around', 'above', 'beyond', 'under', 'outside', 'inside', 'within', 'along', 'past', 'via', 'on', 'by'])
function cenaCitaPeloNome(visual: string, f: FichaDePersonagem): boolean {
  const nome = String(f.nome ?? '').trim()
  if (!/^\p{Lu}/u.test(nome)) return false
  const partes = nome.split(/[^\p{L}\p{N}'-]+/u).filter(Boolean)
  const proprias = partes.filter((w) => !TITULOS_DO_NOME_15.has(w.toLowerCase()) && w.length >= 2)
  if (proprias.length === 0) return false
  // as palavras da cena com a posição no texto (para saber se a palavra abre frase e o que vem colado depois dela)
  const bruto = String(visual ?? '')
  const achadas = [...bruto.matchAll(/[\p{L}\p{N}'-]+/gu)].map((m) => ({ w: m[0].replace(/'s$/i, ''), ini: m.index ?? 0, fim: (m.index ?? 0) + m[0].length, possessivo: /'s$/i.test(m[0]) }))
  const tokens = achadas.map((x) => x.w)
  const baixos = tokens.map((w) => w.toLowerCase())
  const alvo = partes.map((w) => w.toLowerCase())
  const maiuscula = (w: string) => /^\p{Lu}/u.test(w)
  /**
   * Revisão 01/11 (rodada 7): no começo da frase a maiúscula não prova nome — "Sunny morning light floods an empty kitchen" não cita o
   * Sunny (golden retriever; o núcleo da ficha é a espécie) e a cena ficava sem o protagonista, que a base forçava. No começo da frase a
   * palavra só conta como o nome quando o resto não deixa dúvida: escrita toda em maiúsculas como o nome ("BRO"), possessivo ("Sunny's"),
   * vírgula logo depois ("Sunny, the golden retriever, …") ou aposto ("Sunny the retriever"). Na dúvida, não conta — a cena é forçada com
   * o protagonista, exatamente como na base.
   */
  const abreFrase = (i: number) => i === 0 || /[.!?:;—–"“(\n]\s*$|\s-\s*$/.test(bruto.slice(achadas[i - 1].fim, achadas[i].ini))
  /**
   * Revisão 01/11 (rodada 8): no MEIO da frase a maiúscula também deixa dúvida quando a palavra é parte de um nome de LUGAR com a mesma
   * grafia — "a cabin in the Rocky Mountains", "the Sydney Opera House", "The Aurora Borealis", "the Cape of Good Hope", "rooftops of
   * Paris". Conta como dúvida: outra maiúscula colada que não é do nome (à direita, ou à esquerda sem ser título), ou artigo/preposição de
   * lugar colado à esquerda. Na dúvida a cena é forçada com o protagonista, como na base.
   */
  const colado = (a: number, b: number) => !/[.!?:;,—–"“”()\n]/.test(bruto.slice(achadas[a].fim, achadas[b].ini))
  const pareceLugar = (i: number, j: number) => {
    const prox = tokens[j + 1]
    if (prox !== undefined && colado(j, j + 1) && maiuscula(prox) && !alvo.includes(prox.toLowerCase())) return true
    if (abreFrase(i)) return false
    const ant = tokens[i - 1]
    if (ant === undefined || !colado(i - 1, i)) return false
    const a = ant.toLowerCase()
    if (maiuscula(ant) && !alvo.includes(a) && (!TITULOS_DO_NOME_15.has(a) || a === 'the' || a === 'a' || a === 'an')) return true
    return LUGAR_ANTES_DO_NOME_15.has(a)
  }
  const semDuvida = (i: number, j: number) => {
    if (pareceLugar(i, j)) return false
    if (!abreFrase(i)) return true
    if (j > i) return true // nome com 2+ palavras ("Emma Collins") no começo da frase: inteiro, sem dúvida
    const w = tokens[i]
    if (w.length >= 2 && w === w.toUpperCase() && /\p{Lu}/u.test(w) && nome.includes(w)) return true
    if (achadas[i].possessivo) return true
    const depois = bruto.slice(achadas[i].fim, achadas[i + 1]?.ini ?? bruto.length)
    if (/^\s*,/.test(depois)) return true
    return /^(?:the|a|an)$/i.test(tokens[i + 1] ?? '') && /^\s+$/.test(depois)
  }
  for (let i = 0; i + alvo.length <= baixos.length; i++) if (maiuscula(tokens[i]) && alvo.every((w, k) => baixos[i + k] === w) && semDuvida(i, i + alvo.length - 1)) return true
  const primeiro = proprias[0], ultimo = proprias[proprias.length - 1]
  return tokens.some((w, i) => {
    if (!maiuscula(w)) return false
    if (w.toLowerCase() === primeiro.toLowerCase()) return semDuvida(i, i)
    if (proprias.length < 2 || w.toLowerCase() !== ultimo.toLowerCase()) return false
    const antes = tokens[i - 1]
    return (!antes || !maiuscula(antes) || TITULOS_DO_NOME_15.has(antes.toLowerCase()) || antes.toLowerCase() === primeiro.toLowerCase()) && semDuvida(i, i)
  })
}

/** Ordem do prompt final da cena forçada (vai na frente do prompt do still e do clipe). */
export const ORDEM_DO_PROTAGONISTA = (canonica: string) =>
  `The only person in this shot is the same main character (${canonica}); any other person described below is replaced by this same character. `

/**
 * O protagonista em toda cena: cena cujo visual não cita ninguém do elenco pela palavra do papel (cenaCitaElenco — o casador antigo
 * dava "a woman by the window" ao rapaz pelo pronome/figura humana e a mulher ficava no prompt) recebe o nome do protagonista na
 * frente do visual (a folha entra nela) e entra em `forcadas` (o prompt final ganha ORDEM_DO_PROTAGONISTA).
 */
export function protagonistaEmTodaCena(args: {
  visuals: ReadonlyArray<string>
  elenco: ReadonlyArray<FichaDePersonagem>
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 — true só com o elenco SEMÂNTICO aplicado: a cena também cita o elenco pelo nome próprio (cenaCitaPeloNome). Ausente/false: o de sempre. */
  porNome?: boolean
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 (rodada 15) — o detector de gente no visual (a rota passa visualMostraAlguem de lib/cinematic/personagemAjuste); só vale com porNome. */
  mostraGente?: (visual: string) => boolean
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 (rodada 16) — o detector de PESSOA no visual (a rota passa visualMostraPessoa de lib/cinematic/personagemAjuste); vale quando o protagonista é bicho/criatura. */
  mostraPessoa?: (visual: string) => boolean
  /** KINEO-QUEM-APARECE-2511 — a leitura de quem aparece em cada plano; o plano em que ela diz que o protagonista NÃO está fica como foi descrito. Ausente = o de sempre. */
  presenca?: { elenco: readonly string[]; planos: ReadonlyArray<ReadonlyArray<string> | null> } | null
  /** KINEO-UMA-PESSOA-SO-2512 — a fala e a marcação de cada plano. O plano em que o cliente pôs mais gente não recebe "the only person". Ausente = o de sempre. */
  textos?: ReadonlyArray<TextoDoPlano2512> | null
}): { visuals: string[]; forcadas: number[]; /** KINEO-UMA-PESSOA-SO-2512 — os planos que levam a ordem neutra no lugar da ordem de uma pessoa só. Ausente = nenhum. */ neutras?: number[] } {
  const mesmaPessoa2511 = (a: string, b: string): boolean => { const x = String(a ?? '').toLowerCase().replace(/^the\s+/, '').trim(); return !!x && x === String(b ?? '').toLowerCase().replace(/^the\s+/, '').trim() }
  const presencaNoPlano2511 = (p: { elenco: readonly string[]; planos: ReadonlyArray<ReadonlyArray<string> | null> } | null | undefined, plano: number, nome: string): boolean | null => { if (!p || !p.elenco.some((n) => mesmaPessoa2511(n, nome))) return null; const d = p.planos[plano]; return d ? d.some((n) => mesmaPessoa2511(n, nome)) : null }
  const protagonista = args.elenco.find((f) => f.protagonista) ?? args.elenco[0]
  const visuals = args.visuals.map((v) => String(v ?? ''))
  if (!protagonista) return { visuals, forcadas: [] }
  const forcadas: number[] = [], neutras: number[] = []
  // KINEO-PROTAGONISTA-SEEDANCE-0111 (rodada 15) — elenco semântico com DUAS pessoas: a cena que já mostra gente sem nome ("A baby in a stroller") fica como foi descrita.
  // KINEO-PROTAGONISTA-SEEDANCE-0111 — a ordem "any other person … is replaced" apagava o coadjuvante; a fala dá a ficha (ajustarPromptsDoElenco).
  const mostraGente = args.porNome === true && args.elenco.filter((f) => f.tipo === 'humano').length >= 2 ? args.mostraGente : undefined // KINEO-PROTAGONISTA-SEEDANCE-0111
  // KINEO-PROTAGONISTA-SEEDANCE-0111 (rodada 16) — protagonista bicho/criatura: a cena que mostra uma PESSOA nunca recebe "the only person … is replaced" (o Rex apagava a baby Nora).
  // KINEO-PROTAGONISTA-SEEDANCE-0111 — o bicho entra junto pelo nome (a folha dele entra na cena) e a pessoa fica.
  const mostraPessoa = protagonista.tipo !== 'humano' ? args.mostraPessoa : undefined // KINEO-PROTAGONISTA-SEEDANCE-0111
  const gente = args.textos ? quantaGentePorPlano2512(args.textos) : []
  const saida = visuals.map((v, i) => {
    if (presencaNoPlano2511(args.presenca, i, protagonista.nome) === false) return v // KINEO-QUEM-APARECE-2511: o roteiro pede o plano sem ele
    if (args.porNome === true && args.elenco.some((f) => cenaCitaPeloNome(v, f))) return v // KINEO-PROTAGONISTA-SEEDANCE-0111
    if (mostraGente && mostraGente(v)) return v // KINEO-PROTAGONISTA-SEEDANCE-0111
    if (cenaCitaElenco(glosaDePessoas(v), args.elenco)) return v
    if (mostraPessoa && mostraPessoa(v)) return `${protagonista.nome}, together with the people in the shot — ${v}` // KINEO-PROTAGONISTA-SEEDANCE-0111
    // KINEO-UMA-PESSOA-SO-2512 — três respostas. O nome na frente só chama a ficha dele (nunca vai ao desenho): entra quando a fala o diz ali, ou quando o plano não mostra mais ninguém.
    if (gente[i] === 'mais' || gente[i] === 'duvida') {
      const fala = args.textos?.[i]?.fala ?? '', dito = dizOSozinho2512(fala) || cenaCitaElenco(glosaDePessoas(fala), args.elenco), vazio = !!args.mostraGente && !args.mostraGente(v)
      if (gente[i] === 'mais') return dito ? `${protagonista.nome} — ${v}` : vazio ? `people — ${v}` : v // certeza: sem ordem nenhuma, e sem a cláusula "no people"
      neutras.push(i)
      return dito || vazio || !args.mostraGente ? `${protagonista.nome} — ${v}` : v
    }
    forcadas.push(i)
    return `${protagonista.nome}, the only person in the shot — ${v}`
  })
  return { visuals: saida, forcadas, ...(neutras.length ? { neutras } : {}) }
}
