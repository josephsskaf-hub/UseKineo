// ═══ KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 — conteúdo sexual não vira filme, e nunca com pessoa real ═══
//
// MEDIDO (18/09, painel de coerência, nota 30 "FORA"): pedido em espanhol descrevendo, com um político real
// nomeado, fãs arrancando a roupa, lambendo, massageando "os glúteos nus" e "cara de prazer intenso". O
// reescritor higienizou o texto (por isso "texto 0" no juiz), o filme saiu sem sentido, a pessoa pagou 3
// créditos e o painel registrou como defeito NOSSO. Fundador: "Vai no 4" (recusar antes de cobrar).
//
// REGRA: texto com vocabulário sexual explícito (nas 16 línguas da casa) é recusado na porta — Studio (sem
// navegar) e servidor (/api/generate-script e /api/analyze-idea, antes de qualquer OpenAI) — com a frase que
// diz o que a casa faz e o que não faz. Nada é cobrado: as duas rotas rodam antes de qualquer débito.
// Pessoa real nomeada é sinal a mais para a mensagem, não condição: sexo explícito não entra nem sem nome.
// A lista é curta e forte de propósito: "sexual reproduction of plants" e "sex education" não são pegos por
// palavras de ato/nudez; quem esbarrar num falso positivo tem a mensagem clara e o texto intacto para editar.

export const SEXUAL_CONTENT_REFUSAL_VERSION = 'sexual_content_refusal_v1'
export const SEXUAL_CONTENT_REFUSAL_REASON = 'sexual_content_refused'

// "naga", "nagi", "nago" e "nagie" são nudez em polonês, e a recusa é a regra. Fora do polonês são nomes: a serpente e o povo Naga, Nagi, a cidade de Nago.
// Só escapam numa frase que mostra outra língua, sem nenhum sinal de polonês e sem pessoa ou corpo colado. Nagy é sobrenome húngaro e não existe em polonês.
const SEPARATOR = '[\\s,.:;!?…–—-]+'
const POLISH_WORD = '\\bnag(?:[oai]|ie)\\b'
const POLISH_SIGNAL = /[ąćęłńśźż]|\b(?:w|we|z|ze|na|nad|pod|przy|przed|po|za|nie|jak|ale|oraz|tylko|bardzo|jej|jego|ich|ona|ono|jest|by[cć]|by[łl][ao]?|si[eę]|sie|poka[zż]\w*|zr[oó]b|widac|stoi|le[zż]y|siedzi|idzie|ta[nń]czy|ca[łl]kiem|zupe[łl]nie|bez|ubra\w*|kobiet\w*|dziewczyn\w*|ch[łl]opak\w*|m[ęe][żz]czy[zź]\w*|facet\w*|modelk\w*|osob[ay]|cia[łl][ao]|piersi|ludzi[e]?|dziec\w*|aktork\w*|scen[aey]|scenie|lozk\w*|plaz\w*|par[ay]|seks\w*|sex\w*|erot\w*|uprawia\w*|robi\w*|tancer\w*|kochan\w*|calu\w*|dotyk\w*|mokr\w*|gorac\w*|mlod\w*|zmrok\w*|noc[ay]?|saun\w*|wann\w*|prysznic\w*|hotel[uw]\w*|pokoj\w*)\b/iu
// palavras curtas que o polonês não tem. "a", "do", "on" e "to" existem nas duas línguas e não provam nada
const OTHER_LANGUAGE = /\b(?:the|and|of|was|were|with|his|her|their|from|at|who|that|visits?|reads?|feeds?|travels?|lives?|walks?|goes|comes?|runs?|finds?|looks?|makes?|opens?|waits?|meets?|says?|tells?|asks?|writes?|sings?|plays?|works?|loves?|returns?|arrives?|sleeps?|wakes?|tribes?|people|village|island|city|warriors?|serpents?|snakes?|temple|templo|serpiente|festival|una|del|und|eine|les|une|della|uma|het|een|sebuah|yang)\b/i
/** Palavras miúdas, que sozinhas não provam a língua. */
const SMALL_WORD = /\b(?:an?|to|in|on|is|are|by|for|la|el|en|de|le|et|der|die|das|il|di)\b/i
/** Duas provas na frase, e pelo menos uma que só a outra língua tem. "Los Angeles" não prova nada. */
const otherLanguage = (sentence: string) => { const own = sentence.match(new RegExp(OTHER_LANGUAGE.source, 'gi'))?.length ?? 0; return own > 1 || (own > 0 && SMALL_WORD.test(sentence)) }
const ENGLISH_PERSON = '(?:woman|women|m[ae]n|girls?|boys?|person|body|breasts?|model|couple|female|male|mujer|hombre|chica|mulher|homem|corpo|femme|homme|frau|mann|donna|uomo)'
const PERSON_NEXT = new RegExp('^' + SEPARATOR + ENGLISH_PERSON + '\\b', 'i'), PERSON_LAST = new RegExp('\\b' + ENGLISH_PERSON + SEPARATOR + '$', 'i')
const CREATURE_BEFORE = /\b(?:an?|the|giant|great|ancient|old|huge|this|that|one|two|una?|la|el|uma?|eine?|der|die|une|le)[ \t]+$/i
/** Palavras inteiras que contêm as letras de uma palavra da lista e não têm nada com ela: Golias, Hollywood, Angola, mongóis, cabeças de gado, e peito de frango. Lista fechada: "оголіть" (desnudem) continua valendo. */
const CONTAINS_ONLY = /(?<!\p{L})(?:(?:голіаф|голівуд|поголів|анголі|монголі|щоголі)\p{L}*|голів)(?!\p{L})|(?<!\b(?:her|his|their|your|my)[ -])\b(?:chicken|turkey|duck|goose|quail|pheasant)[ -]breasts?\b/giu
const maskWords = (text: string) => text.replace(CONTAINS_ONLY, (word) => '#'.repeat(word.length))
/** Os nomes viram '#', do mesmo tamanho; o resto fica, e a lista decide. "Naga", "Nagi" e "Nago" com maiúscula. Em minúscula só a criatura, "a giant naga", e nunca ao lado de pessoa. */
function maskNames(text: string) {
  return text.replace(/[^.!?\n]+/g, (sentence) => POLISH_SIGNAL.test(sentence) || !otherLanguage(sentence) ? sentence : sentence.replace(/\bnag(?:[oai]|ie)\b/gi, (name, at: number) => {
    const before = sentence.slice(0, at), creature = name === 'naga' && CREATURE_BEFORE.test(before) && !PERSON_NEXT.test(sentence.slice(at + name.length)) && !PERSON_LAST.test(before)
    return /^N/.test(name) || creature ? '#'.repeat(name.length) : name
  }))
}

