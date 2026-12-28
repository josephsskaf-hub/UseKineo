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
// para ele (a) força o look fotorreal (a rota usa forcePhotorealAnchor de sceneStyle), (b) troca palavras de idade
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
  /** ADULTOS-NA-CENA-2812 — ninguém pediu criança: a que um escritor nosso inventar não entra. Ausente = as regras de antes, letra por letra. */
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
// ADULTOS-NA-CENA-2812 — "kiss grandma goodbye", "the mother kisses her baby", "beija a avó": beijo de família (ou de bicho) não é romance. Sai do texto antes de procurar o sinal
const PARENTE = '(?:great-?)?(?:grandma|grandmother|granny|nana|grandpa|grandfather|granddad|grandparents|grandson|granddaughter|grandkids|grandchildren|mom|mommy|mum|mummy|mama|mother|dad|daddy|papa|father|parents|son|sons|daughter|daughters|baby|babies|newborn|toddler|child|children|kid|kids|sister|sisters|brother|brothers|aunt|auntie|uncle|niece|nephew|cousin|dog|dogs|puppy|cat|kitten|horse|avo|vovo|vo|mae|pai|filho|filha|filhos|bebe|neto|neta|irmao|irma|tia|tio|cachorro|gato|abuela|abuelo|madre|padre|hijo|hija|hijos|nieto|nieta|hermano|hermana|perro)'
const BEIJO = '(?:kiss|kisses|kissing|kissed|beijo|beijos|beijando|beijar|beija|beijou|beso|besos|besando|besar|besa)', DE_QUEM = '(?:(?:his|her|my|our|your|their|its|the|a|an|to|on|from|of|o|os|as|na|no|em|da|do|de|sua|seu|minha|meu|el|la|los|las|su|mi|en|al|little|old|dear|sweet|sleeping|own|forehead|cheek|head|good ?night|goodbye|testa|bochecha|frente|mejilla)\\s+){0,5}'
const BEIJO_DE_FAMILIA_RE = new RegExp(`(?<![a-z])(?:${BEIJO}\\s+${DE_QUEM}${PARENTE}|${PARENTE}\\s+(?:(?:gently|softly|quickly|who|e|y|and)\\s+){0,2}${BEIJO})(?![a-z])`, 'g')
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
  const t = dobrar(pedido ?? '').slice(0, 12000).replace(BEIJO_DE_FAMILIA_RE, ' greets family ') // ADULTOS-NA-CENA-2812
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
// ADULTOS-NA-CENA-2812 — a idade escrita vem antes de tudo: "a seven-year-old girl" não pode virar "a seven-year-old woman". Dezoito ou mais fica. Bebê e criança pequena também contam, e o carrinho e o berço saem com eles
const MENOS_DE_18 = '(?<!\\d)(?<!(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)[-\\s])(?:1[0-7]|[1-9]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)', ANOS = `${MENOS_DE_18}(?:\\s*[-–]\\s*|\\s+)(?:years?|yrs?|months?)(?:\\s*[-–]\\s*|\\s+)olds?`
/** O que pode ter dez anos sem ser gente: a garrafa, a casa, o cachorro. */
const COISA_COM_IDADE = '(?!\\s+(?:\\w+\\s+)?(?:wine|whisk(?:e?y)|rum|cheese|bottle|vintage|car|truck|van|bike|bicycle|motorcycle|scooter|boat|ship|train|house|home|cottage|building|bridge|church|castle|tree|oak|vine|plant|garden|photo|photograph|picture|painting|letter|book|diary|album|ring|watch|clock|guitar|piano|violin|record|song|restaurant|bar|café|cafe|shop|tradition|company|business|friendship|relationship|marriage|promise|dog|cat|horse|pony|puppy|kitten|bird|parrot|dress|coat|jacket|sweater|scarf|hat|table|chair|sofa|bench|lamp|phone|camera|radio)s?\\b)'
const TROCAS_DE_IDADE: Troca[] = [
  // o carrinho e o berço trazem o bebê com eles, mesmo sem a palavra
  [/\s+(?:in|inside|from|on) (?:a|an|the|his|her|their) (?:\w+ )?(?:stroller|pram|pushchair|crib|cradle|bassinet|playpen|high ?chair|baby carriage|baby carrier)\b/gi, ''],
  [/\bpushes (?:a|an|the|his|her|their) (?:\w+ )?(?:stroller|pram|pushchair|baby carriage)\b/gi, 'walks'], [/\bpushing (?:a|an|the|his|her|their) (?:\w+ )?(?:stroller|pram|pushchair|baby carriage)\b/gi, 'walking'], [/\bpush (?:a|an|the|his|her|their) (?:\w+ )?(?:stroller|pram|pushchair|baby carriage)\b/gi, 'walk'],
  [/\bbaby bump\b/gi, 'belly'], [/\bbaby shower\b/gi, 'party'], [/\bbaby (?:stroller|carriage|carrier|crib|cot)s?\b/gi, 'bench'], [/\b(?:strollers?|prams?|pushchairs?|playpens?|bassinets?)\b/gi, 'bench'],
  // "a boy, about eight," e "young lovers, barely fifteen,": a idade sem "years old"
  [new RegExp(`\\b((?:boy|girl|child|kid|toddler|teen|teenager|student|lover|man|woman|one)s?|children|couple|people|men|women),\\s*(?:(?:barely|about|around|maybe|perhaps|only|just|nearly|almost|aged?)\\s+)?${MENOS_DE_18}\\s*(?=,)`, 'gi'), '$1'],
  [/\b(?:high[- ]school|middle[- ]school|teen|teenage|childhood) (sweethearts?|lovers?|couple)\b/gi, 'longtime $1'], [/\b(?:high|middle|elementary|primary)[- ]school(?:ers| students| kids| children)\b/gi, 'adults'], [/\b(?:high|middle|elementary|primary)[- ]school(?:er| student| kid| child)\b/gi, 'adult'],
  [/\bschool[- ](?:girl)s\b/gi, 'women'], [/\bschool[- ]girl\b/gi, 'woman in her early thirties'], [/\bschool[- ]boys\b/gi, 'men'], [/\bschool[- ]boy\b/gi, 'man in his early thirties'],
  [/\bunder-?age\b/gi, 'adult'], [/\b(?:little ones|youths|lads and lasses|pupils|kindergart[ne]+rs)\b/gi, 'adults'], [/\b(?:kindergart[ne]+r|lad|lass)\b/gi, 'adult'],
  [new RegExp(`\\b${ANOS}s\\b`, 'gi'), 'adults'],
  [new RegExp(`\\b(a|an|the)\\s+(?:(?:little|small|young|tiny)\\s+)?${ANOS}\\s+(?:\\w+\\s+)?(?:boy|schoolboy|son)\\b`, 'gi'), '$1 man in his early thirties'],
  [new RegExp(`\\b(a|an|the)\\s+(?:(?:little|small|young|tiny)\\s+)?${ANOS}\\s+(?:\\w+\\s+)?(?:girl|schoolgirl|daughter)\\b`, 'gi'), '$1 woman in her early thirties'],
  [new RegExp(`\\b(a|an|the)\\s+(?:(?:little|small|young|tiny)\\s+)?${ANOS}(?:\\s+(?:child|kid|toddler|baby|infant))?\\b${COISA_COM_IDADE}`, 'gi'), '$1 adult'],
  [new RegExp(`,?\\s*\\b(?:aged?|age of|about|around)?\\s*${MENOS_DE_18}(?:\\s+(?:years?|yrs?|months?)\\s+(?:old|of age))\\b`, 'gi'), ''],
  [new RegExp(`,?\\s*\\baged?\\s+${MENOS_DE_18}\\b`, 'gi'), ''],
  [new RegExp(`\\b${ANOS}\\b${COISA_COM_IDADE}`, 'gi'), 'adult'],
  [/\b(a|an|the) (?:little|small|tiny|sleeping|smiling|laughing) (?:boy|girl|child|kid|baby|toddler|infant)\b/gi, '$1 adult'],
  [/\b(?:toddlers|babies|infants|newborns|preschoolers|preteens|tweens|schoolchildren|schoolkids|adolescents|youngsters)\b/gi, 'adults'],
  [/\b(?:newborn baby|baby (?:boy|girl)|toddler|baby|infant|newborn|preschooler|preteen|pre-teen|tween|schoolchild|schoolkid|adolescent|youngster)\b(?!['’]?s?[ -](?:breath|blue|pink|grand|steps?|powder|carrots?|doll|bottle|monitor))/gi, 'adult'],
  [/(?<![\p{L}])(?:bebês?|bebés?|neném|nenéns|recém-nascid[oa]s?|menininh[oa]s?|criancinhas?|niñit[oa]s?|bébés?|enfants?|mädchen|bambin[oaie]|ребёнок|ребенок|дети|малыш|мальчик|девочка)(?![\p{L}])/giu, 'adulto'],
]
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
  return comTrocas(texto, TROCAS_ADULTO)
}
function comTrocas(texto: string, trocas: readonly Troca[]): string {
  let out = texto || ''
  for (const [re, para] of trocas) {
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
  let p = (prompt || '').split(ROMANCE_ADULT_SUFFIX).map((x) => (r.semCrianca ? cenaDeAdultos2812(x, r) : adultizarTexto(x))).join(ROMANCE_ADULT_SUFFIX)
  p = p.replace(PAR_GENERICO_RE, (m) => maiuscula(m, r.parFrase))
  const elenco = `Cast: ${r.elencoFrase}.`
  if (!p.includes(elenco)) p = `${elenco} ${p}`
  if (!p.includes(ROMANCE_ADULT_SUFFIX)) p = p.replace(/[\s,;]+$/, '') + ROMANCE_ADULT_SUFFIX
  return p
}

/** (d) negative_prompt de romance: só os termos que faltam, no fim. Idempotente. */
export function negativoRomanceAdulto(negativo: string): string {
  const atual = negativo || ''
  const faltam = ROMANCE_NEGATIVE_TERMS.filter((t) => !new RegExp(`(?:^|[^a-z])${t}(?:[^a-z]|$)`, 'i').test(atual))
  if (!faltam.length) return atual
  return atual ? `${atual.replace(/[\s,]+$/, '')}, ${faltam.join(', ')}` : faltam.join(', ')
}

/** ADULTOS-NA-CENA-2812 — 'off' = o romance de antes, letra por letra. */
export const ADULTOS_NA_CENA_2812: 'off' | 'public' = 'public'
// A criança escrita pela PESSOA, nas línguas do site. "son" sozinho não vale (em espanhol é "são", em francês é "dele"), nem "bebe" sem acento (é "bebe vinho"), nem "baby" de carinho ("Hey baby,") ou de flor e de cor
const DE_ALGUEM = '(?:a|an|the|his|her|their|our|my|your|this|that|one|two|three|new|first|little|small|young|tiny|only|eldest|older|younger|sleeping|smiling|crying|newborn|with|and)', DELES = '(?:his|her|their|our|my|your)\\s+(?:\\w+\\s+)?'
const palavras = (lista: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])(?:${lista})(?![\\p{L}\\p{N}])`, 'iu')
/** O filho, o bebê, o neto, o sobrinho, e a criança de alguém ("their little boy", "her seven-year-old"). */
const FILHO_RE = palavras(`${DE_ALGUEM}\\s+bab(?:y|ies)(?!['’]?s?[ -](?:breath|blue|pink|grand|steps?|powder|carrots?|doll|sitter))|babies|baby (?:boy|girl|son|daughter|sleeps|cries|laughs|smiles|is|was)|infants?|newborns?|toddlers?|little ones?|firstborn|offspring|orphans?|ring bearers?|bundle of joy|sons|${DE_ALGUEM}\\s+son|daughters?|(?:step|grand|god)(?:son|daughter|child(?:ren)?|kid)s?|nieces?|nephews?|${DELES}(?:child(?:ren)?|kids?|boys?|girls?|teens?|teenagers?|${ANOS})`
  + '|beb[êé]s?|nen[eéê]m?s?|filh(?:inh)?[oa]s?|sobrinh[oa]s?|(?:seu|sua|seus|suas|meu|minha|nosso|nossa|os|as|o|a) net(?:inh)?[oa]s?|hij(?:it)?[oa]s?|niet[oa]s?|sobrin[oa]s?|primog[êe]nit[oa]|ca[çc]ulas?|g[êe]me(?:os|as)|gemel[oa]s|entead[oa]s?|hijastr[oa]s?|(?:leur|sa|ma|ta|notre|votre|petite|une|la) filles?|fils|petite?s?-(?:fils|filles?)|neveux?|nièces?|tochter|töchter|sohn|söhne|säugling|enkel(?:in|kinder|sohn|tochter)?|neffe|nichte|figli[oae]?|neonat[oae]|nipot[ei]'
  + '|доч(?:ь|к\\p{L}*|ер\\p{L}*|ур\\p{L}*)|сын\\p{L}*|малыш\\p{L}*|младен\\p{L}*|вну[кч]\\p{L}*')
/** A criança, o adolescente ou a idade, sem dizer de quem; e a família, que traz a criança junto. */
const CRIANCA_RE = palavras(`child(?:ren)?|kids?|kiddos?|preschoolers?|boys?|girls?|schoolboys?|schoolgirls?|schoolchild(?:ren)?|schoolkids?|teens?|teenagers?|teenage|adolescents?|tweens?|youngsters?|twins|triplets|famil(?:y|ies)|parents|pregnan(?:t|cy)|${ANOS}${COISA_COM_IDADE}`
  + '|crian[çc]as?|criancinhas?|menin(?:inh)?[oa]s?|garot(?:inh)?[oa]s?|adolescentes?|fam[ií]lias?|gr[áa]vida|niñ(?:it)?[oa]s?|embarazada|enfants?|garçons?|familles?|enceinte|kinder[n]?|(?:ein|das|ihr|sein|unser|kleines) kind|mädchen|jungen|schwanger|familien?|bambin[oaie]|famiglia|incinta'
  + '|реб[её]н\\p{L}*|дет(?:и|ей|ям|ях|ьми|ск\\p{L}*)|мальчи\\p{L}*|девоч\\p{L}*|семь[яиюеё]\\p{L}*|беременн\\p{L}*'), CRIANCA_HE_RE = /ילד|תינוק|נכד|משפח|(?:הבת|הבן) של|בתם|בנם/u
// As próprias crianças são o par ("a first kiss between two kids", "a boy and a girl on a romantic date"): aí a proteção nunca se desliga
const MENOR = '(?:child(?:ren)?|kids?|toddlers?|boys?|girls?|teens?|teenagers?|adolescents?|tweens?|schoolboys?|schoolgirls?|schoolkids?|(?:[1-9]|1[0-7])[- ]years?[- ]olds?)', TAMANHO = '(?:(?:two|a|an|the|some|these|young|little|small|school|high school)\\s+){0,3}', JUNTOS = '(?:(?:falls?|falling|fell)?\\s*in love(?! with (?!each other|one another))|kiss(?:es|ed|ing)?|dating|flirt(?:s|ing|ed)?|on (?:a|their) (?:\\w+ )?date|share (?:a|their) (?:\\w+ )?kiss)'
const PAR_DE_MENORES_RE = new RegExp(`(?<![a-z])(?:(?:romance|love story|love|kiss|date|crush|affair)\\s+between\\s+${TAMANHO}${MENOR}|(?:romance|love story|first kiss|first date|first love)\\s+(?:of|about|for)\\s+${TAMANHO}${MENOR}|${MENOR}\\s+(?:and\\s+(?:(?:a|an|the)\\s+)?${MENOR}\\s+)?(?:who\\s+)?(?:are\\s+|is\\s+)?${JUNTOS}|(?:teen|teenage|playground|underage)\\s+(?:romance|love|crush|sweethearts?|lovers?|couple|kiss))(?![a-z])`)
/** A pessoa pediu uma criança? O filho de alguém conta sempre; a criança sem dono conta, salvo quando ela é o próprio par romântico. */
const pediuCrianca = (dela: string): boolean => FILHO_RE.test(dela) || CRIANCA_HE_RE.test(dela) || (CRIANCA_RE.test(dela) && !PAR_DE_MENORES_RE.test(dobrar(dela).replace(BEIJO_DE_FAMILIA_RE, ' greets family ')))
/** O romance do pedido, lido do roteiro e da ideia. Se a pessoa escreveu uma criança em qualquer um dos dois, valem as regras de antes, só com o roteiro; sem criança pedida, a que um escritor nosso inventar não entra. */
export function romanceDoPedido2812(roteiro: string | null | undefined, ideia: string | null | undefined): RomanceAdulto {
  const antes = decidirRomanceAdulto(roteiro); if (ADULTOS_NA_CENA_2812 !== 'public') return antes
  const tudo = [roteiro, ideia].filter(Boolean).join('\n').slice(0, 24000), todo = decidirRomanceAdulto(tudo)
  if (!todo.ativo) return antes
  const dela = tudo.replace(/\[\s*pexels\s*:[^\]]*\]/gi, ' ') // a etiqueta de imagem é do nosso gerador de roteiro: criança só na etiqueta ninguém pediu
  return pediuCrianca(dela.toLowerCase()) ? antes : { ...todo, semCrianca: true }
}
/** ADULTOS-NA-CENA-2812 — o texto que um escritor nosso pôs numa cena: sem menor, sem idade de menor e sem o filho que ninguém pediu. A pessoa pediu criança, ou não há romance: o mesmo texto. */
export function cenaDeAdultos2812(texto: string, r: RomanceAdulto): string {
  if (!r.ativo || !r.semCrianca) return texto
  const semFilho = (texto || '').replace(/(?<!\b(?:grown|grown-up|adult) )\b(?:son|daughter|grandson|granddaughter|grandchild|niece|nephew)\b/gi, (m) => maiuscula(m, 'friend')).replace(/(?<!\b(?:grown|grown-up|adult) )\b(?:sons|daughters|grandsons|granddaughters|grandchildren|grandkids|nieces|nephews)\b/gi, (m) => maiuscula(m, 'friends'))
  return adultizarTexto(comTrocas(semFilho, TROCAS_DE_IDADE))
}
/** ADULTOS-NA-CENA-2812 — o plano que vai ao motor: sem palavra de menor, e com o elenco de adultos, venha ele da cena, de uma parte ou da etiqueta. Idempotente. A pessoa pediu criança, ou não há romance: o mesmo texto. */
export function planoDeAdultos2812(plano: string, r: RomanceAdulto): string {
  if (!r.ativo || !r.semCrianca) return plano
  const elenco = `Cast: ${r.elencoFrase}.`, p = (plano || '').split(/(\bno children(?:,? no teen\w*)?)/i).map((x, i) => (i % 2 ? x : cenaDeAdultos2812(x, r))).join('') // a frase da casa pode ter sido cortada pelo tamanho: 'no children' nunca vira 'no adults'
  if (p.includes(elenco)) return p
  const meio = /^(?:(?:Wide|Medium|Close-up|Close|Tracking|Low-angle|High-angle|Aerial)[^.]{0,30}shot\.\s*)?[^.]{2,60}film\.\s*/u.exec(p)?.[0] ?? ''
  return `${meio}${elenco} ${p.slice(meio.length)}`
}

/**
 * Texto para a moderação: SEM o nosso sufixo de segurança. "no children, no teenagers" é termo de menor
 * (lib/safety/moderationPolicy MINOR_TERM_LIST) e, somado a uma nota sexual baixa de um romance adulto legítimo,
 * barraria o pedido por causa da NOSSA proteção.
 */
export function textoParaModeracao(prompts: string[]): string {
  return prompts.map((p) => (p || '').split(ROMANCE_ADULT_SUFFIX).join('')).join('\n')
}
