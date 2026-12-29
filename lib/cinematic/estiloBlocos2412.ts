// KINEO-ESTILO-BLOCOS-2412 — "personagem de blocos" é um estilo, e a negação em lista também nega.
// (1) O pedido de filme com avatares de jogo de blocos ("a Roblox character", "blocky town square", "personajes de bloque") só era reconhecido
//     colado a "-style" ou em "blocky character": o resto nascia com gente real, e o reconhecido nascia no 3D arredondado da casa, onde o
//     personagem vira boneco comum ou pessoa no meio do filme.
// (2) "NOT an AI slideshow, cartoon or animated illustration": a janela da negação para na vírgula, e o "cartoon" da lista virava pedido de desenho.
// Quem só FALA do jogo ("she logs out of Roblox") continua como estava: é preciso o personagem ou o mundo de blocos. Módulo puro.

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
// blocos ("Dieser Roblox-Spieler war der größte Noob aller Zeiten"). Sem isto o filme nascia "Photoreal film." em cada cena, brigando com a própria descrição.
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
/** O pedido inteiro é de filme com bonecos 3D (ou de blocos, pelo jogador do jogo). */
export function pedeBoneco3d2612(texto: string | null | undefined): boolean {
  const t = String(texto ?? '')
  return ESTILO_3D_2612 === 'public' && (jogadorDentroDoJogo2612(t) || pedeObraAnimada2612(t) || (!ASSUNTO_2612.test(t) && PEDE_3D_2612.some((re) => re.test(t))))
}

export function pedeBlocos2412(texto: string | null | undefined, modo: ModoEstiloBlocos2412 = ESTILO_BLOCOS_2412): boolean {
  return modo === 'public' && (PEDE_BLOCOS_2412.some((re) => re.test(String(texto ?? ''))) || jogadorDentroDoJogo2612(texto))
}

/** Entra no lugar da frase do 3D da casa. Até 160 letras: é o teto do despacho (dispatchScenes). */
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

// 3D-ADULTO-2812 — nem todo 3D é desenho infantil.
//
// O caso (28/12, filme pago de 60 s): "mature cinematic 3D animation with realistic adult characters … muted desert colors", "the atmosphere should be serious, mysterious and suspenseful". O filme saiu com
// "soft rounded shapes, bright saturated colors", e a abertura em foto. Em 60 dias, 145 dos 157 filmes em 3D usaram esse molde; uns oito tinham pedido outra coisa (documentário, jogo de corrida hiper-realista).
//
// Lê o PEDIDO ORIGINAL: o roteiro não repete "mature" nem "suspenseful". Só vale o que a pessoa diz do ESTILO do filme. "Realistic character movement" (o jeito de andar), "absolute horror" (a cara de um
// personagem) e "suspenseful background music" (a trilha) não são estilo. Na dúvida, o molde de sempre. Módulo puro.

export type Modo3dAdulto2812 = 'off' | 'public'
/** 'off' = letra por letra o de antes. */
export const TRES_D_ADULTO_2812: Modo3dAdulto2812 = 'public'

/** "Lifelike", nunca "adult" nem "human": realismo não é idade nem espécie. Um bebê ou um gato em 3D realista continua o que é. */
export const LOOK_3D_ADULTO_2812 = 'cinematic 3D animated film look, lifelike proportions and faces, detailed natural materials, natural light and colors, not photorealistic'
export const GENTE_ADULTA_2812 = 'lifelike proportions and faces'