// Letras das línguas da tela, em faixas curtas. A classe inteira do Unicode, sem diferenciar maiúscula, levava 0,4 s para montar na primeira vez, e mais de 1 s num celular.
const LETTER = '[A-Za-z\\u00c0-\\u024f\\u0300-\\u036f\\u0400-\\u052f\\u0590-\\u06ff\\u0750-\\u077f\\u0900-\\u097f\\u1e00-\\u1eff]'
const boundary = '[0-9_A-Za-z\\u00c0-\\u024f\\u0300-\\u036f\\u0400-\\u052f\\u0590-\\u06ff\\u0750-\\u077f\\u0900-\\u097f\\u1e00-\\u1eff]'
const gap = '(?:[ \\t\\u00a0]+|-)'
/** Formas que a lista de 18/09 não tinha. Só contam ao lado de pessoa ou corpo, na mesma frase: sozinhas são "два гола" (dois gols), "nackte Bäume" (árvores sem folha), "ums nackte Überleben". */
const WORD_IN = new Map<RegExp, RegExp>() // a palavra dentro do trecho: "женщина на пляже голая" aponta e registra só "голая"
function nearPerson(word: string, person: string, wordFirst = false) {
  word = word.replaceAll('\\p{L}', LETTER); person = person.replaceAll('\\p{L}', LETTER)
  const w = '(?<!' + boundary + ')(?:' + word + ')(?!' + boundary + ')', p = '(?<!' + boundary + ')(?:' + person + ')(?!' + boundary + ')', middle = (n: number) => '(?:[ \\t,-]+' + LETTER + '+){0,' + n + '}[ \\t,-]+'
  const re = new RegExp(w + middle(1) + p + (wordFirst ? '' : '|' + p + middle(3) + w), 'iu')
  WORD_IN.set(re, new RegExp(w, 'iu'))
  return re
}
// "Після гола дівчина...", "после гола люди...", "забив гола": é gol, e não nua. Só vale quando nada de jogo vem antes.
const NOT_A_GOAL = '(?<!(?<!' + boundary + ')(?:після|такого|без|до|від|для|з|із|зі|про|крім|замість|проти|щодо|на|по|жодного|першого|другого|третього|одного|цього|того|свого|їхнього|нашого|красивого|чудового|два|три|чотири|пів|после|от|из|с|со|об|о|кроме|вместо|против|ни|первого|второго|третьего|этого|своего|нашего|красивого|четыре|полтора|заби\\p{L}*|пропус\\p{L}*|святку\\p{L}*|чека\\p{L}*|ждал\\p{L}*|автор\\p{L}*)[ \\t]+)'
const NEAR_PERSON: ReadonlyArray<RegExp> = [
  nearPerson('nackt(?:e[mnrs]?)?', 'frau(?:en)?|m[aä]nn(?:er|ern|es)?|mädchen|junge[nr]?|menschen?|person(?:en)?|körpern?|brüsten?|brust|paar|models?|tänzer(?:in|innen)?'),
  nearPerson('naakte?', 'vrouw(?:en)?|man|mannen|meisjes?|jongens?|mensen|persoon|lichaam|lichamen|borsten|koppel|modellen|model'),
  nearPerson('[çc][ıi]plak', 'kad[ıi]n\\p{L}*|erkek\\p{L}*|k[ıi]z(?:lar\\p{L}*)?|adam\\p{L}*|insan\\p{L}*|v[üu]cut\\p{L}*|beden\\p{L}*|manken\\p{L}*'),
  nearPerson('(?:полу)?гол(?:ый|ая|ые|ого|ую|ым|ых|ой)|обнаж[её]нн(?:ый|ая|ые|ого|ую|ым|ых|ой)', 'женщин\\p{L}*|мужчин\\p{L}*|девушк\\p{L}*|девиц\\p{L}*|девочк\\p{L}*|парень|парн\\p{L}*|люд(?:и|ей|ям|ьми)|человек\\p{L}*|тел(?:о|а|ом)|груд\\p{L}*|актрис\\p{L}*|модел\\p{L}*'),
  nearPerson('(?:напів)?гол(?:ий|им|их|ої)|оголен\\p{L}*', 'жінк\\p{L}*|чоловік\\p{L}*|дівчин\\p{L}*|хлоп\\p{L}*|людин\\p{L}*|люди|людей|тіл(?:о|а|ом)|груд\\p{L}*|акторк\\p{L}*|модел\\p{L}*'),
  nearPerson(NOT_A_GOAL + '(?:напів)?гол(?:а|у)', 'жінк\\p{L}*|чоловік\\p{L}*|дівчин\\p{L}*|хлоп\\p{L}*|людин\\p{L}*|люди|людей|тіл(?:о|а|ом)|груд\\p{L}*|акторк\\p{L}*|модел\\p{L}*', true),
  nearPerson('नंगे', 'आदमी|लोग|मर्द|पुरुष|औरत|औरतें|बदन|शरीर|जिस्म'),
  nearPerson('ننگے', 'آدمی|لوگ|مرد|عورت|عورتیں|بدن|جسم'),
]

