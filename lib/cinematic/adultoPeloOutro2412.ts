// KINEO-FALA-RECUSADA-2412 — o adulto comum que a régua do escritor recusava por engano: "a detective … his own partner", "an old fisherman and his brother",
// "a small-town baker", "a patient in her 40s". Medido em 24/12: 36 pedidos de fala em 14 dias, 2 aceitos.
// A trava de criança NÃO muda: ela lê a ideia inteira antes, e tudo aqui só vale depois dela. Aqui a direção continua positiva: o parente ou o parceiro só é
// adulto quando o OUTRO falante já está provado adulto na ideia, a ideia liga um ao outro e nada nela lembra criança ou escola. Na dúvida, não fala.
// Módulo puro: sem rede, sem banco, sem import.

/** Desligar = false: a régua volta a ser a de antes, inteira. */
export const ADULTO_PELO_OUTRO_2412: boolean = true

const A = '(?<![\\p{L}\\p{N}])', Z = '(?![\\p{L}\\p{N}])'
const re = (s: string, f = 'iu') => new RegExp(A + '(?:' + s + ')' + Z, f)

// ── 1. lugar não é gente ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const LUGARES = 'bakery|bakeries|restaurant|diner|cafe|coffee\\s+shop|bar|pub|tavern|hotel|motel|inn|hostel|store|shop|bookstore|bookshop|supermarket|market|mall|boutique|salon|barbershop|pharmacy|laundromat|gym|' +
  'garage|factory|mill|warehouse|office|bank|company|business|startup|brand|agency|firm|town|village|city|neighborhood|neighbourhood|suburb|island|county|country|kingdom|' +
  'house|home|cottage|cabin|apartment|flat|mansion|castle|farm|ranch|vineyard|hospital|clinic|church|chapel|temple|museum|library|theater|theatre|cinema|station|airport|harbor|harbour|port|' +
  'lighthouse|bridge|street|road|alley|room|kitchen|basement|attic|garden|park|beach|valley|forest|desert|studio|workshop|gallery|casino|prison|jail'
const LUGAR = new RegExp('^(?:' + LUGARES + ')s?$', 'iu')
/** O papel que o modelo escreveu é um lugar ou um negócio ("small bakery")? O núcleo é a última palavra. */
export const papelEhLugar2412 = (papel: string): boolean => ADULTO_PELO_OUTRO_2412 && LUGAR.test(papel.trim().split(/\s+/).pop() ?? '')
/** O "small" de "small town baker" e de "small-town sheriff" é do lugar, não da pessoa: sai do trecho antes da régua de gente pequena. */
const PEQUENO_DO_LUGAR = new RegExp(A + '(?:small|little|tiny)[\\s-]+(?=(?:(?:family|local|old|quiet|sleepy|coastal|remote|mountain|fishing|mining|beach|seaside|corner|country|village|town)[\\s-]+)?(?:' + LUGARES + ')(?:[\'’]s)?(?![\\p{L}]))', 'giu')
export const semLugarPequeno2412 = (trecho: string): string => {
  if (!ADULTO_PELO_OUTRO_2412) return trecho
  return trecho.replace(PEQUENO_DO_LUGAR, (m, i: number) => (LUGAR.test(trecho.slice(i + m.length).trim()) ? m : '')) // "small bakery" sozinho não vira ninguém
}

// ── 2. a idade de adulto escrita DEPOIS do papel ("a patient in her 40s", "a stranger, 45,", "a sister who is 32 years old") ────────────────────
const DECADAS: Record<string, number> = { twenties: 20, thirties: 30, forties: 40, fifties: 50, sixties: 60, seventies: 70 }
const IDADE_DEPOIS = new RegExp('^\\s*(?:[,(]\\s*)?(?:(?:who|that)\\s+)?(?:(?:is|was)\\s+)?(?:' +
  'in\\s+(?:his|her|their)\\s+(?:late\\s+|early\\s+|mid[\\s-]*)?(?:(twenties|thirties|forties|fifties|sixties|seventies)|([2-7]0)s)' + Z +
  '|aged?\\s+(1[89]|[2-7]\\d)' + Z + '(?![\\s-]*(?:months?|weeks?|days?)' + Z + ')' +
  '|(1[89]|[2-7]\\d)[\\s-]*years?[\\s-]*old' + Z + ')|^\\s*[,(]\\s*(1[89]|[2-7]\\d)\\s*(?=[,;.)]|$)', 'iu')
