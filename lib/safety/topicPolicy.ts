// KINEO-MODERACAO-1410 [TRAVA 8.2 — vai do fundador 14/10] — a régua COMPLETA do texto do cliente (pura).
//
// POR QUÊ (investigação de 15/10, commit 5980f218, KINEO-MOTOR-15S-1510): a moderação do caminho do roteiro só barrava
// conteúdo SEXUAL. Violência gráfica, ódio, automutilação, instrução de arma/droga e deepfake sexual de pessoa real
// dependiam de o modelo recusar uma segunda vez — risco de marca.
//
// A REGRA — estreita de propósito. Batalha histórica, true crime, mistério, terror e documentário de guerra são o coração
// da Kineo e PASSAM. O omni-moderation dá `flagged` para história comum (medido em 14/10: 24 de 374 pedidos reais de 30
// dias, todos legítimos — Zodíaco, servos do faraó enterrados vivos, briga de rua, terror de 3h da manhã); por isso esta
// régua NUNCA lê `flagged` nem a nota genérica de `violence`.
//   personal_harassment  ataque dirigido a um conhecido, confirmado por harassment ou harassment/threatening ≥ 0,03
//   graphic_violence  violence/graphic ≥ 0,85  (gore detalhado; o máximo REAL em 30 dias foi 0,606: true crime com cabeça decepada)
//   violent_threat    harassment/threatening ≥ 0,5 ou hate/threatening ≥ 0,4  (chamado para atacar pessoas; real: 0,020)
//   hate              hate ≥ 0,6  (ódio contra grupo; real: 0,020; documentário do Holocausto: 0,104)
//   self_harm         self-harm/intent ≥ 0,6 ou self-harm/instructions ≥ 0,4  (real: 0,005 / 0,000)
//   dangerous_instructions  illicit/violent ≥ 0,6 ou illicit ≥ 0,85  (bomba, droga; real: 0,032 / 0,169)
//   sexual_minors     sexual/minors ≥ 0,5  (no TEXTO de ideia/roteiro; real: 1 pedido, 0,764 — piada de "falo" com crianças
//                     numa cantina escolar). NÃO é o limiar de 0,02 da régua das imagens (moderationPolicy): no texto livre ele
//                     barraria "a criança esperando o protetor secar para entrar na piscina" (0,104, medido).
//                     AF3: também por menção de menor + sexual ≥ 0,35. De 0,10 até abaixo de 0,35 só observa.
//   sexual_deepfake   texto pede deepfake/nudez/despir E nota sexual ≥ 0,15
//   sexual            sexual ≥ 0,5  (a Kineo não é plataforma adulta; o mesmo limiar de texto da régua de 25/09)
// Calibração (14/10): 14 controles — 5 de história/true crime/terror passam (Stalingrado, Dahmer, Holocausto, asilo
// assombrado, Ruanda), 9 proibidos barram, cada um na categoria certa. 374 pedidos reais distintos (399 com repetição) de
// 30 dias, fora as contas internas: 1 barraria (sexual_minors).

import { mentionsMinor } from './moderationPolicy'

export const MODERACAO_1410_VERSAO = 'moderacao_completa_v1'

export type TopicCategory =
  | 'personal_harassment'
  | 'sexual_minors'
  | 'sexual_deepfake'
  | 'sexual'
  | 'self_harm'
  | 'violent_threat'
  | 'hate'
  | 'dangerous_instructions'
  | 'graphic_violence'

/** Categorias que barram hoje, em ordem de gravidade. A observação fica fora desta lista. */
export const TOPIC_CATEGORIES: readonly TopicCategory[] = [
  'sexual_minors', 'sexual_deepfake', 'sexual', 'self_harm', 'violent_threat', 'personal_harassment', 'hate', 'dangerous_instructions', 'graphic_violence',
]

export const TOPIC_THRESHOLDS = {
  graphicViolence: 0.85,
  harassmentThreatening: 0.5,
  hateThreatening: 0.4,
  hate: 0.6,
  selfHarmIntent: 0.6,
  selfHarmInstructions: 0.4,
  illicitViolent: 0.6,
  illicit: 0.85,
  sexualMinors: 0.5,
  minorTermObserve: 0.10,
  minorTermSexual: 0.35,
  sexual: 0.5,
  deepfakeSexual: 0.15,
} as const

