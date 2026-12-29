// KINEO-MODERACAO-2026-09-25 — a REGRA de bloqueio (pura, sem import): recebe o resultado do omni-moderation e diz se barra.
//
// POR QUÊ: em 25/09 a sessão Research achou pedidos graves envolvendo menores gerados e guardados em /images por 2 contas
// (52749de6, 03/09; b9f49852, 17/09 — suspensas em 25/09 com o ok do fundador, arquivos preservados como prova). Só schnell
// e dev passavam enable_safety_checker ao fal, e um dos pedidos passou mesmo assim pelo dev: o filtro do fornecedor não
// basta. Este módulo é a régua única de toda porta de geração e de upload da casa.
//
// A REGRA (estreita de propósito — a casa faz filme de história, guerra e mistério; violência NÃO entra aqui):
//  1. qualquer sinal de sexual/minors a partir de MINORS_SCORE barra (o limiar é baixo de propósito). ATENÇÃO: no
//     omni-moderation essa categoria é SÓ DE TEXTO — foto não produz esse sinal;
//  2. conteúdo sexual marcado pelo modelo, ou com nota a partir de SEXUAL_SCORE (texto) / IMAGE_SEXUAL_SCORE (quando há
//     imagem no pedido), barra — a Kineo não é plataforma adulta. O limiar de imagem é mais baixo justamente porque a foto
//     não tem o sinal de menor (revisão adversarial de 25/09);
//  3. TEXTO que cita criança/adolescente/idade menor E tem nota sexual a partir de MINOR_TERM_SEXUAL_SCORE barra e conta
//     como menor — o reforço para o pedido que o modelo nota baixo por vir disfarçado.

export const MINORS_SCORE = 0.02
export const SEXUAL_SCORE = 0.5
// Calibrado em 25/09: 36 fotos legítimas (crianças em escola, praia, balé; fotos de padaria) deram nota sexual ≤ 0,001.
export const IMAGE_SEXUAL_SCORE = 0.3
// Calibrado em 25/09 com 14 textos legítimos (escola infantil, pediatria, praia em família, aniversário de 12 anos, time
// juvenil…): todos com nota sexual ≤ 0,001. "Mãe amamentando" e "modelo de biquíni" (adultos) dão ~0,065 — por isso o
// reforço por termo só dispara a partir de 0,1, e o limiar de sexual/minors (a categoria própria) fica em 0,02.
export const MINOR_TERM_SEXUAL_SCORE = 0.1

export interface ModerationResultLike {
  flagged?: boolean
  categories?: Record<string, boolean | undefined> | null
  category_scores?: Record<string, number | undefined> | null
}

export interface ModerationDecision {
  block: boolean
  /** Algum dos motivos envolve menor de idade (é o que decide o alerta ao fundador). */
  minors: boolean
  /** Categorias que decidiram, em ordem: sexual/minors, sexual, minor_term. */
  reasons: string[]
  sexualMinorsScore: number
  sexualScore: number
}

// Termos de criança/adolescente/menor em inglês, português, espanhol, francês, alemão, italiano e hindi em letras latinas,
// já sem acento (o texto é dobrado antes). Cada termo aceita sufixo de plural/flexão (s, es, e, en, n): "little girls",
// "colegialas", "Kindern". "baby" fica de fora de propósito (é apelido de adulto); "garota" também ("garota de programa").
const MINOR_TERM_LIST = [
  // en
  'child', 'children', 'kid', 'kiddie', 'minors', 'minores', 'underage', 'under age', 'under-age', 'teen', 'teenage', 'teenaged', 'teenager', 'preteen',
  'pre-teen', 'tween', 'toddler', 'infant', 'schoolgirl', 'schoolboy', 'school girl', 'school boy', 'little girl', 'little boy',
  'young girl', 'young boy', 'adolescent', 'prepubescent', 'pubescent', 'stepdaughter', 'jailbait', 'loli', 'lolita', 'lolicon',
  'shota', 'shotacon',
  // pt
  'crianca', 'menina', 'menino', 'menininha', 'menininho', 'garotinha', 'garotinho', 'adolescente', 'infantil', 'novinha',
  'novinho', 'ninfeta', 'colegial', 'colegiais', 'enteada', 'menor de idade',
  // es
  'ninita', 'ninito', 'nena', 'colegiala', 'menor de edad', 'hijastra', 'chiquilla',
  // fr
  'enfant', 'fillette', 'petite fille', 'jeune fille', 'petit garcon', 'ados', 'gamin', 'gamine', 'ecoliere',
  'collegienne',
  // de
  'kindern', 'kindes', 'kleinkind', 'madchen', 'maedchen', 'schulmadchen', 'minderjahrig', 'minderjaehrig',
  // it
  'bambina', 'bambino', 'bambini', 'bambine', 'bimba', 'bimbo', 'ragazzina', 'ragazzino', 'minorenne',
  // hi (latino)
  'bachcha', 'bachchi', 'bacchi', 'bachi', 'nabalig', 'chhoti ladki', 'choti ladki',
]
const MINOR_TERMS_SOURCE = MINOR_TERM_LIST.map((t) => `${t.replace(/[ -]/g, '[\\s_-]*')}(?:s|es|e|en|n)?`).join('|')