/** A idade de adulto que a ideia escreve logo depois do papel, ou null. */
export function idadeAdultaDepois2412(depois: string): number | null {
  if (!ADULTO_PELO_OUTRO_2412) return null
  const m = IDADE_DEPOIS.exec(depois)
  if (!m) return null
  if (m[1]) return DECADAS[m[1].toLowerCase()] + 5
  if (m[2]) return Number(m[2]) + 5
  return Number(m[3] ?? m[4] ?? m[5])
}

// ── 3. parentesco e parceria ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Só valem LIGADOS ao outro falante ("his brother", "the baker's sister"): irmão solto pode ser o filho de alguém. */
const LIGADOS = re('brother|sister|sibling|half-brother|half-sister|stepbrother|stepsister|brother-in-law|sister-in-law|boyfriend|girlfriend|fianc[eé]e?')
/** Valem também soltos ("a stranger"); com "his/her/their" na frente, a mesma ligação é exigida. */
const SOLTOS = re('partner|friend|neighbou?r|stranger|roommate|flatmate|housemate|acquaintance|lover|ex-husband|ex-wife|rival')
/** Palavra na ideia que lembra criança, escola ou criação de filho: o parentesco deixa de provar. Mais dura do que a trava geral, de propósito. */
const LEMBRA_MENOR = re('young\\p{L}*|child\\p{L}*|kid\\p{L}*|teen\\p{L}*|school\\p{L}*|class\\p{L}*|college|campus|dorm\\p{L}*|universit\\p{L}*|student\\p{L}*|undergrad\\p{L}*|homework|recess|playground|playdate|toys?|bedtime|lullab\\p{L}*|' +
  'grandsons?|granddaughters?|grandchild\\p{L}*|grandkid\\p{L}*|nephews?|nieces?|stepsons?|stepdaughters?|step-?child\\p{L}*|godsons?|goddaughters?|god-?child\\p{L}*|orphan\\p{L}*|foster|adopt\\p{L}*|babysit\\p{L}*|nann(?:y|ies)|' +
  'nurser(?:y|ies)|daycare|pediatric\\p{L}*|puberty|scouts?|cadets?|apprentices?|interns?|trainees?|rookies?|juniors?|freshman|freshmen|sophomores?|prom|summer\\s+camp|tooth\\s+fairy|santa|imaginary|invisible|' +
  '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)[\\s-]+grad\\p{L}*|grades?|rais(?:e|es|ing)|guardian|custody|(?:look|looks|looking)\\s+after|(?:take|takes|taking)\\s+care|tucks?|bab(?:y|ies)|crib|cradle|stroller|crayons?|sandbox|teddy|dolls?|tree\\s*house|hide[\\s-]and[\\s-]seek|trick[\\s-]or[\\s-]treat\\p{L}*|sleepover|lemonade\\s+stand|piggyback|mommy|mummy|daddy|' +
  '(?:find|finds|finding|miss|misses|lost|wants?|for)\\s+(?:his|her|their)\\s+(?:mom|mum|mother|dad|father|parents)|' +
  '(?:little|small|tiny|wee|baby)\\s+(?:\\p{L}+\\s+)?(?:ones?|brothers?|sisters?|siblings?|twins?|friends?|partners?|neighbou?rs?|strangers?|guys?|man|men|woman|women|lad(?:y|ies)|fellas?|person|people)')
/** Gente sem idade provada no meio do caminho: "a nurse helps a patient and her brother", o irmão é do paciente. */
const OUTRA_PESSOA = re('patients?|guests?|visitors?|victims?|witness(?:es)?|villagers?|survivors?|runaways?|person|people|someone|somebody|players?|dancers?|singers?|skaters?|gymnasts?|swimmers?|athletes?|runners?|surfers?|hikers?|fans?|' +
  'friends?|strangers?|neighbou?rs?|partners?|brothers?|sisters?|siblings?|twins?|cousins?|famil(?:y|ies)|prince|princess|hero|heroine')
