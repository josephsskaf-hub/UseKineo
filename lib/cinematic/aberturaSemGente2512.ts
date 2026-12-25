// KINEO-ABERTURA-SEM-GENTE-2512 — a imagem inicial traz gente que a cena não tem. Filme da casa: a cena pedia só o trem chegando; a moldura de toda cena de
// história diz "characters act naturally within the scene", a imagem nasceu com uma mulher andando nos trilhos, e o filme começou com a passageira já fora do trem,
// antes de a voz contar que ela desce. A trava que tira esse convite (personagemAjuste) só roda quando o filme tem elenco lido; sem elenco, nada tirava.
// Dois degraus: (1) cena cujo plano não mostra ninguém perde o convite; (2) só quando o sujeito do plano é, com certeza, coisa ou lugar, e nem o plano nem a fala
// citam alguém, entra "No people". Na dúvida (palavra que pode ser ofício ou nome), fica no degrau 1: nunca se apaga a pessoa da cena. Módulo puro.
import { CLAUSULA_PERFORMANCE, CLAUSULA_SEM_GENTE, visualMostraAlguem } from '@/lib/cinematic/personagemAjuste'

export type ModoAberturaSemGente2512 = 'off' | 'public'
/** 'off' = os planos de antes, byte a byte. */
export const ABERTURA_SEM_GENTE_2512: ModoAberturaSemGente2512 = 'public'
export const ABERTURA_SEM_GENTE_2512_VERSAO = 'abertura_sem_gente_2512_v1'

const inteira = (s: string) => new RegExp(`^(?:${s})$`, 'i')
/** Sujeitos que são coisa ou lugar. Lista fechada: o que não está aqui é dúvida. */
const COISA = inteira('trains?|locomotive|platforms?|stations?|tracks?|railway|suitcases?|bags?|boxes|box|chests?|maps?|letters?|envelopes?|books?|diary|notebooks?|photographs?|photos?|clocks?|watch|watches|pocketwatch|keys?|doors?|doorway|gates?|windows?|houses?|cabin|cottage|mansion|castles?|towers?|lighthouses?|temples?|church|bridges?|roads?|streets?|alley|highway|city|cityscape|skyline|town|village|square|harbou?r|pier|docks?|ships?|boats?|submarine|planes?|airplane|aircraft|rockets?|spacecraft|satellites?|cars?|trucks?|bus|buses|bicycles?|motorcycles?|wheels?|engines?|machines?|computers?|screens?|phones?|smartphones?|telephones?|radios?|televisions?|lamps?|lanterns?|candles?|fires?|flames?|bonfire|smoke|fog|mist|storms?|clouds?|sky|rain|snow|snowflakes?|lightning|sun|sunrise|sunset|moon|stars?|galaxy|galaxies|planets?|earth|mars|venus|universe|ocean|sea|waves?|lakes?|rivers?|waterfalls?|beach|islands?|deserts?|dunes?|mountains?|volcano|volcanoes|canyon|valley|caves?|cavern|forests?|jungle|trees?|leaves|leaf|flowers?|roses?|fields?|gardens?|parks?|meadows?|hallways?|corridors?|rooms?|bedrooms?|kitchens?|library|laborator(?:y|ies)|museum|office|stage|stairs|staircase|tables?|desks?|chairs?|beds?|cups?|bowls?|jars?|bottles?|glass|bread|loaf|cakes?|honey|coffee|food|coins?|gold|crystals?|gems?|statues?|swords?|crown|rings?|necklace|mirrors?|paintings?|portraits?|signs?|billboards?|flags?|ruins|pyramids?|tombs?|graves?|cemetery|fossils?|bones?|skeletons?|rocks?|stones?|icebergs?|glaciers?')
/** Palavras em -er/-or/-ist/-ian que não são ofício. */
const NAO_E_OFICIO = inteira('water|river|tower|flower|winter|summer|paper|letter|corner|center|power|weather|silver|copper|amber|ember|leather|timber|lumber|ladder|locker|counter|container|computer|speaker|heater|freezer|cooker|burner|lantern|shutter|glitter|glacier|crater|border|layer|cover|over|under|after|never|ever|other|another|further|farther|closer|deeper|darker|brighter|lower|upper|outer|inner|later|slower|higher|former|floor|door|outdoor|indoor|color|colour|motor|reactor|tractor|projector|elevator|monitor|mirror|interior|exterior|horror|harbor|harbour|vapor|meteor|per|her|mist|twist|exist|persist|fist|wrist|list|gist|amid|ancient|christmas|equator|feather|butter|pepper|ginger|clover|cluster|chapter|shimmer|flicker|flutter|hover|linger|shiver|gather|enter|offer|differ|appear|disappear|near|far|air|stair|chair|pair|repair|affair')
const PODE_SER_OFICIO = /(?:er|ers|or|ors|ist|ists|ian|ians|eur|eurs|ess|esses|man|men|woman|women|ant|ants|ee|ees|herd|herds|maid|maids|smith|smiths|keeper|folk)$/i
const PODE_SER_OFICIO_EXCECAO = inteira('distant|elegant|giant|vibrant|radiant|brilliant|instant|constant|important|abundant|fragrant|significant|dominant|plant|plants|slant|tree|trees|see|coffee|three|free|knee|degree|glass|darkness|less|endless|weightless|motionless|cloudless|moonless|stainless|express|press|dress|cress|mess|wilderness|stillness|emptiness|silence|human|german|roman|ottoman|then|when|open|golden|wooden|frozen|broken|hidden|sudden|men')
const GENTE = /\b(?:people|persons?|humans?|crowds?|someone|somebody|anyone|everyone|nobody|he|she|him|his|her|hers|they|them|their|who|whose|widows?|widowers?|brides?|grooms?|thie(?:f|ves)|clowns?|nuns?|monks?|priests?|kings?|queens?|princes?|princess(?:es)?|knights?|orphans?|ghosts?|spirits?|family|families|couples?|twins?|friends?|strangers?|guests?|guards?|chefs?|cooks?|pilots?|captains?|crews?|soldiers?|army|troops|villagers?|tourists?|cyclists?|kids?|bab(?:y|ies)|child(?:ren)?|boys?|girls?|m[ae]n|wom[ae]n|lad(?:y|ies)|gentlem[ae]n|elders?|teens?|teenagers?|hero(?:es)?|heroines?|figures?|silhouettes?|shadowy|faces?|hands?|fingers?|feet|footsteps|eyes|characters?|robots?|creatures?|monsters?|astronauts?|scientists?|doctors?|nurses?|athletes?|artists?|students?|teachers?|workers?|passengers?|travell?ers?|players?|dancers?|singers?|identity|named)\b/i

