// KINEO-EPOCA-SEM-DATA-2512 — a história antiga que não diz o ano. Com "medieval" a trava mandava "the historical era being narrated", que não diz nada e some no texto
// curto do motor; a Bíblia não ligava trava nenhuma. E a ficha que nós inventamos vestia os personagens de hoje: Jesus saiu de sobretudo de lã cinza, a moça da praça
// medieval de jaqueta verde. Aqui a época ganha nome e roupa em positivo, e a roupa de hoje que NÓS inventamos sai da ficha (nunca a que o autor escreveu).
// Só entra em história que se passa na época: ela está no que se VÊ (a marcação da cena), ou a fala põe uma pessoa agindo nela ("In ancient Rome, one baker…").
// Curiosidade que só cita o passado ("In ancient Rome, salt was worth…"), lugar antigo visto hoje ("This medieval town has no cars"), objeto antigo num filme de hoje (mapa antigo, manuscrito, tumba achada por cientistas) e história inventada que só cita
// a Bíblia ficam como estavam, byte a byte. Lugar que o autor não disse nunca entra ("Judea", "Europe").
import { visualMostraPessoa } from './personagemAjuste'
import { dataDaCena2512, HOJE_2512, type EpocasDoFilme2512 } from './epocaPorCena2512'

export type ModoEpocaSemData2512 = 'off' | 'public'
/** 'off' = a história sem data segue como antes, byte a byte. */
export const EPOCA_SEM_DATA_2512: ModoEpocaSemData2512 = 'public'
export const EPOCA_SEM_DATA_2512_VERSAO = 'epoca_sem_data_2512_v2'

export interface EpocaSemData2512 { nome: string; rotulo: string; roupa: string }
type Unidade = { marca: string; fala: string }

