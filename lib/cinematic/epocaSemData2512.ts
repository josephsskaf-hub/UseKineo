// KINEO-EPOCA-SEM-DATA-2512 — a história antiga que não diz o ano. Com "medieval" a trava mandava "the historical era being narrated", que não diz nada e some no texto
// curto do motor; a Bíblia não ligava trava nenhuma. E a ficha que nós inventamos vestia os personagens de hoje: Jesus saiu de sobretudo de lã cinza, a moça da praça
// medieval de jaqueta verde. Aqui a época ganha nome e roupa em positivo, e a roupa de hoje que NÓS inventamos sai da ficha (nunca a que o autor escreveu).
// Só entra em história que se passa na época. Objeto antigo num filme de hoje (mapa antigo, manuscrito, tumba achada por cientistas) e história inventada que só cita
// a Bíblia ficam como estavam, byte a byte. Lugar que o autor não disse nunca entra ("Judea", "Europe").
import { dataDaCena2512, HOJE_2512, type EpocasDoFilme2512 } from './epocaPorCena2512'

export type ModoEpocaSemData2512 = 'off' | 'public'
/** 'off' = a história sem data segue como antes, byte a byte. */
export const EPOCA_SEM_DATA_2512: ModoEpocaSemData2512 = 'public'
export const EPOCA_SEM_DATA_2512_VERSAO = 'epoca_sem_data_2512_v1'

export interface EpocaSemData2512 { nome: string; rotulo: string; roupa: string }
type Unidade = { marca: string; fala: string }

const B = '(?<![\\p{L}])', F = '(?![\\p{L}])'
const re = (s: string) => new RegExp(`${B}(?:${s})${F}`, 'iu')
/** O adjetivo de época só vale colado a gente, lugar ou tempo: "medieval town", nunca "medieval scrolls". */
const CENARIO = '(?:[\\p{L}-]+\\s+){0,2}(?:towns?|villages?|cit(?:y|ies)|castles?|taverns?|squares?|markets?|streets?|kingdoms?|courts?|halls?|weddings?|dress(?:es)?|gowns?|knights?|kings?|queens?|princes?|princess(?:es)?|battles?|battlefields?|arm(?:y|ies)|warriors?|soldiers?|peasants?|monks?|farmers?|ships?|times?|era|age|period|world|society|life|england|europe|london)'
const PALAVRAS: ReadonlyArray<readonly [RegExp, EpocaSemData2512]> = [
  [re(`medieval ${CENARIO}|(?:the )?middle ages|idade média|edad media|moyen[- ]âge|mittelalter|средневековь\\p{L}*|середньовічч\\p{L}*|(?:vila|aldeia|cidade|castelo|reino|pueblo|aldea|ciudad|castillo|village|château|royaume) (?:medieval|médiéval)`), { nome: 'medieval times', rotulo: 'medieval', roupa: 'wool tunics, linen shirts and cloaks' }],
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
    const r = seculos.map((d) => (/^\d{1,2}(?:st|nd|rd|th) century$/.test(d) ? { nome: `the ${d}`, rotulo: d.replace(' ', '-'), roupa: '' } : null))
    return r.some(Boolean) ? r : null
  }
  const biblia = SO_CITA.test(tudo) || OBRA_DE_ARTE.test(unidades.map((u) => u.fala).join(' ')) || FILME_DE_HOJE.test(tudo) ? null : BIBLIA.find(([a, b]) => re(a).test(tudo) && re(b).test(tudo))?.[2] ?? null
  const hoje = unidades.map((u) => dataDaCena2512(u.marca, u.fala) === HOJE_2512)
  if (biblia) return hoje.map((h) => (h ? null : biblia))
  if (FILME_DE_HOJE.test(tudo)) return null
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
  if (a.datas) return epocasDasUnidades(falas, a.datas.cenas)
  if (a.grupos && a.grupos.length === a.falas.length && a.partes.length) {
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
export function vestirEpocaSemData2512(prompt: string, e: EpocaSemData2512 | null | undefined, textoDoPedido = ''): string {
  const p = String(prompt ?? '')
  if (!e || p.includes('Period setting:')) return p
  let t = p.replace(TRAVA_VAGA, '').replace(/\s+$/, '')
  if (!ROUPA_DO_AUTOR.test(textoDoPedido)) t = t.replace(/Named characters? in this shot: [^—]+—/giu, (m) => trocaRoupa(m, e))
  const gente = !p.includes(SEM_GENTE)
  const linha = `${/[.!?;]$/.test(t) ? '' : '.'} Period setting: ${e.nome}.${gente ? ` People in the shot wear period-accurate ${e.rotulo} clothing true to their own place and role${e.roupa ? `, such as ${e.roupa}` : ''}, with period props.` : ''}`
  return t + linha
}