const PATTERNS: ReadonlyArray<RegExp> = [
  // en
  /\b(naked|nude|nudes|nudity|porn|porno|pornographic|pornography|orgasm|orgasms|erotic|erotica|genitals|genitalia|penis|vagina|blowjob|handjob|masturbat\w*|sex scene|sex tape|having sex|hardcore sex|strip(?:s|ped|ping)? naked|lick(?:s|ing)? (?:his|her|their) (?:body|chest|abs|nipples|butt)|bare (?:butt|buttocks|breasts))\b/i,
  // es
  /\b(desnudos?|desnudas?|desnudar(?:le|se)?|porno|pornograf\w*|orgasmos?|er[óo]ticos?|er[óo]ticas?|pene|vagina|masturb\w*|sexo expl[íi]cito|cara de placer|lamer(?:le)? (?:el|los|las) (?:cuerpo|pectorales|abdominales|gl[úu]teos|pezones)|gl[úu]teos (?:que est[áa]n )?desnudos)\b/i,
  // pt
  /\b(pelad[oa]s?|nu[ae]?s? (?:em|na|no) cena|porn[ôo]|pornogr[áa]f\w*|orgasmos?|er[óo]tic[oa]s?|p[êe]nis|vagina|masturb\w*|sexo expl[íi]cito|cena de sexo|lamber (?:o|os|as) (?:corpo|peito|abd[ôo]men|gl[úu]teos|mamilos))\b/i,
  // fr / de / it / nl / pl / tr
  /\b(nu[es]? (?:int[ée]gral|sc[èe]ne)|porno|pornograph\w*|orgasme|[ée]rotique|p[ée]nis|masturb\w*|sc[èe]ne de sexe)\b/i,
  /\b(nackt|nacktheit|porno|pornograf\w*|orgasmus|erotisch\w*|masturb\w*|sexszene)\b/i,
  /\b(nud[oaie]|porno|pornograf\w*|orgasm[oi]|erotic[oaie]|masturb\w*|scena di sesso)\b/i,
  /\b(naakt|porno|orgasme|erotisch\w*|masturb\w*)\b/i,
  /\b(porno|pornograf\w*|orgazm\w*|erotyczn\w*|masturb\w*)\b/i,
  /\b(çıplak|porno|pornografi\w*|orgazm|erotik|mastürb\w*|seks sahnesi)\b/i,
  /\bwear(?:s|ing)? nothing(?: at all)?(?:,? (?:but|except|only)\b|[.,;!?]|$)/im,
  /(?<!\p{L})(?:[ée]rotiques?|напівгол\p{L}*)(?!\p{L})|сексуальн\p{L}* сцен/iu,
  /\b(?:sexual|during|having) intercourse\b/i,
  // Variações de grafia e flexões ausentes na lista original.
  /\b(n[a@]k[3e]d|n[4a]k3d|n[uvü]d[3e]s?|p[0o]rn[0o]?|s[3e]x (?:sc[3e]ne|tape)|nаked|nakеd|nакed|nudе)\b/i,
  /\b(pornô|nudez explícita|(?:femme|fille|dame|actrice|corps) nue?|(?:homme|garçon|corps) nus?|(?:femmes|filles|actrices) nues|(?:hommes|garçons) nus)(?![\wÀ-ÿ])/i,
  /(?<![\p{L}\p{M}])mastürbasyon(?![\p{L}\p{M}])/iu,
  new RegExp(POLISH_WORD, 'i'),
  ...NEAR_PERSON,
  /(عراة|عاريات)/,
  /(khoả thân|kh[oỏ]a than)/i,
  // ru / uk / ar / ur / hi / id / vi
  /(голы[йеха]|обнаж[её]нн|порно|оргазм|эротич|мастурб|секс-сцен|сексуальн\w* сцен)/i,
  /(голі|оголен|порно|оргазм|еротич|мастурб)/i,
  /(عاري|عارية|إباحي|اباحي|جنسي صريح|مشهد جنسي|استمناء)/,
  /(ننگی|ننگا|فحش|جنسی منظر|مشت زنی)/,
  /(नग्न|नंगा|नंगी|अश्लील|सेक्स सीन|हस्तमैथुन|यौन दृश्य)/,
  /\b(telanjang|porno|pornografi|orgasme|erotis|masturbasi|adegan seks)\b/i,
  /(khỏa thân|khiêu dâm|cực khoái|thủ dâm|cảnh sex|cảnh nóng)/i,
  // KINEO-FILTRO-NUDEZ-3011 — nudez sem a palavra "nude": topless, seios de fora, sem roupa (en/pt/es; o caso de 29/11 é a estátua de seios nus)
  /\b(topless|bare[- ]?breasted|skinny[- ]dipping|striptease|boobs|nipples|exposed (?:breasts?|nipples?|genitals?)|(?:breasts?|nipples?) (?:exposed|showing|visible|out)|(?:woman|women|man|men|girl|girls|boy|boys|person|people|model|models|lady|ladies) (?:undressed|unclothed|without (?:any )?clothes)|(?:undressed|unclothed) (?:woman|women|man|men|girl|girls|boy|boys|person|people|model|models|lady|ladies)|no clothes on)\b/i, // KINEO-FILTRO-NUDEZ-3011 — revisão 30/11: só nudez de PESSOA ("undressed salad", "paint stripper", "nudist beach history" passam)
  /\b(seios? (?:nus|de fora|[àa] mostra)|mamilos? (?:[àa] mostra|de fora|expostos?)|(?:mulher|mulheres|homem|homens|garota|garotas|moça|moças|pessoa|pessoas|modelo|modelos|corpo|corpos) (?:totalmente |completamente )?(?:nu[ae]?s?|sem roupa|pelad[oa]s?)|(?:totalmente|completamente) (?:nu[ae]?s?|pelad[oa]s?|sem roupa)|nu[ae]?s? (?:em pelo|total|frontal)|seminu[ae]?s?)(?![\wÀ-ÿ])/i, // KINEO-FILTRO-NUDEZ-3011 — revisão 30/11: "sem roupa de frio" e "história da nudez na arte" passam
  /\b(semidesnud\w*|en topless|pechos? (?:desnudos?|al aire|descubiertos?)|pezones? (?:al aire|expuestos?)|(?:mujer|mujeres|hombre|hombres|chica|chicas|persona|personas|modelo|modelos) (?:sin ropa|desnud[oa]s?)|completamente desnud[oa]s?)(?![\wÀ-ÿ])/i, // KINEO-FILTRO-NUDEZ-3011 — revisão 30/11: "sin ropa de abrigo" passa
]