const B = '(?<![\\p{L}])', F = '(?![\\p{L}])'
const re = (s: string) => new RegExp(`${B}(?:${s})${F}`, 'iu')
/** Quem tem ofício antigo está na época dele. Padeiro e taverneiro entram; festa, jogo e fantasia já saem antes, pela régua do faz de conta. */
const OFICIO_ANTIGO = '(?:blacksmith|forge|smithy|baker|bakery|monk|nun|peasant|farmer|miller|healer|archer|squire|minstrel|merchant|scribe|weaver|carpenter|shepherd|executioner|innkeeper|mill|monastery|abbey|kitchen maid|fishmonger|tanner|cobbler)s?'
const OFICIO_ANTIGO_PT_ES = '(?:ferreir[oa]|forja|padeir[oa]|monge|freira|camponês|camponesa|moleiro|curandeir[oa]|arqueiro|escudeiro|mercador|escriba|tecelã|carpinteiro|pastora?|taverna|mosteiro|cavaleiro|herrer[oa]|fragua|panader[oa]|monje|monja|campesin[oa]|moliner[oa]|curander[oa]|arquero|escudero|mercader|escribano|tejedora|carpintero|taberna|monasterio|caballero|forgeron|boulanger|moine|paysan|paysanne|chevalier)s?'
/** "Un herrero medieval escucha golpes": quem tem o ofício faz alguma coisa. */
const OFICIO_AGE = new RegExp(`(?:^|[.!?]\\s+)(?:um|uma|un|una|o|a|el|la)\\s+${OFICIO_ANTIGO_PT_ES}\\s+medieval\\s+(?!(?:de|do|da|del|em|en|com|con|para|que|e|y)(?!\\p{L}))\\p{Ll}+`, 'iu')
/** O adjetivo de época só vale colado a gente, lugar ou tempo: "medieval town", nunca "medieval scrolls". */
const CENARIO = '(?:[\\p{L}-]+\\s+){0,2}(?:towns?|villages?|cit(?:y|ies)|castles?|taverns?|squares?|markets?|streets?|kingdoms?|courts?|halls?|weddings?|dress(?:es)?|gowns?|knights?|kings?|queens?|princes?|princess(?:es)?|battles?|battlefields?|arm(?:y|ies)|warriors?|soldiers?|peasants?|monks?|farmers?|ships?|times?|era|age|period|world|society|life|england|europe|london)'
const PALAVRAS: ReadonlyArray<readonly [RegExp, EpocaSemData2512]> = [
  [re(`medieval ${CENARIO}|medieval ${OFICIO_ANTIGO}|${OFICIO_ANTIGO_PT_ES} medieval|(?:the )?middle ages|idade média|edad media|moyen[- ]âge|mittelalter|средневековь\\p{L}*|середньовічч\\p{L}*|(?:vila|aldeia|cidade|castelo|reino|pueblo|aldea|ciudad|castillo|village|château|royaume) (?:medieval|médiéval)`), { nome: 'medieval times', rotulo: 'medieval', roupa: 'wool tunics, linen shirts and cloaks' }],
  [re('viking (?:age|era|ships?|longships?|warriors?|villages?|kings?|raids?|raiders?|settlements?|times)'), { nome: 'the Viking Age', rotulo: 'Viking Age', roupa: 'wool tunics, fur-trimmed cloaks and leather boots' }],
  [re(`victorian ${CENARIO}`), { nome: 'the Victorian era', rotulo: 'Victorian', roupa: 'dark wool coats, waistcoats, long dresses and bonnets' }],
  [re(`renaissance ${CENARIO}`), { nome: 'the Renaissance', rotulo: 'Renaissance', roupa: 'linen shirts, doublets and long gowns' }],
  [re('feudal japan'), { nome: 'feudal Japan', rotulo: 'feudal Japanese', roupa: 'kimono and straw sandals' }],
  [re('ancient (?:world|times|era|age)|mundo antigo|mundo antiguo|antiguidade|antigüedad|tempos antigos|tiempos antiguos'), { nome: 'ancient times', rotulo: 'ancient', roupa: 'woven robes, cloaks and sandals' }],
]
const TERRA_ANTIGA = re('ancient (rome|greece|egypt|china|india|japan|persia|babylon|athens|sparta|carthage)')
/** Num cenário de outra cultura a roupa europeia não entra: fica só "true to their own place and role". */
const OUTRA_CULTURA = re('japan\\p{L}*|chin(?:a|ese)|korea\\p{L}*|india|indian|arab\\p{L}*|persia\\p{L}*|ottoman\\p{L}*|mongol\\p{L}*|africa\\p{L}*|mali|ethiopia\\p{L}*|aztecs?|mayan?s?|incas?|islam\\p{L}*|baghdad|samurai')
/** Filme de hoje sobre coisa antiga. */
const FILME_DE_HOJE = re('archaeolog\\p{L}*|arqueólog\\p{L}*|arqueolog\\p{L}*|archäolog\\p{L}*|археолог\\p{L}*|radar|museums?|museus?|museos?|scientists?|researchers?|cientistas?|científicos?|forscher|wissenschaftler|учен(?:ые|ых)|tourists?|turistas?|hotels?|airbnb|tour|smartphones?|phones?|celular(?:es)?|laptops?|video ?games?|movies?|netflix|did you know|you can visit')

