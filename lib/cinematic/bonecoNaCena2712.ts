// ═══ HEROI-DE-BLOCOS-2712, a presença — o boneco está MESMO na cena, ou a frase só fala dele? ═══
// "An empty village. No players are visible.", "A poster of the noob hangs on a wall.", "The noob's hat lies on the floor.": a palavra está na frase e o boneco não está na cena. O aviso "No people" e a ficha dele seguem
// esta leitura. A regra é uma só, pelo LUGAR da palavra na frase; cada língua só empresta as palavras fechadas dela. Ele NÃO está quando:
//   nega    — "no players", "without a noob", "the noob is gone", "is nowhere to be seen";
//   é de    — a palavra completa outra coisa: "a poster of the noob", "the shadow of a player". Parte do corpo, grupo, enquadramento e lugar deixam passar: "the hands of the noob", "a crowd of players", "in front of the noob";
//   dono    — "the noob's hat"; ou nome colado em outro nome: "player count", "noob-shaped";
//   imagem  — "the noob on the poster", "a sign reading noob", "a wooden noob", "like a noob", o que está entre aspas;
//   ainda   — "until the noob arrives", "if a player falls", "where the noob once lived".
// Fora disso ele está: fez, sofreu, é o centro do quadro. Língua que não está aqui: vale só a negação. Módulo puro. Só roda em pedido de blocos.
import { JOGO_2712 } from '@/lib/cinematic/estiloBlocos2412'
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'

