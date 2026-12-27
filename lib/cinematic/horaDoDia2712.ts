// KINEO-HORA-DO-DIA-2712 — cada bloco do filme longo leva escrita a hora do dia em que ele acontece.
//
// O caso (26 e 27/12): o motor gera cada bloco sem ver o anterior, e "from Part 1" não diz nada a ele. Quando o bloco não traz a hora, a luz é sorteada: numa história de noite, o segundo pedaço abriu
// de dia. Medido em 66 filmes longos: 15 com salto de luz na emenda sem a história pedir.
//
// Quem diz a hora é o texto da pessoa. Um leitor aponta, frase a frase, onde a hora muda, sempre com as palavras EXATAS da frase; o código confere que elas estão lá, e o que não confere não vale. Cada
// frase leva a última hora dita, e o plano leva a da frase dele (o mesmo caminho da época, epocaPorCena2512). História que não diz hora nenhuma: uma só para o filme inteiro, pelo clima dela
// (suspense, terror e mistério: noite ou crepúsculo; o resto e a dúvida: dia). A foto da cena leva a mesma hora. O plano sem céu nem janela (cofre, fundo do mar, espaço) fica de fora. Leitura que falha = o pedido de antes, letra por letra.
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'

export type ModoHoraDoDia2712 = 'off' | 'internal' | 'public'
/** 'off' = o pedido de antes, byte a byte. 'internal' = só a conta exata da casa. */
export const HORA_DO_DIA_2712: ModoHoraDoDia2712 = 'internal'
export const HORA_DO_DIA_2712_VERSAO = 'hora_do_dia_2712_v1'
export const horaDoDiaLigada2712 = (casa: boolean, modo: ModoHoraDoDia2712 = HORA_DO_DIA_2712): boolean => modo === 'public' || (modo === 'internal' && casa)

export const HORAS_2712 = ['night', 'dawn', 'morning', 'midday', 'afternoon', 'day', 'sunset', 'dusk'] as const
export type Hora2712 = (typeof HORAS_2712)[number]
/** A hora de uma frase da narração. `dita` = o texto da pessoa diz; senão é a do filme inteiro, escolhida aqui. */
export interface HoraDaFrase2712 { texto: string; hora: Hora2712; dita: boolean; semCeu: boolean }