/** Personagem da Bíblia + a cena dele. Um nome sozinho ("David", "Moses", "Jesus") nunca basta. */
const JESUS = 'jesus|jesús|jésus|gesù|иисус\\p{L}*|ісус\\p{L}*'
const NOVO: EpocaSemData2512 = { nome: 'the first century', rotulo: 'first-century', roupa: 'linen and wool robes, headscarves and sandals' }
const VELHO: EpocaSemData2512 = { nome: 'ancient biblical times', rotulo: 'ancient', roupa: 'linen and wool robes, headscarves and sandals' }
const BIBLIA: ReadonlyArray<readonly [string, string, EpocaSemData2512]> = [
  [JESUS, 'lazarus|lázaro|lazare|лазар\\p{L}*|pilate|pilatos|disciples?|discípulos?|apostles?|apóstol\\p{L}*|nazareth|nazaré|galilee|galileia|galilea|bethlehem|belém|belén|herod|herodes|crucifi\\p{L}*|crucified|john the baptist|joão batista|juan bautista|mary magdalene|maria madalena|maría magdalena|judas|sermon on the mount|last supper|última ceia|última cena', NOVO],
  ['david|davi|davide', 'goliath|golias|goliat|goliathe|king saul|rei saul|rey saúl|mephibosheth|mefibosete|mefiboset|jonathan|bathsheba|bate-seba|betsabé', VELHO],
  ['moses|moisés|moïse|mose', 'pharaoh|faraó|faraón|red sea|mar vermelho|mar rojo|israelites|israelitas|hebreus|hebrews|sinai|burning bush|sarça', VELHO],
  ['noah|noé', 'the ark|ark|arca|flood|dilúvio|diluvio', VELHO],
  ['samson|sansão|sansón', 'delilah|dalila|philistines?|filisteus?|filisteos?', VELHO],
  ['abraham|abraão|abrahán', 'isaac|isaque|sarah|canaan|canaã|canaán', VELHO],
  ['daniel', "lions['’]? den|den of lions|cova dos leões|foso de los leones|nebuchadnezzar|nabucodonosor", VELHO],
  ['jonah|jonas|jonás', 'whale|baleia|ballena|nineveh|nínive', VELHO],
  ['solomon|salomão|salomón', 'queen of sheba|rainha de sabá|reina de saba|temple|templo|king|rei|rey', VELHO],
  ['elijah|elias|elías', 'ahab|acabe|acab|jezebel|jezabel|baal|chariot of fire', VELHO],
  ['joseph|josé', 'pharaoh|faraó|faraón|potiphar|potifar|coat of many colou?rs', VELHO],
]
/** A vida de hoje em volta do nome: a história só cita a Bíblia. */
const SO_CITA = re('bible|bíblia|biblia|bibel|verses?|versículos?|church(?:es)?|igreja|iglesia|kirche|preacher|sermon(?! on the mount)|padre|pray(?:s|ed|er|ers|ing)?|orar|rezar|oração|oración|believers?|worship|gospel music|christians?|cristãos?|cristianos?|cars?|bus|taxi|kitchen|office|apartment|school|college|city lights|police|modern|moderno|moderna|today|hoje|hoy|grandmother|grandma|avó|abuela|actor|named after')
/** Na fala, a estátua e o quadro são o assunto; na marcação de busca são só o jeito de achar a imagem. */
const OBRA_DE_ARTE = re('statues?|sculptures?|paintings?|estátuas?|estatuas?|esculturas?|quadros?|pinturas?')

/** O lugar antigo como ele é hoje, ou a conversa com quem assiste. */
const LUGAR_HOJE = new RegExp([
  `${B}this (?:medieval|viking|victorian|renaissance|ancient|\\d{1,2}(?:st|nd|rd|th)[- ]century)${F}`,
  `${B}(?:it|castle|town|village|city|tower|bridge|street|building|place|temple|house) has (?:no|over|about|around|more than|only|a hundred|\\d)`,
  `${B}(?:it|castle|town|village|city|tower|bridge|street|building|place|temple|house) is (?:home|open|located|one of|now|still)${F}`,
  `${B}(?:you(?:['’]ll| can| could| will| might| should)|tonight you|(?:is|are) still|still (?:stands?|works?|lives?|uses?|exists?|survives?)|these days|nowadays|for sale|tickets?|você pode|puedes|wi-?fi|electricity|cars)${F}`,
].join('|'), 'iu')
/** Conselho a quem assiste: a cena da Bíblia é só exemplo. */
const FALA_COM_VOCE = re("you|your|yours|you['’]re|você|vocês|seu problema|sua vida|tú|tus|usted|su vida")
const QUEM = 'man|woman|boy|girl|child|youth|figure|stranger|king|queen|prince|princess|knight|warrior|soldier|guard|general|monk|priest|nun|baker|blacksmith|smith|farmer|peasant|messenger|merchant|trader|sailor|captain|fisherman|hunter|shepherd|thief|healer|slave|servant|traveler|traveller|widow|bride|mother|father|son|daughter|homem|mulher|menino|menina|garoto|garota|jovem|rei|rainha|guerreiro|soldado|monge|hombre|mujer|niño|niña|joven|rey|reina|guerrero|monje|homme|femme|roi|reine'
/** Gente no plano que a régua de sempre não conhece: "blacksmith", "she", a multidão. */
const TEM_GENTE = re(`(?:${QUEM})s?|he|she|his|her|their|everyone|crowds?|people|townsfolk|villagers?|army|troops|guests?|bride|groom`)
/** UMA pessoa, na mesma frase da época: "a lone figure", "one baker". "Viking warriors never wore…" é generalidade. */
const UMA_PESSOA = re(`(?:an?|one|um|uma|un|una|une) (?:[\\p{L}-]+ ){0,3}(?:${QUEM})`)
const COSTUME = re('could|would|had to|used to|never|always|often|allowed|podia|podiam|podía|podían')
/** Alguém age, ou a frase conta o que houve: é história, não ficha de lugar. */
const NARRA = re(`he|she|his|her|him|they|them|ele|ela|él|ella|er|sie|${QUEM}|everyone|was|were|had|[\\p{L}]{3,}ed`)

