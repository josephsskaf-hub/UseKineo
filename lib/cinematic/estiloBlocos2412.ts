// KINEO-ESTILO-BLOCOS-2412 — "personagem de blocos" é um estilo, e a negação em lista também nega.
// (1) O pedido de filme com avatares de jogo de blocos ("a Roblox character", "blocky town square", "personajes de bloque") só era reconhecido
//     colado a "-style" ou em "blocky character": o resto nascia com gente real, e o reconhecido nascia no 3D arredondado da casa, onde o
//     personagem vira boneco comum ou pessoa no meio do filme.
// (2) "NOT an AI slideshow, cartoon or animated illustration": a janela da negação para na vírgula, e o "cartoon" da lista virava pedido de desenho.
// Quem só FALA do jogo ("she closes Roblox") continua como estava: é preciso o personagem ou o mundo de blocos. Módulo puro.

export type ModoEstiloBlocos2412 = 'off' | 'public'
/** 'off' = a leitura de estilo de antes, byte a byte. */
export const ESTILO_BLOCOS_2412: ModoEstiloBlocos2412 = 'public'
export const ESTILO_BLOCOS_2412_VERSAO = 'estilo_blocos_2412_v1'

const FIGURA = String.raw`(?:characters?|avatars?|noobs?|hero(?:es)?|heroines?|figures?|humanoids?|villagers?|zombies?|creepers?|people|kids?|boys?|girls?|man|woman|family|animals?|pets?|noob)`
const MUNDO = String.raw`(?:worlds?|town|city|village|stadium|landscape|valley|universe|short|animation|horror|movie|film|cartoon)`

/** O personagem ou o mundo do filme é de blocos. */
export const PEDE_BLOCOS_2412: readonly RegExp[] = [
  new RegExp(String.raw`\b(?:roblox|minecraft)\s+(?:${FIGURA}|${MUNDO})\b`, 'i'),
  new RegExp(String.raw`\bblocky\s+(?:(?:[a-z]+)\s+){0,2}(?:${FIGURA}|${MUNDO})\b`, 'i'),
  /(?<!\p{L})(?:personajes?|personagens?|personagem|mundo|cidade|ciudad)\s+(?:(?:de|do|em|en|estilo)\s+)?(?:roblox|minecraft|lego|bloques?|blocos?)(?!\p{L})/iu,
  /(?<!\p{L})bloques?\s+personajes?(?!\p{L})/iu,
  /(?<!\p{L})(?:estilo|style|stile|stil)\s+(?:roblox|minecraft|lego)(?!\p{L})/iu,
  /\b(?:roblox|minecraft|lego)[- ]style\b|\bvoxel\b/i,
]

