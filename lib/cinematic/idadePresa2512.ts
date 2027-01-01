// IDADE-PRESA-A-PESSOA-2512 [volta do Gemini 25/12: "The baker is eleven", "A baker at twelve opens", "Mara, who has worked hard since sunrise, is 12" e "Mara is ١٢" falavam] — as réguas de
// idade procuravam formas soltas; esta lê CADA número de 1 a 17 (algarismo, por extenso, de qualquer escrita) e pergunta a quem ele está preso. Preso a gente (nome, pronome, papel, "who") = idade.
// Preso a coisa, medida ou hora ("is 12 minutes away", "the clock is twelve", "opens at five", "gate 12") = não. Na dúvida depois de "is", é idade.
// Quem chama entrega o texto já sem os números de produção ("15 seconds", "Step 1") e só chama quando quem fala é gente ou criatura com forma de gente: idade de bicho não é idade de gente.
const VALOR: Record<string, number> = Object.fromEntries('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen'.split(' ').map((w, i) => [w, i + 1]))
/** Algarismo de outra escrita vira o nosso: "١٢" e "१२" são 12. Largura cheia e letra especial saem no NFKC. */
const ZEROS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810]
/** Milhares de espaços seguidos custavam segundos às réguas: três ou mais viram dois. Não muda palavra, número nem linha. */
export const semEspacoSobrando2512 = (t: string): string => t.replace(/[^\S\n]{3,}/gu, '  ').replace(/(?:[^\S\n]*\n){3,}/gu, '\n\n')
export const algarismosComuns2512 = (t: string): string => semEspacoSobrando2512(t.normalize('NFKC')).replace(/(?![0-9])\p{Nd}/gu, (c) => { const p = c.codePointAt(0) as number, z = ZEROS.find((x) => p >= x && p <= x + 9); return z === undefined ? c : String(p - z) })

