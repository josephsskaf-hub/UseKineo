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
// ESTILO-ANIMADO-2612 — "Crea un cortometraje infantil animado en 3D", "video animado", "film animé", "animierter Kurzfilm", "animację 3D", "filmu animowanego": a lista de desenho (sceneStyle)
// conhece "animación" e "dibujos animados", mas não o adjetivo. O filme saía "photorealistic live action" com o pedido de desenho escrito na primeira linha.
// O adjetivo só vale junto da OBRA ("cortometraje… animado"), com o gênero dela: "historia con un tono animado", "música animada" e "video animado y alegre" falam de clima.
/** Até três palavras de descrição entre a obra e o adjetivo. Artigo, "sobre", "com" e o que costuma ser "animado" sem ser desenho cortam a ligação: "un video sobre un barrio animado" fala do bairro. */
const ENTRE = String.raw`(?:\s+(?!(?:sobre|acerca|en|em|no|na|nos|nas|dans|sur|su|über|un|una|unos|unas|um|uma|uns|umas|el|la|los|las|lo|o|a|os|as|le|les|une|des|du|il|gli|i|del|della|do|da|dos|das|este|esta|ese|esa|mi|tu|meu|minha|nosso|nossa|mon|ma|notre|que|donde|onde|où|che|y|e|et|com|con|sem|sin|avec|sans|mit|ohne|met|zonder|z|bez|with|m[uú]sica|musique|musica|voz|voix|voce|ritmo|rythme|ton[oe]?|clima|ambiente|ambiance|trilha|narra\p{L}*|legendas?|subt[ií]tulos?|sous-titres|sottotitoli|letras?|textos?|t[ií]tulos?|gr[aá]ficos?|transi\p{L}*|efe(?:ct|it)os?|conversa\p{L}*|debate|muy|muito|très|molto|tão|tan)(?![\p{L}]))[\p{L}\p{N}'’-]+){0,3}?\s+`
const CLIMA = String.raw`(?!\s*(?:,|y|e|et)\s*(?:muy\s+|muito\s+)?(?:alegr|divertid|din[aâá]mic|en[eé]rgic|energ|feli[zc]|empolgante|content|vibrante|motivador|joyeu|allegr|gioios))`
const OBRA_M = String.raw`(?:corto(?:metrajes?|s)?|largometrajes?|curtas?(?:[- ]metrage(?:m|ns))?|longas?[- ]metrage(?:m|ns)|films?|filmes?|v[ií]deos?|clip(?:e?s)?|clipe|shorts?|reels?|cuentos?|contos?|cap[ií]tulos?|epis[oó]dios?|tr[aá]iler(?:e?s)?|an[uú]ncios?|comercia(?:l|les|is)|personajes?|personage(?:m|ns))`
const OBRA_F = String.raw`(?:pel[ií]culas?|hist[oó]ri(?:a|as|nha|nhas)|historietas?|f[aá]bulas?|s[eé]ries?|aventuras?|web[- ]?s[eé]ries?|personagens?)`
const OBRA_FR_M = String.raw`(?:(?:courts?|moyens?|longs?)[- ]m[eé]trages?|films?|clips?|contes?|[eé]pisodes?|dessins?|personnages?|shorts?)`
const OBRA_FR_F = String.raw`(?:vid[eé]os?|histoires?|s[eé]ries?|fables?|aventures?)`
const OBRA_IT = String.raw`(?:cortometragg(?:io|i)|cort[oi]|films?|video|raccont[oi]|episodi?o?|clip|personaggi?o?|shorts?|stori[ae]|fiab[ae]|favol[ae]|serie|puntat[ae])`
const OBRA_DE = String.raw`(?:[\p{L}-]*(?:film|video|clip|serie|geschichte|märchen|folge|figur|charakter|short|spot|abenteuer)\p{L}*)`
const OBRA_NL = String.raw`(?:[\p{L}-]*(?:film|video|clip|verhaal|verhalen|serie|short|aflevering|personage|figur)\p{L}*)`
const OBRA_PL = String.raw`(?:film\p{L}*|krótkometraż\p{L}*|bajk\p{L}*|bajec\p{L}*|wideo|klip\p{L}*|histori\p{L}*|serial\p{L}*|seri[aęi]|opowieś\p{L}*|short\p{L}*|spot\p{L}*|postaci\p{L}*)`
/** A obra é animada, em qualquer das línguas da casa e nas dos países que compram. */
export const PEDE_ANIMADO_2612: readonly RegExp[] = [
  inteira2612(String.raw`${OBRA_M}${ENTRE}animados?${CLIMA}|${OBRA_F}${ENTRE}animadas?${CLIMA}|animad[oa]s?\s+(?:en\s+|em\s+)?(?:3-?d|2-?d|tres\s+dimensiones|três\s+dimensões)|[23]-?d\s+animad[oa]s?`), // es · pt
  inteira2612(String.raw`(?:${OBRA_FR_M}${ENTRE}animés?|${OBRA_FR_F}${ENTRE}animées?)(?!\s+(?:par|d['’]))|anim[eé]e?s?\s+en\s+[23]-?d`), // fr
  inteira2612(String.raw`${OBRA_IT}${ENTRE}animat[oaie](?!\s+d[ai])|animat[oaie]\s+in\s+[23]-?d`), // it
  inteira2612(String.raw`animiert(?:e[rsnm]?)?(?:\s+[\p{L}-]+){0,3}?\s+${OBRA_DE}|animiert(?:e[rsnm]?)?\s+(?:in|im)\s+[23]-?d|zeichentrick\p{L}*|trickfilm\p{L}*|animations(?:video|stil|serie|kurzfilm|clip|look)\p{L}*`), // de
  inteira2612(String.raw`geanimeerde?(?:\s+[\p{L}-]+){0,3}?\s+${OBRA_NL}|${OBRA_NL}\s+geanimeerd|animatie(?:film|video|serie|stijl)\p{L}*|tekenfilm\p{L}*`), // nl
  inteira2612(String.raw`${OBRA_PL}(?:\s+[\p{L}-]+){0,3}?\s+animowan\p{L}*|animowan\p{L}*(?:\s+[\p{L}-]+){0,3}?\s+${OBRA_PL}|animacj[aęiąeo]\p{L}*(?!\s+(?:tekst|napis|liter|przejś)\p{L}*)|kresk[oó]wk\p{L}*`), // pl
  inteira2612(String.raw`(?<!(?:без|не|нет)\s)(?:анимационн\p{L}+|анимированн\p{L}+(?!\s+(?:титр|субтитр|текст|надпис|график)\p{L}*)|анимаци[яюией]\p{L}*|мульт(?:ик|фильм|сериал)\p{L}*)`), // ru
  inteira2612(String.raw`(?<!(?:без|не|немає)\s)(?:анімаційн\p{L}+|анімован\p{L}+(?!\s+(?:титр|субтитр|текст|напис|графік)\p{L}*)|анімаці[яюєії]\p{L}*|мульт(?:ик|фільм|серіал)\p{L}*)`), // uk
  inteira2612(String.raw`animasyon\p{L}*|çizgi\s+film\p{L}*`), // tr
  inteira2612(String.raw`anime(?:rad|ret|rt)\p{L}*(?:\s+[\p{L}-]+){0,2}?\s+\p{L}*(?:film|video|historia|historie|saga|serie|eventyr)\p{L}*|tecknad\p{L}*\s+\p{L}*film\p{L}*|tegnefilm\p{L}*|animoitu\p{L}*|animaatio\p{L}*|piirrett\p{L}*|piirroselokuv\p{L}*`), // sv · da · no · fi
  inteira2612(String.raw`anim(?:ovan|iran)\p{L}*(?:\s+[\p{L}-]+){0,2}?\s+(?:film|video|příběh|příbeh|pohádk|rozprávk|seriál|prič|pric|serij)\p{L}*|animacij\p{L}*|animuot\p{L}*|animēt\p{L}*|animációs\p{L}*|rajzfilm\p{L}*|desen\p{L}*\s+animat\p{L}*|film\p{L}*(?:\s+[\p{L}-]+){0,2}?\s+de\s+animație`), // cs · sk · hr · sl · sr · lt · lv · hu · ro
  inteira2612(String.raw`אנימציה|מונפש\p{L}*|מצויר(?:ת|ים|ות)?|(?:فيلم|فيديو|قصة|مسلسل)(?:\s+\p{L}+){0,3}?\s+متحرك\p{L}*|[أا]نيميشن|اینی\s?میٹڈ|अ?ऐनिमेशन|एनीमेटेड`), // he · ar · ur · hi
]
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
  return ESTILO_3D_2612 === 'public' && (jogadorDentroDoJogo2612(t) || PEDE_ANIMADO_2612.some((re) => re.test(t)) || (!ASSUNTO_2612.test(t) && PEDE_3D_2612.some((re) => re.test(t))))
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
