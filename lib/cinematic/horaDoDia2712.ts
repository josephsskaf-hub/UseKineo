// KINEO-HORA-DO-DIA-2712 — cada bloco do filme longo leva escrita a hora do dia em que ele acontece.
//
// O caso (26 e 27/12): o motor gera cada bloco sem ver o anterior, e "from Part 1" não diz nada a ele. Quando o bloco não traz a hora, a luz é sorteada: numa história de noite, o segundo pedaço abriu
// de dia. Medido em 66 filmes longos: 15 com salto de luz na emenda sem a história pedir.
//
// Quem diz a hora é o texto da pessoa. Um leitor aponta, frase a frase, onde a hora muda, sempre com as palavras EXATAS da frase; o código confere que elas estão lá, e o que não confere não vale. Cada
// frase leva a última hora dita, e o plano leva a da frase dele (o mesmo caminho da época, epocaPorCena2512). Suspense, terror e mistério sem hora: noite ou crepúsculo. O resto, sem prova de que é dia: nada.
// A DESCRIÇÃO DA CENA VENCE A FALA. Um segundo leitor diz a hora de cada descrição, também com as palavras exatas dela. A palavra solta ("sun", "blue sky") não manda em nada: só freia. Quando ela e a hora não
// combinam, o pedido se cala, porque calar é melhor do que contradizer a foto.
// Bloco com uma hora só: vai no cabeçalho. Com mais de uma: vai em cada plano, curta, e nada no cabeçalho. O plano sem céu nem janela (cofre, fundo do mar, espaço) fica de fora. Leitura que falha = o pedido de antes, letra por letra.
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'

export type ModoHoraDoDia2712 = 'off' | 'internal' | 'public'
/** 'off' = o pedido de antes, byte a byte. 'internal' = só a conta exata da casa. */
export const HORA_DO_DIA_2712: ModoHoraDoDia2712 = 'public'
export const HORA_DO_DIA_2712_VERSAO = 'hora_do_dia_2712_v4'
export const horaDoDiaLigada2712 = (casa: boolean, modo: ModoHoraDoDia2712 = HORA_DO_DIA_2712): boolean => modo === 'public' || (modo === 'internal' && casa)

export const HORAS_2712 = ['night', 'dawn', 'morning', 'midday', 'afternoon', 'day', 'sunset', 'dusk'] as const
export type Hora2712 = (typeof HORAS_2712)[number]
/** A hora de uma frase da narração. `dita` = o texto da pessoa diz; senão é a do filme inteiro, escolhida aqui. */
export interface HoraDaFrase2712 { texto: string; hora: Hora2712; dita: boolean; semCeu: boolean; /** é esta frase que diz a hora, e não uma anterior */ propria?: true }
/** A hora de um plano. `vira` = a hora em que ele acaba, quando mostra duas frases em horas diferentes; `descrita` = quem diz é a descrição do plano, e não a fala. */
export interface HoraDoPlano2712 { hora: Hora2712; dita: boolean; descrita?: true; vira?: Hora2712 }