const palavras = (s: string) => String(s ?? '').match(/[\p{L}][\p{L}'’-]*/gu) ?? []
const duvida = (texto: string): boolean => GENTE.test(texto) || palavras(texto).some((p) => PODE_SER_OFICIO.test(p) && !NAO_E_OFICIO.test(p) && !COISA.test(p) && !PODE_SER_OFICIO_EXCECAO.test(p))
  || /(?<=[\p{Ll},] )\p{Lu}\p{Ll}+/u.test(texto) // nome próprio no meio da frase

/** O plano é, com certeza, de coisa ou lugar? O sujeito (até o 1º verbo ou vírgula) termina numa palavra da lista e ninguém é citado. */
export function planoSoDeCoisa2512(visual: string, fala = ''): boolean {
  const v = String(visual ?? '').replace(/^\s*(?:(?:extreme |medium )?(?:close[- ]up|wide|aerial|low[- ]angle|high[- ]angle|tracking|medium|establishing)(?: shot| view)?(?: of)?|(?:a|an|the) (?:close[- ]up|wide shot|aerial (?:shot|view)|view|shot)(?: shot)? of)\s+/i, '')
  if (!v.trim() || duvida(v) || duvida(fala)) return false
  // o núcleo do sujeito, antes da 1ª preposição ou pausa: "a drunk beside a door" não é uma porta
  const sujeito = v.split(/[,.;:]|\b(?:of|in|on|at|by|with|near|under|over|beside|beneath|behind|above|below|inside|outside|from|to|into|across|along|through|against|between|amid|among|around|toward|towards)\b/i)[0]
  return palavras(sujeito).slice(0, 6).some((p) => COISA.test(p))
}

/** Os planos do filme sem elenco lido. `semConvite` e `semGente` = nº das cenas, para medir. Nunca mexe no array recebido. */
export function planosSemGenteInventada2512(a: { prompts: readonly string[]; visuals: readonly (string | null | undefined)[]; falas: readonly (string | null | undefined)[] }, modo: ModoAberturaSemGente2512 = ABERTURA_SEM_GENTE_2512): { prompts: string[]; semConvite: number[]; semGente: number[] } {
  const semConvite: number[] = [], semGente: number[] = []
  if (modo !== 'public') return { prompts: [...a.prompts], semConvite, semGente }
  const prompts = a.prompts.map((p, i) => {
    const v = String(a.visuals[i] ?? '')
    if (!v.trim() || visualMostraAlguem(v) || !p.includes(CLAUSULA_PERFORMANCE)) return p
    let out = p.split(CLAUSULA_PERFORMANCE).join('')
    semConvite.push(i + 1)
    if (planoSoDeCoisa2512(v, String(a.falas[i] ?? '')) && !out.includes(CLAUSULA_SEM_GENTE.trim())) { out = `${out.replace(/\s+$/, '')}${CLAUSULA_SEM_GENTE}`; semGente.push(i + 1) }
    return out
  })
  return { prompts, semConvite, semGente }
}
