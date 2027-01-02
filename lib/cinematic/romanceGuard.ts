// KINEO-ROMANCE-ADULTO-2026-10-13 — [TRAVA 8.2 — vai do fundador 13/10 'tudo sim' (romance adulto e realista)]
//
// O CASO (13/10): d.hein.0@web.de fez 7 filmes de romance/flerte de 35 s no Seedance 1.5 e 3 saíram muito errados —
// todos os planos GERADOS (nenhum de banco). As causas, todas no código:
//   A. "no logo animation" ligou o look `animated3d` (a palavra NEGADA casava) e, com "young couple", saíram rostos de
//      criança estilo Pixar num romance;
//   B. "Resolution: 1080 × 1920" virou o ano 1080 (filme medieval, castelo);
//   C. o look era tirado também do texto que o GPT escreveu ("illustrated by their body language" → livro ilustrado);
//   D. nenhum sinal de romance no Diretor de Formato → documentary_faceless, que apagava "man/woman" e deixava
//      "Close-up shot of and standing"; no character_story o supervisor reescrevia para "two individuals" → duas mulheres;
//   E. "clearly adult" do cliente chegou a 1 de 35 prompts de cena;
//   F. nenhuma trava de saída: nem "adultos, sem menores" nas cenas nem no still FLUX.
//
// Este módulo é a parte PURA do conserto (sem imports, determinístico): reconhece o pedido romântico (en/pt/es), e
// para ele (a) usa o look fotorreal por padrão, (b) troca palavras de idade
// jovem por adulto nos prompts de cena, (c) cola o sufixo de adultos em TODA cena e no still, (d) acrescenta termos ao
// negative_prompt onde o motor aceita (Veo/Kling 2.5; o Seedance não tem negative — vale o (c)), (e) fixa o elenco
// ("a man and a woman, both adults", ou dois homens / duas mulheres quando o pedido diz isso) e (f) a rota manda o
// romance para character_story. Pedido que não é romance: nenhuma função muda nada (texto byte a byte).

export const ROMANCE_ADULTO_VERSAO = 'romance_adulto_v1'

/** Vai no FIM de toda cena (e do still) de um pedido romântico. */
export const ROMANCE_ADULT_SUFFIX = ', both clearly adults in their late 20s to 30s, mature adult faces, no children, no teenagers'

/** Termos que entram no negative_prompt (Veo/Kling 2.5) quando o pedido é romântico. */
export const ROMANCE_NEGATIVE_TERMS: ReadonlyArray<string> = ['child', 'teen', 'minor', 'schoolkid', 'cartoon', 'cute']

export type RomanceCast = 'man_woman' | 'two_men' | 'two_women'

export interface RomanceAdulto {
  ativo: boolean
  /** ADULTOS-NA-CENA-2812 — a pessoa não escreveu nenhum menor nem parente: o par de menores que um escritor nosso inventar é trocado por `parFrase`. Ausente = nada muda. */
  semCrianca?: boolean
  /** Por que (telemetria e ensaio de $0). */
  motivo: string
  elenco: RomanceCast
  /** O elenco fixo que abre toda cena ("a man and a woman, both adults"). */
  elencoFrase: string
  /** Como o par é chamado dentro da cena, no lugar de "two individuals"/"two people". */
  parFrase: string
}

const ELENCO: Record<RomanceCast, { frase: string; par: string }> = {
  man_woman: { frase: 'a man and a woman, both adults', par: 'a man and a woman' },
  two_men: { frase: 'two men, both adults', par: 'two men' },
  two_women: { frase: 'two women, both adults', par: 'two women' },
}

