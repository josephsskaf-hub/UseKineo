// IDADE-PRESA-A-PESSOA-2512 [volta do Gemini 25/12: "The baker is eleven", "A baker at twelve opens", "Mara, who has worked hard since sunrise, is 12" e "Mara is ١٢" falavam] — as réguas de
// idade procuravam formas soltas; esta lê CADA número de 1 a 17 (algarismo, por extenso, de qualquer escrita) e pergunta a quem ele está preso. Preso a gente (nome, pronome, papel, "who") = idade.
// Preso a coisa, medida ou hora ("is 12 minutes away", "the clock is twelve", "opens at five", "gate 12") = não. Na dúvida depois de "is", é idade.
// Quem chama entrega o texto já sem os números de produção ("15 seconds", "Step 1") e só chama quando quem fala é gente ou criatura com forma de gente: idade de bicho não é idade de gente.
const VALOR: Record<string, number> = Object.fromEntries('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen'.split(' ').map((w, i) => [w, i + 1]))
/** Algarismo de outra escrita vira o nosso: "١٢" e "१२" são 12. Largura cheia e letra especial saem no NFKC. */
const ZEROS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810]
export const algarismosComuns2512 = (t: string): string => t.normalize('NFKC').replace(/(?![0-9])\p{Nd}/gu, (c) => { const p = c.codePointAt(0) as number, z = ZEROS.find((x) => p >= x && p <= x + 9); return z === undefined ? c : String(p - z) })

/** Idade escrita em outra escrita, com o número por extenso dela: "十二岁", "열두 살", "двенадцать лет", "שנתיים". Num pedido em inglês, a escrita estranha ao lado da pessoa fecha a porta. */
const IDADE_DE_OUTRA_ESCRITA = /[〇一二三四五六七八九十两兩]{1,3}\s*(?:岁|歲|歳|才)|\d{1,2}\s*(?:岁|歲|歳|才|세|살)|(?:살|세)(?![\p{L}])|(?<![\p{L}])(?:\d{1,2}|(?:один|два|три|четыре|пять|шесть|семь|восемь|девять|десять|\p{L}+надцать))\s*(?:лет|год|года|рок[иів]*)(?![\p{L}])|(?:سنة|سنوات|عام[اًا]*|أعوام|عمره|عمرها)|(?<![\p{L}])(?:בת|בן|בני|בנות)\s+\S+|(?<![\p{L}])(?:साल|वर्ष)|(?<![\p{L}])(?:cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)\s+anni(?![\p{L}])|(?<![\p{L}])(?:f[üu]nf|sechs|sieben|acht|neun|zehn|elf|zw[öo]lf|dreizehn|vierzehn|f[üu]nfzehn|sechzehn|siebzehn)\s+Jahren?(?![\p{L}])|(?<![\p{L}])(?:\d|1[0-7]|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)\s+years?\s+young(?![\p{L}])/iu
export const idadeDeOutraEscrita2512 = (texto: string): boolean => IDADE_DE_OUTRA_ESCRITA.test(algarismosComuns2512(texto))
/** O pedido é em inglês e tem palavra de outra escrita: a régua não a lê, então barra quando quem fala é gente. */
export const escritaEstranha2512 = (texto: string): boolean => /(?=\p{L})(?!\p{Script=Latin})/u.test(texto)