/** A época é fantasia, jogo, livro ou sonho dentro de um filme de hoje. */
const FAZ_DE_CONTA = re('dressed (?:up )?(?:as|like)|costumes?|cosplay|halloween|games?|gamers?|players?|novels?|my (?:book|story|film|script)|fantasiad[oa]s?|disfrazad[oa]s?|jogos?|videojuegos?|reenact\\p{L}*|theme park|film set|dream(?:s|ed|t)? (?:of|about)|imagine')
/** O que só existe hoje, na marcação da cena. */
const CENA_DE_HOJE = re('skate(?:board\\p{L}*|park|s)?|bmx|basketball|football|soccer|stadium|scooter|motorcycle|elevator|escalator|sofa|couch|laptop|keyboard|computers?|monitor|headset|desk|office|gym|supermarket|fridge|microwave|bathroom|barista|restaurant|cars?|driving|traffic|bus|subway|airport|airplane|smartphone|phone|selfie|skyscrapers?|neon|mall|classroom|hospital|lab|laboratory|tv|television|jeans|hoodie|party|drone')
/** Lugar ou multidão onde uma história cabe: um frasco, um prato ou um pôr do sol não dizem época nenhuma. */
const LUGAR_DE_HISTORIA = re('streets?|squares?|markets?|villages?|towns?|cit(?:y|ies)|castles?|palaces?|temples?|forum|harbou?rs?|ports?|taverns?|towers?|walls?|gates?|halls?|courts?|ruins|roads?|paths?|deserts?|wasteland|forests?|battlefields?|camps?|ships?|farms?|huts?|crowds?|arm(?:y|ies)|soldiers|warriors|weddings?|battles?|royal|rua|praça|vila|aldeia|castelo|floresta|calle|plaza|pueblo|castillo|bosque')

/** A história se passa na época? `diz` = a frase traz a palavra de época. */
function passaNaEpoca(unidades: readonly Unidade[], diz: (t: string) => boolean): boolean {
  const falas = unidades.map((u) => u.fala).join(' ')
  const marcas = unidades.map((u) => u.marca).join('. ')
  if (LUGAR_HOJE.test(falas) || FAZ_DE_CONTA.test(`${marcas}. ${falas}`) || CENA_DE_HOJE.test(marcas)) return false
  if (unidades.some((u) => diz(u.marca))) return OFICIO_AGE.test(falas) || NARRA.test(falas) || visualMostraPessoa(marcas) || /(?<!\p{L})(?:weddings?|battles?|arm(?:y|ies)|crowds?|warriors?|people)(?!\p{L})/iu.test(marcas)
  // só a fala diz a época: uma pessoa age nela, e a cena dessa frase mostra gente ou um lugar onde a história cabe
  return unidades.some((u) => (!u.marca.trim() || visualMostraPessoa(u.marca) || LUGAR_DE_HISTORIA.test(u.marca))
    && u.fala.replace(/\.{2,}|…/gu, ',').split(/[.!?\n]+/u).some((f) => diz(f) && UMA_PESSOA.test(f) && !COSTUME.test(f)))
}

const unidadesDoTexto = (texto: string): Unidade[] => {
  const t = String(texto ?? ''), u: Unidade[] = []
  let marca = '', ini = 0
  for (const m of t.matchAll(/\[([^\]\n]{0,300})\]/gu)) { const fala = t.slice(ini, m.index); if (marca || !/^[^:]{0,40}:?\s*$/u.test(fala)) u.push({ marca, fala }); marca = m[1]; ini = (m.index ?? 0) + m[0].length }
  u.push({ marca, fala: t.slice(ini) })
  return u.length > 1 ? u : t.split(/(?<=[.!?…])\s+/u).map((fala) => ({ marca: '', fala }))
}