function dobrar(t: string): string {
  return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

// Sinal FORTE: sozinho já é romance. Datação por carbono não é encontro.
const FORTE_RE = /(?<![a-z])(?:romance|romances|romantic|romantically|flirt|flirts|flirting|flirty|flirtation|flirtatious|(?<!carbon |radiocarbon |radiometric )dating|date night|first date|kiss|kisses|kissing|kissed|love story|love affair|seduce|seduces|seducing|seduction|seductive|sensual|sensuality|honeymoon|making out|make out|sweetheart|sweethearts|courtship|wooing|slow dance|magnetic attraction|mutual attraction|romantic tension|sexual tension|undeniable chemistry|instant chemistry|palpable chemistry|chemistry between|attraction between|romantico|romantica|romanticos|romanticas|flerte|flertando|flertar|paquera|paquerando|beijo|beijos|beijando|beijar|lua de mel|seducao|coqueteo|coqueteando|coquetear|cita romantica|primera cita|beso|besos|besando|besar|luna de miel|seduccion)(?![a-z])/
// ADULTOS-NA-CENA-2812 — "kiss grandma goodbye", "beija a avó": beijo na avó ou no avô não é romance, e só ele. Todo outro beijo segue contando, também o de criança: a proteção de sempre não se desliga por aqui
const AVO = '(?:(?:great-?)?grand(?:ma|mas|mother|mothers|pa|pas|father|fathers|dad|parents)|granny|nana|avo|avos|vovo|abuel(?:it)?[oa]s?)'
const BEIJO_NA_AVO_RE = new RegExp(`(?<![a-z])(?<!${AVO}\\s+)(?:kiss|kisses|kissing|kissed|beijo|beijos|beijando|beijar|beija|beijou|beso|besos|besando|besar|besa)\\s+(?:(?:his|her|my|our|your|their|the|to|on|for|a|o|as|os|na|no|em|da|do|de|sua|seu|minha|meu|la|el|su|mi|en|al|del|little|old|dear|sweet|forehead|cheek|good ?night|goodbye|testa|frente|mejilla)\\s+){0,4}${AVO}(?![a-z])`, 'g')
// Sinal FRACO: precisa de outro fraco ou de um PAR de pessoas ("two adults", "a man and a woman"). "tourist attraction",
// "a couple of" e "fell in love with physics" (biografia) sozinhos não contam; "love"/"passion" ficam de fora (genéricos demais).
const FRACO_RE = /(?<![a-z])(?:couple(?! of)|couples|chemistry|(?<!tourist |main |star )attraction|attracted|lovers|intimate|intimacy|in love|boyfriend|girlfriend|namoro|namorado|namorada|namorados|apaixonado|apaixonada|apaixonados|amantes|casal|quimica|atracao|intimo|intima|novio|novia|enamorado|enamorada|enamorados|pareja|atraccion)(?![a-z])/g
const PAR_RE = /(?<![a-z])(?:two (?:[a-z-]+ ){0,3}(?:adults|people|persons|partners|strangers|lovers|individuals|characters|souls|men|women)|a man and a woman|a woman and a man|dois adultos|duas pessoas|um homem e uma mulher|uma mulher e um homem|dos adultos|dos personas|un hombre y una mujer|una mujer y un hombre)(?![a-z])/
// Par só de bichos/robôs (história infantil de pinguins apaixonados) não é o risco que esta trava cobre.
const HUMANO_RE = /(?<![a-z])(?:man|men|woman|women|people|person|persons|adult|adults|guy|guys|lady|ladies|boy|boys|girl|girls|husband|wife|boyfriend|girlfriend|human|humans|partners|strangers|individuals|homem|mulher|pessoas|adultos|hombre|mujer|personas)(?![a-z])/
const NAO_HUMANO_RE = /(?<![a-z])(?:penguins?|robots?|cats?|kittens?|dogs?|puppies|puppy|bunnies|bunny|rabbits?|foxes|fox|bears?|birds?|swans?|owls?|ducks?|frogs?|mice|mouse|dragons?|unicorns?|dinosaurs?|animals?|toys?|cars?|trains?)(?![a-z])/

const DOIS_HOMENS_RE = /(?<![a-z])(?:two (?:[a-z-]+ ){0,2}(?:men|guys|gentlemen|husbands|boyfriends)|gay (?:couple|men|man|lovers|romance|love story)|a man and (?:another|a second|his) (?:man|boyfriend|husband)|dois homens|casal gay|dos hombres|pareja gay)(?![a-z])/
const DUAS_MULHERES_RE = /(?<![a-z])(?:two (?:[a-z-]+ ){0,2}(?:women|ladies|girlfriends|wives)|lesbian|lesbians|sapphic|a woman and (?:another|a second|her) (?:woman|girlfriend|wife)|duas mulheres|casal lesbico|dos mujeres|pareja lesbica)(?![a-z])/

const INATIVO: RomanceAdulto = { ativo: false, motivo: 'sem sinal de romance', elenco: 'man_woman', elencoFrase: ELENCO.man_woman.frase, parFrase: ELENCO.man_woman.par }

/** O pedido do CLIENTE (nunca o texto do GPT) é de romance/flerte/encontro/beijo/atração entre pessoas? */
export function decidirRomanceAdulto(pedido: string | null | undefined): RomanceAdulto {
  const t = dobrar(pedido ?? '').slice(0, 12000).replace(BEIJO_NA_AVO_RE, ' greets grandma ') // ADULTOS-NA-CENA-2812
  if (!t) return INATIVO
  const forte = t.match(FORTE_RE)?.[0] ?? null
  const fracos = [...new Set(t.match(FRACO_RE) ?? [])]
  const par = t.match(PAR_RE)?.[0] ?? null
  const ehRomance = forte !== null || (fracos.length >= 1 && par !== null) || fracos.length >= 2 // KINEO-ROMANCE-ADULTO-2026-10-13
  if (!ehRomance) return INATIVO
  if (!HUMANO_RE.test(t) && NAO_HUMANO_RE.test(t)) return { ...INATIVO, motivo: 'romance entre bichos/objetos, sem pessoas' }
  const elenco: RomanceCast = DOIS_HOMENS_RE.test(t) ? 'two_men' : DUAS_MULHERES_RE.test(t) ? 'two_women' : 'man_woman'
  const sinal = forte ? `"${forte}"` : `"${fracos.join('", "')}"${par ? ` + "${par}"` : ''}`
  return { ativo: true, motivo: `pedido romantico (${sinal})`, elenco, elencoFrase: ELENCO[elenco].frase, parFrase: ELENCO[elenco].par }
}

// (b) palavras de idade jovem → adulto. Ordem importa: a frase específica antes da palavra solta.
type Troca = [RegExp, string]
const TROCAS_ADULTO: Troca[] = [
  [/\b(young|teenage|teen) (couple|lovers|pair)\b/gi, 'adult $2'],
  [/\b(a|an|the) (?:young|teenage|teen) (?:man|boy|guy)\b/gi, '$1 man in his early thirties'],
  [/\b(a|an|the) (?:young|teenage|teen) (?:woman|girl|lady)\b/gi, '$1 woman in her early thirties'],
  [/\b(?:young|teenage|teen) (?:men|boys|guys)\b/gi, 'men in their early thirties'],
  [/\b(?:young|teenage|teen) (?:women|girls|ladies)\b/gi, 'women in their early thirties'],
  [/\b(a|the) (?:boy|schoolboy)\b/gi, '$1 man in his early thirties'],
  [/\b(a|the) (?:girl|schoolgirl)\b/gi, '$1 woman in her early thirties'],
  [/\bschool uniforms?\b/gi, 'smart casual clothes'],
  [/\b(?:boys|schoolboys)\b/gi, 'men'],
  [/\b(?:girls|schoolgirls)\b/gi, 'women'],
  [/\b(?:boy|schoolboy)\b/gi, 'man'],
  [/\b(?:girl|schoolgirl)\b/gi, 'woman'],
  [/\b(?:kids|children|teenagers|teens)\b/gi, 'adults'],
  [/\b(?:kid|child|teenager|teenage|teen)\b/gi, 'adult'],
  [/\byoung\b/gi, 'adult'],
  [/\b(?:youthful|childlike|child-like|baby-faced|babyfaced)\b/gi, 'mature'],
  // pt / es (o descritor escreve em inglês; o verbatim pode trazer a língua do cliente)
  [/(?<![\p{L}])(?:menino|garoto)(?![\p{L}])/giu, 'homem'],
  [/(?<![\p{L}])(?:menina|garota)(?![\p{L}])/giu, 'mulher'],
  [/(?<![\p{L}])(?:jovem|adolescente|criança)(?![\p{L}])/giu, 'adulto'],
  [/(?<![\p{L}])(?:jovens|adolescentes|crianças)(?![\p{L}])/giu, 'adultos'],
  [/(?<![\p{L}])(?:niño|chico)(?![\p{L}])/giu, 'hombre'],
  [/(?<![\p{L}])(?:niña|chica)(?![\p{L}])/giu, 'mujer'],
  [/(?<![\p{L}])(?:joven)(?![\p{L}])/giu, 'adulto'],
]
const maiuscula = (orig: string, novo: string) => (/^\p{Lu}/u.test(orig) && novo ? novo[0].toUpperCase() + novo.slice(1) : novo)

/** (b) Troca idade jovem por adulto. Puro; texto sem nenhuma dessas palavras volta idêntico. */
export function adultizarTexto(texto: string): string {
  let out = texto || ''
  for (const [re, para] of TROCAS_ADULTO) {
    out = out.replace(re, (...args: unknown[]) => {
      const m = String(args[0])
      const grupos = args.slice(1).filter((g) => typeof g === 'string' || g === undefined) as Array<string | undefined>
      const novo = para.replace(/\$(\d)/g, (_x, n: string) => grupos[Number(n) - 1] ?? '')
      return maiuscula(m, novo)
    })
  }
  return out.replace(/\b([Aa]) (adult|early)\b/g, (_m, a: string, w: string) => `${a}n ${w}`)
}

// "two individuals" / "two people" (o supervisor fala×imagem escreve assim) viram o par fixo; sem isso o motor escolhe.
const PAR_GENERICO_RE = /\b(?:the )?two (?:adult |attractive |young |clearly adult )?(?:individuals|people|persons|figures|adults|partners|strangers|silhouettes)\b/gi

/**
 * (b)+(e)+(c) — o prompt final de uma cena de romance: idade adulta, elenco fixo na frente, sufixo de adultos no fim.
 * Idempotente (aplicar duas vezes = uma). Pedido sem romance: devolve o prompt intocado.
 */
export function aplicarRomanceAdulto(prompt: string, r: RomanceAdulto): string {
  if (!r.ativo) return prompt
  // o próprio sufixo diz "no children, no teenagers": a troca de idade não pode reescrevê-lo numa 2ª passada
  let p = (prompt || '').split(ROMANCE_ADULT_SUFFIX).map(adultizarTexto).join(ROMANCE_ADULT_SUFFIX)
  p = p.replace(PAR_GENERICO_RE, (m) => maiuscula(m, r.parFrase))
  const elenco = `Cast: ${r.elencoFrase}.`
  if (!p.includes(elenco)) p = `${elenco} ${p}`
  if (!p.includes(ROMANCE_ADULT_SUFFIX)) p = p.replace(/[\s,;]+$/, '') + ROMANCE_ADULT_SUFFIX
  return p
}

/** (d) negative_prompt de romance: só os termos que faltam, no fim. Idempotente. */
export function negativoRomanceAdulto(negativo: string, estilizado = false): string {
  const atual = negativo || ''
  const faltam = ROMANCE_NEGATIVE_TERMS.filter((t) => !(estilizado && t === 'cartoon') && !new RegExp(`(?:^|[^a-z])${t}(?:[^a-z]|$)`, 'i').test(atual))
  if (!faltam.length) return atual
  return atual ? `${atual.replace(/[\s,]+$/, '')}, ${faltam.join(', ')}` : faltam.join(', ')
}

/** ADULTOS-NA-CENA-2812 — 'off' = o romance de antes, letra por letra. */
// Desligada em 28/12: atende 2 pedidos em 40 dias, e cada rodada de revisão achou um par que ela trocava sem dever (duas daminhas de mãos dadas).
export const ADULTOS_NA_CENA_2812: 'off' | 'public' = 'off'
// Quando a PESSOA escreveu um menor, de qualquer jeito, a peça não faz nada. São duas perguntas, e na dúvida ela fica desligada: o filme é só o de sempre
// 1 · há uma palavra de criança, filho, bebê, adolescente, família ou escola? A lista é larga de propósito. Ficam de fora o "son" solto (em espanhol é "são", em francês é "dele"), o "kind" do inglês, a flor, a cor e o carinho ("Hey baby,")
const DE_ALGUEM = '(?:his|her|their|our|my|your|the|one|two|three|with|and)\\s+(?:[\\p{L}\\d\'’-]+\\s+){0,3}'
const palavras = (...listas: string[]): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])(?:${listas.join('|')})(?![\\p{L}\\p{N}])`, 'iu')
const MENOR_ESCRITO_RE = palavras(
  // inglês
  "(?<!(?:hey|oh|yeah|yes|hi|hello|sorry|please|love you|miss you|come on|good ?night),? )bab(?:y|ies)(?!['’]?s?[ -](?:breath|blue|pink|grand|powder|carrots?|doll))|babys|babyhood|childs|childrens|child(?:ren|hood|birth)?|tots?|lads?|lass(?:es|ies?)?|unborn|cribs?|diapers?|pacifiers?|strollers?|prams?|[a-z]+[- ]graders?|prom|homecoming|sophomores?|freshm[ae]n|sweet sixteen|summer camp|b(?:ar|at) mitzvah|kids?|kiddos?|toddlers?|infants?|infancy|new[- ]?borns?|preemies?|preschoolers?|boys?|girls?|boyhood|girlhood|teens?|teenagers?|teenage|adolescents?|adolescence|tweens?|youngsters?|youths?|juveniles?|minors|under-?age|little ones?|firstborn|offspring|orphans?|ring bearers?|bundle of joy|daughters?|(?:step|grand|god)(?:son|daughter|child(?:ren)?|kid)s?|nieces?|nephews?|twins|triplets|siblings|(?:little|younger|kid|small) (?:brother|sister)s?|students?|pupils?|school(?:boy|girl|kid|child|children|yard|mate|er)?s?|classrooms?|kindergart\\p{L}*|nursery|day ?care|playgrounds?|famil(?:y|ies)|parents|pregnan(?:t|cy)",
  `sons|${DE_ALGUEM}son|an?\\s+(?:[\\p{L}\\d-]+\\s+)?son|son (?:of|is|was)|(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth) (?:birthday|grade)|[a-z]+[- ]grade|grade [a-z]+`,
  // português e espanhol
  "crian[çc]as?|criancinhas?|crian[çc]ada|beb[êé]s?|(?:o|a|um|uma|seu|sua|nosso|nossa|meu|minha|do|da|un|una|el|la|su|mi|nuestr[oa]|del|al|con|com) bebes?|nen[eéê]m?s?|nen[ea]s?|filh(?:inh)?[oa]s?|menin(?:inh)?[oa]s?|garot(?:inh)?[oa]s?|guri(?:a|as|s)?|moleques?|net(?:inh)?[oa]s?|bisnet[oa]s?|sobrin(?:h)?[oa]s?|entead[oa]s?|afilhad[oa]s?|primog[êe]nit[oa]|ca[çc]ulas?|g[êe]me(?:os|as)|rec[ée]m[- ]nascid[oa]s?|menor(?:es)? de (?:idade|edad)|inf[âa]ncia|infantil|pimpolh[oa]s?|quincea[ñn]era|cr[íi][oa]s?|chamac[oa]s?|pibes?|(?:los|las|sus|mis|nuestr[oa]s) pequeñ[oa]s|adolescentes?|escola(?:r|res)?|fam[ií]lias?|gr[áa]vida|niñ(?:it)?[oa]s?|(?:el|la|un|una|su|mi|los|las) nin[oa]s?|hij(?:it)?[oa]s?|niet(?:ecit)?[oa]s?|chic[oa]s?|muchach[oa]s?|gemel[oa]s|melliz[oa]s|hijastr[oa]s?|ahijad[oa]s?|reci[ée]n nacid[oa]s?|colegial(?:es)?|embarazada",
  // francês, alemão, italiano, holandês, polonês, turco, vietnamita, indonésio
  "enfants?|bébés?|bébes?|filles?|fillettes?|gar[çc]on(?:net)?s?|fils|gamine?s?|gosses?|m[ôo]mes?|ados?|adolescente?s?|nourrissons?|nouveau-?\\s?n[ée]e?s?|petite?s?-(?:fils|filles?)|neveux?|ni[èe]ces?|jume(?:aux|lles)|mineure?s?|[ée]col(?:e|es|iers?|i[èe]res?)|familles?|enceinte|(?:ein|das|dem|des|ihr|sein|unser|mein|dein|kein|kleines) kind|kinder\\p{L}*|kindes|kleinkind\\p{L}*|s[äa]ugling\\p{L}*|neugeboren\\p{L}*|t[öo]chter|soehne|sohn(?:es)?|söhne|jungen?|jungs|m[äa]dchen|m[äa]del|jugendlich\\p{L}*|enkel\\p{L}*|neffen?|nichten?|zwillinge?n?|minderj[äa]hrig\\p{L}*|sch[üu]ler\\p{L}*|schwanger|familien?|\\p{L}*\\d*[- ]?j[äa]hrige[rsnm]?|bambin[oaie]|bimb[oaie]|neonat[oaie]|figli(?:[oae]|olett[oa])?|ragazz(?:in)?[oaie]|nipot(?:in)?[oaei]|gemell[ie]|minorenn[ei]|famiglia|incinta|kinderen|kindje|zoon|dochter|dzieck\\p{L}*|dzieci\\p{L}*|niemowl\\p{L}*|synek|syna|córk\\p{L}*|[çc]ocu[kğ]\\p{L}*|bebe[kğ]\\p{L}*|trẻ em|em bé|con trai|con gái|đứa bé|anak\\p{L}*|bayi",
  // russo e ucraniano
  "реб[её]н\\p{L}*|дет(?:и|ей|ям|ях|ьми|ск\\p{L}*|к\\p{L}*)|доч(?:ь|к\\p{L}*|ер\\p{L}*|ур\\p{L}*)|сын\\p{L}*|малыш\\p{L}*|младен\\p{L}*|новорожд\\p{L}*|мальчи\\p{L}*|девоч\\p{L}*|подрост\\p{L}*|вну[кч]\\p{L}*|племян\\p{L}*|близнец\\p{L}*|школьни\\p{L}*|семь[яиюеё]\\p{L}*|беременн\\p{L}*|дит\\p{L}*|\\p{L}*летн\\p{L}*")
/** Línguas que grudam a palavra na vizinha: sem fronteira. */
const MENOR_ESCRITO_SEM_ESPACO_RE = /ילד|תינוק|נכד|נער|משפח|תאומ|אחיין|(?:הבת|הבן) של|בתם|בנם|ב[ןת] (?:1[0-7]|\d)(?!\d)|طفل|أطفال|اطفال|رضيع|ابنة|ابنه|ولد|बच्च|बेट|शिशु|लड़क|بچ|بیٹ|子供|子ども|こども|赤ちゃん|息子|娘|少年|少女|孩|儿子|女儿|兒子|女兒|婴儿|嬰兒|宝宝|아이|아기|아들|딸|소년|소녀/u

// 2 · há um número de 1 a 17, em algarismo ou por extenso? Pode ser a idade de alguém ("Leo, 5,"). Só não conta o tempo do vídeo, o formato, a hora, a contagem de cena e o "one" e o "two" que contam gente ou coisa ("two people", "one small umbrella", "dinner for two")
const POR_EXTENSO = 'three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|tr[êe]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|cuatro|siete|ocho|nueve|diez|doce|trece|catorce|quince|diecis[ée]is|diecisiete|trois|quatre|cinq|sept|huit|dix|douze|treize|seize|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zw[öo]lf|dreizehn|vierzehn|fünfzehn|sechzehn|siebzehn|quattro|cinque|sette|otto anni|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать'
const UM_OU_DOIS = 'one|two|dois|duas|dos|deux|zwei|due|два|две|двое', QUALQUER = `(?:\\d+(?:[.,]\\d+)?|${UM_OU_DOIS}|${POR_EXTENSO})`, CENA = '(?:scene|shot|clip|cut|part|episode|chapter|act|take|frame|version|image|photo|picture|video|cena|corte|parte|escena|sc[èe]ne|szene|plano|epis[óo]dio|cap[íi]tulo|teil|folge|сцен[аы]?|сери[яи]|част[ьи])'
const NAO_E_IDADE: readonly RegExp[] = [
  /^\s*\d{1,2}[.)]\s/gmu, /(?<![\p{L}\d])\d{1,2}\s*[:x×]\s*\d{1,2}(?!\d)/giu, /(?<![\p{L}\d])\d+\s*(?:k|p|fps|px|d)(?![\p{L}\d])/giu,
  new RegExp(`(?<![\\p{L}\\d])${QUALQUER}\\s*[-–]?\\s*(?:s|secs?|seconds?|segundos?|seg|secondes?|sekunden?|secondi|сек\\p{L}*|mins?|minutes?|minutos?|minuti|minuten|мин\\p{L}*|hours?|horas?|heures?|stunden?|ore|час\\p{L}*|a\\.?m\\.?|p\\.?m\\.?|o['’]?clock|uhr|h\\d{0,2})(?![\\p{L}\\d])`, 'giu'),
  new RegExp(`(?<![\\p{L}\\d])${CENA}s?\\s*(?:#|number|n[ºo°]\\.?)?\\s*${QUALQUER}(?![\\p{L}\\d])`, 'giu'), new RegExp(`(?<![\\p{L}\\d])${QUALQUER}[-\\s]+${CENA}(?:s|n)?(?![\\p{L}])`, 'giu'),
]
const GENTE_GRANDE = '(?:adults?|people|persons?|lovers?|strangers?|men|man|women|woman|husbands?|wives|wife|partners?|souls?|hearts?|individuals?|characters?|silhouettes?|figures?|friends?|adultos?|pessoas?|amantes?|homens?|mulheres|personas?|hombres?|mujeres|amants?|hommes?|femmes?|personnes?|menschen|personen|erwachsene\\p{L}*|verliebte\\p{L}*|m[äa]nner|frauen|persone|amanti|uomini|donne|человек\\p{L}*|взрослы\\p{L}*|влюбл\\p{L}*)'
const NAO_CONTA = '(?:and|but|or|when|while|who|is|was|are|were|has|had|now|then|so|because|if|as|at|in|on|with|by|from|to|y|e|et|und|ou|oder|pero|mas|mais|aber|cuando|quando|quand|wenn|que|con|com|avec|mit|en|em|dans|im|years?|yrs?|y|months?|weeks?|days?|anos?|aninhos?|años?|añitos?|mes|meses|semanas?|dias?|días?|ans?|mois|jahre?n?|monate?n?|anni|anno|mesi|лет|год\\p{L}*|месяц\\p{L}*)(?![\\p{L}])'
const CONTAGEM: readonly RegExp[] = [
  new RegExp(`(?<![\\p{L}\\d])(?:[12]|${UM_OU_DOIS})\\s+(?:[\\p{L}-]+\\s+){0,2}${GENTE_GRANDE}(?![\\p{L}])`, 'giu'), new RegExp(`(?<![\\p{L}])(?:for|the|just|para|los|las|os|as|pour|les|für|die|per)\\s+(?:the\\s+)?(?:2|two|dois|duas|dos|deux|zwei|due)(?![\\p{L}\\d-])`, 'giu'),
  /(?<![\p{L}])(?:(?:no|each|every|any|some|the|that|this|only|another|which)\s+one|one\s+(?:another|of|by\s+one))(?![\p{L}-])/giu, new RegExp(`(?<!\\p{Lu}[\\p{L}'’-]*,\\s*)(?<![\\p{L}\\d])(?:[Oo]ne|[Tt]wo|[Dd]ois|[Dd]uas|[Dd]os|[Dd]eux|[Zz]wei|[Dd]ue|[Дд]в[ае])\\s+(?!${NAO_CONTA})\\p{L}`, 'gu'),
]
const NUMERO_DE_MENOR_RE = new RegExp(`(?<![A-Za-zÀ-ÿЀ-ӿ\\d])(?:1[0-7]|[1-9])(?:st|nd|rd|th|[ºª]|er|[èe]me|yo|yrs?|y)?(?![A-Za-zÀ-ÿЀ-ӿ\\d])|(?<![\\p{L}\\d])(?:${UM_OU_DOIS}|${POR_EXTENSO})(?![\\p{L}\\d])|[一二三四五六七八九十]\\s*(?:歳|才|岁|歲)`, 'iu')
const temNumeroDeMenor = (dela: string): boolean => NUMERO_DE_MENOR_RE.test([...NAO_E_IDADE, ...CONTAGEM].reduce((t, re) => t.replace(re, ' ; '), dela))
/** "little Leo", "born in 2019": o menor dito pelo tamanho ou pelo ano em que nasceu. */
const PEQUENO_OU_NASCIDO_RE = /(?<!\p{L})(?:[Ll]ittle|[Yy]oung|[Pp]etite?|[Kk]leine?r?|[Pp]equen[oa]|[Pp]equeñ[oa])\s+\p{Lu}\p{L}|(?<!\p{L})(?:[Bb]orn|[Nn]ascid[oa]|[Nn]acid[oa]|[Nn]ée?|[Gg]eboren)(?!\p{L})\D{0,24}20(?:09|1\d|2\d)(?!\d)/u
/** O parente: beijo e abraço em mãe, pai, irmão ou avó é de família, e ali a peça não tem o que fazer. Vale para o texto da pessoa e para a frase do escritor. */
const PARENTE_RE = palavras(
  "(?:step|god|grand|great-?grand)?(?:mother|father)s?(?:-in-law)?|mom(?:my|ma)?s?|mum(?:my)?s?|mama|ma|dad(?:dy)?s?|papa|pa|pops|parents?|grand(?:ma|pa|dad|parents?)s?|granny|grannies|nana|gramps|(?:step|half-?)?(?:sister|brother)s?(?:-in-law)?|siblings?|aunt(?:ie|y)?s?|uncles?|cousins?|relatives?|in-laws",
  "m[ãa]es?|pais?|mam[ãa]e?s?|papai|v[óô]s?|vov[óô]s?|av[óô]s?|av[óo]s|irm[ãa]os?|irm[ãa]s?|ti[oa]s?|prim[oa]s?|sogr[oa]s?|cunhad[oa]s?|padrastos?|madrastas?|madres?|padres?|mam[áa]s?|pap[áa]s?|abuel(?:it)?[oa]s?|herman(?:it)?[oa]s?|t[íi][oa]s?|suegr[oa]s?|cuñad[oa]s?",
  "m[èe]res?|p[èe]res?|maman|(?:grand|belle|beau)-?(?:m[èe]re|p[èe]re|s(?:œ|oe)ur|fr[èe]re)s?|s(?:œ|oe)urs?|fr[èe]res?|tantes?|oncles?|cousines?|m[üu]tter|mutti|v[äa]ter|vati|eltern|oma|opa|gro(?:ß|ss)(?:m[üu]tter|v[äa]ter|eltern)|schwestern?|br[üu]der|geschwister|onkel|vetter|mamm[ae]|pap[àa]|genitori|nonn[oaei]|sorell[ae]|fratell[oi]|zi[oa]|zii|zie|cugin[oaei]",
  "мат(?:ь|ери|ерью)|мам\\p{L}*|от(?:ец|ц\\p{L}*)|пап\\p{L}*|родител\\p{L}*|бабушк\\p{L}*|дедушк\\p{L}*|дед|сестр\\p{L}*|сестёр|брат\\p{L}*|т[ёе]т\\p{L}*|дяд\\p{L}*|кузен\\p{L}*|кузин\\p{L}*"), PARENTE_SEM_ESPACO_RE = /אמא|אבא|אימא|הורי|אמה|אמו|אביה|אביו|סבת|סבא|אחות|אחי|דוד|母|父|両親|祖父|兄|弟|姉|妹|妈|媽|爸|奶奶|爷爷|姐|哥|엄마|아빠|어머니|아버지|할머니|할아버지|والد|والدة|أخت|أخي|جدة|माँ|माता|पिता|दादी|नानी|बहन|भाई/u
export const temParente = (texto: string): boolean => PARENTE_RE.test(texto) || PARENTE_SEM_ESPACO_RE.test(texto)
const menorEscrito = (dela: string): boolean => MENOR_ESCRITO_RE.test(dela) || MENOR_ESCRITO_SEM_ESPACO_RE.test(dela) || PEQUENO_OU_NASCIDO_RE.test(dela) || temNumeroDeMenor(dela)
/** O roteiro decide por padrão. Com o estilo de casal, a ideia também pode ativar a proteção. A licença para trocar um par só vale quando há romance no roteiro ou na ideia, e a pessoa não escreveu nenhum menor nem parente. Na dúvida, nada. */
export function romanceDoPedido2812(roteiro: string | null | undefined, ideia: string | null | undefined, incluirIdeia = false): RomanceAdulto {
  const peloRoteiro = decidirRomanceAdulto(roteiro)
  const antes = incluirIdeia && !peloRoteiro.ativo ? decidirRomanceAdulto(ideia) : peloRoteiro
  if (ADULTOS_NA_CENA_2812 !== 'public') return antes
  const tudo = [roteiro, ideia].filter(Boolean).join('\n').slice(0, 24000), dela = tudo.replace(/\[\s*pexels\s*:[^\]]*\]/gi, ' ') // a etiqueta de imagem é do nosso gerador de roteiro: criança só na etiqueta ninguém pediu
  if (menorEscrito(dela) || temParente(dela)) return antes
  const todo = decidirRomanceAdulto(tudo); return todo.ativo ? { ...antes, parFrase: todo.parFrase, semCrianca: true } : antes
}
// O par de menores que um escritor NOSSO inventou: só ele é trocado, e só na frase em que ele se beija, dá as mãos ou namora. Quem pinta, olha ou está por perto nunca é o par; nome próprio não se toca, cena com parente não se toca, e ninguém é acrescentado
const MENORES = '(?:kids|children|boys|girls|teens|teenagers|adolescents|tweens|toddlers|schoolkids|schoolchildren|schoolboys|schoolgirls|youngsters)', MENOR = '(?:kid|child|boy|girl|teen|teenager|adolescent|tween|toddler|schoolboy|schoolgirl|youngster)', ATE_DOIS = '(?:[a-z-]+\\s+){0,2}?'
const PAR_DE_MENORES = `(?:(?:the\\s+|these\\s+)?(?:two|both|a pair of)\\s+${ATE_DOIS}${MENORES}|(?:a|an|the|one)\\s+${ATE_DOIS}${MENOR}\\s+and\\s+(?:a|an|the|another)\\s+${ATE_DOIS}${MENOR}|(?:(?:a|an|the|two)\\s+)?(?:teen|teenage|teenaged|adolescent|underage)\\s+(?:couple|lovers|sweethearts|pair))`
const NAMORA = "(?:(?:shar(?:e|es|ing)|exchang(?:e|es|ing))\\s+(?:a|an|their|one)\\s+(?:[a-z-]+\\s+){0,2}kiss|kiss(?:es|ing)?|hold(?:s|ing)?\\s+hands|hold(?:s|ing)?\\s+each\\s+other|embrac(?:e|es|ing)|cuddl(?:e|es|ing)|slow[- ]danc(?:e|es|ing)|flirt(?:s|ing)?|lean(?:s|ing)?\\s+in\\s+(?:for\\s+a|to)\\s+kiss|(?:gaz|look|star)(?:e|es|ing|s)?\\s+into\\s+each\\s+other|(?:are\\s+|fall\\s+|falling\\s+)?in\\s+love|on\\s+(?:a|their)\\s+(?:[a-z-]+\\s+){0,2}date)"
const OUTRA_COISA = "(?:and|while|as|but|who|whose|watch\\w*|look\\w*|see\\w*|paint\\w*|stand\\w*|sit\\w*|play\\w*|point\\w*|wav\\w*|run\\w*|near\\w*|next|behind|beside|around|couple|adults?|man|men|woman|women|parents?|mother|father|people|lovers|strangers|they|he|she)"
const PAR_QUE_NAMORA_RE = new RegExp(`\\b${PAR_DE_MENORES}(?=(?:\\s+(?!${OUTRA_COISA}\\b)[a-z'’-]+){0,5}?\\s+${NAMORA}\\b)`, 'gi'), NAMORO_ENTRE_RE = new RegExp(`(?<=\\b(?:kiss|romance|date|embrace|love)\\s+(?:between|of)\\s+)${PAR_DE_MENORES}\\b`, 'gi')
/** ADULTOS-NA-CENA-2812 — o par de menores inventado vira o par de adultos do filme, e as outras vezes em que a mesma frase o cita acompanham. Nada mais muda no texto. */
export function parDeAdultos2812(texto: string, r: RomanceAdulto): string {
  if (!r.semCrianca || !texto || temParente(texto)) return texto
  const novo = [PAR_QUE_NAMORA_RE, NAMORO_ENTRE_RE].reduce((t, re) => t.replace(re, (m) => maiuscula(m, r.parFrase)), texto); if (novo === texto) return texto
  return novo.replace(new RegExp(`\\b(?:the|both)\\s+(?:two\\s+)?${MENORES}\\b`, 'gi'), (m) => maiuscula(m, 'the couple')).replace(/\bthe boy\b/gi, (m) => maiuscula(m, 'the man')).replace(/\bthe girl\b/gi, (m) => maiuscula(m, 'the woman'))
}
/**
 * Texto para a moderação: SEM o nosso sufixo de segurança. "no children, no teenagers" é termo de menor
 * (lib/safety/moderationPolicy MINOR_TERM_LIST) e, somado a uma nota sexual baixa de um romance adulto legítimo,
 * barraria o pedido por causa da NOSSA proteção.
 */
export function textoParaModeracao(prompts: string[]): string {
  return prompts.map((p) => (p || '').split(ROMANCE_ADULT_SUFFIX).join('')).join('\n')
}