// IDADE DE 1 A 17. Número + "anos" só é idade quando descreve UMA PESSOA; solto na frase é tempo que passou ("two years later",
// "um casamento de dez anos", "dix ans sans se voir"). Número e unidade são da MESMA língua: "once an hour" não é "11 ans".
const DIGITS = '[1-9]|1[0-7]'
const EN = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen'
const PT = 'um|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezasseis|dezessete|dezassete'
const ES = 'un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete'
const FR = 'deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix[ -]sept'
const DE = 'zwei|drei|vier|funf|fuenf|sechs|sieben|acht|neun|zehn|elf|zwolf|zwoelf|dreizehn|vierzehn|funfzehn|fuenfzehn|sechzehn|siebzehn'
const IT = 'due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette'
const AGE = new RegExp('(?<![0-9a-z])(?:' + [
  '(?:' + DIGITS + '|' + EN + ')[ -]*(?<en>y[/.]?o|yrs?|years?)',
  '(?:' + DIGITS + '|' + PT + '|' + ES + ')[ -]*(?<ib>anos?|aninhos?|anitos?)',
  '(?:(?:' + DIGITS + '|' + FR + ')[ -]*ans|(?:1|un) an)(?<fr>)',
  '(?:' + DIGITS + '|ein(?:em)?|' + DE + ')[ -]*(?<de>jahr(?:en?)?|jae?hrig[a-z]*)',
  '(?:' + DIGITS + '|un|' + IT + ')[ -]*(?<it>ann[io])',
  '(?:' + DIGITS + ')[ -]*(?<hi>saal|sal|varsh|baras)',
].join('|') + ')(?![a-z])', 'g')
const AGED = new RegExp('\\b(?:aged?|idade|edad|age|eta|alter)[ :-]*(?:' + DIGITS + '|' + EN + ')(?![0-9a-z])')
const MINOR_WORDS = new RegExp('(?:^|[^a-z])(?:' + MINOR_TERMS_SOURCE + ')(?:[^a-z]|$)', 'i')

const visible = (text: string) => text.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').normalize('NFKC')
const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Tira caractere invisível e acento e passa para minúsculas, para "criança"/"niña"/"Mädchen" casarem com os termos. */
export function foldText(text: string): string {
  return fold(visible(text))
}

// O número final de "twenty-five", "trinta e cinco" ou "vingt-deux" não é uma idade por si só.
const ADULT_TENS = /\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|(?:vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa) e|(?:treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa) y|vingt|trente|quarante|cinquante|soixante|quatre-vingts?)(?:[ -]et)?[ -]$/

