// [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] KINEO-ELENCO-EPOCA-2710 — ELENCO NOMEADO, ÉPOCA E FALSOS AMIGOS // KINEO-ELENCO-EPOCA-2710
// // KINEO-ELENCO-EPOCA-2710
// Três defeitos medidos no filme grátis de 15 s (Seedance 1.5, estrada clássica, 3 cenas), 27/10: // KINEO-ELENCO-EPOCA-2710
//   A. PERSONAGEM NOMEADO NUNCA APARECE (item 4): o conto urdu da Amna, do dragãozinho Mishu e do Baba Noor saiu com o dragão nas // KINEO-ELENCO-EPOCA-2710
//      3 cenas e NENHUMA menina/velho; "The last train… his full name" sem o passageiro; "Francisco Fernando e Sofia" sem a Sofia. // KINEO-ELENCO-EPOCA-2710
//      Causa: o elenco do 15 s (lib/filmes/filme15Elenco) só lê inglês nos visuais e o escritor de cenas elege um só personagem; o // KINEO-ELENCO-EPOCA-2710
//      ORDEM_DO_PROTAGONISTA ("any other person … is replaced by this same character") ainda expulsa quem sobrou. // KINEO-ELENCO-EPOCA-2710
//   B. ÉPOCA IGNORADA (item 6a): "In 1953, James Turner vanished… his car was found running" saiu com moletom e carro de hoje. // KINEO-ELENCO-EPOCA-2710
//      Causa: o eraLockSuffix da rota só lê 1000–1939 e só NEGA ("no cars") — nada diz como é 1953. // KINEO-ELENCO-EPOCA-2710
//   C. TRADUÇÃO LITERAL (item 6b): "Geli, a geleia roxa" virou uma ÁGUA-VIVA (jellyfish) na imagem. // KINEO-ELENCO-EPOCA-2710
// // KINEO-ELENCO-EPOCA-2710
// O QUE ISTO FAZ (puro, sem rede, determinístico — mesmo texto → mesmo resultado): // KINEO-ELENCO-EPOCA-2710
//   · epocaDaHistoria: ano (1800–2009, dígitos latinos ou árabe-índicos) ou década ("the 1950s", "anos 50", "années 50", "50er") nas // KINEO-ELENCO-EPOCA-2710
//     palavras da história → pista POSITIVA de figurino/veículos/objetos da década em TODA cena (o sufixo negativo da rota continua). // KINEO-ELENCO-EPOCA-2710
//   · personagensNomeados: lê o texto EM INGLÊS (o original quando é inglês; a tradução que a rota já memoiza — assuntoTraduzido — // KINEO-ELENCO-EPOCA-2710
//     nas outras línguas e escritas) e acha quem AGE: nome como sujeito de verbo, possessivo, fala, aposto com ser ("Mishu, the little // KINEO-ELENCO-EPOCA-2710
//     dragon"), título/parentesco ("Baba Noor"). Cada um ganha UMA descrição curta e fixa; o protagonista é quem mais age. // KINEO-ELENCO-EPOCA-2710
//   · aplicarElencoEEpoca: cena cujo prompt final não cita o nome ganha "Named character in this shot: …" — na cena cuja FALA o cita // KINEO-ELENCO-EPOCA-2710
//     (línguas latinas) ou na cena da posição do texto (escritas que não casam, como o urdu). Protagonista sem nome ("a tired // KINEO-ELENCO-EPOCA-2710
//     commuter") entra na cena 1 quando nenhum prompt mostra gente. A ordem "só o protagonista" e o "No people" saem da cena que ganha // KINEO-ELENCO-EPOCA-2710
//     alguém. Faceless (sem tag): a pessoa entra de costas/perfil, como manda a política; com a tag [faceless]: nada de elenco. // KINEO-ELENCO-EPOCA-2710
//   · corrigirFalsosAmigos: história em PT/ES/FR/IT com "geleia/gelatina/jalea/gelée" e sem água-viva → "jellyfish" no prompt vira // KINEO-ELENCO-EPOCA-2710
//     criatura de gelatina. Tabela pequena, só casos conhecidos. // KINEO-ELENCO-EPOCA-2710
// Sem nome, sem época e sem falso amigo: os prompts voltam byte a byte. Guardião: scripts/test-elenco-epoca-2710.mjs. // KINEO-ELENCO-EPOCA-2710
import { comoGente2612 } from '@/lib/cinematic/papelDeBicho2612' // KINEO-PAPEL-DE-BICHO-2612
import { sanitizeRealPeople } from '@/lib/hollywood/realPeople' // KINEO-QUALIDADE-TODOS-MOTORES-2910 — pure sanitization, including Ads client. // KINEO-ELENCO-EPOCA-2710 — pessoa real famosa nunca vira "named character" (sem semelhança)
import { figuraFiel, descricaoFielDoSer, nomesPersonificados, descricaoDoSerPersonificado } from '@/lib/cinematic/seresFieis' // KINEO-JUIZ-REFAZ-2810 — anatomia fiel por espécie + figuras conhecidas: o mascote ("big round friendly eyes and a short tail") morreu aqui
import { semRotulosDeSecao, PALAVRAS_DE_SECAO, pessoasPossessivas, falaCitaPessoa, cenaMostraPessoa } from '@/lib/cinematic/pessoasDaNarracao' // KINEO-ELENCO-MARCADOR-2910
import { GRUPOS_NAO_NOME, PALAVRAS_NUNCA_NOME, nomeSoCitado } from '@/lib/cinematic/citadoNaoAge' // KINEO-CITADO-NAO-AGE-0311 // KINEO-SO-GENTE-NA-FICHA-0411

export const MARCA_ELENCO_EPOCA = 'KINEO-ELENCO-EPOCA-2710' // KINEO-ELENCO-EPOCA-2710
export const ELENCO_EPOCA_VERSAO = 'elenco_epoca_v1' // KINEO-ELENCO-EPOCA-2710
export const ELENCO_EPOCA_MAX_PERSONAGENS = 3 // KINEO-ELENCO-EPOCA-2710
export const ELENCO_EPOCA_MAX_POR_CENA = 2 // KINEO-ELENCO-EPOCA-2710
/** Teto do prompt da fal (2.500): pista de época e elenco nunca estouram; acima disso a forma curta, depois nada (relato diz). */ // KINEO-ELENCO-EPOCA-2710
export const ELENCO_EPOCA_TETO_PROMPT = 2500 // KINEO-ELENCO-EPOCA-2710

export type ModoVisualDoElenco = 'documentary_faceless' | 'character_story' | 'presenter' // KINEO-ELENCO-EPOCA-2710

// ═══ 1. ÉPOCA ═════════════════════════════════════════════════════════════════════════════════════════════════════ // KINEO-ELENCO-EPOCA-2710
export interface Epoca { ano: number | null; decada: number; rotulo: string; origem: 'ano' | 'decada' } // KINEO-ELENCO-EPOCA-2710

