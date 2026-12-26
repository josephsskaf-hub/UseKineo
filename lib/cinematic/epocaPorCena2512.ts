// KINEO-EPOCA-POR-CENA-2512 — o filme levava UM ano, o primeiro do texto, carimbado em todas as cenas: num filme de várias histórias a cena de 1518 foi ao motor como
// "Period setting: 1971" e saiu com roupa dos anos 70; a Times Square de 1907 emprestou o ano à cena de 1942 e à de hoje. Medido em 21 dias: dos 14 filmes com um ano
// só e certo, nenhum foi marcado com época errada. Por isso a FRASE de época não muda; muda só qual ano cada cena recebe.
// A data da cena: a da marcação dela; senão a da fala; "modern", "today" ou "now" na marcação (ou "Today…" abrindo a fala) tira a época; sem nada, vale a da cena
// anterior. Filme sem data, ou com uma data só: null, e tudo segue byte a byte. O ano preso a um objeto ("a coin from 1888") não data a cena (dataDoTrecho).
import { dataDoTrecho } from './epocaVisual2411'

export type ModoEpocaPorCena2512 = 'off' | 'public'
/** 'off' = um ano para o filme inteiro, como antes, byte a byte. */
export const EPOCA_POR_CENA_2512: ModoEpocaPorCena2512 = 'public'
export const EPOCA_POR_CENA_2512_VERSAO = 'epoca_por_cena_2512_v1'
export const HOJE_2512 = 'hoje'

