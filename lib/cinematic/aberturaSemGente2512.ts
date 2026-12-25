// KINEO-ABERTURA-SEM-GENTE-2512 — a imagem inicial traz gente que a cena não tem. Filme da casa: a cena pedia só o trem chegando; a moldura de toda cena de
// história diz "characters act naturally within the scene", a imagem nasceu com uma mulher andando nos trilhos, e o filme começou com a passageira já fora do trem,
// antes de a voz contar que ela desce. A trava que tira esse convite (personagemAjuste) só roda quando o filme tem elenco lido; sem elenco, nada tirava.
// Dois degraus: (1) cena cujo plano não mostra ninguém perde o convite; (2) "No people" só entra quando o plano COMEÇA por uma coisa ou lugar e TODAS as palavras
// do plano e da fala são conhecidas daqui. Qualquer palavra de fora (ofício, nome, pronome, outra língua) é dúvida, e dúvida só perde o convite: nunca se apaga a
// pessoa da cena. Por isso não há lista de ofícios: "witch", "samurai", "Elena" e "hombre" caem sozinhos. Módulo puro.
import { secoesDasCenas } from '@/lib/kling4QuatroPlanos'
import { CLAUSULA_PERFORMANCE, CLAUSULA_SEM_GENTE, visualMostraAlguem } from '@/lib/cinematic/personagemAjuste'

export type ModoAberturaSemGente2512 = 'off' | 'public'
/** 'off' = os planos de antes, byte a byte. */
export const ABERTURA_SEM_GENTE_2512: ModoAberturaSemGente2512 = 'public'
export const ABERTURA_SEM_GENTE_2512_VERSAO = 'abertura_sem_gente_2512_v2'

const conjunto = (s: string) => new Set(s.split(/\s+/).filter(Boolean))
/** Coisas e lugares que podem ser o assunto do plano. Retrato, foto, estátua e esqueleto ficam de fora: "no human figures" os apagaria. */
const COISA = conjunto(`train trains locomotive platform platforms station stations track tracks railway suitcase suitcases bag bags box boxes chest chests map maps scroll scrolls letter letters envelope envelopes
  book books diary notebook notebooks clock clocks pocketwatch key keys door doors doorway gate gates window windows house houses cabin cottage mansion castle castles tower towers lighthouse lighthouses temple temples church
  bridge bridges road roads street streets alley highway city cityscape skyline town village square harbor harbour pier dock docks ship ships boat boats submarine plane planes airplane aircraft rocket rockets spacecraft
  satellite satellites car cars truck trucks bus buses bicycle bicycles motorcycle motorcycles wheel wheels engine engines machine machines computer computers screen screens phone phones smartphone smartphones telephone
  telephones radio radios television televisions lamp lamps lantern lanterns candle candles fire fires flame flames bonfire smoke fog mist storm storms cloud clouds sky rain snow snowflake snowflakes lightning sun sunrise
  sunset moon star stars galaxy galaxies planet planets universe ocean sea wave waves lake lakes river rivers waterfall waterfalls beach island islands desert deserts dune dunes mountain mountains hill hills volcano
  volcanoes canyon valley cave caves cavern forest forests jungle tree trees leaf leaves flower flowers rose roses field fields garden gardens park parks meadow meadows hallway hallways corridor corridors room rooms
  bedroom bedrooms kitchen kitchens library laboratory museum office staircase stairs table tables desk desks chair chairs bed beds cup cups bowl bowls jar jars bottle bottles glass bread loaf cake cakes honey coffee food
  coin coins gold crystal crystals gem gems sword swords necklace mirror mirrors flag flags ruins pyramid pyramids tomb tombs grave graves cemetery fossil fossils rock rocks stone stones iceberg icebergs glacier glaciers
  barn barns bell bells`)
/** O que cerca a coisa: nunca é o assunto. "shadow" sozinho pode ser de alguém e fica de fora. */
const EM_VOLTA = conjunto(`light lights sunlight moonlight candlelight firelight starlight darkness distance background foreground night day morning afternoon evening dawn dusk midnight noon hour hours minute minutes second
  seconds year years century centuries time moment silence sound sounds air wind ground surface edge edges side sides top bottom center corner corners middle end row rows line lines shadows dust ash wood metal iron steel
  brass paper water ice heat cold needle lid handle page pages roof wall walls floor floors ceiling shelf shelves curtain curtains counter grass hay details texture`)