const digitosAscii = (t: string): string => t.replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 0xf)) // KINEO-ELENCO-EPOCA-2710 — ۱۹۵۳ → 1953
const RESOLUCAO_RE = /\b(?:resolution|resolução|resolucao|resolución|resolucion|res)\s*[:=]?\s*\d{3,4}(?:\s*(?:[×✕*xX]|by|por)\s*\d{3,4})?|\b\d{3,4}\s*(?:[×✕*xX]|by|por)\s*\d{3,4}\b|\b\d{3,4}\s*(?:p|px|pixels?|fps|hz)\b/gi // KINEO-ELENCO-EPOCA-2710 — a mesma régua da rota: 1080 × 1920 não é ano
const ANO_RE = /(?<![\p{L}\p{N}$€£#.,:/+-])((?:1[89]|20)\d{2})(?![\p{N}]|[.,]\d|\s*(?:%|dollars?|usd|euros?|reais|pesos|rupees|rupias|km|kg|m\b|meters?|metres?|metros|miles?|feet|ft|people|men|women|soldiers?|troops|units?|copies|views|followers|subscribers|likes|calories|pounds|lbs|tons?|toneladas|hp|cc|mm|cm|words?|pages?|palavras|páginas|pessoas|homens|soldados|personas|hombres|years?\s+old|anos|años|ani))/giu // KINEO-ELENCO-EPOCA-2710
const DECADA_RES: ReadonlyArray<RegExp> = [ // KINEO-ELENCO-EPOCA-2710 — 4 dígitos sempre valem; 2 dígitos só com a palavra de década por perto
  /(?<![\p{L}\p{N}])((?:1[89]|20)\d0)(?:s|['’]s)(?![\p{L}\p{N}])/giu, // KINEO-ELENCO-EPOCA-2710 — "1950s"
  /\b(?:the|early|late|mid|mid-)\s+['’]?(\d0)s\b/giu, // KINEO-ELENCO-EPOCA-2710 — "the '50s", "early 50s"
  /\b(?:anos|años|década\s+de(?:\s+los)?|decada\s+de|années|anni|anii)\s+(?:de\s+)?['’]?((?:1[89]|20)?\d0)\b/giu, // KINEO-ELENCO-EPOCA-2710 — PT/ES/FR/IT/RO
  /\b((?:1[89]|20)?\d0)er(?:[- ]?jahren?)?\b/giu, // KINEO-ELENCO-EPOCA-2710 — DE "50er Jahre"
] // KINEO-ELENCO-EPOCA-2710
/** Ano explícito ≥ 2015 na história = há um "hoje" no texto; duas épocas → não travar nenhuma. */ // KINEO-ELENCO-EPOCA-2710
const ANO_PRESENTE_MIN = 2015 // KINEO-ELENCO-EPOCA-2710
const ANO_EPOCA_MAX = 2009 // KINEO-ELENCO-EPOCA-2710
const ANO_EPOCA_MIN = 1800 // KINEO-ELENCO-EPOCA-2710

// ═══ KINEO-HISTORIA-REAL-1411 [CEO 13-14/11, item 3.3; revisão independente 14/11, B1 e C1] — o ano por extenso (o porquê: lib/cinematic/historiaReal1411.ts). ═══
// Sem import novo (os guardiões antigos carregam este arquivo sozinhos). v2: (1) NINGUÉM lê ano por extenso por padrão — só quem pede
// (epocaDaHistoria(ctx, { anoPorExtenso: true })), e só a estrada clássica dentro do escopo pede; anúncio, hollywood, herdado, régua e trava de
// ficha ficam byte a byte. (2) Só vira ano o número escrito numa DATA EXPLÍCITA: logo depois de um mês ("November fourteenth, nineteen
// sixty-five", "December, nineteen hundred", "três de novembro de dois mil e treze") ou de "the year" / "ano de". "Two thousand five hundred
// years ago", "nineteen hundred hours", "only nineteen ninety-five", "cabiam dois mil" ficam como estão. (3) A regra de palavra "o papel É o
// nomeado" (papelEhONomeado) SAIU: quem decide é o elenco que o modelo já leu (aplicarElencoEEpoca, historiaReal.nomeadoNoElenco).
export type ModoHistoriaReal = 'off' | 'gratis_ideia' | 'all'
export const HISTORIA_REAL_1411: ModoHistoriaReal = 'all' // [CEO 14/11 12:40, decisão: o filme pago e colado da Mona Lisa (Logan, b6068711) entra] — era 'gratis_ideia'. Ensaio: docs/ENSAIO-HISTORIA-REAL-ALL-1411.md
export const historiaRealLigada = (modo: ModoHistoriaReal = HISTORIA_REAL_1411) => modo !== 'off'
export const HISTORIA_REAL_VERSAO = 'historia_real_1411_v2'

const U: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 }
const TEEN: Record<string, number> = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 }
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
const SECULO: Record<string, number> = { sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 }
const u = Object.keys(U).join('|'), te = Object.keys(TEEN).join('|'), tn = Object.keys(TENS).join('|')
const EN_RE = new RegExp(String.raw`\b(sixteen|seventeen|eighteen|nineteen)[\s-]+(?:(hundred)|(?:(${te})|(${tn})(?:[\s-]+(${u}))?|oh[\s-]+(${u})))\b`, 'gi')
const EN2000_RE = new RegExp(String.raw`\btwo thousand(?:(?:\s+and)?[\s-]+(?:(${te})|(${tn})(?:[\s-]+(${u}))?|(${u})))?\b`, 'gi')
const PU: Record<string, number> = { um: 1, dois: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9 }
const PTEEN: Record<string, number> = { dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19 }
const PTENS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 }
const PCENT: Record<string, number> = { seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 }
const pu = Object.keys(PU).join('|'), pte = Object.keys(PTEEN).join('|'), ptn = Object.keys(PTENS).join('|'), pc = Object.keys(PCENT).join('|')
const PT_RE = new RegExp(String.raw`\bmil\s+(${pc})(?:\s+e\s+(?:(${pte})|(${ptn})(?:\s+e\s+(${pu}))?|(${pu})))?(?![\p{L}])`, 'giu')
const PT2000_RE = new RegExp(String.raw`\bdois\s+mil(?:\s+e\s+(?:(${pte})|(${ptn})(?:\s+e\s+(${pu}))?|(${pu})))?(?![\p{L}])`, 'giu')
const low = (s: unknown) => String(s ?? '').toLowerCase()
// a data explícita: o mês (em inglês com maiúscula: "may" e "march" minúsculos são verbo) com o dia opcional, ou "the year" / "ano de", COLADOS ao número
const MES_EN = 'January|February|March|April|May|June|July|August|September|October|November|December'
const MES_PT = '[Jj]aneiro|[Ff]evereiro|[Mm]arço|[Mm]arco|[Aa]bril|[Mm]aio|[Jj]unho|[Jj]ulho|[Aa]gosto|[Ss]etembro|[Oo]utubro|[Nn]ovembro|[Dd]ezembro'
const DIA = String.raw`(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth|twenty-[a-z]+|thirty-first)`
const DATA_ANTES_RE = new RegExp(String.raw`(?:\b(?:${MES_EN})(?:\s+${DIA})?\s*,?\s+(?:of\s+)?|\b(?:${MES_PT})\s+de\s+|\b[Tt]he\s+year(?:\s+of)?\s+|\b[Aa]no\s+de\s+)$`, 'u')
// revisão independente 14/11 (N2): depois do ano só vem pontuação, fim do texto, preposição/conjunção ou o começo de outra frase (artigo ou pronome com
// maiúscula: as falas do claim chegam sem ponto, "December eighteen seventy-two An old ship"). Número seguido de substantivo é contagem, não ano:
// "In March, nineteen fifty refugees crossed", "On June 5th, two thousand fans waited", "May nineteen ninety-nine reasons be enough". O número
// que continua ("two thousand five HUNDRED years", "dois mil E QUINHENTOS") e a contagem ("nineteen hundred HOURS") caem aqui também.
const DEPOIS_DO_ANO_RE = /^(?:\s*(?:[.,;:!?)\]"'’”…—–]|$)|\s+(?:in|on|at|when|but|as|after|before|during|while|until|from|to|by|with|near|aboard|under|over|em|no|na|nos|nas|quando|mas|depois|antes|durante|até|com|às|ao)(?![\p{L}])|\s+(?:A|An|The|In|On|At|He|She|It|They|We|I|His|Her|Their|Our|O|Os|As|Um|Uma|Ele|Ela|Eles|Elas|Nós|Eu)(?![\p{L}]))/u
const naData = (texto: string, pos: number, fim: number) => DATA_ANTES_RE.test(texto.slice(Math.max(0, pos - 60), pos)) && DEPOIS_DO_ANO_RE.test(texto.slice(fim, fim + 24))

/** O texto com os anos por extenso DE UMA DATA EXPLÍCITA em dígitos ("November fourteenth, nineteen sixty-five" → "…, 1965"). Fora de data, nada muda. Pura. */
export function comAnosPorExtenso(texto: string | null | undefined): string {
  const t0 = String(texto ?? '')
  const troca = (t: string, re: RegExp, valor: (g: string[]) => number) => t.replace(re, (...a: unknown[]) => {
    const m = String(a[0]), pos = Number(a[a.length - 2])
    return naData(t, pos, pos + m.length) ? String(valor(a.slice(1, -2).map((x) => (x === undefined ? '' : String(x))))) : m
  })
  let t = troca(t0, EN_RE, ([sec, hundred, teen, tens, un, oh]) => SECULO[low(sec)] * 100 + (hundred ? 0 : teen ? TEEN[low(teen)] : tens ? TENS[low(tens)] + (un ? U[low(un)] : 0) : U[low(oh)]))
  t = troca(t, EN2000_RE, ([teen, tens, un, so]) => 2000 + (teen ? TEEN[low(teen)] : tens ? TENS[low(tens)] + (un ? U[low(un)] : 0) : so ? U[low(so)] : 0))
  t = troca(t, PT_RE, ([c, teen, tens, un, so]) => 1000 + PCENT[low(c)] + (teen ? PTEEN[low(teen)] : tens ? PTENS[low(tens)] + (un ? PU[low(un)] : 0) : so ? PU[low(so)] : 0))
  t = troca(t, PT2000_RE, ([teen, tens, un, so]) => 2000 + (teen ? PTEEN[low(teen)] : tens ? PTENS[low(tens)] + (un ? PU[low(un)] : 0) : so ? PU[low(so)] : 0))
  return t
}
/** v3 [CEO 14/11, abrir o escopo para 'all']: o ano MODERNO por extenso em qualquer lugar da história ("in twenty eighteen", "by two thousand and
 *  five", "em dois mil e dezoito"), com preposição de tempo antes, marca que a história chega ao presente, como o "2018" em números já marcava.
 *  Sem a preposição não conta: "more than two thousand five hundred miles" (Bobbie) é distância. */
const ANO_MODERNO_POR_EXTENSO_RE_1411 = /(?<![\p{L}])(?:in|by|until|since|from|before|after|around|of)\s+(?:twenty\s+(?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|thirty)|two\s+thousand(?:\s+and)?\s+(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty))(?![\p{L}-])(?!\s+(?:hundred|thousand|years?|year-olds?|yo|dollars?|cents?|pounds?|miles?|kilometers?|kilometres?|meters?|metres?|feet|inches|times|days|weeks|months|minutes|hours|percent|people|men|women|soldiers|sailors|children|boys|girls|students|kids|ships|planes|cars)(?![\p{L}]))|(?<![\p{L}])(?:em|até|desde|de)\s+dois\s+mil(?:\s+e\s+(?:um|dois|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte(?:\s+e\s+\p{L}+)?))?(?![\p{L}])(?!\s+(?:reais|pessoas|anos|metros|quilômetros|km))/iu
/** v2 [revisor 14/11, bloqueio 1]: o papel sem nome ("the thief") É a pessoa nomeada do elenco só quando uma cópula ou um aposto os liga na mesma
 *  frase: "The thief was Vincenzo Peruggia", "the thief, Vincenzo Peruggia,", "Peruggia, the thief", "Peruggia was the thief". Sem a ligação escrita
 *  ("Detective Louis Lépine chased the thief", "Frank and Joe Sullivan… The captain gave the order"), o papel é OUTRA pessoa e mantém a ficha. */
function papelLigadoAoNome1411(texto: string, papel: string, nomes: readonly string[]): boolean {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const nucleo = String(papel ?? '').replace(/^(?:the|a|an)\s+/iu, '').trim()
  const alts = [...new Set(nomes.flatMap((n) => { const s = String(n ?? '').trim(); return s ? [s, ...s.split(/\s+/u).filter((w) => w.length > 2 && /^\p{Lu}/u.test(w))] : [] }))].sort((a, b) => b.length - a.length).map(esc)
  if (!nucleo || alts.length === 0) return false
  // v3 [revisor 14/11, bloqueio da v2]: SEM a flag i (com ela, \p{Lu} casava minúscula e "The thief was not / hired by / working for Vincenzo
  // Peruggia" ligava). Entre a cópula e o nome só cabem um título e partes do nome em Maiúscula-minúscula ("Captain Ed Freeman", "Vincenzo
  // Peruggia"): "not", "NOT", "by", "for" não passam. Antes do papel, só adjetivo minúsculo que não é preposição nem artigo: o papel é o NÚCLEO
  // do aposto ("Peruggia, the thief"), nunca complemento dele ("Louis Lépine, a rival of the thief").
  const N = `(?:${alts.join('|')})`
  const ADJ = String.raw`(?:(?!(?:of|the|a|an|for|with|by|from|against|to|in|on|at|and|or|not|never|no)(?![\p{L}]))[\p{Ll}-]+\s+){0,2}?`
  const P = ADJ + esc(nucleo)
  const TITULO = String.raw`(?:(?:Captain|Capt\.|Detective|Doctor|Dr\.|Mr\.|Mrs\.|Ms\.|Miss|Sir|Lady|Lord|General|Colonel|Major|Lieutenant|Sergeant|Officer|Agent|Professor|Inspector|King|Queen|Prince|Princess)\s+)?`
  const PARTES = String.raw`(?:\p{Lu}\p{Ll}[\p{Ll}'’-]*\s+){0,2}?`
  const COPULA = String.raw`\s*(?:,|\s(?:was|is|—))\s*`
  // v4 [revisor 14/11, 3º bloqueio]: no aposto o papel é a ÚLTIMA palavra do sintagma. Depois dele só vale pontuação, fim de frase, "who/which/
  // that", cópula, ou "from/of + Lugar com maiúscula" ("Henry Gunther, a soldier from Baltimore"). Outro substantivo ("the thief hunter"),
  // hífen ("thief-catcher") ou apóstrofo ("the thief's nemesis") logo depois: o papel é parte de OUTRA coisa, e não liga.
  const FIM_DO_PAPEL = String.raw`(?=\s*(?:[.,;:!?)\n—]|$)|\s+(?:who|which|that|was|is|were)(?![\p{L}])|\s+(?:from|of)\s+\p{Lu})`
  const ligacoes = [
    new RegExp(String.raw`(?<![\p{L}])[Tt]he\s+` + P + COPULA + String.raw`(?:(?:named|called)\s+)?` + TITULO + PARTES + N + String.raw`(?![\p{L}])`, 'u'),
    new RegExp(String.raw`(?<![\p{L}])` + N + COPULA + String.raw`(?:[Tt]he|[Aa]n?)\s+` + P + FIM_DO_PAPEL, 'u'),
  ]
  return String(texto ?? '').split(/(?<=[.!?\n])/u).some((f) => ligacoes.some((re) => re.test(f)))
}
// ═══ fim KINEO-HISTORIA-REAL-1411 ═══

function rotuloDaDecada(decada: number): string { return decada >= 1900 ? `${decada}s` : `${Math.floor(decada / 100) + 1}th-century` } // KINEO-ELENCO-EPOCA-2710

/** A época que as PALAVRAS da história fixam (tema + fala, qualquer língua). Primeiro ano/década citado; null = presente ou época mista. */ // KINEO-ELENCO-EPOCA-2710
export function epocaDaHistoria(contexto: string, opts?: { anoPorExtenso?: boolean }): Epoca | null { // KINEO-ELENCO-EPOCA-2710 · KINEO-HISTORIA-REAL-1411 (opts: só quem pede lê o ano por extenso)
  const t = digitosAscii(opts?.anoPorExtenso === true ? comAnosPorExtenso(String(contexto ?? '')) : String(contexto ?? '')).slice(0, 6000).replace(RESOLUCAO_RE, ' ') // KINEO-ELENCO-EPOCA-2710 · KINEO-HISTORIA-REAL-1411 — era: digitosAscii(String(contexto ?? '')) ("nineteen sixty-five" não era lido como época)
  const achados: Array<{ pos: number; ano: number | null; decada: number }> = [] // KINEO-ELENCO-EPOCA-2710
  let presente = false // KINEO-ELENCO-EPOCA-2710
  for (const m of t.matchAll(ANO_RE)) { // KINEO-ELENCO-EPOCA-2710
    const ano = Number(m[1]) // KINEO-ELENCO-EPOCA-2710
    if (ano >= ANO_PRESENTE_MIN) presente = true // KINEO-ELENCO-EPOCA-2710
    else if (ano >= ANO_EPOCA_MIN && ano <= ANO_EPOCA_MAX) achados.push({ pos: m.index ?? 0, ano, decada: Math.floor(ano / 10) * 10 }) // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  for (const re of DECADA_RES) for (const m of t.matchAll(re)) { // KINEO-ELENCO-EPOCA-2710
    const bruto = Number(m[1]) // KINEO-ELENCO-EPOCA-2710
    const decada = bruto < 100 ? 1900 + bruto : bruto // KINEO-ELENCO-EPOCA-2710
    if (decada >= ANO_PRESENTE_MIN) presente = true // KINEO-ELENCO-EPOCA-2710
    else if (decada >= ANO_EPOCA_MIN && decada <= ANO_EPOCA_MAX) achados.push({ pos: m.index ?? 0, ano: null, decada }) // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  if (opts?.anoPorExtenso === true && ANO_MODERNO_POR_EXTENSO_RE_1411.test(String(contexto ?? ''))) presente = true // KINEO-HISTORIA-REAL-1411 v3 — "In twenty eighteen, explorers found the Juneau": a história chega ao presente, como "1942 … 2018" em números
  if (presente || achados.length === 0) return null // KINEO-ELENCO-EPOCA-2710
  achados.sort((a, b) => a.pos - b.pos) // KINEO-ELENCO-EPOCA-2710
  const p = achados[0] // KINEO-ELENCO-EPOCA-2710
  return { ano: p.ano, decada: p.decada, rotulo: rotuloDaDecada(p.decada), origem: p.ano === null ? 'decada' : 'ano' } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** Figurino, veículos e objetos por década — o que o motor precisa VER para a época existir (o "no cars" sozinho não desenha 1953). */ // KINEO-ELENCO-EPOCA-2710
const PISTAS_DA_DECADA: Record<number, { roupa: string; veiculos: string; objetos: string }> = { // KINEO-ELENCO-EPOCA-2710
  1900: { roupa: 'Edwardian dress: high collars, waistcoats, bowler hats, long skirts and buttoned boots', veiculos: 'horse-drawn carriages and rare early motorcars with brass lamps', objetos: 'gas lamps, candlesticks, steamer trunks' }, // KINEO-ELENCO-EPOCA-2710
  1910: { roupa: '1910s dress: three-piece suits, flat caps, boaters, ankle-length skirts', veiculos: 'early black motorcars with running boards and horse carts', objetos: 'candlestick telephones, gramophones, oil lamps' }, // KINEO-ELENCO-EPOCA-2710
  1920: { roupa: '1920s dress: cloche hats, drop-waist dresses, double-breasted suits, newsboy caps', veiculos: 'boxy black 1920s automobiles and streetcars', objetos: 'candlestick telephones, typewriters, gramophones' }, // KINEO-ELENCO-EPOCA-2710
  1930: { roupa: '1930s dress: fedoras, wide-lapel suits, bias-cut dresses, wool overcoats', veiculos: 'rounded 1930s sedans with spare wheels on the fender', objetos: 'rotary telephones, tube radios, newspapers' }, // KINEO-ELENCO-EPOCA-2710
  1940: { roupa: '1940s dress: fedoras, trench coats, broad-shouldered suits, victory-roll hair, knee-length dresses', veiculos: '1940s cars with rounded fenders and running boards', objetos: 'rotary telephones, tube radios, suitcases' }, // KINEO-ELENCO-EPOCA-2710
  1950: { roupa: '1950s dress: fedora hats, wool overcoats, high-waisted pleated trousers, cardigans, full skirts, cat-eye glasses', veiculos: '1950s sedans with rounded chrome bodies, whitewall tires and tail fins', objetos: 'rotary dial telephones, tube radios, chrome diners, jukeboxes' }, // KINEO-ELENCO-EPOCA-2710
  1960: { roupa: '1960s dress: slim suits with skinny ties, shift dresses, beehive and bouffant hair, horn-rimmed glasses', veiculos: 'long boxy 1960s cars with chrome trim', objetos: 'rotary telephones, transistor radios, black-and-white televisions' }, // KINEO-ELENCO-EPOCA-2710
  1970: { roupa: '1970s dress: flared trousers, wide collars, earth-tone knitwear, long hair and sideburns', veiculos: 'boxy 1970s cars and vans in brown, mustard and avocado tones', objetos: 'rotary telephones, wood-panel interiors, record players' }, // KINEO-ELENCO-EPOCA-2710
  1980: { roupa: '1980s dress: shoulder pads, acid-wash denim, windbreakers, big permed hair', veiculos: 'angular 1980s cars with pop-up headlights', objetos: 'corded push-button telephones, cassette players, CRT televisions' }, // KINEO-ELENCO-EPOCA-2710
  1990: { roupa: '1990s dress: baggy jeans, flannel shirts, windbreakers, oversized sweaters', veiculos: 'rounded 1990s sedans and minivans', objetos: 'pagers, bulky CRT monitors, corded phones, early flip phones' }, // KINEO-ELENCO-EPOCA-2710
  2000: { roupa: 'early-2000s dress: low-rise jeans, cargo pants, trucker caps, flip phones on belts', veiculos: 'early-2000s cars with silver paint', objetos: 'flip phones, CRT and early flat monitors, DVD players' }, // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710
const PISTAS_SECULO_XIX = { roupa: '19th-century dress: top hats, waistcoats, frock coats, long dresses and bonnets', veiculos: 'horse-drawn carriages and steam trains', objetos: 'oil lamps, candlelight, quill pens and inkwells' } // KINEO-ELENCO-EPOCA-2710

export function pistasDaEpoca(epoca: Epoca): { roupa: string; veiculos: string; objetos: string } { return PISTAS_DA_DECADA[epoca.decada] ?? PISTAS_SECULO_XIX } // KINEO-ELENCO-EPOCA-2710

const MARCA_EPOCA_NO_PROMPT = 'Period setting:' // KINEO-ELENCO-EPOCA-2710

// ═══ KINEO-LINHA-DE-EPOCA-1411 [CEO 14/11 12:25, lote 1b: a Earhart refeita piorou de 6 para 5] ═══════════════════════════════════════════
// A linha de época ia igual a TODA cena: "Any person … wears 1930s dress: fedoras, wide-lapel suits, bias-cut dresses, wool
// overcoats (do not add people…); a car or carriage, only if the shot describes one, is rounded 1930s sedans with spare wheels on the fender
// (do not add vehicles…)". O motor de imagem não entende "only if" nem "do not add": desenha o que foi CITADO. A ilha Howland (marcada sem gente)
// saiu com um homem de chapéu, uma mulher de vestido e o sedã com estepe; o sedã andou sobre o mar na cena dos navios. Agora o CÓDIGO lê o
// prompt da cena: (1) a frase de veículo só entra quando o plano cita veículo de rua (avião, navio e trem não chamam carro); (2) a de roupa só
// em cena com gente (cena marcada "No people…" nunca); (3) sem o catálogo genérico de roupa — fica a década e "true to their own place and
// role" (o catálogo vestia aviadora e mecânico de terno); (4) sem parêntese condicional nem frase negativa ("no present-day cars" também cita
// carro). Cena sem gente e sem veículo leva só "Period setting: 1937 (1930s)." Interruptor LINHA_DE_EPOCA_1411: 'off' = byte a byte o de
// antes. Ensaio: docs/ENSAIO-LINHA-DE-EPOCA-1411.md.
export type ModoLinhaDeEpoca = 'off' | 'all'
export const LINHA_DE_EPOCA_1411: ModoLinhaDeEpoca = 'all'
export const linhaDeEpocaLigada = (modo: ModoLinhaDeEpoca = LINHA_DE_EPOCA_1411) => modo === 'all'
const SEM_GENTE_NA_CENA_1411 = 'No people, no human figures and no faces anywhere in this shot'
// KINEO-QUEM-ESTA-NA-CENA-1411 v2 [revisor 14/11: pela rota, a cena dos navios da Earhart era marcada sem gente e esta camada tirava a marca e punha
// "Named character in this shot: Amelia Earhart…" porque a FALA a cita; a linha de época então vestia a cena]. A cena que o código marcou sem gente
// não recebe ninguém pela fala nem pela posição; o protagonista que não está em prompt nenhum entra na 1ª cena NÃO marcada. 'off' = o de antes.
export const MARCA_MANDA_NA_EPOCA_1411: 'off' | 'all' = 'all'
const marcadaSemGente1411 = (p: string) => MARCA_MANDA_NA_EPOCA_1411 === 'all' && String(p ?? '').includes(SEM_GENTE_NA_CENA_1411)
/** A lista negativa antiga de veículos (até 11/11, KINEO-EPOCA-POSITIVA-1111) e "no present-day cars" citam veículo sem pôr veículo no plano. */
const VEICULO_NEGADO_RE_1411 = /(?<![\p{L}])no\s+(?:present-day\s+|modern\s+)?(?:cars?|cabs?|taxis?|trucks?|lorry|lorries|bus|buses|vans?|jeeps?|sedans?|automobiles?|motorcars?|carriages?|wagons?|carts?|trams?|streetcars?|trolleys?|motorcycles?|motorbikes?|bicycles?|bikes?|limousines?)(?![\p{L}])/giu
// v2 [revisor 14/11, bloqueio do 1b]: veículo de rua citado de outro jeito — marca só quando é claramente o carro ("Model T", "a black Ford"),
// ambulância, e o carro em PT, ES, FR e DE. "Henry Ford" (gente) não é carro: a marca só vale depois de artigo, cor ou adjetivo de carro.
const VEICULO_DE_RUA_RE_1411 = /(?<![\p{L}])(?:cars?|cabs?|taxis?|taxicabs?|trucks?|lorry|lorries|bus|buses|vans?|minivans?|jeeps?|sedans?|coupes?|convertibles?|pickups?|automobiles?|motorcars?|carriages?|wagons?|carts?|trams?|streetcars?|trolleys?|motorcycles?|motorbikes?|bicycles?|bikes?|limousines?|stagecoach(?:es)?|rickshaws?|bugg(?:y|ies)|horse-drawn|ambulances?|fire (?:engine|truck)s?|police cars?|squad cars?|model [ta]|carros?|caminh(?:ão|ões)|ônibus|carroças?|bondes?|táxis?|motocicletas?|bicicletas?|coches?|cami(?:ón|ones)|autob(?:ús|uses)|carruajes?|carretas?|tranvías?|voitures?|camions?|calèches?|charrettes?|tramways?|vélos?|autos?|lastwagen|kutschen?|straßenbahnen?|fahrr(?:ad|äder)|motorr(?:ad|äder))(?![\p{L}])|(?<![\p{L}])(?:a|an|the|his|her|their|black|white|red|blue|green|old|new|vintage|battered|shiny)\s+(?:Ford|Chevrolet|Chevy|Cadillac|Buick|Packard|Studebaker|Plymouth|Dodge|Oldsmobile|Volkswagen|Beetle|Mercedes|Peugeot|Citroën|Fiat)(?![\p{L}])/iu
/** v2 [revisor 14/11, bloqueio do 1b]: a linha de época NÃO adivinha gente por palavra (a lista fechada tirava a roupa do padeiro, do "He opens
 *  the door", da "Amelia", das frases em outra língua). Toda cena leva a roupa positiva, sem catálogo; só a cena que a regra CENA_SEM_GENTE
 *  marcou "No people…" leva só a data. Quem decide que não há gente é UMA regra, a que já existe. */
function linhaDeEpocaDaCena(epoca: Epoca, quando: string, curto: boolean, cena: string): string {
  const t = String(cena ?? '')
  const semGente = t.includes(SEM_GENTE_NA_CENA_1411)
  const gente = !semGente
  const veiculo = VEICULO_DE_RUA_RE_1411.test(t.replace(VEICULO_NEGADO_RE_1411, ' '))
  const p = pistasDaEpoca(epoca)
  if (curto) {
    const coisas = [gente ? 'clothing' : '', veiculo ? 'vehicles' : ''].filter(Boolean)
    return ` ${MARCA_EPOCA_NO_PROMPT} ${quando}${coisas.length ? `; period-accurate ${epoca.rotulo} ${coisas.join(' and ')}` : ''}.`
  }
  return ` ${MARCA_EPOCA_NO_PROMPT} ${quando}.` +
    (gente ? ` People in the shot wear period-accurate ${epoca.rotulo} clothing true to their own place and role, with period props.` : '') +
    (veiculo ? ` Street vehicles in the shot are ${p.veiculos}.` : '')
}
// ═══ fim KINEO-LINHA-DE-EPOCA-1411 ═══
/** O sufixo positivo de época (longo) e a forma curta para prompt perto do teto. */ // KINEO-ELENCO-EPOCA-2710
export function sufixoDeEpoca(epoca: Epoca, curto = false, cena?: string): string { // KINEO-ELENCO-EPOCA-2710 · KINEO-LINHA-DE-EPOCA-1411 (cena: o prompt da cena; sem ela, a linha de sempre)
  const quando = epoca.ano !== null ? `${epoca.ano} (${epoca.rotulo})` : `the ${epoca.rotulo}` // KINEO-ELENCO-EPOCA-2710
  if (cena !== undefined && linhaDeEpocaLigada()) return linhaDeEpocaDaCena(epoca, quando, curto, cena) // KINEO-LINHA-DE-EPOCA-1411
  const p = pistasDaEpoca(epoca) // KINEO-ELENCO-EPOCA-2710
  if (curto) return ` ${MARCA_EPOCA_NO_PROMPT} ${quando}; period-accurate ${epoca.rotulo} clothing, vehicles and props only; no present-day smartphones, cars or fashion.` // KINEO-ELENCO-EPOCA-2710
  // KINEO-EPOCA-SEM-GENTE-INVENTADA-0311 [TRAVA 8.2 — fundador 03/11: "quero consertar tudo agora"] — "Every person in frame wears…"
  // era uma ORDEM de pôr gente: Tunguska 1908 (historyhideshere, nota 6, baixou) virou filme de detetive de chapéu em 4 de 8
  // quadros, sem pessoa nenhuma no roteiro. Condicional: quem a cena descreve veste a época; a cena sem gente continua sem gente.
  // Nunca nega gente que o plano descreve (a tentativa de 03/11 com "no people" por lista de palavras foi reprovada: perdia multidões).
  // KINEO-AVIAO-NAO-VIRA-CARRO-0311 [TRAVA 8.2 — fundador 03/11: "universalizar"] — a mesma armadilha com veículo: "any vehicle in frame is 1950s sedans…" era uma ORDEM de pôr carro.
  // KINEO-AVIAO-NAO-VIRA-CARRO-0311 — mahrafariha (AE, 03/11, 1º filme, bcd18c51): "A plane vanished… In 1950, Northwest Flight 2501" saiu com um sedã dos anos 50 numa estrada de floresta; nenhum avião no filme.
  return ` ${MARCA_EPOCA_NO_PROMPT} ${quando}. Any person the shot describes wears ${p.roupa} (do not add people the shot does not mention); a car or carriage, only if the shot describes one, is ${p.veiculos} (do not add vehicles the shot does not mention; an aircraft, ship or train stays exactly what the shot says); props the shot describes are ${p.objetos}; absolutely no present-day smartphones, no present-day cars, no hoodies or modern streetwear, no LED screens.` // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** Objeto de hoje escrito pelo descritor numa história de época ("a man in a hoodie" em 1953): a troca determinística pelo equivalente da década, só no que é seguro. */ // KINEO-ELENCO-EPOCA-2710
export function trocarModernidades(prompt: string, epoca: Epoca): { prompt: string; trocas: string[] } { // KINEO-ELENCO-EPOCA-2710
  let out = String(prompt ?? '') // KINEO-ELENCO-EPOCA-2710
  const trocas: string[] = [] // KINEO-ELENCO-EPOCA-2710
  const d = epoca.decada // KINEO-ELENCO-EPOCA-2710
  const troca = (rotulo: string, re: RegExp, por: string, ate: number) => { if (d >= ate) return; re.lastIndex = 0; if (re.test(out)) { re.lastIndex = 0; out = out.replace(re, por); trocas.push(`${rotulo}→${por}`) } } // KINEO-ELENCO-EPOCA-2710
  troca('hoodie', /\b(?:a|an)\s+hoodie\b|\bhoodies?\b/gi, d >= 1900 ? `a ${rotuloDaDecada(d)} wool overcoat and hat` : 'a long wool coat and hat', 1990) // KINEO-ELENCO-EPOCA-2710
  troca('smartphone', /\b(?:smartphones?|cell\s*phones?|mobile\s*phones?|iphones?)\b/gi, d >= 1990 ? 'flip phone' : d >= 1930 ? 'rotary telephone' : 'candlestick telephone', 2010) // KINEO-ELENCO-EPOCA-2710
  troca('laptop', /\b(?:laptops?|tablets?)\b/gi, d >= 1990 ? 'bulky CRT computer' : 'typewriter', 1990) // KINEO-ELENCO-EPOCA-2710
  troca('sneakers', /\bsneakers\b/gi, 'leather shoes', 1980) // KINEO-ELENCO-EPOCA-2710
  troca('modern car', /\b(?:modern|contemporary)\s+(cars?|sedans?|trucks?|vehicles?)\b/gi, `${rotuloDaDecada(d)} $1`, 2010) // KINEO-ELENCO-EPOCA-2710
  troca('led', /\bled\s+(?:screens?|lights?|panels?)\b/gi, d >= 1930 ? 'incandescent lamps' : 'gas lamps', 2000) // KINEO-ELENCO-EPOCA-2710
  return { prompt: out, trocas } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** Acrescenta a época UMA vez ao prompt da cena, respeitando o teto da fal. Devolve o prompt e o que coube. */ // KINEO-ELENCO-EPOCA-2710
export function aplicarEpoca(prompt: string, epoca: Epoca): { prompt: string; aplicada: 'longa' | 'curta' | 'ja_tinha' | 'sem_espaco' } { // KINEO-ELENCO-EPOCA-2710
  const base = String(prompt ?? '').replace(/\s+$/, '') // KINEO-ELENCO-EPOCA-2710
  if (base.includes(MARCA_EPOCA_NO_PROMPT)) return { prompt: base, aplicada: 'ja_tinha' } // KINEO-ELENCO-EPOCA-2710
  const sep = /[.!?;]$/.test(base) ? '' : '.' // KINEO-ELENCO-EPOCA-2710 — o prompt costuma acabar em "subject framed…" sem ponto
  const longa = sep + sufixoDeEpoca(epoca, false, base) // KINEO-ELENCO-EPOCA-2710 · KINEO-LINHA-DE-EPOCA-1411 — a linha lê a cena
  if (base.length + longa.length <= ELENCO_EPOCA_TETO_PROMPT) return { prompt: `${base}${longa}`, aplicada: 'longa' } // KINEO-ELENCO-EPOCA-2710
  const curta = sep + sufixoDeEpoca(epoca, true, base) // KINEO-ELENCO-EPOCA-2710 · KINEO-LINHA-DE-EPOCA-1411
  if (base.length + curta.length <= ELENCO_EPOCA_TETO_PROMPT) return { prompt: `${base}${curta}`, aplicada: 'curta' } // KINEO-ELENCO-EPOCA-2710
  return { prompt: base, aplicada: 'sem_espaco' } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

// ═══ 2. ELENCO NOMEADO (lido do texto em inglês) ══════════════════════════════════════════════════════════════════ // KINEO-ELENCO-EPOCA-2710
export type TipoNomeado = 'humano' | 'animal' | 'criatura' // KINEO-ELENCO-EPOCA-2710
export interface PersonagemNomeado { // KINEO-ELENCO-EPOCA-2710
  /** Como a história o chama ("Amna", "Baba Noor", "James Turner") ou, sem nome, o papel ("the commuter"). */ // KINEO-ELENCO-EPOCA-2710
  nome: string // KINEO-ELENCO-EPOCA-2710
  nomeado: boolean // KINEO-ELENCO-EPOCA-2710
  tipo: TipoNomeado // KINEO-ELENCO-EPOCA-2710
  genero: 'man' | 'woman' | null // KINEO-ELENCO-EPOCA-2710
  /** Descrição curta e fixa em inglês, começa pelo nome. */ // KINEO-ELENCO-EPOCA-2710
  descricao: string // KINEO-ELENCO-EPOCA-2710
  protagonista: boolean // KINEO-ELENCO-EPOCA-2710
  ocorrencias: number // KINEO-ELENCO-EPOCA-2710
  /** Posições (0..1) das ocorrências no texto em inglês — a cena por posição quando a fala não casa o nome. */ // KINEO-ELENCO-EPOCA-2710
  posicoes: number[] // KINEO-ELENCO-EPOCA-2710
  possessivo?: { nucleo: string; objeto: string | null } // KINEO-ELENCO-MARCADOR-2910 — papel sem nome: somente a fala pode colocá-lo na cena.
} // KINEO-ELENCO-EPOCA-2710

const PESSOAS = 'boy|girl|man|woman|kid|child|baby|toddler|teen|teenager|student|commuter|passenger|traveler|traveller|worker|clerk|waiter|waitress|nurse|doctor|teacher|scientist|detective|explorer|astronaut|pirate|cowboy|monk|priest|keeper|stranger|hunter|climber|miner|engineer|chef|artist|painter|writer|singer|dancer|player|runner|driver|rider|nomad|shepherd|merchant|thief|widow|bride|groom|captain|soldier|knight|king|queen|prince|princess|farmer|fisherman|sailor|pilot|mother|father|grandmother|grandfather|grandpa|grandma|sister|brother|son|daughter|friend|neighbor|neighbour|villager|warrior|hero|heroine|librarian|guard|officer|lady|gentleman|guy|person|elder|uncle|aunt|wizard|witch|archaeologist|journalist|reporter|photographer|mechanic|baker|tailor|shopkeeper|cashier|banker|lawyer|judge|mayor|janitor|gardener|postman|mailman|firefighter|policeman|cop|sheriff|salesman|accountant|secretary|housewife|widower|orphan|prisoner|refugee|immigrant|survivor|witness|victim' // KINEO-ELENCO-EPOCA-2710
const ANIMAIS = 'bunny|rabbit|bear|fox|mouse|puppy|dog|kitten|cat|owl|turtle|tortoise|elephant|lion|zebra|giraffe|penguin|duck|duckling|frog|monkey|tiger|wolf|deer|whale|dolphin|bee|butterfly|horse|pony|pig|cow|sheep|lamb|goat|chicken|hen|rooster|parrot|eagle|hawk|squirrel|hedgehog|raccoon|panda|koala|otter|seal|crab|octopus|snake|lizard|hamster|donkey|camel|bird|fish|sparrow|crow|raven|swan|goose|bat|mole|beaver|bulldog|poodle|labrador' // KINEO-ELENCO-EPOCA-2710
const CRIATURAS = 'dinosaur|dino|dragon|robot|unicorn|monster|ghost|demon|alien|fairy|elf|dwarf|troll|goblin|zombie|vampire|werewolf|mermaid|giant|golem|genie|angel|yeti|gnome|t-rex|trex|raptor|phoenix|griffin|spirit|android|cyborg|creature|beast' // KINEO-ELENCO-EPOCA-2710
// KINEO-BICHO-COM-NOME-1411 [CEO 14/11, lote 2, caso F] — raças e filhotes que a lista de bichos não tinha ("collie mix" caía em gente). Só a frase com
// cópula da regra nova as lê (tipoDe); as outras regras deste arquivo seguem com ANIMAIS de sempre. 'off' = byte a byte o de antes.
export type ModoBichoComNome = 'off' | 'all'
export const BICHO_COM_NOME_1411: ModoBichoComNome = 'all'
export const bichoComNomeLigado = (modo: ModoBichoComNome = BICHO_COM_NOME_1411) => modo === 'all'
/** KINEO-BICHO-COM-NOME-1411 v2 — "<Nome> is a lone wolf": expressão de GENTE com nome de bicho. */
const IDIOMAS_DE_BICHO_1411 = new Set(['lone wolf', 'night owl', 'busy bee', 'social butterfly', 'early bird', 'dark horse', 'black sheep', 'party animal', 'lame duck', 'sitting duck', 'odd duck', 'guinea pig', 'cash cow', 'sacred cow', 'paper tiger', 'fat cat', 'cool cat', 'scaredy cat', 'top dog', 'lucky dog', 'big fish', 'cold fish', 'rare bird', 'eager beaver', 'queen bee', 'worker bee', 'night hawk', 'war horse', 'social animal', 'political animal', 'copy cat', 'fraidy cat', 'one-trick pony', 'trick pony', 'busy beaver', 'early riser', 'mother hen', 'mama bear', 'momma bear', 'papa bear', 'mother bear', 'teddy bear', 'snake oil'])
const RACAS_1411 = 'collie|terrier|retriever|beagle|husky|spaniel|dachshund|chihuahua|pug|corgi|rottweiler|greyhound|mutt|pup|kitty|tabby|foal|cub|stallion|mare|parakeet|cockatoo|ferret|ox' // KINEO-BICHO-COM-NOME-1411
/** KINEO-BICHO-COM-NOME-1411 v3 — a fronteira do 1º sintagma depois de "is a": ligação, possessivo, 2º artigo. */
const FRONTEIRA_DO_SINTAGMA_1411 = /^(?:with|who|whose|that|which|and|or|but|of|in|on|at|from|for|to|by|as|than|like|while|when|where|after|before|near|under|over|her|his|their|its|my|our|your|a|an|the|this|these|those|is|was|who's|named|called)$/iu
const MISTURA_1411 = /^(?:mix|mixed|cross|crossbreed)$/iu
/** "<Nome> is/was a(n) …": a espécie, se o NÚCLEO do 1º sintagma (a última palavra antes da 1ª fronteira) é bicho; senão null. Pura. */
export function nucleoDoBichoDaCopula(nome: string, frases: string): string | null {
  const m = new RegExp(String.raw`(?<![\p{L}\p{N}])${escapaRe(nome)}\s+(?:is|was)\s+(?:a|an)\s+([^.!?;:\n]{1,120})`, 'iu').exec(String(frases ?? ''))
  if (!m) return null
  const bicho = new RegExp(`^(?:${CRIATURAS}|${ANIMAIS}|${RACAS_1411})s?$`, 'iu')
  const palavras: string[] = []
  for (const bruto of m[1].trim().split(/\s+/u)) {
    const w = bruto.replace(/^[("“'‘]+|[)"”'’,]+$/gu, '').toLowerCase()
    if (!w || FRONTEIRA_DO_SINTAGMA_1411.test(w)) break
    if (/^[\p{L}-]{3,}ing$/u.test(w) && !bicho.test(w)) break // verbo em -ing ("riding", "walking", "holding"); "duckling" é bicho
    palavras.push(w)
    if (/[,)"”]$/u.test(bruto) || palavras.length >= 7) break // a vírgula fecha o sintagma
  }
  let i = palavras.length - 1
  if (i > 0 && MISTURA_1411.test(palavras[i])) i-- // "collie mix" → collie
  const nucleo = palavras[i]
  if (!nucleo || !bicho.test(nucleo)) return null
  if (i > 0 && IDIOMAS_DE_BICHO_1411.has(`${palavras[i - 1]} ${nucleo}`)) return null // "a lone wolf", "a mama bear"
  return nucleo.replace(/s$/u, (s) => (bicho.test(nucleo.slice(0, -1)) ? '' : s))
}
/** Coisas que viram personagem em conto infantil: "Geli, a geleia roxa", "a little cloud named Nuvo". */ // KINEO-ELENCO-EPOCA-2710
const SERES_OBJETO = 'jelly|gelatin|gelatine|jello|blob|slime|cloud|star|snowman|snowflake|doll|puppet|teapot|cookie|cupcake|pumpkin|balloon|pencil|crayon|sock|leaf|raindrop|candle|lantern|kite|seed|acorn|pebble|rock|stone|teddy|toy|car|train|truck|boat|plane|rocket|robot|lamp|book|clock|umbrella|flower|tree|mushroom|carrot|potato|apple|banana|egg|moon|sun|wave|bubble' // KINEO-ELENCO-EPOCA-2710
const SER_RE = new RegExp(`\\b(${PESSOAS}|${ANIMAIS}|${CRIATURAS}|${SERES_OBJETO})s?\\b`, 'i') // KINEO-ELENCO-EPOCA-2710
const PESSOA_RE = new RegExp(`\\b(?:${PESSOAS})s?\\b`, 'i') // KINEO-ELENCO-EPOCA-2710
const ANIMAL_RE = new RegExp(`\\b(?:${ANIMAIS})s?\\b`, 'i') // KINEO-ELENCO-EPOCA-2710
const CRIATURA_RE = new RegExp(`\\b(?:${CRIATURAS})s?\\b`, 'i') // KINEO-ELENCO-EPOCA-2710
const CORES = 'red|blue|green|yellow|purple|violet|orange|pink|brown|black|white|gray|grey|golden|gold|silver|teal|turquoise|lilac|crimson|scarlet|indigo|magenta|beige|cream' // KINEO-ELENCO-EPOCA-2710
const QUALI = String.raw`(?:[\p{Ll}][\p{Ll}-]*\s+){0,3}` // KINEO-ELENCO-EPOCA-2710 — até 3 adjetivos minúsculos
/** Título/parentesco colado ao nome = pessoa, mesmo com uma só ocorrência ("Baba Noor", "Mr. Turner", "Seu Zé", "Dona Maria"). */ // KINEO-ELENCO-EPOCA-2710
const TITULOS = 'baba|dada|dadi|nana|nani|amma|abba|ammi|chacha|chachi|mama|mami|mamu|khala|phupho|bua|uncle|aunt|auntie|aunty|grandpa|grandma|grandfather|grandmother|granny|grandad|mr|mrs|ms|miss|dr|doctor|professor|prof|captain|sir|madam|madame|monsieur|mademoiselle|lady|lord|king|queen|prince|princess|saint|st|father|mother|brother|sister|detective|officer|sergeant|general|colonel|major|senhor|senhora|seu|dona|dom|don|doña|tio|tia|tío|tía|vovô|vovó|vô|vó|señor|señora|frau|herr|oma|opa|onkel|tante|domnul|doamna|nenea|tanti|bunicul|bunica|mos|moș|baba|nonno|nonna|zio|zia|signor|signora|papa|mama|mamãe|papai|mamá|papá|old|little|young|master|mistress|nurse|teacher|judge|mayor|sheriff|chief|reverend|rabbi|imam|sheikh|sultan|emir|raja|rani|maharaja|pandit|guru|swami|sensei|bhai|didi|bibi|begum|sahib|sahiba|ji' // KINEO-ELENCO-EPOCA-2710
const TITULO_RE = new RegExp(`^(?:${TITULOS})\\.?$`, 'i') // KINEO-ELENCO-EPOCA-2710
const FEM_TITULO_RE = /^(?:dadi|nani|amma|ammi|chachi|mami|khala|phupho|bua|aunt|auntie|aunty|grandma|grandmother|granny|mrs|ms|miss|madam|madame|mademoiselle|lady|queen|princess|mother|sister|senhora|dona|doña|tia|tía|vovó|vó|señora|frau|oma|tante|doamna|tanti|bunica|nonna|zia|signora|mama|mamãe|mamá|mistress|nurse|rani|didi|bibi|begum|sahiba)\.?$/i // KINEO-ELENCO-EPOCA-2710
const MASC_TITULO_RE = /^(?:baba|dada|nana|abba|chacha|mamu|uncle|grandpa|grandfather|grandad|mr|sir|monsieur|lord|king|prince|father|brother|senhor|seu|dom|don|tio|tío|vovô|vô|señor|herr|opa|onkel|domnul|nenea|bunicul|mos|moș|nonno|zio|signor|papa|papai|papá|master|rabbi|imam|sheikh|sultan|emir|raja|maharaja|pandit|guru|swami|bhai|sahib)\.?$/i // KINEO-ELENCO-EPOCA-2710
const VELHO_TITULO_RE = /^(?:baba|dada|dadi|nana|nani|grandpa|grandma|grandfather|grandmother|granny|grandad|vovô|vovó|vô|vó|oma|opa|bunicul|bunica|mos|moș|nonno|nonna|old)\.?$/i // KINEO-ELENCO-EPOCA-2710
const PARTICULAS = new Set(['de', 'da', 'do', 'dos', 'das', 'del', 'della', 'di', 'von', 'van', 'der', 'den', 'la', 'le', 'el', 'al', 'bin', 'ibn', 'ul', 'ur', 'y', 'e']) // KINEO-ELENCO-EPOCA-2710
/** Nome composto de LUGAR ("Mount Everest", "New York", "Times Square", "Hudson River"): nunca vira personagem, mesmo como sujeito de verbo. */ // KINEO-ELENCO-EPOCA-2710
const GEO_PREFIXO_RE = /^(?:Mount|Mt\.?|Lake|River|New|San|Santa|Santo|São|Sao|Saint|St\.?|Los|Las|Port|Porto|Fort|Cape|North|South|East|West|Upper|Lower|Great|Grand|Lower|Old|Royal|National|Central|Union|Grand|Hong|Buenos|Rio|Kuala|Addis|Dar|Abu|Tel|Las|Le|La)$/i // KINEO-ELENCO-EPOCA-2710
const MODELO_ANTES_RE = /(?:(?<![\p{L}\p{N}])\p{Lu}{1,3}-?\d{1,4}\p{Lu}?|\b(?:Boeing|Airbus|Douglas|Lockheed|Cessna|Antonov|Tupolev|Ilyushin|Sikorsky|Junkers|Messerschmitt|Zeppelin|USS|HMS|RMS|HMAS|SS|MV|MS))\s+$/u // KINEO-ELENCO-AVIAO-LUGAR-0111 — "C-54 ", "B-29 ", "Boeing ", "USS "
const PAISAGEM_DEPOIS_RE = /^(?:wilderness|wilds|backcountry|outback|mountains?|peaks?|highlands|lowlands|desert|dunes|forest|forests|jungle|rainforest|valley|canyon|plains?|plateau|tundra|steppe|coast|coastline|shore|sea|ocean|bay|gulf|strait|lake|river|delta|basin|glacier|icefield|ice\s+sheet|islands?|archipelago|territory|territories|region|province|countryside|frontier|airspace|waters)\b/i // KINEO-ELENCO-AVIAO-LUGAR-0111
const GEO_SUFIXO_RE =/^(?:Building|Skyscraper|Monument|Statue|Memorial|City|Island|Islands|Valley|Canyon|Desert|Mountain|Mountains|Bay|Beach|Park|Street|Avenue|Road|Bridge|Tower|Castle|Palace|Temple|Station|Airport|University|Hospital|Company|Corporation|Inc|Ltd|Empire|Kingdom|Republic|Ocean|Sea|Falls|Forest|Jungle|Plains|Square|Market|Bazaar|Museum|Church|Cathedral|Mosque|Hotel|Theater|Theatre|Stadium|Arena|Zoo|Garden|Gardens|Harbor|Harbour|Lane|Boulevard|Canal|Dam|Mine|Mines|Plant|Factory|Prison|School|College|Bank|Hall|Manor|Farm|Ranch|Village|Town|County|State|Province|Coast|Peninsula|Strait|Gulf|Lagoon|Glacier|Volcano|Crater|Reef|Cave|Caves|Trail|Highway|Route|Railway|Express|Mall|Center|Centre|Base|Camp|Field|Fields|Lake|River|Hill|Hills|Rock|Point|Pass|Peak|Summit|Ridge|Cliff|Cliffs|Shore|Creek|Spring|Springs|Woods|Heights|Grove|Meadow|Marsh|Swamp|Triangle|Line|Wall|Gate|Tunnel|Port|Pier|Dock|Docks|Wharf|Lighthouse|Fortress|Citadel|Abbey|Monastery|Shrine|Pyramid|Pyramids|Ruins|Tomb|Library|Archive|Archives|Institute|Academy|Agency|Bureau|Department|Ministry|Council|Court|Parliament|Senate|Congress|Army|Navy|Guard|Police|Times|Post|Herald|Tribune|News|Gazette|Journal|Review|Press)$/i // KINEO-ELENCO-EPOCA-2710
/** Palavras com maiúscula que não são nome de personagem (inglês + o que a tradução traz: países, gentílicos, meses, marcas, abstratos que abrem frase). */ // KINEO-ELENCO-EPOCA-2710
const NAO_NOME = new Set(('the|a|an|it|its|he|she|they|we|you|i|his|her|their|our|this|that|these|those|there|here|when|then|but|and|or|so|if|as|at|in|on|of|to|for|with|from|by|one|two|three|first|next|last|now|today|tonight|tomorrow|yesterday|midnight|noon|morning|night|day|suddenly|instead|everyone|everybody|nobody|someone|something|nothing|oh|wow|hey|yes|no|okay|ok|wait|look|good|bad|hook|micro|reward|escalation|payoff|rhythm|pexels|scene|cut|intro|outro|cta|voiceover|narrator|narration|caption|title|style|camera|visual|topic|idea|script|prompt|resolution|duration|language|engine|format|aspect|note|notes|instructions|instruction|tone|mood|voice|music|subtitle|subtitles|hashtags|description|output|input|config|settings|your|yours|mine|ours|theirs|us|them|him|me|my|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|just|only|what|why|how|where|who|whom|whose|which|while|after|before|because|once|until|every|each|all|some|most|many|more|less|little|big|new|old|meanwhile|however|later|inside|outside|finally|sometimes|somewhere|nowhere|everywhere|perhaps|maybe|almost|never|always|still|even|soon|ever|since|though|although|again|back|also|yet|thus|hence|indeed|rain|snow|wind|fire|water|time|life|death|money|people|nature|history|science|love|fear|hope|silence|darkness|dawn|dusk|sunlight|moonlight|thunder|lightning|smoke|ice|gold|silver|blood|war|peace|music|light|power|fortune|luck|truth|justice|freedom|hunger|sleep|dreams|dream|memory|winter|summer|spring|autumn|fall|evening|world|earth|moon|sun|mars|sky|sea|ocean|river|mountain|forest|city|town|village|home|house|school|church|temple|mosque|station|train|car|road|street|internet|youtube|tiktok|instagram|facebook|twitter|google|apple|netflix|amazon|microsoft|chatgpt|ai|america|american|americans|europe|european|africa|african|asia|asian|china|chinese|india|indian|japan|japanese|brazil|brazilian|france|french|england|english|britain|british|germany|german|russia|russian|spain|spanish|italy|italian|mexico|mexican|pakistan|pakistani|korea|korean|romania|romanian|portugal|portuguese|turkey|turkish|egypt|egyptian|greece|greek|arab|arabic|urdu|hindi|latin|london|paris|rome|tokyo|york|god|allah|heaven|hell|christmas|halloween|easter|ramadan|eid|diwali|nasa|fbi|cia|un|usa|uk|us|tv|dna|gps|led|wifi|ceo|cnn|bbc|mcdonald|coca|cola|nike|ford|toyota|tesla|iphone|android').split('|')) // KINEO-ELENCO-EPOCA-2710
// KINEO-JUIZ-REFAZ-2810 — preposição/advérbio que abre a frase e virava "nome": Gênesis 28/10 (dc4ac291) "Among the stars, Lucifer, the brightest angel, fell" deu "Among, a teal star" no elenco (o "the stars" casou o aposto "Mishu the dragon") e o mascote verde entrou na cena do cosmos. Lista fixa, só palavras que nunca são nome de gente.
for (const w of 'among|amongst|between|beyond|beneath|below|above|across|through|throughout|during|despite|without|within|under|underneath|over|into|onto|upon|toward|towards|against|along|around|behind|beside|besides|inside|outside|until|unless|whether|either|neither|nor|except|unlike|near|past|since|per|via|versus|amid|amidst|deep|far|high|legend|legends|story|stories|chapter|episode|beginning|imagine|picture|listen|remember|welcome|meet|enter|introducing|watch|discover|year|years|century|centuries|decade|decades|ago|million|billion|thousand|hundred|according|actually|apparently|basically|honestly|somehow|elsewhere|anywhere|whenever|wherever|whoever|whatever|whichever|otherwise|therefore|moreover|furthermore|nevertheless|nonetheless|consequently|eventually|ultimately|immediately|slowly|quickly|quietly|silently|gently|carefully|sadly|happily|luckily|unfortunately|fortunately|surprisingly|strangely|behold|alas|verily|wherein|whereupon|hence'.split('|')) NAO_NOME.add(w) // KINEO-JUIZ-REFAZ-2810
/** Coisa que só vira personagem em conto infantil (estrela, nuvem, pedra…): fora dele é cenário, nunca "named character". Geleia/blob ficam de fora (só existem como personagem). */ // KINEO-JUIZ-REFAZ-2810
const COISA_DE_CENARIO_RE = /^(?:star|cloud|moon|sun|wave|bubble|rock|stone|pebble|leaf|raindrop|snowflake|seed|acorn|flower|tree|mushroom|egg|apple|banana|carrot|potato|candle|lantern|kite|balloon|car|train|truck|boat|plane|rocket|lamp|book|clock|umbrella|pencil|crayon|sock|teapot|cookie|cupcake|pumpkin|doll|puppet|teddy|toy|snowman)s?$/i // KINEO-JUIZ-REFAZ-2810
const VERBO_RE = /^(?:is|was|are|were|has|had|does|did|can|could|will|would|says|said|took|ran|sat|saw|went|got|felt|came|heard|opened|stood|looked|stares?|rolls?|smiles?|cries|screams?|laughs?|turns?|walks?|runs?|finds?|found|knows|knew|wants|loves|hates|lives|lived|sees|hears|thinks|thought|feels|holds|held|takes|gives|gave|makes|made|asks|asked|answers|whispers|shouts|jumps|flies|flew|swims|hides|hid|waits|sleeps|wakes|woke|vanished|disappeared|died|left|met|fell|began|kept|put|set|cut|let|read|hit|lost|won|wore|drove|rode|ate|drank|sang|told|spoke|wrote|caught|bought|brought|taught|fought|sought|built|sent|spent|lent|meant|stole|chose|broke|froze|hung|swung|flung|struck|shook|shone|grew|threw|knelt|slept|wept|crept|bent|lit|slid|bled|fled|sped|leapt|dreamt|[a-z]{3,}(?:ed|s))\b/ // KINEO-ELENCO-EPOCA-2710
const LUGAR_ANTES_RE = /\b(?:in|at|from|near|into|across|through|toward|towards|around|outside|inside|within|via|along|beyond|beneath|under|above|behind|over)\s+(?:the\s+|a\s+|an\s+)?$/i // KINEO-ELENCO-EPOCA-2710
const NOMEADO_ANTES_RE = /\b(?:named|called|known\s+as|nicknamed|chamad[oa]|llamad[oa]|nombrad[oa]|appelé[e]?|chiamat[oa]|numit[ăa]?)\s+$/i // KINEO-ELENCO-EPOCA-2710
const PALAVRA_NOME = String.raw`\p{Lu}[\p{Ll}'’]{1,}(?:-\p{Lu}?[\p{Ll}]+)?` // KINEO-ELENCO-EPOCA-2710
// KINEO-NOME-NAO-CRUZA-PONTO-1111 [CEO 11/11, vigia do filme do Leo, o único pagante do dia] — o prefixo "Dr. "/"St. " aceitava QUALQUER palavra de até 4 letras
// com ponto: "…said Leo. Playing was so much fun" virou o personagem "Leo. Playing", com OUTRA cara (menino de 9 anos, cabelo preto, suéter roxo), que entrou como
// "Named character in this shot" nas cenas 1 e 5 e trocou o Leo no fim. Agora o prefixo é só título de verdade ou inicial ("J. ").
const TITULO_COM_PONTO_1111 = String.raw`(?:\p{Lu}|Dr|Mr|Mrs|Ms|Mx|St|Sr|Jr|Prof|Gen|Col|Capt|Cpt|Lt|Sgt|Rev|Fr|Mme|Mlle|Sra|Srta)\. `
const NOME_RUN_RE = new RegExp(String.raw`(?<![\p{L}\p{N}'’])((?:${TITULO_COM_PONTO_1111})?${PALAVRA_NOME}(?:(?: (?:${[...PARTICULAS].join('|')}))? ${PALAVRA_NOME}){0,2})(?![\p{L}\p{N}])`, 'gu') // KINEO-ELENCO-EPOCA-2710

const limpa = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim() // KINEO-ELENCO-EPOCA-2710
for (const palavra of PALAVRAS_DE_SECAO) NAO_NOME.add(palavra) // KINEO-ELENCO-MARCADOR-2910 — inclui rótulos soltos, em qualquer caixa.
for (const palavra of GRUPOS_NAO_NOME) NAO_NOME.add(palavra) // KINEO-CITADO-NAO-AGE-0311 — "Investigators appealed": grupo que abre frase não é "Investigators, a woman with a ponytail"
for (const palavra of PALAVRAS_NUNCA_NOME) NAO_NOME.add(palavra) // KINEO-SO-GENTE-NA-FICHA-0411 — "Moral:", "Essential:", "Lituya Bay acted", "Empire State Building stands"
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // KINEO-ELENCO-EPOCA-2710
const normaliza = (s: string) => s.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '') // KINEO-ELENCO-EPOCA-2710
function hash(texto: string): number { let h = 0x811c9dc5; for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 } return h >>> 0 } // KINEO-ELENCO-EPOCA-2710 — FNV-1a, como elencoDaHistoria
function escolhe(lista: readonly string[], semente: number, usados: Set<string>): string { for (let i = 0; i < lista.length; i++) { const op = lista[(semente + i) % lista.length]; if (!usados.has(op)) { usados.add(op); return op } } return lista[semente % lista.length] } // KINEO-ELENCO-EPOCA-2710
/** KINEO-PROTAGONISTA-SEEDANCE-0111 — título/tratamento/adjetivo que antecede um nome e não o identifica ("Captain", "Old", "Dr", "Tia"). */
const TITULOS_DO_NOME = new Set(['the', 'a', 'an', 'captain', 'capt', 'old', 'young', 'little', 'big', 'mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'sir', 'lady', 'lord', 'king', 'queen', 'prince', 'princess', 'uncle', 'aunt', 'auntie', 'grandma', 'grandpa', 'granny', 'professor', 'prof', 'detective', 'officer', 'sergeant', 'sgt', 'general', 'colonel', 'major', 'lieutenant', 'agent', 'saint', 'st', 'father', 'mother', 'brother', 'sister', 'baby', 'tio', 'tia', 'vovo', 'vo', 'dona', 'seu', 'senhor', 'senhora', 'sr', 'sra', 'don', 'capitao', 'capitan', 'el', 'la', 'o']) // KINEO-PROTAGONISTA-SEEDANCE-0111
/**
 * KINEO-PROTAGONISTA-SEEDANCE-0111 — o mesmo personagem por nome. Revisão 01/11 (rodada 6): era "alguma palavra em comum" — "Emma Collins" e
 * "Jack Collins" (sobrenome) viravam a mesma pessoa e o Jack ausente entrava em cena como protagonista; "Captain Ahab" e "Captain Nemo"
 * (título) também. Agora, sem os títulos: o nome inteiro igual; ou um lado de uma palavra só que é o PRIMEIRO nome do outro ("Roland" =
 * "Roland Pernicus Oznard"; "Ahab" = "Captain Ahab") ou o sobrenome quando esse lado não tem primeiro nome ("Collins" = "Emma Collins");
 * dois nomes completos só com o primeiro nome igual E o último igual ("Roland Oznard" = "Roland Pernicus Oznard"; "Emma Collins" ≠ "Jack Collins").
 */
export function mesmoPersonagem(a: string, b: string): boolean {
  const ws = (s: string) => normaliza(String(s ?? '')).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const sem = (xs: string[]) => { const r = xs.filter((w) => !TITULOS_DO_NOME.has(w)); return r.length > 0 ? r : xs }
  const A0 = ws(a), B0 = ws(b)
  if (A0.length === 0 || B0.length === 0) return false
  const A = sem(A0), B = sem(B0)
  if (A.join(' ') === B.join(' ')) return true
  if (A.length === 1 && B.length === 1) return false
  if (A.length === 1 || B.length === 1) { const [um, varios] = A.length === 1 ? [A[0], B] : [B[0], A]; return um === varios[0] || um === varios[varios.length - 1] }
  return A[0] === B[0] && A[A.length - 1] === B[B.length - 1]
}
/** A palavra inteira no texto (Unicode, sem acento, sem caixa). */ // KINEO-ELENCO-EPOCA-2710
export function citaPalavra(texto: string, palavra: string): boolean { // KINEO-ELENCO-EPOCA-2710
  const p = normaliza(limpa(palavra)) // KINEO-ELENCO-EPOCA-2710
  if (!p) return false // KINEO-ELENCO-EPOCA-2710
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapaRe(p)}(?![\\p{L}\\p{N}])`, 'iu').test(normaliza(String(texto ?? ''))) // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

interface Candidato { nome: string; atua: number; forte: number; lugar: number; meio: number; total: number; posicoes: number[]; primeira: number; titulos: string[]; aposto: string | null } // KINEO-ELENCO-EPOCA-2710

/** Separa o texto em frases (para pronomes e janelas). */ // KINEO-ELENCO-EPOCA-2710
const frasesCom = (texto: string, nome: string): string[] => { // KINEO-ELENCO-EPOCA-2710 — a frase que cita o nome + a seguinte ("James Turner vanished. His car…": o pronome vem depois)
  const fs = texto.split(/(?<=[.!?…])\s+|\n+/) // KINEO-ELENCO-EPOCA-2710
  const chave = nome.split(' ').filter((w) => !TITULO_RE.test(w) && !PARTICULAS.has(w.toLowerCase())).pop() ?? nome // KINEO-ELENCO-EPOCA-2710
  return fs.flatMap((f, i) => (citaPalavra(f, chave) ? [`${f} ${fs[i + 1] ?? ''}`] : [])) // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

function candidatos(texto: string): Candidato[] { // KINEO-ELENCO-EPOCA-2710
  const mapa = new Map<string, Candidato>() // KINEO-ELENCO-EPOCA-2710
  const n = Math.max(1, texto.length) // KINEO-ELENCO-EPOCA-2710
  for (const m of texto.matchAll(NOME_RUN_RE)) { // KINEO-ELENCO-EPOCA-2710
    let run = m[1] // KINEO-ELENCO-EPOCA-2710
    let pos = m.index ?? 0 // KINEO-ELENCO-EPOCA-2710
    // "With Baba Noor", "Then Amna": a palavra de início de frase que não é nome sai do bloco (e "Amna The" perde a cauda) // KINEO-ELENCO-EPOCA-2710
    for (;;) { const w = run.split(' ')[0]; if (run.includes(' ') && !TITULO_RE.test(w) && NAO_NOME.has(normaliza(w))) { pos += w.length + 1; run = run.slice(w.length + 1) } else break } // KINEO-ELENCO-EPOCA-2710
    for (;;) { const ws = run.split(' '); const w = ws[ws.length - 1]; if (ws.length > 1 && !TITULO_RE.test(w) && NAO_NOME.has(normaliza(w.replace(/['’]s$/, '')))) run = ws.slice(0, -1).join(' '); else break } // KINEO-ELENCO-EPOCA-2710
    const palavras = run.split(' ') // KINEO-ELENCO-EPOCA-2710
    const titulos = palavras.filter((w) => TITULO_RE.test(w)) // KINEO-ELENCO-EPOCA-2710
    const proprias = palavras.filter((w) => !TITULO_RE.test(w) && !PARTICULAS.has(w.toLowerCase())) // KINEO-ELENCO-EPOCA-2710
    if (proprias.length === 0 || proprias.every((w) => NAO_NOME.has(normaliza(w.replace(/['’]s$/, ''))))) continue // KINEO-ELENCO-EPOCA-2710
    if (proprias.length === 1 && titulos.length === 0 && NAO_NOME.has(normaliza(proprias[0].replace(/['’]s$/, '')))) continue // KINEO-ELENCO-EPOCA-2710
    const nome = palavras.filter((w) => !(titulos.length > 0 && /^(?:old|little|young)$/i.test(w))).join(' ').replace(/['’]s$/, '') // KINEO-ELENCO-EPOCA-2710 — "old Baba Noor" → "Baba Noor"; "Amna's" → "Amna"
    const before = texto.slice(Math.max(0, pos - 80), pos) // KINEO-ELENCO-EPOCA-2710
    const after = texto.slice(pos + run.length, pos + run.length + 80) // KINEO-ELENCO-EPOCA-2710
    const inicioDeFrase = /(?:^|[.!?…]\s*|["“]\s*|\n\s*)$/.test(before) // KINEO-ELENCO-EPOCA-2710
    const depois = after.replace(/^\s+/, '') // KINEO-ELENCO-EPOCA-2710
    const possessivo = /^['’]s\b/.test(depois) || /['’]s$/.test(run) // KINEO-ELENCO-EPOCA-2710
    const fala = /^:\s*["“'‘]?\p{L}/u.test(depois) // KINEO-ELENCO-EPOCA-2710 — "Dino: …" é fala; "Resolution: 1080" é configuração
    const geo = GEO_PREFIXO_RE.test(proprias[0]) || GEO_SUFIXO_RE.test(proprias[proprias.length - 1]) // KINEO-ELENCO-EPOCA-2710 — "Mount Everest claims lives" não é gente
    if (geo) continue // KINEO-ELENCO-EPOCA-2710 — lugar composto nunca entra no mapa (nem absorve "Berlin" solto)
    // KINEO-ELENCO-AVIAO-LUGAR-0111 — revisor 01/11 (1º filme, pagou depois): "a C-54 Skymaster disappeared over the Yukon wilderness"
    // virou 2 homens de terno ("Skymaster" e "Yukon") e o avião nunca apareceu. Nome colado a um modelo/fabricante de veículo
    // ("C-54 Skymaster", "Boeing Stratocruiser", "USS Thresher") é a MÁQUINA; nome seguido de paisagem comum ("Yukon wilderness") é LUGAR.
    if (MODELO_ANTES_RE.test(before) || PAISAGEM_DEPOIS_RE.test(depois)) continue // KINEO-ELENCO-AVIAO-LUGAR-0111
    const depoisDaCoordenacao = depois.replace(/^(?:and|&|e|y|et|und|și|si)\s+(?:\p{Lu}[\p{Ll}'’]+\s+){1,3}/u, '') // KINEO-ELENCO-EPOCA-2710 — "Franz Ferdinand and Sophie drove": o verbo vale para os dois
    const verbo = (VERBO_RE.test(depois.replace(/^['’]s\s+/, '')) || (depoisDaCoordenacao !== depois && VERBO_RE.test(depoisDaCoordenacao))) && !new RegExp(`^(?:${PESSOAS}|${ANIMAIS}|${CRIATURAS}|${SERES_OBJETO}|city|town|village|street|river|island|empire|kingdom|temple|station)s?\\b`, 'i').test(depois) // KINEO-ELENCO-EPOCA-2710 — "Paris streets" não é verbo
    const apostoDepois = new RegExp(String.raw`^,\s*(?:a|an|the|our|his|her|their|my)\s+(${QUALI})(${SER_RE.source.slice(3, -5)})s?\b`, 'iu').exec(depois) // KINEO-ELENCO-EPOCA-2710 — "Mishu, the little dragon"
    const apostoAntes = new RegExp(String.raw`(?:a|an|the|our|his|her|their|my)\s+(${QUALI})(${SER_RE.source.slice(3, -5)})s?\s+(?:named\s+|called\s+)?$`, 'iu').exec(before) // KINEO-ELENCO-EPOCA-2710 — "the little dragon Mishu", "a girl named Amna"
    const apostoThe = new RegExp(String.raw`^the\s+(${QUALI})(${SER_RE.source.slice(3, -5)})\b`, 'iu').exec(depois) // KINEO-ELENCO-EPOCA-2710 — "Mishu the dragon" · KINEO-JUIZ-REFAZ-2810 — só no SINGULAR (era `s?`): "Among the stars" não é "Among, a estrela"
    const aposto = apostoDepois ?? apostoAntes ?? apostoThe // KINEO-ELENCO-EPOCA-2710
    const nomeado = NOMEADO_ANTES_RE.test(before) // KINEO-ELENCO-EPOCA-2710
    const lugar = (LUGAR_ANTES_RE.test(before) && !possessivo && !verbo) || geo // KINEO-ELENCO-EPOCA-2710
    const forte = !geo && (titulos.length > 0 || !!aposto || nomeado || fala) // KINEO-ELENCO-EPOCA-2710
    const atua = !geo && (forte || verbo || possessivo) // KINEO-ELENCO-EPOCA-2710
    const chave = normaliza(nome) // KINEO-ELENCO-EPOCA-2710
    const c = mapa.get(chave) ?? { nome, atua: 0, forte: 0, lugar: 0, meio: 0, total: 0, posicoes: [], primeira: pos, titulos: [], aposto: null } // KINEO-ELENCO-EPOCA-2710
    c.total += 1; c.posicoes.push(pos / n) // KINEO-ELENCO-EPOCA-2710
    if (atua) c.atua += 1 // KINEO-ELENCO-EPOCA-2710
    if (forte) c.forte += 1 // KINEO-ELENCO-EPOCA-2710
    if (lugar) c.lugar += 1 // KINEO-ELENCO-EPOCA-2710
    if (!inicioDeFrase || (proprias.length >= 2 && verbo)) c.meio += 1 // KINEO-ELENCO-EPOCA-2710 — "Franz Ferdinand and Sophie drove": nome composto que age vale mesmo abrindo a frase
    if (titulos.length) c.titulos = titulos // KINEO-ELENCO-EPOCA-2710
    if (aposto && !c.aposto) c.aposto = `${aposto[1] ?? ''}${aposto[2]}`.trim() // KINEO-ELENCO-EPOCA-2710
    mapa.set(chave, c) // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  // nome composto absorve o simples ("James Turner" + "Turner"): ocorrências somam no composto // KINEO-ELENCO-EPOCA-2710
  const lista = [...mapa.values()] // KINEO-ELENCO-EPOCA-2710
  for (const c of lista) { // KINEO-ELENCO-EPOCA-2710
    if (c.nome.includes(' ')) continue // KINEO-ELENCO-EPOCA-2710
    const dono = lista.find((d) => d !== c && d.nome.includes(' ') && d.nome.split(' ').some((w) => normaliza(w) === normaliza(c.nome))) // KINEO-ELENCO-EPOCA-2710
    if (dono) { dono.total += c.total; dono.atua += c.atua; dono.meio += c.meio; dono.posicoes.push(...c.posicoes); dono.primeira = Math.min(dono.primeira, c.primeira); mapa.delete(normaliza(c.nome)) } // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  return [...mapa.values()].filter((c) => c.atua >= 1 && c.atua >= c.lugar && (c.meio >= 1 || c.forte >= 1 || c.atua >= 2)) // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

const CABELO = ['short dark hair', 'long dark braided hair', 'curly black hair', 'straight sandy-blond hair', 'wavy chestnut hair', 'short reddish hair', 'neatly combed brown hair'] // KINEO-ELENCO-EPOCA-2710
const CABELO_FEMININO = ['long dark braided hair', 'long straight black hair in a ponytail', 'curly black hair tied with a ribbon', 'long wavy chestnut hair', 'shoulder-length dark hair with a hair clip', 'long sandy-blond hair in two braids'] // KINEO-ELENCO-EPOCA-2710 — 28/10
const ROSTO = ['round face and big expressive eyes', 'narrow face and sharp eyes', 'freckles and a small nose', 'thick eyebrows and a warm smile', 'high cheekbones and dark eyes', 'a square jaw and tired eyes'] // KINEO-ELENCO-EPOCA-2710
const ROUPA_CRIANCA = ['a red tunic and blue trousers', 'a yellow dress with a small embroidered collar', 'a green striped shirt and khaki shorts', 'a blue jacket over a white shirt', 'a purple sweater and grey trousers'] // KINEO-ELENCO-EPOCA-2710
const ROUPA_ADULTO = ['a dark blue jacket over a grey shirt', 'a brown coat and dark trousers', 'a white shirt with rolled sleeves and dark trousers', 'an olive jacket and plain trousers', 'a grey wool coat and a dark scarf'] // KINEO-ELENCO-EPOCA-2710
const ROUPA_VELHO = ['a long loose cream tunic and a woven shawl', 'a brown cardigan over a white shirt', 'a grey waistcoat and a wool cap', 'a long dark coat and a flat cap'] // KINEO-ELENCO-EPOCA-2710
export const roupasDaCena3112 = { adulto: ROUPA_ADULTO, crianca: ROUPA_CRIANCA, velho: ROUPA_VELHO } as const
const CORES_SER = ['bright green', 'sky blue', 'warm orange', 'soft purple', 'sunny yellow', 'teal'] // KINEO-ELENCO-EPOCA-2710

function generoDe(texto: string): 'man' | 'woman' | null { // KINEO-ELENCO-EPOCA-2710
  const f = (texto.match(/\b(?:she|her|hers|herself|girl|woman|sister|daughter|mother|queen|princess|lady|aunt|grandmother|grandma|wife|widow|bride)\b/gi) ?? []).length // KINEO-ELENCO-EPOCA-2710
  const m = (texto.match(/\b(?:he|him|his|himself|boy|man|brother|son|father|king|prince|uncle|grandfather|grandpa|husband|widower|groom)\b/gi) ?? []).length // KINEO-ELENCO-EPOCA-2710
  return f > m ? 'woman' : m > f ? 'man' : null // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

// KINEO-ELENCO-EPOCA-2710 — 28/10: o PRIMEIRO NOME comum diz o gênero quando o papel não diz. Caso real (render de 28/10): a menina urdu
// KINEO-ELENCO-EPOCA-2710 — "Amna" (آمنہ) saiu com cara de menino — o gênero só vinha de pronome, e a tradução urdu→inglês não tinha
// KINEO-ELENCO-EPOCA-2710 — nenhum ("Amna found a magical star…"); quando tinha, era o "he" do Baba Noor na mesma frase. Tabela fixa
// KINEO-ELENCO-EPOCA-2710 — (determinística, sem rede), só nomes INEQUÍVOCOS — unissex (Alex, Noor, Ji-woo, Kim…) fica fora e cai nos pronomes.
// KINEO-ELENCO-EPOCA-2710 — Ordem em descrever(): título (Dadi, Baba) → papel ("a girl") → NOME → pronomes das frases do nome.
const NOMES_FEMININOS = new Set([ // KINEO-ELENCO-EPOCA-2710
  'amna', 'aamna', 'amina', 'aminah', 'aisha', 'ayesha', 'aysha', 'aishah', 'fatima', 'fatimah', 'fatma', 'maryam', 'mariam', 'zara', 'zahra', 'sana', 'hira', 'khadija', 'khadijah', 'zainab', 'zaynab', 'mahnoor', 'iqra', 'rabia', 'saima', 'hina', 'nadia', 'laila', 'layla', 'leila', 'yasmin', 'yasmeen', 'huda', 'mehwish', 'anaya', 'inaya', 'alina', 'aliya', 'aaliya', 'samina', 'rukhsana', 'shabnam', 'farah', 'mariyam', 'safiya', 'hafsa', 'noura', 'salma', // KINEO-ELENCO-EPOCA-2710 — urdu/árabe romanizados
  'priya', 'ananya', 'aditi', 'kavya', 'diya', 'isha', 'pooja', 'puja', 'neha', 'anjali', 'lakshmi', 'sita', 'radha', 'meera', 'riya', 'shreya', 'sunita', 'geeta', 'gita', 'divya', 'nisha', // KINEO-ELENCO-EPOCA-2710 — hindi
  'ana', 'anna', 'maria', 'mariana', 'sofia', 'sophia', 'sophie', 'emma', 'olivia', 'ava', 'mia', 'isabella', 'isabela', 'isabel', 'julia', 'beatriz', 'camila', 'valentina', 'lucia', 'carmen', 'gabriela', 'laura', 'alice', 'helena', 'manuela', 'luiza', 'luisa', 'larissa', 'fernanda', 'juliana', 'patricia', 'rosa', 'elena', 'paula', 'clara', 'marta', 'joana', 'leticia', 'bianca', 'vitoria', 'giovanna', 'lara', 'alicia', 'ximena', 'daniela', 'catalina', // KINEO-ELENCO-EPOCA-2710 — português/espanhol
  'lily', 'emily', 'chloe', 'grace', 'ella', 'charlotte', 'amelia', 'hannah', 'jennifer', 'jessica', 'elizabeth', 'mary', 'lucy', 'sarah', 'sara', 'rachel', 'rebecca', 'susan', 'margaret', 'abigail', 'zoe', 'ruby', 'rose', 'daisy', 'matilda', 'wendy', // KINEO-ELENCO-EPOCA-2710 — inglês
  'seo-yeon', 'seoyeon', 'min-ji', 'minji', 'ha-eun', 'haeun', 'ji-yeon', 'jiyeon', 'soo-ah', 'sooah', 'yuna', 'seo-yun', 'hye-jin', 'eun-ji', 'soo-jin', 'ji-eun', 'jieun', 'su-bin', // KINEO-ELENCO-EPOCA-2710 — coreano romanizado
  'آمنہ', 'آمنه', 'امنہ', 'عائشہ', 'عائشة', 'عائشه', 'فاطمہ', 'فاطمة', 'فاطمه', 'مریم', 'مريم', 'زارا', 'زهرا', 'زہرا', 'ثنا', 'حرا', 'خدیجہ', 'خديجة', 'زینب', 'زينب', 'سارہ', 'سارة', 'ماہنور', 'لیلیٰ', 'ليلى', 'یاسمین', 'ياسمين', 'آمنة', 'أمينة', 'امینہ', // KINEO-ELENCO-EPOCA-2710 — escrita original (urdu/árabe)
  'प्रिया', 'सीता', 'राधा', 'आयशा', 'अनन्या', 'लक्ष्मी', 'मीरा', // KINEO-ELENCO-EPOCA-2710 — devanágari
].map(normaliza)) // KINEO-ELENCO-EPOCA-2710
const NOMES_MASCULINOS = new Set([ // KINEO-ELENCO-EPOCA-2710
  'ali', 'ahmed', 'ahmad', 'omar', 'umar', 'hassan', 'hasan', 'hussain', 'husain', 'hussein', 'bilal', 'hamza', 'usman', 'osman', 'ibrahim', 'yusuf', 'yousuf', 'yousef', 'muhammad', 'mohammed', 'mohammad', 'imran', 'faisal', 'tariq', 'zain', 'saad', 'salman', 'kareem', 'karim', 'khalid', 'ayaan', 'rayyan', 'hamid', 'rashid', 'adnan', 'asad', 'junaid', 'waqar', 'mustafa', 'abdullah', // KINEO-ELENCO-EPOCA-2710 — urdu/árabe romanizados
  'arjun', 'rahul', 'rohan', 'aarav', 'vivaan', 'aditya', 'ravi', 'raj', 'vikram', 'krishna', 'ram', 'amit', 'sanjay', 'suresh', 'ramesh', 'anil', 'vijay', 'arnav', // KINEO-ELENCO-EPOCA-2710 — hindi
  'joao', 'pedro', 'lucas', 'gabriel', 'rafael', 'mateus', 'matheus', 'gustavo', 'felipe', 'bruno', 'thiago', 'tiago', 'diego', 'carlos', 'juan', 'jose', 'luis', 'miguel', 'javier', 'alejandro', 'pablo', 'antonio', 'francisco', 'manuel', 'paulo', 'marcos', 'enzo', 'davi', 'arthur', 'heitor', 'bernardo', 'santiago', 'mateo', // KINEO-ELENCO-EPOCA-2710 — português/espanhol
  'james', 'john', 'michael', 'david', 'william', 'thomas', 'daniel', 'matthew', 'jack', 'oliver', 'harry', 'noah', 'liam', 'ethan', 'benjamin', 'samuel', 'joseph', 'henry', 'george', 'charles', 'edward', 'peter', 'robert', 'richard', 'jacob', 'max', 'tom', 'ben', // KINEO-ELENCO-EPOCA-2710 — inglês
  'min-jun', 'minjun', 'ji-ho', 'jiho', 'seo-jun', 'seojun', 'do-yun', 'doyun', 'jun-ho', 'junho', 'hyun-woo', 'hyunwoo', 'joon', 'tae-yang', // KINEO-ELENCO-EPOCA-2710 — coreano romanizado
  'علی', 'علي', 'احمد', 'أحمد', 'عمر', 'حسن', 'حسین', 'حسين', 'بلال', 'حمزہ', 'حمزة', 'یوسف', 'يوسف', 'محمد', 'ابراہیم', 'إبراهيم', 'عثمان', 'خالد', // KINEO-ELENCO-EPOCA-2710 — escrita original (urdu/árabe)
  'राम', 'अर्जुन', 'राहुल', 'रवि', 'कृष्ण', // KINEO-ELENCO-EPOCA-2710 — devanágari
].map(normaliza)) // KINEO-ELENCO-EPOCA-2710
/** O gênero que o PRIMEIRO nome diz (tabela fixa); nome fora da tabela ou unissex → null (decide o pronome). */ // KINEO-ELENCO-EPOCA-2710
export function generoDoNome(nome: string): 'man' | 'woman' | null { // KINEO-ELENCO-EPOCA-2710
  const primeiro = normaliza(String(nome ?? '').trim().split(/\s+/)[0] ?? '').replace(/['’]s$/, '').replace(/[.,!?;:"“”]+$/u, '') // KINEO-ELENCO-EPOCA-2710
  if (!primeiro) return null // KINEO-ELENCO-EPOCA-2710
  return NOMES_FEMININOS.has(primeiro) ? 'woman' : NOMES_MASCULINOS.has(primeiro) ? 'man' : null // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** Descrição curta e fixa (mesmo nome → mesma cara); com época, a roupa é a da década. */ // KINEO-ELENCO-EPOCA-2710
/** Conto infantil: o template kids_cartoon, ou pistas do texto (estrela mágica, dragãozinho, fada, "era uma vez", ننھا/پری em urdu, menino/menina pequeno). */ // KINEO-ELENCO-EPOCA-2710
const INFANTIL_EN_RE = /\b(?:magic(?:al)?\s+(?:star|wand|forest|garden|kingdom|key|seed|stone|tree|cloud|kite|balloon)|(?:little|tiny|baby)\s+(?:dragon|star|cloud|bunny|rabbit|bear|fox|kitten|puppy|duck|bird|owl|mouse|elephant|whale|monster|robot|unicorn|fairy|princess|prince)|fairy|fairies|unicorns?|talking\s+(?:[a-z]+\s+)?(?:animal|star|cloud|tree|toy|teddy|cat|dog)|once\s+upon\s+a\s+time|bedtime\s+story|teddy\s+bear|lullaby|kindergarten|nursery|playground|tooth\s+fairy|(?:little|young|small)\s+(?:girl|boy|child|kid))\b/i // KINEO-ELENCO-EPOCA-2710
const INFANTIL_ORIGINAL_RE = /(?:ننھ[اےی]|چھوٹ[اےی]\s*(?:سا|سی)|پری\b|جادوئی|एक\s+था|छोट[ाीे]\s+(?:बच्च|लड़क)|\b(?:pequen[ao]\s+(?:menin[ao]|drag[aã]o|estrel[ai]nha|fad[ai]nha)|menininh[ao]|dragãozinho|estrelinha\s+mágica|fad[ai]nha|era\s+uma\s+vez|hadita|dragoncito|estrellita\s+mágica|niñ[ao]\s+pequeñ[ao]|érase\s+una\s+vez|había\s+una\s+vez)\b)/iu // KINEO-ELENCO-EPOCA-2710
// KINEO-REVISOR-RESTO-3010 — "Kali swoops her toy plane above the play table" (30/10): brinquedo e mesa de brincar são história de criança; sem isto o Kameron saiu "a woman in her thirties"
const BRINCADEIRA_RE = /\b(?:toy\s+(?:planes?|boats?|trains?|cars?|blocks?|trucks?|robots?|soldiers?|kitchen|dolls?)|play\s*table|playroom|playtime|playdate|ready\s+to\s+play|hide\s+and\s+seek)\b/i // KINEO-REVISOR-RESTO-3010
export function historiaInfantil(contextoOriginal: string, textoIngles: string | null | undefined, kidsCartoon = false): boolean { // KINEO-ELENCO-EPOCA-2710
  if (kidsCartoon) return true // KINEO-ELENCO-EPOCA-2710
  if (BRINCADEIRA_RE.test(String(textoIngles ?? '')) || BRINCADEIRA_RE.test(String(contextoOriginal ?? ''))) return true // KINEO-REVISOR-RESTO-3010
  return INFANTIL_EN_RE.test(String(textoIngles ?? '')) || INFANTIL_ORIGINAL_RE.test(String(contextoOriginal ?? '')) || INFANTIL_EN_RE.test(String(contextoOriginal ?? '')) // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710
const ADULTO_RE = /\b(?:man|woman|men|women|father|mother|dad|mom|mum|papa|mama|husband|wife|uncle|aunt|king|queen|teacher|doctor|nurse|farmer|fisherman|soldier|worker|driver|shopkeeper|merchant|officer|knight|wizard|witch|captain|pilot|chef|baker|lady|gentleman|adult|parent)\b/i // KINEO-ELENCO-EPOCA-2710 — papel ou título adulto explícito: o conto infantil não o rejuvenesce
// KINEO-REVISOR-RESTO-3010 — "Tsutomu Yamaguchi… Hiroshima… Nagasaki" (30/10) saiu galã ocidental de cabelo castanho: a ficha não dizia o povo.
// Só quando o texto cita UM povo desta tabela e nenhum povo ocidental (soldado americano em Hiroshima não vira japonês).
const POVOS: ReadonlyArray<{ re: RegExp; povo: string; cabelo: string; cabeloF: string }> = [ // KINEO-REVISOR-RESTO-3010
  { re: /\b(?:japan|japanese|hiroshima|nagasaki|tokyo|osaka|kyoto|okinawa|edo)\b/i, povo: 'Japanese', cabelo: 'short straight black hair', cabeloF: 'long straight black hair' },
  { re: /\b(?:china|chinese|beijing|peking|shanghai|nanjing|wuhan)\b/i, povo: 'Chinese', cabelo: 'short straight black hair', cabeloF: 'long straight black hair' },
  { re: /\b(?:korea|korean|seoul|busan|pyongyang)\b/i, povo: 'Korean', cabelo: 'short straight black hair', cabeloF: 'long straight black hair' },
  { re: /\b(?:vietnam|vietnamese|hanoi|saigon)\b/i, povo: 'Vietnamese', cabelo: 'short straight black hair', cabeloF: 'long straight black hair' },
  { re: /\b(?:india|indian|mumbai|bombay|delhi|kolkata|calcutta|chennai|madras|bengal)\b/i, povo: 'Indian', cabelo: 'short black hair', cabeloF: 'long black braided hair' },
  { re: /\b(?:pakistan|pakistani|lahore|karachi|islamabad)\b/i, povo: 'Pakistani', cabelo: 'short black hair', cabeloF: 'long black braided hair' },
  { re: /\b(?:nigeria|nigerian|lagos)\b/i, povo: 'Nigerian', cabelo: 'short black coily hair', cabeloF: 'braided black hair' },
  { re: /\b(?:kenya|kenyan|nairobi)\b/i, povo: 'Kenyan', cabelo: 'short black coily hair', cabeloF: 'braided black hair' },
  { re: /\b(?:ghana|ghanaian|accra)\b/i, povo: 'Ghanaian', cabelo: 'short black coily hair', cabeloF: 'braided black hair' },
  { re: /\b(?:egypt|egyptian|cairo)\b/i, povo: 'Egyptian', cabelo: 'short dark curly hair', cabeloF: 'long dark wavy hair' },
  { re: /\b(?:mexico|mexican)\b/i, povo: 'Mexican', cabelo: 'short dark hair', cabeloF: 'long dark wavy hair' },
] // KINEO-REVISOR-RESTO-3010
const POVO_OCIDENTAL_RE = /\b(?:american|americans|british|english|german|germans|french|russian|russians|italian|spanish|european|western|australian|canadian|soldiers?\s+from\s+the\s+us)\b/i // KINEO-REVISOR-RESTO-3010
export function povoDaHistoria(texto: string): { povo: string; cabelo: string; cabeloF: string } | null { // KINEO-REVISOR-RESTO-3010
  const t = String(texto ?? '')
  const achados = POVOS.filter((p) => p.re.test(t))
  return achados.length === 1 && !POVO_OCIDENTAL_RE.test(t) ? achados[0] : null
} // KINEO-REVISOR-RESTO-3010
// ═══ KINEO-REINO-BICHO-E-FIGURINO-REAL-0512 [05/12, alerta 0412-2304-5df00c42 "Queen Whiskerina"] ═══
// Filme real 0412-2304-5df00c42 (nota 4,5): "Queen Whiskerina" saiu em sanitizeRealPeople, protagonistaSemNome casou "the wise Queen"
// como 'humano' e descrever() sem época gerou "a woman in her thirties with shoulder-length dark hair with a hair clip... wearing a dark
// blue jacket over a grey shirt" — literalmente a mulher moderna que dominou os 15 s da fantasia felina.
// Agora (false = origin/main byte a byte): (1) governante real num reino/fantasia animal explícito ("Kingdom of Felines", "royal feline
// fantasy") vira o animal do reino com coroa em protagonistaSemNome e tipoDe; (2) papel real/fantasia humano sem ano ganha figurino do
// papel e cabelo atemporal (nunca jaqueta azul moderna nem hair clip).
export const REINO_BICHO_E_FIGURINO_REAL_0512: boolean = true // desligar = false
const TITULO_REAL_0512_RE = /\b(?:queen|king|prince|princess|emperor|empress)\b/i
const HUMANO_EXPLICITO_0512_RE = /\b(?:human|man|woman|boy|girl|person)\b/i
const REINO_DE_BICHO_0512_RE = /(?:\b(?:kingdom|empire|realm|land|world|dynasty|court|throne|palace)\s+of\s+(?:the\s+)?(felines?|cats?|kittens?|canines?|dogs?|puppies|wolves|wolf|foxes|fox|bears?|lions?|tigers?|rabbits?|bunnies|bunny|owls?|mice|mouse|frogs?|ducks?|penguins?|pandas?|horses?|dragons?)\b|\b(?:royal\s+|magical\s+|fantasy\s+)?(feline|cat|canine|dog|wolf|fox|bear|lion|tiger|rabbit|bunny|owl|mouse|frog|duck|penguin|panda|horse|dragon)\s+(?:kingdom|empire|realm|fantasy(?:\s+world)?|world|dynasty|court|royalty)\b)/i
const NORMALIZA_BICHO_REINO_0512: Readonly<Record<string, string>> = {
  feline: 'cat', felines: 'cat', cat: 'cat', cats: 'cat', kitten: 'kitten', kittens: 'kitten',
  canine: 'dog', canines: 'dog', dog: 'dog', dogs: 'dog', puppies: 'puppy',
  wolves: 'wolf', foxes: 'fox', bunnies: 'bunny', mice: 'mouse',
}
export function especieDoReinoDeBicho0512(texto: string): string | null {
  if (!REINO_BICHO_E_FIGURINO_REAL_0512) return null
  const m = REINO_DE_BICHO_0512_RE.exec(String(texto ?? ''))
  const raw = (m?.[1] ?? m?.[2] ?? '').toLowerCase()
  if (!raw) return null
  return NORMALIZA_BICHO_REINO_0512[raw] ?? raw.replace(/s$/, '')
}
const IDIOMA_REAL_0512_RE = /\b(?:queen\s+bee|drag\s+queen|beauty\s+queen|prom\s+queen|drama\s+queen|chess\s+(?:queen|king)|burger\s+king|king\s+of\s+(?:pop|rock|comedy|fighters))\b/i
export function papelRealOuFantasia0512(texto: string): string | null {
  if (!REINO_BICHO_E_FIGURINO_REAL_0512) return null
  const t = String(texto ?? '')
  if (!t.trim() || IDIOMA_REAL_0512_RE.test(t)) return null
  if (/\b(?:queen|empress)\b/i.test(t)) return 'a royal gown and a golden crown'
  if (/\b(?:king|emperor)\b/i.test(t)) return 'a royal crown and an embroidered velvet cloak over a tunic'
  if (/\bprincess\b/i.test(t)) return 'a royal princess gown and a small tiara'
  if (/\bprince\b/i.test(t)) return 'a royal tunic and a velvet cloak'
  if (/\bknight\b/i.test(t)) return 'steel plate armour with a cloth surcoat'
  if (/\bwizard\b/i.test(t)) return 'flowing wizard robes and a pointed hat'
  if (/\bwitch\b/i.test(t)) return 'dark layered witch robes and a pointed hat'
  if (/\bpirate\b/i.test(t)) return 'a weathered pirate coat and tricorn hat'
  return null
}
function descrever(nome: string, tipo: TipoNomeado, especie: string | null, papel: string, contexto: string, titulos: string[], epoca: Epoca | null, usados: Set<string>, infantil = false, povo: ReturnType<typeof povoDaHistoria> = null): { descricao: string; genero: 'man' | 'woman' | null } { // KINEO-ELENCO-EPOCA-2710
  const h = hash(normaliza(nome)) // KINEO-ELENCO-EPOCA-2710
  if (tipo !== 'humano') { // KINEO-ELENCO-EPOCA-2710
    const corDita = new RegExp(`\\b(${CORES})\\b`, 'i').exec(papel)?.[1]?.toLowerCase() ?? null // KINEO-ELENCO-EPOCA-2710
    const cor = corDita ?? escolhe(CORES_SER, h, usados) // KINEO-ELENCO-EPOCA-2710
    const pequeno = /\b(?:tiny|little|small|baby|young)\b/i.test(papel) || /\b(?:tiny|little|small|baby)\b/i.test(contexto) // KINEO-ELENCO-EPOCA-2710
    if (/\b(?:jelly|gelatine?|jello|blob|slime)\b/i.test(especie ?? '')) return { descricao: `${nome}, a ${pequeno ? 'small ' : ''}wobbly translucent ${cor} jelly blob creature with a simple smiling face and two round eyes (a soft gelatin being, not a sea jellyfish)`, genero: null } // KINEO-ELENCO-EPOCA-2710
    // KINEO-JUIZ-REFAZ-2810 — era o MASCOTE: `a ${pequeno ? 'small and chubby' : 'medium-sized'} ${cor} ${oQue} with big round friendly eyes and a short tail, no clothes` — "Lucifer, a medium-sized bright green angel with big round friendly eyes and a short tail" (Gênesis 28/10), o fantasma roxo do Ghost Rider (27/10). Agora a anatomia da espécie; o fofo só no conto infantil (lib/cinematic/seresFieis).
    return { descricao: descricaoFielDoSer({ nome, tipo, especie, corDita, corSorteada: cor, pequeno, infantil }), genero: null } // KINEO-JUIZ-REFAZ-2810
  } // KINEO-ELENCO-EPOCA-2710
  const titulo = titulos[0] ?? '' // KINEO-ELENCO-EPOCA-2710
  const genero = FEM_TITULO_RE.test(titulo) ? 'woman' : MASC_TITULO_RE.test(titulo) ? 'man' : generoDe(papel) ?? generoDoNome(nome) ?? generoDe(contexto) // KINEO-ELENCO-EPOCA-2710 — 28/10: o nome vem antes dos pronomes da frase (o "he" do Baba Noor não vira a Amna em menino)
  const adolescente = /\b(?:teen|teenager|student)\b/i.test(papel) // KINEO-ELENCO-EPOCA-2710
  const velho = VELHO_TITULO_RE.test(titulo) || /\b(?:old|elderly|grandfather|grandmother|grandpa|grandma|elder|widow|widower)\b/i.test(papel) // KINEO-ELENCO-EPOCA-2710
  // conto infantil (kids_cartoon, estrela mágica, dragãozinho, ننھا…): nome humano SEM pista de idade é criança (~9 anos), nunca "a woman in her thirties" (a Amna do conto urdu) // KINEO-ELENCO-EPOCA-2710
  const semPistaDeIdade = !titulo && !velho && !adolescente && !ADULTO_RE.test(papel) && !/\b(?:young|younger|middle-aged|adult|grown)\b/i.test(papel) // KINEO-ELENCO-EPOCA-2710
  const crianca = /\b(?:boy|girl|kid|child|baby|toddler|little|tiny|orphan)\b/i.test(papel) || (!titulo && /\b(?:little|young)\s+(?:girl|boy|child|kid)\b/i.test(contexto)) || (infantil && semPistaDeIdade) // KINEO-ELENCO-EPOCA-2710
  const jovem = /\b(?:young|younger)\b/i.test(papel) // KINEO-ELENCO-EPOCA-2710
  const pron = genero === 'woman' ? 'her' : genero === 'man' ? 'his' : 'their' // KINEO-ELENCO-EPOCA-2710
  const idade = crianca ? 'about nine years old' : adolescente ? 'about sixteen years old' : velho ? `in ${pron} late sixties with a lined face` : jovem ? `in ${pron} early twenties` : `in ${pron} thirties` // KINEO-ELENCO-EPOCA-2710
  const pessoa = genero === 'woman' ? (crianca ? 'girl' : velho ? 'elderly woman' : 'woman') : genero === 'man' ? (crianca ? 'boy' : velho ? 'elderly man' : 'man') : crianca ? 'child' : 'person' // KINEO-ELENCO-EPOCA-2710
  const roupaReal0512 = REINO_BICHO_E_FIGURINO_REAL_0512 && !epoca ? papelRealOuFantasia0512(`${titulo} ${papel}`) : null // KINEO-REINO-BICHO-E-FIGURINO-REAL-0512
  const cabeloBase = velho ? (genero === 'man' ? 'short white hair and a white beard' : 'white hair tied back') : povo ? (genero === 'woman' ? povo.cabeloF : povo.cabelo) /* KINEO-REVISOR-RESTO-3010 */ : escolhe(genero === 'woman' ? CABELO_FEMININO : CABELO, h, usados) // KINEO-ELENCO-EPOCA-2710 — 28/10: menina/mulher nunca sai com cabelo curto de menino
  const cabelo = roupaReal0512 && /\b(?:hair clip|ponytail)\b/i.test(cabeloBase) ? 'long wavy dark hair' : cabeloBase // KINEO-REINO-BICHO-E-FIGURINO-REAL-0512 — rainha/fantasia sem presilha moderna
  const rosto = escolhe(ROSTO, h >>> 2, usados) // KINEO-ELENCO-EPOCA-2710
  const roupa = epoca ? `period-accurate ${epoca.rotulo} clothing` : roupaReal0512 ?? escolhe(crianca ? ROUPA_CRIANCA : velho ? ROUPA_VELHO : ROUPA_ADULTO, h >>> 4, usados) // KINEO-ELENCO-EPOCA-2710 · KINEO-REINO-BICHO-E-FIGURINO-REAL-0512
  const papelTxt = papel && !/\b(?:man|woman|boy|girl|person|child)\b/i.test(papel) && PESSOA_RE.test(papel) ? ` (the ${papel.toLowerCase().replace(/^(?:a|an|the)\s+/, '')})` : '' // KINEO-ELENCO-EPOCA-2710 — "the commuter", "the lighthouse keeper"
  return { descricao: `${nome}${papelTxt}, ${/^[aeiou]/i.test(povo ? povo.povo : pessoa) ? 'an' : 'a'} ${povo ? `${povo.povo} ` : ''}${pessoa} ${idade} with ${cabelo}, ${rosto}, wearing ${roupa}`, genero } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

function tipoDe(nome: string, aposto: string | null, frases: string, titulos: string[]): { tipo: TipoNomeado; especie: string | null } { // KINEO-ELENCO-EPOCA-2710
  if (titulos.length > 0) {
    if (REINO_BICHO_E_FIGURINO_REAL_0512 && titulos.some((t) => TITULO_REAL_0512_RE.test(t)) && !HUMANO_EXPLICITO_0512_RE.test(aposto ?? '')) {
      const nucleoAposto = (aposto ?? '').split(' ').pop()?.toLowerCase() ?? ''
      if (nucleoAposto === 'feline' || nucleoAposto === 'canine') return { tipo: 'animal', especie: nucleoAposto === 'feline' ? 'cat' : 'dog' }
      if (nucleoAposto && CRIATURA_RE.test(nucleoAposto)) return { tipo: 'criatura', especie: nucleoAposto === 'dino' ? 'dinosaur' : nucleoAposto }
      if (nucleoAposto && ANIMAL_RE.test(nucleoAposto)) return { tipo: 'animal', especie: nucleoAposto }
      const espReino = especieDoReinoDeBicho0512(frases)
      if (espReino) return { tipo: CRIATURA_RE.test(espReino) ? 'criatura' : 'animal', especie: espReino }
    }
    return { tipo: 'humano', especie: null } // KINEO-ELENCO-EPOCA-2710
  }
  const fonte = aposto ?? '' // KINEO-ELENCO-EPOCA-2710
  const nucleo = fonte.split(' ').pop() ?? '' // KINEO-ELENCO-EPOCA-2710
  if (nucleo) { // KINEO-ELENCO-EPOCA-2710
    if (PESSOA_RE.test(nucleo)) return { tipo: 'humano', especie: null } // KINEO-ELENCO-EPOCA-2710
    if (CRIATURA_RE.test(nucleo)) return { tipo: 'criatura', especie: nucleo.toLowerCase() === 'dino' ? 'dinosaur' : nucleo.toLowerCase() } // KINEO-ELENCO-EPOCA-2710
    if (ANIMAL_RE.test(nucleo)) return { tipo: 'animal', especie: nucleo.toLowerCase() } // KINEO-ELENCO-EPOCA-2710
    return { tipo: 'criatura', especie: nucleo.toLowerCase() } // KINEO-ELENCO-EPOCA-2710 — geleia, nuvem, estrela que fala
  } // KINEO-ELENCO-EPOCA-2710
  // sem aposto: a espécie que as frases do nome dizem perto dele ("the dragon Mishu flew") — gente por padrão // KINEO-ELENCO-EPOCA-2710
  const palavraComum = String.raw`(?!(?:when|then|kitchen|hyphen|stephen|ashen|combat|acrobat|dingbat|brickbat|howl|bowl|growl|scowl|prowl|jowl|cowl|yowl|self|shelf|himself|herself|itself|myself|yourself|oneself|thyself|moscow|scow|scat|copycat|hotdog|underdog|snapdragon|selfish|unselfish|oafish|potter|hotter|trotter|spotter|million|billion|trillion|zillion|medallion|rebellion|battalion|pavilion|scallion|bullion|hellion|dandelion|scarecrow|escrow|scapegoat|mohawk|tomahawk|guacamole|forbear|stroll)s?(?![\p{L}\p{N}]))` // KINEO-QUANDO-NAO-E-GALINHA-0911 (3) — palavra comum que só TERMINA em nome de bicho (when, combat, howl, himself) não é espécie; bicho composto (bullfrog, jackrabbit, goldfish) segue a espécie do fim, como na base
  const janela = new RegExp(String.raw`(?:(?<![\p{L}\p{N}])${palavraComum}\p{L}*?(${CRIATURAS}|${ANIMAIS})s?\s+(?:named\s+|called\s+)?${escapaRe(nome)}|${escapaRe(nome)}\s+the\s+(?:[\p{Ll}-]+\s+){0,2}(${CRIATURAS}|${ANIMAIS})s?)\b`, 'iu').exec(frases) // KINEO-ELENCO-EPOCA-2710 // KINEO-QUANDO-NAO-E-GALINHA-0911 — a espécie começa numa palavra que não é comum: "when Lucas" não é "hen Lucas"
  if (janela) { const e = (janela[1] ?? janela[2]).toLowerCase(); return { tipo: CRIATURA_RE.test(e) ? 'criatura' : 'animal', especie: e === 'dino' ? 'dinosaur' : e } } // KINEO-ELENCO-EPOCA-2710
  // KINEO-BICHO-COM-NOME-1411 [CEO 14/11, lote 2, caso F: "Bobbie is a shaggy two-year-old collie mix" virou "Bobbie, a man in his thirties with long
  // dark braided hair"] — a frase com cópula diz a espécie: "<Nome> is/was a(n) <até 4 palavras> <bicho>", com o bicho no FIM do sintagma (depois
  // dele só pontuação, fim, mix/cross/breed ou with/who/that/from/named/and/in/on/at/of). "Max is a dog lover" não vira cão. Interruptor abaixo.
  // v2 (revisão independente 14/11, bloqueio 1): entre o artigo e o bicho só vale adjetivo do PRÓPRIO bicho — palavra de ligação (with, who, that,
  // and, of, in, on, from, her, his…) ou de gente (a lista PESSOAS) corta: "Lucy is a little girl with a cat", "Tom is a farmer with a horse",
  // "Jack is a pirate with a parrot", "Mia is a vet who loves her cat" seguem gente.
  // v3 (2ª revisão independente 14/11, sugestão da CEO): decide pelo NÚCLEO do primeiro sintagma, não por lista de corte. Lê "<Nome> is/was
  // a(n) …" só até a 1ª fronteira (palavra de ligação, vírgula, verbo em -ing, 2º artigo, possessivo) e olha a ÚLTIMA palavra antes dela:
  // se é bicho, é bicho; se não, é gente. "a jockey | riding a horse" → jockey; "a little girl | with a cat" → girl; "a shaggy two-year-old collie
  // mix | with a black…" → collie mix; "a dog lover" → lover. Expressão de gente com nome de bicho ("a lone wolf", "a mama bear") segue gente.
  if (bichoComNomeLigado()) { // KINEO-BICHO-COM-NOME-1411
    const nucleo = nucleoDoBichoDaCopula(nome, frases) // KINEO-BICHO-COM-NOME-1411 v3
    if (nucleo) return { tipo: CRIATURA_RE.test(nucleo) ? 'criatura' : 'animal', especie: nucleo === 'dino' ? 'dinosaur' : nucleo } // KINEO-BICHO-COM-NOME-1411
  } // KINEO-BICHO-COM-NOME-1411
  // o próprio nome diz a espécie ("Dino", "Leo the Lion" já caiu acima): como em lib/cinematic/folhaDePersonagem tipoDoNome // KINEO-ELENCO-EPOCA-2710
  const pelaForma = CRIATURA_RE.exec(nome.toLowerCase()) ?? ANIMAL_RE.exec(nome.toLowerCase()) // KINEO-ELENCO-EPOCA-2710
  if (pelaForma) { const e = pelaForma[0].toLowerCase(); return { tipo: CRIATURA_RE.test(e) ? 'criatura' : 'animal', especie: e === 'dino' ? 'dinosaur' : e } } // KINEO-ELENCO-EPOCA-2710
  return { tipo: 'humano', especie: null } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** KINEO-ESPECIE-NAO-E-GENTE-1111 — nome de gênero científico (uma palavra, maiúscula, sufixo de taxonomia): Argentinosaurus, Velociraptor, Triceratops, Megalodon, Deinotherium, Australopithecus, Archaeopteryx, Patagotitan. Sufixo curto de nome de gente (‑don de Gordon, ‑ops) não conta. */
export function nomeDeEspecie(nome: string): boolean {
  return /^\p{Lu}\p{Ll}{2,}(?:saurus|sauros|raptor|ceratops|odon|therium|pithecus|mimus|titan|venator|suchus|pteryx|nychus|dactylus|rhynchus|cephale|lophus)$/u.test(String(nome ?? '').trim())
}

/** Os personagens NOMEADOS do texto em inglês (até 3; o protagonista é quem mais age). Texto sem nome que age → []. */ // KINEO-ELENCO-EPOCA-2710
export function personagensNomeados(textoIngles: string, epoca: Epoca | null = null, infantil = false, provaDeGente = false): PersonagemNomeado[] { // KINEO-ELENCO-EPOCA-2710 · KINEO-ELENCO-PROVA-DE-GENTE-1211: provaDeGente
  const texto = limpa(sanitizeRealPeople(semRotulosDeSecao(String(textoIngles ?? '').replace(/\[[^\]]*\]/g, ' ')))).slice(0, 8000) // KINEO-ELENCO-MARCADOR-2910
  if (!texto) return [] // KINEO-ELENCO-EPOCA-2710
  const lista = candidatos(texto).filter((c) => !nomeSoCitado(texto, c.nome, VERBO_RE)).sort((a, b) => (b.atua + b.forte) - (a.atua + a.forte) || b.total - a.total || a.primeira - b.primeira).slice(0, ELENCO_EPOCA_MAX_PERSONAGENS) // KINEO-ELENCO-EPOCA-2710 // KINEO-CITADO-NAO-AGE-0311 — "A mystery woman filmed Kennedy's assassination": o citado não entra; a protagonista sem nome entra pelo caminho de sempre
  lista.splice(0, lista.length, ...lista.filter((c) => !nomeDeEspecie(c.nome))) // KINEO-ESPECIE-NAO-E-GENTE-1111 [CEO 11/11, reprise dos 6 filmes] — argentinossauro (e9418905): "Argentinosaurus was 35 meters long" virou "Argentinosaurus, a person in their thirties with curly black hair… brown coat" no plano 1. Nome de gênero científico (‑saurus, ‑raptor, ‑ceratops, ‑odon…) é o BICHO, nunca gente; a criatura já está no elenco
  const SEM_CORPO_1111 = /^(?:the\s+)?(?:god|yahweh|jehovah|allah|lord|almighty|holy spirit|holy ghost|creator|elohim|adonai|hashem|divine|godhead)$/iu // KINEO-NOME-SEM-CORPO-1111 — espelho de lib/cinematic/nomeSemCorpo.ts (sem import: os guardiões carregam este arquivo com módulos fixos)
  lista.splice(0, lista.length, ...lista.filter((c) => !SEM_CORPO_1111.test(String(c.nome ?? '').trim().replace(/[.,;:!?'’"]+$/u, '')))) // KINEO-NOME-SEM-CORPO-1111 — divindade/conceito não vira personagem nomeado
  const usados = new Set<string>() // KINEO-ELENCO-EPOCA-2710
  const personificados = nomesPersonificados(texto) // KINEO-SERES-PERSONIFICADOS-3010
  const saida = lista.flatMap((c): PersonagemNomeado[] => { // KINEO-ELENCO-EPOCA-2710 · KINEO-JUIZ-REFAZ-2810 — flatMap: a coisa de cenário sai sem deixar buraco; o protagonista é decidido depois
    // KINEO-SERES-PERSONIFICADOS-3010 — "Broccoli looks angrily at Avocado": o legume com rosto, nunca "a man in his thirties"
    if (personificados.has(c.nome.toLowerCase())) return [{ nome: c.nome, nomeado: true, tipo: 'criatura', genero: null, descricao: descricaoDoSerPersonificado(c.nome, c.nome), protagonista: false, ocorrencias: c.total, posicoes: c.posicoes.sort((x, y) => x - y) }] // KINEO-SERES-PERSONIFICADOS-3010
    const frases = frasesCom(texto, c.nome).join(' ') // KINEO-ELENCO-EPOCA-2710
    // KINEO-JUIZ-REFAZ-2810 — figura conhecida (Lucifer, Ghost Rider, Krishna…) tem a cara que o mundo reconhece ANTES de qualquer dedução de espécie: "Lucifer, the brightest angel" não é "a bright green angel with a short tail"
    const fig = figuraFiel(c.nome) // KINEO-JUIZ-REFAZ-2810
    if (fig) return [{ nome: c.nome, nomeado: true, tipo: fig.tipo, genero: fig.genero, descricao: `${c.nome}, ${fig.descricao}`, protagonista: false, ocorrencias: c.total, posicoes: c.posicoes.sort((x, y) => x - y) }] // KINEO-JUIZ-REFAZ-2810
    const { tipo, especie } = tipoDe(c.nome, c.aposto, frases, c.titulos) // KINEO-ELENCO-EPOCA-2710
    if (!infantil && tipo === 'criatura' && especie !== null && COISA_DE_CENARIO_RE.test(especie)) return [] // KINEO-JUIZ-REFAZ-2810 — fora do conto infantil, estrela/nuvem/pedra é cenário, não "named character"
    const d = descrever(c.nome, tipo, especie, c.aposto ?? '', frases, c.titulos, epoca, usados, infantil, povoDaHistoria(texto)) // KINEO-ELENCO-EPOCA-2710 · KINEO-REVISOR-RESTO-3010
    if (provaDeGente && tipo === 'humano' && c.titulos.length === 0 && !c.aposto && d.genero === null) return [] // KINEO-ELENCO-PROVA-DE-GENTE-1211 — caiu no "humano por padrão" sem título, sem papel colado e sem gênero no nome ou nas frases: não há prova de gente (Houston, Fiery, Argentinosaurus viravam "a person in their thirties"); fica fora do elenco, a cena segue com o nome
    return [{ nome: c.nome, nomeado: true, tipo, genero: d.genero, descricao: d.descricao, protagonista: false, ocorrencias: c.total, posicoes: c.posicoes.sort((x, y) => x - y) }] // KINEO-ELENCO-EPOCA-2710 · KINEO-JUIZ-REFAZ-2810 — protagonista decidido abaixo
  }) // KINEO-ELENCO-EPOCA-2710
  return saida.map((p, i) => ({ ...p, protagonista: i === 0 })) // KINEO-JUIZ-REFAZ-2810 — quem mais age entre os que FICARAM é o protagonista (era `i === 0` do mapa, antes do filtro)
} // KINEO-ELENCO-EPOCA-2710

const SEM_NOME_RE = new RegExp(String.raw`\b(?:a|an|the|one)\s+((?:(?:sad|happy|young|little|tiny|small|big|old|elderly|teenage|brave|clever|lonely|curious|shy|kind|poor|rich|tall|short|scared|sleepy|tired|exhausted|weary|nervous|quiet|lost|late|lone|lonely|middle-aged|cheerful|grumpy|mysterious|friendly|wise|night-shift|night)\s+){0,3}(?:${comoGente2612(PESSOAS)}))\b`, 'i') // KINEO-ELENCO-EPOCA-2710
/** Protagonista SEM nome ("a tired commuter", "a young man"): o 1º papel humano do texto em inglês. */ // KINEO-ELENCO-EPOCA-2710
// KINEO-IDEIA-FICHA-ASSUNTO-1211 (A) — filme pago "Jonathan" (12/11, Kling 4): "older than the first photograph of a person" virou "the person, a
// person in their thirties with short reddish hair…" de costas no plano 2. O papel sem nome era o 1º "artigo + substantivo de gente" do texto, em
// QUALQUER posição. Regra (estrutura da frase, sem lista de entidades): o papel só vira elenco se ao menos UMA menção dele (artigo + até 3
// adjetivos + o mesmo substantivo) NÃO estiver regida por preposição de referência/comparação (of, than, like, unlike, as, from, about, for, per,
// versus). "photograph of a person", "older than a man", "like a child" são termo de comparação, nunca alguém em cena; "A tired commuter waits",
// "Meet a man who…", "the stranger smiled" seguem atores. "by/with/to/in" ficam de fora de propósito (agente da passiva e companhia costumam ser
// gente de verdade). Atrás de ELENCO_PROVA_DE_GENTE (lib/cinematic/provaDeGente): desligado = byte a byte o de antes.
const REGENCIA_DE_REFERENCIA_RE = /(?:^|[^\p{L}])(?:of|than|like|unlike|as|from|about|for|per|versus|vs\.?)\s+$/iu // KINEO-IDEIA-FICHA-ASSUNTO-1211
/** KINEO-IDEIA-FICHA-ASSUNTO-1211 (A) — o papel sem nome tem ao menos uma menção fora de regência de referência/comparação? */
export function papelSemNomeAge(texto: string, nucleo: string): boolean { // KINEO-IDEIA-FICHA-ASSUNTO-1211
  const re = new RegExp(String.raw`\b(?:a|an|the|one)\s+(?:(?!(?:a|an|the|one|of|than|like|unlike|as|from|about|for|per|versus|vs|to|in|on|at|by|with|and|or)\s)[\p{Ll}-]+\s+){0,3}?${escapaRe(nucleo)}\b`, 'giu') // KINEO-IDEIA-FICHA-ASSUNTO-1211
  for (const m of String(texto ?? '').matchAll(re)) if (!REGENCIA_DE_REFERENCIA_RE.test(texto.slice(Math.max(0, (m.index ?? 0) - 12), m.index ?? 0))) return true // KINEO-IDEIA-FICHA-ASSUNTO-1211
  return false // KINEO-IDEIA-FICHA-ASSUNTO-1211
} // KINEO-IDEIA-FICHA-ASSUNTO-1211
export function protagonistaSemNome(textoIngles: string, epoca: Epoca | null = null, infantil = false, provaDeGente = false): PersonagemNomeado | null { // KINEO-ELENCO-EPOCA-2710 · KINEO-IDEIA-FICHA-ASSUNTO-1211: provaDeGente
  const texto = limpa(String(textoIngles ?? '').replace(/\[[^\]]*\]/g, ' ')).slice(0, 8000) // KINEO-ELENCO-EPOCA-2710
  const m = provaDeGente ? [...texto.matchAll(new RegExp(SEM_NOME_RE.source, 'gi'))].find((x) => papelSemNomeAge(texto, limpa(x[1]).split(' ').pop() ?? '')) ?? null : SEM_NOME_RE.exec(texto) // KINEO-ELENCO-EPOCA-2710 · KINEO-IDEIA-FICHA-ASSUNTO-1211 (A) — ligado: o 1º papel que AGE em alguma menção
  if (!m) return null // KINEO-ELENCO-EPOCA-2710
  const papel = limpa(m[1]) // KINEO-ELENCO-EPOCA-2710
  const nucleo = papel.split(' ').pop() ?? papel // KINEO-ELENCO-EPOCA-2710
  const frases = frasesCom(texto, nucleo).join(' ') // KINEO-ELENCO-EPOCA-2710
  if (REINO_BICHO_E_FIGURINO_REAL_0512 && TITULO_REAL_0512_RE.test(papel) && !HUMANO_EXPLICITO_0512_RE.test(papel)) {
    const espReino = especieDoReinoDeBicho0512(texto)
    if (espReino) {
      const tipoReino: TipoNomeado = CRIATURA_RE.test(espReino) ? 'criatura' : 'animal'
      const dReino = descrever(`the ${papel.toLowerCase()}`, tipoReino, espReino, papel, frases, [], epoca, new Set(), infantil, null)
      const descReino = /\bcrown\b/i.test(dReino.descricao) ? dReino.descricao : `${dReino.descricao}, wearing a small golden crown`
      return { nome: `the ${papel.toLowerCase()}`, nomeado: false, tipo: tipoReino, genero: null, descricao: descReino, protagonista: true, ocorrencias: 1, posicoes: [(m.index ?? 0) / Math.max(1, texto.length)] }
    }
  }
  const d = descrever(`the ${papel.toLowerCase()}`, 'humano', null, papel, frases, [], epoca, new Set(), infantil, povoDaHistoria(texto)) // KINEO-ELENCO-EPOCA-2710 · KINEO-REVISOR-RESTO-3010
  return { nome: `the ${papel.toLowerCase()}`, nomeado: false, tipo: 'humano', genero: d.genero, descricao: d.descricao.replace(/^the\s+[^,(]+(?:\s\([^)]*\))?,\s*/i, `the ${papel.toLowerCase()}, `), protagonista: true, ocorrencias: 1, posicoes: [(m.index ?? 0) / Math.max(1, texto.length)] } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

// ═══ 3. FALSOS AMIGOS ═════════════════════════════════════════════════════════════════════════════════════════════ // KINEO-ELENCO-EPOCA-2710
interface FalsoAmigo { gatilho: RegExp; contra: RegExp; errado: RegExp; certo: string; nome: string } // KINEO-ELENCO-EPOCA-2710
/** Casos conhecidos: a palavra da história (língua original) × a tradução literal errada no prompt em inglês × o que a cena devia mostrar. */ // KINEO-ELENCO-EPOCA-2710
export const FALSOS_AMIGOS: ReadonlyArray<FalsoAmigo> = [ // KINEO-ELENCO-EPOCA-2710
  { nome: 'geleia→jellyfish', gatilho: /(?<!\p{L})(?:gel[ée]ias?|gelatinas?|jaleas?|gel[ée]es?|gelatine)(?!\p{L})/iu, contra: /(?<!\p{L})(?:água[- ]viva|aguaviva|agua[- ]viva|alforreca|medusas?|aguamala|m[ée]duses?|qualle|jellyfish)(?!\p{L})/iu, errado: /\bjelly[- ]?fish(?:es)?\b/gi, certo: 'jelly blob creature (a soft wobbly gelatin being, not a sea jellyfish)' }, // KINEO-ELENCO-EPOCA-2710 — lookaround Unicode: \b não enxerga "água"
] // KINEO-ELENCO-EPOCA-2710

/** Troca a tradução literal pelo sentido, só quando a história original tem o gatilho e não tem o contrário. Idempotente. */ // KINEO-ELENCO-EPOCA-2710
export function corrigirFalsosAmigos(prompt: string, contextoOriginal: string): { prompt: string; trocas: string[] } { // KINEO-ELENCO-EPOCA-2710
  let out = String(prompt ?? '') // KINEO-ELENCO-EPOCA-2710
  const ctx = String(contextoOriginal ?? '') // KINEO-ELENCO-EPOCA-2710
  const trocas: string[] = [] // KINEO-ELENCO-EPOCA-2710
  for (const fa of FALSOS_AMIGOS) { // KINEO-ELENCO-EPOCA-2710
    if (!fa.gatilho.test(ctx) || fa.contra.test(ctx)) continue // KINEO-ELENCO-EPOCA-2710
    if (out.includes(fa.certo)) continue // KINEO-ELENCO-EPOCA-2710 — já corrigido (o texto certo contém a palavra errada negada)
    fa.errado.lastIndex = 0 // KINEO-ELENCO-EPOCA-2710
    if (!fa.errado.test(out)) continue // KINEO-ELENCO-EPOCA-2710
    fa.errado.lastIndex = 0 // KINEO-ELENCO-EPOCA-2710
    out = out.replace(fa.errado, fa.certo) // KINEO-ELENCO-EPOCA-2710
    trocas.push(fa.nome) // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  return { prompt: out, trocas } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

// ═══ 4. A DIRETRIZ PARA O ESCRITOR DE CENAS E O DESCRITOR ═════════════════════════════════════════════════════════ // KINEO-ELENCO-EPOCA-2710
// Vive em lib/cinematic/visualPromptPolicy.ts (ELENCO_EPOCA_DIRECTION, dentro de visualDescriptionDirection): chega ao escritor de // KINEO-ELENCO-EPOCA-2710
// cenas (APPROVED VISUAL CONTRACT) e ao descritor do verbatim sem import novo lá. Texto é pedido; a garantia em código é a seção 5. // KINEO-ELENCO-EPOCA-2710

// ═══ 5. A APLICAÇÃO NOS PROMPTS FINAIS DAS CENAS ══════════════════════════════════════════════════════════════════ // KINEO-ELENCO-EPOCA-2710
export interface RelatoElencoEpoca { // KINEO-ELENCO-EPOCA-2710
  versao: string // KINEO-ELENCO-EPOCA-2710
  texto: 'ingles' | 'traduzido' | 'sem_traducao' // KINEO-ELENCO-EPOCA-2710
  epoca: { ano: number | null; decada: number; rotulo: string; origem: string } | null // KINEO-ELENCO-EPOCA-2710
  cenas_com_epoca: number[] // KINEO-ELENCO-EPOCA-2710
  elenco: Array<{ nome: string; nomeado: boolean; tipo: TipoNomeado; protagonista: boolean; descricao: string; cenas_pela_fala: number[]; cenas_inseridas: number[]; ja_presente: boolean }> // KINEO-ELENCO-EPOCA-2710
  ordem_removida: number[] // KINEO-ELENCO-EPOCA-2710
  falsos_amigos: string[] // KINEO-ELENCO-EPOCA-2710
  modernidades: string[] // KINEO-ELENCO-EPOCA-2710
  motivo_sem_elenco: string | null // KINEO-ELENCO-EPOCA-2710
  /** Conto infantil (kids_cartoon ou pistas do texto): nome humano sem idade dita vira criança de ~9 anos. */ // KINEO-ELENCO-EPOCA-2710
  historia_infantil: boolean // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

const ORDEM_PROTAGONISTA_RE = /^The only person in this shot is the same main character \((?:[^()]|\([^()]*\))*\); any other person described below is replaced by this same character\. /u // KINEO-ELENCO-EPOCA-2710 — lib/filmes/filme15Elenco ORDEM_DO_PROTAGONISTA
const CLAUSULA_SEM_GENTE_RE = /\s*No people, no human figures and no faces anywhere in this shot\./g // KINEO-ELENCO-EPOCA-2710 — lib/cinematic/personagemAjuste CLAUSULA_SEM_GENTE
// KINEO-PROTAGONISTA-DOC-0311 — UMA pessoa no plano (o "a man in a uniform" que o descritor escreve em cada cena); plural/multidão fica fora.
const UMA_PESSOA_NO_PROMPT_RE = /\b(?:man|woman|boy|girl|kid|child|person|figure|silhouette|guy|lady|stranger|someone|officer|soldier|pilot|worker|farmer|doctor|scientist|engineer|sailor|captain|detective)\b/i // KINEO-PROTAGONISTA-DOC-0311
const MULTIDAO_NO_PROMPT_RE = /\b(?:men|women|people|crowds?|soldiers|officers|workers|children|kids|figures|silhouettes|passengers|families|groups?|team|staff)\b/i // KINEO-PROTAGONISTA-DOC-0311
const GENTE_NO_PROMPT_RE =/\b(?:man|men|woman|women|boy|boys|girl|girls|kid|kids|child|children|person|people|figure|figures|silhouette|silhouettes|commuter|passenger|passengers|someone|somebody|guy|lady|stranger|character|characters|hands?|face|faces)\b/i // KINEO-ELENCO-EPOCA-2710

/** O texto em inglês que o extrator lê: o original (inglês puro) ou a parte traduzida que a rota memoizou (contexto + inglês + nomes). */ // KINEO-ELENCO-EPOCA-2710
export function textoInglesDe(contextoOriginal: string, contextoFiltro: string | null | undefined): { texto: string | null; origem: RelatoElencoEpoca['texto'] } { // KINEO-ELENCO-EPOCA-2710
  const original = String(contextoOriginal ?? '') // KINEO-ELENCO-EPOCA-2710
  if (typeof contextoFiltro !== 'string') return { texto: null, origem: 'sem_traducao' } // KINEO-ELENCO-EPOCA-2710
  if (contextoFiltro === original) return { texto: original, origem: 'ingles' } // KINEO-ELENCO-EPOCA-2710
  if (contextoFiltro.startsWith(original)) { const resto = contextoFiltro.slice(original.length).trim(); return resto ? { texto: semListaDeNomes(resto), origem: 'traduzido' } : { texto: original, origem: 'ingles' } } // KINEO-ELENCO-EPOCA-2710
  return { texto: semListaDeNomes(contextoFiltro), origem: 'traduzido' } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710
/** vocabularioDoAssunto = "<inglês> <nomes separados por espaço>": a lista do fim ("Amna Mishu Baba Noor") não é uma pessoa de 4 nomes. Fica só a prosa (até a última pontuação de frase). */ // KINEO-ELENCO-EPOCA-2710
function semListaDeNomes(ingles: string): string { // KINEO-ELENCO-EPOCA-2710
  const fim = Math.max(ingles.lastIndexOf('.'), ingles.lastIndexOf('!'), ingles.lastIndexOf('?'), ingles.lastIndexOf('…'), ingles.lastIndexOf('۔')) // KINEO-ELENCO-EPOCA-2710
  return fim > 0 ? ingles.slice(0, fim + 1) : ingles // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

/** As cenas do personagem: as cuja FALA (original) cita uma palavra do nome; senão, as da posição das ocorrências no texto. */ // KINEO-ELENCO-EPOCA-2710
export function cenasDoPersonagem(p: PersonagemNomeado, falas: ReadonlyArray<string>): { pelaFala: number[]; porPosicao: number[] } { // KINEO-ELENCO-EPOCA-2710
  if (p.possessivo) return { pelaFala: falas.map((f, i) => falaCitaPessoa(f, p.possessivo!.nucleo) ? i : -1).filter((i) => i >= 0), porPosicao: [] } // KINEO-ELENCO-MARCADOR-2910
  const n = falas.length // KINEO-ELENCO-EPOCA-2710
  const palavras = p.nome.split(' ').filter((w) => !PARTICULAS.has(w.toLowerCase()) && !TITULO_RE.test(w) && w.replace(/[^\p{L}]/gu, '').length >= 3) // KINEO-ELENCO-EPOCA-2710
  const pelaFala = p.nomeado ? falas.map((f, i) => (palavras.some((w) => citaPalavra(f, w)) ? i : -1)).filter((i) => i >= 0) : [] // KINEO-ELENCO-EPOCA-2710
  const porPosicao = [...new Set(p.posicoes.map((r) => Math.min(n - 1, Math.max(0, Math.floor(r * n)))))] // KINEO-ELENCO-EPOCA-2710
  return { pelaFala, porPosicao } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710

export const CLAUSULA_ELENCO = (descricoes: ReadonlyArray<string>, faceless: boolean) => `Named character${descricoes.length > 1 ? 's' : ''} in this shot: ${descricoes.join('; ')} — clearly visible in frame${faceless ? ', seen from behind or in profile, face not readable' : ''}. ` // KINEO-ELENCO-EPOCA-2710

// ═══ KINEO-FICHA-DO-AUTOR-MANDA-1411 v2 [revisor independente 14/11, item D da CEO] ═══════════════════════════════════════════════════════
// O nome da ficha do autor tem de apontar UMA pessoa só da camada: a ficha "John" valia para John Carter E para John Miller. Ficha que casa
// com mais de uma pessoa, ou pessoa que casa com mais de uma ficha, fica sem (a sorteada de sempre). O 1º nome sozinho segue valendo para o
// nome inteiro quando a pessoa é uma só: no corpus, a ficha "Mara" é a da Mara Lindqvist (d2201895) e exigir o nome inteiro devolvia a sorteada
// errada ("in her thirties, shoulder-length dark hair" para a mulher de cinquenta de cabelo curto ruivo). A ficha PARCIAL ficou como está:
// somar idade e cabelo da sorteada errava a mesma Mara (o cabelo sorteado contradiz o texto). Ensaio: docs/ENSAIO-REVISOR-D-1411.md.
function fichaDoAutorDaPessoa(p: PersonagemNomeado, elenco: readonly PersonagemNomeado[], fichas: ReadonlyArray<{ nome: string; canonica: string }> | null | undefined): { nome: string; canonica: string } | undefined {
  const casam = (fichas ?? []).filter((f) => mesmoPersonagem(f.nome, p.nome))
  if (casam.length !== 1) return undefined
  return elenco.filter((o) => mesmoPersonagem(casam[0].nome, o.nome)).length === 1 ? casam[0] : undefined
}
// ═══ fim KINEO-FICHA-DO-AUTOR-MANDA-1411 v2 ═══

/**
 * Elenco nomeado + época + falsos amigos nos prompts FINAIS das cenas (o vetor que alimenta o still FLUX e o clipe), depois do
 * último toque da rota (contrato, eixos, monumento, folha) e antes da moderação, do dry-run e de qualquer POST. Sem nada a fazer:
 * byte a byte.
 */ // KINEO-ELENCO-EPOCA-2710
// KINEO-QUEM-APARECE-2511 — a leitura de quem aparece, inline (esta camada não ganha import): true visível, false ausente, null = a regra de hoje
const mesmaPessoa2511 = (a: string, b: string): boolean => { const x = String(a ?? '').toLowerCase().replace(/^the\s+/, '').trim(); return !!x && x === String(b ?? '').toLowerCase().replace(/^the\s+/, '').trim() }
const presencaNoPlano2511 = (p: { elenco: readonly string[]; planos: ReadonlyArray<ReadonlyArray<string> | null> } | null | undefined, plano: number, nome: string): boolean | null => { if (!p || !p.elenco.some((n) => mesmaPessoa2511(n, nome))) return null; const d = p.planos[plano]; return d ? d.some((n) => mesmaPessoa2511(n, nome)) : null }
export function aplicarElencoEEpoca(args: { // KINEO-ELENCO-EPOCA-2710
  prompts: ReadonlyArray<string> // KINEO-ELENCO-EPOCA-2710
  falas: ReadonlyArray<string> // KINEO-ELENCO-EPOCA-2710
  contextoOriginal: string // KINEO-ELENCO-EPOCA-2710
  contextoFiltro: string | null | undefined // KINEO-ELENCO-EPOCA-2710
  modo: ModoVisualDoElenco // KINEO-ELENCO-EPOCA-2710
  tagFaceless: boolean // KINEO-ELENCO-EPOCA-2710
  /** O template /kids-cartoon está ativo no pedido: conto infantil sem precisar de pista no texto. */ // KINEO-ELENCO-EPOCA-2710
  kidsCartoon?: boolean // KINEO-ELENCO-EPOCA-2710
  /** KINEO-ELENCO-PROVA-DE-GENTE-1211 — nome sem prova de gente fica fora do elenco (lib/cinematic/provaDeGente); ausente = byte a byte o de antes. */
  provaDeGente?: boolean // KINEO-ELENCO-PROVA-DE-GENTE-1211
  /** KINEO-HISTORIA-REAL-1411 — só a estrada clássica dentro do escopo passa; ausente = byte a byte o de antes. anoPorExtenso: a data explícita com o ano escrito trava a época. nomeadoNoElenco: o elenco que o modelo leu JÁ tem gente com nome do autor → esta camada não inventa um protagonista sem nome ("the thief" ao lado de Vincenzo Peruggia). */
  /** KINEO-FICHA-DO-AUTOR-MANDA-1411 [CEO 14/11, dry-run da Earhart] — as fichas que o elenco da rota JÁ tem com a aparência escrita pelo autor
   *  (origem 'autor'). A mesma pessoa aqui ganha ESSA descrição (nunca a sorteada: "long hair in two braids" contra "short curly hair"), e a
   *  cena que já leva a ficha não ganha 2ª descrição. Ausente = byte a byte o de antes. */
  fichasDoAutor?: ReadonlyArray<{ nome: string; canonica: string }> | null // KINEO-FICHA-DO-AUTOR-MANDA-1411
  historiaReal?: { anoPorExtenso?: boolean; nomeadoNoElenco?: boolean; nomesNoElenco?: readonly string[] } | null // KINEO-HISTORIA-REAL-1411 · v2: nomesNoElenco, os nomes da gente nomeada do autor
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 — o elenco semântico aplicado na rota (nomes lidos como personagem + o protagonista); null/ausente = comportamento de sempre. */
  elencoSemantico?: { nomes: ReadonlyArray<string>; protagonista: string } | null
  /** KINEO-QUEM-APARECE-2511 — a leitura de quem aparece: quem ela leu não entra no plano em que ela diz que a pessoa não está. Ausente = o de sempre. */
  presenca?: { elenco: readonly string[]; planos: ReadonlyArray<ReadonlyArray<string> | null> } | null
  /** KINEO-ORIGEM-DO-ELENCO-0311 — de onde é quem está em cena (lib/cinematic/origemDoElenco, por injeção: esta camada segue sem rede); null/ausente = byte a byte o de antes. */
  roupaDaHistoria?: (p: PersonagemNomeado) => string
  origemDoElenco?: {
    descricao: (p: { nome: string; genero: 'man' | 'woman' | null; tipo: string; descricao: string }, povoDaTabela: string | null) => string | null
    frase: (prompt: string) => string
    roupaDaEpoca: (rotulo: string) => string
  } | null
  /** KINEO-EPOCA-POR-CENA-2512 — a época de cada cena (null = cena de hoje). Ausente = a do filme em todas, byte a byte. */
  epocaDaCena?: ReadonlyArray<Epoca | null> | null
}): { prompts: string[]; relato: RelatoElencoEpoca } { // KINEO-ELENCO-EPOCA-2710
  const prompts = args.prompts.map((p) => String(p ?? '')) // KINEO-ELENCO-EPOCA-2710
  const n = prompts.length // KINEO-ELENCO-EPOCA-2710
  const { texto, origem } = textoInglesDe(args.contextoOriginal, args.contextoFiltro) // KINEO-ELENCO-EPOCA-2710
  const epoca = epocaDaHistoria(args.contextoOriginal, { anoPorExtenso: args.historiaReal?.anoPorExtenso === true }) // KINEO-ELENCO-EPOCA-2710 · KINEO-HISTORIA-REAL-1411
  const infantil = historiaInfantil(args.contextoOriginal, texto, args.kidsCartoon === true) // KINEO-ELENCO-EPOCA-2710 — a Amna do conto urdu é menina, não "a woman in her thirties"
  const relato: RelatoElencoEpoca = { versao: ELENCO_EPOCA_VERSAO, texto: origem, epoca: epoca ? { ano: epoca.ano, decada: epoca.decada, rotulo: epoca.rotulo, origem: epoca.origem } : null, cenas_com_epoca: [], elenco: [], ordem_removida: [], falsos_amigos: [], modernidades: [], motivo_sem_elenco: null, historia_infantil: infantil } // KINEO-ELENCO-EPOCA-2710
  if (n === 0) return { prompts, relato } // KINEO-ELENCO-EPOCA-2710
  // C. falsos amigos (antes do elenco: a descrição da Geli já nasce certa; o prompt que dizia jellyfish é consertado) // KINEO-ELENCO-EPOCA-2710
  for (let i = 0; i < n; i++) { const r = corrigirFalsosAmigos(prompts[i], args.contextoOriginal); prompts[i] = r.prompt; for (const t of r.trocas) if (!relato.falsos_amigos.includes(t)) relato.falsos_amigos.push(t) } // KINEO-ELENCO-EPOCA-2710
  // A. elenco nomeado // KINEO-ELENCO-EPOCA-2710
  if (args.tagFaceless) relato.motivo_sem_elenco = 'tag_faceless' // KINEO-ELENCO-EPOCA-2710
  else if (args.modo === 'presenter') relato.motivo_sem_elenco = 'presenter' // KINEO-ELENCO-EPOCA-2710
  else if (texto === null) relato.motivo_sem_elenco = 'sem_traducao' // KINEO-ELENCO-EPOCA-2710
  else { // KINEO-ELENCO-EPOCA-2710
    const faceless = args.modo === 'documentary_faceless' // KINEO-ELENCO-EPOCA-2710
    let elenco = personagensNomeados(texto, epoca, infantil, args.provaDeGente === true) // KINEO-ELENCO-EPOCA-2710 · KINEO-ELENCO-PROVA-DE-GENTE-1211
    // KINEO-PROTAGONISTA-SEEDANCE-0111 — com o elenco semântico aplicado (protagonista nomeado lido pelo sentido): nome que ele NÃO leu como personagem (lugar, empresa, "Lena is gone") não entra
    // KINEO-PROTAGONISTA-SEEDANCE-0111 — em cena, e o protagonista desta camada passa a ser o mesmo (o Skoczuś deixava de ser coadjuvante aqui). Sem elenco semântico: igual, byte a byte.
    if (args.elencoSemantico) { const sem = args.elencoSemantico; elenco = elenco.filter((p) => !p.nomeado || sem.nomes.some((n) => mesmoPersonagem(n, p.nome))); for (const p of elenco) if (p.nomeado) p.protagonista = mesmoPersonagem(sem.protagonista, p.nome) } // KINEO-PROTAGONISTA-SEEDANCE-0111
    // KINEO-ELENCO-MARCADOR-2910 — dono sem nome entra mesmo quando já existe outro personagem (ou outra pessoa nos visuais).
    for (const pessoa of pessoasPossessivas(texto)) {
      if (elenco.some((p) => p.possessivo?.nucleo === pessoa.nucleo)) continue
      elenco.push({ nome: `the ${pessoa.papel}`, nomeado: false, tipo: 'humano', genero: pessoa.genero, descricao: pessoa.descricao, protagonista: false, ocorrencias: 1, posicoes: [pessoa.posicao], possessivo: { nucleo: pessoa.nucleo, objeto: pessoa.objeto } })
    }
    let fichaNasCenasComGente: number[] = [] // KINEO-PROTAGONISTA-DOC-0311
    if (elenco.length === 0) { // KINEO-ELENCO-EPOCA-2710
      const semNomeLido1411 = args.provaDeGente === true ? protagonistaSemNome(texto, epoca, infantil, true) : protagonistaSemNome(texto, epoca, infantil) // KINEO-HISTORIA-REAL-1411 v2
      const nomeadoJaNoElenco1411 = args.historiaReal?.nomeadoNoElenco === true && !!semNomeLido1411 && papelLigadoAoNome1411(texto, semNomeLido1411.nome, args.historiaReal?.nomesNoElenco ?? []) // KINEO-HISTORIA-REAL-1411 v2 [revisor 14/11, bloqueio 1] — o papel só sai quando o texto o LIGA ao nome ("The thief was Vincenzo Peruggia", "Peruggia, the thief"); o ladrão de outro roteiro ao lado do detetive com nome mantém a ficha
      const semNome = nomeadoJaNoElenco1411 ? null : semNomeLido1411 // KINEO-ELENCO-EPOCA-2710 · KINEO-IDEIA-FICHA-ASSUNTO-1211 (A) — "photograph of a person" não é elenco
      // só quando NENHUM prompt mostra gente: o passageiro do último trem sumiu porque as 3 cenas eram plataforma, relógio e trilho // KINEO-ELENCO-EPOCA-2710
      const comGente = prompts.map((p) => GENTE_NO_PROMPT_RE.test(p.replace(/no (?:foreground )?(?:human )?faces?/gi, '').replace(/No people, no human figures and no faces anywhere in this shot\./g, '').replace(/talking head|foreground human face/gi, ''))) // KINEO-PROTAGONISTA-DOC-0311
      if (semNome && !comGente.some(Boolean)) elenco = [semNome]
      // KINEO-PROTAGONISTA-DOC-0311 [TRAVA 8.2 — fundador 03/11 "universalizar"] — o protagonista sem nome JÁ desenhado pelo descritor ("a man" em cada cena)
      // KINEO-PROTAGONISTA-DOC-0311 — virava UM HOMEM DIFERENTE por cena (hansak.th 03/11, Petrov 1983, "One man stopped World War 3…": 3 homens, nota 6,5, 1º filme).
      // KINEO-PROTAGONISTA-DOC-0311 — Agora a ficha fixa dele entra nas cenas que mostram UMA pessoa (multidão fica como está) e o "a man" do plano passa a ser ele.
      else if (semNome) { elenco = [semNome]; fichaNasCenasComGente = prompts.map((p, i) => (UMA_PESSOA_NO_PROMPT_RE.test(p) && !MULTIDAO_NO_PROMPT_RE.test(p) ? i : -1)).filter((i) => i >= 0); if (fichaNasCenasComGente.length === 0) { elenco = []; relato.motivo_sem_elenco = 'protagonista_sem_nome_ja_em_cena' } } // KINEO-PROTAGONISTA-DOC-0311 // KINEO-ELENCO-EPOCA-2710
      else relato.motivo_sem_elenco = nomeadoJaNoElenco1411 ? 'gente_nomeada_no_elenco' : semNome ? 'protagonista_sem_nome_ja_em_cena' : 'sem_personagem' // KINEO-ELENCO-EPOCA-2710 · KINEO-HISTORIA-REAL-1411
    } // KINEO-ELENCO-EPOCA-2710
    // KINEO-ORIGEM-DO-ELENCO-0311 — o personagem lido do texto ganha a origem que o texto prova (e perde o povo da tabela de lugares, quando discorda)
    if (args.origemDoElenco) { const povoTabela = povoDaHistoria(texto)?.povo ?? null; for (const p of elenco) { if (p.tipo !== 'humano') continue; const nova = args.origemDoElenco.descricao(p, povoTabela); if (nova) p.descricao = nova } } // KINEO-ORIGEM-DO-ELENCO-0311
    const porCena: string[][] = prompts.map(() => []) // KINEO-ELENCO-EPOCA-2710
    for (const p of elenco) { // KINEO-ELENCO-EPOCA-2710
      const fichaDoAutor = p.tipo === 'humano' ? fichaDoAutorDaPessoa(p, elenco, args.fichasDoAutor) : undefined // KINEO-FICHA-DO-AUTOR-MANDA-1411 v2 — o nome aponta UMA pessoa só
      if (fichaDoAutor) p.descricao = fichaDoAutor.canonica // KINEO-FICHA-DO-AUTOR-MANDA-1411 — a aparência escrita pelo autor manda sobre a sorteada
      const vestir = () => {
        if (!fichaDoAutor && args.roupaDaHistoria && p.tipo === 'humano') p.descricao = args.roupaDaHistoria(p)
      }
      const presente = prompts.map((pr) => (p.nomeado ? p.nome.split(' ').filter((w) => !TITULO_RE.test(w) && !PARTICULAS.has(w.toLowerCase())).some((w) => citaPalavra(pr, w)) : p.possessivo ? cenaMostraPessoa(pr, p.possessivo.nucleo) : citaPalavra(pr, p.nome.split(' ').pop() ?? p.nome))) // KINEO-ELENCO-MARCADOR-2910 — "girl's teddy" no prompt não prova menina visível.
      const { pelaFala, porPosicao } = cenasDoPersonagem(p, args.falas) // KINEO-ELENCO-EPOCA-2710
      const alvo = fichaNasCenasComGente.length > 0 && !p.nomeado ? fichaNasCenasComGente : p.possessivo ? pelaFala : pelaFala.length > 0 ? pelaFala : porPosicao.length > 0 ? porPosicao : [0] // KINEO-ELENCO-MARCADOR-2910 // KINEO-PROTAGONISTA-DOC-0311 — protagonista sem nome já em cena: as cenas de uma pessoa
      const jaPresente = presente.some(Boolean) // KINEO-ELENCO-EPOCA-2710
      const inseridas: number[] = [] // KINEO-ELENCO-EPOCA-2710
      // protagonista ausente de TODO prompt: entra em todas as cenas-alvo; coadjuvante: nas cenas-alvo em que não está // KINEO-ELENCO-EPOCA-2710
      if (!p.nomeado) for (const i of fichaNasCenasComGente) presente[i] = false // KINEO-PROTAGONISTA-DOC-0311 — já desenhado como "a man": a ficha entra assim mesmo (jaPresente já foi lido acima)
      for (const i of alvo) if (!presente[i] && porCena[i].length < ELENCO_EPOCA_MAX_POR_CENA) { // KINEO-ELENCO-MARCADOR-2910
        if (presencaNoPlano2511(args.presenca, i, p.nome) === false) continue // KINEO-QUEM-APARECE-2511: o plano que o roteiro pede sem a pessoa não a recebe
        if (marcadaSemGente1411(prompts[i])) continue // KINEO-QUEM-ESTA-NA-CENA-1411 v2 — cena marcada sem gente não recebe ninguém
        const objeto = p.possessivo ? pessoasPossessivas(args.falas[i]).find((dono) => dono.nucleo === p.possessivo!.nucleo)?.objeto : null // KINEO-ELENCO-MARCADOR-2910
        if (!inseridas.length) vestir()
        porCena[i].push(`${p.descricao}${objeto ? ` ${objeto}` : ''}`); inseridas.push(i) // KINEO-ELENCO-MARCADOR-2910
      } // KINEO-ELENCO-MARCADOR-2910
      const primeira1411 = MARCA_MANDA_NA_EPOCA_1411 === 'all' ? prompts.findIndex((pr) => !marcadaSemGente1411(pr)) : 0 // KINEO-QUEM-ESTA-NA-CENA-1411 v2 — a 1ª cena NÃO marcada
      if (p.protagonista && inseridas.length === 0 && !jaPresente && primeira1411 >= 0 && porCena[primeira1411].length < ELENCO_EPOCA_MAX_POR_CENA) { vestir(); porCena[primeira1411].push(p.descricao); inseridas.push(primeira1411) } // KINEO-ELENCO-EPOCA-2710 // KINEO-QUEM-ESTA-NA-CENA-1411 v2
      relato.elenco.push({ nome: p.nome, nomeado: p.nomeado, tipo: p.tipo, protagonista: p.protagonista, descricao: p.descricao, cenas_pela_fala: pelaFala.map((i) => i + 1), cenas_inseridas: inseridas.map((i) => i + 1), ja_presente: jaPresente }) // KINEO-ELENCO-EPOCA-2710
    } // KINEO-ELENCO-EPOCA-2710
    for (let i = 0; i < n; i++) { // KINEO-ELENCO-EPOCA-2710
      if (porCena[i].length === 0) continue // KINEO-ELENCO-EPOCA-2710
      let p = prompts[i] // KINEO-ELENCO-EPOCA-2710
      if (ORDEM_PROTAGONISTA_RE.test(p)) { p = p.replace(ORDEM_PROTAGONISTA_RE, ''); relato.ordem_removida.push(i + 1) } // KINEO-ELENCO-EPOCA-2710 — "qualquer outra pessoa vira o protagonista" expulsaria quem entra agora
      p = p.replace(CLAUSULA_SEM_GENTE_RE, '') // KINEO-ELENCO-EPOCA-2710
      const clausula = porCena[i].some((d) => /^(?:a|an)\s/.test(d)) ? CLAUSULA_ELENCO(porCena[i], faceless).replace(/^Named character/, 'Character') : CLAUSULA_ELENCO(porCena[i], faceless) // KINEO-ELENCO-MARCADOR-2910 — papel sem nome nunca recebe o rótulo "Named".
      if (p.length + clausula.length <= ELENCO_EPOCA_TETO_PROMPT) prompts[i] = clausula + p // KINEO-ELENCO-EPOCA-2710
      else { prompts[i] = p; for (const e of relato.elenco) e.cenas_inseridas = e.cenas_inseridas.filter((c) => c !== i + 1) } // KINEO-ELENCO-EPOCA-2710 — sem espaço: nada entra, o relato diz
    } // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  // KINEO-ORIGEM-DO-ELENCO-0311 — cena com gente sem ficha (documentário, elenco vazio): a frase da origem na frente. É condicional ("any person shown"): nunca põe gente onde não há. Tag [faceless] e apresentador ficam fora.
  const origemNaCena = args.origemDoElenco && !args.tagFaceless && args.modo !== 'presenter' ? args.origemDoElenco : null // KINEO-ORIGEM-DO-ELENCO-0311
  if (origemNaCena) for (let i = 0; i < n; i++) { // KINEO-ORIGEM-DO-ELENCO-0311
    const semNegacao = prompts[i].replace(/no (?:foreground )?(?:human )?faces?/gi, '').replace(/talking head|foreground human face/gi, '') // KINEO-ORIGEM-DO-ELENCO-0311 — a mesma limpeza do protagonista sem nome
    if (prompts[i].includes('No people, no human figures and no faces anywhere in this shot') || !(GENTE_NO_PROMPT_RE.test(semNegacao) || MULTIDAO_NO_PROMPT_RE.test(semNegacao) || PESSOA_RE.test(semNegacao))) continue // KINEO-ORIGEM-DO-ELENCO-0311
    const frase = origemNaCena.frase(prompts[i]) // KINEO-ORIGEM-DO-ELENCO-0311
    if (frase && prompts[i].length + frase.length <= ELENCO_EPOCA_TETO_PROMPT) prompts[i] = frase + prompts[i] // KINEO-ORIGEM-DO-ELENCO-0311 · KINEO-ELENCO-EPOCA-2710 (mesmo teto)
  } // KINEO-ORIGEM-DO-ELENCO-0311
  // B. época em toda cena (gente, veículo ou interior de qualquer cena precisa da década); o objeto de hoje que o descritor escreveu sai antes // KINEO-ELENCO-EPOCA-2710
  const vestirCena2512 = (i: number, epoca: Epoca) => { // KINEO-EPOCA-POR-CENA-2512 — o mesmo passo de sempre, com a época que a cena recebe
    const t = trocarModernidades(prompts[i], epoca) // KINEO-ELENCO-EPOCA-2710
    for (const x of t.trocas) if (!relato.modernidades.includes(x)) relato.modernidades.push(x) // KINEO-ELENCO-EPOCA-2710
    const r = aplicarEpoca(t.prompt, epoca) // KINEO-ELENCO-EPOCA-2710
    // KINEO-ORIGEM-DO-ELENCO-0311 — a lista de roupa da década é ocidental (fedoras, trench coats: o chapéu do Onoda): com origem na cena, o figurino é o do lugar e do papel, na mesma década
    if (args.origemDoElenco && r.aplicada === 'longa' && r.prompt.includes('natural features of ')) r.prompt = r.prompt.replace(`wears ${pistasDaEpoca(epoca).roupa} (`, `wears ${args.origemDoElenco.roupaDaEpoca(epoca.rotulo)} (`) // KINEO-ORIGEM-DO-ELENCO-0311
    prompts[i] = r.prompt // KINEO-ELENCO-EPOCA-2710
    if (r.aplicada === 'longa' || r.aplicada === 'curta') relato.cenas_com_epoca.push(i + 1) // KINEO-ELENCO-EPOCA-2710
  } // KINEO-ELENCO-EPOCA-2710
  if (args.epocaDaCena) args.epocaDaCena.slice(0, n).forEach((daCena, i) => { if (daCena) vestirCena2512(i, daCena) }) // KINEO-EPOCA-POR-CENA-2512 — cena de hoje (null) fica sem época
  else if (epoca) for (let i = 0; i < n; i++) { // KINEO-ELENCO-EPOCA-2710
    vestirCena2512(i, epoca)
  }
  return { prompts, relato } // KINEO-ELENCO-EPOCA-2710
} // KINEO-ELENCO-EPOCA-2710
