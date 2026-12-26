// ═══ DIRETOR DE FORMATO — 2026-08-27 ══════════════════════════════════════
//
// POR QUE O APRESENTADOR APARECIA SEM NINGUEM PEDIR
//
// Duas causas, as duas no codigo, nenhuma acidental:
//
// 1. `facelessRequested = /\[faceless\]/i.test(promptRaw)` — o modo SEM
//    apresentador so ligava se a pessoa escrevesse literalmente `[faceless]`
//    no roteiro. Uma tag escondida que nenhum cliente conhece. Na pratica:
//    apresentador SEMPRE, para todo mundo.
//
// 2. lib/hollywood/router.ts, no prompt de sistema do planner:
//    "hostFits=true for documentary/story-telling content where a narrator
//     persona works (mysteries, history, facts, finance, product explainers)"
//    E no parse: `const hostFits = data.hostFits !== false` — o default e
//    TRUE. Documentario, misterio, historia e financas — que sao a maioria
//    absoluta do que a casa produz — vinham com apresentador POR ORDEM NOSSA.
//
// O caso real: o roteiro NOAA sobre os naufragios Norlindo e Joseph M. Cudahy
// e misterio + noticia + historia. Caiu nas tres categorias e ganhou um host
// falando na lente, mais rostos humanos em cenas de apoio, sem que o roteiro
// pedisse nada disso.
//
// A NOVA POLITICA (decisao do fundador, 27/08)
//
//   documentary_faceless  — misterio, historia, ciencia, noticia, natureza.
//                           PADRAO. Zero apresentador, zero rosto em primeiro
//                           plano. O roteiro e a voz; a imagem e o mundo.
//   character_story       — ha um personagem cuja historia esta sendo contada.
//                           Pessoas aparecem, mas nao falam para a lente.
//   presenter             — apresentador falando na camera. SOMENTE por
//                           intencao explicita de quem escreveu.
//
// Determinismo: a inferencia e lexical e testavel. Nada de GPT decidindo
// formato — foi exatamente isso que produziu o host indesejado.
//
// Puro: sem rede, sem banco, sem relogio.

export type VisualMode = 'documentary_faceless' | 'character_story' | 'presenter'

export interface DecisaoFormato {
  modo: VisualMode
  /** Por que este modo. Vai para telemetria e para o log do fundador. */
  motivo: string
  /** A pessoa pediu apresentador explicitamente? */
  apresentadorPedido: boolean
}

function normalizar(t: string): string {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()
}

/**
 * INTENCAO EXPLICITA DE APRESENTADOR. So estas frases ligam o modo
 * `presenter`. Nao inferimos apresentador de genero, de tom nem de humor —
 * inferir foi o erro que estamos corrigindo.
 */
export const PEDIDOS_DE_APRESENTADOR = [
  'presenter', 'a host ', 'host talking', 'talking head', 'on camera',
  'speaking to camera', 'to the camera', 'news anchor', 'anchorman', 'anchorwoman', 'newscaster', 'reporter on screen', // 14/09: 'anchor' solto casava navio e Anchorage
  'apresentador', 'falando para a camera', 'na frente da camera', 'ancora',
  'eu falando', 'me falando', 'narrador na tela', 'youtuber style',
]

/**
 * KINEO-APRESENTADOR-POR-PALAVRA-INTEIRA-2026-09-14 (auditoria, item 3):
 * "anchor" casava dentro de "Anchorage" e em "drops its anchor", e
 * "No presenter. Show only the city." LIGAVA o apresentador. Agora a
 * negacao vence, e cada pedido so conta como palavra inteira.
 */
