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

export const LOOK_3D_ADULTO_2812 = 'cinematic 3D animated film look, realistic adult proportions and faces, detailed natural materials, natural light and colors, not photorealistic'
export const GENTE_ADULTA_2812 = 'realistic adult proportions and faces'

const re = (s: string) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + s + ')(?![\\p{L}\\p{N}])', 'giu')
const FORTE = '(?:hyper|ultra|semi|photo)[- ]?realistic|hiper-?realista|semi-?realista|hyper-?réaliste|hyperrealistisch\\p{L}*|iperrealistic[ao]|mature|gritty|aaa(?:[- ](?:quality|level))?'
const TRES_D = '3[- ]?d|cgi'
/** O realismo colado ao 3D: "hyper-realistic 3D", "mature cinematic 3D animation", "animación 3D realista", "realistische 3D-Animation". */
const FORTE_RE = re('(?:' + FORTE + ')(?:[ ,/-]+(?!(?:but|not|no|for|with|and a|pero|mas|mais|aber)(?![\\p{L}]))[\\p{L}\\p{N}-]+){0,3}[ ,/-]+(?:' + TRES_D + ')|(?:' + TRES_D + ')(?:[ ,/-]+(?!(?:but|for|with|and)(?![\\p{L}]))[\\p{L}-]+){0,2}[ ,/-]+(?:' + FORTE + ')')
const SIMPLES_RE = re('(?:realistic|realistische[rnms]?)[ ,/-]+(?:cinematic[ ,/-]+|adult[ ,/-]+)?(?:' + TRES_D + ')|(?:' + TRES_D + ')(?:[ ,/-]+(?:animation|animated|render|animación|animação|animazione))?[ ,/-]+(?:realistic|realista|réaliste|realistic[ao])|(?:animación|animação|animation|animazione)[ ,/-]+(?:' + TRES_D + ')[ ,/-]+(?:realista|réaliste|realistica)')
/** A gente do filme, nunca o jeito dela andar. */
const GENTE_RE = re('realistic(?:[- ]looking)?(?: (?:adult|human|grown-up))* (?:characters|humans|people|adults|proportions)|adult characters|personajes adultos(?: realistas)?|personagens adultos(?: realistas)?|personnages adultes(?: réalistes)?|erwachsene (?:figuren|charaktere)|personaggi adulti')
const NAO_E_ESTILO_RE = /^\s+(?:movements?|motions?|animations?|expressions?|voices?|sound|dialogue|physics)(?![\p{L}])/iu
const INFANTIL_RE = re('kids?|children|child|toddlers?|nursery|lullaby|bedtime|preschool|infantil|crianças?|niñ[oa]s?|enfants?|kinder|bambin[io]|pixar|disney|dreamworks|chibi|kawaii|cute|cartoons?|roblox|minecraft|lego')
const NEGA_RE = /(?:^|[\s,(])(?:no|not|never|without|non|avoid|avoiding|isn't|don't|sem|sin|não|nao|nada|nunca|pas|sans|ohne|kein\p{L}*|senza|zero)(?:\s+\S+){0,2}\s*$/iu
/** Negação no meio da própria frase: "3D animation without photorealistic details". */
const NEGA_DENTRO_RE = /(?<![\p{L}])(?:no|not|never|without|non|avoid(?:ing)?|instead|rather|sem|sin|não|nao|nada|nunca|pas|sans|jamais|ohne|nicht|kein\p{L}*|senza|zero)(?![\p{L}])/iu
const antesDe = (t: string, i: number) => t.slice(Math.max(0, i - 44), i).split(/[.!?;:\n]/).pop() ?? ''
const diz = (t: string, r: RegExp, serve: (m: RegExpMatchArray) => boolean = () => true): boolean => [...t.matchAll(r)].some((m) => !NEGA_RE.test(antesDe(t, m.index!)) && !NEGA_DENTRO_RE.test(m[0]) && serve(m))

/** A pessoa pede um 3D de gente grande? Pedido infantil ou de estúdio só com a palavra forte ("hyper-realistic 3D", "mature 3D"). */
export function pede3dAdulto2812(pedido: unknown): boolean {
  const t = typeof pedido === 'string' ? pedido.slice(0, 8000) : ''
  if (!t.trim()) return false
  if (diz(t, FORTE_RE)) return true
  if (diz(t, INFANTIL_RE)) return false // "no children, no cartoons" não é pedido infantil
  return diz(t, SIMPLES_RE) || diz(t, GENTE_RE, (m) => !NAO_E_ESTILO_RE.test(t.slice(m.index! + m[0].length)))
}

const ESCURO = 'horror|creepy|scary|eerie|sinister|haunting|thriller|suspenseful|suspense|ominous|gloomy|gothic|terrifying|nightmarish|menacing|macabre|noir|terror|sombr[ií][oa]|assustador[a]?|macabr[oa]|siniestr[oa]|oscur[oa]|tenebros[oa]|horreur|effrayant\\p{L}*|angoissant\\p{L}*|sombre|gruselig\\p{L}*|unheimlich\\p{L}*|düster\\p{L}*|orrore|inquietante|cup[oa]|dark(?:er)?(?! (?:hair|haired|skin|skinned|eyes|eyed|blue|green|red|brown|room|street|night|forest)(?![\\p{L}]))'
const TOM = 'atmosphere|tone|mood|genre|style|aesthetic|vibe|feel|atmosfera|atmósfera|ambiente|tom|tono|g[eéê]nero|estilo|ambiance|atmosphère|ton|stimmung|atmosphäre|stil|genere|stile'
/** Entre o nome do tom e a palavra escura só cabe ligação ou outro adjetivo de tom: "style, a woman with dark hair" e "style: a boy finds a scary mask" contam a história, não o tom. */
const LIGA = 'should|must|be|is|are|will|very|quite|overall|slightly|more|an?|the|and|of|with|sense|feeling|serious|mysterious|cinematic|moody|tense|emotional|cold|quiet|calm|slow|realistic|intense|dramatic|melancholic|psychological|crime|supernatural|gritty|atmospheric|immersive|mature|deep|strong|visual|story|deb[ea]|deve|ser|es|é|muy|muito|[ye]|de|una?|uma?|seri[oa]|séri[oa]|misterios[oa]|cinematográfic[oa]|psicológic[oa]|tens[oa]|dramátic[oa]|co[nm]|doit|être|est|et|très|une?|psychologique|mystérieu\\p{L}*|sérieu\\p{L}*|ist|und|sehr|soll|sein|ernst\\p{L}*|geheimnisvoll\\p{L}*|deve|essere|è|di|molto|psicologic[oa]'
/** O tom do FILME: "the atmosphere should be serious, mysterious and suspenseful", "Genre: Psychological horror", "a dark, cinematic tone". A trilha e a cara do personagem não contam. */
const TOM_RE = re('(?:' + TOM + ')(?:[ :,=-]+(?:' + LIGA + ')(?![\\p{L}])){0,7}[ :,=-]+(?:' + ESCURO + ')|(?:' + ESCURO + ')(?:[ ,-]+(?:' + LIGA + ')(?![\\p{L}])){0,4}[ ,-]+(?:' + TOM + ')')
const GENERO_RE = re('true[- ]crime|crime documentary|(?:psychological|crime|murder|survival|supernatural) (?:horror|thriller|mystery)|horror (?:film|movie|story|short|tale|animation|series)|(?:película|cuento|historia|corto) de terror|(?:filme|conto|história|curta) de terror|film d’horreur|film d\'horreur|horrorfilm|film horror')
export function tomDoFilmeEscuro2812(pedido: unknown): boolean {
  const t = typeof pedido === 'string' ? pedido.slice(0, 8000) : ''
  if (!t.trim()) return false
  if (diz(t, INFANTIL_RE)) return false
  return diz(t, TOM_RE) || diz(t, GENERO_RE)
}
