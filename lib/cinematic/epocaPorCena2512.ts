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
// "Im Jahr 1961 stand die Uhr still": o leitor de ano só conhecia inglês, português e parte do espanhol. O ano vale com o marcador da língua colado nele; número solto pode ser preço ou distância.
const A4 = '((?:1\\d|20)\\d{2})(?![\\d.,]\\d|\\d)'
const MEDIDA = '(?!\\.?\\s*(?:%|[$€£₪₽]|(?:euros?|dollars?|dólar\\p{L}*|dollar[oi]|mark|franken|złot\\p{L}*|zł|руб\\p{L}*|доллар\\p{L}*|евро|שקל\\p{L}*|דולר\\p{L}*|אירו|meter[ns]?|metr\\p{L}*|mètres?|метр\\p{L}*|מטר\\p{L}*|kilo\\p{L}*|chilo\\p{L}*|кило\\p{L}*|קילו\\p{L}*|km|kg|menschen|leute|person[ea]|gente|osób|ludzi|людей|человек|איש|אנשים|soldat\\p{L}*|солдат\\p{L}*|חיילים|schritte?|passi|kroków|шагов|צעדים|mal|volte|razy|раз|פעמים|\\p{L}+(?:ים|ות)|stück|stunden|ore|godzin|часов|שעות|raum|haus)(?!\\p{L})))'
const ANO_COM_MARCADOR: readonly RegExp[] = [
  `(?:im\\s+jahre?|im\\s+(?:(?:frühen|späten|kalten|heißen)\\s+)?(?:sommer|winter|herbst|frühling|frühjahr|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)(?:\\s+des\\s+jahres)?|anno)\\s+${A4}`,
  `(?:nel(?:\\s+lontano)?|nell['’]\\s*anno|(?:nell['’]|nella\\s+|nel\\s+|in\\s+)(?:estate|inverno|autunno|primavera|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\\s+del(?:l['’]anno)?)?)\\s+${A4}`,
  `(?:w(?:\\s+roku)?|(?:latem|zimą|wiosną|jesienią|(?:we?\\s+)?(?:styczniu|lutym|marcu|kwietniu|maju|czerwcu|lipcu|sierpniu|wrześniu|październiku|listopadzie|grudniu)))\\s+${A4}(?:\\s+(?:roku|r\\.))?`,
  `(?:во?|(?:летом|зимой|весной|осенью|(?:в\\s+)?(?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре)))\\s+${A4}(?=\\s*(?:год[ау]|г\\.|-м|,|[.!?]?$))(?:\\s*(?:год[ау]|г\\.|-м(?:\\s+году)?))?`,
  `(?:בשנת\\s+|ב[-־–]?|(?:בקיץ|בחורף|באביב|בסתיו|בינואר|בפברואר|במרץ|במרס|באפריל|במאי|ביוני|ביולי|באוגוסט|בספטמבר|באוקטובר|בנובמבר|בדצמבר)\\s+(?:של\\s+)?(?:שנת\\s+)?)${A4}`,
  `(?:en\\s+el\\s+año(?:\\s+de)?|en\\s+(?:el\\s+)?(?:verano|invierno|otoño|primavera)\\s+del?|en\\s+l['’]an(?:née)?|(?:pendant|durant|à)\\s+l['’](?:été|hiver|automne)(?:\\s+de)?|(?:in|tijdens)\\s+(?:het\\s+jaar|de\\s+(?:zomer|winter|herfst|lente)\\s+van))\\s+${A4}`,
].map((r) => new RegExp(`(?<![\\p{L}\\p{N}])${r}${MEDIDA}`, 'giu'))
/** "1961 yılında", em turco o marcador vem depois. */
const ANO_EM_TURCO = /(?<![\p{L}\p{N}])((?:1\d|20)\d{2})\s+(?:yılında|yılının\s+\p{L}+)(?!\p{L})/giu
/** "in den 1960er Jahren", "в 1960-х", "negli anni 1960". */
const DECADA_EM_OUTRAS = /(?<![\p{L}\p{N}])(?:in\s+den\s+((?:1\d|20)\d0)er(?:[\s-]+jahren?)?|в\s+((?:1\d|20)\d0)-[её]?х(?:\s+годах)?|negli\s+anni\s+((?:1\d|20)\d0)|w\s+latach\s+((?:1\d|20)\d0)(?:\s?\.|\s?-tych)?)(?![\p{L}\p{N}])/giu
/** "Die Kirche, im Jahr 1888 erbaut, steht leer": o ano é do prédio ou do objeto, não da cena. */
const FEITO_NO_ANO = /(?<!\p{L})(?:(?:ge|er)baut\p{L}*|errichtet\p{L}*|gegründet\p{L}*|gemalt\p{L}*|geschrieben\p{L}*|geprägt\p{L}*|hergestellt\p{L}*|costruit[aoei]|fondat[aoei]|dipint[aoei]|scritt[aoei]|coniat[aoei]|fabbricat[aoei]|zbudowan\p{L}*|założon\p{L}*|napisan\p{L}*|namalowan\p{L}*|построен\p{L}*|основан\p{L}*|написан\p{L}*|создан\p{L}*|нарисован\p{L}*|שנבנת?ה|שנכתבה?|שצוירה?|שנוסדה?|construid[oa]s?|fundad[oa]s?|construite?s?|fondée?s?|gebouwd\p{L}*|gesticht\p{L}*)(?!\p{L})/iu
function anoDaLingua(t: string): string {
  return t.split(/(?<=[!?;\n])|(?<=\p{L}{3,}\.)\s/u).map((f) => (FEITO_NO_ANO.test(f) ? f : ANO_COM_MARCADOR.reduce((x, r) => x.replace(r, (_m, a) => `in ${a} `), f).replace(ANO_EM_TURCO, 'in $1 ').replace(DECADA_EM_OUTRAS, (_m, a, b, c, d) => `in the ${a ?? b ?? c ?? d}s `))).join(' ')
}
/** "closed since 1963" diz há quanto tempo, não quando a cena acontece. */
const DESDE = /(?<![\p{L}])(?:since|desde|depuis|seit|sinds)\s+(?:(?:the|o|el|en|em|early|late|dem\s+jahre?|het\s+jaar|el\s+año|o\s+ano\s+de|l['’]an(?:née)?)\s+)?(?:1\d|20)\d{2}(?!\d)/giu
const HOJE_NA_MARCA = /(?<![\p{L}])(?:modern(?:[- ]day)?|present[- ]day|contemporary|nowadays|today(?:['’]s)?|now|current[- ]day|hoje|atual|atualmente|moderno|moderna|hoy|actualmente|(?:mundo|ciudad|época|vida) actual|aujourd['’]hui|heute|heutzutage|oggi|vandaag|dziś|dzisiaj|сегодня|bugün|günümüzde|כיום)(?![\p{L}])/iu
/** "Back then…" depois de uma cena de hoje: volta para a última data. */
const NAQUELE_TEMPO = /(?<![\p{L}])(?:back then|at th(?:e|at) time|in those days|in that era|naquela época|naquele tempo|naqueles dias|en aquella época|en aquel(?:los)? (?:entonces|tiempos?|días)|à (?:l['’]|cette )époque|damals)(?![\p{L}])/iu
/** "In 1518, people danced": o leitor de quantidade lia "1518, people" como medida. */
const ANO_E_GENTE = /(?<![\p{L}\p{N}$€£.,])((?:1\d|20)\d{2}),\s+(?=\p{L})|(?<=(?<![\p{L}])(?:in|em|en) )((?:1\d|20)\d{2})\s+(?=(?:people|pessoas|personas)(?![\p{L}]))/giu
/** "Heute Nacht", "heute vor 60 Jahren", "сегодня ночью" e "היום הראשון" (o primeiro dia) não dizem que a cena é de hoje. */
const HOJE_EM_OUTRAS = 'heute(?!\\s+(?:nacht|abend|morgen|früh|vor)(?!\\p{L}))|oggi(?:giorno)?|al giorno d[\'’]oggi|vandaag(?: de dag)?|tegenwoordig|(?:dziś|dzisiaj)(?!\\s+(?:w nocy|wieczorem|rano)(?!\\p{L}))|obecnie|сегодня(?!\\s+(?:ночью|вечером|утром)(?!\\p{L}))|в наши дни|bugün(?!\\s+(?:gece|akşam|sabah)(?!\\p{L}))|günümüzde|היום(?!\\s+(?:שבו|הראשון|האחרון|ההוא)(?!\\p{L}))|כיום'
const HOJE_NA_FALA = new RegExp(`(?:^|[.!?…]["”']?\\s+)(?:today|nowadays|these days|hoje(?: em dia)?|hoy(?: en día)?|aujourd['’]hui|heutzutage|${HOJE_EM_OUTRAS})(?![\\p{L}'’])`, 'iu')

function leData(texto: string): string {
  const t = anoDaLingua(String(texto ?? '').replace(DESDE, ' ').replace(/(?<!\d)(?:1\d|20)\d{2}['’]?\s?(?:den|dan|ten|tan)\s+(?:beri|bu yana)/giu, ' ')).replace(MES_E_ANO, 'in ').replace(ANO_E_GENTE, (_m, a, b) => `${a ?? b} , `)
  const d = dataDoTrecho(t) || (ANO_ABRE_A_FRASE.exec(t)?.[1] ?? '')
  return /^20[1-9]\d/.test(d) ? HOJE_2512 : d
}
/** "1907", "44 BC", "1970s", "11th century", HOJE_2512 ou '' (não diz). Ano de 2010 em diante é hoje. */
export function dataDaCena2512(marca: string, fala: string): string {
  const daMarca = leData(marca)
  if (daMarca) return daMarca
  if (HOJE_NA_MARCA.test(String(marca ?? ''))) return HOJE_2512
  return leData(fala) || (HOJE_NA_FALA.test(String(fala ?? '')) ? HOJE_2512 : '')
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
    const f = frasesDe(u.fala)
    return (f.length ? f : ['']).map((texto) => ({ texto, k, data: daMarca || dataDaCena2512('', texto), item: ITEM.test(texto) }))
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