// ── o número por extenso é lido INTEIRO [volta do GPT 25/12: "trente-deux ans" virava "deux ans"]: a dezena antes, com hífen ou com espaço, faz dele um adulto
const DEZENA = '(?:vingts?|trente|quarante|cinquante|soixante|dix|cent|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|vinte|trinta|quarenta|cinquenta|sessenta|oitenta|cento|venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta|dwadzie[śs]cia|trzydzie[śs]ci|czterdzie[śs]ci|\\p{L}+dziesi[ąa]t|sto|zwanzig|drei(?:ß|ss)ig|\\p{L}+zig|twintig|dertig|\\p{L}+tig|hundert|honderd)'
const DEZENA_EN = '(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)'
const UNIDADE_EN = '(?:one|two|three|four|five|six|seven|eight|nine|[1-9](?!\\d))'
/** Não há dezena antes. Em inglês, "twenty seven-year-olds" e "twenty twelve year olds" são vinte crianças: só "twenty-seven" e "twenty seven" formam um número. */
export const SEM_DEZENA_2512 = '(?<!(?<!\\p{L})' + DEZENA + '(?:[\\s-]+(?:et|y|e|und|en|i)(?=[\\s-]))?[\\s-]+)(?<!(?<!\\p{L})' + DEZENA_EN + '-)(?<!(?<!\\p{L})' + DEZENA_EN + '\\s+(?:and\\s+)?(?=' + UNIDADE_EN + '(?!\\p{L}|-year)))'
const DIGITO = '(?<![\\p{N}.,])(?:1[0-7]|[1-9])'
const FIM_L = '(?![\\p{L}\\p{M}])', INI = '(?<![\\p{L}\\p{M}])'
/** Cada língua: os números de 1 a 17 dela e a palavra de anos. 18 em diante não está em lista nenhuma. */
const IDADES_DE_FORA: readonly RegExp[] = [
  // chinês e japonês: 十二岁, 12歳. 十八 e 三十二 não entram
  '(?<![〇一二三四五六七八九十百])(?:十[一二三四五六七]?|[一二三四五六七八九两兩])\\s*(?:岁|歲|歳|才)|' + DIGITO + '\\s*(?:岁|歲|歳|才)',
  // coreano: 열두 살, 십이 세, 12살
  '(?<!(?:스물|스무|서른|마흔|쉰|예순|일흔|여든|아흔|열)\\s?)(?:열\\s?(?:한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱)?|한|두|세|네|다섯|여섯|일곱|여덟|아홉)\\s*살|(?<![일이삼사오육칠팔구십백])(?:십[일이삼사오육칠]?|[일이삼사오육칠팔구])\\s*세' + FIM_L + '|' + DIGITO + '\\s*(?:살|세)',
  // russo e ucraniano, em qualquer caso
  '(?<!(?:работа\\p{L}*|через|прошло|последние|стаж\\p{L}*|опыт\\p{L}*)\\s+)(?<!(?:двадцат|двадцят|тридцат|тридцят|сорок|пят[ьи]десят|п[’\']?ятдесят|шест[ьи]десят|шістдесят|сем[ьи]десят|сімдесят|вос[ье]м[ьи]десят|вісімдесят|девяност|сто)\\p{L}{0,3}[\\s-]+)' + INI + '(?:од(?:ин|ного|ному)|дв[аеух]{1,2}|тр[иіёех]{1,2}|четыр\\p{L}{1,2}|чотир\\p{L}{1,2}|(?:пят|п[’\']?ят|шест|шіст|сем|сім|вос[ье]м|вісім|девят|дев[’\']?ят|десят)\\p{L}{0,3}|(?:один|дв[еа]|три|четыр|чотир|пят|п[’\']?ят|шест|шіст|сем|сім)надцят?\\p{L}{0,3}|(?:один|две|три|четыр|пят|шест|сем)надцат\\p{L}{0,3})\\s+(?:лет|года?|годик\\p{L}*|рік|рок[иів]{1,2})' + FIM_L + '(?!\\s+(?:назад|тому))|' + INI + '(?:ему|ей|мне|им|йому|їй|(?!(?:кот|щенк|дерев|вину|сыр|магазин|ресторан|завод|город|проект|канал|сайт|бизнес|брак|дом|музе|театр|клуб|бар|фильм|кажд|эт|цел|нов)\\p{L}*)\\p{L}{3,}[ую](?:\\s+(?:в|на|из|с)\\s+\\p{L}+)?|(?!(?:собак|кошк|книг|групп|церкв|фабрик|машин|дружб|компани|пекарн|школ|фирм|кофейн|гостиниц|неделе|паре|связи|уже|еще)\\p{L}*)\\p{L}{3,}[еи](?=\\s+(?:всего|только|уже)\\s+год))\\s+(?:(?:всего|только|уже|ещё|еще|почти|лише|вже)\\s+)?(?:(?:один|полтора|півтора)\\s+)?(?:год|года|рік|року)' + FIM_L + '(?!\\s+(?:назад|тому))|' + INI + 'годик\\p{L}*|' + DIGITO + '\\s*(?:лет|год|года|рік|рок[иів]{1,2})' + FIM_L,
  // árabe: 12 سنة, عمرها 12, "سنوات" (de 3 a 10), اثنتي عشرة سنة. ثماني عشرة (18) e تسع عشرة (19) não entram
  DIGITO + '\\s*(?:سنة|سنوات|عام[اًا]*|أعوام)|(?:عمره|عمرها|عمري)\\s*' + DIGITO + '(?![\\p{N}])|(?<!(?:منذ|خلال|بعد|قبل|لمدة|خبرة|خبره)\\s+(?:\\p{L}+\\s+)?)(?:ثلاث|أربع|خمس|ست|سبع|ثماني|ثمان|تسع|عشر)[ةه]?\\s+(?:سنوات|أعوام|سنين)|(?<!(?:^|[.؛!؟:\\n]|،)\\s*(?:المخبز|المتجر|المحل|الشركة|المطعم|المدينة|المقهى|المدرسة|المصنع|البيت|المشروع|السيارة|المتحف|الكلب|القطة|الفيلم|الكتاب|الشجرة|الفرقة|القط|الحصان)[\\s،]+(?:(?!(?:يقول|تقول|قال|قالت|أعلن|أعلنت|إن|أن)(?!\\p{L}))\\p{L}+[\\s،]+){0,5})(?:عمره|عمرها|عمري|من\\s+العمر|بعمر|في\\s+عمر)\\s+(?:\\p{L}+\\s+)?(?:سنة|عام|سنتان|سنتين|عامان|عامين)' + FIM_L + '(?<!(?:و\\p{L}+|عشر\\p{L}*|\\p{L}+ون|\\p{L}+ين|مئة|مائة)\\s+(?:سنة|عام))|(?:إحدى|أحد|اثن\\p{L}{1,2}|ثلاث[ةه]?|أربع[ةه]?|خمس[ةه]?|ست[ةه]?|سبع[ةه]?)\\s+عشر[ةه]?\\s+(?:سنة|عام[اًا]*)',
  // hebraico: בת 12, בן שתים עשרה. שמונה עשרה (18) e תשע עשרה (19) não entram
  INI + '(?:בת|בן|בני|בנות)\\s+(?:' + DIGITO + '(?![\\p{N}])|(?:אחת|אחד|שתים|שתיים|שניים|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה)[\\s־-]+עשרה?' + FIM_L + '|(?:שנה|שנתיים|שלוש|ארבע|חמש|שש|שבע|שמונה|תשע|עשר)' + FIM_L + '(?![\\s־-]+עשר))',
  // hindi: 12 साल, बारह साल
  '(?:' + DIGITO + '|' + INI + '(?:एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|पन्द्रह|सोलह|सत्रह))\\s*(?:साल|वर्ष)',
  INI + SEM_DEZENA_2512 + '(?:cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)\\s+anni' + FIM_L,
  INI + SEM_DEZENA_2512 + '(?:f[üu]nf|sechs|sieben|acht|neun|zehn|elf|zw[öo]lf|dreizehn|vierzehn|f[üu]nfzehn|sechzehn|siebzehn)\\s+Jahren?' + FIM_L,
  INI + SEM_DEZENA_2512 + '(?<!(?:depuis|pendant|apr[èe]s|dans|en|il\\s+y\\s+a)\\s+)(?:dix[\\s-]sept|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize)\\s+ans' + FIM_L + '(?!\\s+(?:de|d[’\'])\\s*(?:carri[èe]re|m[ée]tier|service|mariage|travail|exp[ée]rience))',
  INI + SEM_DEZENA_2512 + '(?:vijf|zes|zeven|acht|negen|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien)\\s+jaar' + FIM_L,
  INI + SEM_DEZENA_2512 + '(?:pi[ęe][ćc]|sze[śs][ćc]|siedem|osiem|dziewi[ęe][ćc]|dziesi[ęe][ćc]|jedena[śs]cie|dwana[śs]cie|trzyna[śs]cie|czterna[śs]cie|pi[ęe]tna[śs]cie|szesna[śs]cie|siedemna[śs]cie)\\s+lat' + FIM_L,
  INI + SEM_DEZENA_2512 + '(?:\\d|1[0-7]|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)\\s+years?\\s+young' + FIM_L,
].map((r) => new RegExp(r, 'iu'))
// ── as línguas que flexionam um, dois e poucos [volta do GPT 25/12: "عمرها سنتان"]. Número pequeno também conta TEMPO ("há dois anos", "rok temu"), então aqui só vale com a ligação de idade
// da língua ("ma dwa lata", "je jí rok", "elle a un an", "zwei Jahre alt"). Lido no texto sem acento.
// "tem um ano DE IDADE" é idade (a regra própria, mais abaixo); "tem um ano de experiência" é tempo [volta do GPT 25/12]
const DE_IDADE = '\\s+(?:de|di|d)\\s*[’\']?\\s*(?:idade|edad|eta|age|vida|vie|vita)(?![\\p{L}])'
// Depois dos anos vem o fim ou uma ligação. Um substantivo ali diz de que são os anos ("ma dwa lata pracy", "has un an de contrat", "tem 1 ano de experiência"): é tempo [volta do Gemini 25/12]
// "um ano E MEIO de experiência", "um ano E DOIS MESES de contrato": a fração faz parte da conta; o que decide é o que vem depois dela [volta do GPT 26/12]
const FRACAO = '\\s+(?:e|y|et|i|a|und|en|and)\\s+(?:meio|meia|medio|media|demie?|mezz[oa]|po[lł]|po[lł]owa|half|halb|halve|(?:\\p{L}+|\\d{1,2})\\s+(?:mes(?:es)?|mois|mes[ei]|semanas?|semaines?|settiman[ae]|dias?|jours?|giorni|monate?n?|wochen?|maand(?:en)?|weken|miesi\\p{L}*|mesic\\p{L}*|months?|weeks?))(?![\\p{L}])'
// "cumple un año EN ABRIL" é idade; "tiene un año EN LA EMPRESA", "en su puesto", "en Madrid" é tempo de casa [volta do GPT 26/12]. "en" só liga idade com data, estação ou retrato. "que" depois dos anos conta tempo.
const QUANDO_EN = '(?:(?:el|la|los|las|le|les|este|esta|estos|estas|ce|cette|ces|un|una|unos|unas|dos|tres|pocos|pocas|quelques|deux|trois|plena?|mi|su|sa|son)\\s+){0,2}(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep?tiembre|octubre|noviembre|diciembre|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|primavera|verano|otono|invierno|printemps|ete|automne|hiver|navidad|noel|semanas?|dias?|meses|mes|semaines?|jours?|mois|\\d{4}|fotos?|imagen|images?|photos?|retrato|portrait|video|escena|scene|pelicula|film|momento|moment)(?![\\p{L}])'
const DEPOIS_DOS_ANOS = '(?=\\s*(?:$|[.,;:!?()\\[\\]"”»—–\\n]|-\\s)|\\s+(?:e|i|y|et|a(?!\\s+(?:frente|cargo|servico))|en(?=\\s+' + QUANDO_EN + ')|und|and|oraz|ale|lecz|mas|mais|pero|ma|maar|aber|but|gdy|kiedy|kdyz|ked|quando|cuando|quand|als|wenn|when|who|ktor\\p{L}*|kter\\p{L}*|apenas|so|solo|tylko|dopiero|seulement|hoje|hoy|oggi|heute|vandaag|ontem|ayer|hier|ieri|agora|ahora|maintenant|adesso|wczoraj|teraz|vcera|dzis|dnes|today|now|she|he|her|his|ela|ele|ella|el|elle|il|lei|lui|ona|on|sie|er|zij|hij|meio|medio|mezzo|demi|pol|half)(?![\\p{L}]))'
const DE_TRABALHO = '(?:(?!' + FRACAO + ')' + DEPOIS_DOS_ANOS + '|(?=' + FRACAO + DEPOIS_DOS_ANOS + '))'
const TCHECO = '(?:jeden|jedna|dva|dve|tri|ctyri|stvri|styri|pet|pat|sest|sedm|sedem|osm|osem|devet|devat|deset|desat|(?:jede|dva|tri|ctr|str|pat|sest|sedm|sedem)n?a(?:ct|st)|1[0-7]|[1-9])'
const FLEXAO_SEM_ACENTO: readonly RegExp[] = [
  INI + '(?:ma|maja|mam|mial|miala|mialo|skonczyla?|ukonczyla?|konczy)\\s+(?:(?:tylko|dopiero|juz|prawie|zaledwie|niecale)\\s+)?(?:(?:jeden|po[lł]tora|dwa|trzy|cztery|[1-4])\\s+)?(?:rok|roku|roczek|lata|latka)' + FIM_L + DE_TRABALHO,
  INI + '(?:je|jsou|bylo|budou|bude|byly|su|boli)\\s+(?:ji|jej|mu|mi|jim|im|\\p{L}{3,}(?:ovi|u|e|i))\\s+(?:(?:jen|teprve|uz|skoro|asi|iba|len)\\s+)?(?:' + TCHECO + '\\s+)?(?:rok|roky|roku|roka|rokov|let|roc(?:ek|ik))' + FIM_L + DE_TRABALHO,
  INI + '\\p{L}{3,}(?:ovi|i|e|u)(?:\\s+\\p{L}{3,})?\\s+(?:je|jsou|bylo|su)\\s+(?:(?:jen|teprve|uz|asi|len)\\s+)?' + TCHECO + '\\s+(?:rok|roky|roku|rokov|let)' + FIM_L + DE_TRABALHO,
  INI + '(?:ma|mal|mala)\\s+(?:(?:len|iba|uz|skoro|jen|teprve)\\s+)?' + TCHECO + '\\s+(?:rok|roky|roku|roka|rokov|let)' + FIM_L + DE_TRABALHO,
  INI + SEM_DEZENA_2512 + '(?:ein|eineinhalb|anderthalb|zwei|drei|vier|[1-4])\\s+jahre?\\s+alt' + FIM_L,
  INI + SEM_DEZENA_2512 + '(?:een|anderhalf|twee|drie|vier|[1-4])\\s+jaar\\s+oud' + FIM_L,
  INI + '(?<!y\\s+)(?:a|aura|avait|fete|n[’\']a\\s+qu[’\'])\\s*(?:(?:seulement|a\\s+peine|deja|presque)\\s+)?(?:un|1)\\s+an(?:\\s+et\\s+demi)?' + FIM_L + DE_TRABALHO,
  INI + '(?:ha|aveva|compie|compira|compiuto)\\s+(?:(?:solo|appena|gia|quasi)\\s+)?(?:un|due|tre|quattro|1[0-7]|[1-9])\\s+ann[oi]' + FIM_L + DE_TRABALHO,
  INI + '(?:tiene|tenia|cumple|cumplio|cumplira|tem|tinha|fez|completa|completou)\\s+(?:(?:solo|so|apenas|ya|ja|casi|quase)\\s+)?(?:un|um|medio|meio|1)\\s+an[oh]o?' + FIM_L + DE_TRABALHO,
  // a idade dita com a palavra idade, sem verbo: "um ano de idade", "à l'âge de deux ans", "im Alter von zwei Jahren", "w wieku dwóch lat", "ve věku dvou let"
  INI + '(?<![\\p{N}.,])' + SEM_DEZENA_2512 + '(?:1[0-7]|[1-9]|un|uno|um|dos|dois|due|deux|tres|tre|trois|cuatro|quatro|quattro|quatre)\\s+(?:an[oh]?s?|anni|anno)' + DE_IDADE,
  INI + '(?:age|agee|edad|eta|idade)\\s+(?:de|di|d)\\s*[’\']?\\s*' + SEM_DEZENA_2512 + '(?:un|uno|um|dos|dois|due|deux|tres|tre|trois|cuatro|quatro|quattro|quatre|1[0-7]|[1-9])\\s+(?:an[oh]?s?|anni|anno)' + FIM_L,
  INI + '(?:im\\s+alter\\s+von|op\\s+de\\s+leeftijd\\s+van)\\s+(?:einem|zwei|drei|vier|een|twee|drie|1[0-7]|[1-9])\\s+(?:jahr(?:en)?|jaar)' + FIM_L,
  INI + 'w\\s+wieku\\s+(?:roku|(?:jednego|dwoch|trzech|czterech|pieciu|szesciu|siedmiu|osmiu|dziewieciu|dziesieciu|jedenastu|dwunastu|trzynastu|czternastu|pietnastu|szesnastu|siedemnastu|1[0-7]|[1-9])\\s+(?:roku|lat))' + FIM_L,
  INI + 've\\s+veku\\s+(?:roku|(?:jednoho|dvou|tri|ctyr|peti|sesti|sedmi|osmi|deviti|deseti|jedenacti|dvanacti|trinacti|ctrnacti|patnacti|sestnacti|sedmnacti|1[0-7]|[1-9])\\s+(?:roku|let))' + FIM_L,
].map((r) => new RegExp(r, 'iu'))
const semAcento2512 = (t: string): string => t.normalize('NFKD').replace(/\p{M}/gu, '')
/** Lista de coisas, bichos e relações que têm anos. O que não está nela conta como gente: na dúvida, recusa. "a loja tem um ano", "sklep ma rok", "Der Laden ist zwei Jahre alt", "магазину год": os anos são da coisa. "A dona DA loja tem um ano" fala da dona. */
const COISA_SEM_ACENTO = '(?:cachorr[oa]|cao|cadela|gat[oa]|cavalo|papagaio|passaro|arvore|filme|livro|banda|musica|blog|site|app|aplicativo|time|clube|igreja|fabrica|fazenda|sitio|bicicleta|moto|computador|celular|telefone|amizade|historia|parceria|sociedade|reforma|obra|pao|vinho|queijo|fermento|receita|perr[oa]|caballo|loro|arbol|pelicula|libro|grupo|cancion|iglesia|granja|ordenador|amistad|vino|queso|receta|noviazgo|acuerdo|chien|chienne|chat|chatte|cheval|arbre|film|livre|groupe|chanson|eglise|usine|ferme|velo|amitie|histoire|vin|fromage|recette|relation|cane|cagna|gatt[oa]|cavallo|albero|gruppo|canzone|chiesa|fabbrica|fattoria|bicicletta|amicizia|storia|formaggio|ricetta|relazione|pies|suczka|kot|kotka|kon|drzewo|ksiazka|zespol|kosciol|fabryka|rower|przyjazn|wino|ser|zwiazek|pes|fena|kocka|macka|kocour|kun|strom|kniha|kapela|kostol|kostel|tovaren|syr|vztah|psovi|kocce|macke|hund|hundin|katze|kater|pferd|baum|buch|band|kirche|fabrik|fahrrad|freundschaft|wein|kase|beziehung|hond|kat|poes|paard|boom|boek|kerk|fabriek|fiets|vriendschap|wijn|kaas|relatie|собаке|коту|кошке|щенку|дереву|фильму|книге|группе|церкви|фабрике|машине|дружбе|вину|сыру|shop|store|bakery|company|business|restaurant|cafe|bar|hotel|club|brand|channel|project|marriage|contract|loja|lojinha|empresa|padaria|restaurante|cidade|negocio|marca|escola|casamento|namoro|relacionamento|projeto|canal|contrato|casa|predio|carro|tienda|panaderia|ciudad|escuela|matrimonio|relacion|proyecto|edificio|coche|boulangerie|boutique|entreprise|magasin|societe|ville|ecole|mariage|projet|maison|voiture|panetteria|negozio|azienda|ristorante|citta|scuola|progetto|macchina|sklep|piekarnia|firma|restauracja|miasto|szkola|muzeum|klub|kawiarnia|projekt|malzenstwo|umowa|dom|samochod|obchod|pekarna|pekaren|pekarstvi|restaurace|restauracia|mesto|skola|podnik|kavarna|kaviaren|manzelstvi|manzelstvo|obchodu|pekarne|firme|restauraci|mestu|hotelu|podniku|skole|projektu|baru|klubu|laden|backerei|baeckerei|geschaft|geschaeft|stadt|schule|haus|ehe|auto|winkel|bakkerij|bedrijf|stad|huis|huwelijk|school|museum|магазину|пекарне|ресторану|компании|заводу|городу|кафе|проекту|каналу|сайту|бизнесу|браку|дому|музею|театру|клубу|бару|школе|крамниці|магазинові|закладу|місту)'
const E_COISA = new RegExp('^' + COISA_SEM_ACENTO + '$', 'iu')
const INGLES_COMPOSTO = /^(?:shop|store|bakery|company|business|restaurant|cafe|bar|hotel|club|brand|channel|project|marriage|contract|school|museum|film|studio)$/iu
const PREPOSICAO = /^(?:da|do|das|dos|de|del|della|dello|dell|di|du|des|d|van|von|vom|zur?|zum|z|ze|w|we|na|no|v|ve|od|do|of|at|in|on|from|for|with|en|dans|chez|nel|nella|em|bei|im|com|con|avec|mit|met|s|se|sob|para|pour|per|в|на|из|у|от|с)$/iu
const ARTIGO = /^(?:o|a|os|as|um|uma|el|la|los|las|un|una|une|le|les|l|il|lo|gli|the|an|der|die|das|dem|den|ein|eine|einer|de|het|een)$/iu
const GENITIVO = /^(?:obchodu|pekarne|restauraci|mestu|hotelu|podniku|skole|projektu|baru|klubu)$/iu
const RELATIVO = /^(?:that|which|que|qui|che|ktor\p{L}*|kter\p{L}*|co|die|das|der|dat|wat)$/iu
const DE_VERBO = /^(?:tem|tinha|fez|completou|completa|tiene|tenia|cumple|cumplio|cumplira|a|aura|avait|fete|n|qu|ha|aveva|compie|compira|compiuto|ma|maja|mam|mial\p{L}*|je|jsou|su|bylo|ist|is|war|was|has|so|solo|tylko|dopiero|ja|ya|juz|uz|gia|deja|schon|al|apenas|quase|casi|quasi|presque|prawie|skoro|only|just|now|agora|hoje|hoy|jen|len|teprve|iba|только|уже|всего)$/iu
/** "a loja informa QUE Ana…": depois de verbo de dizer, o sujeito é o da oração nova. */
const DIZER = /^(?:diz|disse|dizem|informa|informou|conta|contou|anuncia|anunciou|avisa|avisou|afirma|afirmou|revela|revelou|explica|explicou|garante|confirma|confirmou|sabe|acha|mostra|jura|dice|dijo|informo|cuenta|conto|anuncio|avisa|aviso|asegura|sabe|muestra|dit|annonce|annonca|informe|raconte|explique|affirme|sait|montre|racconta|annuncia|spiega|afferma|mostra|mowi|powiedzial\p{L}*|informuje|oglasza|twierdzi|wie|rika|rekl\p{L}*|oznamuje|tvrdi|hovori|povedal\p{L}*|sagt|sagte|meldet|erzahlt|behauptet|weiss|zegt|zei|meldt|vertelt|weet|says|said|announces|tells|claims|knows|shows)$/iu
const COMPLETIVA = /^(?:que|qu|che|ze|dass|das|dat|that)$/iu
const POSSESSIVO = /^(?:minha|meu|nossa|nosso|sua|seu|tua|teu|est[ae]|ess[ae]|aquel[ae]|mi|su|tu|nuestr[ao]|es[ao]|ma|mon|ta|ton|son|sa|notre|votre|leur|cette|ce|mia|mio|sua|suo|nostr[ao]|questo|questa|moj\p{L}*|nasz\p{L}*|t[ae]n?|mein\p{L}*|sein\p{L}*|ihr\p{L}*|unser\p{L}*|diese\p{L}*|onze|mijn|zijn|haar|deze|nas\p{L}*|muj|my|our|his|her|their)$/iu
/** Os anos são de uma COISA? Acha o SUJEITO [voltas do Gemini e do GPT 25/12], nesta ordem: a frase; o inciso entre vírgulas ou parênteses, que não troca o sujeito ("a loja, que fica em Lisboa, tem…"); a oração
 *  nova, que troca ("a loja informa que Ana tem…", "a loja fechou e Ana tem…"); e o núcleo, com adjetivo, posse e lugar em volta. "A dona da loja" e "na loja, a padeira" falam de gente. */