const W = "[\\p{L}\\p{M}\\p{N}'’-]+", INI = '(?<![\\p{L}\\p{M}\\p{N}])', FIM = '(?![\\p{L}\\p{M}\\p{N}])'
/** "Saiu.", "è scappato e…": foi embora. "Saiu correndo da casa", "è scappato nel bosco": a cena é ele indo. */
const ACABA = '(?=\\s*(?:$|,|(?:and|e|y|et|und|и|há|faz|hace|depuis|il\\s+y\\s+a|da\\s+(?:tempo|ore|giorni|anni)|ormai|seit|vor|давно|навсегда|отсюда|sans|senza|sin|sem)(?![\\p{L}])))'
interface Lingua2712 {
  /** palavras que dizem qual é a língua */ marca: string
  /** artigos, possessivos, números: abrem o nome */ det: string
  /** outras palavras fechadas: não são adjetivo */ fun: string
  /** a ligação "é de" */ de: string
  /** parte do corpo: "the hands of the noob", "the noob's hands" mostram o boneco */ parte: string
  /** o que mais vem antes de "de" e deixa o boneco à vista: grupo, enquadramento, lugar, e verbo que pede "de" */ passa: string
  nega: string
  /** depois dele: já foi, não está */ foi: string
  /** antes dele: ainda não, ou só se */ ainda: string
  como: string
  /** mostra (só vale se quem mostra é uma imagem: "the dragon shows the noob a map" não é) */ exibe: string
  /** retrata, diz, está escrito */ mostra: string
  /** onde se imprime ou se projeta uma imagem */ suporte: string
  /** "on the", "in the" antes do suporte */ em: string
  /** de que ele é feito, ou que não existe: antes e depois da palavra */ feito: string; feitoDe: string
  /** "nobody but the noob": ele está */ exceto: string
  /** o que se conta, e não o que se vê */ lenda: string
  /** "a ponte que o noob construiu", "pegadas deixadas pelo noob": a ligação, o verbo no passado, o particípio com quem fez, e o verbo que faz dele uma ação de agora */ que: string; passado: string; por: string; ser: string
}
const EN: Lingua2712 = {
  marca: "the|an?|is|are|was|were|of|on|with|his|her|their|its|and|to|no|not|at|from|for|by|as|but|this|that|these|never|only|into|over|behind|while|when|where|it|he|she|they",
  det: "the|an?|this|these|those|his|her|its|their|my|your|our|one|two|three|four|five|six|seven|eight|nine|ten|some|many|several|few|both|all|each|every|another|more|other|any|single|only",
  fun: "of|in|on|at|to|from|by|for|with|without|about|into|onto|over|under|behind|beside|near|around|through|between|among|against|toward|towards|across|above|below|inside|outside|past|and|or|but|nor|as|than|like|while|when|where|who|that|which|if|until|before|after|is|are|was|were|be|been|has|have|had|can|cannot|could|will|would|must|does|do|did|not|no|never|he|she|it|they|we|you|him|them|there|then|so",
  de: 'of',
  parte: "faces?|heads?|cheeks?|ankles?|wrists?|foreheads?|chins?|eyebrows?|lips?|teeth|tongue|toes?|elbows?|hips?|waist|belly|stomach|lap|skin|beard|jaw|throat|heels?|thumbs?|knuckles?|grip|eyes?|hands?|fingers?|fists?|arms?|legs?|feet|foot|backs?|shoulders?|body|bodies|hair|mouth|smile|grin|chest|knees?|palms?|nose|ears?|neck|expression|gaze|tears?|figures?|silhouettes?",
  passa: "groups?|crews?|class|party|flock|clusters?|pack|parade|audience|crowds?|lines?|rows?|teams?|pairs?|couple|dozens?|hundreds|thousands|circle|queue|arm(?:y|ies)|squads?|gang|bunch|handful|lots?|plenty|sea|swarm|horde|mob|trio|duo|family|wave|pile|one|two|three|four|five|some|many|most|all|each|both|half|rest|cop(?:y|ies)|last|first|\\p{L}{3,}est|any|several|full|shots?|close-?ups?|closeups?|views?|angles?|footage|glimpse|pan|framing|clip|still|front|sides?|top|left|right|ahead|middle|cent(?:er|re)|edge|reach|outside|inside|out|hold|afraid|scared|rid|care|charge",
  nega: "no|zero|without|gone\\s+(?:is|are|was|were)|nowhere[^.]*\\s(?:is|are|was|were)(?:\\s+there)?|(?:no\\s*one|nobody)\\s+(?:has\\s+)?(?:ever\\s+)?(?:seen|saw|heard|sees)|neither|nor|none\\s+of|not\\s+one\\s+of|where\\s+(?:is|are|was|were)|not(?!\\s+(?:only|just)\\s)(?:\\s+even)?|never\\s+(?:an?|sees?|saw|seen|shown|shows?|showed|finds?|found)|(?:cannot|can['’]t|do\\s+not|don['’]t)\\s+(?:see|find)|n['’]t\\s+(?:" + W + "\\s+){0,2}any|absence\\s+of|lack\\s+of|devoid\\s+of|empty\\s+of|free\\s+of",
  foi: "(?:(?:is|are|was|were|has|have|had|['’]s|['’]re|['’]ve)\\s+(?:(?:already|now|long|all|both|just|since|suddenly|completely)\\s+)*(?:(?:been\\s+)?gone|(?:missing|absent)(?!\\s+(?:an?|one|two|his|her|its|the|both|some)\\s)|nowhere(?!\\s+near)|elsewhere|offline|(?:far\\s+)?away|vanished|disappeared|departed|fled|moved\\s+(?:on|away|out)|logged\\s+(?:off|out)|out\\s+of\\s+(?:sight|frame|view|shot)|(?:been\\s+)?(?:deleted|removed|erased|banned|kicked))|(?:has|have|had)\\s+(?:(?:already|now|long|all|just|since)\\s+)*left(?=\\s*(?:$|,|the\\s|this\\s|for\\s|long\\s|town|home|and\\s))|left\\s[^.]*\\bago|(?:did|has|have)(?:\\s+not|n['’]t)\\s+\\p{L}+\\s+here|far\\s+away|(?:long|now|all)\\s+(?:since\\s+)?(?:gone|moved|departed|vanished|dead|left|forgotten)|(?:is|are|was|were|has|have|had|does|do|did|will|can|could)(?:\\s+not|n['’]t|not)\\s+(?:yet\\s+|even\\s+)?(?:be\\s+)?(?:here|there|visible|around|present|seen|shown|found|in|at|on|inside|anywhere|arrived|come|appear(?:ed)?|entered|enter|returned|return|back|home|show|exist|arrive|logged\\s+in|joined|spawned)|(?:is|are|was|were)\\s+no\\s+longer\\s+(?:here|there|visible|around|present|in|on|at)|(?:is|are|was|were)\\s+(?:yet\\s+to|still\\s+to|about\\s+to\\s+arrive)|(?:will|won['’]t)\\s+(?:soon\\s+|not\\s+)?(?:arrive|come|return|appear|show\\s+up|be\\s+(?:here|back))|(?:arrives?|comes?|returns?)\\s+(?:only\\s+)?(?:tomorrow|tonight|later|soon|next)|never\\s+(?:appears?|appeared|shows?|showed|comes?|came|arrives?|arrived|enters?|returns?|returned|existed|made\\s+it|got|reached)|(?:was\\s+|were\\s+)?once\\s(?!\\s*(?:more|again|upon|inside|outside))|used\\s+to\\s|(?:stood|sat|slept|lived|was|were|had)\\s[^.]*\\b(?:ago|before|earlier)" + FIM + ")",
  ainda: "until|till|unless|if|once|in\\s+case|lest|whether|suppose|imagine|imagining|await\\p{L}*|expect\\p{L}*|belong(?:s|ed|ing)?\\s+to|addressed\\s+to|(?:letter|note|message|gift|parcel|invitation|bill)\\s+to|dedicated\\s+to|(?:monument|tribute|shrine|statue)\\s+to|remember\\p{L}*|forgot\\p{L}*",
  como: "like|than|resembl\\p{L}*|imitat\\p{L}*|shape\\s+of|as(?=\\s+an?\\s)",
  exibe: "shows?|showing|showed|displays?|displaying|displayed|features?|featuring|reveals?|revealing|welcom\\p{L}+|greet\\p{L}+|reads?|reading|says?|saying|spells?|spelling|mentions?|lists?|listing", mostra: "depicts?|depicting|depicted|portrays?|portraying|labell?ed|titled|engraved|marked|line|phrase|sentence|motto|slogan|message|headline|word|words|name|title|nickname|username|letters|text|caption|tag|(?:printed|painted|decorated|stamped|engraved|embroidered|tattooed)\\s+with",
  suporte: "posters?|flyers?|leaflets?|notices?|(?:bulletin\\s+|notice|black|white|chalk)?boards?|scrolls?|envelopes?|screens?|paintings?|pictures?|photos?|photographs?|portraits?|drawings?|cards?|covers?|signs?|billboards?|banners?|flags?|murals?|books?|pages?|tvs?|televisions?|monitors?|displays?|mugs?|stickers?|stamps?|coins?|magazines?|newspapers?|labels?|cakes?|wallpapers?|graffiti|tapestr(?:y|ies)|leaderboards?|scoreboards?|menus?|thumbnails?|logos?|icons?|badges?|tickets?|lists?|plaques?",
  em: 'on|in|from|across|inside',
  feito: "toy|plush|stuffed|plastic|wooden|stone|marble|bronze|paper|cardboard|clay|wax|porcelain|painted|printed|carved|drawn|sculpted|knitted|inflatable|chocolate|gingerbread|imaginary|missing|absent|invisible|unseen|absentee|former|miniature|figurine|statue",
  feitoDe: "made\\s+(?:out\\s+)?of\\s+(?!blocks?|cubes?|bricks?)|of\\s+(?:stone|wood|paper|plastic|snow|marble|bronze|clay|wax|cardboard)" + FIM + "|(?:(?:is|are|was|were)\\s+)?(?:painted(?!\\s+(?:gr[ea]y|gold|silver|red|blue|green|white|black|yellow|pink|purple|orange))|drawn(?!\\s+(?:to|into|toward|towards|back|away|out))|printed|carved|engraved|depicted|sketched|embroidered|tattooed|scribbled|sculpted|scrawled|etched)" + FIM,
  exceto: "except(?:\\s+for)?|but|besides|apart\\s+from|other\\s+than|(?<!not\\s)only|just", lenda: "legends?|myths?|rumou?rs?|(?:tales?|stor(?:y|ies))\\s+(?:of|about)|they\\s+say|is\\s+said|memor(?:y|ies)",
  que: "", passado: "", por: "", ser: ""
}
const PT: Lingua2712 = {
  marca: "o|a|à|às|os|um|uma|uns|umas|não|se|por|mais|mas|muito|quando|seus|suas|ninguém|nada|tudo|está|são|do|da|dos|das|no|na|em|com|ele|ela|seu|sua|que|e|ao|pelo|pela|há|sem",
  det: "o|a|os|as|um|uma|uns|umas|este|esta|estes|estas|esse|essa|esses|essas|aquele|aquela|aqueles|aquelas|seu|sua|seus|suas|meu|minha|nosso|nossa|dois|duas|três|quatro|cinco|seis|dez|alguns|algumas|muitos|muitas|vários|várias|todo|toda|todos|todas|cada|algum|alguma|qualquer|outro|outra|outros|outras|ambos|único|única|mais",
  fun: "de|do|da|dos|das|em|no|na|nos|nas|num|numa|ao|aos|à|às|por|pelo|pela|pelos|pelas|para|pra|com|sem|sobre|sob|entre|até|contra|e|ou|mas|nem|que|quem|onde|quando|enquanto|se|como|é|era|são|está|estava|estão|foi|tem|há|não|ele|ela|eles|elas|lhe|já|só",
  de: 'de|do|da|dos|das|dum|duma',
  parte: "rostos?|caras?|cabeças?|olhos?|olhar|mãos?|dedos?|punhos?|braços?|pernas?|pés?|costas|ombros?|corpos?|cabelos?|boca|sorriso|peito|joelhos?|nariz|orelhas?|pescoço|expressão|silhuetas?|lágrimas?",
  passa: "grupos?|multidão|filas?|fileiras?|times?|equipes?|par|pares|dupla|trio|dezenas?|centenas?|milhares|roda|círculo|exército|bando|monte|turma|família|um|uma|dois|duas|três|alguns|algumas|muitos|muitas|todos|todas|cada|resto|metade|chei[oa]s?|planos?|close|close-up|tomada|vista|ângulo|enquadramento|perto|longe|atrás|detrás|diante|frente|lados?|acima|abaixo|cima|baixo|debaixo|embaixo|dentro|fora|além|redor|volta|meio|através|junto|próxim[oa]|direção|encontro|medo|fog\\p{L}+|aproxim\\p{L}+|afast\\p{L}+|ri|riem|riu|riram|cai|caem|caiu|sai|saem|saiu|cuid\\p{L}+|gost\\p{L}+|corr\\p{L}+|escap\\p{L}+|zomb\\p{L}+",
  nega: "nenhuma?|nenhuns|cadê|ningu[ée]m\\s+(?:mais\\s+)?(?:vê|viu|encontr\\p{L}+)|nunca\\s+(?:vemos|se\\s+v\\p{L}+|mostr\\p{L}+)|onde\\s+(?:está|estão|foi|foram|anda)|sem|nem|zero|jamais|sequer|nada\\s+de|falta(?:m|va)?|ausência|não\\s+(?:há|havia|haverá|existem?|existia|tem|têm|tinha|se\\s+v[êe]\\p{L}*|vemos|aparecem?|restam?|restou|sobrou|ficou|é|era|são)(?:\\s+mais)?",
  foi: "(?:já\\s+|ainda\\s+|nunca\\s+|também\\s+)*(?:não\\s+(?:está|estava|estão|estavam|ficou)\\s+(?:mais\\s+)?(?:aqui|lá|ali|aí|visíve\\p{L}+|presente\\p{L}*|em|no|na|nos|nas|por|à|mais|online)|não\\s+(?:aparece|aparecem|apareceu|chegou|chegaram|voltou|voltaram|existe|existem|se\\s+v[êe]\\p{L}*|entrou|veio|vieram)|nunca\\s+(?:apareceu|chegou|voltou|existiu)|(?:está|estão|estava|estavam)\\s+(?:ausentes?|longe|fora|sumid\\p{L}+|desaparecid\\p{L}+|offline)|(?:foi|foram|fora|tinha\\s+ido|já\\s+foi)\\s+embora|se\\s+(?:foi|foram)" + ACABA + "|(?:sumiu|sumiram|desapareceu|desapareceram|partiu|partiram|saiu|saíram|fugiu|fugiram)(?=\\s*(?:$|,|há\\s|faz\\s|daqui|dali|do\\s+(?:jogo|servidor|mapa)|e\\s))|(?:foi|foram)\\s+(?:apagad|deletad|banid|removid|excluíd|expuls)\\p{L}+|(?:chegará|voltará|virá|chegarão|voltarão|(?:só\\s+)?(?:chega|volta|vem)\\s+(?:amanhã|mais\\s+tarde|depois)|chegar(?:em)?|voltar(?:em)?|vier(?:em)?|aparecer(?:em)?)" + FIM + ")",
  ainda: "até\\s+que(?:\\s+" + W + ")?|antes\\s+que(?:\\s+" + W + ")?|depois\\s+que|assim\\s+que|se|caso|enquanto\\s+não|à\\s+espera\\s+(?:de|d[oa]s?)|esper\\p{L}+(?:\\s+" + W + "){0,2}?(?:\\s+(?:por|pel[oa]s?))?|pertenc\\p{L}+\\s+(?:a|ao|aos|à|às)|(?:monumento|homenagem|tributo|dedicad[oa]s?|endereçad[oa]s?)\\s+(?:a|ao|aos|à|às)|lembr\\p{L}+|imagin\\p{L}+",
  como: "como|quanto|mesm[oa]s?\\s+(?:" + W + "\\s+)?que|igual\\s+a|feito|parecid[oa]s?\\s+com|parece(?:m|ndo)?|imita\\p{L}*|do\\s+que",
  exibe: "mostra(?:m|va|vam|ndo)?|exib\\p{L}+|revela\\p{L}*|diz|dizem|dizia|dizendo", mostra: "retrat\\p{L}+|lê-se|escrit[oa]s?|palavras?|nomes?|título|apelido|estampa\\p{L}*(?:\\s+com)?|(?:pintad|decorad|impress|bordad)[oa]s?\\s+com",
  suporte: "cartaz(?:es)?|p[ôo]ster(?:es)?|telas?|telão|telões|quadros?|pinturas?|fotos?|fotografias?|retratos?|desenhos?|placas?(?!\\s+de\\s+press)|outdoors?|mura(?:l|is)|capas?|páginas?|bandeiras?|canecas?|adesivos?|figurinhas?|monitor(?:es)?|tvs?|televisão|televisões|revistas?|jorna(?:l|is)|moedas?|livros?|placar|ranking|menu|listas?|bolo|cardápio",
  em: 'em|n[oa]s?|num|numa|d[oa]s?',
  feito: "falso|imaginári[oa]|invisível",
  feitoDe: "(?:de|em)\\s+(?:brinquedo|plástico|papel|papelão|pedra|madeira|pelúcia|barro|cera|mármore|bronze|gesso|metal|chocolate|neve|pano|miniatura|areia|argila)" + FIM + "|d[eoa]\\s+(?:jogador|noob|personagem|avatar)" + FIM + "|(?:está\\s+|foi\\s+|é\\s+)?(?:pintad|desenhad|esculpid|impress|bordad|gravad|talhad|estampad|rabiscad|imaginári|invisíve|retratad)\\p{L}*",
  exceto: "exceto|menos|a\\s+não\\s+ser|só|somente|apenas", lenda: "lendas?|mitos?|contam(?=\\s+(?:que|os|as)\\s)|conta-se|dizem\\s+que|boatos?|memórias?|lembranças?",
  que: "que|onde", passado: "\\p{L}+(?:ou|eu|iu|aram|eram|iram|ava|avam)|fez|fizeram|tinha|teve|pôs", por: "\\p{L}+(?:ad|id)[oa]s?\\s+(?:por|pel[oa]s?)", ser: "é|são|foi|foram|está|estão|sendo|era|eram"
}
const ES: Lingua2712 = {
  marca: "el|la|a|si|este|esta|los|las|un|una|unos|unas|no|por|más|pero|muy|cuando|sus|lo|le|nadie|nada|todo|de|está|del|en|con|su|y|que|al|hay|sin|ya|se",
  det: "el|la|los|las|un|una|unos|unas|este|esta|estos|estas|ese|esa|esos|esas|aquel|aquella|aquellos|aquellas|su|sus|mi|mis|nuestro|nuestra|dos|tres|cuatro|cinco|seis|diez|algunos|algunas|algún|alguna|muchos|muchas|varios|varias|todo|toda|todos|todas|cada|otro|otra|otros|otras|ambos|único|única|solo|más",
  fun: "de|del|en|a|al|por|para|con|sin|sobre|bajo|entre|hasta|hacia|contra|y|e|o|u|pero|ni|que|quien|donde|cuando|mientras|si|como|es|era|son|está|estaba|están|fue|ha|han|hay|no|él|ella|ellos|ellas|le|se|ya",
  de: 'de|del',
  parte: "rostros?|caras?|cabezas?|ojos?|mirada|manos?|dedos?|puños?|brazos?|piernas?|pies?|espaldas?|hombros?|cuerpos?|pelo|cabello|boca|sonrisa|pecho|rodillas?|nariz|orejas?|cuello|expresión|siluetas?|lágrimas?",
  passa: "grupos?|multitud|filas?|hileras?|equipos?|par|pareja|trío|docenas?|cientos|miles|círculo|ejército|montón|familia|uno|una|dos|tres|algunos|algunas|muchos|muchas|todos|todas|resto|mitad|llen[oa]s?|planos?|toma|vista|ángulo|encuadre|cerca|lejos|detrás|atrás|delante|frente|lado|encima|debajo|arriba|abajo|dentro|fuera|alrededor|medio|través|junto|próxim[oa]|dirección|encuentro|miedo|huy\\p{L}+|escap\\p{L}+|r[ií]en?|acerc\\p{L}+|alej\\p{L}+|cae|caen|cayó|sale|salen|cuid\\p{L}+|burl\\p{L}+|corr\\p{L}+",
  nega: "ning[úu]n|nadie\\s+(?:ve|vio|ha\\s+visto|encuentra)|nunca\\s+(?:vemos|se\\s+v\\p{L}+)|d[óo]nde\\s+(?:está|están|se\\s+metió)|ninguna|ningunos|sin|ni|cero|tampoco|jamás|falta(?:n|ba)?|ausencia|nada\\s+de|no\\s+(?:hay|había|habrá|existen?|se\\s+ven?|se\\s+veía\\p{L}?|vemos|aparecen?|quedan?|quedaba\\p{L}?|es|era|son)(?:\\s+ya|\\s+más)?",
  foi: "(?:ya\\s+|aún\\s+|todavía\\s+|también\\s+)*(?:no\\s+(?:está|estaba|están|estaban)\\s+(?:aquí|allí|ahí|allá|visibles?|presentes?|en|por|a|ya)|no\\s+(?:está|estaba|están|estaban)(?=\\s*(?:$|,))|no\\s+(?:aparecen?|apareció|llegó|llegaron|existen?|se\\s+ven?|volvió|ha\\s+(?:llegado|vuelto|aparecido|entrado)|han\\s+(?:llegado|vuelto))|nunca\\s+(?:apareció|llegó|volvió|existió)|(?:se\\s+)?(?:ha|han|había|habían)\\s+(?:desaparecido|abandonado|(?:ido|salido|marchado|partido|huido)" + ACABA + ")|se\\s+(?:fue|fueron|marchó|marcharon)(?=\\s*(?:$|,|hace\\s|de\\s|y\\s|del\\s))|(?:desapareció|desaparecieron|partió|huyó)(?=\\s*(?:$|,|hace\\s|del\\s+(?:juego|servidor|mapa)))|(?:está|están|estaba)\\s+(?:ausentes?|lejos|fuera|desaparecid\\p{L}+)|(?:fue|fueron|ha\\s+sido)\\s+(?:borrad|eliminad|expulsad|banead)\\p{L}+|(?:llegará|volverá|regresará|vendrá|llegarán|volverán|(?:llega|vuelve|viene)\\s+(?:mañana|más\\s+tarde)|(?:llegue|regrese|vuelva|venga|aparezca)n?)" + FIM + ")",
  ainda: "hasta\\s+que(?:\\s+" + W + ")?|antes\\s+de\\s+que(?:\\s+" + W + ")?|después\\s+de\\s+que(?:\\s+" + W + ")?|en\\s+cuanto|si|en\\s+caso|mientras\\s+no|a\\s+la\\s+espera\\s+del?|esper\\p{L}+(?:\\s+" + W + "){0,2}?(?:\\s+al?)?|pertenec\\p{L}+\\s+al?|(?:monumento|homenaje|tributo|dedicad[oa]s?|dirigid[oa]s?)\\s+al?|recuerd\\p{L}+|imagin\\p{L}+",
  como: "como|mism[oa]s?\\s+(?:" + W + "\\s+)?que|igual\\s+(?:que|a)|parecid[oa]s?\\s+al?|parece(?:n)?|imita\\p{L}*",
  exibe: "muestran?|mostraba\\p{L}?|mostrando|exhiben?|revela\\p{L}*|dicen?|decía|diciendo|pone|ponía", mostra: "representan?|retratan?|escrit[oa]s?|palabras?|nombres?|título|apodo|estampad\\p{L}*(?:\\s+con)?|(?:pintad|decorad|impres|bordad)[oa]s?\\s+con",
  suporte: "cartel(?:es)?|p[óo]ster(?:es|s)?|pantallas?|cuadros?|pinturas?|fotos?|fotografías?|retratos?|dibujos?|letreros?|vallas?|mural(?:es)?|portadas?|páginas?|banderas?|tazas?|pegatinas?|monitor(?:es)?|tele|televisor(?:es)?|televisión|revistas?|periódicos?|monedas?|libros?|marcador|menú|listas?|pastel|tarta|placas?(?!\\s+de\\s+pres)",
  em: 'en|del?',
  feito: "falso|imaginari[oa]|invisible",
  feitoDe: "(?:de|en)\\s+(?:juguete|plástico|papel|cartón|piedra|madera|peluche|barro|cera|mármol|bronce|yeso|metal|chocolate|nieve|trapo|miniatura|arena|arcilla)" + FIM + "|del?\\s+(?:jugador|noob|personaje|avatar)" + FIM + "|(?:está\\s+|fue\\s+|es\\s+)?(?:pintad|dibujad|esculpid|impres|bordad|grabad|tallad|estampad|garabatead|imaginari|invisible|retratad)\\p{L}*",
  exceto: "excepto|salvo|menos|sólo|(?<!(?:un|una)\\s)solo|solamente", lenda: "leyendas?|mitos?|cuentan(?=\\s+(?:que|los|las)\\s)|dicen\\s+que|rumor(?:es)?|memorias?|recuerdos?",
  que: "que|donde", passado: "\\p{L}+(?:ó|aron|ieron|aba|aban)|hizo|puso|tuvo|había", por: "\\p{L}+(?:ad|id)[oa]s?\\s+por", ser: "es|son|fue|fueron|está|están|siendo|era|eran"
}
const FR: Lingua2712 = {
  marca: "le|la|les|l|a|à|un|une|se|de|leurs|par|plus|mais|très|quand|tandis|ce|cette|ces|rien|tout|où|personne|des|du|est|dans|et|son|sa|qui|que|n|ne|pas|sur|au|aux|avec|il|elle|sans",
  det: "le|la|les|l|un|une|des|ce|cet|cette|ces|son|sa|ses|mon|ma|mes|notre|nos|leur|leurs|deux|trois|quatre|cinq|six|dix|quelques|plusieurs|tous|toutes|tout|toute|chaque|autre|autres|seul|seule",
  fun: "de|du|des|d|en|dans|à|au|aux|par|pour|avec|sans|sur|sous|entre|vers|contre|chez|et|ou|mais|ni|que|qu|qui|où|quand|pendant|tandis|si|s|comme|est|était|sont|étaient|a|ont|avait|ne|n|pas|plus|il|elle|ils|elles|lui|y|se",
  de: 'de|du|des|d',
  parte: "visages?|têtes?|yeux|œil|regard|mains?|doigts?|poings?|bras|jambes?|pieds?|dos|épaules?|corps|cheveux|bouche|sourire|poitrine|genoux?|nez|oreilles?|cou|expression|silhouettes?|larmes?",
  passa: "groupes?|foule|files?|rangées?|équipes?|paire|duo|trio|dizaines?|centaines?|milliers|cercle|armée|bande|tas|famille|un|une|deux|trois|certains|beaucoup|tous|chacun|reste|moitié|plein[es]{0,2}|plans?|vue|angle|cadrage|près|loin|derrière|devant|face|côté|dessus|dessous|haut|bas|dedans|dehors|autour|milieu|travers|proche|direction|rencontre|peur|fui[ts]?|fuient|fuyai\\p{L}+|échapp\\p{L}*|approch\\p{L}*|éloign\\p{L}*|moqu\\p{L}*|occup\\p{L}*|tomb\\p{L}*|sort\\p{L}*",
  nega: "aucune?|personne\\s+n\\s+(?:a\\s+(?:jamais\\s+)?vu|voit)|où\\s+(?:est|sont)|sans|ni|zéro|(?:pas|plus|jamais|point)\\s+(?:encore\\s+)?(?:de|d|un|une)|plus\\s+aucune?|même\\s+pas|pas\\s+même|absence|manque(?:nt)?",
  foi: "(?:(?:n|ne)\\s+(?:est|était|sont|étaient|sera|seront|s\\s+est)\\s+(?:toujours\\s+)?(?:pas|plus|nulle|jamais)\\s+(?:encore\\s+)?(?:là|ici|visibles?|présent\\p{L}*|dans|en|sur|au|part|arrivé\\p{L}*|venu\\p{L}*|rentré\\p{L}*|revenu\\p{L}*|apparu\\p{L}*|connecté\\p{L}*)|(?:est|était|sont|étaient)\\s+(?:déjà\\s+|tous\\s+|depuis\\s+longtemps\\s+)?(?:(?:absent|introuvable|loin|ailleurs)\\p{L}*|(?:parti|disparu|reparti)\\p{L}*" + ACABA + ")|s\\s+(?:est|était|sont|étaient)\\s+(?:enfui|envolé|échappé)\\p{L}*" + ACABA + "|(?:a|ont|avait|avaient)\\s+(?:déjà\\s+|tous\\s+)?(?:disparu|quitté|déserté|abandonné|fui" + ACABA + ")|(?:n|ne)\\s+(?:appara\\p{L}+|existe\\p{L}*|vien\\p{L}+|revien\\p{L}+|est\\s+jamais\\s+venu)|(?:a|ont)\\s+été\\s+(?:supprimé|banni|effacé|expulsé)\\p{L}*|(?:(?:n\\s+)?(?:arriver|reviendr|viendr|rentrer|apparaîtr)(?:a|ont)|(?:arrive|revient|vient)\\s+(?:demain|plus\\s+tard))" + FIM + ")",
  ainda: "jusqu\\s+à\\s+ce\\s+qu[e]?|avant\\s+qu[e]?|après\\s+qu[e]?|dès\\s+qu[e]?|en\\s+attendant(?:\\s+qu[e]?)?|si|s|au\\s+cas\\s+où|attend\\p{L}*(?:\\s+(?:toujours|encore))?|apparten\\p{L}+\\s+(?:à|au|aux)|(?:monument|hommage|dédié\\p{L}*|adressé\\p{L}*)\\s+(?:à|au|aux)|souvien\\p{L}+(?:\\s+(?:de|du|des|d))?|imagin\\p{L}+",
  como: "comme|(?:mêmes?|aussi)\\s+(?:" + W + "\\s+)?qu[e]?|tel(?:le)?(?:\\s+qu[e]?)?|ressembl\\p{L}*\\s+à|imit\\p{L}*",
  exibe: "montre(?:nt)?|montrant|montrait|affiche(?:nt)?|affichant|affichait|révèle\\p{L}*|indique|indiquant|dit|disant", mostra: "représente(?:nt)?|représentant|écrit|mots?|noms?|titre|surnom|pseudo|(?:décoré|imprimé|peint|brodé)\\p{L}*\\s+(?:de|avec|d)",
  suporte: "affiches?|posters?|écrans?|tableaux?|peintures?|photos?|portraits?|dessins?|panneaux?|pancartes?|fresques?|couvertures?|pages?|drapeaux?|tasses?|autocollants?|moniteurs?|télé|télévision|magazines?|journa(?:l|ux)|livres?|menus?|classement|gâteau|listes?|plaques?(?!\\s+de\\s+press)",
  em: 'sur|dans|à|au|aux|de|du|des|d',
  feito: "faux|petit\\s+jouet",
  feitoDe: "(?:en|de)\\s+(?:plastique|papier|carton|pierre|bois|peluche|argile|cire|marbre|bronze|plâtre|métal|chocolat|neige|sable|miniature|jouet)" + FIM + "|jouet" + FIM + "|(?:est\\s+|était\\s+)?(?:peint(?=\\p{L}*\\s+(?:sur|à|au|en|dans)\\s|\\p{L}*\\s*$)|dessiné|sculpté|imprimé|brodé|gravé|imaginaire|invisible|représenté)\\p{L}*",
  exceto: "sauf|excepté|hormis|à\\s+part|(?<!(?:un|une)\\s)seule?|seulement", lenda: "légendes?|mythes?|on\\s+raconte|dit-on|rumeurs?|mémoire|souvenirs?",
  que: "que|qu|où", passado: "(?:a|avait|ont|avaient)\\s+\\p{L}+|\\p{L}+(?:ait|aient)", por: "\\p{L}+(?:és?|ées?|is?|ies?|us?|ues?|its?|ites?)\\s+par", ser: "est|sont|fut|furent|était|étaient|être|été"
}
const IT: Lingua2712 = {
  marca: "il|lo|la|gli|i|a|se|su|dietro|sotto|sopra|verso|dal|dalla|dallo|solo|nella|nello|sulla|sullo|alla|allo|ai|agli|dei|delle|degli|per|più|ma|molto|quando|suo|nessuno|niente|tutto|un|una|del|nel|è|e|con|che|non|di|della|sul|al|si|l",
  det: "il|lo|la|i|gli|le|l|un|uno|una|questo|questa|questi|queste|quel|quello|quella|quei|quegli|quelle|suo|sua|suoi|sue|mio|mia|nostro|due|tre|quattro|cinque|sei|dieci|alcuni|alcune|qualche|molti|molte|vari|varie|tutto|tutta|tutti|tutte|ogni|altro|altra|altri|altre|unico|unica|solo",
  fun: "di|del|dello|della|dell|dei|degli|delle|d|in|nel|nello|nella|nell|nei|negli|nelle|a|al|allo|alla|all|ai|agli|alle|da|dal|dallo|dalla|dall|su|sul|sullo|sulla|sull|per|con|senza|tra|fra|verso|contro|e|o|ma|né|che|chi|dove|quando|mentre|se|come|è|era|sono|erano|ha|hanno|c|ci|non|lui|lei|loro|si|già|più",
  de: 'di|del|dello|della|dell|dei|degli|delle|d',
  parte: "volt[oi]|facc[ei]|faccia|test[ae]|occhi[o]?|sguardo|man[oi]|dit[ao]|pugn[oi]|bracci[ao]|gamb[ae]|pied[ei]|schien[ae]|spall[ae]|corp[oi]|capelli|bocca|sorriso|petto|ginocchi[ao]?|naso|orecchi[eo]|collo|espressione|sagom[ae]|silhouette|lacrim[ae]",
  passa: "grupp[oi]|folla|fil[ae]|squadr[ae]|coppia|duo|trio|decine|centinaia|migliaia|cerchio|esercito|banda|mucchio|famiglia|uno|una|due|tre|alcuni|alcune|molti|molte|tutti|tutte|ognuno|resto|metà|pien[oaie]|piano|inquadratura|vista|angolo|vicino|lontano|dietro|davanti|fronte|lato|fianco|sopra|sotto|dentro|fuori|attorno|intorno|mezzo|attraverso|accanto|direzione|incontro|paura|cura|fugg\\p{L}+|scapp\\p{L}+|avvicin\\p{L}+|allontan\\p{L}+|rid\\p{L}+|cad\\p{L}+|esc\\p{L}+",
  nega: "nessun[oa]?|nessuno\\s+(?:vede|ha\\s+(?:mai\\s+)?visto)|non\\s+un[oa]?|dov\\s+è|dove\\s+(?:è|sono)|senza|né|zero|neanche|nemmeno|neppure|manca(?:no)?|assenza|niente|non\\s+(?:c\\s+è|c\\s+era|ci\\s+sono|c\\s+erano|esist\\p{L}+|si\\s+ved\\p{L}+|appa\\p{L}+|rest[ao]|restano)(?:\\s+più)?(?:\\s+alcun[oa]?)?",
  foi: "(?:non\\s+(?:è|era|sono|erano)\\s+(?:più\\s+|ancora\\s+|mai\\s+)?(?:qui|lì|là|qua|visibil\\p{L}+|present\\p{L}+|in|nel\\p{L}*|a|al\\p{L}*|arrivat\\p{L}+|tornat\\p{L}+|entrat\\p{L}+)|(?:è|era|sono|erano)\\s+(?:già\\s+|ormai\\s+|tutti\\s+|da\\s+tempo\\s+)?(?:(?:assent|introvabil|lontan|altrove)\\p{L}*|(?:sparit|scompars|andat|partit|uscit|fuggit|scappat|evas)\\p{L}*(?:\\s+via)?" + ACABA + ")|se\\s+(?:n\\s+è|ne\\s+(?:è|sono))\\s+(?:già\\s+)?andat\\p{L}+|(?:è|sono)\\s+stat[oaie]\\s+(?:eliminat|cancellat|bannat|espuls)\\p{L}+|non\\s+(?:appare|appaiono|compare|esiste|c\\s+è|ci\\s+sono|si\\s+ved\\p{L}+|arriva|torna)|(?:ha|hanno|aveva)\\s+(?:già\\s+)?(?:lasciato|abbandonato)|(?:arriverà|tornerà|verrà|arriveranno|torneranno|(?:arriva|torna)\\s+(?:domani|più\\s+tardi))" + FIM + ")",
  ainda: "finché(?:\\s+non)?(?:\\s+" + W + ")?|fino\\s+a\\s+quando(?:\\s+non)?(?:\\s+" + W + ")?|prima\\s+che(?:\\s+" + W + ")?|dopo\\s+che|qualora|appena|se|nel\\s+caso|in\\s+attesa\\s+(?:di|del\\p{L}*)|aspett\\p{L}+|apparten\\p{L}+\\s+al?\\p{L}{0,2}|(?:monument[oi]|omaggio|tributo|dedicat[oaie]|indirizzat[oaie])(?:\\s+di\\s+" + W + ")?\\s+al?\\p{L}{0,2}|ricord\\p{L}+(?:\\s+più)?|immagin\\p{L}+",
  como: "come|quanto|stess[oaie]\\s+(?:" + W + "\\s+)?(?:di|che)|simil[ei]\\s+al?\\p{L}{0,2}|somigli\\p{L}*(?:\\s+al?\\p{L}{0,2})?|imit\\p{L}*",
  exibe: "mostra(?:no|va|ndo)?|rivel\\p{L}+|dice|diceva|dicono", mostra: "raffigur\\p{L}+|ritra\\p{L}+|rappresent\\p{L}+|scritt[oa]|parol[ae]|nom[ei]|titolo|soprannome|(?:stampat|dipint|decorat|ricamat)[oaie]\\s+con",
  suporte: "poster|manifest[oi]|cartell[oi]|cartellon[ei]|scherm[oi]|quadr[oi]|dipint[oi]|foto|fotografi[ae]|ritratt[oi]|disegn[oi]|insegn[ae]|mural[ei]|murales|copertin[ae]|pagin[ae]|bandier[ae]|tazz[ae]|adesiv[oi]|monitor|tv|televisor[ei]|televisione|rivist[ae]|giornal[ei]|monet[ae]|libr[oi]|men[uù]|classifica|torta|list[ae]|targ(?:a|he)",
  em: 'su|sul|sullo|sulla|sull|in|nel|nello|nella|nell|di|del|della|dell',
  feito: "finto|finta|immaginari[oa]|invisibile",
  feitoDe: "(?:di|in)\\s+(?:plastica|carta|cartone|pietra|legno|peluche|argilla|cera|marmo|bronzo|gesso|metallo|cioccolato|neve|sabbia|pezza|miniatura)" + FIM + "|giocattolo" + FIM + "|(?:è\\s+|era\\s+)?(?:dipint|disegnat|scolpit|stampat|ricamat|incis|intagliat|immaginari|invisibil|raffigurat)\\p{L}*",
  exceto: "tranne|eccetto|salvo|(?<!(?:un|uno|una)\\s)solo|soltanto", lenda: "leggend[ae]|mit[oi]|si\\s+racconta|raccontano|dicono\\s+che|memori[ae]|ricord[oi]",
  que: "che|dove|cui", passado: "(?:ha|aveva|hanno|avevano)\\s+\\p{L}+|\\p{L}+(?:ò|ì|arono|irono|ava|avano|eva|evano|iva)|fece|mise", por: "\\p{L}+(?:at|it|ut|st|tt|rs)[oaie]\\s+da(?:l|llo|lla|ll|i|gli|lle)?", ser: "è|sono|viene|vengono|fu|furono|era|erano|venne|vennero"
}
const DE: Lingua2712 = {
  marca: "als|wie|aber|so|noch|nur|hier|jetzt|wird|hat|bei|aus|vom|zum|einer|eines|der|die|das|den|dem|des|ein|eine|einen|einem|ist|sind|im|am|mit|auf|und|nicht|kein|keine|von|zu|sich|er|sie|war",
  det: "der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|dieser|diese|dieses|diesen|diesem|jener|jene|jenes|jenen|jenem|sein|seine|seinen|seinem|seiner|seines|ihr|ihre|ihren|ihrem|ihrer|ihres|mein\\p{L}{0,2}|unser\\p{L}{0,2}|zwei|drei|vier|fünf|sechs|zehn|einige|einigen|viele|vielen|mehrere|mehreren|alle|allen|jeder|jede|jeden|jedem|beide|beiden|andere|anderen|anderer|einzige|einziger|einzigen|einzelne[rnms]?",
  fun: "von|vom|in|im|ins|an|am|auf|aus|bei|beim|mit|nach|zu|zum|zur|für|ohne|über|unter|vor|hinter|neben|zwischen|durch|gegen|um|und|oder|aber|noch|dass|ob|wo|wenn|als|während|bis|bevor|nachdem|weil|wie|ist|sind|war|waren|hat|haben|hatte|wird|werden|wurde|nicht|kein|keine|keinen|er|sie|es|ihn|ihm|sich|nur|auch|schon|da|hier|dort",
  de: 'von|vom',
  parte: "gesicht\\p{L}{0,3}|kopf|köpfe\\p{L}?|augen?|blick|hand|hände|händen|finger\\p{L}?|faust|fäuste\\p{L}?|arme?n?|beine?n?|füße?n?|fuß|rücken|schultern?|körper\\p{L}?|haare?n?|mund|lächeln|brust|knien?|nase|ohren?|hals|ausdruck|silhouetten?|umrisse?n?|tränen",
  passa: "gruppen?|menge|reihen?|schlange|teams?|mannschaft\\p{L}{0,2}|paar|duo|trio|dutzend\\p{L}?|hunderte?|tausende?|kreis|armee|bande|haufen|familie|horde|schar|eine[rsm]?|zwei|drei|einige|viele|alle|rest|hälfte|voll|voller|nahaufnahme\\p{L}?|großaufnahme\\p{L}?|aufnahme\\p{L}?|einstellung|totale|ansicht|vordergrund|nähe|seite|richtung|wird|werden|wurde|wurden|umgeben|gefolgt|verfolgt|gejagt|weg|weit|entfernt",
  nega: "kein(?:e|en|em|er|es)?|niemand\\s+(?:hat|sieht|sah)|wo\\s+(?:ist|sind|bleibt|bleiben)|ohne|weder|null|nicht\\s+(?:ein\\p{L}{0,2}|einmal|mal)|nie\\s+ein\\p{L}{0,2}|niemals|fehlt|fehlen|weder[^.]*\\snoch",
  foi: "(?:(?:ist|sind|war|waren|hat|haben|hatte|hatten|wurde|wurden)\\s+(?:" + W + "\\s+){0,6}?(?:nicht\\s+(?:mehr\\s+)?(?:da|hier|dort|zu\\s+sehen|sichtbar|anwesend|im|in|auf|an|angekommen|gekommen|zurück|erschienen|online)|noch\\s+nicht\\s+(?:da|hier|angekommen|gekommen|erschienen|zurück|eingetroffen|aufgetaucht)|(?<!(?:dem|den|einem|einen)\\s)weg|fort|verschwunden|weggegangen|nirgends|nirgendwo|abwesend|abgereist|(?<!nicht\\s)verlassen|ausgeloggt|gelöscht|gebannt|\\p{L}*teleportiert|rausgeworfen|entfernt|keine?[rsnm]?\\s+mehr|weitergezogen)" + FIM + "|(?:erscheint|erscheinen|kommt|kommen|erschien|auftaucht)\\s+(?:noch\\s+)?(?:nicht|nie|niemals)|(?:fehlt|fehlen)" + FIM + "|(?:ist|sind|war|waren)\\s+(?:(?:schon|längst|bereits|lange)\\s+)*(?:gegangen|geflohen|geflüchtet)" + FIM + "|(?:nicht|nie)\\s+(?:kommt|da\\s+ist|erscheint)|(?:kommt|kommen|kehrt|erscheint)\\s+(?:" + W + "\\s+)?(?:erst|morgen|später|bald)" + FIM + "|[^,.]*\\swürden?" + FIM + ")",
  ainda: "bis|bevor|ehe|nachdem|falls(?:\\s+(?:je|jemals|doch))?|sofern|sobald|warte\\p{L}{0,3}\\s+(?:" + W + "\\s+){0,5}?auf|gehör\\p{L}+(?:\\s+(?:einst|früher|mal|einmal|nur|noch))?|erinner\\p{L}+(?:\\s+sich)?\\s+an|denkmal\\s+für",
  como: "wie|gleicht|ähnelt|ähneln|als(?=\\s+ein(?:e|en|em|er|es)?\\s)|form",
  exibe: "zeigt|zeigen|zeigte|zeigten|zeigend\\p{L}*", mostra: "darstellt|darstellen|wort|wörter|name|namen|titel|aufschrift|spitzname|liest|lautet|(?:bedruckt|bemalt|bestickt|verziert)\\s+mit",
  suporte: "plakat\\p{L}{0,3}|poster\\p{L}?|bildschirm\\p{L}{0,3}|monitor\\p{L}{0,3}|gemälde\\p{L}?|bild(?:es|er|ern|s)?|fotos?|porträts?|zeichnung\\p{L}{0,2}|schild(?:er|ern|es|s)?|wandbild\\p{L}{0,3}|cover|titelbild\\p{L}{0,3}|seiten?|fahnen?|tassen?|aufkleber\\p{L}?|fernseher\\p{L}?|zeitschrift\\p{L}{0,2}|zeitung\\p{L}{0,2}|münzen?|buch|buches|bücher\\p{L}?|menüs?|rangliste|torte|leinwand|liste|karte",
  em: 'auf|in|im|an|am|aus',
  feito: "spielzeug|hölzern\\p{L}{0,2}|steinern\\p{L}{0,2}|gemalt\\p{L}{0,2}|gezeichnet\\p{L}{0,2}|gedruckt\\p{L}{0,2}|geschnitzt\\p{L}{0,2}|unsichtbar\\p{L}{0,2}|ausgestopft\\p{L}{0,2}|gestrickt\\p{L}{0,2}",
  feitoDe: "aus\\s+(?:plastik|papier|pappe|stein|holz|plüsch|ton|wachs|marmor|bronze|gips|metall|schokolade|zucker|schnee|stoff|sand)" + FIM + "|(?:ist\\s+|sind\\s+)?(?:" + W + "\\s+){0,4}(?:gemalt|gezeichnet|gedruckt|geschnitzt|abgebildet|gemeißelt|eingraviert|gestickt)" + FIM,
  exceto: "außer|bis\\s+auf|nur", lenda: "legenden?|mythos|mythen|sagt\\s+man|man\\s+(?:sagt|erzählt)|erzählt\\s+man|sagen?|gerüchte?n?|erinnerung(?:en)?",
  que: "", passado: "", por: "", ser: ""
}
const RU: Lingua2712 = {
  marca: '[а-яё]+',
  det: "этот|эта|эти|этого|тот|того|те|его|её|их|мой|наш|свой|своего|один|одного|одна|два|двух|две|три|трёх|четыре|пять|несколько|много|все|всех|каждый|каждого|другой|другого|другие|других|единственный|единственного",
  fun: "у|к|ко|за|на|под|над|перед|от|из|с|со|возле|около|вокруг|мимо|вместо|среди|напротив|позади|сквозь|через|про|о|об|для|без|до|после|в|во|и|а|но|или|что|как|где|когда|пока|если|не|ни|нет|он|она|они|это|уже|ещё|еще|был|была|были|только|лишь|рядом|тут|там|здесь",
  de: '',
  parte: "лиц\\p{L}{1,3}|голов\\p{L}{0,3}|глаз\\p{L}{0,3}|взгляд\\p{L}{0,2}|рук\\p{L}{0,3}|пал[ье]ц\\p{L}{0,3}|кулак\\p{L}{0,3}|ног\\p{L}{0,3}|спин\\p{L}{1,2}|плеч\\p{L}{0,3}|тел[оаеу]\\p{L}{0,2}|волос\\p{L}{0,3}|рот|улыбк\\p{L}{1,2}|груд\\p{L}{1,3}|колен\\p{L}{1,3}|нос|силуэт\\p{L}{0,3}|сл[её]з\\p{L}{0,2}",
  passa: "групп\\p{L}{1,2}|толп\\p{L}{1,2}|ряд\\p{L}{0,2}|очеред\\p{L}{1,2}|команд\\p{L}{1,2}|пар[аыеу]|десятк\\p{L}{1,2}|сотн\\p{L}{1,2}|тысяч\\p{L}?|круг\\p{L}?|арми\\p{L}{1,2}|куч\\p{L}|семь\\p{L}{1,2}|план\\p{L}{0,2}|кадр\\p{L}?|часть|половин\\p{L}|большинство|много|мало|несколько|пол[оа]н\\p{L}?|полно",
  nega: "без|где|никто\\s+не\\s+вид\\p{L}+|нет|ни|никак\\p{L}{1,3}|ноль|отсутств\\p{L}+|не\\s+(?:видно|было|осталось|существует|хватает)",
  foi: "(?:" + W + "\\s+){0,4}?(?:нет|и\\s+след\\s+простыл|(?:придёт|придет|вернётся|вернется|появится)|не\\s+(?:видно|было|стало|осталось|добрал\\p{L}+|дош\\p{L}+|приш\\p{L}+|появ\\p{L}+|верн\\p{L}+|существ\\p{L}+|вошёл|вошел)|(?:исчез(?:ла|ли)?|пропал\\p{L}?|уш[её]л|ушла|ушли|уехал\\p{L}?|сбежал\\p{L}?)" + ACABA + "|покинул\\p{L}?|отсутств\\p{L}+|вышел\\s+из\\s+(?:игры|сети|чата)|удал[её]н\\p{L}{0,2}|забанен\\p{L}?)" + FIM,
  ainda: "до\\s+того\\s+как|прежде\\s+чем|после\\s+того\\s+как|если|ждёт|ждет|ждут|ждал\\p{L}?|в\\s+ожидании|принадлеж\\p{L}+|памятник\\p{L}{0,2}|помн\\p{L}+|представь\\p{L}*",
  como: "размером\\s+с|величиной\\s+с|словно|будто|как|похож\\p{L}*\\s+на|форме|виде|чем",
  exibe: "показыва\\p{L}+", mostra: "изображ\\p{L}+|изображён\\p{L}*|написано?|слово|слова|имя|имени|надпис\\p{L}+|ник|прозвище",
  suporte: "плакат\\p{L}{0,3}|постер\\p{L}{0,3}|экран\\p{L}{0,3}|картин\\p{L}{1,3}|фото\\p{L}*|портрет\\p{L}{0,3}|рисун\\p{L}+|вывеск\\p{L}{1,2}|табличк\\p{L}{1,2}|обложк\\p{L}{1,2}|страниц\\p{L}{1,2}|флаг\\p{L}{0,2}|кружк\\p{L}{1,2}|наклейк\\p{L}{1,2}|монитор\\p{L}{0,2}|телевизор\\p{L}{0,2}|журнал\\p{L}{0,2}|газет\\p{L}{1,2}|монет\\p{L}{1,2}|книг\\p{L}{1,2}|меню|спис\\p{L}{2,3}|доск\\p{L}{1,2}",
  em: 'на|в|с|со',
  feito: "игрушечн\\p{L}{2,3}|пластиков\\p{L}{2,3}|деревянн\\p{L}{2,3}|каменн\\p{L}{2,3}|бумажн\\p{L}{2,3}|плюшев\\p{L}{2,3}|нарисованн\\p{L}{2,3}|невидим\\p{L}{2,3}|воображаем\\p{L}{2,3}",
  feitoDe: "из\\s+(?:пластика|бумаги|картона|камня|дерева|глины|воска|мрамора|бронзы|гипса|металла|шоколада|снега|ткани|песка)" + FIM + "|(?:был\\p{L}?\\s+)?(?:нарисован|изображ[её]н|напечатан|вырезан|высечен)\\p{L}*",
  exceto: "кроме|только|лишь", lenda: "легенд\\p{L}{1,3}|миф\\p{L}{0,2}|говорят|рассказывают|слух\\p{L}{0,2}|памят\\p{L}{1,2}|воспоминани\\p{L}{1,3}",
  que: "котор\\p{L}{2,3}|где|что", passado: "\\p{L}{2,}(?:л|ла|ло|ли)", por: "", ser: ""
}
/** As outras línguas do menu: só a negação, perto da palavra. As marcas servem para não tomar holandês por alemão. */
const OUTRAS: Record<string, string> = { nl: 'de|het|een|en|van|is|op|met|niet|naar|zijn|voor|aan|er|door|staat|geen|zich', pl: 'na|w|z|się|i|jest|nie|do|jego|jej|po|za|przez|od|to|bez|ma', tr: 'bir|ve|bu|da|de|için|ile|var|yok|gibi|o|çok', id: 'yang|di|dan|itu|ini|ke|dari|dengan|tidak|seorang|ada|tanpa', ar: '[\\u0600-\\u06ff]+', hi: '[\\u0900-\\u097f]+', he: '[\\u0590-\\u05ff]+' }
const NEGA_ANTES = new RegExp(INI + '(?:geen|zonder|niet\\s+(?:één|een)|bez|żad\\p{L}+|ani|hiç(?:bir)?|tanpa|tak\\s+ada|(?:nie\\s+ma|nie\\s+było|tidak\\s+ada|لا\\s+يوجد|لا\\s+توجد|ليس\\s+هناك)(?:\\s+' + W + '){0,2}?|بدون|بلا|אין|בלי)\\s+(?:' + W + '\\s+)?$', 'iu'), NEGA_DEPOIS = new RegExp('^\\s+(?:' + W + '\\s+){0,3}?(?:yok(?:tu)?|nergens|nie\\s+ma|is\\s+(?:al\\s+)?(?:weg|vertrokken|verdwenen)|zniknął|odszedł|gitmiş|gitti|tidak\\s+ada|के\\s+बिना|नहीं\\s+है)' + FIM, 'iu')
const LETRAS: ReadonlyArray<readonly [string, RegExp]> = [['pl', /[ąćęłńśźż]/iu], ['tr', /[ğışİ]/u], ['de', /[äß]/iu], ['pt', /[ãõ]/iu], ['es', /[ñ¿¡]/iu], ['fr', /œ|qu['’]|(?:eau|eux|oir)(?![\p{L}])/iu], ['it', /[ìò]|c['’]è|dell['’]|nell['’]/iu], ['nl', /ij(?![\p{N}])/iu]]