const ehHora = (v: unknown): v is Hora2712 => typeof v === 'string' && (HORAS_2712 as readonly string[]).includes(v)
const junta = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const letras = (s: unknown) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
/** Japonês, chinês e tailandês não separam as palavras com espaço: ali o trecho vale onde estiver. */
const SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
/** O trecho está no texto, por palavras inteiras. */
const contem = (texto: string, trecho: string): boolean => !!trecho && (SEM_ESPACO.test(trecho) ? texto.replace(/ /g, '').includes(trecho.replace(/ /g, '')) : ` ${texto} `.includes(` ${trecho} `))
/** As frases de uma fala, em qualquer escrita nossa. A abreviação ("Mrs. Hale") não fecha frase, e a de uma palavra só ("One.", "Midnight.") vai com a seguinte. */
export const frasesDaFala2712 = (t: string): string[] => cortes(t).reduceRight<string[]>((l, f) => (l.length && !SEM_ESPACO.test(f) && letras(f).split(' ').length < 2 ? [`${f} ${l[0]}`, ...l.slice(1)] : [f, ...l]), [])
const cortes = (t: string): string[] => junta(t).split(/(?<=[.!?…؟۔।。！？]["”’»)]*)(?<!(?<!\p{L})(?:mr|mrs|ms|dr|st|sr|sra|jr|prof|no|vs)\.)\s+|(?<=[。！？])/iu).map(junta).filter(Boolean)

// ── a leitura ──
export const SISTEMA_HORA_2712 = 'You read the narration of a short film, line by line, and say what time of day it is in the story. The narration may be in any language. The pictures will be lit from your answer, so say only what the words support. '
  + '"changes": one entry for every line where the words tell the time of day at which that line happens, or tell that it is now another time. "line": its number. "time": one of night, dawn, morning, midday, afternoon, day, sunset, dusk. "quote": the words of THAT line that say so, copied exactly, same language, same spelling, at most 12 words. '
  + 'The words can name the time (tonight, at noon, Mitternacht, de madrugada) or show it: the moon or the stars seen in the sky, the sun going down, a clock time with its half of the day, children coming out of school, the last train of the day, birds singing the dawn chorus, everybody asleep. Evening with the sun gone is night; evening with some light left, or just after sunset, is dusk. A meal says the time only when it is being eaten at its hour ("he sets the table for breakfast"). '
  + 'Words that do not say when the line happens are not entries: names, titles and places (Midnight the cat, a film called Night Train, Sunset Boulevard), figures of speech (day and night, the dawn of a new era, like night and day, one day, these days), a trip to the moon, a moon-shaped lamp, the name of a meal used for the food itself ("that is dinner", a breakfast cereal), greetings, dreams, what somebody plans or promises for later, a duration (all day long, three nights later without saying the hour). A clock that is stopped or broken says nothing. A habit does say it when the line shows it happening ("Every morning she walks the beach" is morning; "Tonight" in a later line is a change). '
  + 'Never repeat an entry while the time has not changed. If a flashback has no time of its own, make no entry for it. '
  + 'In a list, every item stands alone: an item that states its own time gets that time. When a line starts a separate item of a list, or another story, and gives no time of its own, add an entry with "time": "reset" and the first words of the line as the quote. '
  + '"opening": the time of day at line 1. When line 1 does not say it, work it out from the first entry: the same time when the story simply goes on; an earlier one only when the words show that time has passed ("hours later the sun rose": it was night; "by sunset": it was day). null when there is no entry at all. '
  + '"request_time" and "request_quote": when the REQUEST itself asks for the whole film at one time of day ("everything happens at night"), that time and its exact words; otherwise both null. '
  + '"mood": the light this story should have if no line told the time. "night" for a told story of suspense, horror, mystery, ghosts, crime or something disturbing; "dusk" when that story is quiet, sad or eerie rather than frightening; "day" for everything else: everyday life, children, comedy, romance, sport, food, how-to, products, news, science, history, lists of facts, even facts about mysteries. When in doubt, "day". Always answer it. '
  + '"no_sky": the numbers of the lines whose picture cannot show sky, window or daylight: a sealed room, a vault, a cave, a tunnel, the deep sea, outer space, the inside of a body or of a machine, a screen or a diagram filling the frame. An ordinary house, office, shop, car or train has windows and is never in this list. When in doubt, leave the line out.'
const TEMPO = { type: 'string', enum: [...HORAS_2712] } as const
export const ESQUEMA_HORA_2712 = { type: 'object', additionalProperties: false, required: ['opening', 'request_time', 'request_quote', 'changes', 'mood', 'no_sky'], properties: { mood: { type: 'string', enum: ['night', 'dusk', 'day'] },
  opening: { type: ['string', 'null'], enum: [...HORAS_2712, null] }, request_time: { type: ['string', 'null'], enum: [...HORAS_2712, null] }, request_quote: { type: ['string', 'null'] },
  changes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'time', 'quote'], properties: { line: { type: 'integer' }, time: { ...TEMPO, enum: [...HORAS_2712, 'reset'] }, quote: { type: 'string' } } } },
  no_sky: { type: 'array', items: { type: 'integer' } } } } as const

/** A história que não diz hora: suspense, terror e mistério contados como história são de noite ou de crepúsculo; o resto é de dia. O leitor escolhe pelo clima; aqui só entram essas três, e na dúvida é de dia. */
const doClima = (v: unknown): Hora2712 => (v === 'night' || v === 'dusk' ? v : 'day')

export interface HistoriaDaHora2712 { pedido?: string | null; /** a fala de cada cena, na ordem */ falas: readonly string[] }
const linhasDe = (falas: readonly string[]) => falas.flatMap((fala, cena) => { const f = frasesDaFala2712(fala); return (f.length ? f : ['']).map((texto) => ({ texto, cena })) })