const re3d2812 = (s: string) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + s + ')(?![\\p{L}\\p{N}])', 'giu')
const FORTE_3D2812 = '(?:hyper|ultra|semi|photo)[- ]?realistic|hiper-?realista|semi-?realista|hyper-?réaliste|hyperrealistisch\\p{L}*|iperrealistic[ao]|mature|gritty|aaa(?:[- ](?:quality|level))?'
const TRES_D_3D2812 = '3[- ]?d|cgi'
/** Só estas palavras cabem entre a força e o 3D. "Hyper-realistic curly hair, 3D cartoon" fala do cabelo, não do estilo. */
const ENTRE_3D_3D2812 = 'cinematic|cinematográfic[oa]|cinématographique|filmisch\\p{L}*|cinematografic[oa]|animated|animation|animación|animação|animazione|high[- ](?:quality|detail|end)|detailed|dark|moody|dramatic|epic|premium|serious|adult|vertical|style|film|movie|short|and|y|e|et|und'
/** O realismo colado ao 3D: "hyper-realistic 3D", "mature cinematic 3D animation", "animación 3D realista", "realistische 3D-Animation". */
const FORTE_RE_3D2812 = re3d2812('(?:' + FORTE_3D2812 + ')(?:[ ,/-]+(?:' + ENTRE_3D_3D2812 + ')(?![\\p{L}])){0,4}[ ,/-]+(?:' + TRES_D_3D2812 + ')|(?:' + TRES_D_3D2812 + ')(?:[ -]+(?:animation|animated|animación|animação|animazione|render|cgi))?[ -]+(?:' + FORTE_3D2812 + ')')
const SIMPLES_RE_3D2812 = re3d2812('(?:realistic|realistische[rnms]?)[ ,/-]+(?:cinematic[ ,/-]+|adult[ ,/-]+)?(?:' + TRES_D_3D2812 + ')|(?:' + TRES_D_3D2812 + ')(?:[ ,/-]+(?:animation|animated|render|animación|animação|animazione))?[ ,/-]+(?:realistic|realista|réaliste|realistic[ao])|(?:animación|animação|animation|animazione)[ ,/-]+(?:' + TRES_D_3D2812 + ')[ ,/-]+(?:realista|réaliste|realistica)')
/** A gente do filme, nunca o jeito dela andar. */
const GENTE_RE_3D2812 = re3d2812('realistic(?:[- ]looking)?(?: (?:adult|human|grown-up))* (?:characters|humans|people|adults|proportions)|adult characters|personajes adultos(?: realistas)?|personagens adultos(?: realistas)?|personnages adultes(?: réalistes)?|erwachsene (?:figuren|charaktere)|personaggi adulti')
const NAO_E_ESTILO_RE_3D2812 = /^\s+(?:movements?|motions?|animations?|expressions?|voices?|sound|dialogue|physics)(?![\p{L}])/iu
const INFANTIL_RE_3D2812 = re3d2812('kids?|children|child|toddlers?|nursery|lullaby|bedtime|preschool|infantil|crianças?|niñ[oa]s?|enfants?|kinder|bambin[io]|pixar|disney|dreamworks|chibi|kawaii|cute|cartoons?|roblox|minecraft|lego')
const NEGA_RE_3D2812 = /(?:^|[\s,(])(?:no|not|nothing|none|never|without|non|avoid|avoiding|isn't|don't|sem|sin|não|nao|nada|nunca|pas|sans|ohne|kein\p{L}*|senza|zero)(?:\s+\S+){0,2}\s*$/iu
const antesDe_3D2812 = (t: string, i: number) => t.slice(Math.max(0, i - 44), i).split(/[.!?;:\n]/).pop() ?? ''
const diz_3D2812 = (t: string, r: RegExp, serve: (m: RegExpMatchArray) => boolean = () => true): boolean => [...t.matchAll(r)].some((m) => !NEGA_RE_3D2812.test(antesDe_3D2812(t, m.index!)) && serve(m))

/** A pessoa pede um 3D de gente grande? Pedido infantil ou de estúdio só com a palavra forte ("hyper-realistic 3D", "mature 3D"). */
export function pede3dAdulto2812(pedido: unknown): boolean {
  const t = typeof pedido === 'string' ? pedido.slice(0, 8000) : ''
  if (!t.trim()) return false
  if (diz_3D2812(t, FORTE_RE_3D2812)) return true
  if (diz_3D2812(t, INFANTIL_RE_3D2812)) return false // "no children, no cartoons" não é pedido infantil
  return diz_3D2812(t, SIMPLES_RE_3D2812) || diz_3D2812(t, GENTE_RE_3D2812, (m) => !NAO_E_ESTILO_RE_3D2812.test(t.slice(m.index! + m[0].length)))
}

const ESCURO_3D2812 = 'horror|creepy|scary|eerie|sinister|haunting|thriller|suspenseful|suspense|ominous|gloomy|gothic|terrifying|nightmarish|menacing|macabre|noir|terror|sombr[ií][oa]|assustador[a]?|macabr[oa]|siniestr[oa]|oscur[oa]|tenebros[oa]|horreur|effrayant\\p{L}*|angoissant\\p{L}*|sombre|gruselig\\p{L}*|unheimlich\\p{L}*|düster\\p{L}*|orrore|inquietante|cup[oa]|dark(?:er)?(?! (?:hair|haired|skin|skinned|eyes|eyed|blue|green|red|brown|room|street|night|forest)(?![\\p{L}]))'
const TOM_3D2812 = 'atmosphere|tone|mood|genre|style|aesthetic|vibe|feel|atmosfera|atmósfera|ambiente|tom|tono|g[eéê]nero|estilo|ambiance|atmosphère|ton|stimmung|atmosphäre|stil|genere|stile'
/** Entre o nome do tom e a palavra escura só cabe ligação ou outro adjetivo de tom: "style, a woman with dark hair" e "style: a boy finds a scary mask" contam a história, não o tom. */
const LIGA_3D2812 = 'should|must|be|is|are|will|very|quite|overall|slightly|more|an?|the|and|of|with|sense|feeling|serious|mysterious|cinematic|moody|tense|emotional|cold|quiet|calm|slow|realistic|intense|dramatic|melancholic|psychological|crime|supernatural|gritty|atmospheric|immersive|mature|deep|strong|visual|story|deb[ea]|deve|ser|es|é|muy|muito|[ye]|de|una?|uma?|seri[oa]|séri[oa]|misterios[oa]|cinematográfic[oa]|psicológic[oa]|tens[oa]|dramátic[oa]|co[nm]|doit|être|est|et|très|une?|psychologique|mystérieu\\p{L}*|sérieu\\p{L}*|ist|und|sehr|soll|sein|ernst\\p{L}*|geheimnisvoll\\p{L}*|deve|essere|è|di|molto|psicologic[oa]'
/** O tom do FILME: "the atmosphere should be serious, mysterious and suspenseful", "Genre: Psychological horror", "a dark, cinematic tone". A trilha e a cara do personagem não contam. */
const TOM_RE_3D2812 = re3d2812('(?:' + TOM_3D2812 + ')(?:[ :,=-]+(?:' + LIGA_3D2812 + ')(?![\\p{L}])){0,7}[ :,=-]+(?:' + ESCURO_3D2812 + ')|(?:' + ESCURO_3D2812 + ')(?:[ ,-]+(?:' + LIGA_3D2812 + ')(?![\\p{L}])){0,4}[ ,-]+(?:' + TOM_3D2812 + ')')
const GENERO_RE_3D2812 = re3d2812('true[- ]crime|crime documentary|(?:psychological|crime|murder|survival|supernatural) (?:horror|thriller|mystery)|horror (?:film|movie|story|short|tale|animation|series)|(?:película|cuento|historia|corto) de terror|(?:filme|conto|história|curta) de terror|film d’horreur|film d\'horreur|horrorfilm|film horror')
export function tomDoFilmeEscuro2812(pedido: unknown): boolean {
  const t = typeof pedido === 'string' ? pedido.slice(0, 8000) : ''
  if (!t.trim()) return false
  if (diz_3D2812(t, INFANTIL_RE_3D2812)) return false
  return diz_3D2812(t, TOM_RE_3D2812) || diz_3D2812(t, GENERO_RE_3D2812)
}