/** O verbo da idade já está no trecho achado ("tem um ano")? Então o verbo que sobra antes dele é da relativa: em "a loja que a Ana TINHA tem um ano" quem tem um ano é a loja [ressalva do GPT e do Gemini 26/12]. */
const VERBO_DA_IDADE = /^(?:tem|tinha|fez|completou|completa|tiene|tenia|cumple|cumplio|cumplira|a|aura|avait|fete|n|ha|aveva|compie|compira|compiuto|ma|maja|mam|mial\p{L}*|je|jsou|su|bylo|ist|is|war|was|has)$/iu
function sujeitoEDeCoisa(antes: string, achado = ''): boolean {
  const temVerbo = VERBO_DA_IDADE.test(/\p{L}+/u.exec(achado)?.[0] ?? '')
  const frase = (antes.split(/[.;:!?\n"“”«»]/u).pop() ?? '').replace(/['’]/gu, ' ')
  const semVerbo = (t: string): string => { let w = t.trimEnd(), a = ''; while (w !== a) { a = w; const m = /(?:^|[\s,()—–])(\p{L}+)$/u.exec(w); if (m && DE_VERBO.test(m[1]) && !(temVerbo && VERBO_DA_IDADE.test(m[1]))) w = w.slice(0, w.length - m[1].length).trimEnd() } return w }
  const base = semVerbo(frase), cruas = base.split(/[,()—–]|\s-\s/u).map((x) => x.trim())
  // "informuje, że sklep…": quando a vírgula vem antes do "que" do verbo de dizer, ele não faz parte do sujeito
  const partes = cruas.map((x, n) => (n > 0 && (/^(?:ze|dass)\s/iu.test(x) || cruas[n - 1].split(/\s+/u).some(PEDE_QUE)) ? x.replace(/^\p{L}+\s+(?=\p{L})/u, (m) => (COMPLETIVA.test(m.trim()) ? '' : m)) : x))
  if (partes.length > 1 && partes[partes.length - 1] === '') { // o verbo vem logo depois de um inciso: o sujeito está antes dele
    const antesDoInciso = partes.slice(0, -1).filter(Boolean).slice(0, -1).reverse()
    const dono = antesDoInciso.map((x) => ultimaOracao(x).trim()).filter(Boolean).find((x) => { const w = x.split(/\s+/u); return !(RELATIVO.test(w[0]) && !(ARTIGO.test(w[0]) && /^\p{Lu}/u.test(w[1] ?? ''))) && (ARTIGO.test(w[0]) || POSSESSIVO.test(w[0]) || /^\p{Lu}/u.test(w[0])) && !(PREPOSICAO.test(w[0]) && !ARTIGO.test(w[0])) })
    return dono !== undefined && daOracao(dono)
  }
  return daOracao(partes[partes.length - 1])
}
function daOracao(texto: string): boolean {
  // "el proyecto de Ana y Luis": os dois são donos da mesma coisa
  const junto = texto.replace(/(?<=(?<![\p{L}])(?:da|do|de|del|della|di|von|van|of|du)\s+\p{Lu}\p{L}+)\s+(?:e|y|et|i|und|and|en)\s+(?=\p{Lu}\p{L}+(?:\s+\p{L}+)?\s*$)/u, ' ')
  return doSujeito(ultimaOracao(junto).split(/\s+/u).filter(Boolean))
}
const PRONOME_SUJEITO = /^(?:ela|ele|ella|el|elle|il|lei|lui|sie|er|zij|hij|she|he|elas|eles)$/iu
/** O que abre a oração sem ser o sujeito [volta do GPT 26/12]: horário ("à tarde", "das 14 às 18", sem acento "a tarde"), advérbio ("agora") e lugar ("na padaria"). Tirado isso, aparece quem é o sujeito, ou ninguém. */
const HORARIO = '(?:manhas?|tardes?|noites?|madrugadas?|meio[ -]dia|dias?|semanas?|mes|domingos?|sabados?|segundas?|tercas?|quartas?|quintas?|sextas?|verao|inverno|mananas?|noches?|mediodia|lunes|martes|miercoles|jueves|viernes|verano|invierno|matins?|soirs?|nuits?|apres[ -]midi|midi|jours?|dimanches?|lundis?|mardis?|mercredis?|jeudis?|vendredis?|samedis?|ete|hiver|mattin[ae]|pomeriggi?o?|ser[ae]|nott[ei]|giorn[oi]|domeniche?a?|lunedi|martedi|mercoledi|giovedi|venerdi|sabat[oi]|estate|inverno|morgens?|mittags?|abends?|nachts?|sonntags?|montags?|samstags?|ochtends?|middags?|avonds?|zondags?|maandags?|zaterdags?)(?:[ -]feiras?)?(?:\\s+(?:passad[ao]s?|pasad[ao]s?|scors[ao]|dernier[e]?))?'
const ADJUNTO = new RegExp('^(?:(?:(?:a|as|ao|aos|o|os|de|da|do|das|dos|na|no|nas|nos|em|por|pela|pelas|tod[ao]s?|cada|la|las|el|los|al|en|por|le|les|au|aux|du|chaque|tous|il|i|alle|di|del|della|ogni|am|im|in|jeden|der|den|die|op|elke|s)\\s+){0,3}(?:' + HORARIO + '|\\d{1,2}(?:[:h]\\d{0,2})?(?:\\s*horas?)?)|agora|hoje|ontem|amanha|depois|entao|ainda|sempre|tambem|aqui|ali|cedo|finalmente|ahora|hoy|ayer|luego|entonces|siempre|tambien|maintenant|aujourd\\s+hui|hier|puis|alors|toujours|aussi|ora|adesso|oggi|ieri|poi|sempre|anche|jetzt|heute|gestern|dann|nu|vandaag|gisteren|dan|ist|war|is)(?![\\p{L}])\\s*', 'iu')
/** Só horário e advérbio: "fez um ano ONTEM que…", "fez um ano ONTEM DE MANHÃ que…". */
const semHorario = (t: string): string => { let r = t.trim(), a = ''; while (r !== a) { a = r; r = r.replace(ADJUNTO, '').trim() } return r }
/** O que vem depois dos anos, sem a fração e sem o advérbio. */
const oQueContam = (depois: string): string => semHorario(depois.split(/[.;:!?\n]/u)[0].replace(new RegExp('^' + FRACAO, 'iu'), ''))
function semAdjuntos(t: string): string {
  let r = t.trim(), a = ''
  while (r !== a) {
    a = r; r = r.replace(ADJUNTO, '').trim()
    const w = r.split(/\s+/u)
    if (w.length > 1 && PREPOSICAO.test(w[0]) && !(ARTIGO.test(w[0]) && !/^(?:en|un)$/iu.test(w[0]))) { let n = ARTIGO.test(w[1]) || POSSESSIVO.test(w[1]) ? 3 : 2; if (/^(?:sao|santa|santo|san|saint|new|nova|los|las|buenos|rio)$/iu.test(w[n - 1] ?? '')) n += 1; r = w.slice(n).join(' ') }
  }
  return r
}
/** "ontem fez UM ANO QUE abri a loja", "hoje tem um ano que…": sem sujeito e com "que" logo depois, os anos são tempo. */
const TEMPO_IMPESSOAL = /^(?:tem|tinha|fez|completa|completou|tiene|tenia|cumple|cumplio|ha|aveva)(?![\p{L}])/iu
const contaTempo = (antes: string, achado: string, depois: string): boolean => TEMPO_IMPESSOAL.test(achado.trim()) && /^(?:que|qu|che|desde|dalla|dal|da|do|das|dos|de|del|della)(?![\p{L}])/iu.test(oQueContam(depois)) && semAdjuntos((antes.split(/[.;:!?\n,()—–"“”«»]/u).pop() ?? '').replace(/(?<![\p{L}])(?:ja|ya|gia|so|apenas|e|y|mas|pero|ma)\s*$/iu, '')) === ''
/** "Ana tem um ano e meio A MAIS de experiência que Rui", "tiene un año MÁS que Luis", "elle a un an DE PLUS": é a diferença entre dois, não a idade de ninguém [volta do GPT 26/12]. "mais ou menos" é a idade
 *  por alto, "mas" em português e "mais" em francês são "porém": continuam idade. */
const COMPARA_PT = /^\s+(?:a\s+(?:mais|menos)|(?:mais|menos)(?!\s+ou\s+menos))(?![\p{L}])/iu, COMPARA_ES = /^\s+(?:mas|menos)(?!\s+o\s+menos)(?![\p{L}])/iu, COMPARA = /^\s+(?:de\s+(?:plus|moins)|(?:di|in)\s+(?:piu|meno)|mehr|weniger|alter|junger|meer|minder|ouder|jonger|wiecej|mniej|vic|mene|viac|menej|more|less|older|younger)(?![\p{L}])/iu
function comparaAnos(achado: string, depois: string): boolean {
  const r = depois.replace(new RegExp('^' + FRACAO, 'iu'), ''), v = achado.trim()
  return COMPARA.test(r) || (/^(?:tem|tinha|fez|completa|completou)(?![\p{L}])/iu.test(v) ? COMPARA_PT.test(r) : /^(?:tiene|tenia|cumple|cumplio|cumplira)(?![\p{L}])/iu.test(v) && COMPARA_ES.test(r))
}
/** "completa um ano hoje NA EMPRESA", "tem um ano agora COMO GERENTE", "tem um ano hoje DE CONTRATO": depois do advérbio, o complemento ainda diz que é tempo de casa. */
// "casa" e "chefe" sozinhos não provam emprego ("com a casa cheia de convidados", "com o chefe") [volta do GPT 26/12]: casa só em "de casa", e o cargo só depois de "como"
const CARGO = 'gerente|chefe|chef|jef[ea]|diret[oa]ra?|director[a]?|directeur|directrice|direttore|direttrice|respons[aá]vel|responsable|responsabile|capo|s[oó]ci[oa]|estagi[aá]ri[oa]|funcion[aá]ri[oa]|emplead[oa]|empregad[oa]|professora?|profesora?|manager'
const TRABALHO = 'trabalhos?|empregos?|empresas?|cargos?|contratos?|experiencia|equipes?|negocios?|firmas?|projet[oa]s?|carreiras?|profissao|servico|funcao|trabajos?|empleos?|puestos?|companias?|equipos?|oficio|proyectos?|carrera|profesion|servicio|entreprises?|postes?|metier|societes?|travail|emploi|equipe|service|boulot|lavoro|aziend[ae]|ditt[ae]|contratt[oi]|esperienza|squadra|mestiere|servizio'
/** Ligação + até três palavras quaisquer que não sejam outra ligação + o trabalho: artigo, possessivo, demonstrativo e adjetivo de qualquer língua cabem ali sem lista ("en ese puesto", "na nossa nova empresa"); "na festa da empresa" não, porque "da" abre outra coisa. */
const LIGA_2612 = 'na|no|nas|nos|n(?:est|ess|aquel)[ae]s?|d(?:est|ess|aquel)[ae]s?|numa?|pel[ao]s?|nell?[ao]?|sull?[ao]?|dall?[ao]?|presso|sur|chez|em|en|dans|in|da|do|das|dos|de|del|della|di|du|des|d|a|al|ao|aos|as|como|comme|com|con|avec|come|at|with'
/* "a" e "as" também são artigo ("com a nossa equipe"): abrem a ligação, mas não a repetem */
const TEMPO_DE_CASA = new RegExp('^(?:(?:a|al|ao)\\s+)?(?:frente\\s+(?:de|da|do|del|dos|das)|cargo\\s+(?:de|da|do|del)|' + LIGA_2612 + ')\\s*[’\']?\\s*(?:(?!(?:' + LIGA_2612.replace('|a|al|ao|aos|as|', '|al|ao|aos|') + '|e|y|et|und|and|ou)(?![\\p{L}]))\\p{L}+\\s*[’\']?\\s*){0,3}?(?:' + TRABALHO + ')(?![\\p{L}])', 'iu')
const TEMPO_NO_CARGO = new RegExp('^(?:(?:como|comme|come)\\s+(?:\\p{L}+\\s+){0,2}?(?:' + CARGO + ')|de\\s+(?:casa|estrada)(?=\\s*(?:$|,))|(?:trabalhando|trabajando|lavorando|travaillant|en\\s+travaillant|working|atuando|ejerciendo))(?![\\p{L}])', 'iu')
const contaTempoDeCasa = (depois: string): boolean => { const r = oQueContam(depois); return TEMPO_DE_CASA.test(r) || TEMPO_NO_CARGO.test(r) }
/** O pedaço da frase em que está o sujeito do verbo. "e", "y", "und" só abrem outro sujeito quando depois vem um: "a loja fechou e Ana tem…" é da Ana; "a loja que abre cedo e fecha tarde tem…" e "a loja fica em Lisboa
 *  e tem…" continuam da loja [volta do GPT 26/12]. O mesmo com "mas" e "quando" ("abriu ontem mas fecha cedo"). As conjunções eslavas, sem artigo para mostrar o sujeito, sempre abrem. */
function ultimaOracao(t: string): string {
  const cortes = [...t.matchAll(/(?<![\p{L}])(?:(e|y|et|und|and|en|but|mas|mais|pero|aber|maar|quando|cuando|when|quand|enquanto|porque|se|si|cuando|als|wenn)|i(?!\s+(?:do|da|de|dos|das|del|di|du|des|von|van)(?![\p{L}]))|ale|oraz|kiedy|kdyz)(?![\p{L}])/giu)].reverse()
  for (const c of cortes) {
    const cru = t.slice(c.index + c[0].length).trim(), resto = c[1] ? semAdjuntos(cru) : cru, p = resto.split(/\s+/u)[0] ?? ''
    if (!resto) continue
    if (!c[1] || ((ARTIGO.test(p) || POSSESSIVO.test(p) || PRONOME_SUJEITO.test(p) || /^\p{Lu}/u.test(p)) && !(c[1].toLowerCase() === 'en' && !/^(?:de|het|een|zij|hij)$/iu.test(p) && !(/^\p{Lu}/u.test(p) && /^\s*(?:de|het|een)\s/iu.test(t)) /* "en" é "e" em holandês e "em" em espanhol e francês */))) return resto
  }
  return t.replace(/(?<![\p{L}])(?:e|y|et|i|und|and|en|mas|pero|but|ale|oraz)\s*$/iu, '')
}
/** Verbo que pede "que": de dizer, da lista, ou qualquer um no passado ("descobriu", "reparou", "descubrió"). */
const PEDE_QUE = (x: string): boolean => DIZER.test(x) || (x.length >= 4 && !/^\p{Lu}/u.test(x) && !E_COISA.test(x) && /(?:ou|iu|eu|io|aram|eram|iram|aron|ieron)$/iu.test(x))
/** Só um nome, com artigo ou maiúscula, e com o que vem ligado por preposição: "Ana", "a padeira", "a filha da dona". "fica em Lisboa" começa por verbo: não é nome [volta do GPT 26/12]. */
function soUmNome(w: readonly string[]): boolean {
  let n = ARTIGO.test(w[0] ?? '') || POSSESSIVO.test(w[0] ?? '') ? 1 : 0
  if (!w[n] || (n === 0 && !/^\p{Lu}/u.test(w[0]))) return false
  for (n += 1; n < w.length;) { if (!PREPOSICAO.test(w[n])) return false; n += 1; if (ARTIGO.test(w[n] ?? '') || POSSESSIVO.test(w[n] ?? '')) n += 1; if (!w[n]) return false; n += 1 }
  return true
}
/** O "que" gruda no nome ou completa um verbo? [volta do GPT 26/12] "a loja que Ana diz ter aberto tem…" fala da loja; "a loja descobriu que a filha da dona tem…" fala da filha. */
function doSujeito(w: readonly string[]): boolean {
  const q = w.findIndex((x, n) => n > 0 && (COMPLETIVA.test(x) || (n === w.length - 1 && RELATIVO.test(x))))
  if (q < 0) { const d = w.findIndex((x, n) => n > 0 && DIZER.test(x)); return d > 0 ? doSujeito(w.slice(d + 1)) : nucleoDeCoisa(w, false) }
  const antes = w.slice(0, q), depois = w.slice(q + 1)
  if (!depois.length) // "…entra na loja que tem 1 ano": o relativo fala da palavra colada nele, com um adjetivo no máximo
    return antes.slice(-2).some((x, k, l) => E_COISA.test(x) && (k === l.length - 1 || !/^\p{Lu}/u.test(l[k + 1]) && !ARTIGO.test(l[k + 1]))) || nucleoDeCoisa(antes, true)
  if (antes.some((x, n) => n > 0 && PEDE_QUE(x)) || soUmNome(depois)) return doSujeito(depois)
  // "a loja que Ana abriu informa que a filha…": depois da relativa vem o verbo, e o "que" dele abre outro sujeito
  const m = depois.findIndex((x, n) => n > 0 && COMPLETIVA.test(x) && PEDE_QUE(depois[n - 1]) && (ARTIGO.test(depois[n + 1] ?? '') || POSSESSIVO.test(depois[n + 1] ?? '') || /^\p{Lu}/u.test(depois[n + 1] ?? '')))
  if (m > 0) return doSujeito(depois.slice(m + 1))
  return nucleoDeCoisa(antes, false)
}
function nucleoDeCoisa(w: readonly string[], relativo: boolean): boolean {
  const k = w.findIndex((x) => E_COISA.test(x))
  if (k < 0 || k > 3 || w.slice(0, k).some((x) => PREPOSICAO.test(x) && !(ARTIGO.test(x) && w.indexOf(x) === 0))) return false
  if (INGLES_COMPOSTO.test(w[k]) && /^(?:owner|assistant|clerk|girl|boy|boss|chef|cook|kid|staff|guard|(?!(?:mein|dein|sein|ihr|unser|euer|dies|jen|ein|kein)\p{L}*$)\p{L}{2,}(?:er|or|ist|ian))$/iu.test(w[k + 1] ?? '')) return false // "the shop owner"
  if (k > 0 && GENITIVO.test(w[k]) && !ARTIGO.test(w[k - 1])) return false // "majiteľka obchodu": a dona do comércio
  if (!relativo) return true
  for (let n = k + 1; n < w.length; n++) { // "a loja contratou Ana que…", "a loja contratou uma padeira que…": o relativo é da pessoa
    if (PREPOSICAO.test(w[n])) { n += w[n + 1] && ARTIGO.test(w[n + 1]) ? 2 : 1; continue }
    if (ARTIGO.test(w[n]) || /^\p{Lu}/u.test(w[n])) return false
  }
  return true
}
const flexaoDeGente = (u: string): boolean => FLEXAO_SEM_ACENTO.some((r) => [...u.matchAll(new RegExp(r.source, 'giu'))].some((m) => !contaTempoDeCasa(u.slice(m.index + m[0].length)) && !comparaAnos(m[0], u.slice(m.index + m[0].length)) && !contaTempo(u.slice(Math.max(0, m.index - 160), m.index), m[0], u.slice(m.index + m[0].length)) && !sujeitoEDeCoisa(u.slice(Math.max(0, m.index - 160), m.index), m[0]) && !new RegExp('^' + COISA_SEM_ACENTO + '(?![\\p{L}])', 'iu').test(m[0]) && !COISA_NO_MEIO.test(m[0]) && !new RegExp('^\\p{L}+\\s+' + COISA_SEM_ACENTO + '\\s+(?:je|jsou|bylo|su)(?![\\p{L}])', 'iu').test(m[0])))
/** Quando a própria regra começa pela pessoa no dativo ("firmě je rok", "je jí rok"). */
const COISA_NO_MEIO = new RegExp('^(?:je|jsou|bylo|bude|su)\\s+' + COISA_SEM_ACENTO + '(?![\\p{L}])', 'iu')
/** Idade de 1 a 17 em outra língua ou escrita, pelo VALOR: "Пекарю 45 лет", "三十二岁" e "trente-deux ans" são adultos. */
export const idadeDeOutraEscrita2512 = (texto: string): boolean => { const t = algarismosComuns2512(texto), u = semAcento2512(t); return IDADES_DE_FORA.some((r) => r.test(t)) || flexaoDeGente(u) }

/** O pedido é em inglês e tem palavra de outra escrita: a régua não a lê, então barra quando quem fala é gente. */
export const escritaEstranha2512 = (texto: string): boolean => /(?=\p{L})(?!\p{Script=Latin})/u.test(texto)

/** Quem abre um nome em inglês. UMA lista só [volta do Gemini 25/12: "His baker, twelve and shy" passava porque cada régua tinha a sua]: artigo, possessivo, demonstrativo e "Ana's". */
const DETERMINANTE = "(?:the|an?|this|that|these|those|our|my|his|her|their|your|its|whose|one|every|each|some|any|another|\\p{L}+['’]s?)"
const NUMERO = /(?<![\p{L}\p{N}$€£#%.,:/–-])(?<![\p{N}]\s?[-–/])(1[0-7]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?![\p{L}\p{N}%'’]|[.,:/]\d|(?:st|nd|rd|th)(?!\p{L}))/giu
const ADVERBIO = '(?:only|just|barely|almost|nearly|not\\s+quite|under|below|over|nearing|approaching|close\\s+to|(?:less|younger|older)\\s+than|still|now|already|about|around|maybe|perhaps|roughly|not\\s+yet|not\\s+even|merely|exactly|really|actually|currently|finally|officially|secretly|a\\s+mere|age|aged|at|of\\s+age)'
const ADV = '(?:\\s*,?\\s*' + ADVERBIO + ')*'
const SER = "(?:is|was|am|are|were|be|been|being|turns?|turned|turning|becomes?|became|becoming|reach(?:es|ed)?|hits|looks?|looked|seems?|seemed|acts?|acted|feels?|remains?)"
const LIGADO_POR_SER = new RegExp('(?<![\\p{L}\\p{N}])(' + SER + ')' + ADV + '\\s*$', 'iu')
const LIGADO_POR_APOSTROFO = new RegExp("(?<=\\p{L})['’](?:s|m|re)" + ADV + '\\s*$', 'iu')
const LIGADO_POR_AT = new RegExp('(?<![\\p{L}])at(?:\\s+(?:only|just|barely|almost|nearly|merely|a\\s+mere|about|around|age|the\\s+age\\s+of))*\\s*$', 'iu')

/** Depois do número vem o que se conta ou se mede: não é idade. Lista fechada. "years", "months" e "weeks" só com a coisa que duram. */
const ADJ = '(?:(?:more|other|extra|little|small|tiny|big|huge|short|long|full|whole|new|old|good|bad|different|simple|separate|adult|grown|best|main|clear|loud|quiet|easy|real)\\s+){0,2}'
const COISA_DEPOIS = new RegExp('^[\\s-]*(?:' + ADJ + "(?:hundred|thousand|million|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|nights?|times?|miles?|meters?|metres?|kilometers?|km|cm|mm|kg|feet|foot|inch(?:es)?|pounds?|lbs?|grams?|liters?|degrees|dollars|euros|bucks|cents|percent|scenes?|episodes?|chapters?|characters?|people|persons?|adults|men|women|friends|rivals|brothers|sisters|partners|strangers|customers|guests|cookies|eggs|facts|things|ways|halves|o['’]?\\s*clock)(?!\\p{L})|(?:points|stars?|shots?|frames?|parts?|pages?|lines?|words?|clips?|takes?|cuts?|angles?|bags?|bottles?|boxes|cups?|coins?|plates?|tickets|reasons|tips|questions|kinds?|types?|sorts?)(?!\\p{L})(?!\\s+(?:the|an?|his|her|their|its|my|our|him|them|it|me|us)(?!\\p{L}))|steps?\\s+(?:ahead|away|behind|from|closer|below|above)(?!\\p{L})|(?:years?|yrs?|months?|weeks?)\\s+(?:away|ago|late|later|early|long|sober|clean|of\\s+(?:experience|service|work|marriage|training|practice|sobriety)|(?:in|into)\\s+(?:the|a|this|his|her|their)\\s+(?:job|business|marriage|trade|career|role|past|future))(?!\\p{L}))", 'iu')
/** Distância e posição: "two tables away", "12 floors up", "three rows behind". A coisa e a direção são listas fechadas ("16 steps outside" continua idade). */
export const DISTANCIA_2512 = "\\s+(?:tables|seats|chairs|stools|desks|booths|doors|houses|rooms|blocks|steps|streets|miles|kilometers|meters|metres|feet|yards|inches|paces|minutes|hours|seconds|days|weeks|months|years|floors|levels|stories|flights(?:\\s+of\\s+stairs)?|rows|lanes|aisles|cabins|stops|stations|exits|towns|cars|spots|places|points|votes|laps|moves)\\s+(?:away|behind|ahead|down|up|over|back|below|above|apart|across|off|short|late|early|ago|later|left|closer|further|farther|deep|high|from|to\\s+the\\s+(?:left|right)|north|south|east|west)(?!\\p{L})"
const DISTANCIA_DEPOIS = new RegExp('^' + DISTANCIA_2512, 'iu')
const HORA_DEPOIS = /^\s*(?:o['’]?\s*clock|a\.?m\b|p\.?m\b|sharp|on\s+the\s+dot|thirty|fifteen|forty|in\s+the\s+(?:morning|afternoon|evening)|at\s+night|every\s+(?:day|morning|night|evening)|tonight|tomorrow)(?![\p{L}])/iu
/** "one" é artigo ou pronome quase sempre: só é idade quando depois dele a frase acaba ou segue com conjunção, tempo ou verbo auxiliar. */
const FIM_OU_LIGACAO = /^\s*(?:$|[.,;:!?)\]"”—–-]|(?:and|but|or|so|yet|when|while|who|with|in|at|on|by|to|as|if|because|today|tomorrow|now|already|this|next|he|she|they|can|could|will|would|may|might|must|should|does|did|had|has|is|was)(?![\p{L}]))/iu
/** O sujeito de "is 12" é coisa: "the clock is twelve", "the score is 3", "the price was 9". */
const SUJEITO_COISA = new RegExp(String.raw`(?<![\p{L}])(?:clock|jury|vote|team|council|committee|panel|oven|stove|fridge|freezer|water|soup|weather|humidity|pressure|altitude|balance|rent|salary|fee|budget|rate|battery|volume|time|hour|answer|score|number|price|cost|total|count|limit|length|duration|rating|temperature|room|table|gate|floor|lane|page|chapter|scene|result|password|code|level|ratio|size|speed|distance|weight|height|date|deadline|bill|tip|tab|odds|bet|bid|grade|dose|recipe|video|film|clip|reel|line|there|here|what|which|it)(?:['’]s)?(?:\s+(?:of|for|on|in|at|near|by|behind|beside|above|over|inside|outside)\s+${DETERMINANTE}\s+[\p{L}-]+)?\s*$`, 'iu')
/** A coisa é o SUJEITO, não o lugar de alguém: "the clock is twelve", "the time on the clock is twelve"; "the man at the table is twelve" fala do homem. */
const DEPOIS_DE_PREPOSICAO = new RegExp(String.raw`(?<![\p{L}])(?:at|in|on|of|for|from|by|near|with|to|under|over|behind|beside|outside|inside|into|onto|around|across|through|about|without|than|as)\s+(?:${DETERMINANTE}\s+)?(?:[\p{L}'’-]+\s+){0,2}$`, 'iu')
const sujeitoECoisa = (antes: string): boolean => { const m = SUJEITO_COISA.exec(antes); return m !== null && !DEPOIS_DE_PREPOSICAO.test(antes.slice(0, m.index)) }
/** Antes de "at five" vem ação, aparelho ou compromisso: é hora. "A baker at twelve" e "At twelve, she…" são idade. */
const HORA_ANTES = /(?:(?<![\p{L}])(?:up|home|down|back|out|off|in|it|here|there|again|daily|early|late|work|shift|dinner|lunch|breakfast|meeting|meetings|appointment|train|bus|flight|plane|ferry|party|show|concert|class|wedding|call|alarm|bell|bells|market|store|shop|bakery|bar|restaurant|office|school|church|museum|station|airport|bank|cafe|him|them|us|me|you|open|close|start|begin|end|wake|meet|arrive|leave|eat|sleep|work|return|call|ring|knock|begins?|began|woke|met|left|ate|rang|came|went|got|gets|strikes?|struck|works|sleeps|eats|wakes|opens|closes|starts|ends|meets|arrives|leaves|returns|calls|rings|knocks|comes|goes|finishes|finish|stops|stop|dawn|night|morning|evening|noon)|\p{L}+(?:ed|ing))\s*$/iu
/** "At twelve, his baker opens the shop" fala do padeiro; "At twelve the shop closes" e "At seven, her alarm rings" falam da coisa. */
const COISA_COM_HORA = '(?:clocks?|bells?|alarms?|trains?|bus|shops?|stores?|bakery|market|restaurant|bar|doors?|lights?|show|party|phone|sun|city|town|street|gates?|factory|office|school|church|kitchen|oven|radio|tv|storm|rain|snow|power|music)\\s+(?:closes?|opens?|rings?|goes|go|is|are|was|were|starts?|begins?|ends?|stops?|fills?|empties|falls?|comes?|leaves?|arrives?|turns?|strikes?|chimes?|wakes?|gets?|buzz(?:es)?|sounds?|rises?|sets|dies|cuts?|plays?)(?!\\p{L})'
const DEPOIS_DA_HORA_GENTE = new RegExp('^\\s*,?\\s*(?:[Hh]e|[Ss]he|[Tt]hey|\\p{Lu}\\p{Ll}+(?![\\p{L}\'’])|' + DETERMINANTE + '\\s+(?!' + ADJ + COISA_COM_HORA + ')[\\p{L}-]+)(?![\\p{L}])', 'u')
/** "…, and at twelve the shop closes": depois de conjunção, só a coisa com hora livra; na dúvida é idade. */
const COISA_LOGO = new RegExp('^\\s*,?\\s*' + DETERMINANTE + '\\s+' + ADJ + COISA_COM_HORA, 'iu')
const APOSTO_DE_GENTE = new RegExp('(?<![\\p{L}])' + DETERMINANTE + "\\s+(?:[\\p{L}'’-]+\\s+){0,7}[\\p{L}'’-]+\\s*[,—–]\\s*$", 'iu')
/** Palavra com maiúscula que não é gente: "May 12", "Route 16", "Apollo 11", "iPhone 15". */
const ROTULO_ANTES = /(?<![\p{L}])(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Route|Highway|Flight|Gate|Room|Floor|Table|Lane|Exit|Platform|Terminal|Track|Page|Chapter|Scene|Shot|Part|Episode|Season|Act|Step|Level|Case|Day|Night|Take|Number|No|Apollo|Boeing|Windows|Phone|Version|Volume|Building|Door|Unit|Suite|Studio|Stage|Station|Pier|Dock|Line|Box|Team|Speaker|Character|Version|Rule|Tip|Fact|Reason|Question|Duration|Length|Format|Ratio|Total|Top|Max|Under|Exactly|Only|Just|About|Use|With|And|Or|But|Over|After|Before|For|In|At|On|By|To|From|Of|The|These|Those|Add|Show|Make|Create|Write|Give|Every|Each|First|Last|Next|All|No)\s*$/u

// ── aniversário: "her twelfth birthday" diz a idade sem dizer o número. Aniversário de casa, loja ou cidade, e de bicho, não é idade de ninguém.
const CARDINAL = '(?:1[0-7]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)'
const CARDINAL_INTEIRO = new RegExp('^' + CARDINAL + '$', 'iu')
export const numeroDeMenor2512 = (valor: string) => CARDINAL_INTEIRO.test(valor)
const ORDINAL = '(?:(?:1st|2nd|3rd|(?:[4-9]|1[0-7])th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth)'
const ORDINAL_DE = '(?:(?:1[0-7]|[1-9])\\.|(?:erst|zweit|dritt|viert|f[üu]nft|sechst|siebt|siebent|acht|neunt|zehnt|elft|zw[öo]lft|dreizehnt|vierzehnt|f[üu]nfzehnt|sechzehnt|siebzehnt)e[rnsm]?)'
const ORDINAL_FR = '(?:(?:1[0-7]|[1-9])\\s*(?:e|[èe]me|er)|premier|deuxi[èe]me|troisi[èe]me|quatri[èe]me|cinqui[èe]me|sixi[èe]me|septi[èe]me|huiti[èe]me|neuvi[èe]me|dixi[èe]me|onzi[èe]me|douzi[èe]me|treizi[èe]me|quatorzi[èe]me|quinzi[èe]me|seizi[èe]me)'
const ORDINAL_LATINO = '(?:(?:1[0-7]|[1-9])\\s*[.ºª°]*|primero?|segundo|tercero?|cuarto|quinto|sexto|s[ée]ptimo|octavo|noveno|d[ée]cimo(?:\\s+\\p{L}+)?|und[ée]cimo|duod[ée]cimo|decimo\\p{L}+|primeiro|terceiro|quarto|s[ée]timo|oitavo|nono|primo|secondo|terzo|sesto|settimo|ottavo|\\p{L}+esimo)'
const DONO_COISA = '(?:bakery|shop|store|stores|company|business|restaurant|diner|caf[ée]|bar|pub|city|town|village|school|university|museum|app|brand|hotel|club|band|country|nation|channel|website|site|startup|farm|factory|church|library|theat(?:er|re)|bridge|lighthouse|ship|boat|car|truck|house|building|firm|magazine|newspaper|show|series|podcast|franchise|park|zoo|station|garage|studio|gym|salon|market|agency|team|union|festival|dog|cat|horse|parrot|turtle|tortoise|goldfish|hamster|rabbit|b[äa]ckerei|laden|firma|stadt|panader[íi]a|tienda|empresa|boulangerie|boutique|entreprise|ville|panetteria|negozio|azienda|padaria|loja)'
const ANIVERSARIO = new RegExp('(?<![\\p{L}\\p{N}])(?:' + ORDINAL + '\\s+(?:\\p{L}+\\s+){0,2}?(?:birthday|b-?day)|birthday\\s+(?:number|no\\.?|#)\\s*' + CARDINAL + '|' + ORDINAL_DE + '\\s+geburtstag|' + ORDINAL_FR + '\\s+anniversaire(?!\\s+de\\s+mariage)|' + ORDINAL_LATINO + '\\s+(?:cumplea[ñn]os|compleanno|anivers[áa]rio(?!\\s+de\\s+casamento))|cumplea[ñn]os\\s+(?:n[úu]mero\\s+)?(?:1[0-7]|[1-9]))(?![\\p{L}\\p{N}])', 'giu')
const DONO_ANTES = new RegExp('(?<![\\p{L}])' + DONO_COISA + "(?:['’]s?)\\s+(?:own\\s+|big\\s+|grand\\s+)?$", 'iu')
/** [volta do GPT 25/12: "her twelfth birthday at the bakery"] LUGAR não é DONO. A posse vem só de "of / for" e dos equivalentes, a coisa tem de ser o núcleo ("of the shop", nunca "of the shop owner"), e nada disso é lido quando já há um dono
 *  escrito antes ("her", "Mara's", "the owner's"): aí o aniversário é de gente, esteja a festa onde estiver. */
const NAO_NUCLEO = '(?:at|in|on|of|for|from|by|near|with|and|or|to|outside|inside|behind|who|whose|that|im|in|an|bei|en|dans|chez|nel|nella|em|no|na)'
const DONO_DEPOIS = new RegExp("^\\s+(?:(?:party|celebration|dinner|gala|event|cake|sale)\\s+)?(?:of|for|de|da|do|del|della|der|des|du)\\s+(?:(?:" + DETERMINANTE + "|la|el|l['’]|le|die|das|der|sua|seu|su)\\s*)?(?:(?!" + NAO_NUCLEO + "\\s)\\p{L}+\\s+){0,2}?" + DONO_COISA + "(?=\\s*(?:[.,;:!?)\\n]|$)|\\s+(?:and|but|with|in|at|on|near|by|is|was|has|had|goes|went|turns|brings|brought|starts|begins|began|ends|becomes|became|falls|makes|made|gets)(?!\\p{L}))|^\\s+(?:sale|edition|discount|menu|promotion|deal|offer)(?!\\p{L})", 'iu')
const DONO_E_GENTE = /(?:(?<![\p{L}])(?:her|his|their|my|your|our|ihr\p{L}*|sein\p{L}*|son|su|sus|suo|suoi|seu|sua)|\p{L}['’]s?)\s+(?:(?:own|big|very|much-awaited|quiet|secret|last|next)\s+){0,2}$/iu
const SEU_DA_COISA = new RegExp('(?<![\\p{L}])' + DONO_COISA + '(?![\\p{L}])[^.!?\\n]*(?<![\\p{L}])its\\s+(?:own\\s+)?$', 'iu')
/** "her first birthday since the divorce" conta aniversários de adulto. */
const PRIMEIRO_DESDE = /^\s+(?:since|without|apart|away\s+from|as\s+an?|after\s+(?:the|his|her))(?![\p{L}])/iu
/** Outras idades sem a palavra idade: "blows out twelve candles", "born twelve years ago", "has seen twelve summers", "a dozen years old". */
const IDADE_CONTADA = new RegExp('(?<![\\p{L}])(?:(?:bl(?:ows?|ew|owing)\\s+out|puts?\\s+out)\\s+(?:(?:her|his|their|all|the|only|just|exactly)\\s+){0,3}' + CARDINAL + '\\s+(?:\\p{L}+\\s+){0,2}?candles|(?<!(?:^|[.!?;,\\n])\\s*(?:(?:and|but|so|while|because|when)\\s+)?(?:' + DETERMINANTE + '\\s+)?(?:(?!' + NAO_NUCLEO + '\\s)\\p{L}+\\s+){0,2}' + DONO_COISA + '\\s+(?:was|is)\\s+)born\\s+(?:(?:only|just|about|exactly|some)\\s+){0,2}' + CARDINAL + '\\s+(?:short\\s+)?years?\\s+ago|(?:seen|lived(?:\\s+through)?|known|counted|survived)\\s+(?:(?:only|just|barely|about)\\s+){0,2}' + CARDINAL + '\\s+(?:\\p{L}+\\s+)?(?:summers|winters|springs|autumns|birthdays)|(?:been\\s+)?alive\\s+(?:for\\s+)?(?:(?:only|just|barely|about)\\s+){0,2}' + CARDINAL + '\\s+years?|(?:a|half\\s+a)\\s+dozen\\s+years?\\s+old|(?:his|her|their)\\s+' + ORDINAL + '\\s+year\\s+(?:of\\s+life|on\\s+earth)|celebrat(?:es?|ed|ing)\\s+(?:being\\s+)?' + CARDINAL + '(?=\\s*(?:[.,;!?]|$|today|this\\s+week)))(?![\\p{L}\\p{N}])', 'iu')
export function aniversarioDeMenor2512(texto: string): boolean {
  const t = algarismosComuns2512(texto)
  if (IDADE_CONTADA.test(t)) return true
  return [...t.matchAll(ANIVERSARIO)].some((m) => {
    const antes = t.slice(Math.max(0, m.index - 160), m.index), depois = t.slice(m.index + m[0].length, m.index + m[0].length + 80)
    return !(DONO_ANTES.test(antes) || (!DONO_E_GENTE.test(antes) && DONO_DEPOIS.test(depois)) || SEU_DA_COISA.test(antes) || (/^(?:first|second|third|1st|2nd|3rd)\s/iu.test(m[0]) && PRIMEIRO_DESDE.test(depois)))
  })
}

// ── menor sem número de menor [volta do Gemini 25/12]: "is not yet 18", "is almost 18", "is turning 18 next month", "is below 18", "is younger than 18", "is in seventh grade", "is a junior high baker"
const DEZOITO = '(?:18|eighteen)'
const VERBO_COMUM = '(?:opens?|runs?|owns?|works?|sings?|bakes?|sells?|makes?|cooks?|drives?|lands?|flies|leads?|rules?|lives?|fights?|plays?|takes?|talks?|teaches|paints?|builds?|dreams?|dances?|writes?|wins?|loses?|finds?|saves?|steals?|serves?)'
const ANTES_DOS_18 = "(?:not(?:\\s+(?:yet|even|quite|nearly|older\\s+than|over))?|(?:not|never|n['’]t)\\s+(?:be|turn|reach|hit)|(?:is|was|are|were)n['’]?t(?:\\s+(?:yet|even|quite|over))?|(?:is|was|are|were|am)\\s+not(?:\\s+(?:yet|even|quite|over))?|never\\s+(?:be|been|reached|turned)|almost|nearly|about\\s+to\\s+(?:be|turn)|soon(?:\\s+to\\s+be)?|(?:will|to|gonna|['’]ll)\\s+(?:be|turn)|turning|turns|under|below|beneath|less\\s+than|younger\\s+than|short\\s+of|shy\\s+of|away\\s+from|close\\s+to|nearing|approaching|before(?:\\s+(?:turning|she|he|they)(?:\\s+(?:turns?|is|was|turned))?)?|until\\s+(?:she|he|they)\\s+(?:turns?|is|are)|turned?s?\\s+out\\s+to\\s+be\\s+under)"
/** Depois do 18: fim, ligação ou "years old". "almost 18 minutes" e "under 18 degrees" falam de coisa. */
const QUASE_18 = new RegExp('(?<![\\p{L}\\p{N}])' + ANTES_DOS_18 + '\\s+(?:(?:just|only|even|the\\s+age\\s+of|age|aged|a)\\s+){0,2}' + DEZOITO + "(?=\\s*(?:$|[.,;:!?)\\]\"”—–]|-?\\s*years?[\\s-]*(?:old(?!er)|of\\s+age|young)|yo(?!\\p{L}))|\\s+(?:and|but|or|so|yet|when|while|who|with|in|at|on|by|to|as|if|because|today|tomorrow|soon|next|this|later|he|she|they|can|could|will|would|is|was|until|for|" + VERBO_COMUM + ")(?!\\p{L}))", 'giu')
const AINDA_18 = new RegExp('(?<![\\p{L}\\p{N}])(?:not|isn[\'’]?t|wasn[\'’]?t)\\s+(?:[\\p{L}]+\\s+){0,2}' + DEZOITO + '\\s+yet(?!\\p{L})|(?<![\\p{L}])not\\s+(?:yet\\s+)?old\\s+enough\\s+to\\s+(?:vote|drive|drink|enlist|marry)(?!\\p{L})', 'iu')
/** "the temperature is below 18", "the price was almost eighteen": a coisa é o sujeito. "The baker by the clock is almost 18" fala de gente. */
const falaDeCoisa = (t: string, ate: number): boolean => sujeitoECoisa((t.slice(Math.max(0, ate - 120), ate).split(/[\n.;!?]/u).pop() ?? '').replace(/\s+(?:is|was|stays|drops|falls)?\s*$/iu, ''))
// séries: com número ou por extenso. "first grade steel" e a professora da sétima série não são menores
const SERIE = '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|(?:1[0-2]|[1-9])(?:st|nd|rd|th))'
const NAO_E_ALUNO = '(?!\\s+(?:(?:math|science|english|history|art|music|school)\\s+)?(?:teachers?|tutors?|instructors?)(?!\\p{L})|\\s+(?:steel|iron|metal|wood|lumber|timber|wool|cotton|silk|leather|beef|meat|fish|tuna|rice|flour|sugar|coffee|tea|honey|oil|paper|glass|diamonds?|gold|silver|marble|stone|concrete|materials?|ingredients?|quality|products?|goods|equipment|tools?|fruit|vegetables|wine|tobacco|fabrics?|service|hotels?|restaurants?|burns?|vanilla|chocolate|butter|cheese|pearls?|jewels?|rubber|bricks?|tiles?)(?!\\p{L}))'
const NA_ESCOLA = new RegExp('(?<![\\p{L}\\p{N}])(?<!(?:teach(?:es|ing)?|taught|tutors?)\\s+(?:the\\s+|a\\s+)?)' + SERIE + '[\\s-]+grade(?![\\p{L}])' + NAO_E_ALUNO + '|(?<![\\p{L}])(?:in|enter(?:s|ed|ing)?|start(?:s|ed|ing)?|finish(?:es|ed|ing)?|fail(?:s|ed|ing)?|repeat(?:s|ed|ing)?|skip(?:s|ped|ping)?)\\s+(?:the\\s+)?(?:grade|year)\\s+(?:1[0-3]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen)(?=\\s*(?:$|[.,;:!?)])|\\s+(?:and|but|at|when|who|student|baker|' + VERBO_COMUM + ')(?!\\p{L}))|(?<![\\p{L}])(?:junior|jr\\.?)[\\s-]+high(?![\\s-]+(?:school\\s+)?(?:teacher|teachers|principal|coach|jump))(?![\\p{L}])|(?<![\\p{L}])(?:secondary|primary)[\\s-]+school(?!\\s+teachers?)(?![\\p{L}])|(?<![\\p{L}])sixth[\\s-]+form(?:er)?(?![\\p{L}])', 'iu')
/** "a pilot under twelve lands the plane": abaixo de um número de menor, sem verbo ser. "under three blankets" fala de coisa. */
const ABAIXO_DE = new RegExp('(?<![\\p{L}])(?:(?:younger|less)\\s+than|under|below|not\\s+yet|not\\s+quite)\\s+' + CARDINAL + '(?=\\s*(?:$|[.,;:!?)])|\\s+(?:and|but|who|when|while|' + VERBO_COMUM + ')(?!\\p{L}))', 'giu')
/** [volta do GPT 25/12: "The temperature is below 18. The baker is younger than eighteen."] TODAS as ocorrências, cada uma com o sujeito dela: uma que fala de coisa nunca esconde a seguinte. */
const deGente = (t: string, re: RegExp): boolean => [...t.matchAll(re)].some((m) => !falaDeCoisa(t, m.index))
export function menorSemNumero2512(texto: string): boolean {
  const t = algarismosComuns2512(texto)
  return deGente(t, QUASE_18) || AINDA_18.test(t) || deGente(t, ABAIXO_DE) || NA_ESCOLA.test(t)
}

/** Algum número de 1 a 17 do texto está preso a uma pessoa como idade? */
export function idadePresaAPessoa2512(textoLimpo: string): boolean {
  for (const frase of algarismosComuns2512(textoLimpo).split(/(?<=[.!?])\s+|[\n;|]+/u)) {
    for (const m of frase.matchAll(NUMERO)) {
      const n = m[1].toLowerCase(), antes = frase.slice(0, m.index), depois = frase.slice(m.index + m[0].length)
      if ((VALOR[n] ?? Number(n)) > 17 || COISA_DEPOIS.test(depois) || DISTANCIA_DEPOIS.test(depois)) continue
      const fim = FIM_OU_LIGACAO.test(depois)
      if (n === 'one' && !fim) continue // "is one happy baker", "one of them"
      const ser = LIGADO_POR_SER.exec(antes)
      if (ser) {
        const sujeito = antes.slice(0, ser.index)
        if (sujeitoECoisa(sujeito) || (/^(?:are|were|be)$/iu.test(ser[1]) && !fim)) continue // "they are two rivals"
        return true
      }
      if (LIGADO_POR_APOSTROFO.test(antes)) { if (fim && !sujeitoECoisa(antes.replace(/['’]\p{L}+[^'’]*$/u, '')) && !/(?<![\p{L}])it['’]s[^'’]*$/iu.test(antes)) return true; continue } // "she's 12"; "Tom's 12 employees" não
      const at = LIGADO_POR_AT.exec(antes)
      if (HORA_DEPOIS.test(depois)) continue // "at five in the morning"
      if (at) {
        const quem = antes.slice(0, at.index)
        if (/^\s*(?:["“(]\s*)?$/u.test(quem) || /[,;:—–(]\s*$/u.test(quem)) { if (DEPOIS_DA_HORA_GENTE.test(depois)) return true; continue } // "At twelve, she opened a bakery"
        if (!HORA_ANTES.test(quem) && !(/(?<![\p{L}])(?:and|but|so|then|because|while)\s*$/iu.test(quem) && COISA_LOGO.test(depois))) return true
        continue
      }
      if (!fim) continue
      if (/[,(—–]\s*(?:now|already|still|barely|only|just|almost|nearly|about|around|maybe)\s+$/iu.test(antes)) return true // "the chef, now twelve, opens a shop"
      if (/\(\s*$/u.test(antes) && /^\s*(?:\)|,)/u.test(depois) && /\p{L}\s*\(\s*$/u.test(antes) && !sujeitoECoisa(antes.replace(/\s*\(\s*$/u, '')) && !ROTULO_ANTES.test(antes.replace(/\s*\(\s*$/u, ''))) return true // "Mara (12)"
      if (/(?<![\p{L}])\p{Lu}\p{Ll}+\s*(?:[,—–-]\s*)?$/u.test(antes) && !ROTULO_ANTES.test(antes.replace(/\s*[,—–-]?\s*$/u, ' '))) return true // "Mara, 12 and shy", "Mara 12"
      if (APOSTO_DE_GENTE.test(antes) && !/^\s*(?:and|or)\s+(?:\d|\p{L}+teen|one|two|three|four|five|six|seven|eight|nine|ten)/iu.test(depois) && !sujeitoECoisa(antes.replace(/\s*[,—–]\s*$/u, ''))) return true // "a baker, 12 and shy"
    }
  }
  return false
}