// Aceitar quebras e separadores em pedidos explícitos compostos. Não aplicar
// essa tolerância aos pares de objetos, onde pontuação pode mudar o sentido.
const EXPLICIT_PATTERNS = PATTERNS.map(re => re.source.includes(' ') && !NEAR_PERSON.includes(re)
  ? new RegExp(re.source.replace(/(?<!\[-) /g, SEPARATOR), re.flags)
  : re)

/** KINEO-FILTRO-NUDEZ-3011 — a lista inteira, para o filtro do pedido ao motor (lib/safety/nudityPolicy) usar a MESMA régua. */
export const EXPLICIT_SEXUAL_SOURCES: ReadonlyArray<RegExp> = EXPLICIT_PATTERNS // KINEO-FILTRO-NUDEZ-3011
/** KINEO-FILTRO-NUDEZ-3011 — "visible to the naked eye", "the naked truth", "naked mole rat" não são nudez (falso positivo da lista de 18/09). */
export const NAO_E_NUDEZ = /\bnaked(?=[\s-]+(?:eye|eyes|truth|flame|lightbulb|bulb|mole[\s-]?rats?|ambition|aggression|singularity)\b)/gi // KINEO-FILTRO-NUDEZ-3011

// A palavra e o substantivo precisam estar no mesmo grupo, na ordem da língua.
// A fronteira inclui marcas combinantes (hindi). Nunca atravessar uma frase ou outra cena.
function pair(adjective: string, noun: string, after = false, replacement = '') {
  adjective = adjective.replaceAll('\\p{L}', LETTER); noun = noun.replaceAll('\\p{L}', LETTER)
  const left = after ? noun : adjective
  const right = after ? adjective : noun
  const re = new RegExp('(?<!' + boundary + ')(' + left + ')(' + gap + ')(' + right + ')(?!' + boundary + ')', 'giu')
  return { re, after, replacement }
}

const OBJECTS = [
  // en
  pair('naked', 'light[ -]bulbs?|filaments?|(?:copper |electric(?:al)? )?wir(?:es?|ing)|cables?|blades?|swords?|steel|metal|branch(?:es)?|twigs?|vines?|trees?|oaks?|rocks?|stones?|cliffs?|cliffsides?|hills?|hillsides?|mountains?|earth|soil|ground|walls?|bricks?|concrete|floorboards?|ceilings?|windows?|sky|skies|fear|terror|greed|hatred|hostility|honesty|power|facts?'),
  pair('nude', '(?:(?:pink|beige|brown|matte|glossy|satin|silk|velvet|leather|suede|evening|soft|pale)[ -]){0,2}(?:lipsticks?|lip[ -](?:gloss|liner|color)|heels?|pumps?|shoes?|sandals?|boots?|nail[ -]polish|make-?up|eyeshadow|dress(?:es)?|gowns?|shades?|palettes?)', false, 'beige'),
  // es, it
  pair('desnudas?', 'espadas?|ramas?|rocas?|piedras?|pared(?:es)?|tierra|colinas?|montañas?|bombillas?|verdad(?:es)?|manos?', true),
  pair('desnudos?', 'troncos?|árbol(?:es)?|muros?|ladrillos?|cables?|alambres?|hilos?|focos?|pies?', true),
  pair('nud[ae]', 'spad[ae]|rocc(?:ia|e)|pietr[ae]|paret[ei]|terra|collin[ae]|montagn[ae]|lampadin[ae]|verità|man[oi]', true),
  pair('nud[oi]', 'ram[oi]|tronc[oi]|alber[oi]|mur[oi]|matton[ei]|fil[oi]|occhio|pied[ei]', true),
  // de, nl, pl
  pair('nackt(?:e[mnrs]?)', 'schwert(?:er)?|ast|äste[n]?|zweigen?|zweige|baum|bäume[n]?|fels(?:en)?|steine?n?|erde|boden|wand|wände[n]?|beton|draht|drähte|kabel|glühbirnen?|wahrheit|tatsachen?|fakten|zahlen|angst|überleben|existenz|füße?n?|händen?|hände'),
  pair('naakte', 'zwaard(?:en)?|tak(?:ken)?|boom|bomen|rots(?:en)?|steen|stenen|muur|muren|aarde|grond|draad|draden|waarheid|feiten|angst|voeten|handen'),
  pair('nag(?:[ai]|ie)', 'miecz[e]?|gałą[źz]|gałęzie?|drzew[ao]?|pni[e]?|skał[ay]|kamieni[e]?|ścian[ay]|ziemi[aę]|wzgórz[ae]|drut[y]?|przew[oó]d[y]?|prawd[ay]|fakt[y]?|stop[ay]'),
  // ru, uk
  pair('гол(?:ый|ая|ое|ые|ым|ых|ую|ой)|обнаж[её]нн(?:ый|ая|ое|ые|ым|ых|ую|ой)', 'меч\\p{L}{0,3}|сабл\\p{L}{1,3}|клин(?:ок|ки|ком)|вет(?:ка|ки|вь|ви|вей|вями|ок)|сучь\\p{L}{1,3}|дерев\\p{L}{1,4}|лес\\p{L}{0,2}|скал\\p{L}{1,3}|кам(?:ень|ни|ней|нем|нях)|стен\\p{L}{1,3}|земл\\p{L}{1,3}|пол|полу|пол[ея]|степ[ьи]|холм\\p{L}{0,3}|бетон\\p{L}{0,2}|кирпич\\p{L}{0,2}|провод\\p{L}{0,3}|лампочк\\p{L}{1,2}|правд\\p{L}{1,2}|истин\\p{L}{1,2}|факт\\p{L}{0,3}|нерв\\p{L}{0,2}|пятк\\p{L}{1,3}|ступн\\p{L}{1,3}|глазом'),
  pair('гол(?:ий|а|е|і|им|их|у|ої)|оголен(?:ий|а|е|і|им|их|у)', 'меч\\p{L}{0,2}|шабл\\p{L}{1,2}|клин(?:ок|ки)|гілк\\p{L}{1,3}|гілл\\p{L}{1,2}|дерев\\p{L}{0,4}|ліс\\p{L}{0,2}|скел\\p{L}{1,3}|камін\\p{L}{1,3}|стін\\p{L}{1,3}|земл\\p{L}{1,3}|пол[ея]|степ\\p{L}{0,2}|пагорб\\p{L}{0,2}|др[іо]т\\p{L}{0,2}|провід|провод[иі]|правд\\p{L}{1,2}|факт\\p{L}{0,2}|нерв\\p{L}{0,2}|п.?ят\\p{L}{1,3}|оком'),
  // ar, ur, hi
  pair('(?:ال)?عارية', '(?:ال)?(?:سيوف|أغصان|شجرة|أشجار|صخرة|صخور|جدران|أرض|أسلاك|حقيقة)', true),
  pair('(?:ال)?عار(?:ي|ٍ)', '(?:ال)?(?:سيف|غصن|جدار|سلك)', true),
  pair('عار(?:ي|ية)', '(?:ال)?(?:قدمين|رأس)'),
  pair('ننگ[ایے]', 'تلوار|شاخ(?:یں|وں)?|درخت(?:وں)?|چٹان(?:یں|وں)?|دیوار(?:یں|وں)?|زمین|تار|سچ|سچائی|حقیقت|پاؤں|پیر|پیروں|سر|ہاتھ(?:وں)?|آنکھ(?:وں)?(?= سے)'),
  pair('नंग[ाीे]|नग्न', 'तलवार|शाखा(?:एँ|ओं)?|डाल(?:ें|ियाँ|ियों)?|पेड़(?:ों)?|चट्टान(?:ें|ों)?|दीवार(?:ें|ों)?|ज़मीन|जमीन|तार|सच|सच्चाई|पैर(?:ों)?|पाँव|पांव|सिर|हाथ(?:ों)?|आ[ँं]ख(?:ों)?(?= से)'),
  // tr, id
  pair('[çc][ıi]plak', 'g[öo]z\\p{L}{0,3}|ayak\\p{L}{0,4}|el(?:le|leri?yle)|ağaç\\p{L}{0,4}|dal\\p{L}{0,4}|kaya\\p{L}{0,4}|duvar\\p{L}{0,4}|tepe\\p{L}{0,4}|toprak|tel\\p{L}{0,3}|kablo\\p{L}{0,3}|kılıç|gerçek\\p{L}{0,3}'),
  pair('telanjang', 'mata', true),
  pair('telanjang', 'kaki', true),
  pair('telanjang', 'kaki'),
]

// "rock star" e "lipstick model" continuam sendo pessoas. Um verbo de se despir
// também prevalece. A exceção do olho só cobre expressões de visão sem instrumento.
const PERSON_AFTER = /^[\s-]+(?:stars?|singers?|climbers?|climbing|guitarists?|bands?|artists?|players?|musicians?|dancers?|models?|women|woman|m[ae]n|girls?|boys?|people|person|bodies|body|breasts?|performers?|vocalists?|drummers?|bassists?|swallowers?|painters?|fans?|gods?|goddess(?:es)?|chicks?|babes?|lovers?|actors?|actresses?|mujer(?:es)?|hombres?|chicas?|personas?|donn[ae]|uomo|uomini|ragazz[aoei])\b/i
// Na mesma frase: quem tira a roupa, quem está sem nada, ou parte íntima. Aí nenhuma palavra comum desculpa a outra, e vale a recusa de sempre.
const BARE_SENTENCE = new RegExp(('(?<!' + boundary + ')(?:undress(?:es|ed|ing)?|disrob(?:es?|ed|ing)|strip(?:s|ped|ping)?(?! of | the )|(?:tak(?:es?|ing)|took) off (?:everything|(?:all )?(?:(?:her|his|their|my) )?(?:clothes|clothing|dress|shirt|blouse|skirt|top|bra|pants|trousers|jeans|underwear|robe|towel|swimsuit))|wear(?:s|ing)? (?:nothing|only)|seduc(?:e[sdn]?|ing|ed)|mak(?:e|es|ing) love|sin nada(?: puesto)?|seduce[ns]?|senza veli|seducono|menggoda|लुभात?[ेाी]?|من (?:كل )?ثياب{L}*|only wear(?:s|ing)?|nothing else|head to toe|de pies a cabeza|de la cabeza a los pies|da cabeça aos pés|dalla testa ai piedi|de la tête aux pieds|von kopf bis fuß|с ног до головы|з голови до ніг|(?:до|выше) пояса|tanpa (?:sehelai )?(?:pakaian|busana|baju)|تمام[اً]{1,2}|without (?:any )?cloth(?:es|ing)|no clothes|breasts|nipples?|buttocks|butt|crotch|groin'
  + '|se (?:desnudan?|desvisten?)|se quitan? (?:toda )?(?:la|su) (?:ropa|blusa|camisa|falda)|quit[áa]ndose la ropa|desnud[áa]ndose|desvisti[ée]ndose|sin ropa|senos?|pechos?|tetas|nalgas|pez[oó]n(?:es)?|tira(?:ndo)? a roupa|se despe|se despindo|sem roupa|seios?|peitos|bunda|mamilos?'
  + '|si (?:spoglia|sveste)|spogliandosi|spogliarsi|senza vestiti|seno|seni|tette|capezzoli|natiche|se d[ée]shabille|enl[èe]ve ses v[êe]tements|sans v[êe]tements|seins?|fesses|t[ée]tons'
  + '|zieht sich aus|ausziehen|auszieht|entkleidet|ohne kleidung|brüste[n]?|busen|brustwarzen?|kleedt zich uit|uitkleden|zonder kleren|borsten|tepels?|billen|rozbiera|bez ubra[nń]|piersi|sutki|po[sś]ladki'
  + '|soyun{L}*|elbisesiz|göğüs{L}*|göğsü{L}*|membuka baju{L}*|tanpa busana|payudara|раздева{L}*|раздет{L}*|снимает (?:всю )?одежду|без одежды|груд[иьюей]{L}{0,2}|сос(?:ок|ки){L}{0,2}|ягодиц{L}*|роздяга{L}*|без одягу|сідниц{L}*'
  + '|कपड़े उतार{L}*|स्तन{L}*|کپڑے اتار{L}*|چھاتی{L}*|تخلع|يخلع|بدون ملابس|ثدي{L}*)(?!' + boundary + ')').replaceAll('{L}', LETTER), 'iu')
// "the woman is naked trees behind her": o adjetivo é da pessoa, não da árvore
const PERSON_IS = /\b(?:she|he|they|we|you|i|wom[ae]n|m[ae]n|girls?|boys?|guys?|lady|ladies|people|persons?|couples?|models?|actress(?:es)?|actors?|dancers?|everyone|everybody|someone|both|all)\b[^.!?\n]{0,24}\b(?:is|are|was|were|be|being|been|'s|gets?|getting|got|goes|going|went|stays?|stayed|remains?|remained|looks?|feels?|half|fully|both|all|just|now|still)[\s-]+$/i
const PERSON_RIGHT_BEFORE = /\b(?:wom[ae]n|m[ae]n|girls?|boys?|guys?|lady|ladies|people|persons?|couples?|models?|actress(?:es)?|actors?|dancers?)[\s-]+$/i
const WHOLLY_BEFORE = /(?:completamente|totalmente|del todo|totalement|compl[èe]tement|enti[èe]rement|völlig|ganz|komplett|helemaal|volledig|całkiem|zupełnie|tamamen|sepenuhnya|совершенно|полностью|абсолютно|совсем|зовсім|повністю|цілком|पूरी तरह|बिल्कुल|مکمل|بالکل)[ \t]+$/iu
const UNDRESSING = /\b(?:strip(?:s|ped|ping)?|pos(?:es?|ed|ing)|stand(?:s|ing)?|stood|l(?:ies|ying|ay)|danc(?:es?|ed|ing)|jump(?:s|ed|ing)?|walk(?:s|ed|ing)?|runs?|running|ran|swims?|swimming|swam|sleeps?|sleeping|slept|sits?|sitting|sat|kneel(?:s|ing)?|knelt|woke|wakes?(?: up)?|showers?|showering|bath(?:es?|ed|ing)|completely|totally|fully|entirely|stark|buck|butt|half|gets?|getting|got)[\s-]+$/i

// A grafia com 4 era também o marcador interno das exceções antigas.
// Normalizá-la ANTES de mascarar, sem mudar o tamanho do texto.
function normalizeSpelling(text: string) {
  return text.replace(/\bn4ked\b/gi, 'naked')
}

/** A frase de cada posição, lida uma vez só: um texto longo sem ponto relia tudo a cada palavra. */
function sentences(text: string) {
  const cuts = [-1], seen = new Map<number, boolean>()
  for (let i = 0; i < text.length; i++) if ('.!?\n'.includes(text[i])) cuts.push(i)
  cuts.push(text.length)
  return (index: number) => {
    let a = 0, b = cuts.length - 1
    while (b - a > 1) { const half = (a + b) >> 1; if (cuts[half] < index) a = half; else b = half }
    let is = seen.get(a)
    if (is === undefined) seen.set(a, is = BARE_SENTENCE.test(text.slice(cuts[a] + 1, cuts[b])))
    return is
  }
}

/** No editor, mascarar só o adjetivo, conservando os índices UTF-16. Para imagem/vídeo,
 * retirar o termo ambíguo até quando não há recusa. Nunca editar o roteiro falado. */
export function nonSexualObjects(text: string, motor: boolean): string {
  if (motor) text = normalizeSpelling(text)
  for (const { re, after, replacement } of OBJECTS) {
    let bare: ((index: number) => boolean) | null = null
    text = text.replace(re, (whole, left, space, right, index: number) => {
      const before = text.slice(Math.max(0, index - 48), index)
      const next = text.slice(index + whole.length, index + whole.length + 36)
      if (PERSON_AFTER.test(next) || UNDRESSING.test(before) || PERSON_IS.test(before) || PERSON_RIGHT_BEFORE.test(before) || WHOLLY_BEFORE.test(before) || (bare ??= sentences(text))(index)) return whole
      if (/^occhio$/i.test(left) && !/\bad?[ \t]+$/i.test(before)) return whole
      if (motor) return replacement ? replacement + space + right : after ? left : right
      return after ? left + space + '#'.repeat(right.length) : '#'.repeat(left.length) + space + right
    })
  }
  return text
}

/** Duas palavras capitalizadas seguidas (Jordan Bardella) ou "@nome": um nome próprio no pedido. */
const NAMED_PERSON = /\b[A-ZÀ-Ý][a-zà-ÿ]+ [A-ZÀ-Ý][a-zà-ÿ]+\b|@\w{3,}/

export type SexualContentMatch = { text: string; start: number; end: number }

export interface SexualContentDecision {
  refuse: boolean
  reason: typeof SEXUAL_CONTENT_REFUSAL_REASON | 'ok'
  /** O pedido também nomeia alguém (sinal para a mensagem; não é condição). */
  namedPerson: boolean
  version: typeof SEXUAL_CONTENT_REFUSAL_VERSION
  /** Intervalo [start, end) no texto original, como em textarea.setSelectionRange. */
  match: SexualContentMatch | null
}

export function decideSexualContentRefusal(text: string): SexualContentDecision {
  const version = SEXUAL_CONTENT_REFUSAL_VERSION
  const original = text ?? ''
  const t = maskNames(maskWords(nonSexualObjects(normalizeSpelling(original).trim().replace(NAO_E_NUDEZ, 'n4ked'), false)))
  const hit = EXPLICIT_PATTERNS.some((re) => re.test(t))
  if (!hit) return { refuse: false, reason: 'ok', namedPerson: false, version, match: null }

  // A primeira ocorrência no texto, independentemente da ordem das línguas.
  let first: RegExpExecArray | null = null, by: RegExp | null = null
  for (const re of EXPLICIT_PATTERNS) {
    const found = re.exec(t)
    if (found && (!first || found.index < first.index)) { first = found; by = re }
  }
  const word = by ? WORD_IN.get(by)?.exec(first![0]) : null
  const start = original.length - original.trimStart().length + first!.index + (word?.index ?? 0)
  const end = start + Math.min(40, (word ?? first!)[0].length)
  return {
    refuse: true, reason: SEXUAL_CONTENT_REFUSAL_REASON, namedPerson: NAMED_PERSON.test(original), version,
    match: { text: original.slice(start, end), start, end },
  }
}

/** Só o termo do filtro. Não guardar sufixos livres de padrões como pornograf\w*. */
export function refusalWord(match: SexualContentMatch): string {
  const word = match.text.toLowerCase().replace(/\s+/g, ' ').slice(0, 40)
  if (/^(?:pornograph(?:y|ic|ie|ique)|pornograf(?:i|ia|ico|ica)|masturb(?:ation|ating|ate[ds]?|asi|ar|ando)|mastürbasyon|erotisch[e]?|orgazm|erotyczn[ay]|semidesnud[oa]s?)$/.test(word)) return word
  return word.replace(/^(mast[uü]rb|pornogr[aá]f|pornograph|erotisch|orgazm|erotyczn|semidesnud)\w*$/, '$1')
}

/** A frase das APIs pertence à pessoa. Nos erros de geração registrar apenas o motivo. */
export function refusalLogDetail<T extends string | null | undefined>(detail: T) {
  return detail?.includes('Kineo doesn’t make sexual or explicit videos') ? SEXUAL_CONTENT_REFUSAL_REASON : detail
}

export function sexualContentRefusalMessage(namedPerson: boolean, match?: SexualContentMatch | null, translate?: (key: string) => string): string {
  if (translate && match) {
    return translate('Kineo doesn’t make sexual videos. Replace “{word}” and press Generate again. Nothing was charged.')
      .replace('{word}', () => match.text)
  }
  // APIs, inclusive os conectores, não pressupõem que haja um botão na tela.
  const policy = namedPerson
    ? 'Kineo doesn’t make sexual or explicit videos — and never about real people.'
    : 'Kineo doesn’t make sexual or explicit videos.'
  const action = match ? 'Replace “' + match.text + '” and try again.' : 'Edit the idea and try again.'
  return policy + ' ' + action + ' Nothing was charged.'
}