const QUALIDADE = conjunto(`old new small big large huge tiny little giant tall short long wide narrow deep high low empty quiet silent still calm dark dim bright soft warm cold cool hot dry wet rusty dusty muddy foggy misty snowy
  rainy stormy sunny cloudy windy sandy rocky icy wooden brass iron steel stone metal glass paper leather golden silver red blue green yellow orange purple pink black white grey gray brown pale colorful colourful ancient
  antique vintage modern abandoned broken cracked closed open half locked hidden secret lonely remote distant dense thick thin heavy light round smooth rough sharp clean clear simple rustic quaint cozy grand vast endless
  massive enormous beautiful majestic mysterious eerie serene peaceful intricate ornate flickering glowing night single second first last next final same whole full`)
const ARTIGO = conjunto('a an the its this that these those one two three four five six seven eight nine ten every each no some many several all both another')
const LIGACAO = conjunto(`of in on at by with near under over beside beneath behind above below inside outside from to into onto across along through against between amid amidst among around toward towards beyond before after
  until during without and or but then as while where when it is was are were be been has had will would could can may might must never always still again now here there not only just too very so far away up down out off
  back forever once twice more most almost`)
const COMO = conjunto('softly slowly gently brightly dimly barely quietly silently steadily faintly suddenly deeply calmly endlessly abruptly violently gradually')
/** Verbos que uma coisa faz. */
const VERBO = conjunto(`sits stands lies rests hangs leans floats drifts halts stops waits arrives leaves passes moves rolls turns spins rises falls sets shines glows burns flickers fades vanishes appears disappears opens closes
  creaks rattles rings ticks echoes hums trembles shakes swings sways crashes breaks collapses crumbles melts freezes erupts explodes spreads covers fills surrounds stretches leads runs flows winds towers reveals reflects
  casts illuminates begins ends remains stays lands launches sinks sails crosses points sat stood lay rested hung drifted stopped arrived left passed moved rolled turned rose fell shone burned flickered faded vanished
  appeared disappeared opened closed rang ticked echoed crashed broke collapsed melted froze erupted exploded spread covered filled began ended remained stayed landed sank sailed crossed came went come go sit stand rest hang float drift move roll turn spin rise fall shine glow burn flicker fade
  tremble shake swing sway crash cover fill stretch run flow`)
/** Gestos e estados de gente, e gente que acaba em -ing ou -ed. */
const DE_GENTE = conjunto(`king being beings sibling siblings darling hireling underling laughing crying smiling singing dancing walking running talking whispering praying fighting cooking eating drinking sleeping reading writing
  playing working wearing holding watching looking waving sitting beloved betrothed accused deceased kindred married wounded injured hooded masked dressed bearded`)

/** Para quem precisa da mesma régua de palavras: coisa ou lugar, e qualidade. */
export const ehCoisa2512 = (p: string): boolean => COISA.has(p) || EM_VOLTA.has(p)
export const ehQualidade2512 = (p: string): boolean => QUALIDADE.has(p)
const conhecida = (p: string): boolean => COISA.has(p) || EM_VOLTA.has(p) || QUALIDADE.has(p) || ARTIGO.has(p) || LIGACAO.has(p) || COMO.has(p) || VERBO.has(p) || (/[a-z]{2,}(?:ing|ed)$/.test(p) && !DE_GENTE.has(p))
const qualifica = (p: string): boolean => QUALIDADE.has(p) || (/[a-z]{2,}(?:ing|ed)$/.test(p) && !DE_GENTE.has(p))
/** Sem artigo na frente, uma coisa no singular pode ser nome de gente: "Rose opens the door". Só chuva, neve, fogo e o plural passam. */
const SEM_ARTIGO = /^(?:rain|snow|smoke|fog|mist|fire|lightning|honey|coffee|bread|food|\p{L}+s)$/u