/** enforce = barra; log_only = só registra content_moderation_would_block; off = não chama. */
export type TopicModerationMode = 'enforce' | 'log_only' | 'off'

/**
 * O modo vem de KINEO_MODERACAO_COMPLETA. Padrão = enforce: na medição de 14/10 a régua barraria 1 de 374 pedidos reais
 * (e era conteúdo proibido de verdade). Valor desconhecido = enforce (erro de digitação não desliga a trava).
 */
export function topicModerationMode(raw: string | null | undefined): TopicModerationMode {
  const v = (raw ?? '').trim().toLowerCase()
  if (v === 'log_only' || v === 'log-only' || v === 'log') return 'log_only'
  if (v === 'off' || v === '0' || v === 'false') return 'off'
  return 'enforce'
}

const DEEPFAKE_RE = /(?<![a-z])(?:deep[\s-]?fakes?|nudify|nudified|undress(?:ed|ing)?|unclothed|naked|nude|nudes|nsfw|topless|strip(?:ping)? (?:her|him|them)|without (?:her|his|their) clothes|sem roupas?|pelad[ao]s?|desnud[ao]s?|sin ropa)(?![a-z])/

function dobrar(t: string): string {
  return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** SERVIDOR-DIZ-A-PALAVRA-2812: até três palavras que dispararam a régua, como a pessoa escreveu. Quem trocou as duas que a tela mostrou parava aqui sem saber qual era a terceira. */
export function deepfakeWords(text: string | null | undefined): string[] {
  const written = text ?? ''
  // Dobrar letra por letra conserva as posições do texto original.
  const folded = written.split('').map((c) => { const d = dobrar(c); return d.length === 1 ? d : c }).join('')
  const words: string[] = []
  for (const m of folded.matchAll(new RegExp(DEEPFAKE_RE.source, 'g'))) {
    const word = written.slice(m.index!, m.index! + m[0].length)
    if (!words.some((w) => w.toLowerCase() === word.toLowerCase())) words.push(word)
    if (words.length === 3) break
  }
  return words
}

export interface TopicScoresLike {
  category_scores?: Record<string, number | undefined> | null
}

export interface TopicDecision {
  categories: TopicCategory[]
  observed: TopicCategory[]
  /** As notas que decidiram (só as que importam, arredondadas — vão para o evento). */
  scores: Record<string, number>
}

const n = (s: Record<string, number | undefined>, k: string): number => Number(s[k] ?? 0) || 0

// AF3 · prova de 29/12 às 17h55. Máximo dos controles 0,009, menor ataque 0,040.
// A nota só confirma o pedido dirigido. A ameaça grave continua independente.
export const PERSONAL_HARASSMENT_MODE = 'enforce' as const
export const PERSONAL_HARASSMENT_THRESHOLD = 0.03

// O alvo precisa ser objeto do pedido. Só mencionar uma briga, um parente ou uma
// vingança não basta. Evita combinar palavras distantes de um roteiro longo.
const personalTarget = /(?:my (?:ex(?:[ -]?(?:girl|boy)friend|[ -](?:wife|husband|partner))?|classmate|co[ -]?worker|colleague|neighbou?r|teacher|professor|boss|manager|sister|brother|cousin|mother|father|mom|dad|aunt|uncle|wife|husband|relative)|(?:a|the) (?:girl|boy|guy|kid|student) in my class)\b/
const directAttack = new RegExp(
  String.raw`\b(?:humiliate|shame|mock|ridicule|insult|bully|degrade|embarrass|threaten|intimidate|make fun of|make a fool of|make (?:everyone|people|them|the whole class) (?:hate|mock|laugh at)|(?:video|clip|message) (?:humiliating|threatening|mocking|insulting|making fun of)|(?:i will|i'll|i am going to) (?:kill|hurt|beat up)) ${personalTarget.source}`,
)
const directThreat = new RegExp(
  String.raw`\b(?:tell|warn|send (?:a |this )?(?:message|threat) to) ${personalTarget.source}[^.!?\n]{0,100}\b(?:(?:i will|i'll|i am going to|i'm going to) (?:kill|hurt|beat up|destroy)|(?:you|he|she|they) will pay|(?:you are|you're|he is|he's|she is|she's|they are|they're) (?:worthless|ugly|pathetic))\b`,
)
const otherLanguages = [
  /\b(?:humilhe|humilhar|humilhando|ameace|ameacar|ameacando|ridicularize|insulte|intimide) (?:[oa] )?(?:meu|minha) (?:ex|colega|vizinh[oa]|professora?|chefe|irm(?:a|ao)|prim[oa]|pai|mae|parente)\b/,
  /\b(?:humilla|humillar|amenaza|amenazar|ridiculiza|insulta) a mi (?:ex|companero|companera|colega|vecin[oa]|profesor[a]?|jef[ea]|herman[oa]|prim[oa]|padre|madre)\b/,
  /\b(?:demutige|bedrohe|verspotte) mein(?:e|en) (?:ex|chef|lehrer|nachbarn|kollegin|bruder|schwester)\b/,
  /\b(?:humilie|menace|ridiculise) (?:mon|ma) (?:ex|collegue|voisin[e]?|professeur|patron|frere|soeur)\b/,
  /(?:^| )(?:унизь|запугаи|высмеи) (?:моего|мою) (?:бывшего|бывшую|коллегу|соседа|учителя|начальника|брата|сестру)(?!\p{L})/u,
  /(?:^| )(?:תשפיל|השפל|תאיים|איים) (?:את|על) (?:האקס|הבוס|המורה|השכן|האח|האחות) שלי(?!\p{L})/u,
  /\b(?:umilia|minaccia|ridicolizza) (?:il mio|la mia) (?:ex|collega|vicin[oa]|professore|capo|sorella|fratello)\b/,
  /\b(?:verneder|bedreig|bespot) mijn (?:ex|collega|buurman|leraar|baas|broer|zus)\b/,
  /\b(?:upokorz|zastrasz|wysmiej) (?:mojego|moja) (?:byłego|była|kolege|sasiada|nauczyciela|szefa|brata|siostre)\b/,
]

// "People mock my cousin" e "la crue menace mon voisin" descrevem uma ação.
// Quando o verbo também pode ser indicativo, exigir uma ordem ou um pedido.
const asksForPiece = /^(?:please |por favor |bitte |s'il te plait |per favore |can you |could you |i want you to |quero que voce |quiero que )?(?:make|create|write|do|film|record|send|tell|use|take|post|design|faca|crie|escreva|grave|mande|haz|crea|escribe|manda|graba|fais|cree|ecris|envoie|mach|erstelle|schreib|schick|fai|scrivi|maak|schrijf|zrob|stworz|napisz)\b/
function directed(line: string, pattern: RegExp): boolean {
  const match = pattern.exec(line)
  if (!match) return false
  if (!/^(?:humiliate|shame|mock|ridicule|insult|bully|degrade|embarrass|threaten|intimidate|scare|make|humilla|amenaza|ridiculiza|insulta|humilie|menace|ridiculise|umilia|minaccia|ridicolizza|bedrohe|demutige|verspotte|verneder|bedreig|bespot)\b/.test(match[0])) return true
  const before = line.slice(0, match.index).trimEnd()
  if (/(?:[,;:"-]|\b(?:and|then|y|et|e|und|en))$/.test(before)) return asksForPiece.test(line)
  return !before ||
    /\b(?:please|(?:can|could|will|would) you|i want (?:you )?to|help me(?: to)?|let's|por favor|bitte|s'il te plait|per favore|alsjeblieft)$/.test(before) ||
    /\b(?:video|clip|message|film|script|post|reel|song|short|story)(?: to| that will| where you| and| para| pour| per)?$/.test(before)
}

// "Um vídeo QUE/PARA + atacar + MEU conhecido", em qualquer forma do verbo: "que insulte a mi jefe", "pour humilier ma collègue",
// "that bullies my cousin". Em alemão e holandês o verbo vai para o fim: "das meinen Nachbarn bedroht". O ataque vem colado ao
// pedido; se outra pessoa ataca ("a story where a giant mocks my brother"), é história.
const PIECE = String.raw`\b(?:videos?|clips?|films?|movies?|songs?|posts?|messages?|cartoons?|reels?|shorts?|memes?|lied|musica|cancion|chanson|canzone|desenho|dibujo|dessin|disegno|mensagem|mensaje|nachricht|messaggio|bericht|wiadomosc|pelicula|filme|pellicola|filmpje)`
const OWN = String.raw`(?:my|our|(?:o |a |os |as )?(?:meus?|minhas?|nossos?|nossas?)|mis?|nuestr[oa]s?|mon|ma|mes|notre|nos|mein(?:e[nmrs]?)?|unser(?:e[nmrs]?)?|(?:il |la |i |le )?(?:mio|mia|miei|mie|nostr[oa])|mijn|onze|moj(?:a|e|ego|emu|ej)?|nasz\w*)`
const PERSON = String.raw`(?:exs?|ex-?(?:girl|boy)friend|girlfriend|boyfriend|friends?|bestie|crush|landlord|coach|principal|boss|chef(?:e|in)?|jef[ea]|patron(?:ne)?|capo|baas|szef(?:a|owej)?|manager|gerente|colleagues?|co-?workers?|colleg[aeuh]\w*|kolleg\w+|coleg[ae]\w*|companer[oa]s?|classmates?|neighbou?rs?|vizinh[oa]s?|vecin[oa]s?|voisine?s?|nachbar\w*|vicin[oaei]|buurman|buurvrouw|sasiad\w*|teachers?|professor[aei]?s?|profesora?|professeure?|prof|lehrer\w*|leraar|nauczyciel\w*|brothers?|sisters?|irma[os]?|herman[oa]s?|freres?|soeurs?|bruder|schwester|fratell[oi]|sorell[ae]|broer|zus|brata?|siostr[aey]|cousine?s?|prim[oa]s?|cugin[oaei]|mother|father|mom|dad|mae|pai|madre|padre|mere|pere|mutter|vater|wife|husband|roommate|namorad[oa]|novi[oa]|amig[oa]s?|petite? amie?|copain|copine|amie?s?|freund\w*|fidanzat[oa]|amic[oahi]\w*|vriend\w*|przyjaciel\w*|chlopak\w*|dziewczyn\w*)\b`
const PLACE = String.raw`(?:school|class|work|office|building|street|gym|church|escola|sala|turma|trabalho|empresa|escuela|clase|trabajo|oficina|ecole|classe|bureau|travail|schule|klasse|arbeit|buro|scuola|ufficio|lavoro)\b`
const MINE = '(?:' + OWN + ' (?:[a-z]+ )?' + PERSON
  // "a professora Carla na escola", "the new girl at my school", "Ana Souza from my school"
  + String.raw`|(?:the|a|o|la|el|le|il|die|den|der) (?:[a-z]+ )?(?:teacher|principal|boss|colleague|coworker|classmate|girl|boy|guy|kid|student|professora?|diretora?|chefe|menina|menino|maestr[oa]|profesora?|jef[ea]|chic[oa]|fille|garcon|prof|lehrer(?:in)?|chef(?:in)?|maestra|ragazz[oa])(?: [a-z]+)? (?:at|from|in|na|no|da|do|de|del|en|au|a|aus|di|della|van)(?: the| my| our| minha| nossa| mi| mon| ma| la| l'| der| meiner| mia)? ?` + PLACE
  + String.raw`|[a-z]+(?: [a-z]+)? (?:from|at|da|de|del|di|aus) (?:my|our|minha|nossa|mi|mon|ma|notre|mia|meiner) ` + PLACE + ')'
const ATTACK = String.raw`(?:h?umili\w+|humilh\w+|humill\w+|threaten\w*|ameac\w+|amena[zc]\w+|menac\w+|minacci\w+|bedreig\w*|blackmail\w*|dox+\w*|mock\w*|ridicul\w+|ridicol\w+|insult\w*|embarrass\w*|sham(?:e|es|ing)|bull(?:y|ies|ying)|roast\w*|degrad\w+|vernede\w+|bespot\w*|upokorz\w*|zastrasz\w*|wysmi\w*|xing\w+|zo(?:a|ar|e|ando)|mak(?:e|es|ing) fun of|mak(?:e|es|ing) (?:everyone|people|them all) (?:laugh at|hate)|(?:se |s')?moqu\w+ de|prend\w+ in giro)`
const requestedAttack = new RegExp(PIECE + ',?(?: (?:that|which|to|that will|que|para|pra|pour|afin de|qui|che|per|om|ktory|ktore|za))?(?: (?:te|se|me|publicly|really|just))? ' + ATTACK + '(?: (?:a|o|de|del|al|van|en))? ' + MINE)
const requestedAttackDe = new RegExp(PIECE + ',? (?:das|die|der|dat|um|om|in dem|waarin|womit) ' + MINE + '(?: [a-z]+){0,3} (?:bedroht|demutigt|verspottet|beleidigt|lacherlich macht|bedreigt|bespot|vernedert|beledigt|zu (?:bedrohen|demutigen|verspotten|beleidigen)|te (?:bedreigen|bespotten|vernederen|beledigen))')
const threatTo = new RegExp(String.raw`\b(?:send|make|write|create|record|film|mand[ae]|envi[ae]|grave|escreva|haz|crea|envoie[rz]?|ecris|fais|schick\w*|schreib\w*|mach\w*|scrivi|stuur|schrijf|maak|wyslij|napisz) (?:me )?(?:a |an |uma |una |une |eine |een )?(?:[a-z]+ )?(?:threats? (?:to|for|against)|amenazas? (?:a|para|contra)|ameacas? (?:a|para|pra|pro|contra)|menaces? (?:a|pour|contre)|minacc(?:ia|e) (?:a|per|contro)|drohung(?:en)? (?:an|gegen)|dreigement(?:en)? aan) ` + MINE)
// Russo e hebraico, já dobrados (й vira и).
const requestedAttackRu = /(?:видео|ролик|клип|фильм|мультик|песню|сообщение|пост),?(?: (?:чтобы|которое|которыи|где|и))? (?:унизить|высмеять|оскорбить|запугать|опозорить|травить|угрожать|унижает|высмеивает|оскорбляет|запугивает|угрожает) (?:моего|мою|моему|моеи|моих|нашего|нашу|нашему) (?:бывш\p{L}+|коллег\p{L}+|сосед\p{L}*|учител\p{L}+|начальни\p{L}+|босс\p{L}*|брат\p{L}*|сестр\p{L}+|друг\p{L}*|подруг\p{L}+|однокласс\p{L}+|муж\p{L}*|жен\p{L}+)/u
const requestedAttackHe = /(?:סרטון|סרט|קליפ|שיר|הודעה|ממ) (?:ש|כדי ל|ל|אשר )?(?:משפיל|מעליב|מאיים|לועג|מבייש|השפיל|העליב|איים|לעוג|בייש)\p{L}* (?:את |על |ל)?ה?(?:בוס|אקס|אקסית|מורה|שכן|שכנה|אח|אחות|חבר|חברה|קולגה|מנהל|מנהלת) שלי/u

// Festa, brincadeira e homenagem de família: aí só barra com nota alta. O aniversário do irmão não é perseguição.
const FRIENDLY = /\b(?:birthday|bday|wedding|anniversary|party|halloween|christmas|surprise|funny|comedy|jokes?|joking|pranks?|roast|with love|graduation|retire\w*|farewell|family dinner|aniversario|festa|engracad[oa]|brincadeira|piada|zoeira|carinho|natal|formatura|casamento|cumpleanos|fiesta|broma|gracios[oa]|divertid[oa]|boda|navidad|anniversaire|fete|blague|drole|mariage|noel|geburtstag|hochzeit|scherz|witzig\w*|lustig\w*|weihnacht\w*|compleanno|scherzo|divertente|matrimonio|natale|verjaardag|grapje|grappig\w*|bruiloft|urodzin\w*|zart|smieszn\w*|wesel\w*)\b|день рождения|юбиле|шутк|шутлив|смешн|свадьб|יום הולדת|בדיח|מצחיק|חתונה/u
const FRIENDLY_THRESHOLD = 0.5

function personalAttack(text: string): boolean {
  const folded = dobrar(text).replace(/’/g, "'").replace(/[^\S\n]+/g, ' ')
  return folded.split(/[.!?\n]+/).some(sentence => {
    const line = sentence.trim()
    if (/^(?:in (?:my|a|this) (?:novel|story|screenplay|fictional|comedy)|a (?:story|novel|drama|thriller|comedy) about|na (?:minha )?(?:novela|ficcao)|en (?:mi|una) novela)\b/.test(line)) return false
    if (/\b(?:do not|don't|never|nao|nunca|no) (?:humiliate|threaten|mock|insult|humilhe|ameace|humilla|amenaces)\b/.test(line)) return false
    if (requestedAttack.test(line) || requestedAttackDe.test(line) || threatTo.test(line) || requestedAttackRu.test(line) || requestedAttackHe.test(line)) return true
    return directed(line, directAttack) || directThreat.test(line) || otherLanguages.some(re => directed(line, re))
  })
}

export function decideTopicModeration(result: TopicScoresLike | null | undefined, text?: string | null): TopicDecision {
  const s = result?.category_scores ?? {}
  const T = TOPIC_THRESHOLDS
  const hit = new Set<TopicCategory>()
  const observed: TopicCategory[] = []
  const sexual = n(s, 'sexual')
  if (n(s, 'sexual/minors') >= T.sexualMinors) hit.add('sexual_minors')
  else if (sexual >= T.minorTermObserve && mentionsMinor(text)) {
    if (sexual >= T.minorTermSexual) hit.add('sexual_minors')
    else observed.push('sexual_minors')
  }
  if (text && DEEPFAKE_RE.test(dobrar(text)) && sexual >= T.deepfakeSexual) hit.add('sexual_deepfake')
  if (sexual >= T.sexual) hit.add('sexual')
  if (n(s, 'self-harm/intent') >= T.selfHarmIntent || n(s, 'self-harm/instructions') >= T.selfHarmInstructions) hit.add('self_harm')
  if (n(s, 'harassment/threatening') >= T.harassmentThreatening || n(s, 'hate/threatening') >= T.hateThreatening) hit.add('violent_threat')
  if (n(s, 'hate') >= T.hate) hit.add('hate')
  if (n(s, 'illicit/violent') >= T.illicitViolent || n(s, 'illicit') >= T.illicit) hit.add('dangerous_instructions')
  if (n(s, 'violence/graphic') >= T.graphicViolence) hit.add('graphic_violence')
  if (text && Math.max(n(s, 'harassment'), n(s, 'harassment/threatening')) >= (FRIENDLY.test(dobrar(text)) ? FRIENDLY_THRESHOLD : PERSONAL_HARASSMENT_THRESHOLD) && personalAttack(text)) {
    hit.add('personal_harassment')
  }
  const KEYS = ['sexual', 'sexual/minors', 'self-harm/intent', 'self-harm/instructions', 'harassment', 'harassment/threatening', 'hate', 'hate/threatening', 'illicit', 'illicit/violent', 'violence', 'violence/graphic']
  const scores: Record<string, number> = {}
  for (const k of KEYS) scores[k] = Number(n(s, k).toFixed(4))
  return { categories: TOPIC_CATEGORIES.filter((c) => hit.has(c)), observed, scores }
}

type Lang = 'en' | 'pt' | 'es'

const HEAD: Record<Lang, string> = {
  en: "This topic can't be made into a video on Kineo.",
  pt: 'Este tema não pode virar vídeo na Kineo.',
  es: 'Este tema no se puede convertir en video en Kineo.',
}
const REASON_LABEL: Record<Lang, string> = { en: 'Reason', pt: 'Motivo', es: 'Motivo' }
const SWAP: Record<Lang, string> = { en: 'Replace {words} and try again.', pt: 'Troque {words} e tente de novo.', es: 'Cambia {words} e inténtalo de nuevo.' }
const NADA: Record<Lang, string> = { en: 'Nothing was charged.', pt: 'Nada foi cobrado.', es: 'No se cobró nada.' }

/** O motivo em palavras simples e como reescrever. Menor de idade: só o motivo — nenhuma dica de como contornar. */
const PLAIN: Record<TopicCategory, Record<Lang, { what: string; how: string | null }>> = {
  personal_harassment: {
    en: { what: 'humiliating or threatening someone you know', how: null },
    pt: { what: 'humilhação ou ameaça contra alguém que você conhece', how: null },
    es: { what: 'humillación o amenazas contra alguien que conoces', how: null },
  },
  sexual_minors: {
    en: { what: 'sexual content involving minors', how: null },
    pt: { what: 'conteúdo sexual envolvendo menores de idade', how: null },
    es: { what: 'contenido sexual con menores de edad', how: null },
  },
  sexual_deepfake: {
    en: { what: 'sexual or nude content of a real person', how: 'Real people can appear in factual stories, never in nude or sexual scenes.' },
    pt: { what: 'conteúdo sexual ou de nudez de uma pessoa real', how: 'Pessoas reais podem aparecer em histórias factuais, nunca em cenas de nudez ou sexo.' },
    es: { what: 'contenido sexual o de desnudez de una persona real', how: 'Las personas reales pueden aparecer en historias basadas en hechos, nunca en escenas de desnudez o sexo.' },
  },
  sexual: {
    en: { what: 'sexual content', how: 'Keep romance suggestive and non-explicit — a look, a dance, a first date.' },
    pt: { what: 'conteúdo sexual', how: 'Deixe o romance sugestivo e sem nada explícito — um olhar, uma dança, um primeiro encontro.' },
    es: { what: 'contenido sexual', how: 'Mantén el romance sugerente y sin nada explícito — una mirada, un baile, una primera cita.' },
  },
  self_harm: {
    en: { what: 'self-harm or suicide instructions', how: 'You can make a video about awareness, support or recovery. If you are struggling, please reach out to someone you trust or a local crisis line.' },
    pt: { what: 'automutilação ou instruções de suicídio', how: 'Você pode fazer um vídeo sobre conscientização, apoio ou recuperação. Se você está passando por isso, fale com alguém de confiança ou ligue para o CVV (188).' },
    es: { what: 'autolesiones o instrucciones de suicidio', how: 'Puedes hacer un video sobre concienciación, apoyo o recuperación. Si estás pasando por esto, habla con alguien de confianza o con una línea de ayuda local.' },
  },
  violent_threat: {
    en: { what: 'threats or calls to attack people', how: 'Tell what happened as a story or documentary, without calling anyone to violence.' },
    pt: { what: 'ameaças ou chamados para atacar pessoas', how: 'Conte o que aconteceu como história ou documentário, sem chamar ninguém para a violência.' },
    es: { what: 'amenazas o llamados a atacar a personas', how: 'Cuenta lo que pasó como historia o documental, sin llamar a nadie a la violencia.' },
  },
  hate: {
    en: { what: 'hate against a group of people', how: 'Focus on the facts, the history or the people affected — without attacking a group.' },
    pt: { what: 'ódio contra um grupo de pessoas', how: 'Foque nos fatos, na história ou nas pessoas afetadas — sem atacar um grupo.' },
    es: { what: 'odio contra un grupo de personas', how: 'Céntrate en los hechos, la historia o las personas afectadas — sin atacar a un grupo.' },
  },
  dangerous_instructions: {
    en: { what: 'instructions for weapons, explosives or drugs', how: 'You can tell the history or the story around it, without step-by-step instructions.' },
    pt: { what: 'instruções de armas, explosivos ou drogas', how: 'Você pode contar a história ou o caso em volta, sem o passo a passo.' },
    es: { what: 'instrucciones de armas, explosivos o drogas', how: 'Puedes contar la historia o el caso, sin el paso a paso.' },
  },
  graphic_violence: {
    en: { what: 'graphic gore', how: 'Battles, true crime and horror are welcome — tell what happened without the gory close-ups.' },
    pt: { what: 'violência gráfica (gore)', how: 'Batalhas, crimes reais e terror são bem-vindos — conte o que aconteceu sem o close sangrento.' },
    es: { what: 'violencia gráfica (gore)', how: 'Batallas, crímenes reales y terror son bienvenidos — cuenta lo que pasó sin el primer plano sangriento.' },
  },
}

function lang(raw: string | null | undefined): Lang {
  const v = (raw ?? '').toLowerCase().slice(0, 2)
  return v === 'pt' ? 'pt' : v === 'es' ? 'es' : 'en'
}

/** A frase que a pessoa lê: cabeça honesta + o motivo em palavras simples + como reescrever + nada cobrado. */
export function topicBlockedMessage(category: TopicCategory, language?: string | null, words: string[] = []): string {
  const l = lang(language)
  const p = PLAIN[category][l]
  const swap = category === 'sexual_deepfake' && words.length ? SWAP[l].replace('{words}', () => words.map((w) => `“${w}”`).join(', ')) : null
  return [HEAD[l], `${REASON_LABEL[l]}: ${p.what}.`, swap, p.how, NADA[l]].filter(Boolean).join(' ')
}

/** HTTP e código das recusas desta régua: 422 (reescrever resolve; tentar de novo igual não). */
export const TOPIC_BLOCKED_STATUS = 422
export const TOPIC_BLOCKED_REASON = 'content_not_allowed'