const ehHora = (v: unknown): v is Hora2712 => typeof v === 'string' && (HORAS_2712 as readonly string[]).includes(v)
const junta = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const letras = (s: unknown) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
/** Japonês, chinês e tailandês não separam as palavras com espaço: ali o trecho vale onde estiver. */
const SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
/** O trecho está no texto, por palavras inteiras. */
const contem = (texto: string, trecho: string): boolean => !!trecho && (SEM_ESPACO.test(trecho) ? texto.replace(/ /g, '').includes(trecho.replace(/ /g, '')) : ` ${texto} `.includes(` ${trecho} `))
/** As frases de uma fala, em qualquer escrita nossa. A abreviação ("Mrs. Hale") não fecha frase, e a de uma palavra só ("One.", "Midnight.") vai com a seguinte. */
export const frasesDaFala2712 = (t: string): string[] => cortes(t).reduceRight<string[]>((l, f) => (l.length && !SEM_ESPACO.test(f) && letras(f).split(' ').length < 2 ? [`${f} ${l[0]}`, ...l.slice(1)] : [f, ...l]), [])
/** "At 3 a.m. the harbor…": o ponto do horário não fecha a frase quando ela segue em minúscula, nem quando até ali só veio o quando ("At 3 a.m. Edda wakes."). "It is 3 a.m. The harbor sleeps." são duas. E a fala não se separa de quem fala ('"Who was here last night?" asks the teacher.'). */
const HORARIO = /\d\s?[ap]\.m\.$/i, SO_O_QUANDO = /^(?:just |right |exactly |only )?(?:at|by|around|about|before|after|until|till|since|from|near|a|às|as|por|sobre|hacia|desde|hasta|até|antes|depois|después)(?: \p{L}+){0,2} \d{1,2}(?:[:.]\d{2})?\s?[ap]\.m\.$/iu
const cortes = (t: string): string[] => pedacos(junta(t).replace(/(\d\s?[ap])\. (m\.)/giu, '$1.$2')).reduce<string[]>((l, f) => { const a = l.at(-1); return a && ((HORARIO.test(a) && (/^["“‘«(]*[\p{Ll}\d]/u.test(f) || SO_O_QUANDO.test(a))) || (/[.!?…]["”’»]$/u.test(a) && /^\p{Ll}/u.test(f))) ? [...l.slice(0, -1), `${a} ${f}`] : [...l, f] }, [])
const pedacos = (t: string): string[] => t.split(/(?<=[.!?…؟۔।。！？]["”’»)]*)(?<!(?<!\p{L})(?:mr|mrs|ms|dr|st|sr|sra|jr|prof|no|vs)\.)\s+|(?<=[。！？])/iu).map(junta).filter(Boolean)

// ── a leitura ──
export const SISTEMA_HORA_2712 = 'You read the narration of a short film, line by line, and say what time of day it is in the story. The narration may be in any language. The pictures will be lit from your answer, so say only what the words support. '
  + '"changes": one entry for every line where the words tell the time of day at which that line happens, or tell that it is now another time. "line": its number. "time": one of night, dawn, morning, midday, afternoon, day, sunset, dusk. "quote": the words of THAT line that say so, copied exactly, same language, same spelling, at most 12 words. '
  + '"about": "this_moment" when the line itself happens at that time; "another_time" when the words only speak of it: a promise, a plan, an order, an invitation, a threat, a question or a wish for later ("I will come back tonight", "see you tomorrow morning", "be home before midnight"), or something already over ("who was here last night?"). Look at who is speaking: a time inside the words of a character is "another_time", unless the character says what time it is right now ("it is midnight," he whispers). The narrator telling the story in the past is "this_moment" ("Last night, Ana heard a bell": the bell rings at night). '
  + 'The words can name the time (tonight, at noon, Mitternacht, de madrugada) or show it: the moon or the stars seen in the sky, the sun going down, a clock time with its half of the day, children coming out of school, the last train of the day, birds singing the dawn chorus, everybody asleep. Evening with the sun gone is night; evening with some light left, or just after sunset, is dusk. The dark hours after midnight are night, whatever the language calls them (three in the morning, de madrugada, las tres de la madrugada, die Nacht um drei); dawn is only when the light is coming (at daybreak, ao amanhecer, al alba). A meal says the time only when it is being eaten at its hour ("he sets the table for breakfast"). '
  + 'Words that do not say when the line happens are not entries: names, titles and places (Midnight the cat, a film called Night Train, Sunset Boulevard), figures of speech (day and night, the dawn of a new era, like night and day, one day, these days), a trip to the moon, a moon-shaped lamp, the name of a meal used for the food itself ("that is dinner", a breakfast cereal), greetings, dreams, a duration (all day long, three nights later without saying the hour). A clock that is stopped or broken says nothing. A habit does say it when the line shows it happening ("Every morning she walks the beach" is morning; "Tonight" in a later line is a change). '
  + 'Never repeat an entry while the time has not changed. If a flashback has no time of its own, make no entry for it. '
  + 'In a list, every item stands alone: an item that states its own time gets that time. When a line starts a separate item of a list, or another story, and gives no time of its own, add an entry with "time": "reset" and the first words of the line as the quote. '
  + '"opening": the time of day at line 1. When line 1 does not say it, work it out from the first entry: the same time when the story simply goes on; an earlier one only when the words show that time has passed ("hours later the sun rose": it was night; "by sunset": it was day). null when there is no entry at all. '
  + '"request_time" and "request_quote": when the REQUEST itself asks for the whole film at one time of day ("everything happens at night"), that time and its exact words; otherwise both null. '
  + '"mood": the light this story should have if no line told the time. "night" for a told story of suspense, horror, mystery, ghosts, crime or something disturbing; "dusk" when that story is quiet, sad or eerie rather than frightening; "day" for everything else: everyday life, children, comedy, romance, sport, food, how-to, products, news, science, history, lists of facts, even facts about mysteries. When in doubt, "day". Always answer it. '
  + '"no_sky": the numbers of the lines whose picture cannot show sky, window or daylight: a sealed room, a vault, a cave, a tunnel, the deep sea, outer space, the inside of a body or of a machine, a screen or a diagram filling the frame. An ordinary house, office, shop, car or train has windows and is never in this list. When in doubt, leave the line out.'
const TEMPO = { type: 'string', enum: [...HORAS_2712] } as const
export const ESQUEMA_HORA_2712 = { type: 'object', additionalProperties: false, required: ['opening', 'request_time', 'request_quote', 'changes', 'mood', 'no_sky'], properties: { mood: { type: 'string', enum: ['night', 'dusk', 'day'] },
  opening: { type: ['string', 'null'], enum: [...HORAS_2712, null] }, request_time: { type: ['string', 'null'], enum: [...HORAS_2712, null] }, request_quote: { type: ['string', 'null'] },
  changes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'quote', 'about', 'time'], properties: { line: { type: 'integer' }, quote: { type: 'string' }, about: { type: 'string', enum: ['this_moment', 'another_time'] }, time: { ...TEMPO, enum: [...HORAS_2712, 'reset'] } } } },
  no_sky: { type: 'array', items: { type: 'integer' } } } } as const

/** A história que não diz hora: suspense, terror e mistério contados como história são de noite ou de crepúsculo; o resto é de dia. O leitor escolhe pelo clima; aqui só entram essas três, e na dúvida é de dia. */
/** "De madrugada", em português e em espanhol, é noite escura; só é amanhecer quando a frase diz que a luz vem. */
const LUZ_VEM = /(?:^| )(?:amanhec\p{L}*|amanec\p{L}*|alvorec\p{L}*|clare(?:ia|ou|ava|ando|ar|aba|ó)|raia|raiou|raiava|sol|aurora|alba|alvorada|alborada|primeiros? raios?|primer(?:os)? rayos?|primeira luz|primera luz)(?: |$)/u
const naMadrugada = (hora: Hora2712 | 'reset', dita: string, frase: string): Hora2712 | 'reset' => ((hora === 'dawn' || hora === 'morning') && /(?:^| )madrugadas?(?: |$)/u.test(dita) && !LUZ_VEM.test(frase) ? 'night' : hora)
const doClima = (v: unknown): Hora2712 => (v === 'night' || v === 'dusk' ? v : 'day')

export interface HistoriaDaHora2712 { pedido?: string | null; /** a fala de cada cena, na ordem */ falas: readonly string[]; /** as descrições de imagem do filme, como o autor ou o planejador escreveu */ quadros?: readonly string[] }
const linhasDe = (falas: readonly string[]) => falas.flatMap((fala, cena) => { const f = frasesDaFala2712(fala); return (f.length ? f : ['']).map((texto) => ({ texto, cena })) })

/** O código confere a leitura e dá uma hora a cada frase de cada cena. null = leitura torta: o pedido sai como antes. */
export function conferirHoras2712(bruto: unknown, h: HistoriaDaHora2712): HoraDaFrase2712[][] | null {
  const o = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : null
  if (!o || !Array.isArray(o.changes) || !Array.isArray(o.no_sky)) return null
  const linhas = linhasDe(h.falas), faladas = linhas.map((l, i) => [l, i] as const).filter(([l]) => l.texto), mudou = new Map<number, Hora2712 | 'reset'>()
  let tortas = 0
  for (const c of o.changes as Array<{ line?: unknown; time?: unknown; quote?: unknown; about?: unknown }>) {
    // a hora de que só se fala ("I will come back tonight") não é a da cena: o leitor diz que é de outro momento, e quem tira é o código
    if (c?.about === 'another_time' && c.time !== 'reset') continue
    const alvo = Number.isInteger(c?.line) ? faladas[(c.line as number) - 1] : undefined, dita = letras(c?.quote), nada = !dita || !alvo || !(ehHora(c.time) || c.time === 'reset') || !contem(letras(alvo[0].texto), dita)
    // o item de lista que volta à hora do filme não inventa hora nenhuma: torto, só não vale
    if (nada) { if (c?.time !== 'reset') tortas++; continue }
    if (!mudou.has(alvo[1])) mudou.set(alvo[1], naMadrugada(c.time as Hora2712 | 'reset', dita, letras(alvo[0].texto)))
  }
  if (tortas > mudou.size) return null // mais palavras inventadas do que achadas: esta leitura não serve
  const pedido = letras(h.pedido), palavras = letras(o.request_quote), doPedido = ehHora(o.request_time) && contem(pedido, palavras) ? o.request_time : null
  // lista (há item que volta à hora do filme) e o leitor não disse a hora da abertura: a do segundo item é só dele, e não sobe para o primeiro
  const abre = ehHora(o.opening) ? o.opening : null, lista = [...mudou.values()].includes('reset'), padrao = doClima(o.mood), primeira = [...mudou].sort((a, b) => a[0] - b[0])[0]?.[1] ?? null
  // antes da primeira hora dita vale a da abertura; o item de lista sem hora volta à do filme
  let atual: { hora: Hora2712; dita: boolean } = doPedido ? { hora: doPedido, dita: true } : primeira && primeira !== 'reset' && (abre || !lista) ? { hora: abre ?? primeira, dita: !abre || abre === primeira /* a abertura diferente da primeira hora dita é dedução do leitor, sem palavras que a provem */ } : { hora: padrao, dita: false }
  const base = doPedido ? atual : { hora: padrao, dita: false }
  const semCeu = new Set((o.no_sky as unknown[]).flatMap((n) => (Number.isInteger(n) && faladas[(n as number) - 1] ? [faladas[(n as number) - 1][1]] : [])))
  const saida: HoraDaFrase2712[][] = h.falas.map(() => [])
  linhas.forEach((l, i) => {
    const m = mudou.get(i)
    if (m) atual = m === 'reset' ? base : { hora: m, dita: true }
    saida[l.cena].push({ texto: l.texto, ...atual, semCeu: semCeu.has(i), ...(m && m !== 'reset' ? { propria: true as const } : {}) })
  })
  return saida
}

// ── a leitura das descrições ──
export const SISTEMA_QUADROS_2712 = 'You read short descriptions of film shots and say what time of day it is in each picture. The pictures will be lit from your answer, so say only what the words prove. '
  + '"pictures": one entry for every description with words that tell the time of day or the state of the sky. "picture": its number. "quote": those words, copied exactly, at most 10 words. '
  + '"about": "the_picture" when the light of the picture itself is what the words tell ("on a beach at dawn", "stars fill the sky", "sunlight on the kitchen floor", "the sun has already set", "EXT. PIER - NIGHT"). "something_else" when they are about another thing: a name or a title (Midnight the cat, the Sunset Lounge, a sign, a song), an object (sunflower, sunglasses, sun-bleached rope, night watchman, moon-shaped lamp), a colour (midnight blue), a comparison (as bright as day), an image inside the picture (a poster or a screen showing a beach), a time that is past, planned or only talked about (before sunrise he left, waiting for morning, the morning shift, last night), or no light at all (no daylight). '
  + '"time": the time of day of the PICTURE as a careful reader sees it from the whole description: night, dawn, morning, midday, afternoon, day, sunset or dusk. A dark blue sky with stars is night. The sun already set is dusk, or night when the sky is dark. Sunlight with no hour is day. '
  + 'Lamps, candles, neon, fire and darkness indoors do not tell the time: no entry for them alone. When in doubt, no entry.'
export const ESQUEMA_QUADROS_2712 = { type: 'object', additionalProperties: false, required: ['pictures'], properties: { pictures: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['picture', 'quote', 'about', 'time'],
  properties: { picture: { type: 'integer' }, quote: { type: 'string' }, about: { type: 'string', enum: ['the_picture', 'something_else'] }, time: { ...TEMPO } } } } } } as const