export const NEGACAO_DE_APRESENTADOR = /(?:^|[^a-z])(?:no|without|never|not|nao|sem|sin|nunca)\s+(?:an?\s+|the\s+|um\s+|uma\s+|un\s+|una\s+|o\s+|a\s+)?(?:presenter|host|anchor|newscaster|reporter|talking head|avatar|apresentador|apresentadora|ancora|narrador na tela)(?:[^a-z]|$)/
/**
 * KINEO-AVATAR-DE-JOGO-2612 — "bacon hair avatar" numa nota de imagem NOSSA ("[Pexels: …]") ligava o apresentador, e o filme do jogo perdia a ficha do protagonista, o apelido e a regra da
 * fala entre aspas. Avatar de jogo é o boneco; apresentador é o avatar que FALA. Só sai o que é claro: a nota nossa, e o texto de jogo em que o avatar não fala nem apresenta.
 * Entra texto já normalizado (minúsculas, sem acento). Na dúvida (sem jogo no texto), avatar continua sendo pedido de apresentador.
 */
const DE_JOGO_2612 = /(?:^|[^a-z0-9])(?:roblox|minecraft|fortnite|gta|vrchat|game|games|gaming|gamer|gamers|gameplay|videogame|videogames|jogo|jogos|jogador|jogadora|juego|juegos|videojuego|videojuegos|jugador|spiel|spieler|jeu|jeux|joueur|gioco|giocatore|noob|metaverse)(?:[^a-z0-9]|$)/ // "skin" e "server" sozinhos não são de jogo: "dry skin"
// fala, apresenta, ou é ordem de produção ("use an avatar…"): é o apresentador, mesmo falando de jogo
const AVATAR_QUE_FALA_2612 = /(?:^|[^a-z0-9])(?:ai|ia|ki|talking|speaking|ugc|presenter|spokesperson|digital|virtual|falante|parlante|hablante|sprechender?)[\s-]+(?:[a-z]+\s+)?avatar|(?:^|[^a-z0-9])(?:uses?|using|create|make|add|want|need|usar|usando|quero|crie|criar|quiero|crea|crear|nutze|verwende|erstelle|utilise|cree|usa)\s+(?:an?\s+|the\s+|my\s+|um\s+|un\s+|o\s+|el\s+|meu\s+|mi\s+|einen?\s+|den\s+)?(?:[a-z]+\s+)?avatar|avatar[^.!?\n]{0,60}?[^a-z0-9](?:speak|talk|say|present|explain|narrat|tell|host|read|review|teach|introduc|announc|answer|demonstrat|fala|apresent|explic|diz|dizendo|narr|ensin|habla|dice|diciendo|ensen|sprich|sprech|erklar|sagt|zeigt|parl|dit|raconte|spieg)[a-z]*(?:[^a-z0-9]|$)|avatar[^.!?\n]{0,60}?[^a-z0-9](?:to|at|for|into) (?:the |its |my )?(?:camera|viewers?|audience)(?:[^a-z0-9]|$)/
// "avatar de IA"; o avatar que olha para quem assiste; e a frase seguinte, quando é dele mesmo que ela fala ("Ele fala sobre…", "The avatar explains…"). Outra pessoa narrando não conta
const VERBO_DE_FALA_2612 = '(?:speak|talk|say|present|explain|narrat|tell|host|read|review|teach|introduc|announc|answer|demonstrat|fala|apresent|explic|diz|narr|ensin|habla|dice|ensen|sprich|sprech|erklar|sagt|parl|dit|raconte|spieg)[a-z]*'
const AVATAR_DE_QUEM_VE_2612 = new RegExp('(?:^|[^a-z0-9])avatar(?:es|s)?\\s+(?:de|d|with|com|con|mit|a base de|by|powered by)?\\s*(?:ia|ai|ki|inteligencia artificial)(?:[^a-z0-9]|$)|avatar[^.!?\\n]{0,60}?[^a-z0-9](?:camera|camara|kamera|viewers?|audience|publico|espectador(?:es)?|zuschauer|spectateurs?|spettatori)(?:[^a-z0-9]|$)|avatar[^.!?\\n]{0,90}[.!?]+\\s+(?:he|she|it|they|the avatar|ele|ela|o avatar|el|ella|er|sie|der avatar|il|elle|lui|lei)\\s[^.!?\\n]{0,100}?(?<![a-z0-9])(?:' + VERBO_DE_FALA_2612 + '|camera|camara|kamera|viewers?|audience|publico|espectador(?:es)?|zuschauer|spectateurs?|spettatori)(?:[^a-z0-9]|$)')
// o texto diz que ESTE avatar é de um jogo: "a Roblox avatar", "game avatar", "avatar do jogo", "avatar in Minecraft", ou "his avatar" num texto de jogo
const JOGO_2612 = '(?:roblox|minecraft|fortnite|gta|vrchat|metaverse|(?:video ?)?games?|gaming|gamer|jogos?|videojuegos?|juegos?|spiels?|jeux?|gioc[oh]i?)'
const AVATAR_DO_JOGO_2612 = new RegExp('(?:^|[^a-z0-9])(?:' + JOGO_2612 + '(?:[\\s-]+[a-z]+){0,2}[\\s-]+avatar(?:s|es)?|avatar(?:s|es)?\\s+(?:in|inside|from|of|do|da|de|del|no|na|en|dans|du|im|aus|nel|dal)\\s+(?:(?:the|a|an|o|um|el|un|le|dem|einem|il)\\s+)?(?:[a-z]+\\s+)?' + JOGO_2612 + ')(?=[^a-z0-9]|$)', 'g')
const AVATAR_DE_ALGUEM_2612 = /(?:^|[^a-z0-9])(?:my|his|her|their|player'?s|meu|dele|seu|mi|su|mein|sein|ihr|mon|son)\s+(?:[a-z]+\s+)?avatar(?:s|es)?(?=[^a-z0-9]|$)/g
export function avatarSoDeJogo2612(normalizado: string): boolean {
  const semNota = normalizado.replace(/\[\s*pexels\s*:[^\]]*\]/g, ' ')
  if (!/\bavatar\b/u.test(semNota)) return true
  if (AVATAR_QUE_FALA_2612.test(semNota) || AVATAR_DE_QUEM_VE_2612.test(semNota)) return false
  // só quando TODA menção é de jogo; um avatar solto continua sendo pedido de apresentador, como sempre foi
  const resto = semNota.replace(AVATAR_DO_JOGO_2612, ' '), sobra = DE_JOGO_2612.test(semNota) ? resto.replace(AVATAR_DE_ALGUEM_2612, ' ') : resto
  return !/\bavatar\b/u.test(sobra)
}
function pedidoInteiro(r: string, p: string): boolean {
  const alvo = normalizar(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?:^|[^a-z0-9])' + alvo + '(?:[^a-z0-9]|$)').test(r)
}