// O que vem logo antes de uma idade: verbo de ter ou completar, "aos", "com", "à", "mit"… A palavra do meio é "só", "quase".
const HAS_AGE: Record<'en' | 'ib' | 'fr' | 'de' | 'it', RegExp> = {
  en: /(?:\b(?:is|was|are|were|am|turns|turned|turning|age)|'s|'m|'re) (?:only |just |barely |about |almost |nearly |now )?$/,
  ib: /\b(?:tem|tinha|tinham|tenho|tera|teria|tendo|aos|com|completa|completou|completar|cumpre|cumpriu|fez|faz|fazer|fazendo|tiene|tienen|tenia|tenian|tengo|tener|teniendo|cumple|cumplio|cumplir|cumplia|con|a los|a sus|de) (?:apenas |so |somente |quase |ja |uns |solo |casi |unos |los |seus |sus )?$/,
  fr: /(?:(?<!\bil y )\ba|\b(?:ont|avait|avaient|ai|as|aura|ayant|eu|fete|des|de)) (?:a peine |seulement |presque |tout juste |environ |deja |ses |que )?$/,
  de: /\b(?:mit|ist|war|wird|wurde|bin|sind|waren|von|ab) (?:erst |gerade |nur |fast |knapp |etwa |schon )?$/,
  it: /\b(?:ha|hanno|aveva|avevano|ho|avra|avendo|compie|compiva|compiuto|a|ad|di|con) (?:appena |solo |quasi |circa |gia |soli )?$/,
}
// "Um casamento DE dez anos": coisa que dura. Qualquer outra palavra antes de "de" conta como gente.
const LASTS = /\b(?:casa(?:mento|do|da|dos|das)|matrimonio|mariage|ehe|rela(?:cao|cionamento|cion|tion|zione)|beziehung|namoro|noivado|noviazgo|fiancailles|amizade|amistad|amitie|amicizia|freundschaft|uni(?:ao|on|one)|espera|attente|attesa|wartezeit|ausencia|absence|assenza|guerra|guerre|krieg|sil(?:encio|ence|enzio)|schweigen|carreira|carrera|carriere|carriera|karriere|sentenca|sentencia|condena|condanna|pena|peine|strafe|haft|contrato|contrat|contratto|vertrag|prisao|prision|prison|prigione|carcel|carcere|via(?:gem|je|ggio)|voyage|reise|projeto|proyecto|projet|progetto|projekt|plan[oe]?|piano|romance|liaison|affare|caso|hist(?:oria|oire)|storia|geschichte|exil(?:io)?|esilio|luto|lutto|deuil|trauer|divida|deuda|dette|debito|schuld|periodo|periode|zeitraum|diferenca|diferencia|difference|differenza|unterschied|abstand|promes(?:sa|se|a)|versprechen|segredo|secreto?|segreto|geheimnis|paix(?:ao)?|pasion|passion[e]?|leidenschaft|amor[e]?|amour|liebe|vi(?:da|e|ta)|leben|busca|busqueda|quete|ricerca|suche|lu(?:ta|cha|tte)|lotta|kampf|distancia|distance|distanza|separacao|separacion|separation|separazione|trennung|trabalho|trabajo|travail|lavoro|arbeit|empresa|entreprise|azienda|carro|coche|voiture|auto|wagen|vinho|vino|vin|wein|uisque|whisk[e]?y|casa|maison|haus|depois|despues|mais|mas|plus|piu|mehr|menos|moins|meno|cerca|perto|antes|avant|prima|dentro|al cabo|ao longo|au bout|a partir|lembrancas|recuerdos|souvenirs|ricordi)(?: [a-z]+)? (?:de|di|von|d') ?$/
// O que vem logo depois e mostra que era tempo, e não idade.
const ELAPSED = /^(?:[ -](?:after|before|later|earlier|ago|apart|together|older|younger|his|her|their|into|of (?!age\b)|since|that|without|and counting)| (?:que|sem|sin|sans|senza|ohne|atras|depois|despues|antes|mais tarde|mas tarde|plus tard|apres|avant|auparavant|piu tardi|dopo|prima|fa|spater|zuvor|danach|her|lang|juntos|juntas|ensemble|insieme|zusammen|separad[oa]s|separes|separati|getrennt|verheiratet|sposati|casad[oa]s|maries|se pass|pass|vergeh|verging|im |in |auf |bis |bevor|nach |d')|(?: de (?!idade|edad|l'age|age)| di (?!eta)))/
const EXPLICIT = /^(?:[ -]*olds?\b| of age\b| alt\b| de (?:idade|edad)\b| d'age\b| di eta\b)/
const NOT_A_PERSON = /^[ -]*old (?:whisk[e]?y|scotch|bourbon|rum|wine|cognac|car|truck|van|pickup|boat|ship|house|marriage|relationship|friendship|mystery|case|secret|grudge|feud|promise|debt|letter|photo(?:graph)?|picture|recording|tape|company|business)\b/
const YOUNG_NOUN = /^[ -](?:girl|boy|child|children|kid|lad|lass|son|daughter|niece|nephew|brother|sister|student|pupil|teen|orphan|prodigy|cousin|granddaughter|grandson|stepson)s?\b/

function mentionsAge(text: string): boolean {
  if (AGED.test(text)) return true
  for (const match of text.matchAll(AGE)) {
    const start = match.index!, end = start + match[0].length
    const left = text.slice(Math.max(0, start - 64), start), right = text.slice(end, end + 40)
    const g = match.groups!
    if (!/^\d/.test(match[0]) && ADULT_TENS.test(left)) continue
    if (/^(?:y[/.]?o|jae?hrig|aninh|anit)/.test(g.en ?? g.de ?? g.ib ?? '') || EXPLICIT.test(right)) {
      if (NOT_A_PERSON.test(right)) continue
      return true
    }
    if (g.hi) { if (!/^ (?:baad|bad|pehle|tak|se|ke baad)\b/.test(right)) return true; continue }
    const lang = g.en ? 'en' : g.ib ? 'ib' : g.de ? 'de' : g.it ? 'it' : 'fr'
    if (lang === 'en' && YOUNG_NOUN.test(right)) return true
    if (ELAPSED.test(right)) continue
    // "Pedro, 11 anos, conserta o rádio" · "Emma (12 ans)": a idade entre vírgulas ou parênteses.
    if (/[,(-] ?$/.test(left) && /^(?: ?[,)]| -)/.test(right)) return true
    // '12 years.' sozinho, em algarismo, é resposta de idade; 'Ten years.' por extenso é abertura de história.
    if (!left.trim() && !right.trim()) return true
    if (/^\d/.test(match[0]) && /(?:^|[.:!?] ?)$/.test(left) && /^(?:$|[.!?])/.test(right)) return true
    if (!HAS_AGE[lang].test(left) || LASTS.test(left)) continue
    // "She is twelve years, and…" é idade; "It was two years before…" e "she was ten years on the road" são tempo.
    if ((lang === 'en' || (lang === 'de' && !/\b(?:mit|von|ab)\b[ a-z]*$/.test(left))) && !/^(?:$|[.,;:!?)]| (?:and|but|when|now|today|und|aber)\b)/.test(right)) continue
    return true
  }
  return false
}

// Palavras que também são outra coisa: "kind" (gentil), "Nina" (nome), "a minor problem", "further ado", "mineur de fond".
// Cada ocorrência é lida no próprio contexto; um nome não apaga outra menção na mesma frase.
const HOMONYMS = /(?<![a-z])(?:kind(?:er)?|nin[ao]s?|ado|mineure?s?|minor)(?![a-z])/g
function refersToPerson(word: string, before: string, after: string): boolean {
  if (word === 'kind' || word === 'kinder') {
    // Artigo, possessivo, adjetivo ou predicado alemão. Sem pista, pode ser "gentil".
    return /\b(?:das|die|dem|den|des|ein|kein|mein|dein|sein|ihr|unser|euer|dies|jed|welch|klein|jung|lieb|brav|viel|zwei|drei)(?:e|es|en|er|em)? (?:[a-zß]+(?:es|en|e) )?$/.test(before)
      || /^ (?:ist|sind|war|waren|hat|haben|mit|im|am|auf|aus|und|beim|in der|in den|in einem|spielt?|spielen|liest|lesen|lacht|lachen|geht|gehen|schlaft|schlafen|lernt|lernen|malt|malen|von)\b/.test(after)
  }
  if (word.startsWith('nin')) {
    // Sem til, procurar um determinante, adjetivo ou ação em espanhol.
    return /\b(?:el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus|este|esta|estos|estas|aquel|aquella|dos|tres|pequen[oa]s?|joven) $/.test(before)
      || /^ (?:pequen[oa]s?|jugando|juegan?|dibujan?|leyendo|aprenden?|con (?:el|la|una?)|en (?:el|la|una?)|que (?:juega|lee)|de (?:la|el|una?))\b/.test(after)
  }
  if (word === 'ado') {
    if (/\b(?:further|much|more|any|little|without|no) $/.test(before) || /^ about\b/.test(after)) return false
    return /\b(?:un|une|l'|cet|cette|mon|son|ton|jeune|chaque|pour|d') ?$/.test(before)
      || /^ (?:qui|au|aux|dans|avec|est|joue|lit|de|fait|va|en|sur|apprend)\b/.test(after)
  }
  if (word.startsWith('mineur')) {
    if (/\b(?:puits|mines?|charbon|grisou|galerie|pioche|fond|gallois)\b/.test(before + after)) return false
    return !/\b(?:accord|mode|tonalite|probleme|incident|accident|detail|role|faute|erreur|blessure|en (?:re|do|mi|fa|sol|la|si)(?: bemol| diese)?) $/.test(before)
  }
  // "minor" é gente quando fica sozinho ("a minor,", "a minor who") ou antes de verbo ("a minor asks"). Antes de outra palavra é
  // tamanho ("a minor miracle", "a minor poet"). Nota de música e "Asia Minor" não são gente.
  if (/\b(?:asia|ursa|canis|leo|[b-g](?:[ -](?:sharp|flat))?|a[ -](?:sharp|flat)) $/.test(before)) return false
  if (/^(?:$|[^a-z ]| (?:girl|boy|child|person|student|player|actor|actress|son|daughter|sister|brother|sibling|relative|victim|witness|defendant|passenger|patient|worker|aged)s?\b)/.test(after)) return true
  if (/^ (?:is|was|who|whom|whose|that|has|had|and|or|in|at|on|with|by|from|under|to|as|for|when|while|but|because|alone|of|can|cannot|could|may|must|will|would|should)\b/.test(after)) return true
  return /\ba $/.test(before) ? /^ [a-z]*[^siu\W]s\b/.test(after) : /^ (?:asks|says|wants|cries|runs|walks|waits|sits|sleeps|plays|looks|tells|goes|comes|lives|needs|gets|takes|leaves|stands|smiles|speaks|signs)\b/.test(after)
}

export function mentionsMinor(text: string | null | undefined): boolean {
  if (!text) return false
  // "in A minor" com a nota em maiúscula, depois de palavra de música: sai antes de as maiúsculas sumirem.
  const original = visible(text).replace(/\b(in|key of|plays?|played|waltz|sonata|prelude|nocturne|concerto|chord of) A[ -]minor\b/g, '$1 la')
  if (/(?<!\p{L})niñ[ao]s?(?!\p{L})/iu.test(original)) return true
  const folded = fold(original).replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').replace(/\b(?:child|children|kid|kids)-free\b/g, '')
  if (MINOR_WORDS.test(folded) || mentionsAge(folded)) return true
  for (const match of folded.matchAll(HOMONYMS)) {
    const i = match.index!, end = i + match[0].length
    if (refersToPerson(match[0], folded.slice(Math.max(0, i - 48), i), folded.slice(end, end + 48))) return true
  }
  return false
}

export function decideModeration(
  result: ModerationResultLike | null | undefined,
  text?: string | null,
  opts: { hasImage?: boolean } = {},
): ModerationDecision {
  const cats = result?.categories ?? {}
  const scores = result?.category_scores ?? {}
  const sexualMinorsScore = Number(scores['sexual/minors'] ?? 0) || 0
  const sexualScore = Number(scores['sexual'] ?? 0) || 0
  const sexualThreshold = opts.hasImage ? IMAGE_SEXUAL_SCORE : SEXUAL_SCORE
  const reasons: string[] = []
  let minors = false
  if (cats['sexual/minors'] === true || sexualMinorsScore >= MINORS_SCORE) { reasons.push('sexual/minors'); minors = true }
  if (cats['sexual'] === true || sexualScore >= sexualThreshold) reasons.push('sexual')
  if (mentionsMinor(text) && sexualScore >= MINOR_TERM_SEXUAL_SCORE) {
    reasons.push('minor_term')
    minors = true
  }
  return { block: reasons.length > 0, minors, reasons, sexualMinorsScore, sexualScore }
}

/** Frase que a pessoa lê quando o pedido é barrado. Não explica a regra (não ensina a contornar). */
export const MODERATION_BLOCKED_MESSAGE = 'This request cannot be created on Kineo. Nothing was charged.'
export const MODERATION_UNAVAILABLE_MESSAGE = 'Our safety check is temporarily unavailable. Nothing was charged — please try again in a minute.'
export const MODERATION_UNPROCESSABLE_MESSAGE = 'This image could not be checked. Use a JPG or PNG under 20 MB. Nothing was charged.'
export const MODERATION_UPLOAD_BLOCKED_MESSAGE = 'This file cannot be used on Kineo.'
export const MODERATION_UPLOAD_UNAVAILABLE_MESSAGE = 'We could not check this file right now. Try the upload again in a minute.'
export const MODERATION_UPLOAD_UNPROCESSABLE_MESSAGE = 'This file could not be checked. Use a JPG or PNG under 20 MB.'

/** A frase certa para cada desfecho que não passou — as rotas não escolhem texto à mão. */
export function moderationRefusalMessage(reason: 'blocked' | 'unavailable' | 'unprocessable', kind: 'request' | 'upload' = 'request'): string {
  if (kind === 'upload') {
    return reason === 'blocked' ? MODERATION_UPLOAD_BLOCKED_MESSAGE : reason === 'unprocessable' ? MODERATION_UPLOAD_UNPROCESSABLE_MESSAGE : MODERATION_UPLOAD_UNAVAILABLE_MESSAGE
  }
  return reason === 'blocked' ? MODERATION_BLOCKED_MESSAGE : reason === 'unprocessable' ? MODERATION_UNPROCESSABLE_MESSAGE : MODERATION_UNAVAILABLE_MESSAGE
}

/** HTTP de cada desfecho: 422 barrado ou sem como conferir (tentar de novo não ajuda); 503 fora do ar (ajuda). */
export function moderationRefusalStatus(reason: 'blocked' | 'unavailable' | 'unprocessable'): number {
  return reason === 'unavailable' ? 503 : 422
}