/** Uma descrição e a hora que ela prova. null = ela não diz. */
export interface QuadroLido2712 { texto: string; hora: Hora2712 | null }
/** O código confere: a hora só vale com as palavras da própria descrição. Duas horas para a mesma descrição = nenhuma. null = resposta torta. */
export function conferirQuadros2712(bruto: unknown, descricoes: readonly string[]): QuadroLido2712[] | null {
  const lista = bruto && typeof bruto === 'object' ? (bruto as { pictures?: unknown }).pictures : null
  if (!Array.isArray(lista)) return null
  const lidas = descricoes.map(() => new Set<Hora2712>())
  for (const q of lista as Array<{ picture?: unknown; quote?: unknown; about?: unknown; time?: unknown }>) {
    const n = Number.isInteger(q?.picture) ? (q.picture as number) - 1 : -1
    if (q?.about === 'the_picture' && ehHora(q.time) && descricoes[n] && contem(letras(descricoes[n]), letras(q.quote))) lidas[n].add(q.time)
  }
  return descricoes.map((texto, n) => ({ texto, hora: lidas[n].size === 1 ? [...lidas[n]][0] : null }))
}

/** O que o filme sabe das horas: a de cada frase da fala e a de cada descrição. O porquê do null: 'prazo' e 'http_…' = o pedido falhou; 'formato_invalido' = o leitor respondeu e a conferência recusou. */
export interface HoraDoFilme2712 { horas: HoraDaFrase2712[][] | null; quadros: QuadroLido2712[] | null; motivo: string | null; motivo_quadros: string | null }
/** As duas leituras, ao mesmo tempo. Nunca lança. */
export async function lerHoraDoFilme2712(h: HistoriaDaHora2712, opts: OpcoesSemanticas = {}): Promise<HoraDoFilme2712> {
  const linhas = linhasDe(h.falas).filter((l) => l.texto), quadros = (h.quadros ?? []).map((q) => junta(q).slice(0, 400))
  if (!linhas.length || linhas.length > 60) return { horas: null, quadros: null, motivo: 'tamanho', motivo_quadros: null }
  const opcoes: OpcoesSemanticas = { ...opcoesDoModelo2512('substituto'), timeoutMs: 9_000, prazoTotalMs: 9_000, tentativasExtras: 0, ...opts }
  const pergunta = async <T>(args: Parameters<typeof perguntaSemantica<T>>[0]): Promise<[T | null, string | null]> => { try { const r = await perguntaSemantica(args, opcoes); return r.ok ? [r.valor, null] : [null, r.erro] } catch { return [null, 'erro'] } }
  const [fala, imagem] = await Promise.all([
    pergunta({ system: SISTEMA_HORA_2712, user: `REQUEST:\n${junta(h.pedido).slice(0, 3_000) || '-'}\n\nNARRATION:\n${linhas.map((l, i) => `${i + 1}. ${l.texto.slice(0, 400)}`).join('\n')}`, nome: 'hora_do_dia', schema: ESQUEMA_HORA_2712 as unknown as Record<string, unknown>, ler: (x) => conferirHoras2712(x, h), maxTokens: 900 }),
    quadros.some(Boolean) && quadros.length <= 60
      ? pergunta({ system: SISTEMA_QUADROS_2712, user: `PICTURES:\n${quadros.map((q, i) => `${i + 1}. ${q || '-'}`).join('\n')}`, nome: 'hora_das_imagens', schema: ESQUEMA_QUADROS_2712 as unknown as Record<string, unknown>, ler: (x) => conferirQuadros2712(x, quadros), maxTokens: 1_200 })
      : Promise.resolve([null, 'sem_descricao'] as [QuadroLido2712[] | null, string | null])])
  return { horas: fala[0], quadros: imagem[0], motivo: fala[1], motivo_quadros: imagem[1] }
}

