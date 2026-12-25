// KINEO-UMA-PESSOA-SO-2512 — a ordem "the only person in this shot is the same main character; any other person … is replaced" segura o rosto no plano de uma pessoa, e apaga a segunda
// no plano de duas: "Two strangers huddle under an umbrella" ia ao desenho pedindo uma pessoa só. Em 30 dias ela foi em 40 de 301 filmes de cliente.
// Quem conta gente é a FALA e a marcação daquele plano, nunca a ficha nem o visual que nós escrevemos. Só tira a ordem com prova de mais alguém EM CENA: pessoa ausente (carta dela, saudade
// dela, "sem ela", a foto dela), estatística e "a maioria das pessoas pensa" não contam. Na dúvida, a ordem fica, como sempre foi. Módulo puro.
import { generoDoNome } from '@/lib/cinematic/elencoEpoca'

export type ModoUmaPessoaSo2512 = 'off' | 'public'
/** 'off' = a ordem de antes, em todos os planos em que ia, byte a byte. */
export const UMA_PESSOA_SO_2512: ModoUmaPessoaSo2512 = 'public'
export const UMA_PESSOA_SO_2512_VERSAO = 'uma_pessoa_so_2512_v1'
export interface TextoDoPlano2512 { fala: string; marcador?: string | null }

const L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])'
/** Uma pessoa, em inglês. */
const UM = 'man|woman|boy|girl|kid|child|baby|toddler|teenager|teen|lady|gentleman|guy|person|stranger|mother|father|mom|mum|dad|parent|wife|husband|son|daughter|brother|sister|twin|grandmother|grandfather|grandma|grandpa|uncle|aunt|cousin|niece|nephew|friend|boyfriend|girlfriend|lover|bride|groom|neighbou?r|boss|teacher|student|classmate|colleague|partner|rival|enemy|doctor|nurse|surgeon|patient|driver|passenger|baker|chef|cook|waiter|waitress|customer|barista|fisherman|sailor|captain|pirate|soldier|general|knight|king|queen|prince|princess|wizard|witch|monk|nun|priest|detective|officer|policeman|policewoman|thief|robber|burglar|guard|prisoner|judge|lawyer|hunter|farmer|shepherd|blacksmith|carpenter|painter|artist|singer|musician|dancer|actor|actress|writer|photographer|reporter|scientist|inventor|explorer|astronaut|pilot|engineer|worker|gardener|librarian|florist|tailor|merchant|beggar|widow|widower|orphan|samurai|ninja|warrior|gladiator|viking|cowboy|clown|magician|athlete|boxer|runner|coach|player|opponent|villager|traveler|traveller|tourist|hiker|climber|keeper|maker|owner|messenger|survivor|killer|victim|witness|spy|agent|hero|heroine|villain|figure'
const VARIOS = 'people|persons|men|women|boys|girls|kids|children|babies|teenagers|teens|ladies|gentlemen|guys|strangers|mothers|fathers|parents|wives|husbands|sons|daughters|brothers|sisters|siblings|twins|triplets|grandparents|cousins|friends|lovers|newlyweds|neighbou?rs|teachers|students|classmates|colleagues|partners|rivals|enemies|doctors|nurses|surgeons|patients|drivers|passengers|bakers|chefs|cooks|waiters|customers|shoppers|guests|fishermen|sailors|pirates|soldiers|knights|kings|queens|princes|princesses|wizards|witches|monks|nuns|priests|detectives|officers|policemen|thieves|robbers|burglars|guards|prisoners|judges|lawyers|hunters|farmers|shepherds|carpenters|painters|artists|singers|musicians|dancers|actors|writers|reporters|scientists|researchers|inventors|explorers|astronauts|pilots|engineers|workers|villagers|townspeople|travelers|travellers|tourists|hikers|climbers|makers|owners|survivors|killers|spies|agents|heroes|warriors|gladiators|vikings|cowboys|clowns|athletes|boxers|runners|players|teammates|opponents|fans|spectators|onlookers|protesters|refugees|settlers|divers|skaters|surfers|gamers'
const GRUPO = 'couple|crowd|family|audience|gang|crew|mob|troops|army|team|choir|orchestra'
const PARENTE = 'mother|father|mom|mum|dad|parents|wife|husband|son|daughter|brother|sister|twin|siblings|grandmother|grandfather|grandma|grandpa|grandson|granddaughter|grandchild(?:ren)?|uncle|aunt|cousin|niece|nephew|friend|friends|boyfriend|girlfriend|fianc[ée]e?|partner|lover|bride|groom|neighbou?r|boss|teacher|student|classmate|colleague|rival|enemy|opponent|doctor|nurse|coach|captain|master|apprentice|assistant|baby|child|children|kids|family|team|crew'
const NUM = 'two|three|four|five|six|seven|eight|nine|ten|twelve|both|several|\\d{1,3}'
/** Outras línguas: plurais e grupos; e o parente de alguém. Só o que não deixa dúvida. */
const VARIOS_FORA = [
  'pessoas|homens|mulheres|crianças|meninos|meninas|garotos|garotas|jovens|amigos|amigas|irmãos|irmãs|gêmeos|gêmeas|estranhos|desconhecidos|namorados|noivos|vizinhos|soldados|guerreiros|pescadores|alunos|moradores|turistas|cientistas|piratas|bombeiros|jogadores|rivais|casal|multidão|família',
  'personas|hombres|mujeres|niños|niñas|chicos|chicas|jóvenes|amigos|amigas|hermanos|hermanas|gemelos|gemelas|extraños|desconocidos|novios|vecinos|soldados|guerreros|pescadores|alumnos|aldeanos|turistas|científicos|piratas|bomberos|jugadores|rivales|pareja|multitud|familia',
  'personnes|hommes|femmes|enfants|garçons|filles|amis|amies|frères|sœurs|soeurs|jumeaux|jumelles|inconnus|étrangers|amoureux|voisins|soldats|guerriers|pêcheurs|élèves|villageois|touristes|scientifiques|pirates|pompiers|joueurs|rivaux|couple|foule|famille',
  'menschen|leute|männer|frauen|kinder|jungen|mädchen(?=\\s+(?:und|laufen|spielen|lachen))|freunde|freundinnen|brüder|schwestern|geschwister|zwillinge|fremde|nachbarn|soldaten|krieger|fischer(?=\\s+(?:und|streiten))|schüler(?=\\s+(?:und|lachen))|dorfbewohner|touristen|wissenschaftler|piraten|feuerwehrleute|rivalen|paar|menschenmenge|menge|familie',
  'люди|людей|мужчин[ыа]?|женщины|женщин|дети|детей|мальчики|девочки|друзья|друга|подруги|братья|брата|сёстры|сестры|близнецы|незнакомцы|незнакомца|соседи|солдаты|солдат|воины|рыбаки|ученики|туристы|учёные|пираты|соперники|пара|толпа|семья|родители',
  'ה?(?:אנשים|גברים|נשים|ילדים|ילדות|חברים|חברות|אחים|אחיות|תאומים|זרים|שכנים|חיילים|לוחמים|דייגים|תלמידים|תיירים|מדענים|יריבים|זוג|קהל|משפחה|הורים)'].join('|')
