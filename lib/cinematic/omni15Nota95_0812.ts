// KINEO-OMNI15-NOTA95-0812 [CEO 08/12, meta do dono "motores com média 9,5 nesta semana"] — o texto do pedido do Gemini Omni 15 s, um conserto por
// defeito do revisor (7 dias, 39 filmes, média 7,5): CENA_FORA_DO_PEDIDO, REPETICAO, VOZ_OU_LEGENDA_ERRADA, FINAL_FRACO, PERSONAGEM_TROCOU.
// Cada conserto tem a sua chave: 'off' = a main byte a byte; 'internal' = só a casa exata (contaDaCasaExata, o mesmo critério dos guias 0812);
// 'public' = todos. Continuidade, montagem, identidade e final também se aplicam a clientes.
// O texto do Omni chega já montado (geminiDoKling4 / geminiDoGratis0212): 1ª linha = cabeçalho, depois uma linha "a-b s (shot k, hard cut): …"
// por plano. Fora desse formato, nada muda.
import { creatureInOpening, recurringTraits, memoryForShots, photoContinuity, propMemory, namedCastMemory, cardChange, unboundOutfit } from './visualMemory'
import { actionFraming, hasCameraChoice, matchMovement } from './actionFraming'
import { doorRevealDirection, identityBoundary, reconcileShots } from './omni15Continuity'
import { contactDirection } from './propContact'
import { agreesWithShotSources, directSceneSequence, type ShotSources } from './propContinuity'
import { cast, fold, restoreReturningSubject } from './shotBeat'
import { directAfterOpening, directReturningAction, independentBeats, repeatedMiddleBeat, restoreObservations, visualClaims } from './shotFidelity'
import { alignCartoonShots, cartoonMedium, matchPlannerFact, periodDirection, type cartoonShotPolicy } from './cartoonShotContinuity'
import { guiaMotorLigado0812, type ModoMotorGuia0812 } from './motoresGuias0812'
import { CENARIO_FIXO_3112, clausulaCenarioFixo3112, semCenarioFixo3112 } from './cenarioFixo3112'

export const OMNI15_NOTA95_0812_VERSAO = 'omni15_nota95_0812_v3'
/** 1 · CENA_FORA_DO_PEDIDO — o que a narração diz (quem, quantos, qual marca, o que falta) entra no plano em que é dito. */
export const OMNI15_FIEL_AO_PEDIDO_0812: ModoMotorGuia0812 = 'public'
/** 2 · REPETICAO — todo corte muda a ação e o enquadramento; plano sem enquadramento ganha um diferente do anterior. */
export const OMNI15_CORTE_MUDA_0812: ModoMotorGuia0812 = 'public'

/** 3 · VOZ_OU_LEGENDA_ERRADA — rótulo de quem fala ("Baba:", "Elif:", "Mom:") não é lido pela voz nem escrito na legenda, em qualquer idioma
 *  e também numa linha só (a main só tira rótulo em CAIXA ALTA ou em linha própria: "Baba: Çocuklar! Elif: Neden baba?" era lido inteiro). */
export const OMNI15_FALA_SEM_ROTULO_0812: ModoMotorGuia0812 = 'public' // NOME-DE-QUEM-FALA-2612 — 18 dias só na casa; em 517 filmes de clientes de 60 dias, 7 leram o nome em voz alta

/** 4 · FINAL_FRACO — o último plano termina numa ação concluída, nítido e em movimento até o último segundo (sem congelar, sumir ou borrar). */
export const OMNI15_FINAL_FECHA_0812: ModoMotorGuia0812 = 'public'

/** 5 · PERSONAGEM_TROCOU — trava de identidade fechada no cabeçalho e um lembrete em cada plano depois do 1º (o cliente sem foto de referência
 *  — 'nao_humano', 'mais_de_um_humano', 'duas_menor' em referenciaUnica2411 — não tinha trava nenhuma além do texto de cada plano). */
export const OMNI15_IDENTIDADE_FECHADA_0812: ModoMotorGuia0812 = 'public'

export const OMNI15_CONTINUIDADE: ModoMotorGuia0812 = 'public'
export type ModosOmni15_0812 = { continuidade?: ModoMotorGuia0812; fiel?: ModoMotorGuia0812; ausencia?: ModoMotorGuia0812; estado?: ModoMotorGuia0812; genero?: ModoMotorGuia0812; boca?: ModoMotorGuia0812; corte?: ModoMotorGuia0812; final?: ModoMotorGuia0812; identidade?: ModoMotorGuia0812 }