// ESTILO-3D-2612 — o pedido de boneco que não diz "animação": "cute 3D Viking characters", "personajes divertidos en 3D", "3D-Figuren", e o jogador que vive dentro do jogo de
// blocos ("Mein Roblox-Spieler ist ein schlimmer Noob"). Sem isto o filme nascia "Photoreal film." em cada cena, brigando com a própria descrição.
// Só decide o ESTILO: não entra na lista do desenho (sceneStyle), que também LIMPA o texto da cena, para "3D characters" continuar na cena de quem escolheu realista.
// Na dúvida nada muda: gravação real, quem faz ou vê 3D (artista, computador, tela, impresso, óculos) e a criança de verdade que joga ficam como estavam.
export type ModoEstilo3d2612 = 'off' | 'public'
/** 'off' = a leitura de antes. */
export const ESTILO_3D_2612: ModoEstilo3d2612 = 'public'
const inteira2612 = (alternativas: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternativas})(?![\\p{L}\\p{N}])`, 'iu')
const TRES_D = String.raw`(?:3-?d|three-dimensional|tridimensional\p{L}*|tridimensionnel\p{L}*|dreidimensional\p{L}*|driedimensional\p{L}*|trójwymiarow\p{L}*|тр[её]хмерн\p{L}*|тривимірн\p{L}*|üç\s+boyutlu|ثلاثي\p{L}*\s+الأبعاد|تھری\s+ڈی|थ्री[\s-]?डी)`
const EM_3D = String.raw`(?:(?:en|em|in|w|в)\s+(?:3-?d|tres\s+dimensiones|três\s+dimensões|trois\s+dimensions|tre\s+dimensioni|drei\s+dimensionen|drie\s+dimensies|trzech\s+wymiarach|тр[её]х\s+измерениях))`
const BONECOS = String.raw`(?:characters?|personajes?|personagens|personagem|personnages?|personaggi?o?|muñecos?|bonec[oa]s?|figuren|charaktere|personages?|karakters?|postaci[ea]?|персонаж\p{L}*|דמויות|karakter\p{L}*|tokoh|nhân\s+vật|شخصي(?:ات|ة)|کردار\p{L}*|(?:पात्र|किरदार|कैरेक्टर)[\p{L}\p{M}]*)`
/** Entre o boneco e o "3D" não cabe negação: "personagens reais sem 3D" pede o contrário. */
const SEM_NEGAR = String.raw`(?!(?:sem|não|nao|sin|sans|senza|ohne|without|no|not|non|never|nicht|kein\p{L}*|zonder|geen|niet|bez|nie|без|не|ללא|בלי|بدون|بغیر|बिना|tanpa|bukan|không|değil)(?!\p{L}))`
/** O filme tem bonecos em 3D. */
export const PEDE_3D_2612: readonly RegExp[] = [
  inteira2612(String.raw`${TRES_D}[\s-]+(?:(?!(?:effect|technolog|games\b|of\b|for\b|with\b|that\b|which\b|the\b|to\b|in\b|on\b|and\b|or\b))[\p{L}'’-]+\s+){0,3}(?:characters?|figures?|creatures?|animals?|heroes|heroines?|hero|avatars?|mascots?|people|kids|figuren?|charakter(?:e|en)?|personages?|karakters?|персонаж\p{L}*|postaci[ea]?|karakter\p{L}*|کردار\p{L}*|(?:पात्र|किरदार|कैरेक्टर)[\p{L}\p{M}]*)|3-?b\s+karakter\p{L}*`),
  inteira2612(String.raw`${BONECOS}\s+(?:${SEM_NEGAR}[\p{L}'’-]+\s+){0,2}(?:${EM_3D}|${TRES_D})`),
  inteira2612(String.raw`3-?d\s+(?:style|look|cgi)|(?:estilo|style|stile|stil|styl|стил\p{L}*)\s+3-?d`),
]
// ESTILO-ANIMADO-2612 — "Crea un cortometraje infantil animado en 3D", "un conte animé", "ein animierter Kurzfilm", "film animowany": a lista de desenho (sceneStyle) conhece "animación" e "dibujos
// animados", mas não o adjetivo, e o filme saía "photorealistic live action" com o pedido de desenho na primeira linha. Só vale quando é claro que a OBRA é animada: entre ela e o adjetivo cabem apenas
// palavras de gênero ("infantil", "para niños", "de aventuras"), e o desenho tem de ser a CABEÇA do pedido: "Crea un cortometraje… animado", "Cuento corto animado: …", "en estilo de película animada". No meio da
// frase é assunto: "clientes animados", "dos hermanos viendo una película animada", "la actriz que hizo películas de Disney". "Video animado", que também é "vídeo alegre", pede um segundo sinal (3D, infantil,
// personagem, conto). Negado, não conta. Na dúvida nada muda.
const LIGA = String.raw`(?:infantil(?:es)?|infantis|cort[oa]s?|curt[oa]s?|breves?|pequeñ[oa]s?|pequen[oa]s?|educativ[oa]s?|did[aá]ctic[oa]s?|m[aá]gic[oa]s?|original(?:es)?|originais|complet[oa]s?|vertica(?:l|les|is)|horizonta(?:l|les|is)|navideñ[oa]s?|natalin[oa]s?|familiar(?:es)?|de\s+(?:aventuras?|fantas[ií]a|animales|animais|terror|com[eé]dia|navidad|natal|humor)|para\s+(?:niñ[oa]s|crianças|beb[eé]s)|[23]-?d)`
const LIGA_FR = String.raw`(?:courte?s?|petite?s?|enfantine?s?|fantastiques?|[eé]ducati(?:f|ve)s?|magiques?|pour\s+(?:les\s+)?enfants|jeunesse|d['’]aventures?|de\s+no[eë]l|[23]-?d)`
const LIGA_IT = String.raw`(?:brev[ei]|piccol[oaie]|educativ[oaie]|magic[oaie]|fantastic[oaie]|per\s+bambini|d['’]avventura|di\s+natale|[23]-?d)`
const LIGA_DE = String.raw`(?:(?:kurz|lustig|klein|süß|niedlich|bunt|farbenfroh|magisch|kindgerecht|modern|schön)e[rsnm]?|[23]-?d)`
const LIGA_ESLAVA = String.raw`(?:krótk\p{L}*|kolorow\p{L}*|edukacyjn\p{L}*|nowoczesn\p{L}*|dla\s+dzieci|коротк\p{L}*|детск\p{L}*|дитяч\p{L}*|цветн\p{L}*|яркие?\p{L}*|krátk\p{L}*|dětsk\p{L}*|detsk\p{L}*|kratk\p{L}*|dječj\p{L}*|[23]-?d)`
const EM_D = String.raw`(?:${EM_3D}|(?:(?:en|em|in|w|в|у)\s+)?[23]-?d)`
/** A obra que só pode ser desenho quando é "animada". "Video", "clip", "anúncio" e "personagem" ficam na regra que pede um segundo sinal. */
const OBRA_ES_PT = String.raw`(?:cortometrajes?|largometrajes?|cort(?:it)?os?|curtas?(?:[- ]metrage(?:m|ns))?|longas?[- ]metrage(?:m|ns)|pel[ií]culas?|pelis?|films?|filmes?|filminhos?|(?:mini-?)?s[eé]ries?|cuentos?|contos?|f[aá]bulas?|hist[oó]ri(?:a|as|nha|nhas)|historietas?|epis[oó]dios?|cap[ií]tulos?|dibuj(?:os?|itos?)|desenh(?:os?|inhos?))`
const VIDEO_ES_PT = String.raw`(?:v[ií]deos?|clipes?|clips?|reels?|shorts?|an[uú]ncios?|comercia(?:l|les|is)|tr[aá]iler(?:e?s)?)`
const OBRA_FR = String.raw`(?:(?:courts?|moyens?|longs?)[- ]m[eé]trages?|films?|contes?|s[eé]ries?|fables?|histoires?|[eé]pisodes?)`
const OBRA_IT = String.raw`(?:cortometragg(?:io|i)|cort[oi]|films?|raccont[oi]|episodi?o?|stori[ae]|fiab[ae]|favol[ae]|serie|puntat[ae])`
const OBRA_DE = String.raw`(?:[\p{L}-]*(?:film|video|clip|serie|geschichte|märchen|folge|figur|charakter|abenteuer)\p{L}*)`
const OBRA_NL = String.raw`(?:[\p{L}-]*(?:film|video|clip|verhaal|verhalen|serie|aflevering|personage|figu|sprookje)\p{L}*)`
const OBRA_PL = String.raw`(?:film\p{L}*|krótkometraż\p{L}*|baj(?:k|ec)\p{L}*|wideo|klip\p{L}*|histori\p{L}*|serial\p{L}*|opowieś\p{L}*|postaci\p{L}*)`
const DE_QUEM_PEDE = String.raw`(?!\s+(?:de|del|do|da|dos|das|di|des|para|pra)\s+(?:la\s+|il\s+|el\s+)?(?:mis?|tus?|sus?|nuestr[oa]s?|meus?|minhas?|nossos?|nossas?|seus?|suas?|mon|ma|mes|notre|nos|votre|mi[oa]|nostr[oa])(?!\p{L}))`
const LIGA_3D = String.raw`(?:${LIGA}|${LIGA_FR}|${LIGA_IT}|${LIGA_DE}|${LIGA_ESLAVA}|ilustrad[oa]s?|illustr[ée]e?s?|illustrat[oaie]|cute|short|funny|kids['’]?|children['’]?s?|colou?rful|fantasy|magical|little|mini|çocuk|barn|animated|cartoon)`
/** Contos e curtas "em 3D" são desenho; "filme em 3D" e "vídeo 3D", que também são o cinema de óculos, só quando o pedido é para criança. */
const CONTO_OU_CURTA = String.raw`(?:cortometrajes?|cortos?|curtas?(?:[- ]metrage(?:m|ns))?|cuentos?|contos?|contes?|f[aá]bulas?|fables?|dibuj(?:os?|itos?)|desenhos?|dessins?|courts?[- ]m[eé]trages?|cortometragg(?:io|i)|corti?|fiab[ae]|favol[ae]|disegn[oi]|carton[ei]|kurzfilme?|märchen|baj(?:k|ec)\p{L}*|sprookjes?)`
const QUALQUER_OBRA = String.raw`(?:pel[ií]culas?|filme?s?|filmy|filmu|v[ií]d[eé]os?|hist[oó]ri(?:as?|inhas?)|histoires?|stori(?:es|[ae])|story|tales?|movies?|shorts?|s[eé]ries?|animations?|animaciones|animaç(?:ão|ões)|animazion[ei]|animationen|animatie[s]?|(?:\p{L}+)?film(?:e|en)?|фильм\p{L}*|фільм\p{L}*|ролик\p{L}*|сказк\p{L}*|казк\p{L}*|filmi|فيلم|فيديو|קליפ|סרט(?:ון)?)`
const PARA_CRIANCA_2612 = inteira2612(String.raw`infantil(?:es)?|infantis|(?:para|pour|per|für|voor|for|dla|для|pro|för|til)\s+(?:(?:les|i|de|the|my|small|little|young|petits|mis|meus|as|los|las)\s+)?(?:niñ[oa]s|crianças|beb[eé]s|enfants|bambin[ie]|kinder\p{L}*|dzieci|детей|дітей|kids|children|toddlers|d[eě]ti|barn|børn)|детск\p{L}*|дитяч\p{L}*|kids|kinder(?:film|video|geschichte)\p{L}*|barnfilm\p{L}*|çocuk\p{L}*|للأطفال|לילדים|बच्चों`)
/** `sinal`: só conta se o texto traz outro sinal de desenho e não pede gente real. `crianca`: só em pedido para criança. `assunto`: não conta quando o 3D é o assunto (impressora, óculos, artista). */
export const PEDE_ANIMADO_2612: readonly { re: RegExp; sinal?: true; crianca?: true; assunto?: true }[] = [
  { re: inteira2612(String.raw`${OBRA_ES_PT}(?:\s+${LIGA}){0,3}\s+animad[oa]s?(?!\s+(?:por|pel[oa]s?)\s)|animad[oa]s?\s+${EM_D}|[23]-?d\s+animad[oa]s?`) }, // es · pt
  { re: inteira2612(String.raw`${VIDEO_ES_PT}(?:\s+${LIGA}){0,3}\s+animad[oa]s?${DE_QUEM_PEDE}`), sinal: true }, // es · pt, vídeo
  { re: inteira2612(String.raw`${OBRA_FR}(?:\s+${LIGA_FR}){0,3}\s+anim[eé]e?s?(?!\s+(?:par|d['’]une\s+(?:grande\s+)?(?:passion|[eé]nergie|joie)))|(?:vid[eé]os?|clips?)(?:\s+${LIGA_FR}){0,3}\s+anim[eé]e?s?(?!\s+(?:par|et)\s)${DE_QUEM_PEDE}|anim[eé]e?s?\s+${EM_D}`) }, // fr
  { re: inteira2612(String.raw`${OBRA_IT}(?:\s+${LIGA_IT}){0,3}\s+animat[oaie](?!\s+da(?:l|ll['’]?|lla)?\s)|video(?:\s+${LIGA_IT}){0,3}\s+animat[oi](?!\s+(?:da(?:l|ll['’]?|lla)?|ed?)\s)${DE_QUEM_PEDE}|animat[oaie]\s+${EM_D}`) }, // it
  { re: inteira2612(String.raw`animiert(?:e[rsnm]?)?(?:\s+${LIGA_DE}){0,3}\s+${OBRA_DE}|animiert(?:e[rsnm]?)?\s+${EM_D}|zeichentrick\p{L}*|trickfilm\p{L}*|(?:\p{L}+-)*animations(?:video|stil|serie|kurzfilm|look)\p{L}*|[23]-?d-?(?:kinder|kurz|märchen|trick)\p{L}*film\p{L}*`) }, // de
  { re: inteira2612(String.raw`geanimeerde?(?:\s+(?:korte|kleine|leuke|vrolijke|[23]-?d)){0,3}\s+${OBRA_NL}|animatie(?:film|video|serie|stijl)\p{L}*|tekenfilm\p{L}*`) }, // nl
  { re: inteira2612(String.raw`${OBRA_PL}(?:\s+${LIGA_ESLAVA}){0,3}\s+animowan\p{L}*|animowan\p{L}*(?:\s+${LIGA_ESLAVA}){0,3}\s+${OBRA_PL}|animacj[aęi]\s+(?:[23]-?d|dla\s+dzieci|o\s)|kresk[oó]wk\p{L}*|baj(?:k|ec)\p{L}*(?:\s+${LIGA_ESLAVA}){0,3}\s+(?:w\s+)?[23]-?d`) }, // pl
  { re: inteira2612(String.raw`ани(?:мационн|мированн)\p{L}+(?:\s+${LIGA_ESLAVA}){0,3}\s+(?:фильм|ролик|видео|истори|сериал|мульт|сказк|стил|персонаж)\p{L}*|анимаци[яюи]\s+(?:про|о|об|для\s+детей|(?:в\s+)?[23]-?d)|[23]-?d[- ]анимаци\p{L}*|мультяшн\p{L}*`) }, // ru
  { re: inteira2612(String.raw`ані(?:маційн|мован)\p{L}+(?:\s+${LIGA_ESLAVA}){0,3}\s+(?:фільм|ролик|відео|історі|серіал|мульт|казк|стил|персонаж)\p{L}*|анімаці[яюї]\s+(?:про|для\s+дітей|(?:в\s+)?[23]-?d)|[23]-?d[- ]анімаці\p{L}*`) }, // uk
  { re: inteira2612(String.raw`animasyonlu(?:\s+\p{L}+){0,3}?\s+(?:film|video|hik[aâ]ye|masal|dizi)\p{L}*|çizgi\s+film\p{L}*`) }, // tr
  { re: inteira2612(String.raw`anime(?:rad|ret|rt)\p{L}*(?:\s+(?:kort|liten|lille|[23]-?d))?\s+(?:kort|barn)?(?:film|video|histori[ae]|saga|serie|eventyr)\p{L}*|tecknad\p{L}*\s+(?:kort|barn)?film\p{L}*|tegnefilm\p{L}*|animoitu\p{L}*\s+\p{L}*(?:elokuva|video|tarina|sarja|satu)\p{L}*|animaatio(?:elokuv|video|sarj)\p{L}*|piirroselokuv\p{L}*|piirretty\p{L}*`) }, // sv · da · no · fi
  { re: inteira2612(String.raw`anim(?:ovan|iran)\p{L}*(?:\s+${LIGA_ESLAVA}){0,3}\s+(?:film|video|příběh|príbeh|pohádk|rozprávk|seriál|prič|serij)\p{L}*|animacij[ao]s?\s+(?:apie|o\s)|[23]-?d\s+animacij\p{L}*|animacini\p{L}*\s+film\p{L}*|animációs\s+(?:rövid)?(?:film|videó|mese)\p{L}*|rajzfilm\p{L}*|kreslen\p{L}*\s+(?:film|seriál|pohádk)\p{L}*|desen\p{L}*\s+animat\p{L}*|film\p{L}*\s+(?:scurt\s+)?(?:de\s+animație|animat)`) }, // cs · sk · hr · sl · sr · lt · hu · ro
  { re: inteira2612(String.raw`סרט(?:ון)?(?:\s+קצר)?\s+(?:מצויר|מונפש|אנימציה)|אנימציה\s+(?:על|לילדים|תלת)|(?:فيلم|فيديو)(?:\s+قصير)?\s+(?:متحرك|[أا]نيميشن)|κινούμεν\p{L}*\s+σχ[εέ]δι\p{L}*|انیمیشن|[أا]نيميشن\s+(?:عن|للأطفال|ثلاثي|3)|اینی\s?میٹڈ|ऐनिमेशन|एनीमेटेड`) }, // he · ar · ur · hi
  { re: inteira2612(String.raw`(?:estilo|style|stile|stil|styl|stylu|стил[ье])\s+(?:de\s+|di\s+|von\s+|а\s+)?(?:disney|pixar|dreamworks|ghibli)|(?:disney|pixar|dreamworks)[- ]stil\p{L}*|in\s+the\s+style\s+of\s+(?:disney|pixar|dreamworks)|w\s+stylu\s+(?:disney|pixar)\p{L}*|(?:pel[ií]culas?\s+de|filmes?\s+da|films?\s+(?:de|di))\s+(?:disney|pixar)|(?:dibujit|muñequit|bonequinh|animalit|bichinh)[oa]s?\s+animad[oa]s?|cartoonish|[23]-?d\s+(?:kids['’]?|children['’]?s?)\s+(?:movie|film|show|story|video)s?`) }, // estúdio de animação e bonecos
  { re: inteira2612(String.raw`${CONTO_OU_CURTA}(?:\s+${LIGA_3D}){0,3}\s+${EM_D}(?!\s+d[aeo]l?s?\s+(?:la\s+|el\s+|le\s+)?(?:su|sua|seu|tu|tua|teu|mi|minha|meu|nossa|nosso|nuestra?|votre|notre|casa|cozinha|cocina)(?!\p{L}))`), assunto: true }, // "un corto en 3D", "desenho em 3D", "conte illustré en 3D", "bajka 3D"
  { re: inteira2612(String.raw`${QUALQUER_OBRA}(?:\s+${LIGA_3D}){0,3}\s+(?:${EM_D}|${TRES_D}|תלת[- ]?ממד\p{L}*)|(?:[23]-?d|${TRES_D}|3\s+boyutlu|תלת[- ]?ממד\p{L}*)[\s-]+(?:${LIGA_3D}[\s-]+){0,3}${QUALQUER_OBRA}`), crianca: true, assunto: true }, // "película 3D infantil", "3D animations for kids"
]
/** Segundo sinal de que o "vídeo animado" é desenho, e o que diz que não é. */
const SINAL_DE_DESENHO_2612 = inteira2612(String.raw`infantil(?:es)?|infantis|para\s+(?:niñ[oa]s|crianças|beb[eé]s)|[23]-?d|personajes?|personage(?:m|ns)|dibuj\p{L}*|desenh\p{L}*|caricatur\p{L}*|cuentos?|contos?|f[aá]bulas?|cartoons?|pixar|disney|historietas?|ilustra\p{L}*|motion\s+graphics|animad[oa]s?\s+(?:sobre|acerca)`)
const GENTE_REAL_2612 = inteira2612(String.raw`live[- ]action|(?:personas|gente|niñ[oa]s|fotos?|im[aá]genes)\s+real(?:es)?|(?:pessoas|crianças|imagens|fotos?)\s+reais|gente\s+de\s+verdade|foto-?r?real\p{L}*|realistas?|documental|document[aá]rio|festas?|fiestas?|cumpleaños|anivers[aá]rio|bodas?|casamento`)
/** "Un film animé avec de vrais acteurs": o pedido quer gente de verdade em algum lugar; na dúvida nada muda. */
const COM_GENTE_REAL_2612 = inteira2612(String.raw`live[- ]action|(?:personas?|gente|actor(?:es)?|actriz|actrices|niñ[oa]s?|mujer(?:es)?|hombres?|famil(?:ia|ias|iares)|maestr[oa]s?|profesor(?:a|as|es)?|clientes?|alumnos|animales|gat[oa]s?|perr[oa]s?|manos)\s+(?:real(?:es)?|de\s+verdad)|(?:pessoas?|gente|ator(?:es)?|atriz(?:es)?|crianças?|mulher(?:es)?|homens?|fam[ií]lias?|professor(?:a|as|es)?|clientes?|alunos|animais|gat[oa]s?|cachorr[oa]s?|mãos)\s+(?:rea(?:l|is)|de\s+verdade)|vra[iy](?:e?s)?\s+(?:gens|personnes?|acteurs?|actrices?|enfants|clowns?|ma[iî]tresses?|clients?|mains)|(?:persone|gente|attor[ei]|attrici|bambini|famiglia|maestra|clienti|animali|mani)\s+(?:reali?|ver[aei])|ver[ei]\s+(?:attori|persone)|echte[nrs]?\s+(?:mensch\p{L}*|schauspieler\p{L}*|famil\p{L}*|kund\p{L}*|kinder|tiere|hände|mensen|acteurs)|prawdziw\p{L}+\s+(?:lud\p{L}*|aktor\p{L}*|klient\p{L}*|dzie\p{L}*)|(?:real|actual)\s+(?:people|persons?|actors?|actress(?:es)?|teachers?|crowd|famil\p{L}*|kids|children|m[ou]ms?|dads?|customers?|women|woman|men|man|animals|hands|footage)|(?:настоящ|жив|реальн|справжн)\p{L}*\s+(?:люд\p{L}*|акт[её]р\p{L}*|дет\p{L}*|воспитател\p{L}*)|gerçek\s+(?:insan|müşteri|oyuncu)\p{L}*|असली\s+लोग\p{L}*`)
const NEGA_2612 = inteira2612(String.raw`no|não|nao|nunca|sin|sem|ni|nem|sans|pas|jamais|ohne|kein\p{L}*|nicht|zonder|geen|niet|bez|nie|без|не|нет|ні|немає|non|senza|not|without|never|avoid|evit\p{L}*|ingen|inte|ikke|ej|utan|uden|uten|ei|ilman|žádn\p{L}*|nem|fără|nu|לא|בלי|ללא|بدون|لا|ليس|नहीं|बिना`)
const NEGA_DEPOIS_2612 = /^\s+(?:no|não|nao|nein|niet|nie|nu|nej|non|нет)\s*$|^\s+(?:не|nie|nicht|no|não)\s|(?<!\p{L})(?:nicht|interdit\p{L}*|vermeiden|odpada|nélkül|istemiyorum|istemem|olmasın|değil|नहीं|नही|نہیں|نہ)(?!\p{L})/iu
/** A obra está na cena: passa na TV, está na parede ou na geladeira ("película animada en la tele, un niño se duerme"). */
const EM_CENA_2612 = inteira2612(String.raw`(?:en|na|no|sur|à|a|in|alla|im|on|op|w|v|på|по|la)\s+(?:(?:la|el|the|de|le|il|a|o|un|una|uma|um)\s+)?(?:tele(?:visi[oó]n|visão|visore|visione|visor|wizji|visie)?|tv|tev[eê]|t[eé]l[eé](?:vision)?|fernsehe[nr]|televizor\p{L}*|телевизор\p{L}*|televizyon\p{L}*|cine(?:ma)?|kino|pantalla|tela|écran|schermo|screen|bildschirm|geladeira|nevera|heladera|frigo|fridge|kühlschrank|parede|pared|mur|muro|wall|wand|mesa|table|tavolo|tisch|calçada|acera|vereda|trottoir|marciapiede)|televizyonda|tévében|de\s+fondo|de\s+fundo`)
/** Recusa depois da obra: "Film animato, no grazie", "Desenho em 3D: não", "Анимационный фильм мне не нужен". */
const RECUSA_2612 = /^\s*[,:?—-]?\s*(?:no|não|non|nein|nie|nee|нет|ні|nej|nu)(?=\s*(?:[.,;!?:\n]|$)|\s+(?:gracias|grazie|merci|obrigad|danke|dziękuję|quiero|quero))|^[^.;!?\n]{0,40}?(?<!\p{L})(?:(?:no|não|ne|non|nicht|niet|nie|не|nem|nu)\s+(?:me\s+)?(?:quiero|quero|veux|convient|voglio|fa\s+per|will|wil|chcę|нужен|потрібен|kérek|vreau)|(?:wil|will)\s+(?:ik|ich)\s+(?:niet|nicht)|мне\s+не|мені\s+не|nechci|menos\s+(?:quiero|quero)|(?:ya|já)\s+(?:l[ao]\s+)?ten[gh]o)(?!\p{L})/iu
const VERBO_DE_PEDIDO = String.raw`(?:cr[eé]a(?:me|r)?|cr[ée]e(?:z|[sz]?-moi)?|haz(?:me|nos)?|hacer|quiero|quisiera|necesito|dame|g[eé]n[eé]ra(?:me|r)?|g[eé]n[eè]re(?:z)?|realiza(?:r)?|crie|cria(?:r)?|fa[çc]a|fazer|faz|quero|queria|gostaria\s+de|preciso(?:\s+de)?|gere|gera(?:r)?|produz(?:a|ca)|fais(?:-moi)?|faites(?:-moi)?|je\s+(?:veux|voudrais|souhaite)|fammi|fai|voglio|vorrei|creami|realizza|erstelle?n?|mach(?:e|t|en)?|ich\s+(?:will|möchte|brauche)|bitte|maak(?:\s+nu)?|ik\s+wil|kan\s+(?:ni|du)\s+(?:göra|lave|lage)|zrób|stwórz|wygeneruj|przygotuj|chcę|potrzebuję|proszę\s+o|сделай(?:те)?|создай(?:те)?|сгенерируй(?:те)?|хочу|нужен|зроби|створи|make(?:\s+me)?|create|generate|i\s+(?:want|need)|give\s+me|skapa|gör|lav|lag|tee|vytvoř|napravi|yap|oluştur|أنشئ|اصنع|أريد|צור|postar|publicar|subir)`
const INDEFINIDO = String.raw`(?:un[ao]?s?|um[a]?|uns|umas|une|des|ein(?:e[nmrs]?)?|een|ett?|en|an?)`
const ANTES_DA_OBRA = String.raw`(?:pequeñ[oa]|pequen[oa]|lind[oa]|bonit[oa]|bell[oa]|nuev[oa]|nov[oa]|petite?|beau|bel|joli|piccol[oa]|breve|(?:klein|kurz|lustig|süß|schön|niedlich|gezeichnet)e[rsnm]?|short|cute|funny|little|beautiful|court|korte?|kleine|leuke?|liten|krótk\p{L}*|коротк\p{L}*|детск\p{L}*|дитяч\p{L}*|смешн\p{L}*|красив\p{L}*|nowoczesn\p{L}*|profesjonaln\p{L}*|trumpa|ryškus|vertical|infantil|[23]-?d(?:-\p{L}+)*)`
const PALAVRA_DE_ESTILO = String.raw`(?:estilo|style|stile|stil|stylu|стил[ье]|tipo|formato|format|como|comme|come|(?:genau\s+)?wie|like)`
/** A oração até a obra: saudação, verbo de pedido, artigo indefinido e um adjetivo; ou "un video vertical en estilo de…". Nada mais. Artigo definido é assunto ("la película animada que…"). */
const CABECA_2612 = new RegExp(String.raw`^[\s"“«*#•-]*(?:(?:por\s+favor|please|hola|olá|oi|hi|hello|bonjour|hallo|ciao|cześć|привет)\s+)?(?:${VERBO_DE_PEDIDO}\s+){0,3}(?:(?:çocuklar\s+için|para\s+(?:niñ[oa]s|crianças)|pour\s+(?:les\s+)?enfants|für\s+kinder|per\s+bambini|for\s+kids|dla\s+dzieci|для\s+детей)\s+)?(?:(?:en|no|na|em|on|sur|auf|su|op|w|в)\s+(?:youtube|tik\s?tok|instagram|facebook|whatsapp|kwai|shorts|reels)\s+)?(?:${INDEFINIDO}\s+)?(?:${ANTES_DA_OBRA}\s+){0,3}(?:(?:v[ií]d[eé]os?|clipes?|clips?|reels?|shorts?|films?|filmes?|cortos?|cortometrajes?|pel[ií]culas?|historias?|histórias?)(?:\s+(?:${LIGA}|\d+(?::\d+)?|segundos|seconds|sekunden|em|en|de(?=\s+\d))){0,5}\s+)?(?:(?:en|em|in|im|w|в|no|au|dans\s+le)\s+)?(?:${ANTES_DA_OBRA}\s+)?(?:(?:(?:con|com|with|avec|mit)\s+(?:${INDEFINIDO}\s+)?)?${PALAVRA_DE_ESTILO}\s+(?:(?:de|di|du|von)\s+|d['’])?(?:${INDEFINIDO}\s+)?(?:${ANTES_DA_OBRA}\s+){0,2})?$`, 'iu')
const COM_VERBO_2612 = inteira2612(VERBO_DE_PEDIDO), COM_ESTILO_2612 = inteira2612(String.raw`estilo|style|stile|stil|stylu|стил[ье]|tipo|formato|format`)
/** O desenho abre o pedido, e ninguém o negou antes na mesma frase. Depois de vírgula, só com verbo ("no quiero gente real, quiero un cortometraje animado") ou "estilo": numa lista ("hotel con piscina, animaciones para niños") é assunto. */
function naCabeca2612(t: string, i: number): 'nao' | 'sozinha' | 'com verbo' {
  let k = i - 1
  const corta = (n: number): boolean => { const c = t[n]; return /[;!?¡¿\n()—–،。]/u.test(c) || (/[.,:]/u.test(c) && !(/\d/.test(t[n - 1] ?? '') && /\d/.test(t[n + 1] ?? ''))) }
  while (k >= 0 && !corta(k)) k--
  const oracao = t.slice(k + 1, i)
  if (oracao.length > 160 || !CABECA_2612.test(oracao)) return 'nao'
  const verbo = COM_VERBO_2612.test(oracao)
  if (!verbo && /(?:^|\s)a\s*$/iu.test(oracao) && /^(?:s[eé]rie|hist[oó]ria|f[aá]bula|pel[ií]cula|curta|anima|mini)/iu.test(t.slice(i, i + 12))) return 'nao'
  if (k >= 0 && /[,;()،]/u.test(t[k]) && !verbo && !COM_ESTILO_2612.test(oracao)) return 'nao'
  if (verbo) return 'com verbo'
  return NEGA_2612.test(t.slice(Math.max(0, k - 200), Math.max(0, k)).split(/[.!?¡¿\n。]/u).pop() ?? '') ? 'nao' : 'sozinha'
}
/** Pede gente de verdade em algum lugar ("no quiero gente real" não pede). */
const comGenteReal2612 = (t: string): boolean => [...t.matchAll(new RegExp(COM_GENTE_REAL_2612.source, 'giu'))].some((m) => !NEGA_2612.test(t.slice(Math.max(0, (m.index ?? 0) - 80), m.index).split(/[.,;:!?¡¿\n()]/u).pop() ?? ''))
/** Sem verbo de pedido, a obra pode ser só uma coisa da história: "Un film animé sur une fille est projeté au mur", "Una película animada cambió su vida". */
const FOI_MOSTRADA_2612 = inteira2612([
  String.raw`(?:es|fue|era|es\s+siendo|está\s+siendo|ha\s+sido|será|é|foi|está\s+sendo)\s+(?:\p{L}+\s+)?(?:proyectad|projetad|vist|pausad|hech|feit|emitid|exhibid|exibid|transmitid|mostrad|premiad|estrenad|assistid|interrumpid|interrompid)[oa]s?`,
  String.raw`(?:est|fut|était|sera|a\s+été)\s+(?:\p{L}+\s+)?(?:projet[eé]|vu|mis\s+en\s+pause|fait|diffus[eé]|montr[eé]|prim[eé]|regard[eé]|interrompu|pass[eé])e?s?`,
  String.raw`(?:è|viene|fu|era|veniva|è\s+stat[oa])\s+(?:\p{L}+\s+)?(?:proiettat|vist|mess|fatt|trasmess|mostrat|premiat|guardat|interrott)[oa]`,
  String.raw`(?:wird|wurde|ist|war)\s+(?:[\p{L}-]+\s+){0,6}(?:projiziert|gezeigt|gesehen|angehalten|pausiert|gemacht|gedreht|ausgestrahlt|abgespielt|vorgeführt|unterbrochen)`,
  String.raw`(?:jest|był\p{L}*|został\p{L}*|będzie)\s+(?:\p{L}+\s+)?(?:wyświetlan|pokazywan|oglądan|obejrzan|zatrzyman|zrobion|puszczan|nagrodzon|przerwan)\p{L}*`,
  String.raw`(?:wordt|werd|is|was)\s+(?:[\p{L}-]+\s+){0,6}(?:vertoond|getoond|bekeken|gepauzeerd|gemaakt|geprojecteerd|uitgezonden|afgespeeld)`,
  String.raw`(?:был\p{L}*\s+)?(?:показыва(?:ют|ется|ли|лся)|проециру\p{L}*|просмотрен\p{L}*|транслиру\p{L}*|остановлен\p{L}*)`,
  String.raw`(?:termina|acaba|terminó|terminou|acabó|acabou)(?!\s+(?:con|com|en|em|cuando|quando)(?!\p{L}))|se\s+termine(?!\s+(?:par|avec|sur|quand))|finisce(?!\s+(?:con|in|quando))|endete?(?!\s+(?:mit|in|wenn))|kończy\s+się(?!\s+(?:gdy|kiedy|w|na))`,
].join('|'))
const LOGO_DEPOIS_2612 = /^\s+(?:fue|foi|fut|fu|wurde|war|był\p{L}*|został\p{L}*|werd|cambi(?:a|ó)|mud(?:a|ou)|change[a]?|cambi[aò]|veränderte?|zmieni\p{L}*|verander(?:t|de)|gan(?:a|ó)|ganh(?:a|ou)|gagne|vince|hizo|fez|fit|fece|machte|inspir(?:ó|ou)|llegó|chegou|(?:l|m|t)['’]a\s|a\s+(?:chang|gagn|fait|inspir)\p{L}*|был\p{L}*|изменил\p{L}*)(?!\p{L})/iu
const DE_QUE_FALA_2612 = /(?<!\p{L})(?:que|qui|quien|quem|donde|onde|où|dove|che|cui|who|that|wo|der|die|das|den|dem|welche[rsn]?|któr\p{L}*|gdzie|котор\p{L}*|где|waarin|waar)(?:\s+(?:no|não|nao|ne|non|nie|niet|nicht|не|se|si|sich|się|lo|la|le|les|o|a|er|sie|es|ele|ela|elle|il))?\s*$/iu
const RELATIVO_2612 = /(?<!\p{L})(?:que|qui|quien|quem|donde|onde|où|dove|che|cui|who|that|wo|der|die|das|den|dem|welche[rsn]?|któr\p{L}*|gdzie|котор\p{L}*|где|waarin|waar)(?!\p{L})/iu
const EMENDA_2612 = /(?<!\p{L})(?:y|e|et|und|i|en|и|and|o|ou|oder|pero|mas|mais|aber|ma)(?:\s+(?:al\s+final|no\s+final|no\s+fim|finalmente|enfin|à\s+la\s+fin|alla\s+fine|am\s+ende|na\s+końcu|luego|depois|puis|poi|dann))?\s*$/iu
/** Depois de "que", "qui" ou "która" o verbo é do personagem, e o pedido vale: "un film animé sur une fille qui est vue par tous", "un cuento animado sobre un zorro que se pierde y termina encontrando una familia". */
function obraNaHistoria2612(depois: string): boolean {
  if (LOGO_DEPOIS_2612.test(depois)) return true
  const frase = depois.slice(0, 260).split(/[.!?\n。]/u)[0] ?? ''
  for (const m of frase.matchAll(new RegExp(FOI_MOSTRADA_2612.source, 'giu'))) {
    const antes = frase.slice(0, m.index)
    if (!DE_QUE_FALA_2612.test(antes) && !(EMENDA_2612.test(antes) && RELATIVO_2612.test(antes))) return true
  }
  return false
}
/** O texto diz que a obra é animada, sem negar. `naIdeia`: a ideia da pessoa também pode contar uma história em que a obra animada é só uma coisa; no roteiro a leitura é a de sempre. */
export function pedeObraAnimada2612(texto: string | null | undefined, naIdeia = false): boolean {
  const t = String(texto ?? '')
  if (ESTILO_3D_2612 !== 'public' || !t || comGenteReal2612(t)) return false
  return PEDE_ANIMADO_2612.some(({ re, sinal, crianca, assunto }) => {
    if ((crianca && !PARA_CRIANCA_2612.test(t)) || (assunto && ASSUNTO_2612.test(t))) return false
    if (sinal && (!SINAL_DE_DESENHO_2612.test(t) || GENTE_REAL_2612.test(t))) return false
    for (const m of t.matchAll(new RegExp(re.source, 'giu'))) {
      const fim = (m.index ?? 0) + m[0].length
      const depois = t.slice(fim, fim + 60), resto = depois.split(/[.,;:!?\n،。]/u)[0] ?? '', pergunta = depois[resto.length] === '?'
      const cabeca = naCabeca2612(t, m.index ?? 0)
      if (cabeca !== 'nao' && (cabeca === 'com verbo' || (!pergunta && !EM_CENA_2612.test(resto) && !(naIdeia && obraNaHistoria2612(t.slice(fim, fim + 260))))) && !RECUSA_2612.test(depois) && !NEGA_DEPOIS_2612.test(resto)) return true
    }
    return false
  })
}
/** Gravação real pedida, ou alguém que faz, imprime ou assiste 3D: o "3D" é assunto, não estilo. */
const ASSUNTO_2612 = inteira2612([
  String.raw`live[- ]action|documentar(?:y|ies)|docuseries|(?:real|actual)\s+(?:footage|people|actors?|life|video)|(?:photo|hyper)?-?r[eé]alis(?:m\p{L}*|t\p{L}*)|реалистичн\p{L}*|photographs?|print\p{L}*|glasses|headsets?|holograms?|artists?|sculpt\p{L}*|designers?|animators?|modell?ers?|developers?|software|computers?|laptops?|tablets?|screens?|monitors?|museums?|models?|maps?|tv|movies?|cinema|scan\p{L}*`,
  String.raw`acción\s+real|documental(?:es)?|gente\s+real|personas\s+reales|fotorrealis\p{L}*|artistas?|diseñador\p{L}*|animador\p{L}*|ordenador(?:es)?|computador\p{L}*|pantallas?|impres\p{L}*|gafas|documentári\p{L}*|pessoas\s+reais|desenhista|telas?|óculos`,
  String.raw`dokumentar\p{L}*|echte\s+menschen|fotorealis\p{L}*|künstler\p{L}*|designer\p{L}*|animator\p{L}*|rechner|bildschirm\p{L}*|(?:3-?d-?)?druck\p{L}*|gedruckt\p{L}*|(?:3-?d-?)?brillen?`,
  String.raw`documentaires?|personnes\s+réelles|vraies?\s+personnes|photoréalis\p{L}*|artistes?|créat(?:eur|rice)s?|graphistes?|animat(?:eur|rice)s?|ordinateurs?|écrans?|imprim\p{L}*|lunettes|documentari\p{L}*|persone\s+reali|fotorealistic\p{L}*|schermi?o?|stampa\p{L}*|occhiali`,
  String.raw`documentaires|echte\s+mensen|kunstenaars?|ontwerpers?|scherm\p{L}*|geprint\p{L}*|bril|dokument\p{L}*|prawdziwi\s+ludzie|artyst\p{L}*|komputer\p{L}*|ekran\p{L}*|druk\p{L}*|okular\p{L}*`,
  String.raw`escult\p{L}*|bildhauer\p{L}*|sculpteu\p{L}*|scult\p{L}*|beeldhouwer\p{L}*|rzeźb\p{L}*|sanatçı\p{L}*|tasarımcı\p{L}*|bilgisayar\p{L}*|belgesel\p{L}*|yazıcı\p{L}*|seniman|layar|dokumenter|nghệ\s+sĩ|họa\s+sĩ|máy\s+tính|màn\s+hình|phim\s+tài\s+liệu`,
  String.raw`скульптор\p{L}*|комп.ютер\p{L}*|екран\p{L}*|فنان\p{L}*|مصمم\p{L}*|كمبيوتر|حاسوب|شاشة|وثائقي\p{L}*|فنکار|کمپیوٹر|اسکرین|دستاویزی|(?:कलाकार|कंप्यूटर|स्क्रीन|वृत्तचित्र|डॉक्यूमेंट्री)[\p{L}\p{M}]*`,
  String.raw`документальн\p{L}*|настоящи\p{L}*\s+люд\p{L}*|художни\p{L}*|дизайнер\p{L}*|компьютер\p{L}*|экран\p{L}*|печат\p{L}*|напечатан\p{L}*|очк\p{L}*|מחשב|אמן|מעצב\p{L}*|מסך|מודפס\p{L}*|משקפי\p{L}*|תיעודי`,
].join('|'))
const JOGADOR = String.raw`(?:players?|spieler(?:in|innen|n)?|jugador(?:a|es|as)?|jogador(?:a|es|as)?|joueu(?:r|se)s?|giocator[ei]|giocatric[ei]|spelers?|gracz(?:e|y|a)?|игрок\p{L}*)`
const JOGADOR_DO_JOGO = inteira2612(String.raw`(?:roblox|minecraft)[- ]${JOGADOR}|${JOGADOR}\s+(?:(?:de|do|di|van|von|w|в)\s+)?(?:roblox|minecraft)`)
/** Só o que existe dentro do jogo. "Skin" não prova: gente de verdade compra skin. */
const DENTRO_DO_JOGO = inteira2612(String.raw`noobs?|bacon[- ]hair|obby|respawn\p{L}*|spawn\p{L}*|npcs?|lobby`)
const VIDA_REAL = inteira2612([
  String.raw`mom|mum|mother|dad|father|parents|(?:my|his|her|our|their|your|the|a)\s+son|daughter|brother|sister|school|classroom|bedroom|desk|keyboard|webcam|credit\s+card|police|buys?|bought|paid|pays|streamers?|youtubers?`,
  String.raw`mutter|vater|eltern|sohn|tochter|bruder|schwester|schule|\p{L}*zimmer|schreibtisch|tastatur|kreditkarte|kauf\p{L}*|gekauft|bezahl\p{L}*|polizei`,
  String.raw`madre|padres?|hij[oa]s?|herman[oa]s?|escuela|colegio|dormitorio|habitación|escritorio|teclado|tarjeta|compr\p{L}*|pag(?:a|ó|ar|ou)|policía|mãe|pais?|filh[oa]s?|irm(?:ão|ã)s?|escola|quarto|cartão|polícia`,
  String.raw`mère|père|parents|fils|fille|frère|sœur|soeur|école|chambre|clavier|carte\s+(?:bancaire|de\s+crédit)|ach[eè]t\p{L}*|pa(?:ie|ye)\p{L}*|figli[oa]|fratello|sorella|genitori|scuola|camera\s+da\s+letto|cameretta|scrivania|tastiera|carta\s+di\s+credito|acquist\p{L}*|polizia`,
  String.raw`moeder|vader|ouders|zoon|dochter|broer|zus|school|slaapkamer|bureau|toetsenbord|creditcard|koopt?|kocht|betaal\p{L}*|politie|mam[aąęy]|tat[aąęy]|syn\p{L}*|córk\p{L}*|brat|siostr\p{L}*|szko[lł]\p{L}*|pok[oó]j\p{L}*|kart\p{L}*|kup(?:uje|ił|iła|ić)|policj\p{L}*`,
  String.raw`мам\p{L}*|пап\p{L}*|сын\p{L}*|доч\p{L}*|брат\p{L}*|сестр\p{L}*|школ\p{L}*|комнат\p{L}*|карт\p{L}*|покупа\p{L}*|купил\p{L}*|полици\p{L}*`,
].join('|'))
/** O personagem é o boneco de dentro do jogo: jogador de Roblox ou Minecraft, com sinal do jogo e sem sinal de vida real. */
export const jogadorDentroDoJogo2612 = (texto: string | null | undefined): boolean => {
  const t = String(texto ?? '')
  return ESTILO_3D_2612 === 'public' && JOGADOR_DO_JOGO.test(t) && DENTRO_DO_JOGO.test(t) && !VIDA_REAL.test(t) && !ASSUNTO_2612.test(t)
}
// ═══ JOGO-DE-BLOCOS-2712 — reconhecer o pedido pela frase ═══
// A lista do começo do arquivo só conhece "Roblox" colado a uma palavra dela: "Make a Roblox horror story", "Ein Roblox-Charakter", "Boneco do Roblox" e "A noob and a pro race through an obby" nasciam com
// gente real. Aqui vale o LUGAR que o jogo ocupa na frase, e não a palavra ao lado:
//   dentro — o jogo diz de quem ou de que mundo é a história ("a Roblox fox digs", "boneco do Roblox", "una historia de Roblox"): decide sozinho;
//   duvida — pode ser o jogo ou alguém de fora ("a Roblox tycoon", "in Minecraft", "a Roblox player"): só com uma coisa de dentro do jogo (noob, avatar, lava, um bicho na mesma oração) e sem vida real nem
//            notícia. "Make a video" e "a story about" dizem que há um filme, nunca onde ele se passa;
//   fora   — é a empresa, o produto, a conta, o que alguém joga, compra ou veste ("plays Roblox", "the Roblox company", "their Roblox guild"): nunca.
// Na dúvida nada muda. Só decide o ESTILO: não entra na lista que limpa o texto da cena (sceneStyle).
export type ModoJogoDeBlocos2712 = 'off' | 'public'
/** 'off' = só a lista e o jogador de antes, byte a byte. */
export const JOGO_DE_BLOCOS_2712: ModoJogoDeBlocos2712 = 'public'
export const JOGO_2712 = (() => {
  const J = String.raw`(?:roblox|minecraft|роблокс|майнкрафт|روبلوكس|ماينكرافت|र[ोॉ]ब्?लॉ?क्स|माइन्?क्राफ़?्ट|רובלוקס|מיינקראפט)`
  const so = (alt: string): RegExp => new RegExp(`^(?:${alt})$`, 'iu'), solta = (alt: string): RegExp => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${alt})(?![\\p{L}\\p{M}\\p{N}])`, 'iu') // \p{M}: em hindi o nome do jogo tem "bloco" dentro
  const EH_JOGO = so(`${J}(?:a|ie|em|u|е|а|у|ом|['’]\\p{L}{1,3})?|minecrafcie`), COMPOSTO = new RegExp(`^${J}[-–](.+)$`, 'iu'), JA_DIZ_EM = /['’][td][ae]$|(?:ie|cie)$/iu
  // ── palavras fechadas: onde a frase nominal acaba, quem apresenta, quem nega ──
  const VERBO_AUX = String.raw`is|are|was|were|has|have|had|can|cannot|could|will|would|must|does|did|never|always|just|finally|está|es|era|fue|tiene|foi|tem|ist|war|hat|est|était|a|è|ha|jest|ma|был\p{L}?`, AUX = so(VERBO_AUX)
  const LIGA_2712 = so(String.raw`a|an|the|and|or|but|of|for|from|to|in|on|at|by|with|without|about|into|inside|under|over|after|before|while|when|where|who|that|which|as|than|like|so|not|no|this|these|it|its|he|she|they|we|you|i|him|her|them|his|their|my|your|our|then|every|too|very|only|if|until|because|el|la|los|las|lo|un|una|y|o|u|de|del|en|con|sin|por|para|sobre|que|se|su|al|son|os|as|um|uma|e|ou|do|da|dos|das|no|na|em|num|numa|com|sem|pelo|pela|seu|sua|le|les|du|des|et|dans|avec|sans|sur|qui|une|sa|il|gli|i|di|della|nel|nella|che|per|der|die|das|den|dem|ein|eine|einen|einem|einer|und|oder|im|am|mit|ohne|von|vom|zum|zur|für|über|auf|aus|nach|het|een|en|van|voor|met|op|w|we|z|ze|do|dla|и|в|на|с|о|для|из|про|у|по|bir|ve|ile|için|tentang|yang|dan|في|من|عن|على|و|مع|का|की|के|में|से|पर|और|${VERBO_AUX}`)
  const UM = so(String.raw`a|an|the|this|that|my|your|his|her|our|their|one|two|three|four|five|some|another|un|una|uno|unos|unas|mi|tu|su|este|esta|ese|esa|um|uma|meu|minha|seu|sua|esse|essa|dois|duas|une|mon|ma|sa|ce|cet|cette|deux|ein|eine|einen|einem|einer|der|die|das|den|dem|dieser|diese|dieses|mein|meine|zwei|drei|il|lo|questo|questa|due|een|het|deze|dit|twee|ten|ta|bir|bu`)
  const INDEFINIDO = so(String.raw`a|an|one|un|una|uno|um|uma|une|ein|eine|einen|einem|een|bir`), DEFINIDO = so(String.raw`the|la|as|las|l|die|der|das|il|lo|de|het`), DELE = so(String.raw`his|her|their|whose|cuy[oa]s?|cuj[oa]s?|dont|deren|dessen|wiens|któr(?:ego|ej)|чь[ёеяи]|seus?|suas?|sus?|son|sa|ses|sein\p{L}{0,2}|ihr\p{L}{0,2}|loro`)
  const NEGA = so(String.raw`not|never|without|sem|sin|não|nao|ohne|kein\p{L}*|nicht|sans|pas|senza|non|geen|zonder|nie|bez|не|без|ليس|بدون|नहीं`)
  const DE = so(String.raw`de|del|do|da|di|du|von|vom|aus|van|uit|z|ze|из|of|from|dari|من`), DEPOIS_DE = so('का|की|के'), EM = so(String.raw`in|into|en|em|no|na|nos|dans|im|nel|w|we|в|di|في`), DEPOIS_EM = so('में'), LUGAR = so(String.raw`in|into|on|at|through|across|under|en|em|num|numa|no|na|dans|sur|im|auf|nel|nella|su|w|в|на|di`)
  /** "A video about how Roblox makes money": daqui para trás é o pedido, e não o assunto. */
  const SOBRE = so(String.raw`about|sobre|acerca|über|sur|про|об|tentang|عن|hakkında`)
  const DENTRO = so(String.raw`inside|dentro|innerhalb|intérieur|wewnątrz|внутри|içinde|داخل|अंदर`), ARTIGO = so(String.raw`the|el|la|o|a|le|il|der|dem|den|het`), QUALIFICA = so(String.raw`like|inspired|themed|animated|artig\p{L}*|achtig\p{L}*`)
  const ESTILO = so(String.raw`styles?|styled|estilo|stile?|styl\p{L}?|стил[ье]|graphics|aesthetic|gráficos|tarzı\p{L}*|أسلوب|शैली`)
  const PASSA = so(String.raw`set|happens?|ambientad[oa]s?|ambientat[oa]|situad[oa]s?|spielt|pasa|passa|passe|svolge|происходит|speelt`)
  /** "Im Minecraft-Wald": um lugar do mundo dele. */
  const NATUREZA = so(String.raw`wald\p{L}{0,2}|dorf\p{L}{0,2}|höhle\p{L}?|berge?n?|insel\p{L}?|wüste|meer|burg|schloss|tempel|mine\p{L}?|bos|dorp|grot|forest|village|cave|mountain|island|desert|ocean|castle|temple|mine`)
  /** Quem foi parar lá dentro: "trapped in Minecraft", "acorda no Roblox". */
  const PRESO = so(String.raw`trapped|sucked|transported|teleported|pulled|stranded|reborn|reincarnated|imprisoned|atrapad[oa]s?|absorbid[oa]s?|transportad[oa]s?|teletransportad[oa]s?|teleportad[oa]s?|pres[oa]s?|sugad[oa]s?|despierta|despertó|acorda|acordou|gefangen|teleportiert|gesogen|erwacht|coincée?s?|piégée?s?|prisonni(?:er|ère)s?|aspirée?s?|téléportée?s?|réveille|intrappolat[oaie]|risucchiat[oaie]|teletrasportat[oaie]|sveglia|uwięzion\p{L}{1,2}|застря\p{L}{1,3}|просыпается`)
  const EXPLORA = so(String.raw`explor\p{L}+|enters?|entering|entered|roams?|roaming|wanders?|wandering|entra\p{L}{0,2}|erkund\p{L}+|betritt`)
  const TUDO = so(String.raw`all|everything|todo|tudo|tout|tutto|alles|всё|все|wszystko|semua`)
  const ONDE = so('where|donde|onde|où|wo|dove|gdzie|где|waar')
  const PARECE = so(String.raw`looks?|looking|resembl\p{L}*|be|make|use|using|any|more|parecer|parezca|parece|usar|use|aussehen|wirken|ressembler|sembrare|essere|exactly|just|really`)
  const COMPARA = so(String.raw`like|como|wie|comme|come|jak|как|gibi|seperti`)
  const ROTULO = /(?<!\p{L})(?:styles?|estilo|stile?|styl|стиль|look|visuals?|visuel|setting|world|universe|mundo|monde|mondo|welt|cenário|escenario|tarz|gaya)$/iu
  const DE_ALGUEM = so(String.raw`my|our|your|his|her|their|mi|mis|tu|su|meu|minha|seu|sua|mon|ma|son|sa|ton|ta|mein\p{L}{0,2}|dein\p{L}{0,2}|sein\p{L}{0,2}|ihr\p{L}{0,2}|mio|mia|suo|sua|mijn|zijn|haar`)
  // ── quem se vê e o que se conta ──
  const BONECO = String.raw`דמויות|ludzik\p{L}{0,3}|characters?|avatar(?:s|es|e|i|en|lar\p{L}*)?|awatar\p{L}*|noobs?|npcs?|steve|стив\p{L}{0,2}|ستيف|स्टीव|golems?|hero(?:es)?|heroines?|figures?|villagers?|animals?|pets?|dogs?|cats?|puppy|kitten|fox|foxes|wolf|wolves|bears?|rabbits?|bunny|horses?|cows?|pigs?|sheep|chickens?|ducks?|bees?|birds?|parrots?|frogs?|fish|sharks?|spiders?|dinosaurs?|dragons?|ghosts?|monsters?|robots?|zombies?|skeletons?|vampires?|witch(?:es)?|wizards?|aliens?|demons?|creepers?|enderm[ae]n|knights?|princes?|princess(?:es)?|pirates?|ninjas?|cowboys?|astronauts?|miners?|personajes?|muñec[oa]s?|personage(?:m|ns)|personages?|personnages?|personagg[io]{1,2}|bonec[oa]s?|figur(?:en|a|as)?|figuur|(?:block)?charakter[es]?|aldean[oa]s?|aldeão|aldeões|aldeã|villageois|dragón|dragão|drachen?|draghi?|zumbis?|robô|postać|postaci\p{L}*|персонаж\p{L}*|дракон\p{L}*|caballer[oa]s?|cavaleir[oa]s?|chevaliers?|ritter|cavalier[ei]|rycerz\p{L}*|рыцар\p{L}*|şövalye\p{L}*|pirat[aei]s?|piraten?|korsan\p{L}*|пират\p{L}*|brux[oa]s?|bruj[oa]s?|hexen?|sorcière|strega|karakter\p{L}*|köylü\p{L}*|tokoh|naga|аватар\p{L}*|شخصية|شخصيات|किरदार|पात्र|अवतार|ड्रैगन|דמות|нуб\p{L}{0,2}`
  const GENTE = String.raw`people|boys?|girls?|guys?|m[ae]n|wom[ae]n|kings?|queens?|guards?|soldiers?|detectives?|thie(?:f|ves)|bakers?|chefs?|farmers?|fisherm[ae]n|clowns?|niñ[oa]s?|chic[oa]s?|menin[oa]s?|garot[oa]s?|junge|mädchen|garçon|ragazz[oa]|chłop\p{L}*|dziewczyn\p{L}*|мальчик\p{L}*|девочк\p{L}*|bacon`
  /** "Dos amigos en Roblox escapan" estão lá dentro; "a Roblox friend" é gente da internet. */
  const AMIGO = String.raw`friends?|crew|amig[oa]s?|amis?|amies?|freunde?|amici|vrienden|przyjaciele|друзья`
  const MUNDO_2712 = String.raw`worlds?|universe|mundo|universo|monde|mondo|welt|wereld|świ(?:at|ecie|ata)|мир(?:е|а|у)?|dünyası\p{L}*|dunia|عالم|दुनिया|עולם`
  const CONTO = String.raw`stor(?:y|ies)|tales?|adventures?|horror|animations?|cartoons?|skits?|roleplays?|histori[ae]s?|histórias?|histoires?|stori[ae]|geschichten?|abenteuer|verhaal|cuentos?|contos?|contes?|aventuras?|aventures?|animaci(?:ón|ones)|animaç(?:ão|ões)|animazione|dibujos?|desenhos?|opowieś\p{L}*|bajk\p{L}|истори[яию]|сказк\p{L}|мультфильм\p{L}*|мультик\p{L}*|cerita|hik[aâ]ye\p{L}{0,4}|قصة|कहानी|סיפור`
  const FILME = String.raw`v[ií]d[eé]os?|clips?|reels?|shorts?|films?|filmes?|filmpje|movies?|pel[ií]culas?|corto|cortometrajes?|curta|courts?|m[eé]trages?|court-m[eé]trages?|cortometragg[io]{1,2}|kurzfilm\p{L}*|episod(?:e|es|io|ios)|epis[oó]dios?|series?|wideo|filmik\p{L}{0,2}|filmi\p{L}{0,2}|фильм\p{L}{0,2}|короткометражк\p{L}|видео|ролик|scenes?|szenen?|scènes?|escenas?|scen[ae]|сцен\p{L}|adegan|فيديو|فيلم|مشهد|वीडियो|फ़?फिल्म|दृश्य|סרטון`
  /** Bicho e ser de fantasia, nas línguas do menu: só como segundo sinal. */
  const BICHO = String.raw`super-?h[eé]ro\p{L}{0,4}|h[ée]roes?|her[óo][ií]\p{L}{0,3}|held(?:en|in)?|animales|animais|animaux|animali|tiere?n?|zwierz\p{L}+|животн\p{L}+|hewan|kot(?:ek|a|em)?|pies|psa|ayam|wardens?|squids?|octopus(?:es)?|penguins?|goats?|turtles?|tortoises?|whales?|dolphins?|owls?|eagles?|bats?|mouse|mice|snakes?|crocodiles?|lions?|tigers?|elephants?|monkeys?|pandas?|koalas?|deer|squirrels?|hedgehogs?|snails?|crabs?|ants?|butterfl(?:y|ies)|llamas?|camels?|donkeys?|slimes?|trolls?|ogres?|goblins?|elf|elves|dwarf|dwarves|unicorns?|mermaids?|fair(?:y|ies)|calamar(?:es)?|ping[üu]inos?|pinguins?|pinguim|cabras?|tortugas?|tartarugas?|ballenas?|baleias?|b[úu]hos?|corujas?|serpientes?|cobras?|leones|león|leão|leões|tigres?|elefant[ei]s?|monos?|macacos?|ardillas?|esquilos?|caracol(?:es|óis)?|duendes?|sirenas?|sereias?|unicórnios?|unicornios?|ziegen?|pinguine?|tintenfische?|schildkröten?|eulen?|schlangen?|löwen?|affen?|eichhörnchen|einhörner|einhorn|feen?|drachen\p{L}*|calmars?|pingouins?|manchots?|chèvres?|tortues?|hiboux?|serpents?|singes?|écureuils?|licornes?|fées?|lutins?|calamar[oi]|pinguin[oi]|capr[ae]|gufi|gufo|serpent[ei]|scimmi[ae]|scoiattol[oi]|unicorn[oi]|foll?ett[oi]|ajolotes?|axolot\p{L}{1,3}|zombi\p{L}{0,2}|zumbi\p{L}?|зомби|esqueletos?|skelett\p{L}*|squelettes?|scheletr[oi]|szkielet\p{L}*|скелет\p{L}*|iskelet\p{L}*|skelet\p{L}*|roboter\p{L}*|robôs?|робот\p{L}*|perr[oa]s?|cachorr[oa]s?|cães|cão|hund\p{L}*|chiens?|собак\p{L}*|köpe[kğ]\p{L}*|hond\p{L}*|anjing|gat[oa]s?|katze\p{L}*|gatt[oi]|котён\p{L}*|кот\p{L}?|kedi\p{L}*|kucing|cerd[oa]s?|porc[oa]s?|schwein\p{L}*|cochons?|maial[ei]|świni\p{L}*|свинь\p{L}*|domuz\p{L}*|varken\p{L}*|vacas?|kühe?|kuh|vaches?|mucc[ah]e?|krow\p{L}*|коров\p{L}*|ovejas?|ovelhas?|schaf\p{L}*|moutons?|pecor[ae]|ow(?:ca|ce|cy)|овц\p{L}*|koyun\p{L}*|schaap|zorr[oa]s?|raposas?|fuchs|renards?|volp[ei]|tilki\p{L}*|лис\p{L}{1,2}|lob[oa]s?|loups?|lup[oi]|wilk\p{L}*|волк\p{L}*|galinhas?|gallinas?|poules?|hühner|araña\p{L}?|aranhas?|spinnen?|araignées?|ragn[oi]|fantasmas?|geister?|fantômes?|hantu|призрак\p{L}*|hayalet\p{L}*|monstr[oue]\p{L}{0,2}|mostr[oi]|potw[óo]r\p{L}*|монстр\p{L}*|canavar\p{L}*`
  const PODE_SER_GENTE = so(String.raw`super-?h[eé]ro\p{L}{0,4}|h[ée]roes?|her[óo][ií]\p{L}{0,3}|held(?:en|in)?|animales|animais|animaux|animali|tiere?n?|wardens?|hero(?:es)?|heroines?|figures?|characters?|miners?|astronauts?|cowboys?|princess(?:es)?|princes?|pets?|dogs?|cats?|animals?|figur(?:en|a|as)?|personajes?|personage(?:m|ns)|personnages?|tokoh|karakter\p{L}*`), E_GENTE = so(GENTE)
  const E_SER = so(`${BONECO}|${GENTE}`), E_BICHO = so(BICHO), E_ALI = so(`${BONECO}|${GENTE}|${AMIGO}|${BICHO}`), E_MUNDO = so(MUNDO_2712), E_CONTO = so(CONTO), E_FILME = so(FILME)
  /** Encostado no jogo, tira o pedido: a empresa, a conta, quem faz, o que se compra, se veste ou se come. */
  const FORA = so(String.raw`users?|fans?|streamers?|youtubers?|developers?|designers?|creators?|founders?|parents?|kids?|company|corporation|giant|platform|studios?|stocks?|shares?|ceo|headquarters|offices?|stores?|games?|gameplay|accounts?|servers?|updates?|settings?|gift|cards?|party|birthday|wedding|cake|costumes?|pyjamas?|pajamas?|pijamas?|backpacks?|mochilas?|socks?|sweaters?|jackets?|caps?|bedsheets?|blankets?|pillows?|lunchbox(?:es)?|plush(?:ies)?|shirts?|hoodies?|hats?|toys?|sets?|actors?|logo|song|room|masks?|conference|contest|tournament|event|case|addict\p{L}*|obsess\p{L}*|guild|clan|group|recipe|channel|podcast|merch|merchandise|marketplace|kits?|items?|scams?|scammers?|forum|habits?|lessons?|class(?:es|room)?|camps?|clubs?|museum|exhibition|campamento|acampamento|workshops?|seminars?|meetups?|conventions?|reviews?|rese[ñn]as?|resenhas?|recension[ei]|rezension\p{L}*|критик\p{L}*|spiele?n?|turnier\p{L}*|torneo|torneio|tournoi|süchtig\p{L}*|verslaafd\p{L}*|entwickler\p{L}*|gründer\p{L}*|erfinder\p{L}*|firma|aktien?|konto|juegos?|jogos?|empresa|acciones|ações|criador\p{L}*|creador\p{L}*|fundador\p{L}*|jeux?|entreprise|créateur\p{L}*|fondateur\p{L}*|gioc[oh]i?|azienda|spel|gr[aęy]|firm\p{L}|игр\p{L}{1,2}|компани\p{L}*|oyun\p{L}*|şirket\p{L}*|saham|شركة|لعبة|कंपनी|गेम|tort\p{L}{0,2}|ciasto|urodzin\p{L}*|pastel|bolo|torta|gâteau|kuchen|geburtstag\p{L}*|taart|cumplea\p{L}*|anivers[áa]rio|anniversaire|compleanno|fiesta|festa|fête|doğum|pasta|торт\p{L}*|kue|كعكة|केक`)
  const JOGADOR_2712 = so(String.raw`players?|gamers?|jugador\p{L}*|jogador\p{L}*|joueu\p{L}*|giocator\p{L}*|spieler\p{L}*|speler\p{L}*|gracz\p{L}*|игрок\p{L}*|oyuncu\p{L}*|لاعب|खिलाड़ी`), PARTIDA = so(String.raw`game|server|map|lobby|jogo|juego|jeu|spiel|gioco|spel|servidor|mapa|oyun\p{L}*`)
  // ── sinais do texto inteiro ──
  const CUBICO = solta(String.raw`blocky|cube-?\s?(?:headed|people|character|man|cat|dog|hero)|pixel-?cube|cubic|cúbic[oa]s?|cubic[oa]|cubiques?|kubisch\p{L}*|würfel\p{L}*|block(?:figur|charakter|männchen|kopf|mensch)\p{L}*|blokkerig\p{L}*|kostk\p{L}*(?:-\p{L}+)?|kanciast\p{L}*|кубическ\p{L}*|блочн\p{L}*|küp\p{L}*|kotak-kotak|مكعب\p{L}*|ब्लॉक`)
  const VE_BONECO = solta(`${BONECO}|${BICHO}|bacon[- ]hairs?|obb(?:y|ies)|nether|redstone|biomes?|spawn|lobby|зомби|крипер\\p{L}*`), SO_DO_JOGO = solta(String.raw`bed\s?wars|sky\s?(?:wars|block)|brookhaven|blox\s+fruits|strider|wither|the\s+warden|allays?|ghasts?|piglins?|ocelots?|steve|стив\p{L}{0,2}|creepers?|zombies?|skeletons?|villagers?|golems?|avatar(?:s|es|e|i|en|lar\p{L}*)?|noobs?|bacon[- ]hairs?|obb(?:y|ies)|nether|redstone|biomes?|spawn|lobby|npcs?|зомби|крипер\p{L}*`)
  const PEDE = solta(String.raw`make|create|generate|crea|crear|cree|haz|hazme|quiero|crie|criar|cria|fa[çz]|fa[çc]a|quero|gere|crée|fais|erstelle|mach|zeig|fammi|maak|stwórz|zrób|создай|сделай|хочу|buat|bikin|yap|istiyorum|أنشئ|اصنع|اعمل|बनाओ|צור`)
  const PEDE_FILME = solta(`${FILME}|${CONTO}|script|guion|guión|roteiro|drehbuch|scénario|sceneggiatura|scenariusz|сценарий|senaryo|naskah|cinematic|trailer|pov|scene|scène|szene|scena|escena|cena|сцена|sahne|adegan|مشهد|दृश्य`)
  const REAL = /live[- ]action|photo-?\s?real\p{L}*|foto-?r{1,2}eal\p{L}*|(?<!\p{L})real\s+(?:people|kids|children|actors?|footage)|gente\s+real|personas\s+reales|pessoas\s+reais|echte\s+menschen|vraies?\s+(?:personnes|gens)|persone\s+(?:reali|vere)|documentar\p{L}*|documental\p{L}*|documentário|dokumentar\p{L}*|documentaire/iu
  /** O estilo realista foi dito como estilo ("Style: cinematic, realistic", "estilo realista"). "Realistic lighting" não é isso. */
  const ESTILO_REAL = /(?<!\p{L})(?:styles?|estilo|stile?|styl|стиль|look|visuals?)(?:\s+(?:visuel|visual|visivo|wizualny))?\s*(?:[:=]\s*(?![^.!?\n]{0,60}(?:roblox|minecraft|blocky|lego))[^.!?\n]{0,40}?|\s)(?<!\p{L})(?:hyper|ultra|super|hiper)?[- ]?(?:r[eé]alis[tm]\p{L}*|realíst\p{L}*|реалист\p{L}*)(?=\s*(?:[.,;:!?)\n]|$)|\s+(?:and|y|e|et|und|film|video|movie|footage)(?!\p{L}))|(?<!\p{L})(?:realisti\p{L}*|réaliste|realista|realístico)\s+(?:visual\s+)?(?:style|look|stil)(?!\p{L})/iu
  /** Gente, lugar e dinheiro de verdade: não derrubam "a Roblox fox", só o que ficou em dúvida. */
  const DE_VERDADE = solta(String.raw`real|reales|reais|reale|reali|echte?[nrsm]?|vraie?s?|ver[oaie]|prawdziw\p{L}*|настоящ\p{L}*|реальн\p{L}*|gerçek\p{L}*|nyata|asli|حقيقي\p{L}*|असली|grand(?:ma|pa|mother|father|parents?|kids?|son|daughter)s?|abuel[oa]s?|avós?|avôs?|nonn[oaie]|oma|opa|babci\p{L}*|dziad\p{L}*|бабушк\p{L}*|дедушк\p{L}*|büyükanne\p{L}*|dede\p{L}*|nenek|kakek|rodzic\p{L}*|родител\p{L}*|genitor[ei]|ouders?|ebeveyn\p{L}*|orang\s+tua|money|dinero|dinheiro|geld|argent|soldi|denaro|pieniądz\p{L}*|wydatk\p{L}*|деньг\p{L}*|денег|uang|पैसे|المال`)
  /** O que só acontece com a conta de alguém: "a girl whose Roblox avatar got banned". */
  const CONTA_PERDIDA = solta(String.raw`banned|banead[oa]s?|banid[oa]s?|gebannt|gesperrt|banni(?:e|s|es)?|bannat[oa]|hacked|hackead[oa]s?|gehackt|pirat(?:é|ée|és|ées)|hackerat[oa]|забанил\p{L}*|взломал\p{L}*`)
  const NOTICIA = solta(String.raw`news|noticias?|notícias?|nachricht\p{L}*|notizi[ae]|новост\p{L}*|haber\p{L}*|berita|خبر|أخبار|समाचार|report|reports|study|investors?|percent|per\s+cent|dollars?|euros?|d[óo]lares|reais|users|usu[áa]rios`), NUMERO = /\d\s*%|[$€£]\s*\d/u
  /** Coisa que existe dentro do jogo: "a Roblox player falls into the lava", "a dragon in Minecraft and its village of blocks". */
  /** "Make everything out of cubes, like the game": o visual pedido com todas as letras. */
  const PEDE_O_VISUAL = solta(String.raw`(?:everything|everyone|todo|tudo|tout|tutto|alles)\s+(?:is\s+|looks?\s+)?(?:made\s+)?(?:out\s+of|of|like|de|hecho\s+de|feito\s+de|fait\s+de|fatto\s+di|aus)\s+(?:\p{L}+\s+)?(?:cubes|blocks|bricks|cubos|bloques|blocos|cubes|blocs|cubi|blocchi|würfeln|blöcken)|look(?:s|ing)?\s+(?:just\s+)?like\s+(?:in\s+)?the\s+game`)
  /** Num título o jogo já é o cenário: basta uma coisa dele, ou alguém. */
  const DO_TITULO = solta(String.raw`blocks?|blocky|cubes?|diamonds?|emeralds?|blocos?|bloques?|blocs?|blocco|blocchi|cubos?|cubi|diamantes?|diamanti?|esmeraldas?|blöcke|würfel|diamant\p{L}{0,2}|bloków|bloki|diament\p{L}{0,2}|блок\p{L}{0,2}|алмаз\p{L}{0,2}`)
  const OBBY = solta(String.raw`obb(?:y|ies)|обби`), BACON = solta(String.raw`bacon[- ]hairs?`), ROBUX = solta(String.raw`robux|робукс\p{L}{0,3}|روبوكس`)
  const UM_BONECO = /(?<!\p{L})(?:a|an|the|this|my|one|un|una|el|la|este|mi|um|uma|o|esse|meu|le|une|ce|mon|il|lo|mio|tuo|ein|eine|der|die|dieser|diese|mein|een|de|ten|ta)\s+(?:[\p{L}-]+\s+){0,2}(?:avatar|character|player|noob|personaje|personagem|personnage|personaggio|charakter|figur|jugador|jogador|joueur|giocatore|spieler|speler|gracz)(?!\p{L})|(?<!\p{L})(?:персонаж|شخصية|किरदार|דמות)(?!\p{L})/iu
  const DE_BLOCOS = /(?<!\p{L})(?:bonec[oa]s?|muñec[oa]s?|figur(?:en|a|as)?|personnages?|personagg[io]{1,2}|postaci\p{L}*|персонаж\p{L}*)\s+(?:de|em|en|a|aus|z|из)\s+(?:blocos|bloques|blocs|blocchi|blöcken|klocków|блоков|кубиков)(?!\p{L})/iu
  /** Línguas sem espaço entre as palavras. */
  const SEM_ESPACO = /(?:ロブロックス|マインクラフト|マイクラ|로블록스|마인크래프트|我的世界|罗布乐思)(?:の|的|\s)?(?:キャラ|人物|角色|主人公|世界|物語|アニメ|캐릭터|세계|이야기|애니|故事|动画|動畫|小人)/u
  /** Alguém lê, vê ou joga: a história do jogo é uma coisa da cena, não o pedido ("A girl reads a Roblox story"). */
  const VE_OU_LE = so(String.raw`reads?|reading|watch(?:es|ing|ed)?|sees?|seeing|listens?|listening|hears?|plays?|playing|shows?|showing|lee|lees|leyendo|ve|ven|viendo|mira|mirando|juega|jugando|lê|leem|lendo|vê|veem|vendo|assiste\p{L}{0,2}|assistindo|joga|jogando|lit|lisent|lisant|regarde\p{L}{0,3}|joue|liest|lesend|sieht|schaut|spielt|legge|leggendo|guarda|guardando|gioca|leest|kijkt|speelt|czyta\p{L}*|ogląda\p{L}*|gra|читает|смотрит|играет|okuyor|izliyor|oynuyor`)
  /** Sem o nome do jogo, nem uma coisa que só existe nele, a regra nem roda. */
  const CITA = new RegExp(`${J}|minecrafcie|ماين\\s+كرافت|obb(?:y|ies)|обби|bacon[- ]hair|robux|робукс|روبوكس|enderm[ae]n|herobrine|ender\\s+dragon|${SEM_ESPACO.source}|${DE_BLOCOS.source}`, 'iu')
  const NA_CONTA = so(String.raw`logs?|logged|logging|login|signs?|signed|signing|disconnect\p{L}*|reconnect\p{L}*|(?:des|re)?conect\p{L}+|cierra|cerró|loga|logou|logando|deslog\p{L}+|(?:ein|aus)?loggt\p{L}{0,2}|(?:ein|aus)geloggt|(?:dé|re)?connecte\p{L}*|(?:dis)?conne(?:tte|sso|ssa)|залогин\p{L}+|разлогин\p{L}+`)
  const QUEM_JOGA = so(String.raw`streamers?|you-?tubers?|tik-?tokers?|gamers?|influencers?|speedrunners?|esports?|стример\p{L}*|блогер\p{L}*|ютубер\p{L}*`)
  /** Faz a imagem dele: "a kid drawing a Minecraft creeper", "a mosaic of a Roblox avatar", "dressed as Minecraft Steve". */
  const FAZ_IMAGEM = so(String.raw`tej\p{L}+|cose|cosió|coser|bord(?:a|ó|ou|ar)|costur\p{L}+|croch\p{L}*|strickt\p{L}{0,2}|näht\p{L}{0,2}|tricot\p{L}+|brod\p{L}+|cuc[ei]\p{L}{0,2}|вяж\p{L}+|связа\p{L}+|draws?|drew|drawing|paints?|painted|painting|sketch\p{L}*|sculpts?|sculpted|sculpting|carv\p{L}+|knits?|knitting|knitted|crochet\p{L}*|sews?|sewing|dibuja\p{L}*|pinta\p{L}*|desenh\p{L}+|esculp\p{L}+|malt|zeichnet|dessin\p{L}+|peint|disegn\p{L}+|dipin\p{L}+|рису\p{L}+`)
  const IMAGEM = so(String.raw`mosaics?|statues?|sculptures?|drawings?|paintings?|murals?|posters?|tattoos?|pictures?|photos?|portraits?|figurines?|dolls?|mosaicos?|estatuas?|estátuas?|esculturas?|dibujos?|desenhos?|cuadros?|quadros?|tatuajes?|tatuagens|tatuagem|fotos?|zeichnung|gemälde|skulptur|dessins?|tableaux?|disegn[oi]|statua|quadr[oi]|cosplay\p{L}*`), VESTIDO = so(String.raw`wears?|wearing|wore|veste|vestindo|viste|lleva|llevaba|trägt|trug|porte|portait|indossa|indossava|dressed|dress|dressing|disfrazad[oa]s?|vestid[oa]s?|fantasiad[oa]s?|verkleidet|déguisée?s?|vestit[oaie]|travestit[oaie]|cosplay\p{L}*|cosplayers?`)
  const DA_EMPRESA = so(String.raw`history|origins?|orígenes|origens|origem|future|futuro|success|sucesso|éxito|rise|fall|evolution|evolución|evolução|popularity|economy|business|creation|creación|criação|création|creazione|entstehung|erfolg|zukunft|succès|successo`)
  /** "no characters", "sem personagens": pedir sem boneco não é um sinal de boneco. */
  const SEM_BONECO = new RegExp(`(?<!\\p{L})(?:no|without|without\\s+any|sem|sin|ohne|keine|sans|senza|без)\\s+(?:\\p{L}+\\s+)?(?:${BONECO}|${BICHO})(?!\\p{L})`, 'giu')
  /** Compra, vende, paga: o jogo é mercadoria ("a store that sells Minecraft kits", "vendendo itens no Roblox"). */
  const NEGOCIO = so(String.raw`sells?|selling|sold|buys?|buying|bought|pays?|paying|paid|spends?|spending|spent|orders?|vende[mnrs]?|vendendo|vendiendo|compra[mnrs]?|comprando|gasta[mnrs]?|gastando|verkauf\p{L}*|kauf\p{L}*|bezahl\p{L}*|vend(?:re|ent)|achet\p{L}*|vendere|vendono|comprare|verko\p{L}*|koop\p{L}*|sprzeda\p{L}*|kup(?:uje|ić|ują)|продаё?т|продаж\p{L}*|покупа\p{L}*|sat(?:ıyor|ış|an)\p{L}*|menjual|membeli`)
  const ehHistoria = (x: string): boolean => /^(?:histori|histór|histoire|stor[iy]|geschicht|истори|قصة|opowieś)/iu.test(x)

  /** Texto em português: nele, "no Roblox" quer dizer dentro do Roblox. */
  const EM_PORTUGUES = /(?<!\p{L})(?:meus?|minhas?|um|uma|não|você|ele|ela|pel[oa]|até|são|enquanto|também|del[ea]|numa|história)(?=\s+\p{L})/iu
  const ADJETIVO = so(String.raw`big|small|little|tiny|giant|huge|lost|young|old|brave|scary|spooky|creepy|funny|epic|haunted|magic|magical|evil|dark|cute|sad|happy|lonely|angry|crazy|secret|hidden|abandoned|cursed|dangerous|mysterious|golden|red|blue|green|black|white|pink|purple|yellow|short|long|new|mini|bedtime|survival|animated|blocky|3d|ender|farm|village|castle|city|cave|forest|island|desert|ocean|space|school|horror|love|action|winter|christmas|halloween`)
  /** O jogo só é o assunto do filme quando nada mais veio antes dele na oração: pedido, artigo, ligação, adjetivo, bicho ou mundo. Em "a boy talks about a Roblox Enderman" e "a father tells a Roblox story" o assunto é uma pessoa: dúvida, e na dúvida vale a leitura de antes. */
  const DE_QUEM_E_ASSUNTO = /^dentro:(?:nucleo|composto|ser|de ser|mundo|conto|de|onde|filme)$/u
  const DO_PEDIDO = so(String.raw`me|us|please|want|need|would|like|show|featuring|starring|following|follows?|called|titled|seconds?|sec|minutes?|imagine|meet|once|upon|time|day|there|here|was|were|is|are|lives?|lived|life|day|night|idea|prompt|title|topic|scene|part|kids|children|niños|crianças|enfants|kinder|bambini|i'd|i'm|let's|it's|hey|hi|ok|can|could|set|each|both|one|animad[oa]s?|animée?s?|animat[oaie]|animiert\p{L}*|two|three|four|dos|tres|dois|duas|três|deux|trois|due|tre|zwei|drei|twee|dwa|dwie|два|две|три|quiero|quero|je|veux|voudrais|voglio|vorrei|ich|will|möchte|хочу|mana|mein\p{L}{0,2}|mon|ma|mes|mio|mia|miei|meus?|minhas?|mis?|mijn|mój|moj\p{L}|мо[йяёи]|benim|donde|onde|où|dove|cui|quien|quem|qui|wo|waarin|gdzie|któr\p{L}{1,3}|где|котор\p{L}{2,3}|d'un\p{L}?|d'une|dell[ao']|erzähl\p{L}*|zrób\p{L}*|buat\p{L}*|terror|horror|suspense|comedy|com[eé]dia|comédie|commedia|komödie|drama|romance|love|amor|amour|d'amour|amore|liebe|dance|ac(?:ción|ção)|action|azione|batalla|batalha|bataille|battaglia|kampf|battle|fight|raid|quest|chase|duel|speedrun|montage|petualangan|مغامرة|avventur\p{L}|cinematogr[aá]fic[oa]s?|cinématographiques?|fictional|cozy|kurze[rsnm]?|kleine[rsnm]?|court|petite?s?|cort[oa]s?|curt[oa]s?|pequeñ[oa]s?|pequen[oa]s?|brev[ei]|piccol[oa]|korte?|klein|krótk\p{L}{1,3}|mał\p{L}{1,3}|маленьк\p{L}{2,3}|коротк\p{L}{2,3}|kısa|küçük|pendek|kecil|قصير\p{L}?|صغير\p{L}?|छोट\p{L}*`)
  const SO_PEDIDO = (x: string): boolean => /^(?:\d.*|\p{L}|qu)$/u.test(x) || EH_JOGO.test(x) || LIGA_2712.test(x) || ADJETIVO.test(x) || E_FILME.test(x) || E_CONTO.test(x) || DO_PEDIDO.test(x) || PEDE.test(x) || PEDE_FILME.test(x) || TUDO.test(x) || E_MUNDO.test(x) || PODE_SER_GENTE.test(x) || CUBICO.test(x) || ehBicho(x)
  const ehBicho = (x: string): boolean => (E_SER.test(x) || E_BICHO.test(x)) && !E_GENTE.test(x) && !PODE_SER_GENTE.test(x)
  /** Na oração em que a palavra aparece, só há pedido, artigo e adjetivo antes dela. */
  const eAssunto = (t: string, re: RegExp): boolean => t.split(/[.!?;:,\n]+/u).some((f) => { const m = re.exec(f); if (!m) return false; const q = /^\s+([\p{L}\p{M}'’-]+)/u.exec(f.slice(m.index + m[0].length))?.[1]; return (f.slice(0, m.index).match(/[\p{L}\p{M}\p{N}'’-]+/gu) ?? []).every(SO_PEDIDO) && !SO_DA_COISA(q) && !doOutroNome(m[0], q, f) })
  /** Depois do boneco vem outro nome, e não o verbo dele: "a Minecraft Enderman T-shirt", "a Roblox noob poster". */
  const SO_DA_COISA = (x: string | undefined): boolean => !!x && (FORA.test(x) || IMAGEM.test(x) || /^(?:t-?shirts?|tee|sweatshirt|costume|suit|mask|cake|plush|toy|sticker|keychain|lunchbox|mug|pillow|blanket|figure|figurine|poster|themed|print|design|logo|slippers?|shoes?|gloves?|boots?|pants|curtains?|sheets?|balloons?|videos?|movies?|films?|books?|comics?|lamps?)$/iu.test(x))
  /** Em inglês o nome colado em outro só o qualifica: "a dragon dancer", "a robot vacuum", "a Minecraft Enderman backpack". Depois do boneco vem ligação, auxiliar ou um verbo na terceira pessoa ou no passado. */
  const VERBO_EN = /(?:[^s]s|ed|ing|ly)$|^(?:ran|fell|found|stole|went|saw|took|made|ate|met|lost|built|came|got|gave|told|woke|flew|sang|hid|fought|kept|left|sat|stood|threw|won|bought|broke|caught|chose|drew|drove|grew|held|knew|led|read|rode|rose|sent|slept|spoke|swam|taught|thought|wore|wrote|dug|hit|cut|put|let|set|shot|became|began|blew|bit|beat|crept|froze|heard|hung|lay|leapt|lit|paid|rang|sank|shook|slid|sold|swung|tore)$/iu
  const doOutroNome = (ser: string, q: string | undefined, oracao: string): boolean => !!q && !/[^s]s$/iu.test(ser) && /(?<!\p{L})(?:the|an|his|her|their|my|on|at|of|with|and|from|is|to|into)(?!\p{L})/iu.test(oracao) && !/^\s*(?:watch|see|let|show|make|help)(?!\p{L})/iu.test(oracao) && !LIGA_2712.test(q) && !AUX.test(q) && !VERBO_EN.test(q) && ![E_SER, E_CONTO, E_MUNDO, PODE_SER_GENTE].some((r) => r.test(q))
  /** "A Roblox story goes viral": a história é a notícia, e não o filme. Depois do conto e do vídeo só vem ligação ou nada. */
  const E_O_FILME = (q: string | undefined): boolean => !q || SO_PEDIDO(q) || ONDE.test(q) || PASSA.test(q)
  /** "A fox sleeps on the porch while he is in Minecraft": o lugar é da oração de baixo, e nela não há bicho. */
  const ENQUANTO = so(String.raw`while|when|because|since|after|before|whenever|mientras|cuando|porque|después|antes|enquanto|quando|depois|während|wenn|weil|als|nachdem|bevor|pendant|quand|parce|après|avant|mentre|perché|dopo|prima|podczas|kiedy|gdy|bo|terwijl|omdat|пока|когда|потому`)
  const deOutro = (antes: string[]): boolean => { let k = antes.length - 1; while (k >= 0 && !ENQUANTO.test(antes[k])) k--; return k >= 0 && !antes.slice(k).some(ehBicho) }
  /** Um lugar por vez que o texto cita o jogo: "dentro:…", "duvida:…", "fora:…", e os dois que abrem o texto ("abre:em", "abertura"). */
  function lugares(texto: string): string[] {
    const achados: string[] = [], partes = texto.slice(0, 8000).replace(/ماين\s+كرافت/gu, 'ماينكرافت').split(/([.!?;:,\n()[\]{}"“”«»|¿¡。、！？…#]+|\s[–—-]\s)/u)
    for (let n = 0; n < partes.length; n += 2) {
      const p = partes[n].match(/[\p{L}\p{M}\p{N}]+(?:['’–-][\p{L}\p{M}\p{N}]+)*/gu) ?? [], pede = PEDE.test(partes[n])
      /** A negação só alcança o jogo se entre os dois só há palavra de ligação: "not in the style of Minecraft"; "the sun never rises again in Minecraft" não nega o Minecraft. */
      const negado = (i: number): boolean => { for (let k = i - 1; k >= Math.max(0, i - 6); k--) { if (NEGA.test(p[k])) return true; if (!LIGA_2712.test(p[k]) && !UM.test(p[k]) && !ESTILO.test(p[k]) && !PARECE.test(p[k]) && !COMPARA.test(p[k])) return false } return false }
      const lugar = (w: string, i: number): string | null => {
        const composto = COMPOSTO.exec(w)
        if (!composto && !EH_JOGO.test(w)) return null
        const a = (k: number): string => p[i - k] ?? '', d = (k: number): string => p[i + k] ?? '', antes = a(1), segue = (x: string | undefined): boolean => !x || !LIGA_2712.test(x) || AUX.test(x)
        if (i === 0 && /:/u.test(partes[n - 1] ?? '') && ROTULO.test(partes[n - 2].trim()) && (!d(1) || LIGA_2712.test(d(1)))) return 'dentro:estilo' // "Style: Roblox"
        if (negado(i) || (/^no$/iu.test(antes) && !EM_PORTUGUES.test(texto) && (!a(2) || LIGA_2712.test(a(2))))) return 'fora:negado' // "história no Minecraft" é lugar; "no Minecraft" sozinho nega
        const daEmpresa = (x: string): boolean => ehHistoria(x) && DEFINIDO.test(antes), cauda = composto?.[1] ?? ''
        if (cauda && JOGADOR_2712.test(cauda)) return 'duvida:jogador'
        if (cauda && !QUALIFICA.test(cauda) && !ESTILO.test(cauda)) return E_SER.test(cauda) || E_MUNDO.test(cauda) || (E_CONTO.test(cauda) && !daEmpresa(cauda)) || (E_FILME.test(cauda) && (pede || (i <= 1 && (!d(1) || LIGA_2712.test(d(1)))))) ? 'dentro:composto' : FORA.test(cauda) || ehHistoria(cauda) || (!UM.test(antes) && !NATUREZA.test(cauda)) ? 'fora:composto' : 'duvida:nome' // "Dieser Minecraft-Schmied"
        if (p.slice(Math.max(0, i - 5), i).some((x) => NEGOCIO.test(x))) return 'fora:negocio'
        if (p.slice(Math.max(0, i - 5), i).some((x) => NA_CONTA.test(x))) return 'fora:conta' // "she signs out of Roblox": quem entra e sai da conta está na sala
        const deAlguem = DELE.test(antes) || /['’]s?$/u.test(antes) // "whose Minecraft pig", "his son's Minecraft world"
        const um = UM.test(antes) ? 1 : UM.test(a(2)) && !/^that$/iu.test(a(2)) && !LIGA_2712.test(antes) ? 2 : 0 // "a store that sells Roblox"
        if (um && COMPARA.test(a(um + 1)) && p.slice(0, i).some((x) => FORA.test(x))) return 'fora:comparado' // "a cake shaped like a Minecraft creeper"
        // depois do jogo: "Roblox horror story", "a Roblox fox digs"
        const nome: string[] = []; for (let k = i + 1; k < p.length && nome.length < 5 && !LIGA_2712.test(p[k]); k++) if (!QUALIFICA.test(p[k])) nome.push(p[k])
        const n3 = nome.slice(0, 3)
        // o nome tem de estar colado no jogo, ou só com adjetivo no meio: em "a Roblox coder walked dogs", "in Roblox trades virtual pets" e "un jugador de Roblox dibuja personajes" os bichos não são o assunto
        const colado = (k: number): boolean => n3.slice(0, k).every((x) => ADJETIVO.test(x))
        const acha = (e: RegExp): number => { const k = n3.findIndex((x) => e.test(x)); return k >= 0 && (e === FORA || e === IMAGEM || colado(k)) ? k : -1 }
        if (PARTIDA.test(n3[0] ?? '') && !n3.slice(1).some((x) => FORA.test(x)) && um && DENTRO.test(a(um + 1))) return 'dentro do jogo' // "inside a Roblox game"
        if (PARTIDA.test(n3[0] ?? '') && !n3.slice(1).some((x) => FORA.test(x)) && um && LUGAR.test(a(um + 1))) return PASSA.test(a(um + 2)) ? 'dentro:passa em' : 'duvida:em' // "in a Roblox game", "set in an abandoned Minecraft server"
        if (PARTIDA.test(antes) && LUGAR.test(a(2))) return PASSA.test(a(3)) ? 'dentro:passa em' : 'duvida:em' // "di server Minecraft"
        if (n3.length && ONDE.test(p[i + 1 + nome.length] ?? '') && nome.every((x) => !FORA.test(x) || PARTIDA.test(x))) return 'dentro:onde' // "a Roblox tycoon game where a cashier…"
        if (acha(IMAGEM) >= 0) return 'fora:imagem' // "paints a Minecraft landscape mural"
        if (acha(FORA) >= 0 || (acha(E_FILME) >= 0 && DEFINIDO.test(antes) && /^(?:movie|film|filme|película|series?|série)$/iu.test(n3[acha(E_FILME)]) && !pede)) return 'fora:nucleo' // "the Minecraft movie in theaters"
        const mundo = acha(E_MUNDO)
        if (mundo >= 0 && /^(?:records?|cups?|champion\p{L}*|tours?|premieres?)$/iu.test(n3[mundo + 1] ?? '')) return 'fora:nucleo' // "a Minecraft world record"
        if (mundo >= 0) return (um && DE_ALGUEM.test(a(um)) && !DENTRO.test(a(um + 1)) && !EXPLORA.test(a(um + 1))) || deAlguem ? 'duvida:mundo de alguém' : 'dentro:nucleo' // "my brother deleted my Minecraft world"
        if ((acha(E_CONTO) >= 0 || acha(E_FILME) >= 0) && p.slice(Math.max(0, i - 5), i).some((x) => VE_OU_LE.test(x))) return 'fora:em cena'
        if (acha(E_SER) >= 0 && (p.slice(Math.max(0, i - 4), i).some((x) => FAZ_IMAGEM.test(x) || VESTIDO.test(x)) || (DE.test(a(um + 1)) && IMAGEM.test(a(um + 2))))) return 'fora:imagem'
        if ((acha(E_CONTO) >= 0 || acha(E_FILME) >= 0 || acha(E_SER) >= 0) && p.slice(0, i).some((x) => QUEM_JOGA.test(x))) return 'fora:em cena' // "a streamer beats the Minecraft dragon", "a YouTuber stops posting Minecraft videos" // "a girl reads a Roblox story", "to watch Minecraft videos"
        const passaNaCena = nome.length <= 3 && AUX.test(d(1 + n3.length)) // "a Roblox story is loading"
        if (!passaNaCena && acha(E_CONTO) >= 0 && !daEmpresa(n3[acha(E_CONTO)])) return E_O_FILME(p[i + 2 + acha(E_CONTO)]) ? 'dentro:nucleo' : 'duvida:conto'
        if (acha(E_CONTO) >= 0) return 'duvida:conto' // "The Roblox story: how two…"
        if (acha(E_SER) >= 0 && (deAlguem || (um && DELE.test(a(um))))) return 'duvida:ser de alguém' // "her Minecraft pig died"; "his Roblox avatar runs" ainda passa, pelo avatar
        if (acha(E_SER) >= 0) { const q = p[i + 2 + acha(E_SER)]; return !SO_DA_COISA(q) && !doOutroNome(n3[acha(E_SER)], q, partes[n]) && (segue(q) || /^(?:and|who|that|with|in|on|y|que|con|e|com|und|mit|et|qui|avec)$/iu.test(q)) ? 'dentro:ser' : 'duvida:ser' }
        if (acha(E_FILME) >= 0) return (pede && E_O_FILME(p[i + 2 + acha(E_FILME)])) || (i <= 1 && (!d(1 + n3.length) || LIGA_2712.test(d(1 + n3.length)))) ? 'dentro:filme' : 'duvida:filme'
        if (acha(JOGADOR_2712) >= 0) return 'duvida:jogador'
        if (ESTILO.test(n3[0] ?? '') || (cauda && ESTILO.test(cauda))) return 'dentro:estilo'
        if (DEPOIS_DE.test(d(1))) { const x = p.slice(i + 2, i + 5); if (x.some((y) => FORA.test(y))) return 'fora:de'; if (x.some((y) => E_SER.test(y) || E_CONTO.test(y) || E_MUNDO.test(y) || E_FILME.test(y))) return 'dentro:de' }
        if (DEPOIS_EM.test(d(1)) || (!cauda && JA_DIZ_EM.test(w) && !EM.test(antes))) return i === 0 ? 'abre:em' : 'duvida:em'
        if (cauda) return 'duvida:estilo'
        // antes do jogo: "boneco do Roblox", "histoire Roblox", "in Minecraft", "dans un village Minecraft"
        let k = i - 1; while (k >= 0 && ARTIGO.test(p[k])) k--
        const liga = p[k] ?? '', h = p.slice(Math.max(0, k - 3), k)
        if (ESTILO.test(liga)) return p.slice(0, k).some((x) => FORA.test(x)) ? 'fora:estilo' : 'dentro:estilo' // "bolo no estilo Minecraft"
        if (DENTRO.test(liga) || (DE.test(liga) && DENTRO.test(h[h.length - 1] ?? ''))) return 'dentro do jogo'
        if (EM.test(liga) && TUDO.test(h[h.length - 1] ?? '')) return 'dentro:passa em' // "All in Minecraft."
        if (DE.test(liga) && ESTILO.test(h[h.length - 1] ?? '') && !p.slice(0, k).some((x) => FORA.test(x))) return 'dentro:estilo' // "in the style of Minecraft about a fisherman"
        if (EM.test(liga) && (PRESO.test(h[h.length - 1] ?? '') || (/^up$/iu.test(h[h.length - 1] ?? '') && /^(?:wak|wok)/iu.test(h[h.length - 2] ?? '')))) return 'dentro do jogo' // "a kid trapped in Minecraft", "wakes up in Roblox"
        const em = EM.test(liga), junto = !!liga && k === i - 1 && !LIGA_2712.test(liga) && !UM.test(liga)
        if ((DE.test(liga) || em || junto) && !(um && n3.length && INDEFINIDO.test(a(um)) && LUGAR.test(a(um + 1)))) { // "in a Roblox high school": o lugar é a escola
          let ini = Math.max(0, k - (junto ? 2 : 3)); for (let z = k; z >= ini; z--) if (SOBRE.test(p[z])) { ini = z + 1; break }
          const hh = p.slice(ini, junto ? k + 1 : k), onde = (e: RegExp): number => hh.findIndex((x) => e.test(x)), artigo = (q: number): string => p[ini + q - 1] ?? '', perto = hh[hh.length - 1] ?? ''
          if (em && PASSA.test(perto)) return 'dentro:passa em' // "a short set in a Roblox obby"
          if (onde(FORA) >= 0) return 'fora:de'
          if (onde(JOGADOR_2712) >= 0) return 'duvida:jogador'
          const age = !!d(1) && segue(d(1)), ali = em && E_ALI.test(perto)
          const ondeMundo = onde(E_MUNDO); if (ondeMundo >= 0) { let z = ini + ondeMundo - 1; while (z >= 0 && (ARTIGO.test(p[z]) || UM.test(p[z]))) z--; return z < 0 || LUGAR.test(p[z]) || E_CONTO.test(p[z]) || E_FILME.test(p[z]) || DE.test(p[z]) ? 'dentro:mundo' : 'duvida:mundo de alguém' }
          if ((onde(E_SER) >= 0 || ali) && (junto ? E_SER.test(liga) && !DELE.test(p[k - 1] ?? '') && (age || pede || k === 0) : DE.test(liga) || (E_ALI.test(perto) && age)) || (DE.test(liga) && E_BICHO.test(perto) && (INDEFINIDO.test(p[k - 2] ?? '') || /^(?:des|unos|unas|uns|umas|dei|delle|some|einige|two|three|dos|tres|dois|três|deux|trois|due|tre|zwei|drei)$/iu.test(p[k - 2] ?? '')))) return 'dentro:de ser' // "a fox in Minecraft finds…"; "a boy in Minecraft" cai na dúvida, pelo assunto
          const c = onde(E_CONTO)
          if (c >= 0 && ehHistoria(hh[c]) && !INDEFINIDO.test(artigo(c)) && !em) { let z = ini + c - 1; while (z >= 0 && (ARTIGO.test(p[z]) || UM.test(p[z]))) z--; if (SOBRE.test(p[z] ?? '')) return 'duvida:conto' } // "un video sobre la historia de Roblox" é a da empresa
          if (c >= 0) return em || pede || (INDEFINIDO.test(artigo(c)) && (!/^a$/iu.test(artigo(c)) || /^(?:stor|tale|adventure|cartoon)/iu.test(hh[c]))) || hh.length > c + 1 || (!ehHistoria(hh[c]) && ini + c === 0) ? 'dentro:conto' : 'duvida:conto' // "história do Roblox" pode ser a da empresa
          const v = onde(E_FILME)
          if (v >= 0 && ONDE.test(d(1))) return 'dentro:onde' // "un video de Minecraft donde un minero…"
          if (v >= 0) return pede || (ini + v <= 1 && (em || junto || !d(1) || LIGA_2712.test(d(1)))) ? 'dentro:filme' : 'duvida:filme' // "Filme do Minecraft bate recorde" fica na dúvida
          if (em) return k === 0 ? 'abre:em' : 'duvida:em'
          if (DE.test(liga) && age && perto && !LIGA_2712.test(perto) && INDEFINIDO.test(a(i - k + 2))) return 'duvida:nome' // "um porco do Minecraft atravessa…"
          if (DE.test(liga) && perto && !LIGA_2712.test(perto) && !/^(?:out|off|instead|ahead|tired|sick|full|because|fora|cansad[oa]|hart[oa]|fuera|lors)$/iu.test(perto)) return DA_EMPRESA.test(perto) || ehHistoria(perto) ? 'fora:de' : 'duvida:de' // "les grottes de Minecraft"; "the history of Minecraft" é da empresa
          if (junto && LUGAR.test(p[k - 2] ?? '') && UM.test(p[k - 1] ?? '')) return 'duvida:lugar' // "dans un village Minecraft"
        }
        // "a Roblox tycoon", "in a Roblox arena": a palavra não diz sozinha se é do jogo ou sobre ele
        if (um && n3.length) return LUGAR.test(a(um + 1)) ? 'duvida:lugar' : 'duvida:nome'
        if (p.length === 1 && n > 0 && n >= partes.length - 4 && /[,.]\s*$/u.test(partes[n - 1]) && !(/,/u.test(partes[n - 3] ?? '') && partes[n - 2].trim().split(/\s+/u).length < 3)) return 'duvida:etiqueta' // "a warden takes a nap, minecraft"
        if (p.length === 1 && (/^\s*[:\n|\])]/u.test(partes[n + 1] ?? '') || (n === 0 && /^\s*[.,]/u.test(partes[1] ?? '')))) return 'duvida:titulo' // "Minecraft: um zumbi bate na porta", "[Minecraft] night raid"
        if (n === 0 && ((i === 0 && n3.length > 0) || (i === p.length - 1 && /^\s*[:\n|]/u.test(partes[1] ?? '') && !p.some((x) => FORA.test(x) || JOGADOR_2712.test(x))))) return 'abertura' // só com um boneco do jogo no texto
        return 'fora:solto'
      }
      p.forEach((w, i) => { const r = lugar(w, i); if (r) achados.push(DE_QUEM_E_ASSUNTO.test(r) && !p.slice(0, i).every(SO_PEDIDO) ? 'duvida:assunto' : r === 'duvida:em' && deOutro(p.slice(0, i)) ? 'fora:solto' : r) })
    }
    return achados
  }
  /** "My brother deleted my Minecraft world", "a girl whose Roblox avatar got banned", "a kid drawing a Minecraft creeper": o jogo é o arquivo, a conta ou o desenho de alguém, e a lista antiga ("Minecraft world") não decide por ele. */
  /** O que se faz com o arquivo de um mundo: "my brother deleted my Minecraft world", "he builds his Minecraft world all night". Sem isso a lista antiga decide, como hoje. */
  const DE_QUEM_JOGA = solta(String.raw`delet\p{L}*|eras\p{L}+|los(?:e|es|ing|t)|sav(?:e|ed|es|ing)|backups?|files?|corrupt\p{L}*|crash\p{L}*|builds?|built|building|all\s+night|perd\p{L}+|borr\p{L}+|apag\p{L}+|salv[oa]|gelöscht|löscht\p{L}*|verlor\p{L}*|perdu\p{L}*|effac\p{L}+|pers[oa]|cancell\p{L}+|streamers?|cr(?:y|ies|ied)|потерял\p{L}*|удалил\p{L}*`)
  /** O texto sem o jogo e o que vem colado nele ("a Minecraft creeper costume"): o que sobra fala de boneco? */
  const semOJogo = (t: string): string => t.replace(new RegExp(`${J}(?:[-–\\s]+[\\p{L}\\p{M}-]+){0,3}`, 'giu'), ' ')
  function soMundoDeAlguem(texto: string): boolean { const t = texto.slice(0, 8000), l = CITA.test(t) ? lugares(t) : []; return l.some((x) => x.endsWith(' de alguém')) && l.every((x) => x.endsWith(' de alguém') || x.startsWith('fora:')) && (CONTA_PERDIDA.test(t) || ((DE_QUEM_JOGA.test(t) || VIDA_REAL.test(t) || DE_VERDADE.test(t)) && !l.includes('duvida:ser de alguém') && !CUBICO.test(t) && !VE_BONECO.test(t))) || (l.length > 0 && l.every((x) => /^fora:(?:imagem|comparado|nucleo|negocio|composto)$/u.test(x)) && !SO_DO_JOGO.test(semOJogo(t)) && !VE_BONECO.test(semOJogo(t).replace(SEM_BONECO, ' ')) && !CUBICO.test(semOJogo(t)) && !PEDE_O_VISUAL.test(t)) }
  /** O que só existe dentro do jogo. */
  const NA_ABERTURA = new RegExp(String.raw`(?:roblox|minecraft|роблокс\p{L}*|майнкрафт\p{L}*|روبلوكس|ماين\s?كرافت)[^.,:;!?\n—–]{0,40}?(?<!\p{L})(?:brookhaven|bed\s?wars|sky\s?(?:wars|block)|blox\s+fruits|creepers?|noobs?|bacon[- ]hairs?|obb(?:y|ies)|the\s+nether|redstone|(?:iron|stone)\s+golems?|ravagers?|illagers?|biomes?)(?!\p{L})`, 'iu')
  /** Não existe fora do jogo: se é o assunto de uma oração, a história está lá dentro. "Noob" não entra: também é gente. */
  const BICHO_DO_JOGO = solta(String.raw`creepers?|крипер\p{L}*|(?:iron|stone)\s+golems?|enderm[ae]n|ender\s+dragon|ghasts?|piglins?|ravagers?|illagers?`)
  /** Um bicho ou ser de fantasia é o assunto de uma oração: "Minecraft: um zumbi bate na porta"; em "Roblox: the teacher who used a zombie" o assunto é o professor. */
  const temBicho = (t: string): boolean => t.replace(SEM_BONECO, ' ').split(/[.!?;:,\n]+/u).some((f) => { const ps = f.match(/[\p{L}\p{M}-]+/gu) ?? [], k = ps.findIndex(ehBicho); return k >= 0 && ps.slice(0, k).every(SO_PEDIDO) && !SO_DA_COISA(ps[k + 1]) && !doOutroNome(ps[k], ps[k + 1], f) })
  function pede(texto: string): boolean {
    const t = texto.slice(0, 8000)
    if (!CITA.test(t) || REAL.test(t) || ESTILO_REAL.test(t)) return false
    const l = lugares(t), tem = (x: string): boolean => l.some((y) => y.startsWith(x)), porFora = l.some((x) => /^fora:(?:nucleo|de|composto|estilo|comparado|negocio|em cena|conta)/u.test(x))
    if (tem('dentro:') || SEM_ESPACO.test(t) || DE_BLOCOS.test(t)) return true
    if (NOTICIA.test(t) || NUMERO.test(t) || (/[?？]\s*$/u.test(t) && !PEDE.test(t) && !PEDE_FILME.test(t))) return false // "which are the best Minecraft seeds?"
    if (PEDE_O_VISUAL.test(t) && !porFora && l.some((x) => x !== 'fora:negado')) return true
    if (tem('dentro do jogo') && SO_DO_JOGO.test(t)) return true // "dentro Roblox vince il nonno noob"
    const cubico = CUBICO.test(t)
    if (cubico && !porFora && !DE_VERDADE.test(t) && l.some((x) => !x.startsWith('fora:'))) return true // "blocky" e o nome do jogo no mesmo pedido
    if (tem('abre:em') && !porFora && SO_DO_JOGO.test(t)) return true // "No Roblox, meu avatar corre"
    if (VIDA_REAL.test(t) || DE_VERDADE.test(t) || CONTA_PERDIDA.test(t)) return false
    if (tem('dentro do jogo') || (tem('abre:em') && !porFora && (temBicho(t) || eAssunto(t, DO_TITULO)))) return true
    if (tem('abertura') && NA_ABERTURA.test(t)) return true // "Roblox Brookhaven story: the new neighbor"
    // na dúvida vale a leitura de antes. Ela só acaba quando um boneco do jogo é o assunto de uma oração: "a fox finds a cave in Minecraft", "Minecraft: the blocks float". "A Roblox player" e "a boy in Minecraft" podem ser gente
    if (l.some((x) => /^duvida:(?:em|de|lugar)$/u.test(x)) && (temBicho(t) || eAssunto(t, SO_DO_JOGO))) return true
    if (tem('duvida:') && eAssunto(t, BICHO_DO_JOGO)) return true // "A Roblox player opens a gate. Behind it, a creeper waits."
    if ((l.includes('duvida:titulo') || l.includes('duvida:etiqueta')) && (eAssunto(t, SO_DO_JOGO) || eAssunto(t, DO_TITULO) || temBicho(t))) return true
    return !porFora && (BACON.test(t) || OBBY.test(t) || (ROBUX.test(t) && UM_BONECO.test(t)))
  }
  /** Para ler o estilo: sem o nome do jogo, a lista antiga ("Minecraft world") não acende desenho para a vida de quem joga. A estrutura vence a lista. */
  const semMundoDeAlguem = (texto: string): string => (soMundoDeAlguem(texto) ? texto.replace(new RegExp(J, 'giu'), ' ') : texto)
  const SERES = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${BONECO}|${BICHO})(?![\\p{L}\\p{M}\\p{N}])`, 'giu')
  return { lugares, pede, /** bichos e seres de fantasia que o texto cita */ seres: (texto: string): string[] => [...texto.slice(0, 8000).matchAll(SERES)].map((m) => m[0]), semMundoDeAlguem, emPortugues: (texto: string): boolean => EM_PORTUGUES.test(texto.slice(0, 8000)), citaOJogo: (texto: string): boolean => new RegExp(J, 'iu').test(texto) }
})()
/** HEROI-DE-BLOCOS-2712 (lib/cinematic/heroiDeBlocos2712) — 'off' = a limpeza de estilo, o elenco e as cenas de antes, byte a byte. */
export type ModoHeroiDeBlocos2712 = 'off' | 'public'
export const HEROI_DE_BLOCOS_2712: ModoHeroiDeBlocos2712 = 'public'
/** O texto que a leitura do estilo recebe: a vida de quem joga ("my Minecraft world") não acende o desenho. */
export const semMundoDeAlguem2712 = (texto: string): string => (JOGO_DE_BLOCOS_2712 === 'public' && ESTILO_BLOCOS_2412 === 'public' ? JOGO_2712.semMundoDeAlguem(texto) : texto)
/** "No mundo do Minecraft", em português, é lugar: a janela de negação do inglês ("no cartoon") não leva isso embora. Só com o nome do jogo. */
export const lugarEmPortugues2712 = (janela: string, texto: string): boolean => JOGO_DE_BLOCOS_2712 === 'public' && /^no\s/iu.test(janela) && JOGO_2712.citaOJogo(janela) && JOGO_2712.emPortugues(texto)
/** O filme se passa dentro de um jogo de blocos. */
export const jogoDeBlocos2712 = (texto: string | null | undefined): boolean => JOGO_DE_BLOCOS_2712 === 'public' && ESTILO_BLOCOS_2412 === 'public' && JOGO_2712.pede(String(texto ?? ''))

/** O pedido inteiro é de filme com bonecos 3D (ou de blocos, pelo jogador do jogo). */
export function pedeBoneco3d2612(texto: string | null | undefined): boolean {
  const t = String(texto ?? '')
  return ESTILO_3D_2612 === 'public' && (jogadorDentroDoJogo2612(t) || pedeObraAnimada2612(t) || (!ASSUNTO_2612.test(t) && PEDE_3D_2612.some((re) => re.test(t))) || jogoDeBlocos2712(t))
}

export function pedeBlocos2412(texto: string | null | undefined, modo: ModoEstiloBlocos2412 = ESTILO_BLOCOS_2412): boolean {
  return modo === 'public' && (PEDE_BLOCOS_2412.some((re) => re.test(String(texto ?? ''))) || jogoDeBlocos2712(texto) || jogadorDentroDoJogo2612(texto))
}

/** Entra no lugar da frase do 3D da casa. Até 160 letras: é o teto do despacho (dispatchScenes). */
/** HEROI-DE-BLOCOS-2712 — a lista do que é moldura da cena (câmera, estilo) passa a conhecer também o nosso estilo de blocos. */
export const comEstiloDeBlocos2712 = (moldura: RegExp): RegExp => (HEROI_DE_BLOCOS_2712 === 'public' ? new RegExp(moldura.source + '|^blocky 3D game animation look,', moldura.flags) : moldura)
export const LOOK_BLOCOS_2412 = 'blocky 3D game animation look, toy-like figures with square heads and block limbs, block-built world and props, not photorealistic'
export const LOOK_BLOCOS_ESCURO_2412 = 'blocky 3D game animation look, toy-like figures with square heads and block limbs, moody low-key lighting, not photorealistic'

// KINEO-BLOCOS-EM-TODA-CENA-2512 — o cabeçalho do pedido diz "blocos", mas cada cena do Gemini começava só com "3D animated film.": o close de um objeto comum
// (telefone, mesa) virava filmagem real no meio do filme. A marca entra em cada plano, objetos e mãos incluídos, no último passo antes do envio: nenhuma
// ação é cortada para abrir espaço e as travas que leem o começo do plano continuam lendo o texto de antes.
export type ModoBlocosEmTodaCena2512 = 'off' | 'public'
/** 'off' = o texto de antes, byte a byte. */
export const BLOCOS_EM_TODA_CENA_2512: ModoBlocosEmTodaCena2512 = 'public'
export const BLOCOS_EM_TODA_CENA_2512_VERSAO = 'blocos_em_toda_cena_2512_v1'
export const MARCA_DO_PLANO_2512 = 'Blocky 3D game look in this shot too: block-built set and props, every object made of simple blocks, any person or hand is a block figure with a square head and block limbs, never real footage.'
const TETO_DO_PEDIDO_2512 = 20_000
const PLANO_2512 = /^((?:\d+(?:\.\d+)?-\d+(?:\.\d+)? s \(shot \d+(?:, hard cut)?\): )(?:Scene \d+: [^.]{0,90}\. )?(?:3D animated film\. )?)/gmu

/** Põe a marca de blocos em cada plano do texto do Gemini quando o estilo do filme é o de blocos. Sem plano, sem blocos ou sem espaço = o mesmo texto. */
export function blocosEmTodaCena2512(texto: string, estilo: string | null | undefined, modo: ModoBlocosEmTodaCena2512 = BLOCOS_EM_TODA_CENA_2512): string {
  if (modo !== 'public' || typeof texto !== 'string' || !/blocky 3D game animation look/i.test(String(estilo ?? '')) || texto.includes(MARCA_DO_PLANO_2512)) return texto
  const saida = texto.replace(PLANO_2512, (inicio: string) => `${inicio}${MARCA_DO_PLANO_2512} `)
  return saida.length <= TETO_DO_PEDIDO_2512 ? saida : texto
}
/** O texto sem a marca, para quem compara o plano com a cena. */
export const semBlocosEmTodaCena2512 = (texto: string): string => String(texto ?? '').split(`${MARCA_DO_PLANO_2512} `).join('')

// a lista negada: negador, um item, mais itens separados por vírgula e o último com "or/nor/ou/o/ni/oder". Item que começa com artigo ou verbo é
// frase nova ("not scary, a cartoon for kids") e não entra. Com "but/instead…" ou com o real dentro da lista, não decide nada.
const ITEM = String.raw`(?!\s*(?:an?|the|um|uma|una?|make|use|in|with|but|just|only|instead|rather)\b)[^.,;:!?\n]{1,40}`
const LISTA_NEGADA_RE = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:no|not|never|without|avoid|sem|sin|não|nao|sans|ohne|senza)\s[^.,;:!?\n]{1,40}(?:,${ITEM}){1,5}?,?\s+(?:or|nor|and|ou|e|o|y|ni|oder|et)\s+(?:[\p{L}\p{N}'’-]+[ \t]?){1,3}`, 'giu')
const NAO_DECIDE_RE = /\b(?:but|just|only|instead|rather|yet|mas|pero|sino)\b|\b(?:photo-?)?realis\w*|\blive[- ]action\b/iu

/** Tira do texto a lista negada que cita estilo (`ehEstilo` = a régua de quem chama). */
export function semListaNegada2412(texto: string, ehEstilo: (trecho: string) => boolean, modo: ModoEstiloBlocos2412 = ESTILO_BLOCOS_2412): string {
  if (modo !== 'public') return texto
  // em português 'no estilo anime' é 'em o estilo anime', não negação
  return texto.replace(/(?<!\p{L})no(?=\s+estilo(?!\p{L}))/giu, 'em').replace(LISTA_NEGADA_RE, (lista: string) => (ehEstilo(lista) && !NAO_DECIDE_RE.test(lista) ? ' ' : lista))
}

// ANIMADO-DE-LEGENDA-2712 — "Ultra-realistic… with synchronized animated subtitles": o "animated" é da legenda, e o filme inteiro virava desenho. O mesmo com "animación de texto" e "legendas com animação".
// Só entra o que fica POR CIMA do filme: legenda, texto, título, transição, botão de seguir, e o logo que acompanha ("with an animated logo"). "An animated story", "an animated fox" e "3D animation" continuam
// pedindo desenho. Na dúvida nada muda: "Style: 3D animated / Subtitles: English", mapa, gráfico, letras do alfabeto, o logo como assunto do filme, "make this text animated" e "animation of the text below"
// (o texto é a história). Só a leitura do estilo perde a palavra: o texto do filme fica como a pessoa escreveu.
export type ModoAnimadoDeLegenda2712 = 'off' | 'public'
/** 'off' = a leitura de antes. */
export const ANIMADO_DE_LEGENDA_2712: ModoAnimadoDeLegenda2712 = 'public'
const animadoDeLegenda2712 = (() => {
  const E = '[ \\t]+', FIM = '(?!\\p{L})'
  const SO_LEGENDA = String.raw`(?:on-?screen text|(?:on-?screen |text |title )?overlays?|captions?|sub-?titles?|typography|lower[ -]thirds?|subt[ií]tulos?|legendas?|tipograf[ií]as?|sous[ -]?titres?|untertiteln?|typografie|einblendungen?)`
  const LEGENDA = String.raw`(?:${SO_LEGENDA}|titles?|lyrics|headlines?|transitions?|(?:subscribe|follow|like) (?:buttons?|icons?)|cta|call[ -]to[ -]action|t[ií]tulos?|r[oó]tulos?|letreros?|letreiros?|titres?|titeln?)`
  const TEXTO = '(?:texts?|textos?|textes?|texte[ns]?)', LOGO = '(?<logo>logos?|logotipos?|logotypes?)'
  const JEITO = String.raw`(?:(?:fully|bold|big|large|small|clean|clear|closed|modern|stylish|dynamic|kinetic|smooth|simple|minimal|colou?rful|bright|white|yellow|red|blue|green|black|orange|pink|gold(?:en)?|neon|sync(?:ed|hroni[sz]ed)?|auto(?:matic)?|burned[ -]in|on-?screen|word[ -]by[ -]word|karaoke|tiktok|capcut|reels?|readable|viral|engaging|professional|cool|nice|cinematic|opening|closing|final|end|main|english|spanish|portuguese|french|german|italian|hindi|arabic|urdu)(?:[ -]style)?|\p{L}+-(?:styled?|coded|synced|timed|up))`
  const COR = String.raw`(?:grandes?|clar[oa]s?|blanc[oa]s?|amarill[oa]s?|modern[oa]s?|din[aáâ]mic[oa]s?|llamativ[oa]s?|branc[oa]s?|amarel[oa]s?|chamativ[oa]s?|jaunes?|blancs?|blanches?|große[nrs]?|weiße[nrs]?|gelbe[nrs]?)`
  const SEPARA = '(?:[ \\t]*,[ \\t]*|[ \\t]+)', DA_LEGENDA = String.raw`(?:${COR}|gro(?:ß|ss)|yes|bold|big|large|small|medium|clean|clear|closed|white|yellow|red|blue|green|black|orange|pink|gold(?:en)?|neon|bright|colou?rful|perfectly|sync(?:ed|hroni[sz]ed)?|auto(?:matic)?|burned[ -]in|on-?screen|word[ -]by[ -]word|karaoke|readable|english|spanish|portuguese|french|german|italian|hindi|arabic|urdu|ingl[eéê]s|español|português|englisch|deutsch|s[ií]|sim|ja|and|with|y|e|und|et|mit)`
  const MOVIMENTO = String.raw`(?:animations?|animationen|animaci[oó]n(?:es)?|anima[çc](?:[aã]o|[oõ]es))`
  const DE = '(?:of|for|on|de|del|do|da|dos|das|des|du|der|von|f[üu]r|sur|pour|para|nas?|nos?|en(?=[ \\t]+(?:los|las|el|la)[ \\t]))', ARTIGO = "(?:(?:the|your|los|las|el|la|os|as|les?|den|die|das)[ \\t]+|l['’])"
  // depois da legenda vem a obra ("animated text story"), a conversa ou a medida ("animación 3D"): é o filme
  const SEM_OBRA = String.raw`(?![ \t-]+(?:stor(?:y|ies)|tales?|films?|movies?|videos?|shorts?|series|cartoons?|characters?|adventures?|episodes?|scenes?|messages?|chats?|conversations?|[23]-?d|infantil)(?!\p{L}))`
  const ESTILO_ANTES = String.raw`(?<!(?:[23]-?d|fully|styles?|looks?|formats?|types?|genres?|visuals?|medium|estilo|formato|tipo|stil)[ \t]*[:=-]?[ \t]*)`
  const E_A_HISTORIA = String.raw`(?<!(?:this|these|my|our|following|est[ea]s?|ess[ea]s?|mis?|meus?|ce|cette|mon|notre|diese[nrms]?|meine?[nrms]?)[ \t]+(?=tex))`
  const CAMPO = '(?![ \\t]*:)' // "animated Title: …": o título é outro campo do pedido. Entre aspas simples: a montagem do site estraga o "\\t" de um texto entre crases sem ${}
  const ACABA = `(?=[ \\t]*(?:[.,;:!?)\\n]|$)|${E}(?:and|with|in|on|at|for|by|word|like|as|und|mit|im|wie|wort)${FIM})`
  const re = (s: string) => new RegExp(`(?<!\\p{L})${s}`, 'giu')
  return [
    // animated (bold, yellow) captions
    re(`${ESTILO_ANTES}animated(?:${E}(?:and${E})?${JEITO}){0,4}${E}(?:(?:titles?|${TEXTO})${FIM}${CAMPO}|(?!titles?${FIM})${LEGENDA}${FIM}|${LOGO}${FIM})${SEM_OBRA}`),
    // animation of the captions · animación de texto · animação nas legendas · animation des sous-titres · Animation der Untertitel
    re(`${MOVIMENTO}${E}(?:(?:of|for|de|von|f[üu]r|pour|para)${E}${TEXTO}|${DE}${E}${ARTIGO}?(?:${LEGENDA}|${LOGO}))${FIM}${CAMPO}${SEM_OBRA}`), // "animation of the text", com artigo, é a história
    // text animation · Text-Animation · logo animation
    re(`${E_A_HISTORIA}(?:${LEGENDA}|${TEXTO}|${LOGO})[ \\t-]+animation(?:s|en)?${FIM}${SEM_OBRA}`),
    // subtítulos (grandes) con animación · legendas com animação · sous-titres avec animation
    re(`${E_A_HISTORIA}(?:${LEGENDA}|${TEXTO}|${LOGO})(?:${E}(?:(?:y|e|et|und)${E})?${COR}){0,2}${E}(?:with|con|com|avec|mit)${E}(?:(?:an?|una?|uma|une|einer?)${E})?${MOVIMENTO}${FIM}${SEM_OBRA}`),
    // subtitles (are) animated · Untertitel animiert
    re(`${E_A_HISTORIA}(?:${LEGENDA}|${TEXTO}|${LOGO})${E}(?:(?:that|are|is|be|should|must|fully|all|also|smoothly|sind|werden|sollen)${E}){0,3}(?:animated|animiert)${ACABA}`),
    // Subtitles: bold, animated, synchronized. Entre o rótulo e a palavra só cabe jeito de legenda: "Subtitles: English, make the whole film animated" e "Captions: English, Style 3D animated" falam do filme
    re(`${SO_LEGENDA}(?:${E}(?:style|format|design|font))?[ \\t]*:[ \\t]*(?:${DA_LEGENDA}${FIM}(?:${SEPARA}${DA_LEGENDA}${FIM}){0,7}${SEPARA})?(?:animated|animiert)${ACABA}`),
  ]
})()
/** O logo só não é o filme quando acompanha: "…, with an animated logo at the end". */
const ACOMPANHA_2712 = /(?<!\p{L})(?:with|and|plus|add(?:ing)?|includ(?:e|es|ing)|has|having|con|y|com|e|avec|et|mit|und|m[aá]s|mais|incluy\p{L}*|inclu[ia]\p{L}*)\s+(?:(?!stor|film|video|movie)[\p{L}-]+\s+){0,2}$/iu
/** O texto do pedido sem o "animado" que é da legenda, do texto na tela ou do logo que acompanha. */
export function semAnimadoDeLegenda2712(texto: string, modo: ModoAnimadoDeLegenda2712 = ANIMADO_DE_LEGENDA_2712): string {
  if (modo !== 'public' || !/anim/iu.test(texto)) return texto
  let t = texto
  for (const re of animadoDeLegenda2712) {
    t = t.replace(re, (...a: unknown[]) => {
      const { logo } = a[a.length - 1] as { logo?: string }, onde = a[a.length - 3] as number, todo = a[a.length - 2] as string
      return logo && !ACOMPANHA_2712.test(todo.slice(Math.max(0, onde - 60), onde)) ? (a[0] as string) : ' '
    })
  }
  return t
}