const MES = 'january|february|march|april|may|june|july|august|september|october|november|december|janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|enero|febrero|marzo|mayo|junio|julio|septiembre|octubre|noviembre|diciembre|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|januar|februar|märz|juni|juli|oktober|dezember|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря'
const MES_E_ANO = new RegExp(`(?<![\\p{L}])(?:${MES})(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?,?\\s+(?:de\\s+|of\\s+)?(?=(?:1\\d|20)\\d{2}(?!\\d))`, 'giu')
/** "1917. The empire falls", "«1917:": o ano sozinho que abre a frase. */
const ANO_ABRE_A_FRASE = /(?:^|[.!?…:;«“"(\n])\s*((?:1\d|20)\d{2})(?=\s*(?:[.,:;!»”")—–-]|год|г\.|$))/iu
/** "closed since 1963" diz há quanto tempo, não quando a cena acontece. */
const DESDE = /(?<![\p{L}])(?:since|desde|depuis|seit)\s+(?:(?:the|o|el|en|em|early|late)\s+)?(?:1\d|20)\d{2}(?!\d)/giu
const HOJE_NA_MARCA = /(?<![\p{L}])(?:modern(?:[- ]day)?|present[- ]day|contemporary|nowadays|today(?:['’]s)?|now|current[- ]day|hoje|atual|atualmente|moderno|moderna|hoy|actualmente|(?:mundo|ciudad|época|vida) actual|aujourd['’]hui|heute)(?![\p{L}])/giu
/** "Back then…" depois de uma cena de hoje: volta para a última data. */
const NAQUELE_TEMPO = /(?<![\p{L}])(?:back then|at th(?:e|at) time|in those days|in that era|naquela época|naquele tempo|naqueles dias|en aquella época|en aquel(?:los)? (?:entonces|tiempos?|días)|à (?:l['’]|cette )époque|damals)(?![\p{L}])/iu
/** "In 1518, people danced": o leitor de quantidade lia "1518, people" como medida. */
const ANO_E_GENTE = /(?<![\p{L}\p{N}$€£.,])((?:1\d|20)\d{2}),\s+(?=\p{L})|(?<=(?<![\p{L}])(?:in|em|en) )((?:1\d|20)\d{2})\s+(?=(?:people|pessoas|personas)(?![\p{L}]))/giu
const HOJE_NA_FALA = /(?:^\s*|[.!?…]["”']?\s+)(?:today|nowadays|these days|hoje(?: em dia)?|hoy(?: en día)?|aujourd['’]hui|heutzutage)(?![\p{L}'’])/giu
/** "Today was the last day before the wall", "Hoje era dia de festa": quem conta está no passado, e a cena continua na época. */
const HOJE_NO_PASSADO = /^,?\s+(?:(?!(?:what|that|which|who|where|o que|lo que|ce qui)(?!\p{L}))(?:(?:the|an?|his|her|their|my|our|no|os?|as?|el|la|los|las|le|les|un|una|une|uma?|seu|sua|su)\s+)?[\p{L}'’-]+\s+){0,1}?(?:was|were|had|did|era|eram|foi|foram|estava|estavam|havia|tinha|eran|fue|fueron|estaba|estaban|había|habían|était|étaient|fut|furent|avait|avaient)(?!\p{L})/iu
/** O programa ou o jornal com esse nome: "Today Show went live", "Today printed the photo", "a stack of USA Today". */
const NOME_HOJE_DEPOIS = /^\s+(?:show|programme|(?:newspaper|magazine)\s+(?:printed|published|reported|ran|sent|put)|(?:printed|published|reported|ran|aired|broadcast|went|publicou|noticiou|estampou|publicó|informó|publia|titra)(?!\p{L}))(?!\p{L})/iu
const NOME_HOJE_ANTES = /(?<!\p{L})(?:usa|psychology|christianity|history|the|jornal|periódico|diario|revista|newspaper|magazine)\s+$/iu
/** Palavra de outra língua numa marcação em inglês, com "newspaper" ao lado: "newsstand selling Heute newspaper" é o título. "Today newspaper vendors…" não é. */
const JORNAL_DE_FORA = /^\s+(?:newspaper|magazine|paper|cover)(?!\p{L})/iu
/** Aspa simples é também apóstrofo: "Don't", "the soldiers' line", "the '40s", "'til dawn" não abrem nem fecham fala. */
const ABRE_SIMPLES = /(?<![\p{L}\p{N}'’])['‘](?=\p{L})(?!(?:til|tis|twas|twere|cause|bout|round|neath|n)(?![\p{L}]))/giu
/** "told 'em" é a contração inglesa; "disse: 'Em frente. …'" é a preposição: só abre fala depois de quem a apresenta, e só com fecho. */
const EM_CONTRAIDO = /^['‘]em(?!\p{L})/iu
const ANTES_DA_FALA = /(?:^|[:,—–]|(?<!\p{L})(?:disse|diz|gritou|grita|respondeu|dijo|gritó|said|says|shouted|shouts|yelled|cried|whispered|whispers|asked|asks|replied|answered|screamed|called|wrote|writes|told \p{L}+))\s*$/iu
function semAspaSimples(t: string, apaga: (s: string) => string): string {
  let saida = '', de = 0
  for (const m of t.matchAll(ABRE_SIMPLES)) {
    if (m.index < de) continue
    const em = EM_CONTRAIDO.test(t.slice(m.index)), apresentada = m.index > 0 && ANTES_DA_FALA.test(t.slice(0, m.index))
    if (em && !apresentada) continue
    const linha = t.indexOf('\n', m.index), fim = linha < 0 ? t.length : linha
    // fecha onde a palavra acaba (com a pontuação dentro ou fora da aspa); "soldiers' line" só fecha se não houver outra adiante
    const fechos = [...t.slice(m.index + 1, fim).matchAll(/(?<=[\p{L}\p{N}.!?,…])['’](?![\p{L}\p{N}])/gu)].map((x) => m.index + 1 + x.index)
    const posse = (i: number) => /s$/iu.test(t.slice(0, i)) && /^\s+\p{Ll}/u.test(t.slice(i + 1))
    const k = fechos.find((i) => !posse(i)) ?? fechos.at(-1) ?? (apresentada && !em ? fim - 1 : -1)
    if (k < 0) continue
    saida += t.slice(de, m.index) + apaga(t.slice(m.index, k + 1)); de = k + 1
  }
  return saida + t.slice(de)
}
/** "He shouted: Hold fast! Today we sail!": sem aspa, a fala vai enquanto a frase termina gritando. */
const GRITO_SEM_ASPA = /((?<!\p{L})(?:shouted|shouts|yelled|yells|cried|cries|screamed|screams|roared|gritou|grita|gritó|cria|crie|rief|ruft|schrie|крикнул|закричал|צעק)\s*:\s*)((?:[^"“„«'‘.!?\n][^.!?\n]*!+\s*)+)/giu
/** A aspa reta abre fala: antes dela não há letra nem número, e depois não há espaço. */
const abreReta = (t: string, i: number): boolean => !/[\p{L}\p{N}]$/u.test(t.slice(Math.max(0, i - 2), i)) && /\S/.test(t[i + 1] ?? '')
/** As aspas que abrem e fecham na mesma linha, da esquerda para a direita. Cada fecho é procurado uma vez só: aspa aberta mil vezes e nunca fechada não recomeça a busca, e a fala longa vai até onde fecha de verdade. */
export function apagaPares2512(t: string, apaga: (s: string) => string): string {
  const procura = (fechos: string) => { let p = 0; return (de: number): number => { if (p < de) p = de; while (p < t.length && t[p] !== '\n' && !fechos.includes(t[p])) p++; return p < t.length && t[p] !== '\n' ? p : -1 } }
  const fecho: Record<string, (de: number) => number> = { '“': procura('”"'), '„': procura('“”"'), '«': procura('»'), '»': procura('«»'), '"': procura('"') }
  let saida = '', de = 0
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; if (!(c in fecho) || (c === '"' && !abreReta(t, i))) continue
    const k = fecho[c](i + 1); if (k < 0 || (c === '»' && t[k] !== '«')) continue
    saida += t.slice(de, i) + apaga(t.slice(i, k + 1)); de = k + 1; i = k
  }
  return saida + t.slice(de)
}
/** A aspa que abre e não fecha nesta parte: dela até o fim do texto. */
function apagaAberta(t: string, apaga: (s: string) => string): string {
  const z = Math.max(...['”', '»', '"', '\n'].map((c) => t.lastIndexOf(c))), adiante = t.slice(z + 1).search(/[“„«]/u), i = t[z] === '"' && abreReta(t, z) ? z : adiante < 0 ? -1 : z + 1 + adiante
  return i < 0 ? t : t.slice(0, i) + apaga(t.slice(i))
}
/** O texto com o miolo das aspas apagado, no mesmo comprimento: "Hold the line. Today we fight!" é o que o soldado diz em 1942, não a data da cena. Fala toda entre aspas é a própria narração, e fica. */
export function semAspas2512(texto: string): string {
  const t = String(texto ?? '')
  const apaga = (s: string) => s.replace(/[^\s]/gu, '·')
  if (/^\s*(?:(?:narrator|narration|voice-?over|vo|narração|narrador|locução|locutor|narrateur|erzähler|hook|payoff)\s*:\s*)?["“„«»][^"“”„«»]*["”“»«][.!?…]?\s*$/iu.test(t)) return t.replace(/^\s*(?:[\p{L}-]+\s*:\s*)?["“„«»]/u, (m) => ' '.repeat(m.length))
  // par fechado; depois, a aspa que abre e não fecha nesta parte; depois, a que fecha e abriu na parte anterior
  return apagaAberta(apagaPares2512(semAspaSimples(t, apaga).replace(GRITO_SEM_ASPA, (_m, a: string, b: string) => a + apaga(b)), apaga), apaga)
    .replace(/^[^“„«"\n]*(?:[”»]|(?<=[.!?…,])"(?=\s|$))/u, apaga)
}
/** Alguma frase abre por "hoje" como data da cena? `texto` já sem o miolo das aspas. */
const abrePorHoje = (texto: string): boolean => [...texto.matchAll(HOJE_NA_FALA)].some((m) => { const depois = texto.slice(m.index + m[0].length); return !HOJE_NO_PASSADO.test(depois) && !NOME_HOJE_DEPOIS.test(depois) })
/** A marcação diz que a cena é de hoje? Nome de programa ou de jornal não diz. */
const marcaDeHoje = (texto: string): boolean => [...semAspas2512(texto).matchAll(HOJE_NA_MARCA)].some((m) => !/^(?:today|hoje|hoy|heute)$/iu.test(m[0]) || (!NOME_HOJE_DEPOIS.test(texto.slice(m.index + m[0].length)) && !(!/^today$/iu.test(m[0]) && JORNAL_DE_FORA.test(texto.slice(m.index + m[0].length))) && !NOME_HOJE_ANTES.test(texto.slice(0, m.index)) && !/^\s+(?:nacht|abend|morgen|früh)(?!\p{L})/iu.test(texto.slice(m.index + m[0].length))))

function leData(texto: string): string {
  const t = String(texto ?? '').replace(DESDE, ' ').replace(MES_E_ANO, 'in ').replace(ANO_E_GENTE, (_m, a, b) => `${a ?? b} , `)
  const d = dataDoTrecho(t) || (ANO_ABRE_A_FRASE.exec(t)?.[1] ?? '')
  return /^20[1-9]\d/.test(d) ? HOJE_2512 : d
}
/** "1907", "44 BC", "1970s", "11th century", HOJE_2512 ou '' (não diz). Ano de 2010 em diante é hoje. */
export function dataDaCena2512(marca: string, fala: string, falaSemAspas = semAspas2512(fala)): string {
  const daMarca = leData(marca)
  if (daMarca) return daMarca
  if (marcaDeHoje(String(marca ?? ''))) return HOJE_2512
  return leData(fala) || (abrePorHoje(falaSemAspas) ? HOJE_2512 : '')
}

const ITEM = /^(?:(?:number|número|numero|nummer|#|n[ºo°]\.?)\s*)?(?:one|two|three|four|five|six|seven|eight|nine|ten|um|dois|três|quatro|cinco|uno|dos|tres|cuatro|eins|zwei|drei|vier|fünf|un|deux|trois|quatre|cinq|\d{1,2})\s*[.:)]/iu
const frasesDe = (t: string): string[] => String(t ?? '').trim().split(/(?<=[.!?…]["”'»]?)\s+/u).filter((f) => f.trim())
const limpa = (t: string) => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export interface FraseDatada2512 { texto: string; data: string }
/** `cenas`, `partes` e cada frase das cenas com a sua data; HOJE_2512 = sem época. */
export interface EpocasDoFilme2512 { cenas: string[]; partes: string[]; frases: FraseDatada2512[][]; variasDatas: boolean }

/** A data de cada cena, parte e frase do roteiro. null = nada a mudar. `grupos` = as partes que cada cena conta (null quando não se sabe). */
export function epocasDoFilme2512(a: {
  partes: ReadonlyArray<{ voiceover: string; pexelsQuery: string }>; falas: readonly string[]; grupos: number[][] | null
}, modo: ModoEpocaPorCena2512 = EPOCA_POR_CENA_2512): EpocasDoFilme2512 | null {
  if (modo !== 'public' || a.falas.length === 0) return null
  const comPartes = Boolean(a.grupos && a.grupos.length === a.falas.length && a.partes.length)
  const unidades = comPartes ? a.partes.map((p) => ({ marca: p.pexelsQuery, fala: p.voiceover })) : a.falas.map((fala) => ({ marca: '', fala }))
  const frases = unidades.flatMap((u, k) => {
    const daMarca = dataDaCena2512(u.marca, '')
    const f = frasesDe(u.fala), limpo = semAspas2512(u.fala)
    let cursor = 0 // as aspas podem atravessar várias frases: apaga-se na parte inteira, e cada frase leva o seu pedaço
    return (f.length ? f : ['']).map((texto) => { const i = Math.max(cursor, String(u.fala ?? '').indexOf(texto, cursor)); cursor = i + texto.length; return { texto, k, data: daMarca || dataDaCena2512('', texto, limpo.slice(i, cursor)), item: ITEM.test(texto) } })
  })
  const primeira = frases.find((f) => f.data && f.data !== HOJE_2512)?.data
  if (!primeira) return null
  if (frases.filter((f) => f.item).length >= 2) {
    // lista numerada: cada item é outra história. A data dele vale para o item inteiro (o título vem antes dela); item sem data fica sem época, nunca com a do vizinho.
    let ini = 0
    for (let i = 1; i <= frases.length; i++) if (i === frases.length || frases[i].item) {
      const doItem = frases.slice(ini, i)
      let atual = doItem.find((f) => f.data)?.data ?? HOJE_2512
      for (const f of doItem) { if (f.data) atual = f.data; f.data = atual }
      ini = i
    }
  } else {
    let atual = primeira, ultima = primeira // antes da 1ª data, a do filme, como sempre foi
    for (const f of frases) { if (f.data) atual = f.data; else if (NAQUELE_TEMPO.test(f.texto)) atual = ultima; if (atual !== HOJE_2512) ultima = atual; f.data = atual }
  }
  // "19th century" ou "1970s" num filme que diz 1871 ou 1970: vale o ano dito, que é mais preciso e é o que o motor já recebia
  const anos = [...new Set([...frases.map((f) => f.data), ...unidades.map((u) => leData(u.fala))].filter((d) => /^\d{4}$/.test(d)))]
  const fina = (d: string): string => {
    const seculo = /^(\d{1,2})(?:st|nd|rd|th) century$/.exec(d), decada = /^(\d{3})0s$/.exec(d)
    return (seculo ? anos.find((x) => Math.ceil(Number(x) / 100) === Number(seculo[1])) : decada ? anos.find((x) => x.startsWith(decada[1])) : undefined) ?? d
  }
  for (const f of frases) f.data = fina(f.data)
  const lida = (k: number) => fina(dataDaCena2512(unidades[k].marca, unidades[k].fala))
  const daUnidade = (k: number) => lida(k) || maisFalada(frases.filter((f) => f.k === k))
  const partes = a.partes.length && comPartes ? unidades.map((_, k) => daUnidade(k)) : []
  const grupos = comPartes ? a.grupos! : a.falas.map((_, i) => [i])
  const cenas = grupos.map((g) => daUnidade(g.find((k) => lida(k)) ?? g[0]))
  const porCena = grupos.map((g) => frases.filter((f) => g.includes(f.k)).map(({ texto, data }) => ({ texto, data })))
  return { cenas, partes, frases: porCena, variasDatas: new Set([...cenas, ...partes, ...frases.map((f) => f.data)]).size > 1 }
}

function maisFalada(frases: readonly FraseDatada2512[]): string {
  const peso = new Map<string, number>()
  for (const f of frases) peso.set(f.data, (peso.get(f.data) ?? 0) + Math.max(1, limpa(f.texto).split(' ').length))
  return [...peso].sort((x, y) => y[1] - x[1])[0]?.[0] ?? ''
}

/** A data de um plano que mostra só um pedaço da fala da cena. '' = o pedaço não foi achado: fica a da cena. */
export function dataDoPedaco2512(frases: readonly FraseDatada2512[] | null | undefined, pedaco: string): string {
  const p = limpa(pedaco)
  if (!frases?.length || !p) return ''
  const dita = dataDaCena2512('', pedaco)
  const dentro = frases.filter((f) => { const t = limpa(f.texto); return t && (p.includes(t) || t.includes(p)) })
  return dentro.length ? (dita && dentro.some((f) => f.data === dita) ? dita : maisFalada(dentro)) : ''
}

/** O texto de onde os escritores de época de sempre leem a data desta cena ('' = cena de hoje). */
export const contextoDaData2512 = (data: string): string => (data && data !== HOJE_2512 ? `in ${data}` : '')

const TRAVA = /,?\s*period piece set strictly in (?:the year )?[^:.,;]+(?::\s*(?:every person, building, street, vehicle and object belongs to that exact time[^.]*?as it really looked then|only the things this shot describes, each exactly as it looked at that time))?;?/giu
const CARIMBO = /\s*Period setting: [^.]+\./giu
const ROUPA = /\s*People in the shot wear period-accurate [^.]+\.|\s*Street vehicles in the shot are [^.]+\./giu

const MARCO_DATADO = /(Setting: )([^.]*?),? as it looked in (?:the )?([^,.]+)(?:, with the buildings, signs, street lamps and vehicles of that time)?(?=\.)/iu
const MARCO_DE_HOJE = /(Setting: )([^.(]*?) \(the real, recognizable landmark, accurately depicted\)(?=\.)/iu
/** O marco do plano na data do plano: "as it looked in 1907" vira 1942, ou a frase de sempre na cena de hoje. Marco com descrição própria não muda. */
function trocarMarco2512(p: string, data: string): string {
  const datado = MARCO_DATADO.exec(p), hoje = datado ? null : MARCO_DE_HOJE.exec(p)
  if (data === HOJE_2512) return datado ? p.replace(MARCO_DATADO, (_m, s, nome) => `${s}${nome} (the real, recognizable landmark, accurately depicted)`) : p
  if (datado ? datado[3].trim() === data : !hoje) return p
  return p.replace(datado ? MARCO_DATADO : MARCO_DE_HOJE, (_m, s, nome) => `${s}${marcoNaData2512(`${nome}${nome.includes(',') ? ',' : ''}`, data)}`)
}

/** O plano curto já montado (parte juntada numa cena de outra data): troca o carimbo, no mesmo lugar. Sem carimbo e sem data: o mesmo texto. */
export function trocarCarimbo2512(plano: string, data: string): string {
  const original = String(plano ?? '')
  const p = data ? trocarMarco2512(original, data) : original
  const anos = [...p.matchAll(/(?:period piece set strictly in (?:the year )?|Period setting: )([^:.,;(]+)/giu)].map((m) => m[1].trim())
  if (!data || (data === HOJE_2512 ? !anos.length : anos.length > 0 && anos.every((a) => a.toLowerCase() === data.toLowerCase()))) return p
  const novo = data === HOJE_2512 ? '' : `Period setting: ${data}${/^(?:1[89]|20)\d{2}$/.test(data) ? ` (${data.slice(0, 3)}0s)` : ''}.`
  const noLugar = novo !== '' && /Period setting: [^.]+\./iu.test(p)
  const limpo = (noLugar ? p.replace(/Period setting: [^.]+\./iu, '\u0001') : p).replace(TRAVA, '').replace(ROUPA, '').replace(CARIMBO, ' ').replace(/([.!?])\s*[.,](?=\s)/g, '$1').replace(/\s{2,}/g, ' ').trim()
  if (!novo) return limpo
  if (noLugar) return limpo.replace('\u0001', novo)
  const meio = /^(?:(?:Photoreal|3D animated|Anime|Illustrated|Black and white noir) film|Film visual medium: .+?)\. /u.exec(limpo)?.[0] ?? ''
  return `${meio}${novo} ${limpo.slice(meio.length)}`
}

/** O marco real, como era na data da cena. Cena de hoje ou sem data: a frase de sempre. */
export const marcoNaData2512 = (nome: string, data: string | null | undefined): string | null =>
  data && data !== HOJE_2512 ? `${nome} as it looked in ${/century$/.test(data) ? 'the ' : /s$/.test(data) ? 'the ' : ''}${data}, with the buildings, signs, street lamps and vehicles of that time` : null