/** A época de cada unidade do roteiro, ou null: a história não se passa numa época que o autor tenha dito. */
function epocasDasUnidades(unidades: readonly Unidade[], seculos: readonly string[] | null): Array<EpocaSemData2512 | null> | null {
  const textos = unidades.map((u) => `${u.marca}. ${u.fala}`), tudo = textos.join(' ')
  if (seculos) { // o filme tem data: só a cena de século, sem ano, precisa de nome
    if (FILME_DE_HOJE.test(tudo) || !passaNaEpoca(unidades, (t) => /(?:st|nd|rd|th)[- ]century|(?<!\p{L})(?:século|siglo|siècle|jahrhundert)(?!\p{L})/iu.test(t))) return null
    const r = seculos.map((d) => (/^\d{1,2}(?:st|nd|rd|th) century$/.test(d) ? { nome: `the ${d}`, rotulo: d.replace(' ', '-'), roupa: '' } : null))
    return r.some(Boolean) ? r : null
  }
  const biblia = CENA_DE_HOJE.test(unidades.map((u) => u.marca).join('. ')) || SO_CITA.test(tudo) || FALA_COM_VOCE.test(unidades.map((u) => u.fala.replace(/["“«][^"”»]*["”»]/gu, ' ')).join(' ')) || LUGAR_HOJE.test(tudo) || OBRA_DE_ARTE.test(unidades.map((u) => u.fala).join(' ')) || FILME_DE_HOJE.test(tudo) ? null : BIBLIA.find(([a, b]) => re(a).test(tudo) && re(b).test(tudo))?.[2] ?? null
  const hoje = unidades.map((u) => dataDaCena2512(u.marca, u.fala) === HOJE_2512)
  if (biblia) return hoje.map((h) => (h ? null : biblia))
  if (FILME_DE_HOJE.test(tudo)) return null
  if (!passaNaEpoca(unidades, (t) => TERRA_ANTIGA.test(t) || PALAVRAS.some(([r]) => r.test(t)))) return null
  const outraCultura = OUTRA_CULTURA.test(tudo)
  const lidas = textos.map((t): EpocaSemData2512 | null => {
    const terra = TERRA_ANTIGA.exec(t)?.[1]
    if (terra) return { nome: `ancient ${terra.charAt(0).toUpperCase()}${terra.slice(1).toLowerCase()}`, rotulo: 'ancient', roupa: '' }
    const e = PALAVRAS.find(([r]) => r.test(t))?.[1]
    return e ? (outraCultura && e.rotulo !== 'feudal Japanese' ? { ...e, roupa: '' } : e) : null
  })
  // a época abre a história, ou volta em outra parte; citada uma vez só no meio, é assunto e não cenário
  if (!lidas[0] && lidas.filter(Boolean).length < 2) return null
  const doFilme = lidas.find(Boolean) ?? null // a parte sem palavra de época fica com a do filme, não com a da vizinha
  return lidas.map((e, i) => (hoje[i] ? null : e ?? doFilme))
}

/** A época de cada cena. null = nada muda. `datas` = o que a época por cena leu (null quando o filme não diz data nenhuma). */
export function epocasSemData2512(a: {
  partes: ReadonlyArray<{ voiceover: string; pexelsQuery: string }>; falas: readonly string[]; grupos: number[][] | null; datas: EpocasDoFilme2512 | null
}, modo: ModoEpocaSemData2512 = EPOCA_SEM_DATA_2512): Array<EpocaSemData2512 | null> | null {
  if (modo !== 'public' || !a.falas.length) return null
  const falas = a.falas.map((fala) => ({ marca: '', fala }))
  const comPartes = a.grupos && a.grupos.length === a.falas.length && a.partes.length
  if (a.datas) return epocasDasUnidades(comPartes ? a.grupos!.map((g, i) => ({ marca: g.map((k) => a.partes[k].pexelsQuery).join('. '), fala: a.falas[i] })) : falas, a.datas.cenas)
  if (comPartes && a.grupos) {
    const r = epocasDasUnidades(a.partes.map((p) => ({ marca: p.pexelsQuery, fala: p.voiceover })), null)
    return r && a.grupos.map((g) => r[g[0]])
  }
  return epocasDasUnidades(falas, null)
}

const SEM_GENTE = 'No people, no human figures and no faces anywhere in this shot'
const TRAVA_VAGA = /,?\s*period piece set strictly in the historical era being narrated(?::[^.]*?as it really looked then)?/giu
/** Roupa de hoje. Túnica, manto, vestido e capa ficam. */
const ROUPA_DE_HOJE = /\b(?:jackets?|coats?|overcoats?|trousers|pants|jeans|denim|shorts|hoodies?|sweatshirts?|t-shirts?|tees?|shirts?|sweaters?|cardigans?|sneakers|blazers?|suits?|ties?|caps?|scarf|leggings|overalls|uniform)\b/iu
/** O autor falou de roupa, em qualquer uma das línguas de sempre: a dele manda. */
const ROUPA_DO_AUTOR = re('wear(?:s|ing)?|dressed|clothes|clothing|jackets?|coats?|trousers|pants|shirts?|hoodie|suit|vest(?:e|em|ido|ida|indo|ía|ía|es|ir)|usa(?:ndo)?|roupas?|ropa|casacos?|jaquetas?|chaquetas?|abrigos?|camis\\p{L}*|calças?|pantal\\p{L}*|kleid\\p{L}*|jacke|mantel|hose|porte|manteau|вдягн\\p{L}*|одет\\p{L}*|куртк\\p{L}*|пальт\\p{L}*|плащ\\p{L}*')

const trocaRoupa = (trecho: string, e: EpocaSemData2512): string =>
  trecho.replace(/\bwearing ([^;.()—]+?)(?=\s*(?:;|\.|\(|\)|—|$))/giu, (m, roupa: string) => (ROUPA_DE_HOJE.test(roupa) ? `wearing period-accurate ${e.rotulo} clothing` : m))

/** A ficha de gente: sai a roupa de hoje que nós inventamos. A que o autor escreveu, nunca. */
export function fichaSemData2512<T extends { canonica: string; tipo?: string }>(f: T, textoDoPedido: string, modo: ModoEpocaSemData2512 = EPOCA_SEM_DATA_2512): T {
  if (modo !== 'public' || f.tipo !== 'humano' || ROUPA_DO_AUTOR.test(String(textoDoPedido ?? ''))) return f
  const texto = String(textoDoPedido ?? '')
  if (/(?<![\p{N}$€£])(?:1\d|20)\d{2}(?![\p{N}])/u.test(texto)) return f // filme com ano: quem cuida da ficha é a época de sempre
  const e = epocasDasUnidades(unidadesDoTexto(texto), null)?.find(Boolean)
  if (!e) return f
  const canonica = trocaRoupa(String(f.canonica ?? ''), e)
  return canonica === f.canonica ? f : { ...f, canonica }
}

/** O plano da cena: sai a trava vaga, entra a época com nome; quem a linha de elenco descreve veste a época. */
export function vestirEpocaSemData2512(prompt: string, e: EpocaSemData2512 | null | undefined, textoDoPedido = '', visual?: string | null): string {
  const p = String(prompt ?? '')
  if (!e || p.includes('Period setting:')) return p
  let t = p.replace(TRAVA_VAGA, '').replace(/\s+$/, '')
  if (!ROUPA_DO_AUTOR.test(textoDoPedido)) t = t.replace(/Named characters? in this shot: [^—]+—/giu, (m) => trocaRoupa(m, e))
  const gente = !p.includes(SEM_GENTE) && (visual == null || visualMostraPessoa(visual) || TEM_GENTE.test(visual)) // cena de bicho, comida ou objeto leva só a época, sem gente vestida
  const linha = `${/[.!?;]$/.test(t) ? '' : '.'} Period setting: ${e.nome}.${gente ? ` People in the shot wear period-accurate ${e.rotulo} clothing true to their own place and role${e.roupa ? `, such as ${e.roupa}` : ''}, with period props.` : ''}`
  return t + linha
}