/** O código confere a leitura e dá uma hora a cada frase de cada cena. null = leitura torta: o pedido sai como antes. */
export function conferirHoras2712(bruto: unknown, h: HistoriaDaHora2712): HoraDaFrase2712[][] | null {
  const o = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : null
  if (!o || !Array.isArray(o.changes) || !Array.isArray(o.no_sky)) return null
  const linhas = linhasDe(h.falas), faladas = linhas.map((l, i) => [l, i] as const).filter(([l]) => l.texto), mudou = new Map<number, Hora2712 | 'reset'>()
  let tortas = 0
  for (const c of o.changes as Array<{ line?: unknown; time?: unknown; quote?: unknown }>) {
    const alvo = Number.isInteger(c?.line) ? faladas[(c.line as number) - 1] : undefined, dita = letras(c?.quote), nada = !dita || !alvo || !(ehHora(c.time) || c.time === 'reset') || !contem(letras(alvo[0].texto), dita)
    if (nada) { tortas++; continue }
    if (!mudou.has(alvo[1])) mudou.set(alvo[1], c.time as Hora2712 | 'reset')
  }
  if (tortas > mudou.size) return null // mais palavras inventadas do que achadas: esta leitura não serve
  const pedido = letras(h.pedido), palavras = letras(o.request_quote), doPedido = ehHora(o.request_time) && contem(pedido, palavras) ? o.request_time : null
  const padrao = doClima(o.mood), primeira = [...mudou].sort((a, b) => a[0] - b[0])[0]?.[1] ?? null
  // antes da primeira hora dita vale a da abertura; o item de lista sem hora volta à do filme
  let atual: { hora: Hora2712; dita: boolean } = doPedido ? { hora: doPedido, dita: true } : primeira && primeira !== 'reset' ? { hora: ehHora(o.opening) ? o.opening : primeira, dita: true } : { hora: padrao, dita: false }
  const base = doPedido ? atual : { hora: padrao, dita: false }
  const semCeu = new Set((o.no_sky as unknown[]).flatMap((n) => (Number.isInteger(n) && faladas[(n as number) - 1] ? [faladas[(n as number) - 1][1]] : [])))
  const saida: HoraDaFrase2712[][] = h.falas.map(() => [])
  linhas.forEach((l, i) => {
    const m = mudou.get(i)
    if (m) atual = m === 'reset' ? base : { hora: m, dita: true }
    saida[l.cena].push({ texto: l.texto, ...atual, semCeu: semCeu.has(i) })
  })
  return saida
}

/** Lê a hora do filme. null = não deu, e o pedido sai como antes. Nunca lança. */
export async function lerHoras2712(h: HistoriaDaHora2712, opts: OpcoesSemanticas = {}): Promise<HoraDaFrase2712[][] | null> {
  const linhas = linhasDe(h.falas).filter((l) => l.texto)
  if (!linhas.length || linhas.length > 60) return null
  try {
    const r = await perguntaSemantica({ system: SISTEMA_HORA_2712, user: `REQUEST:\n${junta(h.pedido).slice(0, 3_000) || '-'}\n\nNARRATION:\n${linhas.map((l, i) => `${i + 1}. ${l.texto.slice(0, 400)}`).join('\n')}`, nome: 'hora_do_dia', schema: ESQUEMA_HORA_2712 as unknown as Record<string, unknown>,
      ler: (x) => conferirHoras2712(x, h), maxTokens: 900 }, { ...opcoesDoModelo2512('substituto'), timeoutMs: 9_000, prazoTotalMs: 9_000, tentativasExtras: 0, ...opts })
    return r.ok ? r.valor : null
  } catch { return null }
}

// ── o pedido ──
/**
 * A hora do plano que mostra este pedaço da fala, e a frase em que o plano seguinte da mesma cena começa a procurar. A mesma fala pode aparecer duas vezes na cena, em horas diferentes ("At midnight she knocks on
 * the door. By noon… She knocks on the door."): vale primeiro a frase igual (ou a que abre o pedaço), depois a que contém o pedaço, e sempre da posição em que o plano anterior parou para a frente. Pedaço não achado = a frase dessa posição.
 */
export function horaDoPedaco2712(frases: readonly HoraDaFrase2712[] | null | undefined, pedaco: string | null | undefined, desde = 0): { hora: HoraDaFrase2712 | null; depois: number } {
  if (!frases?.length) return { hora: null, depois: 0 }
  const p = letras(pedaco), t = frases.map((f) => letras(f.texto)), de = Math.min(Math.max(0, desde), frases.length - 1)
  const acha = (vale: (x: string) => boolean): number => { const i = t.findIndex((x, k) => k >= de && !!x && vale(x)); return i >= 0 ? i : t.findIndex((x) => !!x && vale(x)) }
  // a frase mais comprida que abre o pedaço: a igual, quando existe; no plano que junta duas, a primeira delas
  let i = !p ? -1 : acha((x) => `${p} `.startsWith(`${x} `) && !t.some((y) => y.length > x.length && `${p} `.startsWith(`${y} `)))
  if (i < 0 && p) i = acha((x) => ` ${x} `.includes(` ${p} `))
  if (i < 0) i = de
  let fim = i
  for (let junto = t[i]; fim + 1 < t.length && t[fim + 1] && `${p} `.startsWith(`${junto} ${t[fim + 1]} `); fim++) junto = `${junto} ${t[fim + 1]}`
  return { hora: frases[i], depois: fim + 1 }
}
const LUZ: Readonly<Record<Hora2712, readonly [string, string, string]>> = {
  night: ['NIGHT', 'dark night sky, no daylight', 'night'], dawn: ['DAWN', 'first pale light, the sun barely up', 'dawn'], morning: ['MORNING', 'clear early daylight', 'morning light'], midday: ['MIDDAY', 'bright daylight from high above', 'midday light'],
  afternoon: ['AFTERNOON', 'full afternoon daylight', 'afternoon light'], day: ['DAYTIME', 'plain daylight', 'daylight'], sunset: ['SUNSET', 'low golden light, the sun going down', 'sunset'], dusk: ['DUSK', 'fading blue light just after sunset', 'dusk'] }