/** Todas as palavras são conhecidas, nenhum nome próprio, e todo artigo leva a uma coisa ("the old" sozinho pode ser gente). */
function fraseSemNinguem(frase: string, plano: boolean): boolean {
  const cruas = frase.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []
  if (!cruas.length) return true
  if (cruas.some((p, i) => (i > 0 && /^\p{Lu}/u.test(p)) || !(/^\d+(?:st|nd|rd|th)?(?:-century)?$/.test(p) || p.toLowerCase().split('-').every(conhecida)))) return false
  const ps = cruas.map((p) => p.toLowerCase())
  const nucleo = (i: number): number => { while (i < ps.length && !COISA.has(ps[i]) && qualifica(ps[i])) i++; return i }
  for (let i = 0; i < ps.length; i++) if (ARTIGO.has(ps[i])) { const p = ps[nucleo(i + 1)] ?? ''; if (!COISA.has(p) && !EM_VOLTA.has(p)) return false }
  const temArtigo = ARTIGO.has(ps[0]), n = nucleo(temArtigo ? 1 : 0), assunto = ps[n] ?? ''
  if (!plano && LIGACAO.has(ps[0])) return true
  return (COISA.has(assunto) || (!plano && EM_VOLTA.has(assunto))) && (temArtigo || n > 0 || SEM_ARTIGO.test(assunto))
}
/** A marcação de busca de uma parte ("train tracks at night"): sem gramática, só a régua das palavras conhecidas. */
const marcaSemNinguem = (m: string): boolean => (String(m ?? '').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).every((p, i) => (i === 0 || !/^\p{Lu}/u.test(p)) && (/^\d+$/.test(p) || p.toLowerCase().split('-').every(conhecida)))
const frases = (t: string) => String(t ?? '').split(/[.!?…;:\n]+/u).filter((f) => f.trim())

/** O plano é, com certeza, de coisa ou lugar, e a fala (em inglês) não cita ninguém? */
export function planoSoDeCoisa2512(visual: string, fala = '', marcas: readonly string[] = []): boolean {
  const v = String(visual ?? '').slice(0, 1200).replace(/^\s*(?:(?:a|an|the)\s+)?(?:(?:extreme|medium|wide|aerial|low[- ]angle|high[- ]angle|tracking|establishing|slow)\s+){0,3}(?:close[- ]up|shot|view)(?:\s+(?:shot|view))?\s+of\s+/i, '')
  const f = frases(v)
  return f.length > 0 && marcas.every(marcaSemNinguem) && f.every((x) => fraseSemNinguem(x, true)) && frases(String(fala ?? '').slice(0, 1200)).every((x) => fraseSemNinguem(x, false))
}

/** As marcações de cada cena. Sem casar parte com cena, todas valem para todas: na dúvida, ninguém é apagado. */
export function marcasPorCena2512(partes: ReadonlyArray<{ voiceover: string; pexelsQuery: string }>, falas: readonly string[]): string[][] {
  const grupos = secoesDasCenas(partes, falas), todas = partes.map((p) => p.pexelsQuery ?? '')
  return falas.map((_, i) => grupos?.[i]?.map((k) => todas[k]) ?? todas)
}

/** Os planos do filme sem elenco lido. `semConvite` e `semGente` = nº das cenas, para medir. Nunca mexe no array recebido. */
export function planosSemGenteInventada2512(a: { prompts: readonly string[]; visuals: readonly (string | null | undefined)[]; falas: readonly (string | null | undefined)[]; /** as marcações das partes que a cena junta: cada uma vira um plano com a mesma moldura */ marcas?: readonly (readonly string[])[] }, modo: ModoAberturaSemGente2512 = ABERTURA_SEM_GENTE_2512): { prompts: string[]; semConvite: number[]; semGente: number[] } {
  const semConvite: number[] = [], semGente: number[] = []
  if (modo !== 'public') return { prompts: [...a.prompts], semConvite, semGente }
  const prompts = a.prompts.map((p, i) => {
    const v = String(a.visuals[i] ?? '')
    if (!v.trim() || visualMostraAlguem(v) || !p.includes(CLAUSULA_PERFORMANCE)) return p
    let out = p.split(CLAUSULA_PERFORMANCE).join('')
    semConvite.push(i + 1)
    if (planoSoDeCoisa2512(v, String(a.falas[i] ?? ''), a.marcas?.[i] ?? []) && !out.includes(CLAUSULA_SEM_GENTE.trim())) { out = `${out.replace(/\s+$/, '')}${CLAUSULA_SEM_GENTE}`; semGente.push(i + 1) }
    return out
  })
  return { prompts, semConvite, semGente }
}