const NUM_FORA = 'dois|duas|três|quatro|cinco|vários|várias|ambos|ambas|dos|tres|cuatro|varios|varias|deux|trois|quatre|cinq|plusieurs|zwei|drei|vier|fünf|mehrere|beide|два|две|двое|три|трое|четыре|оба|обе|несколько|שני|שתי|שלושה|שלוש|ארבעה|כמה'
const PARENTE_FORA = '(?:seu|sua|seus|suas|meu|minha|su|sus|mi|mis|son|sa|ses|mon|ma|mes|sein|seine|seiner|seinem|seinen|ihr|ihre|ihrer|ihrem|ihren|mein|meine|его|её|ее|мой|моя)\\s+(?:[\\p{L}-]+\\s+)?(?:mãe|pai|esposa|marido|filh[oa]s?|irmãos?|irmãs?|avó|avô|amig[oa]s?|vizinh[oa]|chefe|professora?|madre|padre|mujer|esposo|hij[oa]s?|herman[oa]s?|abuel[oa]s?|vecin[oa]|jefe|maestr[oa]|mère|père|femme|mari|fils|fille|frères?|sœurs?|soeurs?|grand-mère|grand-père|ami|amie|amis|voisine?|patron|mutter|vater|frau|mann|sohn|tochter|bruder|schwester|oma|opa|großmutter|großvater|freund|freundin|freunde|nachbarin?|chef|lehrerin?|мать|мама|отец|папа|жена|муж|сын|дочь|брат|сестра|бабушка|дедушка|друг|подруга|сосед|начальник|учитель)|אמו|אמה|אביו|אביה|אשתו|בעלה|אחיו|אחותו|אחיה|אחותה|בנו|בתו|(?:אמא|אבא|אחות|אח|חבר|חברה|סבתא|סבא)\\s+של(?:ו|ה|י)'
const re = (s: string, f = 'giu') => new RegExp(`${L}(?:${s})${R}`, f)
const DET = '(?:the|an?|his|her|their|my|our|your|another|one)\\s+', ADJ = '(?:(?!(?:of|from|for|to|with|in|on|at|by|and|or|the|an?|his|her|their|my|our|your|is|was|are|were|that|who|which|about|as|like|into|than)\\s)[\\p{L}-]+\\s+){0,3}?'
const CONTADOS = re(`(?:${NUM})\\s+(?:of\\s+(?:the|his|her|their)\\s+)?${ADJ}(?:${VARIOS})`), CONTADOS_FORA = re(`(?:${NUM_FORA})\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${VARIOS_FORA})`)
/** Palavra que também é verbo ou coisa: "he cooks", "she guards the door". Só vale com artigo ou número. */
const TAMBEM_VERBO = /^(?:cooks|guards|judges|fans|rivals|partners|doctors|nurses|kings|queens|babies|pilots|coaches|patients|agents|heroes|makers)$/iu
const PLURAL = re(VARIOS), COM_ARTIGO = re(`(?:the|his|her|their|my|our|other|these|those|some|all)\\s+${ADJ}(?:${VARIOS})`), PLURAL_FORA = re(VARIOS_FORA), COLETIVO = re(`(?:the|an?|his|her|their|my|our|entire|whole)\\s+${ADJ}(?:${GRUPO})`), DE_ALGUEM = re(`(?:his|her|their|my|our|your)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${PARENTE})`), DE_ALGUEM_FORA = re(PARENTE_FORA)
const E_OUTRO = re(`(?:${DET})?${ADJ}(?:${UM})\\s+and\\s+(?:${DET})?${ADJ}(?:${UM})`), NOMES = /(?<![\p{L}])(\p{Lu}\p{Ll}+)\s+(?:and|e|y|et|und|и)\s+(\p{Lu}\p{Ll}+)(?![\p{L}])/gu
/** Uma pessoa, nas outras línguas (o plural fica em VARIOS_FORA). */
const PESSOA_FORA = 'homem|mulher|menin[oa]|garot[oa]|rapaz|moça|velh[oa]|mãe|pai|filh[oa]|irmão|irmã|avó|avô|amig[oa]|vizinh[oa]|estranh[oa]|soldado|rei|rainha|médic[oa]|hombre|mujer|niñ[oa]|chic[oa]|viej[oa]|ancian[oa]|madre|padre|hij[oa]|herman[oa]|abuel[oa]|vecin[oa]|extrañ[oa]|rey|reina|homme|femme|garçon|fille|mère|père|fils|frère|sœur|soeur|ami|amie|inconnue?|roi|reine|mann|frau|junge|jungen|mädchen|mutter|vater|sohn|tochter|bruder|schwester|freund|freundin|fremder|könig|königin|старик|старуха|мужчина|мужчину|женщина|женщину|мальчик|мальчика|девочка|девочку|мать|отец|отца|сын|сына|дочь|брат|брата|сестра|сестру|друг|друга|солдат|солдата|незнакомец|незнакомца|איש|אישה|ילד|ילדה|זקן|זקנה|אמא|אבא|חייל|חבר'
const DET_FORA = '(?:(?:os?|as?|um|uma|seu|sua|el|la|los|las|un|una|su|l[ea]|une|son|sa|der|die|das|den|dem|ein|eine|einen|einem|sein|seine|seinen|ihr|ihre|ihren)\\s+)?(?:[\\p{L}-]+\\s+)?'
const E_OUTRO_FORA = re(`(?:${PESSOA_FORA})\\s+(?:e|y|et|und|и)\\s+${DET_FORA}(?:${PESSOA_FORA})|(?:איש|אישה|ילד|ילדה|זקן|זקנה)\\s+ו(?:איש|אישה|ילד|ילדה|זקן|זקנה|הילד|הילדה)`)
/** "Ele abraça a filha", "un velho ensina o menino", "una mujer lo sigue", "אישה הולכת אחריו": o verbo pede outra pessoa. */
const COM_OUTRO_FORA = re(`(?:abraça|beija|ajuda|segue|carrega|ensina|encontra|enfrenta|salva|abraza|besa|ayuda|sigue|carga|enseña|encuentra|enfrenta|embrasse|aide|suit|porte|enseigne|rencontre|affronte|sauve|umarmt|küsst|hilft|folgt|trägt|trifft|rettet|обнимает|целует|спасает|встречает|учит|несёт)\\s+${DET_FORA}(?:${PESSOA_FORA})|(?:mulher|homem|menin[oa]|mujer|hombre|niñ[oa]|anciana?)\\s+(?:l[oae]s?|[oa])\\s+(?:segue|sigue|chama|llama|observa|abraza|abraça|persigue)|(?:איש|אישה|ילד|ילדה)\\s+\\p{L}+\\s+(?:אחריו|אחריה|אליו|אליה)`)
/** "sees the familiar face of a passenger", "meets an old man": a 2ª pessoa chega com artigo indefinido depois da 1ª. */
const PRIMEIRA = re(`${UM}|he|she|they`), SEGUNDA = new RegExp(`${L}(an?|another|the)\\s+(${ADJ})(${UM})${R}`, 'giu')
const E_A_MESMA = /(?:[,;:—–(]|(?<![\p{L}])(?:it|he|she|that|who|this)['’]s|(?<![\p{L}])(?:is|was|are|were|be|been|being|becomes?|became|become|remains?|remained|as|like|named|called|into|than|or|nor|once|still|now|just|only|not|than))\s*$/iu
const ANAFORA = /(?<![\p{L}])(?:they|them|themselves|each other|one another|eles|elas|um ao outro|uma à outra|ellos|ellas|el uno al otro|ils|elles|l['’]un l['’]autre|einander|todos|todas|tous|toutes|alle|все|כולם|они|их|друг друга|הם|הן|זה את זה)(?![\p{L}])/iu
/** O que vem antes diz que a pessoa não está ali, ou que é a fala com o público. */
const AUSENTE = /(?<![\p{L}])(?:without|no|not|never|calls?|called|phones?|phoned|texts?|texted|dials?|miss(?:es|ing|ed)?|hears?|hearing|heard|imagin(?:es?|ed|ing)|los(?:es?|t|ing)|buried|mourns?|paints?|draws?|carves?|sculpts?|recuerda|lembra(?: d[eao])?|attend|vermisst|вспоминает|(?<!(?:two|three|four|five|both|group|groups|crowd|pair|circle|line|dozens|hundreds|some|all|hands?|arms?|face|side|front|middle|half|full|surrounded)\s)of|remember(?:s|ing|ed)?|forget(?:s|ting)?|about|for|from|like|unlike|than|against all|(?:photos?|pictures?|portraits?|paintings?|statues?|letters?|notes?|messages?|voices?|memor(?:y|ies)|names?|graves?|stor(?:y|ies)|legends?|dreams?|dreaming|dreamed|thinks?|thinking|thought|tales?|history|life|lives|home|house|world|end|loss|death)\s+of|far from|away from|waiting for|looking for|searching for|named after|most|many|some|few|millions? of|billions? of|million|billion|thousand|(?:writes?|wrote|writing|prays?|prayed) to|(?:piensa|pensa|pense|denkt|думает|скучает)\s+(?:en|em|à|an|о|об|по)|percent of|one of|none of|sem|para|por|sobre|saudades? d[eao]s?|sin|sans|pour|sur|ohne|für|über|von|без|для|о|об|בלי|עבור|על)\s+(?:(?:the|an?|his|her|their|my|our|all|other|these|those|os?|as?|seus?|suas?|los?|las?|sus?|les?|la|des|ses?|die|der|den|dem|seine[nrm]?|ihre[nrm]?|его|её|ее)\s+)?(?:[\p{L}-]+\s+)?$/iu
/** "his mother's house", "family photo", "police car", "couple of days": o que aparece é a coisa. */
const E_COISA = /^(?:['’]s?(?![\p{L}])|\s+(?:home|house|photos?|albums?|recipes?|farm|secret|business|name|car|tree|heirloom|portrait|history|treasure|ring|tradition|room|crest|curse|fortune|base|bus|camp|jersey|uniform|truck|dog|line|number|meeting)(?![\p{L}])|\s+(?:of\s+(?!(?:the\s+)?(?:friends|strangers|people|men|women|children|kids|soldiers|villagers|students))|(?:say|think|believe|know|don['’]t|do not|never|assume|forget|ask|wonder|call it|call this)(?![\p{L}])))/iu
/** "She kisses his forehead", "a woman appears, beckoning him", "they embrace": o pronome já diz que são dois. */
const CORPO = '(?:forehead|hands?|face|shoulders?|cheeks?|hair|eyes|arms?|back|lips|head|chest|neck|glance|gaze)'
const DOIS_PELO_PRONOME: readonly RegExp[] = [
  `she(?![\\p{L}'’])[^.!?]{0,90}?[\\p{L}]+(?:s|ed|ing)\\s+him`, `she(?![\\p{L}'’])[^.!?]{0,90}?his\\s+(?:[\\p{L}-]+\\s+)?${CORPO}`, `he(?![\\p{L}'’])[^.!?]{0,90}?her\\s+(?:[\\p{L}-]+\\s+)?${CORPO}`,
  `an?\\s+${ADJ}(?:${UM})(?![\\p{L}'’])[^.!?]{0,90}?(?:(?:appear|beckon|follow|watch|chas|grab|hug|hand|stop|attack|greet|call|help|pull|push|hold|warn|sav|join|fac|approach|surpris|carr|lead|teach|touch|kiss)(?:s|es|ies|ing|ed|e)?\\s+(?:him|her(?!\\s+\\p{L}))|(?:behind|beside|next to|toward|towards|near|in front of|across from)\\s+(?:him|her(?!\\s+\\p{L})))`,
  `they\\s+(?:\\p{L}+ly\\s+)?(?:embrace|hug|kiss|argue|shake hands|hold hands|fall in love|marry|reunite)`, `(?:everyone|everybody|the\\s+(?:whole|entire)\\s+(?:town|village|city|class|school|room))\\s+(?:stares|watches|cheers|laughs|gasps|reacts|runs|dances|applauds|screams|looks|claps|celebrates)`,
  `(?:another|a second)\\s+(?:version|copy|double)\\s+of\\s+(?:him|her|them)(?:self|selves)?`,
].map((s) => re(s))
const DELE = /(?<![\p{L}])(?:he|him|his|himself)(?![\p{L}])/iu, DELA = /(?<![\p{L}])(?:she|her|hers|herself)(?![\p{L}])/iu
const UMA_MULHER = re(`an?\\s+${ADJ}(?:woman|girl|lady|mother|grandmother|nurse|waitress|queen|princess|witch|nun|bride|widow|daughter|sister)`), UM_HOMEM = re(`an?\\s+${ADJ}(?:man|boy|guy|gentleman|father|grandfather|waiter|king|prince|wizard|monk|groom|widower|son|brother|policeman|fisherman)`)
/** Na marcação, que é curta e sem artigo, dois papéis diferentes são duas pessoas: "man enters room, woman changes dress". */
const GRUPO_NA_MARCA = new RegExp(`(?:^|,)\\s*(?:[\\p{L}-]+\\s+){0,2}?(?:${GRUPO})(?=\\s*(?:,|$)|\\s+(?:[\\p{L}-]+ing|together|gathered|at|in|on|around|under)${R})`, 'iu')
const PAPEL_NA_MARCA = re(UM), ROTULO = /(?:^|[.!?…"”]\s*|\s)(\p{Lu}[\p{L}]{1,20})\s*:/gu, NARRADOR = /^(?:narrator|narrador|narradora|narrateur|erzähler|anlatıcı|voice|voiceover|hook|payoff|reward|scene|cena|host|рассказчик)$/iu
const semAspas = (t: string) => t.replace(/[“„«"][^“”„«»"\n]{0,400}[”“»"]/gu, ' ')

/** As pessoas que provam que há mais de uma EM CENA; vazio = não há prova. */
function provas(t: string): string[] {
  const vale = (m: RegExpMatchArray) => !AUSENTE.test(t.slice(0, m.index)) && !E_COISA.test(t.slice((m.index ?? 0) + m[0].length))
  const out = [CONTADOS, CONTADOS_FORA, PLURAL, COM_ARTIGO, PLURAL_FORA, COLETIVO, DE_ALGUEM, DE_ALGUEM_FORA, E_OUTRO, E_OUTRO_FORA, COM_OUTRO_FORA].flatMap((r) => [...t.matchAll(r)].filter((m) => vale(m) && !(r === PLURAL && TAMBEM_VERBO.test(m[0]))).map((m) => m[0]))
  out.push(...DOIS_PELO_PRONOME.flatMap((r) => [...t.matchAll(r)].filter((m) => !AUSENTE.test(t.slice(0, m.index))).map((m) => m[0])))
  // "He explores the city. An old woman stands crying": o pronome de um e a chegada do outro
  const chega = (r: RegExp) => [...t.matchAll(r)].filter((m) => vale(m) && !E_A_MESMA.test(t.slice(0, m.index)))
  const mulher = DELE.test(t) && !DELA.test(t.slice(0, chega(UMA_MULHER)[0]?.index ?? 0)) ? chega(UMA_MULHER) : [], homem = DELA.test(t) && !DELE.test(t.slice(0, chega(UM_HOMEM)[0]?.index ?? 0)) ? chega(UM_HOMEM) : []
  out.push(...mulher.map((m) => m[0]), ...homem.map((m) => m[0]))
  for (const m of t.matchAll(NOMES)) if (vale(m) && (generoDoNome(m[1]) !== null || generoDoNome(m[2]) !== null || /^\s+(?:both\s+)?(?:are|were|have|run|walk|laugh|sit|stand|meet|hug|kiss|argue|fight|dance|open|find|share|look|watch|hide|escape|play|talk|whisper|climb|cross|face|hold|wait|work|smile|cry|race|travel|fall|enter|leave|reach|build|search|discover|decide)(?![\p{L}])/u.test(t.slice(m.index + m[0].length)))) out.push(m[0])
  return out
}
/** Os pares de papéis diferentes que a frase põe juntos: o taxista e a passageira. */
function pares(t: string): Array<[string, string]> {
  return t.split(/(?<=[.!?…])\s+/u).flatMap((f) => [...f.matchAll(SEGUNDA)].flatMap((m): Array<[string, string]> => {
    const antes = f.slice(0, m.index), primeira = [...antes.matchAll(PRIMEIRA)].map((x) => x[0].toLowerCase()), dois = m[3].toLowerCase()
    const face = /(?<![\p{L}])(?:face|hands?|eyes|arms?|side|front|shoulders?)\s+of\s*$/iu.test(antes)
    if (!primeira.length || primeira.at(-1) === dois || E_A_MESMA.test(antes) || (AUSENTE.test(antes) && !face) || (/\bof\s*$/iu.test(antes) && !face) || E_COISA.test(f.slice((m.index ?? 0) + m[0].length))) return []
    return [[primeira.at(-1) as string, dois]]
  }))
}

/** Por plano: o texto do cliente põe mais de uma pessoa em cena? */
export function maisGentePorPlano2512(planos: readonly TextoDoPlano2512[], modo: ModoUmaPessoaSo2512 = UMA_PESSOA_SO_2512): boolean[] {
  if (modo !== 'public') return planos.map(() => false)
  let jaHavia = false; const juntos: Array<[string, string]> = []
  return planos.map((p) => {
    const t = semAspas(`${String(p.marcador ?? '').trim()}. ${String(p.fala ?? '').trim()}`).replace(/\s+/g, ' ').slice(0, 1500)
    const marca = String(p.marcador ?? ''), papeis = [...marca.matchAll(PAPEL_NA_MARCA)].filter((m) => !AUSENTE.test(marca.slice(0, m.index)) && !E_COISA.test(marca.slice(m.index + m[0].length)) && !/^\s+\p{L}+/u.exec(marca.slice(m.index + m[0].length))?.[0].trim().match(PAPEL_NA_MARCA)).map((m) => m[0].toLowerCase())
    const falantes = new Set([...String(p.fala ?? '').matchAll(ROTULO)].map((m) => m[1].toLowerCase()).filter((n) => !NARRADOR.test(n)))
    const novos = pares(t), diz = provas(t).length > 0 || GRUPO_NA_MARCA.test(marca) || new Set(papeis).size > 1 || falantes.size > 1 || novos.length > 0
      || juntos.some(([a, b]) => new RegExp(`${L}${a}${R}`, 'iu').test(t) && new RegExp(`${L}${b}${R}`, 'iu').test(t)) || (jaHavia && ANAFORA.test(t))
    for (const x of novos) if (!/^(?:he|she)$/u.test(x[0])) juntos.push(x)
    if (diz) jaHavia = true
    return diz
  })
}
/** O protagonista também está dito nesse plano, por pronome no singular? "His mother" sozinho não diz que ele está lá. */
export const dizOSozinho2512 = (fala: string): boolean => /(?<![\p{L}])(?:he|she|him|himself|herself|her(?=\s*[.,;!?]|\s*$|\s+(?:and|as|while|in|at|to|with|on|by|from|away|back|up|down)(?![\p{L}]))|ele|ela|él|ella|il|elle|er|он|она|הוא|היא)(?![\p{L}])/iu.test(semAspas(String(fala ?? '')))