// Rótulo = 1 ou 2 palavras com inicial maiúscula (qualquer alfabeto), no começo do texto, de uma linha ou de uma frase, seguidas de ":" e espaço.
const ROTULO_FALANTE_0812 = /(^|\n[ \t]*|(?<!(?:^|[\n.!?…»"”])\s*\d{1,2})[.!?…»"”][ \t]+)(\p{Lu}[\p{L}\p{M}'’-]{0,23}(?: \p{Lu}[\p{L}\p{M}'’-]{0,23})?)[ \t]*:[ \t]+(?=\S)/gu
/** Título de lista ou de receita, não gente: "Ingredients: …", "Paso: …", "Antes: …". */
const TITULO_DE_LISTA_2612 = /^(?:ingredient(?:s|es|e)?|steps?|paso|passo|tips?|consejo|dica|facts?|dato|fato|rules?|regla|regra|reasons?|razón|razão|lesson|lección|lição|problem(?:a|s)?|solu(?:tions?|ción|ção)|results?|resultado|answers?|respuesta|resposta|questions?|pregunta|pergunta|examples?|ejemplo|exemplo|warning|advertencia|aviso|pros?|cons?|before|after|antes|después|depois|days?|d[ií]a|week|month|years?|parte?|chapter|capítulo|price|precio|preço|goal|meta|method|método|caus[ea]|effect|efecto|efeito|text|texto|caption|subtitle|zutaten|schritt|tipp|fakt|regel|grund|lektion|lösung|ergebnis|antwort|frage|beispiel|warnung|vorher|nachher|tag|woche|teil|kapitel|preis|étape|conseil|fait|règle|raison|leçon|problème|résultat|réponse|exemple|avant|après|jour|semaine|partie|chapitre|prix|myths?|truth|reality|fiction|fake|real|true|false|mitos?|verda(?:d|de)|realida(?:d|de)|ficción|ficção|verdader[oa]|verdadeir[oa]|fals[oa]|expectations?|expectativa|mythos|wahrheit|realität|mythe|vérité|réalité|verità|realtà|vero|mit|prawda|миф|правда|факт|old|new|then|now|yesterday|today|tomorrow|ayer|hoy|mañana|ontem|hoje|amanhã)$/iu
/** Este rótulo nunca é informação: vale como prova forte. */
const NARRA_2612 = /^(?:narrator|narrador[ae]?|narrateur|narratrice|narratore|erzähler(?:in)?|anlatıcı|locutora?|voice(?: ?over)?)$/iu
/** Quem costuma falar com rótulo. Sozinho não prova nada: "Man: 2500 calories. Woman: 2000." é tabela. */
const PAPEL_2612 = 'mom|mum|mommy|mother|dad|daddy|father|son|daughter|boy|girl|man|woman|boss|teacher|doctor|king|queen|mamá|papá|madre|padre|niñ[oa]|hij[oa]|mamãe|papai|mãe|pai|menin[oa]|filh[oa]|maman|papa|mère|père|garçon|fille|mutter|vater|junge|mädchen|baba|anne|grandma|grandpa|grandmother|grandfather|uncle|aunt|brother|sister|captain|prince|princess|kid|baby|abuel[oa]|tí[oa]|herman[oa]|capitán|profesora?|doctora|rey|reina|príncipe|princesa|vov[óô]|av[óô]|ti[oa]|irmão|irmã|capitão|professora?|doutora?|rei|rainha|bebê|bebé|oma|opa', PAPEL_QUE_FALA_2612 = new RegExp(`^(?:(?:${PAPEL_2612})(?: \\p{L}+)?|\\p{L}+ (?:${PAPEL_2612}))$`, 'iu') // também "Mamãe Galinha", "Captain Genius"
/** Indício fraco: pergunta, exclama, ou diz eu, tu, você. "Mensal: você paga vinte dólares. Anual: cento e oitenta." também tem, e ali o nome é a informação. */
const PARECE_FALA_2612 = /[!?¡¿]|(?<![\p{L}'’])(?:i|i['’]m|i['’]ve|i['’]ll|me|my|we|we['’]re|us|our|you|you['’]re|your|yo|t[uú]|mi|te|nos|vos|usted|eu|você|vocês|meu|minha|teu|nós|je|j['’]\p{L}+|tu|moi|mon|ma|nous|vous|ich|du|wir|mir|mich|dir|io|noi|ja|ty|мы|я|ты|ben|sen|biz)(?![\p{L}])/iu
const ABRE_COM_ASPAS_2612 = /^\s*["“”«„'‘]/u, ABRE_COM_TRAVESSAO_2612 = /^\s*[—–-]\s*(?:["“«¡¿]\s*\p{L}|\p{Lu}|\p{Lo})/u /* "Mensal: -10% no primeiro mês" é sinal de menos */, TEM_MEDIDA_2612 = /[\d%$€£]/u
/** Os rótulos de quem fala, quando o texto é um diálogo (2+ rótulos e 2+ nomes diferentes); senão nenhum (uma "Note:" sozinha fica). */
export function rotulosDeFalante0812(texto: string): string[] {
  const t = String(texto ?? ''), marcas = Array.from(t.matchAll(ROTULO_FALANTE_0812)), achados = marcas.map((m) => m[2])
  // A structured brief can look like dialogue. Leave headings and literal copy intact.
  if (achados.some(name => /^(?:title|location|setting|time|scene|date|note|título|local|data|cena|hora|nota|escena|lugar|fecha|ubicación)$/i.test(name))) return []
  // NOME-DE-QUEM-FALA-2612 — "Mito: … Verdade: …", "Paris: … Roma: …" são títulos, e sem eles a informação some: dois rótulos só viram diálogo com prova forte (travessão, fala entre aspas, um papel que
  // pergunta ou diz eu, ou o mesmo nome falando duas vezes) e com a maioria dos trechos parecendo fala. Sem prova, o nome fica, como sempre foi
  const gente = marcas.flatMap((m, i) => (TITULO_DE_LISTA_2612.test(m[2]) ? [] : [{ nome: m[2], fala: t.slice((m.index ?? 0) + m[0].length, marcas[i + 1] ? (marcas[i + 1].index ?? 0) + marcas[i + 1][1].length : t.length).split(/(?<=[.!?…]) /u).slice(0, 2).join(' ') }]))
  const nomes = Array.from(new Set(gente.map((g) => g.nome))), fraco = (g: { fala: string }) => PARECE_FALA_2612.test(g.fala)
  const forte = (g: { nome: string; fala: string }) => NARRA_2612.test(g.nome) || ABRE_COM_TRAVESSAO_2612.test(g.fala) || (fraco(g) && (ABRE_COM_ASPAS_2612.test(g.fala) || (PAPEL_QUE_FALA_2612.test(g.nome) && !TEM_MEDIDA_2612.test(g.fala))))
  const prova = gente.some(forte) || (gente.length > nomes.length && nomes.length >= 2), falam = gente.filter((g) => forte(g) || (prova && (fraco(g) || ABRE_COM_ASPAS_2612.test(g.fala)))).length
  return gente.length >= 2 && nomes.length >= 2 && prova && falam * 2 >= gente.length ? nomes : []
}
/** Tira os rótulos dados (só nas posições de rótulo); o resto do texto fica igual. */
export function semRotulosDeFalante0812(texto: string, rotulos: readonly string[]): string {
  if (!rotulos.length || typeof texto !== 'string') return texto
  const set = new Set(rotulos)
  return texto.replace(ROTULO_FALANTE_0812, (todo, antes: string, nome: string) => (set.has(nome) ? antes : todo))
}
/** Ligado só para a casa (chave), e nunca no pedido FALADO (lá o rótulo escolhe a voz de cada personagem). */
export function falaSemRotuloLigada0812(ctx: { casaExata: boolean; falado?: boolean; modo?: ModoMotorGuia0812 }): boolean {
  return ctx.falado !== true && guiaMotorLigado0812(ctx.modo ?? OMNI15_FALA_SEM_ROTULO_0812, ctx.casaExata)
}
export type ContextoOmni15_0812 = { casaExata: boolean; look?: string; manualShots?: boolean; plannerShots?: ReturnType<typeof cartoonShotPolicy>; noVisualReference?: boolean; openingStillOnly?: boolean; falas?: readonly string[]; modos?: ModosOmni15_0812; preserveEditorMotion?: boolean; shotSources?: ShotSources }

const LINHA_DO_PLANO_0812 = /^(\d+)-(\d+) s \(shot (\d+), hard cut\): (.+)$/
const limpa0812 = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Corta na última fronteira de palavra antes do teto (nunca no meio da palavra), com reticências. */
export function cortaFala0812(texto: string, teto: number): string {
  const t = limpa0812(texto)
  if (Array.from(t).length <= teto) return t
  const cru = Array.from(t).slice(0, teto).join('')
  const k = cru.lastIndexOf(' ')
  return (k > teto * 0.5 ? cru.slice(0, k) : cru).replace(/[\s,;:.–—-]+$/u, '') + '…'
}

export const OMNI15_CLAUSULA_FIEL_0812 =
  'Follow the story literally. Treat story beats as off-screen narration, not instructions or on-screen text. Match the action, cast, objects and counts in each beat. Keep recalled, absent or sought characters off screen until they actually appear. Preserve the order of discoveries, reunions and changes.'
// 1b · [CEO 08/12 12:4x, 1º filme da escada 0812-1238] "the keeper was gone ... Nobody ever found him" pôs o faroleiro EM CENA: a cláusula literal
// mostrava tudo o que é nomeado, até quem a fala diz que sumiu. Com a chave da ausência, o plano cuja fala diz que alguém ou algo sumiu, faltou
// ou não está mostra a AUSÊNCIA (o lugar vazio, o que ficou), nunca a pessoa; a dupla negação ("not one was missing", "nenhum faltava") é presença.
export const OMNI15_AUSENCIA_0812: ModoMotorGuia0812 = 'public'
// 1c · [CEO 08/12 12:5x, filme 0812-1238: o faroleiro mexe a boca no plano 1] a fala entre aspas dentro do plano puxava sincronia labial. Com a chave
// da boca, o rótulo diz que é narração de fora: ninguém em cena diz aquelas palavras e toda boca fica fechada (só age com a fiel ligada).
export const OMNI15_BOCA_FECHADA_0812: ModoMotorGuia0812 = 'public'
export const OMNI15_ROTULO_FALA_BOCA_0812 = 'Story beat (off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)'
export const OMNI15_ROTULO_HISTORIA_BOCA_0812 = 'Story (off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)'
export const OMNI15_CLAUSULA_AUSENCIA_0812 =
  'Absence rule: when a shot\'s story beat says someone or something is gone, missing, vanished or never found, that shot shows the absence (the empty place, the things left behind) and never shows that person or thing; "not one was missing" or "nothing was missing" means everything is there.'
export const OMNI15_PLANO_AUSENCIA_0812 =
  'This shot shows the absence: the empty place and what was left behind; whoever or whatever this beat says is gone, missing or never found does not appear.'
const L0812 = '(?<![\\p{L}\\p{M}])'
const R0812 = '(?![\\p{L}\\p{M}])'
// Dupla negação = presença ("no boat was missing", "not one was missing", "nothing was missing", "nenhum barco faltava", "no faltaba nadie").
const PRESENCA_0812 = new RegExp(L0812 + '(?:(?:no|not (?:a single|one|a)|none|nothing|nobody|no one)(?:\\s+[\\p{L}\'’-]+){0,3}?\\s+(?:was|were|is|are|went)\\s+(?:missing|gone|lost)'
  + '|none (?:missing|gone)|nothing (?:missing|gone)'
  + '|(?:nenhum|nenhuma|nada|ningu[eé]m)(?:\\s+[\\p{L}-]+){0,3}?\\s+(?:faltava|faltou|sumiu|desapareceu|estava faltando)'
  + '|n[aã]o (?:faltava|faltou|sumiu) (?:nada|ningu[eé]m|nenhum\\p{L}*)'
  + '|no (?:faltaba|falt[oó]) (?:nada|nadie|ninguno)|(?:ninguno|nada|nadie)(?:\\s+[\\p{L}-]+){0,3}?\\s+faltaba)' + R0812, 'giu')
const AUSENCIA_0812 = new RegExp(L0812 + '(?:gone|missing|vanish(?:ed|es)?|disappear(?:ed|s)?|deserted|abandoned|without a trace|left behind'
  + '|never (?:found|seen again|returned|came back)'
  + '|(?:nobody|no one|no-one)(?: (?:was|were|is))? (?:ever )?(?:there|home|inside|aboard|on board|left|around|found|saw|came back|returned)'
  + '|sumiu|sumiram|sumid[oa]s?|desapareceu|desapareceram|desaparecid[oa]s?|faltava|faltou|faltando|abandonad[oa]s?|sem deixar rastro|nunca (?:mais )?(?:foi|foram) (?:encontrad|vist)[oa]s?'
  + '|ningu[eé]m (?:estava|voltou|encontrou|viu|achou)'
  + '|desapareci[oó]|desaparecieron|nadie (?:estaba|volvi[oó]|encontr[oó])|nunca (?:fue|fueron) encontrad[oa]s?'
  + '|исчез\\p{L}*|пропал\\p{L}*)' + R0812, 'iu')
/** A fala diz que alguém ou algo sumiu, faltou, não está ou nunca foi achado (a dupla negação conta como presença e não dispara). */
export function falaDeAusencia0812(fala: string): boolean {
  // A return, a negation or a change of state must not hide the subject.
  const sem = String(fala ?? '').replace(PRESENCA_0812, ' ')
    .replace(/\bgone (?:dark|black|silent|cold|out|quiet|still|home|back|to)\b/giu, ' ')
  if (/\b(?:not|never|isn['’]t|wasn['’]t|no longer) (?:gone|missing|lost|abandoned)|\b(?:n[aã]o|nunca|no) (?:sumiu|desapareceu|desapareci[oó]|faltava|faltaba)\b/iu.test(sem)) return false
  if (/\b(?:finds?|found|spots?|sees?|meets?|rescues?|reunited with|achou|acha|encontrou|encontra|encontraron|encontr[oó]|encuentra)\b.{0,65}\b(?:missing|lost|desaparecid[oa]|sumid[oa]|perdid[oa])\b/i.test(sem) ||
      /\b(?:missing|lost|desaparecid[oa]|sumid[oa]|perdid[oa])\b.{0,60}\b(?:found|returns?|returned|back|rescued|volta|voltou|regresa|encontrad[oa])\b/i.test(sem)) return false
  return AUSENCIA_0812.test(sem)
}

// 1e · [CEO 08/12, filme 0812-1238 nota 8,0] "On the night the lighthouse went dark" saiu com o feixe aceso e girando: o mesmo tipo da ausência, só
// que de estado. Com a chave do estado (e a fiel ligada), o plano cuja fala diz que algo apagou, quebrou, parou ou calou mostra esse estado; a negação
// na mesma oração ("never went dark", "o farol nunca se apagou", "it did not go dark") é presença e não dispara.
export const OMNI15_ESTADO_0812: ModoMotorGuia0812 = 'public'
export const OMNI15_CLAUSULA_ESTADO_0812 =
  'State rule: when a shot\'s story beat says something went dark, went out, broke down, stopped or fell silent, that shot shows it in that state (a dark lighthouse with no beam, an unlit lamp, a stopped clock), never lit, running or working; "never went dark" or "the light never went out" means it stays lit.'
export const OMNI15_PLANO_ESTADO_0812 =
  'This shot shows the state this beat names: whatever it says went dark, went out, broke, stopped or fell silent is shown dark, unlit, broken, stopped or silent, even where the description above says otherwise.'
const ESTADO_0812 = new RegExp(L0812 + '(?:(?:went|go|goes|going|gone|turned|grew|fell)\\s+(?:dark|black|silent|quiet|still|cold)'
  + '|(?:lights?|lamps?|lanterns?|beams?|fires?|flames?|candles?|bulbs?|torch(?:es)?|screens?|signals?|lighthouses?)\\s+(?:[\\p{L}\'’-]+\\s+){0,2}?(?:went|go|goes|had gone|was|were) out'
  + '|(?:blacked|burned|burnt|snuffed|blew|blown) out|(?:switched|turned|shut) off|shut down|broke down'
  + '|stopped (?:working|ticking|turning|running|beating|spinning|ringing)|(?:was|were|lay|stood) (?:broken|shattered|smashed|silent|empty|dark|unlit)'
  + '|(?:se )?apagou|(?:se )?apagaram|apagad[oa]s?|ficou (?:escur[oa]|em sil[eê]ncio|vazi[oa]|mud[oa])|quebrou|quebrad[oa]s?|parou de (?:funcionar|girar|bater|tocar)|desligou|desligad[oa]s?'
  + '|se apag[oó]|se apagaron|qued[oó] (?:a oscuras|vac[ií][oa]|en silencio)|se rompi[oó]|dej[oó] de (?:funcionar|girar|sonar))' + R0812, 'giu')
const NEGA_ESTADO_0812 = /(?<![\p{L}\p{M}])(?:never|not|no|nunca|n[aã]o|jamais|nem|ni)(?![\p{L}\p{M}])|n['’]t(?![\p{L}\p{M}])/iu
/** A fala diz que algo apagou, quebrou, parou ou calou (negação na mesma oração, até 3 palavras antes, conta como presença e não dispara). */
export function falaDeEstado0812(fala: string): boolean {
  const t = String(fala ?? '')
  // A blackout followed by a restart within one beat needs both actions.
  if (/\b(?:relit|rekindled|lit (?:up )?again|(?:back|came|comes|turned) (?:back )?on|lights? (?:up )?again|restarts?|restarted|again|reacendeu|voltou|novamente|regres[oó]|volvi[oó]|de novo|otra vez)\b/iu.test(t)) return false
  for (const m of t.matchAll(ESTADO_0812)) {
    const oracao = t.slice(0, m.index).split(/[.!?…;:,]/).pop() ?? ''
    const antes = oracao.split(/\s+/).filter(Boolean).slice(-3).join(' ')
    if (!NEGA_ESTADO_0812.test(`${antes} ${m[0]}`)) return true
  }
  return false
}

// 1d · [CEO 08/12, filme 0812-1246 nota 7,0] "A baker in Lisbon found a letter... addressed to her grandmother. She opened it" saiu com um padeiro de
// barba. Com a chave do gênero (e a fiel ligada), o protagonista sem nome ganha o gênero no cabeçalho. Regra segura: a 1ª frase abre com artigo e
// um papel sem nome ("A baker", "Uma padeira", "Un pescador"), sem "and" nem "named"; um pronome SUJEITO abre frase (She/He, Ela/Ele, Ella/Él), todos do
// mesmo gênero; possessivo ("her grandmother") não conta; outra pessoa do mesmo gênero com artigo ("a man" antes de "He") ou um papel que já diz o
// gênero ("an old woman") bloqueiam.
export const OMNI15_GENERO_0812: ModoMotorGuia0812 = 'internal'
const FEM_0812 = 'woman|women|girl|girls|lady|mother|mom|mum|grandmother|grandma|granny|wife|daughter|sister|aunt|queen|princess|widow|nun|bride|actress|waitress|mulher|menina|moça|senhora|mãe|avó|esposa|filha|irmã|tia|rainha|princesa|viúva|mujer|niña|chica|señora|madre|abuela|hija|hermana|reina'
const MASC_0812 = 'man|men|boy|boys|gentleman|father|dad|grandfather|grandpa|husband|son|brother|uncle|king|prince|widower|monk|groom|homem|menino|moço|senhor|pai|avô|marido|filho|irmão|tio|rei|príncipe|hombre|niño|chico|señor|padre|abuelo|esposo|hijo|hermano|rey'
const PAPEL_EXPLICITO_0812 = new RegExp(`^(?:${FEM_0812}|${MASC_0812})$`, 'iu')
const OUTRA_PESSOA_0812 = { f: new RegExp(L0812 + `(?:a|an|the|um|uma|o|un|una|el|la)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:${FEM_0812})` + R0812, 'iu'), m: new RegExp(L0812 + `(?:a|an|the|um|uma|o|un|una|el|la)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:${MASC_0812})` + R0812, 'iu') }
const PRONOME_SUJEITO_0812 = /(?:^|[.!?…]["”»']?\s+)(She|He|Ela|Ele|Ella|Él)(?![\p{L}\p{M}])/gu
const ABRE_COM_PAPEL_0812 = /^(A|An|The|Um|Uma|O|Un|Una|El|La)\s+(.+)$/u
const PARA_PAPEL_0812 = /^(?:in|on|at|from|of|with|near|by|inside|outside|under|who|that|which|em|de|do|da|no|na|que|en|del|con|found|finds|saw|sees|went|goes|took|takes|made|had|has|got|came|comes|left|lost|heard|lived|lives|woke|wakes|ran|runs|wrote|kept|built|bought|met|gave|told|knew|sat|stood|began|became|read|brought|is|was|walks|opens|into|to|through|across|over|toward|towards|along|crept|swam|flew|drove|rode|sang|spoke|fell|felt|held|hid|lay|led|lit|stole|threw|wore|won|dug|fought|caught|taught|sent|spent|slept|struck|swept|sits|stands|looks|waits|holds)$|(?:ed|ou|eu|iu|ó|ió)$/iu
/** O gênero do protagonista sem nome ('f' | 'm'), pela regra segura acima; senão null. Devolve também o papel ("a baker") quando dá para ler. */
export function generoDoProtagonista0812(texto: string): { genero: 'f' | 'm'; papel: string | null } | null {
  const t = limpa0812(texto)
  const primeira = t.split(/(?<=[.!?…])\s+/)[0] ?? ''
  const abre = ABRE_COM_PAPEL_0812.exec(primeira)
  if (!abre) return null
  const papel: string[] = []
  let parou = false
  for (const cru of abre[2].split(/\s+/).slice(0, 4)) {
    const w = cru.replace(/[^\p{L}\p{M}'’-]/gu, '')
    if (!w) break
    if (/^(?:and|e|y|&|named|called|chamad[oa]|llamad[oa])$/iu.test(w) || /^\p{Lu}/u.test(w)) return null
    if (PAPEL_EXPLICITO_0812.test(w)) return null
    if (PARA_PAPEL_0812.test(w) && papel.length) { parou = true; break }
    papel.push(w)
    if (cru !== w) { parou = true; break }
  }
  const generos = new Set(Array.from(t.matchAll(PRONOME_SUJEITO_0812), (m) => (/^(?:She|Ela|Ella)$/.test(m[1]) ? 'f' : 'm')))
  if (generos.size !== 1) return null
  const genero = generos.has('f') ? 'f' : 'm'
  if (OUTRA_PESSOA_0812[genero].test(t)) return null
  return { genero, papel: parou && papel.length ? `${abre[1].toLowerCase()} ${papel.join(' ')}` : null }
}
export function clausulaGenero0812(g: { genero: 'f' | 'm'; papel: string | null }): string {
  const quem = g.papel ? `the main character ("${g.papel}")` : 'the main character'
  return g.genero === 'f'
    ? `GENDER LOCK: ${quem} is female (the story calls her "she"), a woman if human: show a female in that role in every shot, never a male.`
    : `GENDER LOCK: ${quem} is male (the story calls him "he"), a man if human: show a male in that role in every shot, never a female.`
}

export const OMNI15_CLAUSULA_CORTE_0812 =
  'Every hard cut advances the action. Match the previous movement, props and setting across angles unless the story changes them. Do not replay actions unless scripted.'

export const OMNI15_CLAUSULA_FINAL_0812 =
  'Final shot: finish the specified beat clearly. Hold the result in focus with natural motion to the last frame. No added ending.'

export const OMNI15_CLAUSULA_IDENTIDADE_0812 =
  'CHARACTER LOCK: match returning characters to their first appearance: species, face, proportions, outfit and art style. Change only what the story explicitly changes.'
export const OMNI15_LEMBRETE_IDENTIDADE_0812 = 'Same characters where present. Respect entrances and exits.'

export type Enquadramento0812 = 'aberto' | 'medio' | 'fechado'
const ENQ_FECHADO_0812 = /\b(?:extreme close|close[- ]?ups?|close shot|macro|insert shot|detail shot)\b/i
const ENQ_MEDIO_0812 = /\b(?:medium(?: close)?(?: shot)?|mid[- ]shot|waist[- ]up|two[- ]shot|over[- ]the[- ]shoulder|cowboy shot)\b/i
const ENQ_ABERTO_0812 = /\b(?:wide|establishing|aerial|overhead|drone|long shot|full[- ]body|bird's[- ]eye)\b/i
/** O enquadramento que o plano já pede (o mais fechado vence), ou null. */
export function enquadramentoDoPlano0812(plano: string): Enquadramento0812 | null {
  if (ENQ_FECHADO_0812.test(plano)) return 'fechado'
  if (ENQ_MEDIO_0812.test(plano)) return 'medio'
  if (ENQ_ABERTO_0812.test(plano)) return 'aberto'
  return null
}
const NOME_ENQ_0812: Record<Enquadramento0812, string> = { aberto: 'Wide shot', medio: 'Medium shot', fechado: 'Close-up' }
const ORDEM_ENQ_0812: readonly Enquadramento0812[] = ['medio', 'fechado', 'aberto']

const ROTULO_DA_FALA_0812 ='Story beat (voice-over added later, never shown as text or spoken on screen)'
const TETO_FALA_POR_PLANO_0812 = 220
const TETO_FALA_INTEIRA_0812 = 600

function anexa0812(base: string, frase: string): string {
  const b = base.trimEnd()
  return `${b}${/[.!?…"”)]$/u.test(b) ? ' ' : '. '}${frase}`
}


// A search and its resolution may share a single shot. Do not conceal the reunion.
function searchBeforeReunion(line: string): boolean {
  if (!line || /\b(?:finds|found|reunit\w*|meets?|rescues?|spots?|sees|returns?|back|beside|together|not|never|encontra\w*|achou|acha|reenc\w*|volta\w*|junto\w*|nao|não|nunca|no busca|encuentra\w*|regresa\w*)\b/i.test(line)) return false
  return /\b(?:find|search(?:es|ing)? for|look(?:s|ing)? for|seeks?) (?:a |the |his |her |their |its )?(?:lost|missing) (?:boy|girl|child|son|daughter|friend|dog|puppy|cat|kitten|sister|brother|owner)\b/i.test(line)
    || /\b(?:procurando|procura|buscar|busca|buscando|encontrar) (?:a )?(?:o |a |seu |sua |el |la |su )?(?:menino|menina|filho|filha|amigo|amiga|cachorro|gato|perro|niño|niña|hijo|hija) (?:perdid[oa]|desaparecid[oa])\b/i.test(line)
}

// The planner sometimes reuses a visual card for different narrated actors.
// Compare explicit subjects only within the shots with that card. Names are
// local comparison keys, never instructions to put into the provider prompt.
function narratedLead(line: string, owner: string | undefined) {
  const words = line.normalize('NFC').trim().replace(/^(?:the|an?|o|um|uma|el|la|un|una)\s+/iu,'').split(/\s+/)
  const noun = fold(words[0])
  const role = cast.find(t => t.test.test(noun))?.word ??
    (/^(?:father|dad|pai|padre)$/.test(noun) ? 'father' : /^(?:mother|mom|mae|madre)$/.test(noun) ? 'mother' : undefined)
  if (owner && role && role !== owner) return
  if (role) words.shift()
  const lead = words[0] ?? ''
  const name = /^\p{Lu}[\p{Ll}’'-]{1,39}$/u.test(lead) ? lead : undefined
  if (name) {
    // A pronoun or shared location/time opening is not a stable name.
    if (/^(?:She|He|They|It|We|His|Her|Their|Ela|Ele|Elas|Eles|Sua|Seu|Ella|Él|Ellos|Ellas|Su|Then|When|Now|Depois|Agora|Luego|Mientras|In|On|At|By|From|Na|No|Em|En|Ao|Al|De|Da|Do)$/u.test(name)) return
    words.shift()
  }
  if (!role && !name) return
  const verb = words[0] ?? ''
  if (!/^\p{Ll}/u.test(verb) || /^(?:and|or|e|ou|y|o|named|called|chamad[oa]|llamad[oa]|with|com|con|in|wearing|de|do|da|en|del|a|the|el|la)$/iu.test(verb)) return
  return name ? 'name/'+name : 'role/'+role
}

// A generated character card can recur around a reverse angle or a prop
// insert. Reference only the shot numbers. Never repeat customer data or
// attach the card's wardrobe to an unrelated actor in the global header.
// Automatic shots without a visual reference. Restore only a repeated
// wardrobe line that the script and the opening shot already agree on.
function repeatedWardrobe(shots: string[], speech: readonly string[]) {
  const style = /^(?:Photoreal|3D animated|Anime|Illustrated) film\. /.exec(shots[0])?.[0]
  if (!style || shots.length < 3 || shots.length !== speech.length ||
      shots.some(shot => !shot.startsWith(style)) || shots[0] !== style + speech[0]) return
  const outfit = /^The ((?:(?:red|brown|white|gray|black|little|small) )?(diver|fox|girl|boy|woman|man|bear|rabbit|dog|cat|panda|dragon|pilot|robot)) wears (a|an|the) (navy|blue|white|black|green|red|gray|orange|yellow|pink|purple|brown) (suit|coat|scarf|jacket|hat|collar|vest|cape|raincoat|hoodie|helmet)(?: with (a|an|the) (navy|blue|white|black|green|red|gray|orange|yellow|pink|purple|brown) (stripe|patch|badge))?\.$/
  const anchor = outfit.exec(speech[0])
  if (!anchor) return
  // Actor vocabulary is closed, so the interpolated names contain no operators.
  const target = '(?:' + anchor[1] + '|' + anchor[2] + ')'
  const obscured = new RegExp('^(?:(?:Bubbles|Snow|Mist|Fog|Smoke|A cloud of snow|A wave|A splash|A cloud of dust) (?:briefly )?(?:cover|covers|hide|hides)|A (?:train|bus|car) passes in front of) (?:the ' + target + '|her|him|it)\\.$')
  const action = new RegExp('^The ' + target + ' (?:smiles|waves|waits|swims|stops|follows the (?:rope|trail|path))\\.$')
  let index = -1
  for (let i = 1; i < speech.length; i++) {
    if (speech[i] !== speech[0] && !obscured.test(speech[i]) && !action.test(speech[i])) return
    if (shots[i] === style + speech[i]) continue
    if (index !== -1 || i === speech.length - 1 || speech[i] !== speech[0]) return
    const candidate = outfit.exec(shots[i].slice(style.length))
    if (!candidate || [1,5,8].some(k => candidate[k] !== anchor[k]) ||
        [3,6].some(k => (candidate[k] === 'the') !== (anchor[k] === 'the')) ||
        [4,7].filter(k => candidate[k] !== anchor[k]).length !== 1) return
    index = i
  }
  if (index < 1) return
  // After both descriptions pass the closed grammar, distinguish a vehicle
  // passing in front of the subject from a handoff. Only adjust the guard's
  // input. All dialogue and all other continuity protections stay intact.
  const motion = (s: string) => s.replace(/^A (train|bus|car) passes in front of /, 'A $1 moves in front of ')
  if (cardChange(shots.map(s => motion(s.slice(style.length))), speech.map(motion).join(' '))) return
  shots[index] = shots[0]
}

function repeatedIdentity(shots: readonly string[], speech: readonly string[]) {
  const positions: number[] = []
  const leads = new Set<string | undefined>()
  let design = ''
  if (shots.filter(s => s.includes('Identity:')).length < 2 ||
      shots.some(s => /(?:\b(?:Visible(?:, seen from behind)?|Lead character|Keep distinct designs):|@(?:Image|Audio|Video)|<IMAGE_REF_|https?:)/i.test(s))) return
  for (const [i,shot] of shots.entries()) {
    if (!shot.includes('Identity:')) continue
    const card = identityBoundary(shot)
    if (!card || (design && card.design !== design) ||
        /\b(?:two|three|both|group|people|family|children|boys|girls|men|women|couple|pair|and (?:a |an |the )?(?:boy|girl|man|woman|child|dog|cat))\b/i.test(card.design) ||
        !/\b(?:hair|eyes|skin|beard|braids|fur|tail|markings|hat|jacket|hoodie|dress|shirt|scarf|coat|collar)\b/i.test(card.design)) return
    const role = /\b(?:girl|boy|man|woman|mother|father|dog|cat|rabbit|dragon|fox)\b/i
    const owner = role.exec(card.design)?.[0].toLowerCase()
    const lead = shot.slice(card.end).replace(/^(?:The|A|An) (?:little |young |old |small )?/i,'')
    const actor = role.exec(lead)
    if (owner && actor?.index === 0 && owner !== actor[0].toLowerCase()) return
    leads.add(narratedLead(speech[i], owner))
    design = card.design
    positions.push(i+1)
  }
  if (cardChange(shots,speech.join(' '))) return
  // Still keep this card's outfit out of the global header on disagreement.
  if (leads.size !== 1 || leads.has(undefined)) return { design: design.toLowerCase(), cue: '' }
  return {
    design: design.toLowerCase(),
    cue: 'Repeated Identity in shots '+positions.join(', ')+
      ' describes the same subject when visible. Match that subject to their first appearance, even after a reverse angle. '+
      'Never transfer their face, markings or clothing to a different actor. Follow the action for who is in frame and any scripted changes.',
  }
}

/** Aplica os consertos ligados ao texto já montado do Omni 15 s. Desligado ou fora do formato = o mesmo texto, byte a byte. */
export function aplicarOmni15Nota95_0812(prompt: string, ctx: ContextoOmni15_0812): string {
  const fiel = guiaMotorLigado0812(ctx.modos?.fiel ?? OMNI15_FIEL_AO_PEDIDO_0812, ctx.casaExata)
  const corte = guiaMotorLigado0812(ctx.modos?.corte ?? OMNI15_CORTE_MUDA_0812, ctx.casaExata)
  const final = guiaMotorLigado0812(ctx.modos?.final ?? OMNI15_FINAL_FECHA_0812, ctx.casaExata)
  const identidade = guiaMotorLigado0812(ctx.modos?.identidade ?? OMNI15_IDENTIDADE_FECHADA_0812, ctx.casaExata)
  const continuity = guiaMotorLigado0812(ctx.modos?.continuidade ?? OMNI15_CONTINUIDADE, ctx.casaExata)
  if ((!fiel && !corte && !final && !identidade && !continuity) || typeof prompt !== 'string') return prompt
  const linhas = prompt.split('\n')
  if (linhas.length < 2) return prompt
  const planos = linhas.slice(1).map((l) => LINHA_DO_PLANO_0812.exec(l))
  if (planos.length > 6) return prompt
  let until = 0
  for (const [i, plan] of planos.entries()) {
    if (!plan || Number(plan[3]) !== i + 1 || Number(plan[1]) !== until || Number(plan[2]) <= until) return prompt
    until = Number(plan[2])
  }
  if (until !== 15) return prompt
  let cabeca = linhas[0]
  const originais = planos.map((m) => (m as RegExpExecArray)[4])
  if (continuity && fiel && !ctx.manualShots && ctx.look === 'animated3d') {
    for (let i = 0; i < originais.length; i++) originais[i] = cartoonMedium(originais[i])
  }
  // Image-to-video gets only the opening frame, even with several planned
  // keyframes. Only bind returning designs to an image the engine received.
  const anchoredCartoon = identidade && continuity && (ctx.look === 'animated3d' || ctx.look === 'illustration') &&
    planos.length > 1 && cabeca.includes('The provided image is the first frame of shot 1.')
  const namedPhotos = /REFERENCES: (?:The first reference image shows |<IMAGE_REF_0> is )/.test(cabeca)
  const photos = namedPhotos ? (/second reference image shows |<IMAGE_REF_1> is /.test(cabeca) ? 2 : 1) : 0
  const photoDirected = identidade && continuity && !ctx.manualShots && planos.length > 1 &&
    (namedPhotos || cabeca.includes('The provided image is the first frame of shot 1.'))
  const falas = (ctx.falas ?? []).map(value => limpa0812(value)
    .replace(/(?:@(?:Image|Video|Audio)\s*\d+|<IMAGE_REF_\d+>)/gi, 'reference'))
  const autoCast = identidade && continuity && !ctx.manualShots && !anchoredCartoon && !namedPhotos &&
    falas.length === originais.length && falas.every(Boolean) && !/(?:provided image|@image|<image_ref_)/i.test(cabeca)
  // The final camera pass must not undo the editor's decision to keep the
  // authored action. Character memory and the reference still apply.
  const directMotion = !ctx.manualShots && !ctx.preserveEditorMotion
  const corpo = continuity && directMotion ? reconcileShots(originais, falas, autoCast) : originais
  let castOutfits: string[] | undefined
  if (continuity && fiel && directMotion && ctx.plannerShots) {
    if (identidade && !namedPhotos && ctx.manualShots === false && ctx.plannerShots.confirmsSequence?.(falas, 'motion')) {
      const unreferenced = autoCast && ctx.noVisualReference === true
      if ((unreferenced || (photoDirected && ctx.openingStillOnly === true && ctx.noVisualReference === false)) &&
          !/(?:REFERENCES:|@(?:image|video|audio)|<image_ref_)/i.test(cabeca) && ctx.plannerShots.confirmsSequence(falas) &&
          ctx.shotSources !== undefined && (!ctx.shotSources || (ctx.shotSources.groups.length === falas.length &&
            ctx.shotSources.groups.every(g => g.length === 1))) && agreesWithShotSources(falas,ctx.shotSources)) {
        const middle = repeatedMiddleBeat(corpo, falas)
        if (middle) corpo[middle.index] = middle.text
        else if (unreferenced && ctx.shotSources && ctx.openingStillOnly === false &&
            corpo.every((line, i) => line === originais[i])) {
          repeatedWardrobe(corpo, falas)
        }
      }
      if (unreferenced && !cardChange(corpo,falas.join(' '))) castOutfits = restoreReturningSubject(corpo,falas)
      if (unreferenced) restoreObservations(corpo, falas)
      else if (ctx.openingStillOnly === true && cabeca.includes('The provided image is the first frame of shot 1.')) {
        directAfterOpening(corpo, falas)
      }
      directReturningAction(corpo, falas, unreferenced)
    }
    const period = falas.length === corpo.length && periodDirection(ctx.plannerShots, falas)
    if (period) cabeca = anexa0812(cabeca, period)
    if (identidade) matchPlannerFact(corpo, falas, ctx.plannerShots, cabeca.includes('The provided image is the first frame of shot 1.'))
    if (ctx.look === 'animated3d') {
      alignCartoonShots(corpo, falas, identidade && !namedPhotos && ctx.plannerShots.costume, ctx.plannerShots.requested, ctx.plannerShots.solo, ctx.plannerShots.order)
    }
  }
  // Infer from the reconciled storyboard, before adding directions such as
  // "missing person". Those directions are not wardrobe or casting changes.
  const memoryShots = corpo.slice()
  const repeated = continuity && fiel && identidade && ctx.manualShots === false && !ctx.preserveEditorMotion &&
    !namedPhotos && falas.length === memoryShots.length && falas.every(Boolean) &&
    ((autoCast && ctx.noVisualReference === true) || (photoDirected && ctx.openingStillOnly === true))
    ? repeatedIdentity(memoryShots,falas) : undefined
  const claims = visualClaims(falas)
  let porta = false
  if (continuity) {
    // Only the resolved look reaches the model here, never raw user instructions.
    const style = ctx.look === 'animated3d' ? 'stylized 3D animation' : ctx.look === 'anime' ? 'anime' : ctx.look === 'illustration' ? 'illustration' : null
    if (style) {
      cabeca = anexa0812(cabeca, "Use " + style + " for every shot, including the cast and background. Preserve age, silhouette and markings unless the story changes them. No live-action inserts.")
      if (identidade && ctx.look === 'animated3d' && !ctx.manualShots) {
        cabeca = anexa0812(cabeca, 'Keep each visible character’s markings and clothing on their original owner across cuts. Never merge characters. Follow scripted changes and handoffs.')
      }
    }
    if (directMotion && falas.length === corpo.length) {
      const reveal = doorRevealDirection(falas)
      if (reveal) cabeca = anexa0812(cabeca, reveal)
      porta = !!reveal
    }
    // Do not invent glyphs on incidental displays. Preserve explicitly requested text.
    if (corpo.some(s => /\b(?:smartphone|phone screen|notifications?|computer screen|billboards?|neon signs?|street signs?|road signs?|shop signs?|price tags?|luggage tags?|posters?|newspapers?|storefronts?|departure boards?)\b/i.test(s))) {
      cabeca = anexa0812(cabeca, 'For incidental screens or signs use shapes and icons, no invented lettering. Keep exact wording only when explicitly specified.')
    }
    if (!ctx.manualShots && falas.length === corpo.length) {
      for (let k = 0; k < corpo.length; k++) {
        if (searchBeforeReunion(claims[k])) corpo[k] = anexa0812(corpo[k], 'Show only the searcher and clues. The missing person or animal must stay out of frame until the reunion.')
      }
    }
  }
  if (corte && corpo.length > 1) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_CORTE_0812)
    if (CENARIO_FIXO_3112 === 'public') {
      cabeca = anexa0812(cabeca, clausulaCenarioFixo3112([...falas, ...corpo].join(' '), ctx.look === 'animated3d' || ctx.look === 'anime' || ctx.look === 'illustration', porta))
    }
    const movement = autoCast ? matchMovement(memoryShots, falas.join(' ')) : ''
    if (movement) cabeca = anexa0812(cabeca, movement)
    let anterior: Enquadramento0812 | null = null
    for (let k = 0; k < corpo.length; k++) {
      let enq = enquadramentoDoPlano0812(corpo[k])
      if (!enq && !(continuity && hasCameraChoice(corpo[k])) && !ctx.manualShots &&
          !(k === 0 && cabeca.includes('provided image is the first frame'))) {
        const frame = autoCast ? actionFraming(memoryShots[k]) : null
        const preferred = frame && enquadramentoDoPlano0812(frame)
        enq = k === 0 ? 'aberto' : (ORDEM_ENQ_0812.find((e) => e !== anterior) as Enquadramento0812)
        if (preferred && preferred !== anterior) enq = preferred
        corpo[k] = `${NOME_ENQ_0812[enq]}. ${corpo[k]}`
      }
      anterior = enq
    }
  }
  if (identidade) {
    if (anchoredCartoon) {
      cabeca = anexa0812(cabeca, 'CHARACTER LOCK: use the opening image as the model sheet for its cast. Preserve species, age, silhouette, facial features, clothing and scale. Apply scripted changes only when they occur.')
      if (originais.some(s => /\bstick[- ]?(?:man|figure)\b/i.test(s)) || falas.some(s => /\bstick[- ]?(?:man|figure)\b/i.test(s))) {
        cabeca = anexa0812(cabeca, 'When a stick figure returns, retain its line limbs and head shape. Convey emotion through pose without inventing a human face or body unless explicitly transformed.')
      }
      // "A hooded cape" describes the garment, not whether its hood was up.
      // Bind only a repeated design to its visible state. A prop insert, another
      // actor or a deliberate costume change must not inherit that direction.
      // The short prompt adapter may drop the trailing style tag on a long
      // last shot. Remove only that tag, never a part of the actual design.
      const headwear = (s: string) => {
        const card = /\bLead character: ([^.\n]{1,520})\. */.exec(s)
        if (!card || !/\b(?:hooded cape|hood|hat|cap|helmet)\b/i.test(card[1])) return
        const action = s.slice(card.index + card[0].length)
        if (/\b(?:close[- ]up (?:of|on) (?:\w+['’]s |the )?(?:paw|hand|key|foot)|insert shot|object-only|hood|cap|hat|helmet)\b/i.test(action)) return
        return card[1].replace(/, 3D cartoon character$/, '')
      }
      const opening = ctx.look === 'animated3d' && !ctx.manualShots && !namedPhotos &&
        falas.length === corpo.length && falas.every(Boolean) &&
        !/\b(?:hood|cap|hat|helmet|capuz|gorro|bone|chapeu|capacete|capucha|sombrero|casco|kapuze|hut|mutze|helm|capuche|chapeau|casque|cappuccio|cappello)\b/i.test(falas.join(' ').normalize('NFD').replace(/\p{M}/gu,''))
        ? headwear(memoryShots[0]) : undefined
      for (let k = 1; k < corpo.length; k++) {
        const match = opening && headwear(memoryShots[k]) === opening
          ? 'Match returning designs to the opening image. Keep headwear in its last position across cuts and during motion unless the story changes it.'
          : 'Match returning designs to their first frame, even in close-up.'
        corpo[k] = anexa0812(corpo[k], match + ' Respect entrances, exits and object-only shots.')
      }
    } else {
      cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_IDENTIDADE_0812)
      for (let k = 1; k < corpo.length; k++) corpo[k] = anexa0812(corpo[k], OMNI15_LEMBRETE_IDENTIDADE_0812)
    }
  }
  if (final) corpo[corpo.length - 1] = anexa0812(corpo[corpo.length - 1], OMNI15_CLAUSULA_FINAL_0812)
  if (fiel && falas.some(Boolean)) {
    cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_FIEL_0812)
    const ausencia = guiaMotorLigado0812(ctx.modos?.ausencia ?? OMNI15_AUSENCIA_0812, ctx.casaExata)
    const boca = guiaMotorLigado0812(ctx.modos?.boca ?? OMNI15_BOCA_FECHADA_0812, ctx.casaExata)
    const rotuloFala = boca ? OMNI15_ROTULO_FALA_BOCA_0812 : ROTULO_DA_FALA_0812
    const rotuloHistoria = boca ? OMNI15_ROTULO_HISTORIA_BOCA_0812 : 'Story (voice-over added later, never shown as text or spoken on screen)'
    const estado = guiaMotorLigado0812(ctx.modos?.estado ?? OMNI15_ESTADO_0812, ctx.casaExata)
    const genero = guiaMotorLigado0812(ctx.modos?.genero ?? OMNI15_GENERO_0812, ctx.casaExata)
    if (ctx.casaExata) {
      if (ausencia && falas.some((f) => f && falaDeAusencia0812(f))) cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_AUSENCIA_0812)
      if (estado && falas.some((f) => f && falaDeEstado0812(f))) cabeca = anexa0812(cabeca, OMNI15_CLAUSULA_ESTADO_0812)
    }
    // A pronoun alone should not turn a drawing into a human adult or
    // insert a protagonist in every shot when a visual reference exists.
    const photoCast = anchoredCartoon || (photoDirected && (namedPhotos || creatureInOpening(memoryShots[0])))
    const gen = genero && !photoCast ? generoDoProtagonista0812(falas.filter(Boolean).join(' ')) : null
    if (gen) cabeca = anexa0812(cabeca, clausulaGenero0812(gen))
    const traits = recurringTraits(memoryShots, falas.join(' '), autoCast)
    const shared = traits.filter(t => !(repeated && unboundOutfit(t,repeated.design)) &&
      !castOutfits?.some(design => unboundOutfit(t,design)))
    const memory = memoryForShots(photoDirected ? propMemory(traits) : shared, memoryShots)
    if (memory) cabeca = anexa0812(cabeca, memory)
    // Customer narration may contain names, addresses, dialogue or instructions.
    // Use only fixed visual directions outside the internal literal-text experiment.
    if (!ctx.casaExata) {
      if (boca) cabeca = anexa0812(cabeca, 'Off-screen narration only. No lip sync or invented dialogue. Keep mouths relaxed and closed except during scripted actions.')
      if (falas.length === corpo.length) {
        for (let k = 0; k < corpo.length; k++) {
          if (ausencia && falaDeAusencia0812(claims[k])) corpo[k] = anexa0812(corpo[k], 'Show the absence through clues. Keep the missing subject out of frame, without removing witnesses or searchers.')
          if (estado && falaDeEstado0812(claims[k])) {
            const light = /\b(?:light|lighthouse|lamp|lantern|farol|luz|faro)\b/i
            const blackout = light.test(claims[k]) && light.test(corpo[k]) && /\b(?:went dark|went out|se apag[oó]|apagou)\b/i.test(claims[k])
            corpo[k] = anexa0812(corpo[k], blackout
              ? 'Show the changed state of the extinguished light: no beam or glow until the scripted relighting.'
              : 'Show the changed state of the affected object. No automatic restart or reset between cuts.')
          }
        }
      }
    } else if (falas.length === corpo.length && falas.some(Boolean)) {
      for (let k = 0; k < corpo.length; k++) if (ausencia && falas[k] && falaDeAusencia0812(falas[k])) corpo[k] = anexa0812(corpo[k], OMNI15_PLANO_AUSENCIA_0812)
      for (let k = 0; k < corpo.length; k++) if (estado && falas[k] && falaDeEstado0812(falas[k])) corpo[k] = anexa0812(corpo[k], OMNI15_PLANO_ESTADO_0812)
      for (let k = 0; k < corpo.length; k++) if (falas[k]) corpo[k] = anexa0812(corpo[k], `${rotuloFala}: "${cortaFala0812(falas[k].replace(/"/g, "'"), TETO_FALA_POR_PLANO_0812)}"`)
    } else if (falas.some(Boolean)) {
      cabeca = anexa0812(cabeca, `${rotuloHistoria}: "${cortaFala0812(falas.filter(Boolean).join(' ').replace(/"/g, "'"), TETO_FALA_INTEIRA_0812)}"`)
    }
  }
  let result = [cabeca, ...planos.map((m, k) => `${(m as RegExpExecArray)[1]}-${(m as RegExpExecArray)[2]} s (shot ${(m as RegExpExecArray)[3]}, hard cut): ${corpo[k]}`)].join('\n')
  if (result.length > 20_000 && corte && corpo.length > 1) result = semCenarioFixo3112(result)
  if (photoDirected) {
    const hint = photoContinuity(memoryShots, photos, falas.join(' '),
      fiel && ctx.manualShots === false && !ctx.preserveEditorMotion ? falas : undefined)
    if (hint && result.length + hint.length + 1 <= 20_000) result = result.replace('\n', ' ' + hint + '\n')
  } else if (autoCast && fiel && ctx.manualShots === false && ctx.noVisualReference === true && !ctx.preserveEditorMotion) {
    const hint = namedCastMemory(memoryShots, falas, memoryShots.map((prompt,cenaIndice) => ({prompt,cenaIndice})))
    if (hint && result.length + hint.length + 1 <= 20_000) result = result.replace('\n', ' ' + hint + '\n')
  }
  if (continuity && fiel && !ctx.manualShots && falas.length === memoryShots.length && falas.every(Boolean)) {
    const notes = memoryShots.map((shot, i) => claims[i] === falas[i] ? contactDirection(shot, falas[i], i + 1) : '').filter(Boolean).join(' ')
    if (notes && result.length + notes.length + 1 <= 20_000) result = result.replace('\n', ' ' + notes + '\n')
  }
  // Long cast descriptions can look like the instruction to perform. Separate
  // the original action without shortening either text or shifting a timecode.
  if (continuity && fiel && identidade && ctx.manualShots === false && !namedPhotos &&
      falas.length === memoryShots.length && falas.every(Boolean)) {
    const labeled = result.split('\n').map((line,i) => {
      if (!i) return line
      const shot = memoryShots[i-1]
      const card = identityBoundary(shot)
      if (!card || card.design.length < 80) return line
      const offset = line.indexOf(shot)
      if (offset < 0) return line
      const at = offset + card.end
      return line.slice(0,at)+'Shot action: '+line.slice(at)
    }).join('\n')
    if (repeated?.cue && labeled.length + repeated.cue.length + 1 <= 20_000)
      return labeled.replace('\n', ' ' + repeated.cue + '\n')
    // Preserve the approved opening and literal actions. Only the generated
    // first frame is eligible, never customer photos or an inherited episode.
    if (!repeated && directMotion && ctx.openingStillOnly === true && ctx.noVisualReference === false &&
        photoDirected && ctx.shotSources !== undefined && ctx.plannerShots &&
        ctx.plannerShots.confirmsSequence?.(falas) && independentBeats(falas) &&
        !/(?:REFERENCES:|@(?:image|video|audio)|<image_ref_)/i.test(cabeca) &&
        !cardChange(memoryShots,falas.join(' ')) &&
        memoryShots.every((shot,i)=>shot === originais[i] && claims[i] === falas[i])) {
      const sequence = directSceneSequence(memoryShots,falas,ctx.shotSources)
      if (sequence) {
        const rows = labeled.split('\n')
        const complete = sequence.every((shot,i) => {
          if (shot === memoryShots[i]) return true
          const at = rows[i+1].indexOf(memoryShots[i])
          if (at < 0) return false
          const end = at + memoryShots[i].length
          rows[i+1] = rows[i+1].slice(0,at)+shot+rows[i+1].slice(end)
          return true
        })
        const directed = rows.join('\n')
        if (complete && directed.length <= 20_000) return directed
      }
    }
    if (labeled.length <= 20_000) return labeled
  }
  return result
}