// ═══ KINEO-PARCEIRO-EYEBIBLE-1410 — ROTEIRO COM FALA DE PERSONAGEM É HISTÓRIA COM PERSONAGEM, NÃO DOCUMENTÁRIO SEM ROSTO ═══
// Robert (EyeBible, Seedance 60 s, 14/10): "CAPTAIN: “Help me carry him.”" / "YOUNG SOLDIER: “He’s still alive!”" caiu no padrão [KINEO-PARCEIRO-EYEBIBLE-1410]
// documentary_faceless: as cenas pediam "close-up… their faces" e o sufixo dizia "no foreground human faces"; o capitão mudava de [KINEO-PARCEIRO-EYEBIBLE-1410]
// cena em cena. Duas ou mais falas de papel em CAIXA ALTA (aspas, ou ! / ?) = gente na cena, muda, narrador por cima. [KINEO-PARCEIRO-EYEBIBLE-1410]
const FALA_DE_PERSONAGEM_RE = /^[\s>*_#•\-–—]*(?!(?:HOOK|GANCHO|INTRO|OUTRO|CTA|PAYOFF|PAGAMENTO|ESCALATION|ESCALADA|RHYTHM|RITMO|MICRO|BEAT|SCENE|CENA|FACT|FATO|PART|STEP|NARRATOR|NARRATION|NARRADOR|NARRADORA|VOICEOVER|VOICE|VO|TITLE|VISUAL|VISUALS|CAMERA|SFX|MUSIC|NOTE|NOTES|TEXT|ON-SCREEN)(?![\p{L}]))(\p{Lu}[\p{Lu}'’.-]+(?:\s+\p{Lu}[\p{Lu}'’.-]+){0,3})\s*(?:\([^)]{1,40}\))?\s*[:：]\s*(?:["“„«].{1,400}|.{1,400}[!?]["”»’']?\s*)$/u // KINEO-PARCEIRO-EYEBIBLE-1410
/** KINEO-PARCEIRO-EYEBIBLE-1410 — quantas linhas do roteiro são fala de personagem ("CAPTAIN: “Hold the line!”"). Puro e determinístico. */
export function falasDePersonagem(roteiro: string): number { // KINEO-PARCEIRO-EYEBIBLE-1410
  return (roteiro ?? '').toString().split(/\r?\n/).filter((l) => FALA_DE_PERSONAGEM_RE.test(l.trim())).length // KINEO-PARCEIRO-EYEBIBLE-1410
} // KINEO-PARCEIRO-EYEBIBLE-1410
/** A tag antiga continua valendo: quem ja usa nao pode ser quebrado. */
export const TAG_FACELESS = /\[faceless\]/i

/**
 * KINEO-PRIMEIRA-PESSOA-2026-09-11 — QUEM CONTA A PROPRIA HISTORIA E O PERSONAGEM.
 *
 * O canario do fundador (Tomas, o faroleiro: "My name is Tomas, and I was the
 * last lighthouse keeper") caiu em documentary_faceless: o planner gerou 8
 * cenas de apoio, o Kling desenhou o homem falando na cena 1 e a NARRADORA
 * disse outra coisa por cima — o pior desfecho possivel (dublagem de terror).
 *
 * Roteiro escrito na primeira pessoa e a pessoa falando. Nesse caso o modo
 * e `presenter`: o personagem fala na lente com a NOSSA voz (TTS + lipsync,
 * genero pela ficha — lib/hollywood/characterVoice). Sinais lexicais, sem
 * GPT. Terceira pessoa ("his story") continua character_story: pessoa muda.
 */
export const SINAIS_DE_PRIMEIRA_PESSOA = [
  'my name is', 'i was the', 'i am the', "i'm the", 'i was born', 'when i was', 'i remember', 'i never', 'i still',
  'me chamo', 'meu nome e', 'eu era', 'eu sou', 'eu nasci', 'quando eu', 'eu lembro', 'eu nunca', 'eu ainda',
  'mi nombre es', 'me llamo', 'yo era', 'yo soy', 'yo naci', 'cuando yo', 'yo recuerdo', 'yo nunca',
]

/** Pronomes de primeira pessoa contados no inicio do roteiro (EN/PT/ES). */
const PRONOMES_PRIMEIRA_PESSOA = /\b(i|i'm|i've|i'd|my|me|myself|eu|meu|minha|meus|minhas|yo|mi|mis)\b/g

/** Verdadeiro quando o roteiro e narrado por quem viveu a historia. Puro e deterministico. */
export function contadoNaPrimeiraPessoa(roteiro: string): boolean {
  const r = normalizar(roteiro)
  const inicio = r.slice(0, 700)
  const sinais = SINAIS_DE_PRIMEIRA_PESSOA.filter((s) => inicio.includes(normalizar(s))).length
  const pronomes = (inicio.match(PRONOMES_PRIMEIRA_PESSOA) || []).length
  // Um sinal forte no inicio + pronomes suficientes. "I think you'll love this
  // fact" num documentario tem 1 pronome e nenhum sinal: fica documentario.
  return sinais >= 1 && pronomes >= 3
}

/**
 * SINAIS DE HISTORIA COM PERSONAGEM. Aqui pessoas podem aparecer — mas
 * mudas, nunca falando para a lente.
 */
/**
 * KINEO-PERSONAGEM-SEM-APRESENTADOR-2026-09-15 — ficha EXPLICITA de personagem.
 * Render Seedance d6e8e8b3 (fundador, 15/09): o pedido dizia "No dialogue, no presenter
 * talking to the camera" E "Keep the same keeper throughout: a middle-aged man with a
 * short gray beard…". A negacao de apresentador vencia e o formato caia em
 * documentary_faceless: a ficha nunca entrou nas 7 cenas e o faroleiro sumiu do
 * filme. "Sem apresentador" quer dizer ninguem falando para a lente — nao quer
 * dizer sem gente. Com ficha explicita (ou sinal de personagem) o formato e
 * character_story: pessoa muda, narrador por cima.
 */
export const FICHA_EXPLICITA_DE_PERSONAGEM = /(?:keep|keeping|mantenha|manter|mantener|mantén)\s+(?:the\s+|o\s+|a\s+|el\s+|la\s+)?(?:same|mesm[oa]|mism[oa])\s+[a-z' -]{2,40}?\s*(?:throughout|in every scene|across (?:all|every) scenes?|em todas as cenas|en todas las escenas)|(?:the|o|a|el|la)\s+(?:protagonist|main character|hero|heroine|protagonista|personagem principal|personaje principal)\s+(?:is|e|é|es)\b/i

// KINEO-PERSONAGEM-GENERICO-2026-09-16 — Omni verbatim (16/09): "A young cartographer with a long black braid…" caiu em
// documentary_faceless porque os sinais são frases fixas ("a young woman"). Papel com adjetivo de idade/condição também é
// personagem: "a young cartographer", "an old watchmaker", "a lone lighthouse keeper", "an elderly fisherman".
export const PERSONAGEM_GENERICO_RE = /\ban?\s+(?:young|old|elderly|middle-aged|lone|little|tired|retired|veteran|aging|teenage)\s+(?:[a-z]+\s+)?(?:man|woman|boy|girl|[a-z]+(?:er|or|ist|ian|eer|ant|ess|ard))\b/i
// KINEO-FILME15-FIEL-2610 [TRAVA 8.2 — vai do fundador 26/10 "o ads de 15 está horrível… arrumasse para mim o mais rápido possível"] —
// "Uma arqueóloga abre uma caixa…" (pena dourada, 26/10) e "Uma menina encontra… o avô" (chave azul) caíam em documentary_faceless:
// os sinais acima são frases fixas em inglês e PERSONAGEM_GENERICO_RE exige adjetivo de idade ("a young…"). O apagão de pessoa do
// faceless virava a arqueóloga em "mão com luva" e o filme perdia a protagonista; "An archaeologist opens a box" caía igual.
// Agora: artigo + (até 2 palavras) + substantivo de PESSOA, em inglês, português e espanhol, no texto normalizado (minúsculo, sem
// acento) = história com personagem (pessoa muda, narrador por cima — nunca apresentador). Sem artigo ou sem pessoa: nada muda.
// "música"/"pastor alemão" não estão na lista de propósito (não são pessoas).
export const PESSOA_DA_HISTORIA_RE = /\b(?:an?|the|um|uma|o|a|os|as|el|la|un|una)\s+(?:[a-z-]+\s+){0,2}(?:man|woman|boy|girl|child|kid|baby|grandfather|grandmother|grandpa|grandma|father|mother|dad|mom|son|daughter|brother|sister|king|queen|prince|princess|knight|soldier|sailor|pirate|explorer|archaeologist|scientist|doctor|nurse|teacher|student|farmer|fisherman|shepherd|hunter|detective|chef|baker|pilot|astronaut|engineer|artist|painter|musician|dancer|monk|priest|wizard|witch|hero|heroine|traveler|traveller|stranger|villager|merchant|blacksmith|carpenter|librarian|inventor|homem|mulher|menino|menina|garoto|garota|crianca|bebe|avo|pai|mae|filho|filha|irmao|irma|rei|rainha|principe|princesa|cavaleiro|soldado|marinheiro|pirata|explorador|exploradora|arqueologo|arqueologa|cientista|medico|medica|enfermeira|enfermeiro|professor|professora|estudante|fazendeiro|fazendeira|pescador|pescadora|cacador|cacadora|detetive|cozinheiro|cozinheira|padeiro|padeira|piloto|astronauta|engenheiro|engenheira|artista|pintor|pintora|bailarina|bailarino|monge|padre|mago|bruxa|bruxo|heroi|heroina|viajante|forasteiro|aldeao|mercador|ferreiro|carpinteiro|bibliotecaria|bibliotecario|inventora|nino|nina|chico|chica|hombre|mujer|abuelo|abuela|madre|hijo|hija|hermano|hermana|caballero|marinero|enfermera|maestro|maestra|granjero|granjera|cazador|cazadora|cocinero|cocinera|panadero|panadera|heroe|viajero|viajera|aldeano|mercader|herrero)\b/ // KINEO-FILME15-FIEL-2610
export const SINAIS_DE_PERSONAGEM = [
  'his story', 'her story', 'he was born', 'she was born', 'grew up',
  'a young man', 'a young woman', 'the boy', 'the girl', 'his life', 'her life',
  'sua historia', 'ele nasceu', 'ela nasceu', 'cresceu',
]

/**
 * Decide o formato pelo CONTEUDO, nao por tag escondida.
 *
 * @param roteiro texto do usuario (com ou sem a tag [faceless])
 * @param tagFacelessPresente resultado do teste da tag, feito pela rota
 */
export function decidirFormato(roteiro: string, tagFacelessPresente: boolean): DecisaoFormato {
  const r = normalizar(roteiro)

  // 1. A tag antiga vence tudo — contrato com quem ja usa.
  if (tagFacelessPresente) {
    return {
      modo: 'documentary_faceless',
      motivo: 'tag [faceless] no roteiro',
      apresentadorPedido: false,
    }
  }

  // 2. Intencao EXPLICITA de apresentador.
  // Recognize the explicit speaker request, not "avatarless" or "no avatar".
  const avatarRequested = /\bavatar\b/u.test(r) && !/\b(?:no|without|sem|sin) (?:an? |um |un )?avatar\b/u.test(r) && !avatarSoDeJogo2612(r) // KINEO-AVATAR-DE-JOGO-2612
  if (avatarRequested) {
    return { modo: 'presenter', motivo: 'o roteiro pede avatar explicitamente', apresentadorPedido: true }
  }
  // KINEO-PARCEIRO-EYEBIBLE-1410 — fala de personagem (2+ linhas): pessoas na cena, mudas, narrador por cima; antes da negação (que cairia no
  // faceless) e da primeira pessoa (o "I can’t walk" é do soldado, não de quem narra). Pedido explícito de apresentador continua vencendo. [KINEO-PARCEIRO-EYEBIBLE-1410]
  if (falasDePersonagem(roteiro) >= 2 && !PEDIDOS_DE_APRESENTADOR.some((p) => pedidoInteiro(r, p))) { // KINEO-PARCEIRO-EYEBIBLE-1410
    return { modo: 'character_story', motivo: `o roteiro tem falas de personagem (${falasDePersonagem(roteiro)} linhas "PAPEL: fala"): pessoas mudas, narrador por cima`, apresentadorPedido: false } // KINEO-PARCEIRO-EYEBIBLE-1410
  } // KINEO-PARCEIRO-EYEBIBLE-1410
  if (NEGACAO_DE_APRESENTADOR.test(r)) {
    // KINEO-PERSONAGEM-SEM-APRESENTADOR-2026-09-15: "sem apresentador" + ficha/sinal
    // de personagem = historia com personagem MUDO (nunca falando para a lente).
    const personagemMudo = FICHA_EXPLICITA_DE_PERSONAGEM.test(roteiro) ? 'ficha explicita' : (SINAIS_DE_PERSONAGEM.find((s) => r.includes(normalizar(s))) ?? PERSONAGEM_GENERICO_RE.exec(roteiro)?.[0] ?? PESSOA_DA_HISTORIA_RE.exec(r)?.[0]) // KINEO-FILME15-FIEL-2610 — "sem apresentador" + pessoa em PT/ES/EN = personagem mudo
    if (personagemMudo) {
      return { modo: 'character_story', motivo: `o roteiro pede sem apresentador, mas conta a historia de alguem ("${personagemMudo.trim()}"): pessoa muda, narrador por cima`, apresentadorPedido: false }
    }
    return { modo: 'documentary_faceless', motivo: 'o roteiro pede explicitamente SEM apresentador', apresentadorPedido: false }
  }
  const pedido = PEDIDOS_DE_APRESENTADOR.find((p) => pedidoInteiro(r, p))
  if (pedido) {
    return {
      modo: 'presenter',
      motivo: `o roteiro pede apresentador explicitamente ("${pedido.trim()}")`,
      apresentadorPedido: true,
    }
  }

  // 2b. KINEO-PRIMEIRA-PESSOA-2026-09-11 — o roteiro e contado por quem viveu:
  // o personagem fala na lente (com a nossa voz nos labios), nao um narrador
  // por cima de um rosto mudo.
  if (contadoNaPrimeiraPessoa(r)) {
    return {
      modo: 'presenter',
      motivo: 'o roteiro e contado na primeira pessoa: quem fala e o personagem',
      apresentadorPedido: true,
    }
  }

  // 3. Historia com personagem — pessoas sim, falando para a lente nao.
  const personagem = SINAIS_DE_PERSONAGEM.find((s) => r.includes(normalizar(s))) ?? PERSONAGEM_GENERICO_RE.exec(roteiro)?.[0] ?? PESSOA_DA_HISTORIA_RE.exec(r)?.[0] // KINEO-PERSONAGEM-GENERICO · KINEO-FILME15-FIEL-2610 — "uma arqueóloga", "a menina", "an archaeologist"
  if (personagem) {
    return {
      modo: 'character_story',
      motivo: `o roteiro conta a historia de alguem ("${personagem.trim()}")`,
      apresentadorPedido: false,
    }
  }

  // 4. PADRAO. Era aqui que o host entrava sem ser chamado.
  return {
    modo: 'documentary_faceless',
    motivo: 'padrao: sem pedido explicito de apresentador, o roteiro e a voz e a imagem e o mundo',
    apresentadorPedido: false,
  }
}

/** O planner so pode gerar cena de dialogo neste modo. */
export function permiteApresentador(modo: VisualMode): boolean {
  return modo === 'presenter'
}

/** O que fica PROIBIDO em cada cena, por modo. Alimenta o Contrato Cena Verdadeira. */
export function proibidosPorModo(modo: VisualMode): string[] {
  if (modo === 'presenter') return []
  const base = [
    'looking directly into the camera', 'speaks', 'exclaims',
    'talking head', 'host', 'presenter', 'anchor',
    // KINEO-PRIMEIRA-PESSOA-2026-09-11 — "He begins speaking about his past"
    // passou pelo contrato e o Kling desenhou a boca mexendo sob a narradora.
    'begins speaking', 'speaking about', 'speaking to', 'talking about', 'tells the story', 'says', 'narrates',
  ]
  // Em documentario faceless, rosto humano em primeiro plano tambem sai.
  return modo === 'documentary_faceless'
    ? [...base, 'close-up of a face', 'portrait of a person', 'facial detail']
    : base
}