/** Verbo de quem está numa tela ou num papel, nas sete línguas. */
const APARECE = '(?:(?:is|are|was|were)\\s+(?:shown|displayed|pictured|seen|projected)|flash\\p{L}*|blink\\p{L}*|appears?|glows?|flickers?|scrolls?|smiles?|stares?|grins?|aparecem?|pisca\\p{L}*|brilha\\p{L}*|sorri\\p{L}*|brillan?|parpadea\\p{L}*|sonríen?|sourit|apparaît|clignote\\p{L}*|brille\\p{L}*|lampeggia\\p{L}*|appare|appaiono|sorride|erscheint|leuchtet|lächelt|blinkt|мигает|появляется|улыбается)'
const EN_FECHA = new RegExp('^(?:' + EN.det + '|' + EN.fun + ')$', 'iu')
const TABELAS = { en: EN, pt: PT, es: ES, fr: FR, it: IT, de: DE, ru: RU }, NADA = /(?!)/u
const LINGUAS = Object.fromEntries(Object.entries(TABELAS).map(([n, l]) => {
  const nome = '(?:(?:' + l.det + ')\\s+){0,2}(?:(?!(?:' + l.det + '|' + l.fun + ')\\s)' + W + '\\s+){0,2}$', antes = (x: string) => (x ? new RegExp(INI + '(?:' + x + ')\\s+' + nome, 'iu') : NADA), depois = (x: string) => (x ? new RegExp('^\\s+(?:' + x + ')', 'iu') : NADA)
  return [n, { nega: antes(l.nega), ainda: antes(l.ainda), como: antes(l.como), mostra: antes(l.mostra), exibe: antes(l.exibe), exceto: antes(l.exceto), feito: new RegExp(INI + '(?:' + l.feito + ')\\s+(?:' + W + '\\s+)?$', 'iu'), feitoDe: depois(l.feitoDe), foi: new RegExp('^\\s*' + l.foi, 'iu'), lenda: new RegExp(INI + '(?:' + l.lenda + ')' + FIM, 'iu'),
    de: l.de ? new RegExp('(?:(?:(' + W + ')\\s+)?(' + W + ')\\s+)?' + INI + '(?:' + l.de + ')\\s+' + nome, 'iu') : NADA, passa: new RegExp('^(?:' + l.parte + '|' + l.passa + ')$', 'iu'), corpo: new RegExp('^(?:\\s+(?!(?:' + l.fun + ')\\s)' + W + '){0,2}?\\s+(?:' + l.parte + ')' + FIM, 'iu'),
    noSuporte: new RegExp('^(?:\\s+(?:\\d+|one|two))?(?:\\s+' + APARECE + ')?\\s+(?:' + l.em + ')\\s+(?:(?:' + l.det + ')\\s+)?(?:' + W + '\\s+){0,2}?(?:' + l.suporte + ')' + FIM, 'iu'), suporte: new RegExp(INI + '(?:' + l.suporte + ')' + FIM, 'iu'), escrito: new RegExp(INI + '(?:' + l.suporte + '|' + l.mostra + '|' + l.exibe + ')' + FIM, 'iu'), comSuporte: new RegExp(INI + '(?:' + l.suporte + ')(?:\\s+' + W + '){0,5}?\\s+(?:with|of|com|con|avec|mit|с|со|de)\\s+' + nome, 'iu'),
    queFez: l.que ? new RegExp(INI + '(?:' + l.que + ')\\s+(?:' + l.passado + ')\\s+' + nome, 'iu') : NADA, que: antes(l.que), fez: depois(l.passado ? '(?:' + l.passado + ')' + FIM : ''), por: antes(l.por), ser: l.ser ? new RegExp(INI + '(?:' + l.ser + ')\\s+(?:' + W + '\\s+){0,2}(?:' + l.por + ')\\s+' + nome, 'iu') : NADA, nome: new RegExp(INI + nome, 'iu'), fecha: new RegExp('^(?:' + l.det + '|' + l.fun + ')$', 'iu') }]
})) as Record<string, Record<'nega' | 'ainda' | 'como' | 'mostra' | 'exibe' | 'exceto' | 'feito' | 'feitoDe' | 'foi' | 'lenda' | 'de' | 'passa' | 'corpo' | 'noSuporte' | 'suporte' | 'escrito' | 'comSuporte' | 'queFez' | 'que' | 'fez' | 'por' | 'ser' | 'nome' | 'fecha', RegExp>>
const MARCAS = [...Object.entries(TABELAS).map(([k, l]) => [k, l.marca] as const), ...Object.entries(OUTRAS)].map(([k, m]) => [k, new RegExp('^(?:' + m + ')$', 'iu')] as const)
/** A própria palavra já diz a língua: "giocatore", "Spieler", "игрок". */
const DA_PALAVRA: ReadonlyArray<readonly [string, RegExp]> = [['en', /^(?:players?|characters?|bacon|villagers?|block)/iu], ['pt', /^(?:jogador|personage[mn]|bonec)/iu], ['es', /^(?:jugador|personaje|muñec)/iu], ['fr', /^(?:joueu|personnage)/iu], ['it', /^(?:giocat|personagg)/iu], ['de', /^(?:spieler|figur|charakter|blockfigur)/iu], ['ru', /^[а-яё]/iu], ['nl', /^(?:speler|personages?$|figuur)/iu], ['pl', /^(?:gracz|postać|postac|awatar)/iu], ['tr', /^(?:oyuncu|karakter)/iu]]
/** De que língua é a frase: cada palavra fechada vale um ponto, dividido entre as línguas que a usam. */
function linguaDe(frase: string, palavra = ''): string {
  const pontos = new Map<string, number>(), soma = (k: string, n: number) => pontos.set(k, (pontos.get(k) ?? 0) + n)
  for (const w of frase.match(/[\p{L}\p{M}]+/gu) ?? []) { const quais = MARCAS.filter(([, re]) => re.test(w)); for (const [k] of quais) soma(k, 1 / quais.length) }
  for (const [k, re] of LETRAS) if (re.test(frase)) soma(k, 1.5)
  for (const [k, re] of DA_PALAVRA) if (re.test(palavra)) soma(k, 1.5)
  return [...pontos].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'en'
}
/** O que é imagem de alguém sem ser papel nem tela. */
const RETRATO = new RegExp(INI + '(?:statues?|sculptures?|mosaics?|holograms?|carvings?|engravings?|reliefs?|visions?|maps?|estátuas?|esculturas?|mosaicos?|hologramas?|mapas?|estatuas?|sculpture|mosaïque|hologramme|carte|statua|scultura|mosaico|ologramma|mappa|skulptur|mosaik|hologramm|landkarte|стату\\p{L}{1,2}|мозаик\\p{L}|голограмм\\p{L}|карт\\p{L})' + FIM, 'iu')
const NA_ROUPA = new RegExp('^\\s+(?:on|na|nas|sobre|en\\s+la|auf|sur|sulla|sulle|на)\\s+(?:(?:the|an?|his|her|la|le|un|une|uma?|una|einem|dem|seinem)\\s+)?(?:' + W + '\\s+){0,2}?(?:t-?shirts?|shirts?|camisetas?|magliett[ae]|футболк\\p{L}{1,2})' + FIM, 'iu')
const CAMERA = new RegExp(INI + '(?:camera|shots?|scene|view|angle|frame|clip|video|pan|close-?up|footage|câmera|cena|plano|tomada|cámara|escena|toma|caméra|scène|vue|plan|inquadratura|telecamera|scena|kamera|szene|einstellung|камера|кадр|сцена)' + FIM, 'iu')
const IRREGULARES_EN = 'ran|fell|stood|sat|held|took|found|saw|got|went|came|left|lost|hid|threw|won|built|made|woke|rode|flew|fought|swam|said|told|felt|kept|began|broke|brought|caught|chose|dug|drew|drank|drove|ate|gave|grew|heard|hit|hung|knew|lay|laid|led|let|lit|met|paid|put|read|rose|sang|sank|shook|shot|shut|slept|slid|spoke|spun|spent|stole|struck|strung|swung|thought|tore|wore|wrote|cut|burst|crept|fled|froze|leapt|wept|sprang|stuck|dove|rang|blew|bent|bit|dealt|dreamt|forgot|knelt|quit|shone|sought|spat|split|spread|stung|swept|swore|taught|wound|beat|became|clung|flung|ground|slung|slunk|strode|strove|wove|wrung|bought|sold|sent|set|sewed|shrank|slit|sped|stank|trod|understood|withdrew|overcame|awoke|arose|bore|bled|bred|cast|cost|fed|forgave|hurt|leant|learnt|lent|meant|mistook|rid|spelt|spilt|spoilt|undid|upset'
/** Inglês: a palavra logo depois do boneco é o verbo dele, uma ligação ou um advérbio. */
const SEGUE_EN = new RegExp('^(?:' + EN.fun + '|' + EN.det + "|\\p{L}{2,}(?:s|ed|ing|ly|wards?)|" + IRREGULARES_EN + "|almost|nearly|soon|often|somehow|meanwhile|first|later|instead|half|very|once|twice|maybe|perhaps|already|yet|sometimes|together|anyway|thus|rather|quite|barefoot|headfirst|uphill|downhill|upstairs|downstairs|onstage|offstage|midair|everywhere|somewhere|nowhere|next|last|forever|seldom|indeed|likewise|otherwise|therefore|however|alone|asleep|awake|still|just|now|again|also|too|even|ever|here|himself|herself|mid-?\\p{L}*|\\p{L}+-(?:down|deep|first))$", 'iu')
/** Um verbo já conjugado: se vem depois da palavra seguinte, essa palavra era um nome ("player count drops"). */
const FINITO_EN = new RegExp('^(?:\\p{L}{2,}(?:s|ed)|is|are|was|were|has|had|' + IRREGULARES_EN + ')$', 'iu')
const ESPERA_EN = /^(?:waits?|waiting|waited|looks?|looking|looked|search\p{L}*|longs?|longing|calls?|calling|called|hop\p{L}{2,3}|wish\p{L}*|hunt\p{L}*|asks?|asking|reserved|prepared|designed|intended|players?|noobs?|passes|tickets|keys|gifts|traps|rules|seats|chairs|rooms|names|signs|words|maps|shoes|hats)$/iu
const GRUPO_EN = /^(?:army|team|crew|squad|crowd|gang|group|family|twins?|duo|pair|trio|character|avatar|player|noob|hero|silhouette|body|guard|knight|king|queen|warrior)$/iu
/** Coisas que levam o nome dele: "player stats", "noob statue", "character selection screen". Seguidas de "his", "the", "up", são verbo: "counts his coins". */
const COISA_EN = /^(?:names?|stats|skins?|models?|portraits?|items?|profiles?|sheets?|cards?|icons?|figures?|figurines?|statues?|toys?|dolls?|parts?|cloth(?:es|ing)|outfits?|gear|bases?|lists?|slots?|(?:name)?tags?|badges?|costumes?|socks?|gloves?|capes?|belts?|swords?|shields?|chairs?|beds?|rooms?|doors?|homes?|keys?|cups?|plates?|bags?|backpacks?|eggs?|cars?|boats?|t-?shirts?|shirts?|posters?|pictures?|photos?|drawings?|stickers?|prints?|outlines?|shadows?|footprints?|footsteps?|voices?|graves?|troph(?:y|ies)|masks?|helmets?|hats?|caps?|shoes?|boots?|houses?|screens?|menus?|counts?|counters?|accounts?|settings?|files?|shops?|stores?|logos?|signs?|pages?|selection|select|customi[sz]ation|creation|designs?|style|reference|consistency|shape|emblems?|banners?|flags?|numbers?|level|id|score|scoreboard|leaderboard)$/iu
const E_VERBO_EN = /^(?:the|an?|his|her|its|their|this|that|these|those|one|two|three|some|every|each|all|it|him|them|himself|herself|out|up|down|off|away|back|with|through|in|to|for|from|into|onto)$/iu
const PASSADO_EN = new RegExp('^\\s+(?:(?:last|first|never|always|\\p{L}+ly)\\s+)?(?:had|has|was|were|(?:was\\s+|were\\s+)?once|\\p{L}+ed|' + IRREGULARES_EN + ')(?![\\p{L}])', 'iu'), QUE_FEZ_EN = new RegExp(INI + '(?:that|which|who)\\s+(?:once\\s+)?(?:\\p{L}+ed|' + IRREGULARES_EN + ')$', 'iu')
/** "The ghost town once bustled with characters", "früher", "antaño": o que se conta já passou. "Once upon a time" abre a história, e nela ele está. */
const OUTRORA = new RegExp(INI + '(?:(?<!(?:at|for)\\s)once(?!\\s+(?:upon|again|more))|formerly|long\\s+ago|years\\s+ago|used\\s+to|outrora|antigamente|antaño|antiguamente|jadis|autrefois|einst|früher|damals|когда-то|давным-давно|некогда)' + FIM, 'iu')
const semElisao = (s: string): string => s.replace(/(?<![\p{L}])(l|d|qu|n|s|c|j|m|t|jusqu|dell|nell|all|sull|dall|un)['’](?=\p{L}|$)/giu, '$1 ')

/** Inglês: o boneco só dá nome a outra coisa? "The player count drops", "an avatar editor window floats": nomes, e só depois o verbo. "The noob counts his coins", "the noob barely escapes": o verbo é dele. */
function nomeColado(a: string, d: string): boolean {
  const ws = /^(?:\s+[\p{L}'’-]+){1,4}/u.exec(d)?.[0].trim().split(/\s+/u) ?? [], [w = '', x = ''] = ws
  if (/(?<![\p{L}])(?:watch|let|make|see|help|hear)\p{L}{0,3}\s+(?:(?:the|an?|his|her|this)\s+)?(?:[\p{L}-]+\s+)?$/iu.test(a) && !COISA_EN.test(/^\s+([\p{L}'’-]+)/u.exec(d)?.[1] ?? '')) return false // "watch the noob climb tall walls"
  if (/^\s+[\p{L}-]+\s+(?:in|on|over|under)\s+(?:his\s+|her\s+)?(?:hand|arm|shoulder)/iu.test(d)) return false // "the noob sword in hand charges"
  if (COISA_EN.test(w)) return !(/s$/iu.test(w) && E_VERBO_EN.test(x))
  if (!w || SEGUE_EN.test(w) || JOGO_2712.seres(w).length || ((GRUPO_EN.test(w) || ehPalavraDeGente2612(w)) && (!x || EN_FECHA.test(x) || FINITO_EN.test(x) || SEGUE_EN.test(x)))) return false // "a noob army marches", "the noob chef flips"
  for (const y of ws.slice(1)) { if (EN_FECHA.test(y) && !/^(?:is|are|was|were|has|had)$/iu.test(y)) return false; if (FINITO_EN.test(y)) return true }
  return false
}
/** Por que o boneco não está na cena; null = está. "a" e "d": a frase antes e depois da palavra. */
function motivo(a0: string, d0: string, palavra: string, nomeProprio: boolean, fundo = 0, lingua?: string): string | null {
  if (/^[-–]\p{L}/u.test(d0)) return 'nome colado' // "noob-shaped", "Noob-Hut"
  const k = lingua ?? linguaDe(a0 + ' ' + d0, palavra), L = LINGUAS[k]
  if (!L) return NEGA_ANTES.test(a0.split(',').pop() ?? '') || NEGA_DEPOIS.test(d0) ? 'negado' : null
  const inteiro = k === 'fr' || k === 'it' ? semElisao(a0) : a0, virgula = inteiro.lastIndexOf(','), a = virgula >= 0 ? inteiro.slice(virgula + 1) : inteiro, d = k === 'fr' || k === 'it' ? semElisao(d0) : d0
  if (/^['’]s?(?![\p{L}])/u.test(d)) { // dono de uma coisa, ou "is" encurtado
    const r = d.replace(/^['’]s?/u, ''), parte = L.corpo.exec(r)
    if (parte) return fundo < 3 ? motivo(a0, r.slice(parte[0].length), 's', false, fundo + 1, k) : null // "a poster with the noob's face"
    return /^\s+(?:not\s+)?(?:\p{L}+ing)(?:\s*$|\s*,|\s+(?:the|an?|his|her|in|on|at|to|from|over|under|through|toward|towards|across|around|behind|down|up|away|fast|and|with|into)(?![\p{L}]))/iu.test(r) || /^\s+(?:trapped|stuck|lost|alone|asleep|here|there|in|on|at|up|back|still|just|about|finally|almost)(?![\p{L}])/iu.test(r) ? null : 'dono'
  }
  if (L.foi.test(d) && !(k === 'ru' && /(?<![\p{L}])у\s+$/iu.test(a))) return 'já foi' // "у нуба нет меча" diz que ele não tem espada, e não que ele não está
  if (L.feito.test(a) || L.feitoDe.test(d) || L.noSuporte.test(d) || NA_ROUPA.test(d)) return 'imagem'
  if (k === 'en' && !nomeProprio && !/s$/iu.test(palavra) && nomeColado(a, d)) return 'nome colado'
  if (L.nega.test(a)) return /(?:^|\s)(?:sem|sin|sans|senza)\s/iu.test(a) && /^\s+\p{L}+(?:ar|er|ir|re)(?![\p{L}])/iu.test(d) ? null : 'negado' // "sem o noob perceber": ele está lá
  if (L.lenda.test(inteiro)) return 'lenda'
  if (OUTRORA.test(a + ' ' + d.split(/(?<![\p{L}])(?:where|that|which|who|when|onde|donde|que|où|qui|dove|che|wo|где|который)(?![\p{L}])/iu)[0])) return 'já foi' // "the noob stands where the king once stood": o "once" é do rei
  if (L.como.test(a) && !(k === 'en' && /(?<!(?:dressed|disguised|shaped|carved|painted|drawn|posed|posing|known|costumed|masked|same|such)\s)(?<![\p{L}])as\s+an?\s+(?:[\p{L}-]+\s+){0,2}$/iu.test(a) && FINITO_EN.test(/^\s+(?:\p{L}+ly\s+)?([\p{L}'’-]+)/u.exec(d)?.[1] ?? ''))) return virgula >= 0 && /^\s*(?:wie|как)\s/iu.test(a) && /\S/u.test(d) ? null : 'comparado' // "man sieht, wie der Noob springt": ele está lá
  if (L.ainda.test(a)) return 'ainda'
  if (L.comSuporte.test(a) || (L.mostra.test(a) && !(CAMERA.test(a) && !L.suporte.test(a))) || (L.exibe.test(a) && (L.suporte.test(a) || RETRATO.test(a)))) return 'imagem'
  const governa = (quem: string | undefined, em: number): string | null => (quem && L.passa.test(quem) && !/sac\s+à\s+dos\s/iu.test(a) ? (fundo < 3 && !/(?<![\p{L}])(?:se|s|si)\s*$/iu.test(a.slice(0, em)) /* "se aproxima do noob" é verbo */ ? motivo(inteiro.slice(0, inteiro.length - a.length + em), ' ' + d.trimStart(), 's', false, fundo + 1, k) : null) : 'é de outra coisa') // "like the head of a noob": quem governa está?
  const de = L.de.exec(a)
  if (de) { const n2 = de.index + (de[1] ? de[0].indexOf(de[2], de[1].length) : 0); return k !== 'en' && de[1] && !L.passa.test(de[2]) && L.passa.test(de[1]) && !L.fecha.test(de[1]) ? governa(de[1], de.index) : governa(de[2], n2) } // "sorriso torto do boneco"
  if (L.queFez.test(a) || (L.que.test(a) && L.fez.test(d))) return 'já foi' // "a ponte que o noob construiu"
  if (L.por.test(a) && !L.ser.test(a)) return 'já foi' // "pegadas deixadas pelo noob"; "é perseguido pelo noob" fica
  if (k === 'de') {
    const g = /(\p{Lu}[\p{L}-]+)\s+(?:des|eines|der|einer)\s+(?:\p{Ll}[\p{L}-]*\s+){0,2}$/u.exec(a); if (g && !new RegExp('^(?:' + DE.fun + '|dann|plötzlich|jetzt|dabei|endlich|gerade)$', 'iu').test(g[1])) return governa(g[1], g.index) // "die Statue des Noobs", "das Gesicht des Spielers"
    if (/^\s*(?:(?:in|auf|an|mit|von|zu)\s+)?(?:den|die|das|dem|der|wo)\s+(?:der|die|das|ein|eine)\s+(?:\p{Ll}[\p{L}-]*\s+){0,2}$/u.test(a) && virgula >= 0 && /(?:hat|hatte|haben|hatten|ist|war|wurde)\s*$|^\s+(?:einst|früher)/iu.test(d.split(',')[0])) return 'já foi' // "die Brücke, die der Noob gebaut hat"
  }
  if (k === 'ru') { const g = /(\p{L}+)\s+(?:\p{L}+(?:ого|его|ых|их)\s+)?$/u.exec(a); if (g && L.suporte.test(g[1])) return 'imagem'; if (/нн(?:ый|ая|ое|ые)\s+$/iu.test(a) && /[ое]м$/iu.test(palavra)) return 'já foi' /* "меч, брошенный персонажем" */; if (g && /^(?:кровать|тетрадь|сеть|печать|смерть|память|тень)$/iu.test(g[1])) return 'é de outra coisa'; if (g && /(?:а|я|ов|ев|ей)$/iu.test(palavra) && !new RegExp('^(?:' + RU.fun + '|' + RU.det + ')$', 'iu').test(g[1]) && !/(?:[еиёюуая]т|[аияеуыо]л[аои]?|(?:вид|смотр|слыш|след|ид|наблюда|встреча|зна)\p{L}*м|ся|сь|ть|ти|в|вши)$/iu.test(g[1])) return governa(g[1], g.index) } // "плакат нуба", "лицо нуба"; "догоняет нуба" é verbo
  if (k !== 'en') return null
  const nome = nomeProprio ? null : L.nome.exec(a), g = nome ? a.slice(0, nome.index).trimEnd() : a.trimEnd(), liga = /([\p{L}'’-]+)$/u.exec(g)?.[1]?.toLowerCase() ?? '', antes = /([\p{L}'’-]+)\s+[\p{L}'’-]+$/u.exec(g)?.[1]?.toLowerCase() ?? ''
  if (/^\s*(?:should|were|had)\s+(?:(?:the|an?|his|her|any)\s+)?$/iu.test(a) && virgula < 0) return 'ainda' // "Should the noob return, he will find the door bolted"
  if (liga === 'about' || (liga === 'for' && !L.exceto.test(a) && (!/(?:s|ed|ing|out)$/iu.test(antes) || ESPERA_EN.test(antes)))) return 'ainda' // "empty except for a noob": ele está
  if (liga === 'by' && /(?:ed|en|t|wn|ne)$/iu.test(antes) && !/(?<![\p{L}])(?:is|are|was|were|being|been|gets?|got)\s+(?:[\p{L}-]+\s+){0,2}[\p{L}-]+\s+by$/iu.test(g)) return 'já foi' // "footprints left by the noob"; "is chased by the noob" fica
  if (liga === 'from' && /(?<![\p{L}])(?:an?|the|his|her|one|old|last)\s+(?:[\p{L}-]+\s+)?(?![\p{L}-]+(?:s|ed|ing)\s)[\p{L}-]+\s+from$/iu.test(g)) return 'é de outra coisa' // "a letter from the noob"
  if (/^(?:where|that|which|whom)$/u.test(liga) && (PASSADO_EN.test(d) || /(?<![\p{L}])(?:empty|deserted|abandoned|vacant)(?![\p{L}])/iu.test(a + d))) return 'já foi' // "the chair where the noob sat"
  if (PASSADO_EN.test(d) && !/^(?:morning|day|night|evening|time|moment|second|minute|hour|week|year|once|today|then|suddenly|finally|again)$/u.test(liga) && (/(?<![\p{L}])(?:the|an?|his|her|its|one|every)\s+(?:[\p{L}-]+\s+)?[\p{L}-]+$/iu.test(g) && !/(?:ed|ly)$/iu.test(liga) && !EN_FECHA.test(liga)) && !/^\s*(?:\p{L}+ing|past|along|down|up|toward|towards|around|above|below|beyond|between|against|at|in|on|by|near|behind|under|over|from|inside|outside|beside|through|across|with|to|into|onto|after|before|as|when|while|and)\s+(?:the|an?|his|her|its|one|every)\s+(?:[\p{L}-]+\s+){0,2}[\p{L}-]+$/iu.test(g) && (/^(?:the|an?|his|her|its|one|every)$/iu.test(antes) || /^(?:swing|ring|king|string|wing|building|painting|spring)$/u.test(liga) || !/(?:s|ing)$/iu.test(liga))) return 'já foi' // "the sword the noob dropped", "the footprints the noob left"
  if (QUE_FEZ_EN.test(g)) return 'já foi' // "the cannon that launched the noob"
  if (/^(?:before|after)$/u.test(liga) && /^\s+(?:[\p{L}'’-]+\s+)?(?:\p{L}+(?:s|ed)|arrive|come|enter|return|appear|spawn|join|leave|wake|left|came|went|fell|has|had|is|was)(?![\p{L}])/iu.test(d) && !/^\s+(?:can|could)\s/iu.test(d)) return 'ainda' // "before the noob arrives"; "runs after the noob" fica
  if (liga === 'since' && /^\s+(?:left|went|vanished|disappeared|died|moved|quit)(?![\p{L}])/iu.test(d)) return 'já foi'
  return null
}

const ASPAS = /["“„«][^"“”„«»\n]{1,200}["”“»]|(?<![\p{L}\p{N}])['‘][^'’\n]{1,60}['’](?![\p{L}\p{N}])/gu, CORTES = ['.', '!', '?', ';', ':', '\n', ' — ', ' – ']
/** "Depict this exact action and setting: A noob wakes up": o que vem depois do rótulo da casa é a cena, e não o que está escrito numa placa. */
const DA_CASA_2712 = /(?:Depict this exact action and setting|Main subject[^:.\n]*|Shot action|Surroundings|Setting|Place):\s*$/iu
/** Cada boneco que a frase cita, com o motivo de não estar na cena (null = está). "bonecos": as palavras que são boneco, com a marca "g". "nome": o que a pessoa deu, só com a mesma maiúscula ("Sky" não é "the sky"). */
export function bonecosDaCena2712(texto: string, bonecos: RegExp, nome: string | null = null): Array<{ em: number; ate: number; porque: string | null }> {
  const fora = texto.replace(ASPAS, ' ').replace(/Depict this exact action and setting:/iu, ' ').match(/[\p{L}\p{N}]+/gu) ?? [], t = fora.length > 2 ? texto.replace(ASPAS, (m) => ' '.repeat(m.length)) : texto // a cena inteira entre aspas é a cena
  const linguas = new Map<string, string>() // uma vez por frase
  const doNome = nome ? [...texto.matchAll(new RegExp(INI + nome.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + FIM, 'gu'))] : []
  // "LOST NOOB, REWARD OFFERED": duas palavras seguidas só em maiúsculas, no meio de uma frase comum, são o que está escrito
  const gritado = (em: number, ate: number): boolean => /^\p{Lu}{3,}$/u.test(texto.slice(em, ate)) && /(?:(?<![\p{L}])\p{Lu}{3,}[\s,]+$)/u.test(texto.slice(0, em)) !== /^\s+\p{Lu}{3,}(?![\p{L}])/u.test(texto.slice(ate)) && (texto.match(/(?<![\p{L}])\p{Ll}{3,}/gu) ?? []).length > 3
  return [...doNome, ...[...texto.matchAll(bonecos)].filter((m) => !doNome.some((n) => m.index < n.index + n[0].length && n.index < m.index + m[0].length))].sort((x, y) => x.index - y.index).map((m) => {
    const em = m.index, ate = em + m[0].length
    if (!t.slice(em, ate).trim() || gritado(em, ate) || /R\.?I\.?P\.?\s*$/u.test(t.slice(0, em))) return { em, ate, porque: 'escrito' }
    const ini = Math.max(0, ...CORTES.map((p) => { const x = em ? t.lastIndexOf(p, em - 1) : -1; return x < 0 ? 0 : x + p.length })), resto = /[.!?;:\n]|\s[—–]\s/u.exec(t.slice(ate)), antes = t.slice(0, ini)
    const rotulo = /:\s*$/u.test(antes) && !DA_CASA_2712.test(antes) ? antes.slice(-120).replace(/:\s*$/u, '').split(/[.!?;:\n]/u).pop() ?? '' : ''
    if (rotulo && LINGUAS[linguaDe(rotulo)]?.escrito.test(rotulo)) return { em, ate, porque: 'escrito' } // "the tip: Players can trade here"
    const fim = resto ? ate + resto.index : t.length, chave = ini + ':' + fim
    if (!linguas.has(chave)) linguas.set(chave, linguaDe(t.slice(ini, fim).slice(0, 600), m[0]))
    return { em, ate, porque: motivo(t.slice(Math.max(ini, em - 300), em), t.slice(ate, Math.min(fim, ate + 300)), m[0], m[0] === nome, 0, linguas.get(chave)) } // o que decide está perto da palavra
  })
}
/** O texto com os bonecos que a frase só cita trocados por espaço, letra por letra: quem lê depois só acha quem está na cena. */
export function soQuemEsta2712(texto: string, bonecos: RegExp, nome: string | null = null): string {
  return bonecosDaCena2712(texto, bonecos, nome).reduce((s, b) => (b.porque ? s.slice(0, b.em) + ' '.repeat(b.ate - b.em) + s.slice(b.ate) : s), texto)
}
