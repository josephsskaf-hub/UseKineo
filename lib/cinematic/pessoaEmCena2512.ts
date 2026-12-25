// KINEO-TERCEIRA-PESSOA-2512 — a pessoa está NA cena, ou a cena só a cita? O motor põe na tela quem é descrito: "Marta's empty chair" com a aparência da Marta vira a Marta sentada.
// Medido em 60 dias de planos enviados: perto de 1 em cada 10 citações de pessoa é só citação (a foto dela, o bilhete com o nome, o túmulo, a voz).
// A pergunta é a da presença: ela faz alguma coisa, alguém está com ela, a câmera a mostra, ou se vê uma parte do corpo dela. O que não se reconhece é dúvida, e na dúvida ela não entra.
// Os planos são escritos em inglês; plano em outra língua = dúvida. Módulo puro.
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const CORPO = /^(?:hands?|fingers?|fists?|palms?|arms?|wrists?|shoulders?|face|faces|eyes?|eyebrows?|brows?|lips|mouth|cheeks?|forehead|chin|jaw|nose|tears|smile|grin|frown|gaze|stare|expression|profile|silhouette|figure|body|back|chest|neck|head|hair|feet|foot|legs?|knees?|skin|grip)$/iu
/** O que mostra ou lembra alguém que não está ali. */
const IMAGEM = 'photos?|photographs?|pictures?|portraits?|paintings?|drawings?|sketch(?:es)?|posters?|billboards?|statues?|sculptures?|images?|polaroids?|snapshots?|selfies?|album|locket|newspaper|magazine|screen|television|tv|video|footage|recording|hologram|mural|memor(?:y|ies)|dreams?|letters?|notes?|messages?|cards?|book|diary|journal|file|report|name'
const TEM_IMAGEM = new RegExp(`(?<![\\p{L}-])(?:${IMAGEM})(?![\\p{L}-])`, 'iu')
const DENTRO_DA_IMAGEM = new RegExp(`(?<![\\p{L}])(?:in|on|from|inside|within)\\s+(?:[\\p{L}'’-]+\\s+){0,4}?(?:${IMAGEM})(?![\\p{L}-])`, 'iu')
/** "photo of Nora with Marta": a imagem governa o resto. */
const IMAGEM_DE = new RegExp(`(?<![\\p{L}-])(?:${IMAGEM})\\s+(?:strip\\s+)?(?:of|from|to|for|about|with|by|showing|depicting|featuring|addressed)(?![\\p{L}])[^,;:]*$`, 'iu')
/** Nome que também é palavra do inglês: só vale com verbo de gente logo depois, ou com a câmera nele. */
const PALAVRA_COMUM = /^(?:Will|April|May|June|August|Rose|Grace|Hope|Faith|Joy|Mark|Summer|Autumn|Dawn|Ivy|Lily|Daisy|Violet|Ruby|Pearl|Amber|Jade|Crystal|Sky|River|Angel|Star|Art|Bill|Grant|Chase|Hunter|Mercy|Destiny|Harmony|Melody|Olive|Hazel|Iris|Jasmine|Heather|Sunny|Storm|Stormy|Skye|Eve|Aurora|Luna|Ray|Miles|Rich|Frank|Dean|Drew|Pat|Sandy|Penny|Cash|Rusty|Robin|Rocky|Reed|Cliff|Glen|Forest|Brook|Eden|Venus|Christian|Paris|London|Sydney|Florence|Victoria|Austin|Dallas|Phoenix|Savannah|Georgia|Virginia|Carolina|Chelsea|Brooklyn|Asia|India|China|Kenya|Israel|Jordan)$/u
const VERBO_DE_GENTE = /^(?:is|was|stands?|sits?|walks?|runs?|smiles?|laughs?|cries|looks?|turns?|opens?|closes|holds?|watches|whispers?|shouts?|speaks?|talks?|points?|reaches|kneels?|leans?|waits?|enters|steps?|grabs?|picks?|lifts?|hugs?|kisses|nods?|stares?|gazes?|glances?|writes|reads?|sleeps?|wakes?|works?|cooks?|eats?|drinks?|drives?|rides?|dances?|sings?|plays?|paints?|carries|pulls?|pushes|throws?|catches|waves?|frowns?|sighs?|sneaks?|crouches|climbs?|jumps?|hides?|hands|gives?|takes?|puts?|shows|follows?|leads?|helps?|standing|sitting|walking|running|smiling|laughing|crying|looking|holding|watching|whispering|kneeling|leaning|waiting|entering|reading|writing|sleeping|dancing|singing|playing)$/iu
const IRREGULAR = /^(?:has|can|stood|sat|ran|held|took|gave|came|went|saw|wore|wept|slept|woke|knelt|leant|spoke|told|visible|asleep|awake|alone|tired|clearly|both|together|himself|herself)$/iu
const ESTA_COM = /(?<![\p{L}])(?:beside|with|behind|near|around|past|towards?|at|against|between|opposite|alongside|above|over|on|onto|upon|among|amid|next to|close to|closer to|in front of|(?:either |other |each |the )?side of|away from|across from|except for|(?:held|carried|worn|pushed|pulled|led|followed|flanked|surrounded|driven|guided|joined|embraced|hugged|comforted|chased|watched|greeted|stopped|confronted|attacked|lifted|dragged|helped) by|(?:stands?|standing|sits?|sitting|kneels?|kneeling|waits|walks|walking) (?:\p{L}+ly )?by)\s+$/iu
/** "to" só com quem está ali para ouvir ou receber: "writes to" e "prays to" ficam de fora. */
const PARA_ELA = /(?<![\p{L}])(?:turn|whisper|speak|talk|run|walk|rush|hand|giv|show|cling|lean|beckon|nod|smil|wav|respond|offer|pass|bow|point|listen|kneel|reach|cross)(?:e|es|s|ing|ning)?(?:\s+(?!and\b|as\b|while\b|to\b)[\p{L}'’-]+){0,5}?\s+to\s+$/iu
const CAMERA = /(?<![\p{L}])(?:shot|close-?ups?|close up|view|angle|glimpse|frame|profile|silhouette|figure|version|pair|couple|focus|half|outline|hands?|face|eyes|back|feet|shoulders?|arms?|expression)\s+of\s+$/iu
const TOCA_OU_VE = /(?<![\p{L}])(?:hug|kiss|hold|embrac|grab|push|pull|lift|carr|help|fac|watch|see|spot|follow|lead|chas|warn|greet|comfort|join|meet|confront|approach|touch|punch|hit|strik|stop|pass|hand|giv|tell|ask|teach|thank|catch|guid|illuminat|light|surround|cradl|shield|protect|attack|fight|feed|wak|pat|slap|tap|circl|frame|captur|track|find|scold|interrupt|cover)(?:e|s|es|ies|y|ing|ging|ting|ping|ed)?\s+$/iu
const MOSTRA = /(?<![\p{L}])(?:show|reveal|follow|featur|present|highlight|includ|illuminat)(?:e|s|es|ing|ed)?\s+$/iu
const ABRE_ORACAO = /(?:^|[,;:—–(]|(?<![\p{L}])(?:and|but|as|while|when|where|then|now|suddenly|today|both|the moment))\s*$/iu
/** "his son Tobi", "a joyful Leo", "Dr. Okafor": o que vem colado antes do nome e ainda é a pessoa. */
const COLADO = /(?:(?<![\p{L}])(?:an?|the|his|her|their|my|our)\s+)?(?:(?<![\p{L}])(?:young|little|old|older|younger|elderly|tiny|tall|sad|shy|poor|brave|\p{L}{3,}(?:ful|ous|ed|less))\s+)?(?:(?<![\p{L}])(?:son|daughter|brother|sister|mother|father|wife|husband|friend|boy|girl|man|woman|neighbou?r|teacher|doctor|captain|king|queen|prince|princess|archangel|professor|detective|officer|chef|nurse|uncle|aunt|grandma|grandpa|mr\.?|mrs\.?|ms\.?|dr\.?)\s+)?$/iu
const AUSENTE = /^(?:\S+\s+){0,2}?(?:not|never|gone|missing|absent|nowhere|no longer|once|used to|died|dead|left|vanished|disappeared|will|would|isn['’]t|wasn['’]t|doesn['’]t)(?![\p{L}])|\byears ago\b/iu
/** Nome que é palavra comum: "Rose grips the lamp" é gente; "Rose petals fall" não. */
const AGE_SOBRE = /^\s+[\p{L}-]*[^s\W]s\s+(?:the|an?|his|her|their|its|him|them|himself|herself)(?![\p{L}])/iu
/** "Daisy the cow sleeps". "Will the lamp survive" é pergunta. */
const COM_APOSTO = /^\s+the\s+\p{Ll}+\s+(?:[\p{L}-]*[^s\W]s|[\p{L}-]+ing)(?![\p{L}])/u
/** Palavra que abre a frase com maiúscula e não é o primeiro nome dela ("Without Marta", "Before Marta arrives"). */
const PALAVRA_DE_LIGAR = /^(?:in|on|at|as|the|an?|and|but|or|if|when|while|where|then|now|with|without|before|after|until|till|because|since|for|from|of|to|by|like|about|unlike|despite|only|even|not|no|did|does|is|was|will|can|could|would|should|has|had|behind|beside|near|under|over|above|below|between|around|across|through|toward|towards|close|both|inside|outside|suddenly|today|every|each|once|dear|goodbye|remember|find|save|missing|poor|where's|who|what|why|how|that|this|these|those)$/iu
/** Verbo que serve tanto a gente quanto a coisa: "Sky turns red", "Faith keeps the village together". */
const SERVE_A_COISA = /^\s+(?:turn|keep|bring|fill|cover|take|give|make|leave|follow|lead|show|flood|light|hide|catch|run|play|work|reach|enter|break|cross|frame|grip|touch|meet|hold)(?:s|es)?\s/iu
const FUNCAO = /^(?:the|an?|of|to|for|or|nor|than|his|her|its|their|this|that|these|those|who|which|if|not)$/iu
const semCitacoes = (t: string) => t.replace(/["“«][^"”»\n]{0,300}["”»]/gu, ' ').replace(/(?<=^|[\s(])['‘][^'’\n]{2,120}['’](?=[\s.,;!?)]|$)/gu, ' ')
const frases = (t: string) => t.split(/(?<=[.!?])(?<!(?<![\p{L}])(?:mr|mrs|ms|dr|st|prof)\.)\s+|\n+/iu)

function naFrase(f: string, nome: string, ini: number): boolean {
  let antes = f.slice(0, ini), depois = f.slice(ini + nome.length), plural = false
  const comum = PALAVRA_COMUM.test(nome)
  // o sobrenome é dela; e "Mina, Rolf and Greta stand": quem vem na lista está onde a lista está
  if (!comum) antes = antes.replace(/(?<=^|[\s(])(?:\p{Lu}[\p{L}-]+\s+){1,2}$/u, (m) => (m.trim().split(/\s+/u).some((x) => PALAVRA_DE_LIGAR.test(x)) ? m : ''))
  if (!comum) depois = depois.replace(/^(?:\s+\p{Lu}[\p{Ll}'’-]+(?<!['’]s)){1,2}(?=[\s,.;:!?'’(]|$)/u, '')
  for (let k = 0; k < 4; k++) { const m = /(?:^|[\s(:])(\p{Lu}[\p{L}-]+(?:\s+\p{Lu}[\p{L}-]+)?)(?:\s+and|,(?:\s+and)?)\s+$/u.exec(antes); if (!m || /^(?:In|On|At|As|The|A|An|When|While|Then|Now|Today|Suddenly|Close|Inside|Outside)$/u.test(m[1])) break; antes = antes.slice(0, antes.lastIndexOf(m[1])); plural = true }
  if (/(?<![\p{L}])(?:engraved|carved|inscribed|signed|written|marked|labell?ed|stamped|embroidered|printed)\s+(?:with|by|on|to|for)\s+$/iu.test(antes)) return false
  if ((IMAGEM_DE.test(antes) && !PARA_ELA.test(antes)) || (TEM_IMAGEM.test(antes) && MOSTRA.test(antes))) return false
  const dela = /^['’]s?\s+([\s\S]*)$/u.exec(depois)
  if (dela) { // a parte do corpo é presença; a coisa dela, não
    const p = dela[1].split(/\s+/u).slice(0, 4), i = p.findIndex((x) => CORPO.test(x.replace(/[.,;:!?]+$/u, '')))
    return i >= 0 && !p.slice(0, i).some((x) => /[.,;:]$/u.test(x) || FUNCAO.test(x) || /^(?:in|on|at|by|with|from|and)$/iu.test(x) || TEM_IMAGEM.test(x)) && !(TEM_IMAGEM.test(p[i + 1] ?? '')) && !DENTRO_DA_IMAGEM.test(dela[1].split(/[,;]/u)[0]) && !/(?<![\p{L}])(?:without|for|about|like)\s+$/iu.test(antes)
  }
  if (DENTRO_DA_IMAGEM.test(depois.split(/[,;]/u)[0]) || AUSENTE.test(depois.trimStart())) return false
  const lista = /^(?:,?\s+and|,)\s+\p{Lu}[\p{L}-]+/u.exec(depois); if (lista) { depois = depois.slice(lista[0].length); plural = true }
  for (const a of [antes, antes.replace(COLADO, '')]) {
    if (CAMERA.test(a) || ESTA_COM.test(a) || PARA_ELA.test(a) || TOCA_OU_VE.test(a) || MOSTRA.test(a)) return !comum || !/^\s+\p{Ll}+/u.test(depois) || VERBO_DE_GENTE.test(/^\s+(\p{L}+)/u.exec(depois)?.[1] ?? '') || AGE_SOBRE.test(depois) || /^\s+(?:as|while|in|at|on|by|with|and)\s/u.test(depois)
    if (!ABRE_ORACAO.test(a)) continue
    const resto = depois.replace(/^\s+\p{L}+ly(?=\s)/u, ''), v = /^\s+([\p{L}-]+)/u.exec(resto)?.[1] ?? ''
    if (nome !== 'Will' && COM_APOSTO.test(depois)) return true
    if (comum && !plural && /^(?:Sky|Hope|Faith|Joy|Grace|Mercy|Destiny|Harmony|Melody|Storm|River|Dawn|Summer|Autumn|Star|Art|April|May|June|July|August|Paris|London|Sydney|Asia|India|China|Kenya|Israel|Venus|Forest)$/u.test(nome) && SERVE_A_COISA.test(depois)) return false
    if (comum) return VERBO_DE_GENTE.test(v) || AGE_SOBRE.test(depois) || (plural && !!v && !FUNCAO.test(v)) || /^(?:,\s+(?:an?|the|his|her|\d{1,3})\s|\s*\()/u.test(depois)
    if (/^\s*(?:[,.;:!?(—–]|$)/u.test(depois) || /^\s+(?:in|at|on|by|with|near|beside|under|behind|inside|outside|against|and|as)\s/u.test(depois)) return true
    if (/(?<![\p{L}])where\s*$/iu.test(a) && !/(?:s|ing)$/u.test(v)) return false // "the bench where Marta sat"
    return VERBO_DE_GENTE.test(v) || IRREGULAR.test(v) || /(?:[^s]s|ed|ing)$/u.test(v) || (plural && !!v && !FUNCAO.test(v))
  }
  return false
}

/** A pessoa aparece neste plano? Só citada, ou na dúvida: false. */
export function pessoaEmCena2512(plano: string | null | undefined, nome: string): boolean {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapa(nome)}(?![\\p{L}\\p{N}])`, 'gu')
  return frases(semCitacoes(String(plano ?? '').replace(/\s*\([^()\n]{0,200}\)/gu, ''))).some((f) => [...f.matchAll(re)].slice(0, 12).some((m) => naFrase(f, nome, m.index)))
}