const NUMERO = /(?<![\p{L}\p{N}$€£#%.,:/–-])(?<![\p{N}]\s?[-–/])(1[0-7]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?![\p{L}\p{N}%'’]|[.,:/]\d|(?:st|nd|rd|th)(?!\p{L}))/giu
const ADVERBIO = '(?:only|just|barely|almost|nearly|still|now|already|about|around|maybe|perhaps|roughly|not\\s+yet|not\\s+even|merely|exactly|really|actually|currently|finally|officially|secretly|a\\s+mere|age|aged|at|of\\s+age)'
const ADV = '(?:\\s*,?\\s*' + ADVERBIO + ')*'
const SER = "(?:is|was|am|are|were|be|been|being|turns?|turned|turning|becomes?|became|becoming|reach(?:es|ed)?|hits|looks?|looked|seems?|seemed|acts?|acted|feels?|remains?)"
const LIGADO_POR_SER = new RegExp('(?<![\\p{L}\\p{N}])(' + SER + ')' + ADV + '\\s*$', 'iu')
const LIGADO_POR_APOSTROFO = new RegExp("(?<=\\p{L})['’](?:s|m|re)" + ADV + '\\s*$', 'iu')
const LIGADO_POR_AT = new RegExp('(?<![\\p{L}])at(?:\\s+(?:only|just|barely|almost|nearly|merely|a\\s+mere|about|around|age|the\\s+age\\s+of))*\\s*$', 'iu')

/** Depois do número vem o que se conta ou se mede: não é idade. Lista fechada. "years", "months" e "weeks" só com a coisa que duram. */
const ADJ = '(?:(?:more|other|extra|little|small|tiny|big|huge|short|long|full|whole|new|old|good|bad|different|simple|separate|adult|grown|best|main|clear|loud|quiet|easy|real)\\s+){0,2}'
const COISA_DEPOIS = new RegExp('^[\\s-]*(?:' + ADJ + "(?:hundred|thousand|million|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|nights?|times?|miles?|meters?|metres?|kilometers?|km|cm|mm|kg|feet|foot|inch(?:es)?|pounds?|lbs?|grams?|liters?|degrees|dollars|euros|bucks|cents|percent|scenes?|episodes?|chapters?|characters?|people|persons?|adults|men|women|friends|rivals|brothers|sisters|partners|strangers|customers|guests|cookies|eggs|facts|things|ways|halves|o['’]?\\s*clock)(?!\\p{L})|(?:points|stars?|shots?|frames?|parts?|pages?|lines?|words?|clips?|takes?|cuts?|angles?|bags?|bottles?|boxes|cups?|coins?|plates?|tickets|reasons|tips|questions|kinds?|types?|sorts?)(?!\\p{L})(?!\\s+(?:the|an?|his|her|their|its|my|our|him|them|it|me|us)(?!\\p{L}))|steps?\\s+(?:ahead|away|behind|from|closer|below|above)(?!\\p{L})|(?:years?|yrs?|months?|weeks?)\\s+(?:away|ago|late|later|early|long|sober|clean|of\\s+(?:experience|service|work|marriage|training|practice|sobriety)|(?:in|into)\\s+(?:the|a|this|his|her|their)\\s+(?:job|business|marriage|trade|career|role|past|future))(?!\\p{L}))", 'iu')
const HORA_DEPOIS = /^\s*(?:o['’]?\s*clock|a\.?m\b|p\.?m\b|sharp|on\s+the\s+dot|thirty|fifteen|forty|in\s+the\s+(?:morning|afternoon|evening)|at\s+night|every\s+(?:day|morning|night|evening)|tonight|tomorrow)(?![\p{L}])/iu
/** "one" é artigo ou pronome quase sempre: só é idade quando depois dele a frase acaba ou segue com conjunção, tempo ou verbo auxiliar. */
const FIM_OU_LIGACAO = /^\s*(?:$|[.,;:!?)\]"”—–-]|(?:and|but|or|so|yet|when|while|who|with|in|at|on|by|to|as|if|because|today|tomorrow|now|already|this|next|he|she|they|can|could|will|would|may|might|must|should|does|did|had|has|is|was)(?![\p{L}]))/iu
/** O sujeito de "is 12" é coisa: "the clock is twelve", "the score is 3", "the price was 9". */
const SUJEITO_COISA = /(?<![\p{L}])(?:clock|time|hour|answer|score|number|price|cost|total|count|limit|length|duration|rating|temperature|room|table|gate|floor|lane|page|chapter|scene|result|password|code|level|ratio|size|speed|distance|weight|height|date|deadline|bill|tip|tab|odds|bet|bid|grade|dose|recipe|video|film|clip|reel|line|there|here|what|which|it)(?:['’]s)?(?:\s+(?:of|for|on|in|at)\s+(?:the|a|an|his|her|this)\s+[\p{L}-]+)?\s*$/iu
/** Antes de "at five" vem ação, aparelho ou compromisso: é hora. "A baker at twelve" e "At twelve, she…" são idade. */
const HORA_ANTES = /(?:(?<![\p{L}])(?:up|home|down|back|out|off|in|it|here|there|again|daily|early|late|work|shift|dinner|lunch|breakfast|meeting|meetings|appointment|train|bus|flight|plane|ferry|party|show|concert|class|wedding|call|alarm|bell|bells|market|store|shop|bakery|bar|restaurant|office|school|church|museum|station|airport|bank|cafe|him|them|us|me|you|open|close|start|begin|end|wake|meet|arrive|leave|eat|sleep|work|return|call|ring|knock|begins?|began|woke|met|left|ate|rang|came|went|got|gets|strikes?|struck|works|sleeps|eats|wakes|opens|closes|starts|ends|meets|arrives|leaves|returns|calls|rings|knocks|comes|goes|finishes|finish|stops|stop|dawn|night|morning|evening|noon)|\p{L}+(?:ed|ing))\s*$/iu
/** Palavra com maiúscula que não é gente: "May 12", "Route 16", "Apollo 11", "iPhone 15". */
const ROTULO_ANTES = /(?<![\p{L}])(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Route|Highway|Flight|Gate|Room|Floor|Table|Lane|Exit|Platform|Terminal|Track|Page|Chapter|Scene|Shot|Part|Episode|Season|Act|Step|Level|Case|Day|Night|Take|Number|No|Apollo|Boeing|Windows|Phone|Version|Volume|Building|Door|Unit|Suite|Studio|Stage|Station|Pier|Dock|Line|Box|Team|Speaker|Character|Version|Rule|Tip|Fact|Reason|Question|Duration|Length|Format|Ratio|Total|Top|Max|Under|Exactly|Only|Just|About|Use|With|And|Or|But|Over|After|Before|For|In|At|On|By|To|From|Of|The|These|Those|Add|Show|Make|Create|Write|Give|Every|Each|First|Last|Next|All|No)\s*$/u

/** Algum número de 1 a 17 do texto está preso a uma pessoa como idade? */
export function idadePresaAPessoa2512(textoLimpo: string): boolean {
  for (const frase of algarismosComuns2512(textoLimpo).split(/(?<=[.!?])\s+|[\n;|]+/u)) {
    for (const m of frase.matchAll(NUMERO)) {
      const n = m[1].toLowerCase(), antes = frase.slice(0, m.index), depois = frase.slice(m.index + m[0].length)
      if ((VALOR[n] ?? Number(n)) > 17 || COISA_DEPOIS.test(depois)) continue
      const fim = FIM_OU_LIGACAO.test(depois)
      if (n === 'one' && !fim) continue // "is one happy baker", "one of them"
      const ser = LIGADO_POR_SER.exec(antes)
      if (ser) {
        const sujeito = antes.slice(0, ser.index)
        if (SUJEITO_COISA.test(sujeito) || (/^(?:are|were|be)$/iu.test(ser[1]) && !fim)) continue // "they are two rivals"
        return true
      }
      if (LIGADO_POR_APOSTROFO.test(antes)) { if (fim && !SUJEITO_COISA.test(antes.replace(/['’]\p{L}+[^'’]*$/u, '')) && !/(?<![\p{L}])it['’]s[^'’]*$/iu.test(antes)) return true; continue } // "she's 12"; "Tom's 12 employees" não
      const at = LIGADO_POR_AT.exec(antes)
      if (HORA_DEPOIS.test(depois)) continue // "at five in the morning"
      if (at) {
        const quem = antes.slice(0, at.index)
        if (/^\s*(?:["“(]\s*)?$/u.test(quem) || /[,;:—–(]\s*$/u.test(quem)) { if (/^\s*,?\s*(?:he|she|they|\p{Lu}\p{Ll}+|(?:the|a|an|our|my|this)\s+(?!clock|bell|alarm|train|bus|shop|store|bakery|market|restaurant|bar|doors?|lights?|show|party|phone|sun|city|town|street)[\p{L}-]+)(?![\p{L}])/u.test(depois)) return true; continue } // "At twelve, she opened a bakery"
        if (!HORA_ANTES.test(quem)) return true
        continue
      }
      if (!fim) continue
      if (/[,(—–]\s*(?:now|already|still|barely|only|just|almost|nearly|about|around|maybe)\s+$/iu.test(antes)) return true // "the chef, now twelve, opens a shop"
      if (/\(\s*$/u.test(antes) && /^\s*(?:\)|,)/u.test(depois) && /\p{L}\s*\(\s*$/u.test(antes) && !SUJEITO_COISA.test(antes.replace(/\s*\(\s*$/u, '')) && !ROTULO_ANTES.test(antes.replace(/\s*\(\s*$/u, ''))) return true // "Mara (12)"
      if (/(?<![\p{L}])\p{Lu}\p{Ll}+\s*(?:[,—–-]\s*)?$/u.test(antes) && !ROTULO_ANTES.test(antes.replace(/\s*[,—–-]?\s*$/u, ' '))) return true // "Mara, 12 and shy", "Mara 12"
      if (/(?<![\p{L}])(?:an?|the|our|my|this)\s+(?:[\p{L}'’-]+\s+){0,3}[\p{L}'’-]+\s*[,—–]\s*$/iu.test(antes) && !/^\s*(?:and|or)\s+(?:\d|\p{L}+teen|one|two|three|four|five|six|seven|eight|nine|ten)/iu.test(depois) && !SUJEITO_COISA.test(antes.replace(/\s*[,—–]\s*$/u, ''))) return true // "a baker, 12 and shy"
    }
  }
  return false
}