// ── o pedido ──
/**
 * A hora do plano que mostra este pedaço da fala, e a frase em que o plano seguinte da mesma cena começa a procurar. A mesma fala pode aparecer duas vezes na cena, em horas diferentes ("At midnight she knocks on
 * the door. By noon… She knocks on the door."): vale primeiro a frase igual (ou a que abre o pedaço), depois a que contém o pedaço, e sempre da posição em que o plano anterior parou para a frente. Pedaço não achado = a frase dessa posição.
 */
export function horaDoPedaco2712(frases: readonly HoraDaFrase2712[] | null | undefined, pedaco: string | null | undefined, desde = 0): { hora: HoraDaFrase2712 | null; /** a última frase que o pedaço mostra */ fim: HoraDaFrase2712 | null; depois: number } {
  if (!frases?.length) return { hora: null, fim: null, depois: 0 }
  const p = letras(pedaco), t = frases.map((f) => letras(f.texto)), de = Math.min(Math.max(0, desde), frases.length - 1)
  const acha = (vale: (x: string) => boolean): number => { const i = t.findIndex((x, k) => k >= de && !!x && vale(x)); return i >= 0 ? i : t.findIndex((x) => !!x && vale(x)) }
  // a frase mais comprida que abre o pedaço: a igual, quando existe; no plano que junta duas, a primeira delas
  let i = !p ? -1 : acha((x) => `${p} `.startsWith(`${x} `) && !t.some((y) => y.length > x.length && `${p} `.startsWith(`${y} `)))
  if (i < 0 && p) i = acha((x) => ` ${x} `.includes(` ${p} `))
  if (i < 0) i = de
  let fim = i
  for (let junto = t[i]; fim + 1 < t.length && t[fim + 1] && `${p} `.startsWith(`${junto} ${t[fim + 1]} `); fim++) junto = `${junto} ${t[fim + 1]}`
  return { hora: frases[i], fim: frases[fim], depois: fim + 1 }
}
const LUZ: Readonly<Record<Hora2712, readonly [string, string, string]>> = {
  night: ['NIGHT', 'dark night sky, no daylight', 'night'], dawn: ['DAWN', 'first pale light, the sun barely up', 'dawn'], morning: ['MORNING', 'clear early daylight', 'morning light'], midday: ['MIDDAY', 'bright daylight from high above', 'midday light'],
  afternoon: ['AFTERNOON', 'full afternoon daylight', 'afternoon light'], day: ['DAYTIME', 'plain daylight', 'daylight'], sunset: ['SUNSET', 'low golden light, the sun going down', 'sunset'], dusk: ['DUSK', 'fading blue light just after sunset', 'dusk'] }
// ── a descrição do plano ──
// Quem diz a hora é o leitor, com a prova. As palavras daqui só conferem: nas voltas de 27/12, "dark blue sky", "the sun has already set" e "sun-bleached rope" mandavam dia numa cena de noite.
type Termo2712 = readonly [RegExp, readonly Hora2712[], 'fraca'?]
/**
 * Cada palavra de hora e as horas que cabem nela; os nossos planos são em inglês. A palavra 'fraca' ("the sun", "blue sky") aparece a qualquer hora ("the sun is long gone",
 * "dark blue sky") e não desmente a descrição lida.
 */
