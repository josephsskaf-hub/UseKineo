// KINEO-UMA-PESSOA-SO-2512 — a ordem "the only person in this shot is the same main character; any other person … is replaced" segura o rosto no plano de uma pessoa, e apaga a segunda
// no plano de duas: "Two strangers huddle under an umbrella" ia ao desenho pedindo uma pessoa só.
// Quem conta gente é a FALA e a marcação daquele plano, nunca a ficha nem o visual que nós escrevemos. São três respostas, para o erro sair barato dos dois lados: nada mostra
// outra pessoa em cena, ainda que alguém seja citado (a carta que a mãe escreveu, a foto, o espelho) = a ordem de sempre; certeza de mais gente = sem ordem; sinal de outra pessoa sem certeza = a ordem neutra, verdadeira nos dois casos. Módulo puro.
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
/** "his mother's house", "family photo", "police car", "couple of days": o que aparece é a coisa. */
const E_COISA = /^(?:['’]s?(?![\p{L}])|\s+(?:home|house|menu|carrier|stroller|clothes|toys?|photos?|photographs?|albums?|recipes?|farm|secret|business|name|car|tree|heirloom|portrait|history|treasure|ring|tradition|room|crest|curse|fortune|base|bus|camp|jersey|uniform|truck|dog|line|number|meeting)(?![\p{L}])|\s+(?:of\s+(?!(?:the\s+)?(?:friends|strangers|people|men|women|children|kids|soldiers|villagers|students))|(?:say|think|believe|know|don['’]t|do not|never|assume|forget|ask|wonder|call it|call this)(?![\p{L}])))/iu
/** "She kisses his forehead", "a woman appears, beckoning him", "they embrace": o pronome já diz que são dois. */
const CORPO = '(?:forehead|hands?|face|shoulders?|cheeks?|hair|eyes|arms?|back|lips|head|chest|neck|glance|gaze)'
const DOIS_PELO_PRONOME: readonly RegExp[] = [
  `she(?![\\p{L}'’])[^.!?]{0,90}?[\\p{L}]+(?:s|ed|ing)\\s+him`, `she(?![\\p{L}'’])[^.!?]{0,90}?his\\s+(?:[\\p{L}-]+\\s+)?${CORPO}`, `he(?![\\p{L}'’])[^.!?]{0,90}?her\\s+(?:[\\p{L}-]+\\s+)?${CORPO}`,
  `an?\\s+${ADJ}(?:${UM})(?![\\p{L}'’])[^.!?]{0,90}?(?:(?:appear|beckon|follow|watch|chas|grab|hug|hand|stop|attack|greet|call|help|pull|push|hold|warn|sav|join|fac|approach|surpris|carr|lead|teach|touch|kiss)(?:s|es|ies|ing|ed|e)?\\s+(?:him|her(?!\\s+\\p{L}))|(?:behind|beside|next to|toward|towards|near|in front of|across from)\\s+(?:him|her(?!\\s+\\p{L})))`,
  `(?:everyone|everybody|the\\s+(?:whole|entire)\\s+(?:town|village|city|class|school|room))\\s+(?:stares|watches|cheers|laughs|gasps|reacts|runs|dances|applauds|screams|looks|claps|celebrates)`,
  `(?:another|a second)\\s+(?:version|copy|double)\\s+of\\s+(?:him|her|them)(?:self|selves)?`,
].map((s) => re(s))
const ABRACAM = re('they\\s+(?:\\p{L}+ly\\s+)?(?:embrace|hug|kiss|argue|shake hands|hold hands|fall in love|marry|reunite)|(?:eles|elas)\\s+se\\s+\\p{L}+|(?:ellos|ellas)\\s+se\\s+\\p{L}+|(?:ils|elles)\\s+s[e’\']\\s*\\p{L}+|sie\\s+(?:umarmen|küssen|streiten)\\s+sich|они\\s+(?:обнимаются|целуются|спорят)|הם\\s+(?:מתחבקים|מתנשקים|רבים)')
const NOMES_JUNTOS = /(?<![\p{L}])\p{Lu}\p{Ll}+\s+(?:and|e|y|et|und|и)\s+\p{Lu}\p{Ll}+(?![\p{L}])/u
const DELE = /(?<![\p{L}])(?:he|him|his|himself)(?![\p{L}])/iu, DELA = /(?<![\p{L}])(?:she|her|hers|herself)(?![\p{L}])/iu
const UMA_MULHER = re(`an?\\s+${ADJ}(?:woman|girl|lady|mother|grandmother|nurse|waitress|queen|princess|witch|nun|bride|widow|daughter|sister)`), UM_HOMEM = re(`an?\\s+${ADJ}(?:man|boy|guy|gentleman|father|grandfather|waiter|king|prince|wizard|monk|groom|widower|son|brother|policeman|fisherman)`)
/** Na marcação, que é curta e sem artigo, dois papéis diferentes são duas pessoas: "man enters room, woman changes dress". */
const GRUPO_NA_MARCA = new RegExp(`(?:^|,)\\s*(?:[\\p{L}-]+\\s+){0,2}?(?:${GRUPO})(?=\\s*(?:,|$)|\\s+(?:[\\p{L}-]+ing|together|gathered|at|in|on|around|under)${R})`, 'iu')
const ROTULO = /(?:^|[.!?…"”]\s*|\s)(\p{Lu}[\p{L}]{1,20})\s*:/gu, NARRADOR = /^(?:narrator|narrador|narradora|narrateur|erzähler|anlatıcı|voice|voiceover|hook|payoff|reward|scene|cena|host|рассказчик)$/iu
const semAspas = (t: string) => t.replace(/[“„«"][^“”„«»"\n]{0,400}[”“»"]/gu, ' ')

const CASAL = re('(?:the|an?|this|young|old|elderly|happy|married)\\s+(?:[\\p{L}-]+\\s+)?couple(?!\\s+of)|(?:um|o|una|la|un|le|ein|das)\\s+(?:[\\p{L}-]+\\s+)?(?:casal|pareja|couple|paar)|ה?זוג|пара')
/** O plano diz que ela está só, ou que o outro é passado, imagem ou lembrança: aí nem o número é certeza. */
const SOZINHO_OU_PASSADO = /(?<![\p{L}])(?:alone|lonely|by (?:him|her)self|on (?:his|her) own|died|dies|dead|late|passed away|buried|gone|left behind|years ago|long ago|once|used to|remember\p{L}*|memor\p{L}+|miss(?:es|ed|ing)|dream\p{L}*|imagin\p{L}+|mirror|reflection|tombstone|ghosts?|empty|sozinh[oa]|morreu|morreram|faleceu|espelho|lembra\p{L}*|saudade|sonh\p{L}+|túmulo|vazi[oa]|sol[oa]|murió|murieron|espejo|recuerd\p{L}+|extraña|sueñ\p{L}+|tumba|seule?|mort[es]*|miroir|souvenir\p{L}*|rêve\p{L}*|tombe|allein|einsam|starb\p{L}*|gestorben|spiegel|erinner\p{L}*|traum\p{L}*|träum\p{L}*|grab|одна|один|одиноко|умер\p{L}*|зеркал\p{L}+|вспоминает|скучает|снится|могил\p{L}+|לבד|לבדו|לבדה|מת|מתה|מתו|מראה|זוכר|זוכרת|מתגעגע\p{L}*|חולם|חולמת|קבר)(?![\p{L}])/iu
/** "An old man waves at him", "Ela encontra um velho": alguém novo do lado de um pronome, sem ser o que a própria pessoa é ("Ele é um velho"). */
const NOVO_E_PRONOME: readonly RegExp[] = [
  re(`an?\\s+${ADJ}(?:${UM})(?![\\p{L}'’])[^.!?]{0,60}?[\\p{L}]+s\\s+(?:(?:at|to|with|for|after|past)\\s+)?(?:him|her(?!\\s+\\p{L}))`),
  re(`(?:ele|ela|él|ella|il|elle|er|sie)\\s+(?!(?:é|era|foi|virou|será|es|fue|será|est|était|devient|ist|war|wird)\\s)(?:(?!(?:como|comme|wie|als|sem|sin|sans|ohne)\\s)[\\p{L}-]+\\s+){1,5}?(?:um|uma|un|una|une|ein|eine|einen|einem|einer)\\s+(?:[\\p{L}-]+\\s+)?(?:${PESSOA_FORA})`),
]
const todas = (rs: readonly RegExp[], t: string) => rs.flatMap((r) => [...t.matchAll(r)].filter((m) => !(r === PLURAL && TAMBEM_VERBO.test(m[0]))))

/** O que vem antes diz que a pessoa não está ali: carta dela, saudade dela, "sem ela", a foto dela, "between Hope and Grace". */
const AUSENTE = /(?<![\p{L}])(?:without|no|not|never|calls?|called|phones?|phoned|texts?|texted|dials?|miss(?:es|ing|ed)?|hears?|hearing|heard|imagin(?:es?|ed|ing)|los(?:es?|t|ing)|buried|mourns?|paints?|draws?|carves?|sculpts?|recuerda|lembra(?: d[eao])?|attend|vermisst|вспоминает|(?<!(?:two|three|four|five|both|group|groups|crowd|pair|circle|line|dozens|hundreds|some|all|hands?|arms?|face|side|front|middle|half|full|surrounded)\s)of|remember(?:s|ing|ed)?|forget(?:s|ting)?|about|for|from|between|among|entre|zwischen|между|like|unlike|than|against all|(?:photos?|pictures?|portraits?|paintings?|statues?|letters?|notes?|messages?|voices?|memor(?:y|ies)|names?|graves?|stor(?:y|ies)|legends?|dreams?|dreaming|dreamed|thinks?|thinking|thought|tales?|history|life|lives|home|house|world|end|loss|death)\s+of|far from|away from|waiting for|looking for|searching for|named after|most|many|some|few|millions? of|billions? of|million|billion|thousand|(?:writes?|wrote|writing|prays?|prayed) to|(?:piensa|pensa|pense|denkt|думает|скучает)\s+(?:en|em|à|an|о|об|по)|percent of|one of|none of|sem|para|por|sobre|saudades? d[eao]s?|sin|sans|pour|sur|ohne|für|über|von|без|для|о|об|בלי|עבור|על)\s+(?:(?:the|an?|his|her|their|my|our|all|other|these|those|os?|as?|seus?|suas?|los?|las?|sus?|les?|la|des|ses?|die|der|den|dem|seine[nrm]?|ihre[nrm]?|его|её|ее)\s+)?(?:[\p{L}-]+\s+)?$/iu
/** "smile in an old photo", "on the poster": a gente está dentro da imagem. */
const EM_IMAGEM = /(?<![\p{L}])(?:in|on|inside|from|na|no|numa|num|en|dans|sur|im|auf|in der|на|в|ב)\s*(?:(?:an?|the|his|her|their|this|that|la|el|una?|uma?|une|le|sa|son|dem|der|einem|einer|seinem|ihrem)\s+)?(?:[\p{L}-]+\s+){0,2}?(?:photo\p{L}*|picture(?!\s+frame)|painting|poster|portrait|mural|locket|foto\p{L}*|quadro|retrato|cuadro|tableau|bild|фото\p{L}*|תמונה)(?![\p{L}])/iu
/** "the house two brothers built", "the letter her parents wrote", "five things scientists…": gente colada num objeto é quem o fez. */
const DONO_DO_OBJETO = /(?<![\p{L}])(?:the|an?|his|her|their|this|that|these|those|its|os?|as?|um|uma|el|la|los|las|un|una|le|les|une|der|die|das|den|dem|ein|eine)\s+(?:(?!(?:while|and|as|when|where|but|then|to|with|e|enquanto|à|ao|às|aos|com|y|mientras|con|et|à|avec|und|mit|и|с)\s)[\p{L}-]+\s+){1,3}$|(?<![\p{L}])(?:two|three|four|five|six|seven|eight|nine|ten|\d+)\s+[\p{L}-]+s\s+$/iu
/** "a watch that his two brothers gave him": dentro da oração que explica um objeto, a gente é quem deu, fez ou perdeu. */
const EXPLICA_OBJETO = /(?<![\p{L}])(?:that|which|what|whose|que|qui|dont|cuj[oa]s?|cuy[oa]s?|котор\p{L}+|чь\p{L}+|אשר|של)(?![\p{L}])[^.!?…]*$|qu['’][^.!?…]*$|,\s*(?:die|das|den|der|dem)\s+[^.!?…,]*$|ש(?:שני|שתי|שלושה|שלוש)\s+$/iu
/** "She became a mother and a doctor", "Ela é mãe": o que a própria pessoa é. */
const E_O_QUE_ELA_E = /(?<![\p{L}])(?:is|was|are|were|be|been|becomes?|became|remains?|remained|as|like|has|have|had|raised|é|era|foi|virou|tem|teve|como|es|fue|tiene|tuvo|est|était|devient|a|ont|comme|ist|war|wird|hat|hatte|wie|была?|стал[аи]?)\s+(?:(?:not|never|still|now|once|just|only|both)\s+)?(?:(?:the|an?|his|her|um|uma|un|una|une|ein|eine)\s+)?(?:[\p{L}-]+\s+)?$/iu
/** A certeza é uma lista do que se aceita: a gente contada ABRE a oração ("Two strangers huddle", "…, and the bride and groom dance"). Como objeto, dono, predicado ou depois de "between", é dúvida. */
const ABRE_A_ORACAO = /(?:^|[.!?…:;,–—(]|(?<![\p{L}])(?:and|but|while|as|where|when|then|there (?:are|were)|e|mas|enquanto|onde|quando|há|y|pero|mientras|donde|cuando|hay|et|mais|où|quand|il y a|und|aber|während|wo|es gibt|и|но|пока|где|когда|ו|כאשר|יש))\s*$/iu
/** "a couple more apples", "um casal de pombos", "ein paar Äpfel": quantidade, não um casal. */
const CASAL_QUE_AGE = /^\s*(?:[,.!?;:…]|$|(?:who|in|on|at|under|by|from|with|que|na|no|em|bajo|en|sous|dans|im|auf|unter)(?![\p{L}])|\p{Ll}+(?:s|ing)\s+(?:in|on|at|the|a|an|by|under|through|across|together|over|to|up|down|away|with|around|along|his|her|their|into|\d)(?![\p{L}])|(?:dan[çz]a|baila|ri|corre|caminha|camina|espera|danse|marche|rit|tanzt|lacht|geht|wartet|танцует|идёт|смеётся|רוקד|הולך|צוחק)(?![\p{L}]))/iu
const HOMEM = re('man|boy|gentleman|guy|father|dad|husband|son|brother|grandfather|grandpa|uncle|nephew|boyfriend|groom|king|prince|waiter|monk|priest|homem|menino|garoto|rapaz|pai|filho|irmão|avô|rei|hombre|niño|chico|padre|hijo|hermano|abuelo|rey|homme|garçon|père|fils|frère|roi|mann|junge|vater|sohn|bruder|könig|мужчина|мальчик|отец|сын|брат|старик|איש|ילד|זקן|אבא', 'iu'), MULHER = re('woman|girl|lady|mother|mom|mum|wife|daughter|sister|grandmother|grandma|aunt|niece|girlfriend|bride|queen|princess|waitress|witch|nun|mulher|menina|garota|moça|mãe|filha|irmã|avó|rainha|mujer|niña|chica|madre|hija|hermana|abuela|reina|femme|fille|mère|sœur|soeur|reine|frau|mädchen|mutter|tochter|schwester|königin|женщина|девочка|мать|дочь|сестра|старуха|אישה|ילדה|זקנה|אמא', 'iu')
/** "the teacher and painter" pode ser um só; "a boy and his father", "the bride and the groom" não. */
const SAO_DOIS = (m: string): boolean => /[\u0590-\u05FF\u0400-\u04FF]/u.test(m) || (HOMEM.test(m) && MULHER.test(m)) || /\s(?:and|e|y|et|und|и)\s+(?:the|an?|his|her|their|os?|as?|um|uma|seu|sua|el|la|un|una|su|le|une|son|sa|der|die|das|ein|eine|sein|seine|ihr|ihre|его|её)\s/iu.test(m)
/** Nome que também é palavra ("Between Hope and Grace") não prova gente. */
const NOME_PALAVRA = /^(?:Hope|Grace|Faith|Joy|Summer|April|June|May|August|Rose|Dawn|Will|Mark|Chase|Art|Hunter|Mercy|Patience|Harmony|Melody|Destiny|Trinity|Autumn|Winter|Sky|River|Sunny|Angel|Christian|Victoria|Florence|Paris|London|Sydney|Austin|Dallas|Carolina|Georgia|Virginia|Jordan|Israel|Chelsea|Brooklyn|Phoenix|Savannah|Charlotte|Madison|Lincoln|Washington|Houston|Jackson|Orlando|Milan|Vienna)$/u
/** "Five things scientists can't explain": o que se conta é a coisa. */
const contaCoisa = (m: string) => /^\p{L}+\s/u.test(m) && m.split(/\s+/).slice(1, -1).some((w) => /(?<!s|ou)s$|^(?:two|three|four|five|six|seven|eight|nine|ten)$/iu.test(w))
const casalDeGente = (t: string, m: RegExpMatchArray) => !(/paar$/iu.test(m[0]) && !/Paar$/u.test(m[0])) && (/(?:young|old|elderly|happy|married)\s/iu.test(m[0]) || CASAL_QUE_AGE.test(t.slice((m.index ?? 0) + m[0].length)))
/** Certeza de mais de uma pessoa EM CENA: número, casal, dois nomes, duas pessoas ligadas por "e", "they embrace". Se o plano também fala de um só ("She keeps the stones"), é dúvida. */
function certeza(t: string, fala: string): boolean {
  if (SOZINHO_OU_PASSADO.test(t) || EM_IMAGEM.test(t) || dizOSozinho2512(fala)) return false
  const vale = (m: RegExpMatchArray) => { const antes = t.slice(0, m.index).replace(/(?<![\p{L}])(?:os?|as?|uma?|el|la|una?|le|une|der|die|das|ein|eine)\s+$/iu, ''), depois = t.slice((m.index ?? 0) + m[0].length); return ABRE_A_ORACAO.test(antes) && !E_COISA.test(depois) }
  return todas([CONTADOS, CONTADOS_FORA, ABRACAM], t).some((m) => vale(m) && !contaCoisa(m[0]))
    || todas([CASAL], t).some((m) => vale(m) && casalDeGente(t, m))
    || todas([E_OUTRO, E_OUTRO_FORA], t).some((m) => vale(m) && SAO_DOIS(m[0]))
    || [...t.matchAll(NOMES)].some((m) => vale(m) && [m[1], m[2]].some((n) => !NOME_PALAVRA.test(n) && generoDoNome(n) !== null))
}
/** Dois pronomes de gêneros diferentes no mesmo plano: "He hugs her", "Ela o vê e ele sorri". Posse não conta ("She wears his old coat"), nem quem está fora ("without him"). */
const DE_FORA = /(?<![\p{L}])(?:without|about|for|of|from|like|than|sem|sobre|para|sin|sans|pour|ohne|für|über|без|о|для|בלי|על)\s+(?:him|her|ele|ela|él|ella|lui|elle|ihn|sie|него|неё|нем|ней|אותו|אותה)(?![\p{L}])/giu
const DOIS_GENEROS: ReadonlyArray<readonly [RegExp, RegExp]> = [['he|him|himself', 'she|herself|her(?=\\s*(?:[.,;:!?…]|$)|\\s+(?:home|back|away|up|down|in|out|to|at|on|by|with|through|across|along|inside|onto|over|off|under|around|close|tight|and|while|as|from|into)(?![\\p{L}]))'], ['ele', 'ela'], ['él', 'ella'], ['il', 'elle'], ['er|ihn', 'sie'], ['он', 'она'], ['הוא|אותו', 'היא|אותה']].map(([a, b]) => [re(a, 'iu'), re(b, 'iu')] as const)
const AGE = '(?:walk|run|sit|stand|dance|meet|hug|kiss|laugh|climb|sail|swim|ride|escape|hide|travel|cross|march|hold hands)'
/** Alguém mais, sem dizer quem: "Two of them sit by the fire", "They sit together", "We walk along the pier". */
/** O que só gente faz: "both", "all of them" e "they … together" também servem a portas, olhos e estrelas. */
const FAZ = '(?:walk|run|sit|stand|dance|meet|hug|kiss|laugh|smile|cry|climb|swim|ride|escape|hide|travel|march|look|stare|talk|whisper|argue|fight|agree|share|eat|drink|sleep|kneel|wave|nod|embrace|hold hands)'
const SEM_DIZER_QUEM = re(`(?:two|three|four|five|both|all|some|many|several)\\s+of\\s+(?:them|us)\\s+(?:\\p{L}+ly\\s+)?${FAZ}|they\\s+both\\s+${FAZ}|(?:they|we)\\s+(?:\\p{L}+ly\\s+)?${FAZ}\\s+(?:(?:at|to|with|beside)\\s+)?(?:each other|one another|together)|we\\s+(?:all\\s+|both\\s+)?${AGE}|(?:os dois|as duas)\\s+(?:se\\s+)?\\p{L}+[ae]m|(?:los|las) dos\\s+(?:se\\s+)?\\p{L}+[ae]n|(?:tous|toutes) les deux|alle beide|(?:оба|обе)\\s+\\p{L}+(?:ют|ят|ут|ат|ются|ятся|ли|лись)|שניהם|שתיהן`, 'giu')
const ALGUEM = re('someone|somebody|anyone|alguém|outra pessoa|alguien|otra persona|quelqu[’\']un|jemand\\p{L}*|кто-то|кого-то|кому-то|מישהו|מישהי', 'iu')
const OUTRA_PESSOA = re(`another\\s+(?:${ADJ})(?:${UM})`)
/** "He turns. A stranger blocks the door": depois de falar dele, a frase nova abre com outra pessoa que age. */
const CHEGA_OUTRO = new RegExp(`(?<![\\p{L}])(?:he|she|him|her|his)(?![\\p{L}])[^]*?[.!?…]\\s+(?:an?|another)\\s+(?:${ADJ})(?:${UM})\\s+(?!(?:in|with|of|who|at|on|from|and|or|by|without|lost)(?![\\p{L}]))\\p{L}`, 'iu')
const PESSOA = re(UM, 'iu')
/** "the house two brothers built" sim; "the mother rocks her child" não: quem vem antes é gente, não coisa. */
const eDono = (antes: string): boolean => { const m = DONO_DO_OBJETO.exec(antes); return !!m && !PESSOA.test(m[0]) }
/** "Tom chases Lily": dois nomes próprios conhecidos, um abrindo a frase e o outro em cena. */
const NOME_PROPRIO = /(?<![\p{L}])\p{Lu}\p{Ll}+(?![\p{L}'’])/gu
/** O verbo que toca, encara ou acompanha outra pessoa: "He hugs his daughter", "A detective questions a nervous waiter". Fora da lista ("He joins the army", "She plays a widow") = a ordem de hoje. */
const TOCA = '(?:hug|kiss|embrac|meet|met|help|follow|carr|sav|rescu|teach|taught|scold|question|fight|fought|fac|lift|hold|held|push|pull|drag|chas|greet|feed|fed|examin|attack|arrest|surround|catch|caught|grab|slap|hit|punch|protect|comfort|lead|led|join hands with|marr|confront|betray|warn|wak|dress|bath|rock|tickl|interview|serv|treat|heal|bring|brought|hand|give|gave|pass|show|offer|throw|threw|steal|stole|see|saw|watch|spot|notic|find|found|leav|scar|visit|welcom|introduc|reunit|cheer|mock|laugh|bump|trip|challeng|defeat|beat)(?:s|es|ies|ied|ed|e|ing|y|t|ts|ting|ning|ging|ping)?'
/** O verbo que só alcança o outro pela preposição: "yells at the barista", "dances with his wife"; sozinho não ("She plays a widow"). */
const FALA_COM = '(?:spill|yell|shout|smil|wav|wink|star|point|bow|kneel|argu|danc|play|talk|speak|spoke|run|ran|walk|look|nod|sing|sang)(?:s|es|ed|e|ing|ning)?'
const ADJS = '(?:(?!(?:to|for|of|about|like|as|than|without|that|who|which|because|if|with|and)\\s)[\\p{L}-]+\\s+){0,2}?'
const DETS = '(?:(?:the|an?|his|her|their|my|our|another|two|three|some)\\s+)?'
/** Logo antes da pessoa: o verbo que a toca; o verbo, a coisa e a preposição ("hands a loaf to a hungry child"); ou quem está junto ("dances with his wife", "stands behind him"). */
const INTERAGE = new RegExp(`(?<![\\p{L}])(?:${TOCA}\\s+${DETS}${ADJS}|(?:${TOCA}|${FALA_COM})\\s+[^.!?;:]{0,40}?(?:to|at|on|onto|from|with|against|of|before|into the arms of)\\s+${DETS}${ADJS}|(?:entrega|dá|mostra|oferece|da|muestra|ofrece|donne|tend|montre|gibt|zeigt|reicht|даёт|отдаёт|נותן|נותנת)\\s+[^.!?]{0,30}?(?:(?:à|ao|a|al|para|dem|der)\\s+)?(?:(?:sua|seu|su|son|sa|seinem|seiner|ihrem|ihrer)\\s+)?|(?:beside|next to|behind|in front of|surrounded by|among|alongside|together with|along with|followed by|joined by|carried by|helped by|com|con|avec|mit|с|עם)\\s+(?:(?:os?|as?|seus?|suas?|un|una?|la|el|los|las|le|les|sa|son|ses|der|die|das|dem|den|sein\\p{L}*|ihr\\p{L}*|его|её)\\s+)?${DETS}${ADJS})$`, 'iu')
/** A pessoa abre a oração e age: logo depois vem o que ela faz, não uma vírgula nem um nome composto ("the kids menu falls"). */
const AGE_DEPOIS = /^(?:\s+(?!(?:and|or|that|to|for|e|ou|y|o|et|und|oder|и|или)(?![\p{L}]))[\p{L}])/u
/** Há SINAL de outra pessoa em cena, sem certeza? Quem só é citado (a carta que ela escreveu, a foto, a lembrança, o que a própria pessoa é, "a couple more apples") não conta: na dúvida
 *  entre uma e duas fica a ordem de hoje, porque repetir o protagonista é o defeito que o cliente mais vê (CEO, 25/12). */
function sinalDeOutra(t: string, marca: string, fala: string, falaInteira: string): boolean {
  if (SOZINHO_OU_PASSADO.test(t)) return false
  if (EM_IMAGEM.test(t)) return false
  const predicado = (antes: string) => E_O_QUE_ELA_E.test(antes)
  const ausente = (m: RegExpMatchArray) => AUSENTE.test(t.slice(0, m.index)) || predicado(t.slice(0, m.index))
  const naCena = (antes: string, depois: string): boolean => { const a = antes.replace(/(?<![\p{L}])(?:(?:two|three|four|five|dozens|hundreds|some|many|several|all|one|dois|duas|dos|deux|zwei)\s+(?:of|de|von)\s+)?(?:(?:the|an?|his|her|their|my|our|os?|as?|uma?|seus?|suas?|el|la|los|las|una?|sus?|les?|une|son|sa|ses|der|die|das|ein|eine|sein\p{L}*|ihr\p{L}*)\s+)?$/iu, ''); return (ABRE_A_ORACAO.test(a) && AGE_DEPOIS.test(depois)) || INTERAGE.test(antes) }
  const emCena = (m: RegExpMatchArray) => { const antes = t.slice(0, m.index), depois = t.slice((m.index ?? 0) + m[0].length); return !AUSENTE.test(antes) && !E_COISA.test(depois) && !eDono(antes) && !EXPLICA_OBJETO.test(antes) && !predicado(antes) && !contaCoisa(m[0]) && naCena(antes, depois) }
  if (todas([CONTADOS, CONTADOS_FORA, COM_ARTIGO, PLURAL, PLURAL_FORA, COLETIVO, DE_ALGUEM, DE_ALGUEM_FORA], t).some((m) => emCena(m) && !/(?:couple|casal|pareja|paar|זוג|пара)$/iu.test(m[0])) || todas([CASAL], t).some((m) => emCena(m) && casalDeGente(t, m)) || todas([E_OUTRO, E_OUTRO_FORA], t).some((m) => !ausente(m) && SAO_DOIS(m[0]))) return true
  if (todas([COM_OUTRO_FORA, ABRACAM, ...DOIS_PELO_PRONOME, ...NOVO_E_PRONOME], t).some((m) => !/(?:without|about|for|of|from|like|than)\s+(?:him|her)$/iu.test(m[0])) || GRUPO_NA_MARCA.test(marca)) return true
  if ([...t.matchAll(NOMES)].some((m) => emCena(m) && [m[1], m[2]].every((n) => !NOME_PALAVRA.test(n)) && ([m[1], m[2]].some((n) => generoDoNome(n) !== null) || /^\s+(?:run|walk|laugh|sit|stand|meet|hug|kiss|argue|fight|dance|share|hide|escape|play|talk|whisper|climb|wait|smile|cry|race|travel)(?![\p{L}])/u.test(t.slice(m.index + m[0].length))))) return true
  const nomes = [...fala.matchAll(NOME_PROPRIO)].filter((m) => !NOME_PALAVRA.test(m[0]) && generoDoNome(m[0]) !== null), abre = nomes.find((m) => ABRE_A_ORACAO.test(fala.slice(0, m.index)))
  if (abre && nomes.some((m) => m[0] !== abre[0] && m.index > abre.index && !AUSENTE.test(fala.slice(0, m.index)) && !predicado(fala.slice(0, m.index)) && !/,\s*$/u.test(fala.slice(0, m.index)))) return true
  // "man enters room, woman changes dress": dois papéis em pedaços diferentes; "lonely woman, tired baker" pode ser um só
  if (HOMEM.test(marca) && MULHER.test(marca)) return true
  if (new Set([...falaInteira.matchAll(ROTULO)].map((m) => m[1].toLowerCase()).filter((n) => !NARRADOR.test(n))).size > 1) return true
  if ((DELE.test(t) && todas([UMA_MULHER], t).some(emCena)) || (DELA.test(t) && todas([UM_HOMEM], t).some(emCena))) return true
  const presentes = fala.replace(DE_FORA, ' ')
  if (DOIS_GENEROS.some(([a, b]) => a.test(presentes) && b.test(presentes)) || todas([SEM_DIZER_QUEM], t).some((m) => ABRE_A_ORACAO.test(t.slice(0, m.index))) || todas([OUTRA_PESSOA], t).some((m) => !ausente(m) && !/^\s*['’]s?(?![\p{L}])/u.test(t.slice((m.index ?? 0) + m[0].length))) || (ALGUEM.test(t) && dizOSozinho2512(fala)) || CHEGA_OUTRO.test(t)) return true
  // "sees the familiar face of a passenger", "a stranger blocks the door": outro papel na mesma frase, sem ser o aposto ("a fisherman, waits") nem o verbo ser
  return t.split(/(?<=[.!?…])\s+/u).some((f) => [...f.matchAll(SEGUNDA)].some((m) => { const antes = f.slice(0, m.index), p = [...antes.matchAll(PRIMEIRA)].at(-1)?.[0].toLowerCase(); return !!p && p !== m[3].toLowerCase() && !/^['’]s?(?![\p{L}])/u.test(f.slice((m.index ?? 0) + m[0].length)) && !E_A_MESMA.test(antes) && !predicado(antes.replace(/(?:an?|the)\s+(?:[\p{L}-]+\s+){0,2}?[\p{L}-]+\s+and\s+$/iu, '')) && (/face\s+of\s*$/iu.test(antes) || (!AUSENTE.test(antes) && !E_COISA.test(f.slice((m.index ?? 0) + m[0].length)) && naCena(antes, f.slice((m.index ?? 0) + m[0].length)))) }))
}

/** 'uma' = nada mostra outra pessoa em cena, mesmo que alguém seja citado: a ordem de sempre. 'mais' = certeza de mais gente em cena: sem ordem. 'duvida' = há sinal de outra pessoa em cena, sem certeza: a ordem neutra. */
export type QuantaGente2512 = 'uma' | 'mais' | 'duvida'
export function quantaGentePorPlano2512(planos: readonly TextoDoPlano2512[], modo: ModoUmaPessoaSo2512 = UMA_PESSOA_SO_2512): QuantaGente2512[] {
  if (modo !== 'public') return planos.map(() => 'uma')
  let antes: QuantaGente2512 = 'uma'
  return planos.map((p) => {
    const marca = String(p.marcador ?? '').trim(), fala = semAspas(String(p.fala ?? '')).trim(), t = `${marca}. ${fala}`.replace(/\s+/g, ' ').slice(0, 1500)
    // "they" herda do que já se sabia, e só é certeza quando o plano não fala de um só ("They guide her through the dark")
    const deles = ANAFORA.test(t) && antes !== 'uma', r: QuantaGente2512 = certeza(t, fala) || (deles && antes === 'mais' && !dizOSozinho2512(fala) && !SOZINHO_OU_PASSADO.test(t)) ? 'mais' : sinalDeOutra(t, marca, fala, String(p.fala ?? '')) || (deles && !SOZINHO_OU_PASSADO.test(t)) ? 'duvida' : 'uma'
    // a memória só desce: depois da dúvida, ou de um plano de uma pessoa, "they" já não é certeza
    antes = r !== 'uma' ? r : antes === 'mais' && dizOSozinho2512(fala) ? 'duvida' : antes
    return r
  })
}
/** Verdadeira com uma pessoa ou com várias: não troca ninguém, não acrescenta ninguém, e segura o rosto. Frase fixa, sem ficha dentro: quem encurta o plano a reconhece e tira.
 *  Sem "nobody" nem "no one": os leitores do plano tomam essas palavras por cena sem gente. */
export const ORDEM_NEUTRA_2512 = 'Only whoever is physically present in this shot as described appears, each one a different individual; the main character keeps the same face, hair and clothes; do not add anyone else. '
export const semOrdemNeutra2512 = (t: string): string => t.split(ORDEM_NEUTRA_2512.trim()).map((x, i) => (i ? x.replace(/^\s+/u, '') : x)).join('')
/** O protagonista também está dito nesse plano, por pronome no singular? "His mother" sozinho não diz que ele está lá. */
export const dizOSozinho2512 = (fala: string): boolean => /(?<![\p{L}])(?:he|she|him|himself|herself|her(?=\s*[.,;!?]|\s*$|\s+(?:and|as|while|in|at|to|with|on|by|from|away|back|up|down)(?![\p{L}]))|ele|ela|él|ella|il|elle|er|он|она|הוא|היא)(?![\p{L}])/iu.test(semAspas(String(fala ?? '')))