const quais = (n: readonly number[]): string => (n.length === 1 ? `shot ${n[0]}` : `shots ${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`)
/**
 * O trecho do cabeçalho de um bloco. `planos` = a hora de cada plano dele, na ordem; `antes` = a hora em que o bloco anterior acabou (null no primeiro). '' = nada a dizer.
 * "TIME OF DAY: NIGHT in every shot: dark night sky, no daylight, the same night as the end of Part 1."
 */
export function fraseDaHora2712(planos: ReadonlyArray<HoraDaFrase2712 | null>, parte: number, antes: HoraDaFrase2712 | null): string {
  const vistos = planos.flatMap((h, i) => (h && !h.semCeu ? [{ ...h, n: i + 1 }] : []))
  if (!vistos.length) return ''
  const grupos: Array<{ hora: Hora2712; dita: boolean; n: number[] }> = []
  for (const v of vistos) { const g = grupos.at(-1); if (g && g.hora === v.hora) { g.n.push(v.n); g.dita = g.dita || v.dita } else grupos.push({ hora: v.hora, dita: v.dita, n: [v.n] }) }
  const igual = parte > 1 && antes && antes.hora === grupos[0].hora ? `, the same ${LUZ[antes.hora][2]} as the end of Part ${parte - 1}` : ''
  if (grupos.length === 1) {
    const [nome, luz] = LUZ[grupos[0].hora], onde = vistos.length === planos.length ? 'every shot' : quais(grupos[0].n)
    return `TIME OF DAY: ${nome} in ${onde}${grupos[0].dita ? '' : ' unless the shot names another time'}: ${luz}${igual}.`
  }
  return `TIME OF DAY: ${grupos.map((g, i) => `${LUZ[g.hora][0]} in ${quais(g.n)}: ${LUZ[g.hora][1]}${i === 0 ? igual : ''}`).join('. Then ')}.`
}
/** O que os nossos planos (em inglês) já dizem da luz. */
const LUZ_NO_PLANO = /\b(?:at night|night ?time|night sky|midnight|moonlit|moonlight|starry|starlit|dawn|sunrise|daybreak|sunset|golden hour|dusk|twilight|morning|midday|noon|afternoon|daylight|day ?time|sunlight|sunlit|sunny)\b/i
/** O pedido da foto de uma cena, com a hora do plano que ela abre: a foto vira o primeiro quadro do bloco, e as duas têm de dizer o mesmo. A hora escolhida pelo clima não discute com a foto que já diz a dela. */
export function comHoraNaFoto2712(pedido: string, frases: readonly HoraDaFrase2712[] | null | undefined): string {
  const h = frases?.[0]
  if (!h || h.semCeu || !pedido || pedido.includes('TIME OF DAY:') || (!h.dita && LUZ_NO_PLANO.test(pedido))) return pedido
  return `${pedido.replace(/\s+$/, '')}${/[.!?]\s*$/.test(pedido) ? '' : '.'} TIME OF DAY: ${LUZ[h.hora][0]}, ${LUZ[h.hora][1]}.`
}
/** Para o registro do filme: só contagens e as horas, nunca o texto. */
export const relatoDaHora2712 = (h: readonly HoraDaFrase2712[][] | null) => (h ? { versao: HORA_DO_DIA_2712_VERSAO, lida: true, dita: h.flat().some((f) => f.dita), horas: h.flat().map((f) => (f.semCeu ? '-' : f.hora)) } : { versao: HORA_DO_DIA_2712_VERSAO, lida: false })
/** A sonda da casa: { tipo: 'hora', pedido?, falas }. */
export function lerPedidoDaHora2712(b: unknown): HistoriaDaHora2712 | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null, lista = (v: unknown): v is string[] => Array.isArray(v) && v.length >= 1 && v.length <= 14 && v.every((x) => typeof x === 'string' && x.length <= 900)
  if (!o || o.tipo !== 'hora' || !lista(o.falas) || !o.falas.some((f) => f.trim())) return null
  return { pedido: typeof o.pedido === 'string' ? o.pedido.slice(0, 3_000) : null, falas: o.falas }
}