const TERMOS_2712: readonly Termo2712[] = [
  [/\bbefore (?:the )?(?:dawn|sunrise|daybreak|first light|sun (?:rises|is up|comes up))\b/gi, ['night', 'dawn']], [/\b(?:before|until|till|awaiting|wait(?:s|ed|ing)? for) (?:the )?(?:morning|daylight|sunlight|day)\b/gi, ['night', 'dawn'], 'fraca'], [/\bafter (?:the )?(?:sunset|sundown|sun (?:sets|has set|goes down|is down))\b/gi, ['dusk', 'night']],
  [/\b(?:after dark|sun(?:'s| is| has| had| was)(?: (?!not\b|never\b|beat|blaz|burn|pour|shin|shone|look)\w+){0,2} (?:set|gone|down|disappeared|vanished)|sun (?:already set|just set|went down))\b/gi, ['night', 'dusk']], [/\btonight\b|\b(?:one|two|three|four|[1-4]) (?:o'clock )?in the morning\b/gi, ['night']], [/\bpre-?dawn\b/gi, ['dawn', 'night']], [/\bbreak of day\b/gi, ['dawn']], [/\bsmall hours\b/gi, ['night']], [/\bbreakfast time\b/gi, ['morning']], [/\bsun (?:is |stands |hangs )?(?:directly |straight |high )?overhead\b/gi, ['midday']],
  [/\bsky (?:[\w-]+ ){0,4}(?:orange|pink|crimson|scarlet|gold|golden)\b|\b(?:orange|pink|crimson|scarlet|golden) (?:sky|skies)\b/gi, ['sunset', 'dawn']], [/\bsky (?:[\w-]+ ){0,4}(?:indigo|violet)\b|\b(?:indigo|violet) (?:sky|skies)\b/gi, ['dusk', 'dawn', 'night']], [/\bnightfall\b/gi, ['dusk', 'night']],
  [/\bmidnight\b(?![- ]?(?:blue|black|purple|snack|sun)\b)/gi, ['night']], [/\bnight(?:[- ]?time)?\b(?![- ]?(?:lights?|lamps?|stands?|tables?|gowns?|dress|shirts?|clubs?|owls?|shift|vision|school|nurse|guard|cream|mode|and day)\b)/gi, ['night']],
  [/\b(?:moonless|starless|milky way|moon ?light|moon ?lit|star ?light|star ?lit|starry|sky full of stars|stars? (?:[\w-]+ ){0,2}(?:sparkl|twinkl|glitter|glimmer|shimmer|shin|fill|appear|emerg|scatter|hang|blaz|burn|com(?:e|es|ing) out)\w*|(?:sky|skies|heavens?) (?:[\w-]+ ){0,4}stars|stars (?:above|overhead|in the (?:[\w-]+ )?sky)|(?:under|beneath|below) (?:a|the) (?:full |crescent |bright |pale |silver )?moon)\b/gi, ['night', 'dusk', 'dawn']],
  [/\bmoon\b(?![- ](?:shaped|cakes?|pies?|landing|walk|rock|base|rover)\b)(?<!surface of the moon)/gi, ['night', 'dusk', 'dawn'], 'fraca'],
  [/\b(?:dawn|sunrise|daybreak|first light|rising sun|sun (?:rises|rising|rose|comes up|coming up|peeks|peeking))\b/gi, ['dawn']], [/\bmorning\b(?! (?:coat|glory|glories|star|sickness|shift|paper|newspaper|show)\b)/gi, ['morning']], [/\b(?:midday|noon|noontime|noontide)\b/gi, ['midday']], [/\bafternoon\b(?! tea\b)/gi, ['afternoon']],
  [/\b(?:sunset|sundown|setting sun|sun (?:sets|setting|dips|dipping|sinks|sinking|goes down|going down))\b(?! (?:orange|pink|boulevard|strip)\b)/gi, ['sunset']], [/\bgolden hour\b/gi, ['sunset', 'dawn', 'afternoon']], [/\b(?:dusk|twilight)\b/gi, ['dusk', 'dawn']], [/\bevening\b(?! (?:gowns?|dress|dresses|wear)\b)/gi, ['dusk', 'night', 'sunset']],
  [/\b(?:day ?light|day ?time|sun ?light|sun ?lit|sunshine|sunny|sun ?beams?|sun ?rays?|rays of sun|(?:bright|blazing|hot|harsh|scorching|midsummer|summer)(?: \w+)? sun|(?:clear|bright|brilliant|cloudless) blue (?:sky|skies)|broad day|(?:during|in the middle of) the day)\b(?![- ](?:yellow|smile|disposition|side|hats?|cream|screen|dress|glasses|shaped|god|tattoo|symbol|emblem|logo)\b)/gi, ['day', 'morning', 'midday', 'afternoon', 'dawn', 'sunset']], [/(?<!\b(?:dark|deep|inky|midnight|navy|dusky|darkening) )blue (?:sky|skies)\b|\bsun\b(?![- ](?:hats?|cream|screen|dress|glasses|shaped|god|tattoo|symbol|emblem|logo)\b)/gi, ['day', 'morning', 'midday', 'afternoon', 'dawn', 'sunset', 'dusk'], 'fraca'], [/(?<=[-–—] ?)DAY\b/g, ['day', 'morning', 'midday', 'afternoon', 'dawn', 'sunset']]]
/** Luz de lâmpada, vela ou fogo, ou o escuro: combina com noite, crepúsculo e amanhecer; com uma hora de sol, não. */
const FOGO_2712 = '(?:candles?|candlelight|candlesticks?|lamps?|lamplight|lamppost|lanterns?|bulbs?|chandeliers?|torch(?:es)?|flashlights?|headlights?|spotlights?|fire|fires|campfire|bonfire|fireplace|firelight|hearth|embers|neon|screens?|monitors?|street ?lights?|street ?lamps?)'
const LAMPADA_2712 = new RegExp(String.raw`\b(?:neon|bulbs?|fluorescent|LEDs?|headlights?|headlamps?|flashlights?|spotlights?|floodlights?|darkness|bonfires?|campfires?|(?:helmet|magnifying) lamps?|${FOGO_2712} (?:[\w-]+,? ){0,6}?(?:burn|flicker|cast|glow|cut|crackl|swing|flame|flare)\w*|(?:lit|illuminated|glowing|washed|bathed) (?:only |softly |faintly |dimly |just )?(?:by|with|in|under) (?:[\w-]+,? ){0,4}${FOGO_2712}|(?:light|glow|flicker|gleam|beam)s? (?:of|from) (?:[\w-]+,? ){0,4}${FOGO_2712}|(?:under|by|beside|near) (?:a|an|the|one|two|its|her|his)? ?(?:[\w-]+,? ){0,3}(?:lamps?|bulbs?|chandeliers?|street ?lights?|street ?lamps?|neon)|(?:lamp|lantern|candle|torch|fire|street|neon|fluorescent|stage|studio|disco) ?-?li(?:ght|t)s?|lit (?:candles?|lamps?|lanterns?)|dimly[- ]lit|dim(?:med)? (?:[\w-]+ ){0,2}(?:lights?|lighting|room|corridor|hallway|hall|cellar|basement|office|bar|workshop|attic)|pitch[- ](?:black|dark)|(?:in|into) (?:the |total |complete |near |deep )?dark(?:ness)?|dark(?:ened)? (?:room|forest|woods|street|alley|road|sky|house|corridor|hallway|cellar|basement|cave|tunnel|attic|theat(?:er|re)|cinema))\b`, 'i')
/** Lembrança ou sonho: acontece noutra hora, que não é a da história. */
const LEMBRANCA_2712 = /\bflash ?backs?\b|\b(?:in|inside|within) (?:a|an|the|his|her|their|my|its) (?:[\w-]+ ){0,2}(?:memory|memories|dreams?)\b|\b(?:memory|dream) (?:scene|sequence)\b|\bmemory of\b|(?:^|[-–—])\W*(?:memory|dream)\s*(?:[:.–—-]|$)|\b(?:remember|recall)(?:s|ed|ing)?\b|\bbrings? back\b|\bof (?:his|her|their|my) (?:childhood|youth)\b/i
/** O que vem antes da palavra e tira o valor dela: a negação, a imagem dentro da imagem ("a painting of a sunset") e o nome ("a sign reading…"). */
const NAO_VALE_2712 = /\b(?:no|without|not|never|until|away from|block(?:s|ing)? out)(?: (?:the|any|a|direct|natural|more)){0,2} $|\b(?:painting|picture|photo|photograph|poster|postcard|mural|drawing|print|screen|television|tv) (?:of|showing|shows|with)\b[^,.;:]{0,40}$|\b(?:reading|saying|says|called|titled|named|label+ed)\b[^,.;:]{0,40}$|\bgood $|\b(?:like|as \w+ as)(?: the| a)? $/i
/** "Dawn" e "Midnight" com maiúscula no meio da frase são nome. Vale a minúscula, a maiúscula inteira ("EXT. PIER - NIGHT") e a que abre a frase dizendo quando ("Night. A pier.", "Dawn breaks over…"). */
const ehPalavra = (t: string, de: number, ate: number): boolean => {
  const w = t.slice(de, ate)
  if (!/^\p{Lu}\p{Ll}/u.test(w)) return true
  return (/(?:^|[.,:;!?(–—-])\s*$/.test(t.slice(0, de)) && (/^\s*(?:[.:;–—-]|$)/.test(t.slice(ate)) || (!/^dawn$/i.test(w) && /^\s*,/.test(t.slice(ate))))) || (/(?:^|[.:!?])\s*$/.test(t.slice(0, de)) && /^ (?:sky|street|scene|shot|light|falls?|breaks?|over|in|at|on)\b/.test(t.slice(ate))) || /^(?:Before|After|Under|Beneath|Below|First|Golden|Setting|Bright|Blazing|Hot|Warm|Harsh|Broad|Starry|Sky) /.test(w)
}
/** "3 A.M." e "4:30 pm" na descrição, pela hora do relógio. */
const RELOGIO_2712 = /\b(1[0-2]|0?[1-9])(?::[0-5]\d)? ?([ap])\.? ?m\b\.?/gi
const doRelogio = (n: number, tarde: boolean): readonly Hora2712[] => { const h = (n % 12) + (tarde ? 12 : 0); return h < 5 || h >= 20 ? ['night'] : h < 7 ? ['dawn', 'morning'] : h < 12 ? ['morning'] : h < 13 ? ['midday'] : h < 17 ? ['afternoon'] : ['dusk', 'sunset', 'afternoon', 'night'] }
/** Lugar que não vê a luz de fora: sem janela, sem luz do dia, debaixo da terra, no fundo do mar ou no espaço. */
const SEM_LUZ_DE_FORA_2712 = /\b(?:windowless|(?:no|without|not a single)(?: (?:any|a))?(?: [\w-]+)? windows?|(?:no|without|zero|(?:shut|cut|sealed) off from)(?: (?:any|the|natural|direct|outside|trace of|hint of)){0,2} (?:day ?light|sun ?light|natural light|outside light)|under ?ground|basements?|cellars?|bunkers?|catacombs?|crypts?|tombs?|caves?|caverns?|mine ?shafts?|dungeons?|sewers?|tunnels?|(?:bank|steel|sealed) vaults?|vault door|ocean floor|sea ?floor|sea ?bed|deep sea|outer space|space station|spaceships?)\b/i
export interface LuzDaDescricao2712 { /** as horas que cabem no que a descrição diz; [] = ela diz mais de uma; null = não diz hora */ horas: readonly Hora2712[] | null; /** só palavras fracas dizem a hora */ fraca: boolean; lampada: boolean; lembranca: boolean; /** o lugar não vê a luz de fora, e a descrição não fala de luz nenhuma do céu */ fechada: boolean }
const HORAS_DE_SOL: readonly Hora2712[] = ['morning', 'midday', 'afternoon', 'day']
/** As palavras de luz da descrição. Não mandam: conferem a hora que os leitores provaram. */
export function luzDaDescricao2712(descricao: string | null | undefined): LuzDaDescricao2712 {
  let t = String(descricao ?? ''), horas: readonly Hora2712[] | null = null, primeira = Infinity, fraca = true
  for (const [re, valem, peso] of [[RELOGIO_2712, null] as const, ...TERMOS_2712]) t = t.replace(re, (w: string, ...resto: unknown[]) => {
    const de = resto.find((x) => typeof x === 'number') as number, cabem = valem ?? doRelogio(Number(resto[0]), /p/i.test(String(resto[1])))
    if (NAO_VALE_2712.test(t.slice(0, de)) || !ehPalavra(t, de, de + w.length)) return ' '.repeat(w.length)
    // a ordem de preferência é a da palavra que vem primeiro no texto
    const [a, b]: ReadonlyArray<readonly Hora2712[]> = !horas ? [cabem, cabem] : de < primeira ? [cabem, horas] : [horas, cabem]
    horas = a.filter((h) => b.includes(h)); primeira = Math.min(primeira, de); fraca = fraca && peso === 'fraca'
    return ' '.repeat(w.length)
  })
  const lampada = LAMPADA_2712.test(String(descricao ?? ''))
  // sol e escuridão na mesma descrição ("the daytime shift", numa sala "pitch black"): a palavra de sol pode ser de outra coisa, e só confirma
  if (horas && lampada && (horas as readonly Hora2712[]).some((h) => HORAS_DE_SOL.includes(h))) fraca = true
  return { horas, fraca: !!horas && fraca, lampada, lembranca: LEMBRANCA_2712.test(String(descricao ?? '')), fechada: !horas && SEM_LUZ_DE_FORA_2712.test(String(descricao ?? '')) }
}
/** A descrição lida que é a deste plano: o texto do plano traz mais coisa (estilo, elenco, regras), e a casa troca uma palavra ou outra. */
function quadroDoPlano(descricao: string, quadros: readonly QuadroLido2712[] | null | undefined): Hora2712 | null {
  const do_plano = new Set(letras(descricao).split(' ')); let melhor = { nota: 0.6, tamanho: 0, hora: null as Hora2712 | null }
  for (const q of quadros ?? []) {
    const p = [...new Set(letras(q.texto).split(' '))].filter((x) => x.length > 2), nota = p.length ? p.filter((x) => do_plano.has(x)).length / p.length : 0
    if (nota > melhor.nota || (nota === melhor.nota && p.length > melhor.tamanho)) melhor = { nota, tamanho: p.length, hora: q.hora }
    else if (nota === melhor.nota && p.length === melhor.tamanho && q.hora !== melhor.hora) melhor.hora = null
  }
  return melhor.hora
}
const VIZINHAS: ReadonlyArray<readonly Hora2712[]> = [['dawn', 'morning'], ['sunset', 'dusk'], ['dusk', 'night'], HORAS_DE_SOL]
const perto = (a: Hora2712, b: Hora2712): boolean => a === b || VIZINHAS.some((v) => v.includes(a) && v.includes(b))

/** Uma cena do filme: a hora de cada frase dela e a descrição da imagem (ou a de cada parte, no roteiro marcado). */
export interface CenaDaHora2712 { frases: readonly HoraDaFrase2712[] | null | undefined; descricoes: readonly string[] }
export interface OndeDaHora2712 { cena: number; /** qual das descrições da cena */ descricao?: number; /** qual das frases */ frase?: number; /** a última frase que o plano mostra */ fim?: HoraDaFrase2712 | null; /** o plano é feito só da frase, e a fala já mudou a hora dentro da cena */ soFala?: boolean }
/**
 * A hora de um plano. A que a descrição prova vence. Sem ela, a da fala, se a fala a prova e se nada na descrição a desmente. `h: null` = o pedido não fala da hora deste plano.
 * `daDescricao` = a descrição já fala da luz (a foto não precisa de mais nada).
 */
export function horaDoPlano2712(cenas: readonly CenaDaHora2712[], quadros: readonly QuadroLido2712[] | null | undefined, onde: OndeDaHora2712): { h: HoraDoPlano2712 | null; daDescricao: boolean } {
  const nada = { horas: null, fraca: false, lampada: false, lembranca: false, fechada: false }
  const le = (texto: string | undefined): { hora: Hora2712 | null; briga: boolean; luz: LuzDaDescricao2712 } => {
    const luz = texto ? luzDaDescricao2712(texto) : nada, lida = texto ? quadroDoPlano(texto, quadros) : null, briga = !!lida && !!luz.horas?.length && !luz.fraca && !luz.horas.includes(lida)
    return { hora: briga ? null : lida, briga, luz }
  }
  const frases = cenas[onde.cena]?.frases ?? [], f = frases[onde.frase ?? 0], d = le(onde.soFala ? undefined : cenas[onde.cena]?.descricoes[onde.descricao ?? 0])
  if (d.hora) return { h: { hora: d.hora, dita: true, descrita: true }, daDescricao: true }
  // de dia, só com prova: o clima da história não basta
  const fala = f && !f.semCeu && (f.dita || !HORAS_DE_SOL.includes(f.hora)) ? f : null
  if (d.briga || (d.luz.horas && (!fala || !d.luz.horas.includes(fala.hora))) || (d.luz.lampada && fala && HORAS_DE_SOL.includes(fala.hora)) || (d.luz.lembranca && !f?.propria)) return { h: null, daDescricao: true }
  if (!fala) return { h: null, daDescricao: false }
  // a sala sem janela não recebe o sol da fala; a noite não acende nada lá dentro, e fica
  if (fala.hora !== 'night' && d.luz.fechada) return { h: null, daDescricao: true }
  // a fala não diz a hora desta frase, e desde a última vez que disse uma descrição mostrou outra: não se sabe mais que horas são
  const antes = cenas.slice(0, onde.cena).map((c) => c.frases?.length ?? 0), aqui = antes.reduce((x, y) => x + y, 0) + (onde.frase ?? 0), todas = cenas.flatMap((c) => c.frases ?? [])
  const dita = todas.slice(0, aqui + 1).findLastIndex((x) => x.propria)
  let mostrada: Hora2712 | null = null, inicio = 0
  for (let c = 0; c <= onde.cena; c++) {
    const n = cenas[c]?.frases?.length ?? 0
    for (const [k, texto] of (cenas[c]?.descricoes ?? []).entries()) { if (c === onde.cena && k >= (onde.descricao ?? 0)) break; const x = le(texto); if (x.hora && !x.luz.lembranca && inicio + Math.min(k, Math.max(0, n - 1)) >= dita) mostrada = x.hora }
    inicio += n
  }
  if (mostrada && !perto(mostrada, fala.hora)) return { h: null, daDescricao: true }
  const vira = onde.fim && !onde.fim.semCeu && onde.fim.dita && fala.dita && onde.fim.hora !== fala.hora && !d.luz.horas ? onde.fim.hora : undefined
  return { h: { hora: fala.hora, dita: fala.dita, ...(vira ? { vira } : {}) }, daDescricao: !!d.luz.horas }
}

/**
 * O que o bloco diz da hora. Todos os planos na mesma: uma frase no cabeçalho ("TIME OF DAY: NIGHT in every shot: dark night sky, no daylight, the same night as the end of Part 1."). Horas diferentes, ou um plano de
 * que não se sabe: uma etiqueta curta em cada plano que tem hora, e nada no cabeçalho. `antes` = a hora em que o bloco anterior acabou.
 */
export function horasDoBloco2712(planos: ReadonlyArray<HoraDoPlano2712 | null>, parte: number, antes: Hora2712 | null): { cabecalho: string; etiquetas: string[] | null } {
  const [h] = planos
  if (h && planos.every((p) => p && p.hora === h.hora && !p.vira)) {
    const [nome, luz, curta] = LUZ[h.hora]
    return { cabecalho: `TIME OF DAY: ${nome} in every shot${planos.every((p) => p?.dita) ? '' : ' unless the shot names another time'}${planos.every((p) => p?.descrita) ? ', with the light described there' : `: ${luz}`}${parte > 1 && antes === h.hora ? `, the same ${curta} as the end of Part ${parte - 1}` : ''}.`, etiquetas: null }
  }
  return { cabecalho: '', etiquetas: planos.some(Boolean) ? planos.map((p) => (p ? `It is ${NO_PLANO[p.hora]}${p.vira ? `, turning to ${NO_PLANO[p.vira]} by the end of the shot` : ''}.` : '')) : null }
}
const NO_PLANO: Readonly<Record<Hora2712, string>> = { night: 'night', dawn: 'dawn', morning: 'morning', midday: 'midday', afternoon: 'afternoon', day: 'daytime', sunset: 'sunset', dusk: 'dusk' }
const LINHA_2712 = /^\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s/u
/** A etiqueta de cada plano, no fim da linha dele. É o último passo do envio, como o texto da câmera: quem confere o filme lê o pedido sem ela. `volta` = tira. */
export function comHoraNosPlanos2712(prompt: string, etiquetas: readonly string[] | null | undefined, volta = false): string {
  if (!etiquetas?.some(Boolean)) return prompt
  let plano = -1
  return prompt.split('\n').map((linha) => {
    if (!LINHA_2712.test(linha)) return linha
    const e = etiquetas[++plano]
    return !e ? linha : volta ? (linha.endsWith(` ${e}`) ? linha.slice(0, -e.length - 1) : linha) : `${linha} ${e}`
  }).join('\n')
}
/**
 * O pedido da foto de uma cena, com a hora do plano que ela abre: a foto vira o primeiro quadro do bloco, e as duas têm de dizer o mesmo. `descricoes` = o texto de cada cena, sem o que a casa acrescenta. A descrição
 * que já fala da luz fica como está.
 */
export function comHoraNaFoto2712(pedido: string, filme: Pick<HoraDoFilme2712, 'horas' | 'quadros'> | null | undefined, cena: number, descricoes: readonly string[]): string {
  if (!filme?.horas || !pedido || pedido.includes('TIME OF DAY:')) return pedido
  const { h, daDescricao } = horaDoPlano2712(filme.horas.map((frases, i) => ({ frases, descricoes: [descricoes[i] ?? ''] })), filme.quadros, { cena })
  if (!h || daDescricao) return pedido
  return `${pedido.replace(/\s+$/, '')}${/[.!?]\s*$/.test(pedido) ? '' : '.'} TIME OF DAY: ${LUZ[h.hora][0]}, ${LUZ[h.hora][1]}.`
}
/** Para o registro do filme: só contagens e as horas, nunca o texto. */
export const relatoDaHora2712 = (f: HoraDoFilme2712 | null) => ({ versao: HORA_DO_DIA_2712_VERSAO, lida: !!f?.horas, ...(f?.motivo ? { motivo: f.motivo } : {}), ...(f?.motivo_quadros ? { motivo_quadros: f.motivo_quadros } : {}),
  ...(f?.horas ? { dita: f.horas.flat().some((x) => x.dita), horas: f.horas.flat().map((x) => (x.semCeu ? '-' : x.hora)) } : {}), ...(f?.quadros ? { quadros: f.quadros.map((q) => q.hora ?? '-') } : {}) })
/** A sonda da casa: { tipo: 'hora', pedido?, falas, quadros? }. */
export function lerPedidoDaHora2712(b: unknown): HistoriaDaHora2712 | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null, lista = (v: unknown): v is string[] => Array.isArray(v) && v.length >= 1 && v.length <= 14 && v.every((x) => typeof x === 'string' && x.length <= 900)
  if (!o || o.tipo !== 'hora' || !lista(o.falas) || !o.falas.some((f) => f.trim())) return null
  if (o.quadros !== undefined && !lista(o.quadros)) return null
  return { pedido: typeof o.pedido === 'string' ? o.pedido.slice(0, 3_000) : null, falas: o.falas, ...(lista(o.quadros) ? { quadros: o.quadros } : {}) }
}