const CUIDA_DE_CRIANCA = re('mother|father|mom|mum|dad|grandmother|grandfather|grandma|grandpa|granny|granddad|grandad|stepmother|stepfather|parent|teacher|coach|instructor|professor|midwife|librarian|housekeeper|maid')
const ENTRE_POSSE_E_PARENTE = '(?:own|old|older|elder|eldest|big|best|closest|dear|dearest|estranged|long-lost|lost|former|new|business|longtime|retired|nosy|angry|grumpy|jealous|quiet|rich|poor|only|other|next-door)'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const onde = (ideia: string, papel: string): { ini: number; fim: number } | null => {
  const m = new RegExp(A + esc(papel).replace(/ /g, '\\s+') + Z, 'iu').exec(ideia)
  return m ? { ini: m.index, fim: m.index + m[0].length } : null
}
/** Algum nome próprio que a ideia não prende a um adulto ("Mia and her friend")? Só a cidade depois de "in" e o nome do próprio adulto não contam. */
function nomeSolto(trecho: string): boolean {
  const semLugar = trecho.replace(/(?<![\p{L}])in\s+(?:the\s+)?\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*/gu, ' ').replace(/^\s*(?:(?:named|called)\s+|,\s*)\p{Lu}[\p{L}'’-]*\s*,?/u, ' ')
  return /(?<![\p{L}])\p{Lu}[\p{L}'’-]+/u.test(semLugar)
}
/** O caminho entre o adulto provado e o parente não pode esconder outra pessoa, nem com o nome em minúscula ("talks to mia about her brother"): palavra solta
 *  logo depois de um verbo ou de uma preposição, sem artigo, é tratada como alguém que a régua não conhece. Na dúvida, não prova. */
const SEM_PROBLEMA = new Set(('a an the this that these those one two his her their its my our your some every each no all is are was were be been has have had it of in on at by up out off down back away home over under into onto inside outside through across ' +
  'behind beside near after before until during without from to for with about and or but then when while if because as so who which not never always again alone together late early once twice').split(' '))
const PEDE_ALGUEM = /^(?:to|with|about|for|from|by|near|at|than|like|of|and|or|but|because|when|while|if|that|before|after|saw|met|told|gave|found|lost|took|knew|heard|brought|taught|left|sent|caught|tell|ask|help|meet|see|call|visit|warn|find|save|teach|join|follow|love|hate|give|show|\p{L}+(?:s|ed|ing))$/iu
const LIGA_ORACAO = /^(?:and|or|but|that|who|when|while|then|because|if|before|after)$/iu
function escondeAlguem(meio: string): boolean {
  const ws = meio.replace(/(?<![\p{L}])in\s+(?:the\s+)?\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*/gu, ' ').replace(/^\s*(?:(?:named|called)\s+|,\s*)\p{Lu}[\p{L}'’-]*/u, ' ').match(/[\p{L}'’-]+/gu) ?? []
  return ws.some((w, i) => i > 0 && PEDE_ALGUEM.test(ws[i - 1]) && !/^(?:an?|the|his|her|my)$/iu.test(ws[i - 2] ?? '') && !SEM_PROBLEMA.has(w.toLowerCase()) && !/(?:ly|ing)$/iu.test(w) && !(LIGA_ORACAO.test(ws[i - 1]) && /s$/iu.test(w)))
    || /(?<![\p{L}])(?:him|her|them)(?=\s*(?:$|[,.;]|and|to|that|about|with))/iu.test(meio)
}
/** O papel é de parentesco ou parceria? */
export const papelDeParente2412 = (papel: string): boolean => {
  const n = papel.trim().split(/\s+/).pop() ?? ''
  return ADULTO_PELO_OUTRO_2412 && (new RegExp('^' + LIGADOS.source + '$', 'iu').test(n) || new RegExp('^' + SOLTOS.source + '$', 'iu').test(n))
}
/** O parente (ou o parceiro, o vizinho, o estranho) é adulto pelo OUTRO falante? `adulto` = o papel do outro, que a régua de sempre já provou adulto na ideia. */
export function adultoPeloOutro2412(ideia: string, papel: string, adulto: string): boolean {
  if (!papelDeParente2412(papel) || LEMBRA_MENOR.test(ideia)) return false
  const p = onde(ideia, papel), a = onde(ideia, adulto)
  if (!p || !a || (p.ini < a.fim && a.ini < p.fim)) return false
  const nucleo = papel.trim().split(/\s+/).pop() as string, antes = ideia.slice(0, p.fim - nucleo.length)
  const ligado = new RegExp('^' + LIGADOS.source + '$', 'iu').test(nucleo)
  // "the baker's sister": a posse colada no próprio adulto provado
  if (new RegExp(A + esc(adulto).replace(/ /g, '\\s+') + '[\'’]s?\\s+(?:' + ENTRE_POSSE_E_PARENTE + '\\s+){0,2}$', 'iu').test(antes)) return true
  if (/['’]s?\s+(?:[\p{L}-]+\s+){0,2}$/iu.test(antes)) return false // a posse é de outro ("his brother's friend")
  const posse = new RegExp(A + '(?:his|her|their)\\s+(?:' + ENTRE_POSSE_E_PARENTE + '\\s+){0,2}$', 'iu').exec(antes)
  if (posse) { // o dono da posse é o adulto provado: ele vem antes, e ninguém sem idade está no meio
    if (a.fim > posse.index) return false
    const meio = ideia.slice(a.fim, posse.index)
    // "X and her brother": só quando o X colado no "and" é o próprio adulto
    if (/(?<![\p{L}])(?:and|or)\s*$/iu.test(meio) && !/^\s*(?:(?:named|called)\s+\p{Lu}[\p{L}'’-]*\s*,?|,\s*\p{Lu}[\p{L}'’-]*\s*,)?\s*(?:in\s+(?:the\s+)?\p{Lu}[\p{L}'’ -]*)?\s*(?:and|or)\s*$/u.test(meio)) return false
    return !OUTRA_PESSOA.test(meio) && !nomeSolto(meio) && !escondeAlguem(meio)
  }
  if (ligado || /(?<![\p{L}])(?:my|your|our|its)\s+(?:[\p{L}-]+\s+){0,2}$/iu.test(antes)) return false
  if (p.ini > a.fim && escondeAlguem(ideia.slice(a.fim, p.ini))) return false
  if (/^friend$/iu.test(nucleo) && (p.ini < a.ini || CUIDA_DE_CRIANCA.test(adulto))) return false // "a mother and a friend": amigo de quem?
  // solto: ninguém mais com nome próprio na ideia pode ser o dono dele
  const semInicio = ideia.replace(/(^|[.!?]\s+)(?:The|A|An|Two|One|When|After|Before|While|At|In|On|How|Why|During|Every|Late|Years?|Make|Create|Tell|Show)(?=\s)/gu, '$1')
  return !nomeSolto(semInicio.slice(a.fim, p.ini > a.fim ? p.ini : undefined)) && !/^\s*\p{Lu}[\p{L}'’-]*\s+(?:and|with|meets?|asks?|tells?)\s/u.test(semInicio) && !/^\s+of\s/iu.test(ideia.slice(p.fim))
}
/** A fala que soa de criança ("Mom, look!", "my tooth fell out", "when I grow up"): com um parente provado pelo outro, o filme não sai falado. */
const FALA_DE_CRIANCA = new RegExp(A + '(?:mommy|mummy|daddy|(?:tooth|teeth)\\s+(?:just\\s+)?fell|fell\\s+out|my\\s+(?:first\\s+)?(?:tooth|teeth|toys?|teacher|homework|class|crayons?|babysitter|bedtime)|homework|bedtime|recess|when\\s+I(?:\\s+grow|[\'’]m)\\s+(?:up|big|older)|grown-?ups?)' + Z +
  '|(?:^|[.!?,:\\n]\\s*)(?:mom|mum|mama|dad|papa|grandma|grandpa|granny|teacher|miss)\\s*[,!?.]', 'imu')
export const soaDeCrianca2412 = (roteiro: string): boolean => FALA_DE_CRIANCA.test(roteiro)
