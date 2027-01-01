// KINEO-QUALIDADE-TODOS-MOTORES-2910 — one engine-independent film contract, no provider calls.
import { semOrdemNeutra2512 } from '@/lib/cinematic/maisGente2512' // KINEO-UMA-PESSOA-SO-2512
import { NUCLEO_DO_GEMINI_2612, FICHA_DO_GEMINI_2612, ROTULO_DO_GEMINI_2612, acaoLimpaDoGemini2612 } from '@/lib/cinematic/planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
import { aplicarElencoEEpoca, type ModoVisualDoElenco } from '@/lib/cinematic/elencoEpoca'
import { mesmoPersonagem } from '@/lib/cinematic/elencoEpoca' // KINEO-CITADO-NAO-AGE-0311
import { generoDoNome } from '@/lib/cinematic/elencoEpoca' // KINEO-ELENCO-PROVA-DE-GENTE-1211 — a tabela de primeiros nomes vai à folha por injeção
import { elencoDoRoteiro, cenasDoElenco, CLAUSULA_FICHA } from '@/lib/cinematic/personagemAjuste'
import { elencoComFichaLiteral, canonicaComDesenhoFixo, semDescricaoConcorrente } from '@/lib/cinematic/juizFicha' // KINEO-CONSISTENCIA-SER-3010
import { aplicarContrato, montarContrato } from '@/lib/cinematic/sceneTruth'
import { aplicarEixoVisual } from '@/lib/hollywood/varietyAxis'
import { applyStyleAnchor, NO_READABLE_TEXT_SUFFIX, textSafetySuffix, type StyleAnchor, marcaDeEstilo, regrasDeLinguaLigadas } from '@/lib/cinematic/sceneStyle'
import { fraseUnicaDeSuperficie } from '@/lib/cinematic/superficieSemTexto' // KINEO-PESSOA-DO-PEDIDO-1111 (degrau 4)
import { FRASE_PRODUTO_MARCA, EMBALAGEM_COR_LISA, EMBALAGEM_DO_PRODUTO } from '@/lib/cinematic/ideiaNaFicha' // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C)
import { trechosDaFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911' // KINEO-FICHA-INTEIRA-2912
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { conferirFichaLiteral, type LeituraDaFicha } from '@/lib/cinematic/elencoSemantico' // KINEO-PROTAGONISTA-SEEDANCE-0111
import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { kling25ShotAxis } from '@/lib/cinematic/klingShots'
import { ENQUADRAMENTO_CABE_2612, FECHO_MESMO_LUGAR_2612, FECHO_MESMO_LUGAR_RE_2612, mudouDeLugar2612 } from '@/lib/cinematic/enquadramento2612' // KINEO-ENQUADRAMENTO-CABE-2612

export const FILM_QUALITY_VERSION = 'film_quality_2910_v1' as const

/** Text quality is universal. Paid reference generation retains its existing budget/eligibility. */
export function decidirQualidadeDoFilme(args: { tagFaceless: boolean; estrelaAtiva: boolean; folhaLegada: boolean }) {
  return { ficha: !args.tagFaceless && !args.estrelaAtiva, elenco: !args.tagFaceless,
    estilo: true, contrato: true, seresFieis: true, stillCritic: true, juizFicha: true,
    gerarFolha: args.folhaLegada && !args.tagFaceless && !args.estrelaAtiva }
}

/** Lock at the front as well as the tail: provider prompt truncation must not drop the medium. */
export function travarEstiloDoFilme(prompt: string, style: StyleAnchor): string {
  let p = prompt
  const lock = `Film visual medium: ${style.lookPhrase}. `
  if (p.startsWith(lock)) p = p.slice(lock.length)
  const negated = (offset: number) => /(?:not|no|never mix with|never|without)\s+(?:[\w-]+\s+or\s+)?$/i.test(p.slice(Math.max(0, offset - 45), offset))
  if (style.look !== 'photoreal' && style.look !== 'noir') {
    p = p.replace(/\b(?:photorealistic|photoreal|live[- ]action|documentary realism)\b/gi,
      (word, offset: number) => negated(offset) ? word : style.lookPhrase)
  } else {
    p = p.replace(/\b(?:(?:stylized\s+)?3[dD]\s+(?:animated|animation|cartoon)(?:\s+(?:film\s+)?(?:look|style))?|(?:hand[- ]drawn\s+)?anime(?:\s+style)?|(?:storybook\s+)?illustration(?:\s+style)?|cartoon(?:\s+style)?|cel shading)\b/gi,
      (word, offset: number) => negated(offset) ? word : style.lookPhrase)
  }
  const anchored = p.includes(style.suffix) ? p : applyStyleAnchor(p, style)
  return lock + anchored
}

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — compact multi-shot adapters retain their existing provider character budget.
export function travarEstiloCompactoDoFilme(prompt: string, style: StyleAnchor): string {
  const medium = style.doTexto0101 ? style.lookPhrase : { photoreal: 'photoreal', animated3d: '3D animated', anime: 'anime', illustration: 'illustrated', noir: 'noir' }[style.look]
  if (prompt.startsWith(`Chosen ${medium} still:`)) return prompt
  if (/^Chosen still:/i.test(prompt)) return prompt.replace(/^Chosen still:/i, `Chosen ${medium} still:`)
  return prompt.startsWith(`Style: ${medium}. `) ? prompt : `Style: ${medium}. ${prompt}`
}

/** KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412 (N4-b) — ver o cabeçalho depois de cortaEmFronteira. false = byte a byte a main 369b735a8. */
export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true // desligar = false

// KINEO-K4-PLANO-DA-SECAO-1111 — corta em fronteira: a última frase (". ") ou oração (", ") que cabe; o pedaço final que começa por
// proibição ("no …", "never …") sai inteiro em vez de ficar decapitado. Sem fronteira útil (raro): o corte antigo, sem a palavra partida.
// KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412 (N4-b, ajuste 2) [bateria da ponta 9f9b05bfc, 7 vermelhos novos do N4-b] — o "; " como fronteira (2) vale para o ELENCO
// ("Visible:", pessoas separadas por "; ") e para o texto em geral, não para a ficha "Identity:": nela o "; " guardava a cláusula mais longa e tirava da ação o espaço
// que o N3-f conta (ensaio Mary Celeste: a ação 121 → 54 caracteres; "Hannah Cole dips a brass fountain pen in ink," sem "signs the pardon decree"; "Roland Vane,
// clad in battered iron mail, strides across,"; a capitã com o enchimento "dressed in a period-appropriate navy coat" e sem "fog swirling around her").
// A ficha Identity: corta por vírgula como na main (o N3-f decide verbo e lugar antes da ficha). pontoEVirgula = false só nas duas chamadas da Identity:; o toco de cláusula genérica sai depois (semTocoNaFicha0412).
export function cortaEmFronteira(texto: string, limite: number, pontoEVirgula = true): string {
  const cps = Array.from(texto)
  if (cps.length <= limite) return texto
  const cabe = cps.slice(0, limite).join('')
  const frase = cabe.lastIndexOf('. ')
  const porFrase = frase >= 0 ? cabe.slice(0, frase + 1) : ''
  const partes = cabe.split(/,\s*/)
  partes.pop()
  while (partes.length > 1 && /^(?:no|not|never|without)\b/i.test(partes[partes.length - 1].trim())) partes.pop()
  const porOracao = partes.join(', ').replace(/[\s,;:—-]+$/u, '')
  let melhor = Array.from(porOracao).length > Array.from(porFrase).length ? porOracao : porFrase
  if (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && pontoEVirgula) { // N4-b (2): "; " também é fronteira de oração (a ficha é feita de cláusulas com ";")
    const pv = cabe.lastIndexOf('; ')
    const porPontoEVirgula = pv >= 0 ? cabe.slice(0, pv).replace(/[\s,;:—-]+$/u, '') : ''
    // a oração que termina no ";" com colchete é sobra de um corte de antes ("smiling softl] Sittin", 2d5fa9c9): não entra
    if (Array.from(porPontoEVirgula).length > Array.from(melhor).length && !/[[\]]/u.test(porPontoEVirgula.slice(Math.max(porPontoEVirgula.lastIndexOf(', '), porPontoEVirgula.lastIndexOf('; ')) + 1))) melhor = porPontoEVirgula
  }
  // KINEO-PESSOA-DO-PEDIDO-1111 (degrau 4) — o corte por palavra não termina em artigo/preposição/conjunção ("… as she gazes into the")
  const porPalavra = cabe.replace(/\s+\S*$/u, '').replace(/(?:\s+(?:the|a|an|of|to|into|onto|in|on|at|by|for|from|with|without|and|or|but|as|while|that|which|who|through|over|under|across|toward|towards|behind|near|upon|after|before|her|his|their|its|is|are|was|were))+$/iu, '').replace(/[\s,;:—-]+$/u, '')
  if (!FRASE_INTEIRA_NO_TEXTO_CURTO_0412) return Array.from(melhor).length >= limite * 0.6 ? melhor : porPalavra
  return semParenteseAberto0412(Array.from(melhor).length >= limite * 0.6 ? melhor : semModificadorOrfao0412(porPalavra, texto, limite))
}

// (ajuste 2, cont.) A ficha "Identity:" cortada não termina num TOCO de cláusula genérica ("; period look: a person.", 0459d081; "; a real living akita
// filmed.", 6cdfd944): o toco sai do texto pronto. Só a cláusula genérica que o corte PARTIU e que ficou com menos de 32 caracteres; "a real person filmed in
// photorealistic live action" (o corte parou antes de ", natural skin texture…") diz o que tem a dizer e fica. Age no núcleo JÁ montado, depois de todas as
// decisões: a ficha mais curta não pode mudar o gatilho do N3-f (que não é monotônico: com a ficha 23 caracteres menor, o ensaio Mary Celeste perdia "fog
// swirling around her" e ganhava o enchimento "dressed in a period-appropriate navy coat"). O espaço que sobra fica vazio. Traço da pessoa nunca sai.
const CAUDA_GENERICA_DA_FICHA_0412 = /;\s*(?:a real (?:person|living)|period look:|drawn in the film's own look|natural skin|the same character design)[^;]*$/iu
export function semTocoNaFicha0412(nucleo: string, ficha: string | undefined): string {
  if (!FRASE_INTEIRA_NO_TEXTO_CURTO_0412 || !ficha) return nucleo
  const id = /Identity: ([^]*?)\. /u.exec(nucleo)
  const m = id ? CAUDA_GENERICA_DA_FICHA_0412.exec(id[1]) : null
  if (!id || !m || Array.from(m[0].replace(/^;\s*/u, '')).length >= 32) return nucleo
  // partida: na ficha inteira a mesma cláusula continua (o que vem depois do toco não é "; " nem o fim). A ficha pode ter perdido antes a cláusula de estilo
  // (N4-b (2)), então o toco é procurado nela, não o começo
  const k = ficha.indexOf(m[0])
  if (k < 0 || /^[\s.]*(?:;|$)/u.test(ficha.slice(k + m[0].length))) return nucleo
  return nucleo.slice(0, id.index) + 'Identity: ' + id[1].slice(0, m.index) + nucleo.slice(id.index + 10 + id[1].length)
}

// ═══ KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412 (N4-b) [CEO 04/12; varredura V1 e munição V5 do Gemini, 243 planos reais] ═══
// O texto curto do Kling 4 / Gemini Omni saía com frase cortada no meio em 20 cenas de 8 filmes (todas reproduzidas na main 369b735a8):
//  (1) a pessoa do elenco ("Visible:") cortada por take(): "…live action, natura." (07f13732, as 4 cenas) — agora em fronteira;
//  (2) a ficha cortada dentro do parêntese do estilo: "drawn in the film's own look (stylized 3D animated film look, soft rounded shapes," (50a39117,
//      f08cbcdf, 0459d081, 9e60de01: 11 planos) — a cláusula só repete o meio que a frente já diz ("3D animated film."): sai da ficha e da ação; e
//      o corte nunca deixa "(" sem ")"; "; " conta como fronteira;
//  (3) a ficha em várias frases vinda dentro da ação (9e60de01 c3, "Its body is rounded… It wears…") — com (2) cabe inteira;
//  (4) o corte por palavra deixava o adjetivo sem o substantivo ("looking shocked at a digital", "surrounded by multiple stock market", "holding a
//      traditional"): o sintagma sem núcleo sai, e a oração que fica com uma palavra só volta à vírgula;
//  (5) o compactador do texto longo (1800/650) começava a cauda no meio da palavra quando ela não tinha ". ": "cross all scenes" (31846bbc c1) e
//      "g on it is intentionally out of focus" (Filme 2 de 04/12) — agora começa na oração seguinte.
// false = byte a byte a main 369b735a8.
const FUNCAO_0412 = /^(?:the|a|an|of|to|into|onto|in|on|at|by|for|from|with|without|through|over|under|across|toward|towards|behind|near|upon|beside|between|among|around|inside|outside)$/iu
const PROXIMA_ABRE_0412 = /^(?:to|into|onto|in|on|at|by|for|from|with|without|through|over|under|across|toward|towards|behind|near|upon|beside|between|among|around|inside|outside|and|or|while|as|that|which|who|where|when)$/iu
/** O corte por palavra que parou no meio de um sintagma ("at a digital" de "at a digital screen") volta ao começo dele. */
function semModificadorOrfao0412(porPalavra: string, texto: string, limite: number): string {
  if (!/^\s+[\p{L}\p{N}]/u.test(texto.slice(porPalavra.length))) return porPalavra // o corte caiu em pontuação: o sintagma acabou
  // a palavra seguinte abre outro sintagma ("holding a smartphone | in a dimly lit café", 657ad797): o de antes está inteiro
  if (PROXIMA_ABRE_0412.test(texto.slice(porPalavra.length).trimStart().split(/[\s,.;:!?]/u)[0] ?? '')) return porPalavra
  const palavras = porPalavra.split(' ')
  let ini = -1
  for (let i = Math.max(1, palavras.length - 4); i < palavras.length; i++) if (FUNCAO_0412.test(palavras[i])) { ini = i; break }
  if (ini < 0) return porPalavra
  const r = palavras.slice(0, ini).join(' ').replace(/[\s,;:—-]+$/u, '')
    .replace(/,\s*\S+$/u, '') // a oração de uma palavra só ("…, surrounded by multiple stock market")
    .replace(/[\s,;:—-]+$/u, '')
  return Array.from(r).length >= limite * 0.4 ? r : porPalavra
}
/** O corte nunca deixa "(" sem ")": o parêntese com conteúdo fecha (a ficha da mãe do 06a81dc2 fica); vazio, ou só a introdução do estilo, sai. */
function semParenteseAberto0412(s: string): string {
  const abre = s.lastIndexOf('(')
  if (abre < 0 || s.indexOf(')', abre) >= 0) return s
  const dentro = s.slice(abre + 1).replace(/[\s,;:—-]+$/u, '')
  if (Array.from(dentro).length >= 3 && !/drawn in the film's own look\s*$/iu.test(s.slice(0, abre))) return `${s.slice(0, abre + 1)}${dentro})`
  return s.slice(0, abre).replace(/[\s,;:—-]+$/u, '').replace(/;?\s*drawn in the film's own look$/iu, '').replace(/[\s,;:—-]+$/u, '')
}
/** As cláusulas da MESMA pessoa ("appearance anchors: …", "a real person filmed …") não são outra pessoa: o elenco se separa por "; ", e a
 *  ficha também — o orçamento ia dividido por 3 e cada pedaço saía cortado ("weary fath", "facia", "acti" no d8bb27ad; "She has ;" no 9236db50,
 *  a frase "She has sharp green eyes…" cortada no "has"). */
const CONTINUA_A_PESSOA_0412 = /^(?:appearance anchors:|dressed for the role:|period look:|facial hair as written:|a real (?:person|living)|drawn in the film's own look|the same character design|exactly as the author wrote)/iu
export function pessoasDoElenco0412(lista: string): string[] {
  const out: string[] = []
  for (const s of lista.split('; ')) {
    if (out.length && CONTINUA_A_PESSOA_0412.test(s.trim())) out[out.length - 1] += `; ${s}`
    else out.push(s)
  }
  return out
}
/** A cláusula de estilo da ficha ("; drawn in the film's own look (stylized 3D animated film look, …), the same character design in every scene"). */
const ESTILO_NA_FICHA_0412 = /;?\s*drawn in the film's own look \([^()]*\)(?:,\s*the same character design in every scene)?/giu

/** KINEO-LUGAR-CEDE-A-ACAO-1111 — o texto cabe no limite, ou o corte cai em fronteira de frase/oração (a mesma régua de cortaEmFronteira: ≥ 60 % do limite). */
export function caiEmOracao(texto: string, limite: number): boolean {
  const cps = Array.from(texto)
  if (cps.length <= limite) return true
  const cabe = cps.slice(0, limite).join('')
  const frase = cabe.lastIndexOf('. ')
  const porFrase = frase >= 0 ? cabe.slice(0, frase + 1) : ''
  const partes = cabe.split(/,\s*/)
  partes.pop()
  const porOracao = partes.join(', ').replace(/[\s,;:—-]+$/u, '')
  return Math.max(Array.from(porFrase).length, Array.from(porOracao).length) >= limite * 0.6
}

/** KINEO-SEM-PROTECAO-GUARDA-ACAO-0312 [CEO 03/12, N3-a] — sem "no readable text" no prompt, a época sai da ação (era duplicada) e a ação passa pelo
 *  mesmo resgate do prompt com proteção (não cai no corte por causa da ficha). false = byte a byte o de 03/12 (d28f26db6). */
export const SEM_PROTECAO_GUARDA_ACAO_0312: boolean = true // desligar = false

// ═══ KINEO-LUGAR-E-ACAO-PRIMEIRO-0312 [CEO 03/12, N3-f; docs/semana-3/ENSAIO-N2-PRODUCAO-0312.md] ═══
// Ensaio do N2 em produção (d28f26db6, Mary Celeste, dry-run 04/12 02:25 UTC): no texto curto do Kling 4 a ficha com a roupa do papel levava os
// 220 caracteres dela e a ação ficava com o piso de 50 — que o enchimento do começo da cena ocupava. Cena 1 (439): "Captain Elena Ward, dressed
// in a period-appropriate navy coat," e nada de "steps onto the weathered deck of the Mary Celeste"; cena 3 (449): só "final moment of the story,
// a different place and angle from the opening", sem ajoelhar nem lanterna. O teto não sobe (424 de núcleo: 512 − a referência do montador −
// a cauda da boca). Quando a ação não cabe inteira, a prioridade muda: (1) sai da ação o enchimento (a frase genérica do último plano e a roupa
// aposta ao sujeito, que a ficha já veste com a roupa do papel); (2) a ficha encurta ("exactly as the author wrote" sai, a roupa do papel fica
// na 1ª cláusula, o "period look" sai quando a época já vai na frente, a linha fotorreal fica sem a cauda); (3) a 1ª frase da ação entra inteira;
// a ficha curta vai inteira (só sai enchimento, nunca traço da pessoa) e a ação leva o resto. Só entra quando o corte de antes perdeu a 1ª oração
// da ação (o verbo e o lugar) e a troca a devolve; nos outros casos, byte a byte o de antes. false = byte a byte o N3-a.
export const LUGAR_E_ACAO_PRIMEIRO_0312: boolean = true // desligar = false
/** A ação sem o enchimento do começo: a frase genérica do último plano e a roupa aposta ao sujeito (quando a ficha veste a roupa do papel). */
export function semEnchimentoDaAcao0312(acao: string, ficha: string): string {
  if (REGUA_DO_VERBO_E_LUGAR_0412) {
    let a = acao.replace(FINAL_GENERICO_0412_RE(), '').replace(FECHO_MESMO_LUGAR_RE_2612, '')
    a = a.replace(APOSTO_DE_ROUPA_0412_RE, (tudo, sujeito: string, aposto: string) => (apostoRepeteRoupa0412(aposto, ficha) ? `${sujeito} ` : tudo))
    a = a.trim()
    return a ? a.charAt(0).toUpperCase() + a.slice(1) : a
  }
  let a = acao.replace(/^final moment of the story, a different place and angle from the opening shot, showing how it ends[,.]?\s*/i, '')
  if (/dressed for the role:/i.test(ficha)) a = a.replace(/^([^,.;]{2,60}?),\s*(?:dressed in|clad in|wearing)\s+[^,.;]+,\s*/i, '$1 ')
  a = a.trim()
  return a ? a.charAt(0).toUpperCase() + a.slice(1) : a
}
/** A 1ª oração da ação já limpa (até a 1ª vírgula ou ponto depois de 15 caracteres): é onde moram o verbo e o lugar da frase do roteiro. true =
 *  o corte `cortada` não a guarda. */
export function perdeuAPrimeiraOracao0312(acao: string, cortada: string, ficha: string, fraseInteira = false): boolean {
  if (REGUA_DO_VERBO_E_LUGAR_0412) {
    // N3-j: com o sujeito obrigatório trocado de lugar, a régua é a 1ª frase de ação INTEIRA (sem a roupa aposta), não só o núcleo
    const limpa0412 = semEnchimentoDaAcao0312(acao, ficha)
    const nucleo = fraseInteira ? semAposto0412((/^[\s\S]{15,}?[.!?](?=\s|$)/u.exec(limpa0412)?.[0] ?? limpa0412).replace(/[.!?]$/, '')).trim() : verboELugar0412(limpa0412)
    return !!nucleo && !semAposto0412(semEnchimentoDaAcao0312(cortada, ficha)).includes(nucleo)
  }
  const limpa = semEnchimentoDaAcao0312(acao, ficha)
  const oracao = (/^[\s\S]{15,}?(?=[,.;!?](?:\s|$))/u.exec(limpa)?.[0] ?? limpa).trim()
  return !!oracao && !semEnchimentoDaAcao0312(cortada, ficha).includes(oracao)
}

// ═══ KINEO-REGUA-DO-VERBO-E-LUGAR-0412 [CEO 04/12, N3-g; volta do Gemini no Pedido BC, docs/semana-3/REVISAO-PEDIDO-BC-669516099-0412.md] ═══
// Três defeitos do N3-f provados por execução: (1) a roupa aposta ao sujeito saía sempre que a ficha tinha "dressed for the role:" — e levava junto
// o que o autor escreveu ("Elena, wearing her dead father's red scarf, walks…" saía sem o cachecol); agora só sai a roupa aposta que repete a
// cláusula do papel (robes ~ robe, coat ~ coat) ou o enchimento do planejador ("period-appropriate …"). (2) A régua era "a 1ª frase inteira
// entrou": sem vírgula na frase ("Clara Bennett rushes across the shattered hospital ward as dust falls…"), a troca já trazia verbo e lugar e era
// abortada (S2 1943 e S4 1885, cena 1). A régua agora é o NÚCLEO: sujeito + verbo + lugar, a frase sem a roupa aposta, até a 1ª vírgula ou a 1ª
// oração de tempo ou de lugar ("as", "while", "where"…). (3) A frase genérica do último plano vem da constante FINAL_DIFERENTE_DA_ABERTURA, com qualquer [,.:;] entre
// as partes e no fim (com ":" sobrava ": " órfão; com ";" a ação da cena 3 sumia). false = byte a byte o N3-f (669516099).
export const REGUA_DO_VERBO_E_LUGAR_0412: boolean = true // desligar = false
/** KINEO-SUJEITO-DEPOIS-DA-ACAO-0412 [CEO 04/12, N3-j] — com o sujeito obrigatório no plano ("Main subject clearly visible in frame: …") e a época na
 *  frente, a 1ª frase de ação vai antes do sujeito também no texto curto do Kling 4. false = byte a byte o de antes. */
export const SUJEITO_DEPOIS_DA_ACAO_0412: boolean = true // desligar = false
const APOSTO_DE_ROUPA_0412_RE = /^([^,.;]{2,60}?),\s*((?:dressed in|clad in|wearing)\s+[^,.;]+),\s*/i
const FINAL_GENERICO_0412_RE = () => new RegExp(`^${FINAL_DIFERENTE_DA_ABERTURA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/, /g, '[,.:;]\\s*')}[,.:;]?\\s*`, 'i')
const PALAVRA_VAZIA_0412 = new Set(['dressed', 'clad', 'wearing', 'with', 'and', 'the', 'her', 'his', 'their', 'its', 'that', 'this', 'from', 'into', 'over', 'dark', 'light', 'black', 'white', 'grey', 'gray', 'heavy', 'long', 'short', 'old', 'new', 'worn', 'plain', 'simple', 'full', 'role'])
const raiz0412 = (p: string) => p.toLowerCase().replace(/'s$/, '').replace(/s$/, '').replace(/e$/, '') // robes ~ robe, coats ~ coat
/** A roupa aposta repete a do papel (uma palavra de conteúdo em comum, pela raiz) ou é enchimento de época do planejador. */
export function apostoRepeteRoupa0412(aposto: string, ficha: string): boolean {
  if (/\bperiod[- ](?:appropriate|accurate|correct|typical|style)\b/i.test(aposto)) return true
  const papel = /dressed for the role:\s*([^;]+)/i.exec(ficha)?.[1]
  if (!papel) return false
  const raizes = (s: string) => new Set((s.match(/[a-z][a-z'-]{3,}/gi) ?? []).map(raiz0412).filter((r) => r.length >= 3 && !PALAVRA_VAZIA_0412.has(r)))
  const doPapel = raizes(papel)
  return [...raizes(aposto)].some((r) => doPapel.has(r))
}
/** A ação sem nenhuma roupa aposta ao sujeito (só para medir o núcleo, nunca para o texto). */
const semAposto0412 = (s: string) => s.replace(APOSTO_DE_ROUPA_0412_RE, '$1 ').replace(/^([^,.;]{2,60}?),\s*(?:dressed in|clad in|wearing)\s+[^,.;]+,?\s*$/i, '$1 ')
/** O núcleo da 1ª frase: sujeito + verbo + lugar, até a 1ª vírgula ou oração de tempo depois de 15 caracteres. */
export function verboELugar0412(acao: string): string {
  const frase = semAposto0412((/^[\s\S]{15,}?[.!?;](?=\s|$)/u.exec(acao)?.[0] ?? acao).replace(/[.!?;]$/, ''))
  return (/^[\s\S]{15,}?(?=,|\s(?:as|while|when|where|because|until|before|then)\s)/iu.exec(frase)?.[0] ?? frase).trim()
}
/** A ficha do texto curto quando falta espaço: sem "exactly as the author wrote", a roupa do papel na 1ª cláusula, sem o "period look" (a época já
 *  vai na frente), a linha fotorreal sem a cauda. */
export function fichaCurtaDoTextoCurto0312(ficha: string, epocaNaFrente: boolean, roupaInteira = false): string {
  let f = ficha.replace(/,?\s*exactly as the author wrote/gi, '')
  if (!roupaInteira) f = f.replace(/(dressed for the role: [^,;]+)[^;]*/i, '$1')
  if (epocaNaFrente) f = f.replace(/;\s*period look: [^;]*/i, '')
  f = f.replace(/(a real person filmed in photorealistic live action)[^;]*/i, '$1')
  return f.replace(/\s{2,}/g, ' ').replace(/^[,;\s]+/, '').trim()
}
// KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012 [Item 17, Lista de 10 · V6: 0412-1035 c2 "logbook"] — quando a ficha longa (~214 chars)
// decepa o 3º objeto concreto no fim da 1ª frase da ação (", and an open logbook."), encurta a cauda secundária da ficha (respeitando
// piso mínimo que conserva cabelo e roupa principal) antes de cortar a ação. Nasce 'internal' (cliente externo e 'off' = byte a byte).
export type ModoOrcamentoFichaV6 = 'off' | 'internal' | 'public'
export const ORCAMENTO_FICHA_OBJETO_V6_1012: ModoOrcamentoFichaV6 = 'internal'
export const ORCAMENTO_FICHA_OBJETO_V6_1012_VERSAO = 'orcamento_ficha_objeto_v6_1012_v1'
export const PISO_FICHA_PRINCIPAL_V6 = 110
export const PISO_FICHA_ELENCO_V6 = 95
export const TETO_ACAO_PRIMEIRA_FRASE_V6 = 215
export const orcamentoFichaObjetoV6Ligado = (modo: ModoOrcamentoFichaV6, contaDaCasa: boolean): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasa === true)
export type OpcoesPromptCurtoKling4 = { contaDaCasa?: boolean; modoOrcamentoV6?: ModoOrcamentoFichaV6; gemini?: true /* KINEO-PLANO-DO-GEMINI-2612 — o orçamento do Gemini; ausente = o do Kling 4 */ }

const OBJETO_CONCRETO_CAUDA_V6_RE = /(?:,\s*(?:and|with|plus|beside|near|holding|carrying)|;\s*(?:and|with))\s+(?:(?:an?|the|her|his|their|its|two|three|several|\d+)\s+)?(?:[a-z][a-z'-]{1,18}\s+){0,2}[a-z][a-z'-]{2,}/iu

/** true quando o corte da 1ª frase da ação decepou um objeto concreto na cauda (ex.: ", and an open logbook"). */
export function perdeuObjetoDaPrimeiraFraseV6(acao: string, cortada: string, ficha: string): boolean {
  const limpa = semEnchimentoDaAcao0312(acao, ficha)
  const primeiraFrase = (/^[\s\S]{15,}?[.!?](?=\s|$)/u.exec(limpa)?.[0] ?? limpa).replace(/[.!?]$/, '').trim()
  if (!primeiraFrase) return false
  const cortadaLimpa = semEnchimentoDaAcao0312(cortada, ficha).replace(/[.!?]$/, '').trim()
  if (cortadaLimpa.includes(primeiraFrase)) return false
  const caudaPerdida = primeiraFrase.startsWith(cortadaLimpa) ? primeiraFrase.slice(cortadaLimpa.length) : primeiraFrase
  return OBJETO_CONCRETO_CAUDA_V6_RE.test(caudaPerdida)
}

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — leave room for Kling's keyframe directive inside its 512-code-point limit.

// Reserve the action before the provider truncates to its core budget. Keep
// camera / safety text outside this operation. Only unwrap our own templates.
function cartoonCore(prefix: string, actor: string, action: string, limit: number): string | null {
  const header = /^(?:Lead character: ([^.]+)\. |Main character in the foreground of this shot, clearly visible and doing the action: ([^.]+)\. Any animal or other character in this scene is secondary, smaller and beside [^.]+, never replacing [^.]+\. )/u.exec(action)
  if (!header || (!actor && header[1]) || /@(?:Image|Video|Audio)|<IMAGE_REF_|https?:/i.test(action)) return null
  const full = header[1] ?? header[2]
  const name = full.split(',')[0].trim()
  if (!name || name.length > 48) return null
  let rest = action.slice(header[0].length)
  const wrappers = /^(?:(?:Story continuity in every scene|Keep distinct designs): [^.]+\.\s*)+/u.exec(rest)?.[0] ?? ''
  rest = rest.slice(wrappers.length).trim()
  const beat = rest.split(/(?:Story continuity in every scene:|Keep distinct designs:|(?:9:16|16:9|1:1) (?:vertical|horizontal|square) framing|gentle child-friendly scene)/u)[0].replace(/[.,\s]+$/, '')
  if (!beat || !/\p{L}/u.test(beat)) return null
  const lengths = (s: string) => Array.from(s).length
  const lead = 'Lead character: ' + full + '. '
  const description = actor.replace(/^Identity: /,'').replace(/\.\s*$/,'')
  const duplicate = actor.startsWith('Identity: ') && (description === full || description.startsWith(full + '; drawn in the film'))
  const distinct = duplicate ? '' : actor
  // A second animal may get a long photographic anatomy template in a cartoon.
  // Retain the descriptive noun and any extra details, removing only boilerplate.
  const companion = distinct.replace(/, a[n]? ([a-z-]+) with realistic \1 anatomy and natural colours(?=[,.])/iu, '')
  const extras = (wrappers + rest.slice(beat.length).replace(/^[\s.,]+/u,'')).trim()
  const design = full.replace(/,? 3D cartoon character\b/g, '')
  const options = [
    lead + companion,
    'Lead character: ' + design + '. ' + companion,
    'Lead character: ' + design.split(/, /).slice(0,2).join(', ') + '. ' + companion,
  ]
  for (const who of options) {
    const core = prefix + who + beat
    if (lengths(core) > limit) continue
    const extra = extras ? core + '. ' + extras : core
    if (lengths(extra) <= limit) return extra
    const stable = extras.match(/(?:Story continuity in every scene|Keep distinct designs): [^.]+/g) ?? []
    return stable.reduce((s, part) => lengths(s + '. ' + part) <= limit ? s + '. ' + part : s,core)
  }
  // Never shorten the name to stand in for a whole design. If the whole
  // movement cannot fit, retain both actors but reclaim the duplicate space.
  return duplicate || companion !== distinct || header[2] ? prefix + lead + companion + beat : null
}

export function promptCurtoDoFilmeKling4(prompt: string, style: StyleAnchor, opcoes?: OpcoesPromptCurtoKling4): string {
  const gemini2612 = opcoes?.gemini === true // KINEO-PLANO-DO-GEMINI-2612
  const nucleoMax2612 = gemini2612 ? NUCLEO_DO_GEMINI_2612 : 410
  const rotulo2612 = (texto: string, limite: number) => cortaEmFronteira(texto, gemini2612 ? ROTULO_DO_GEMINI_2612 : limite)
  const v6Ativo = orcamentoFichaObjetoV6Ligado(opcoes?.modoOrcamentoV6 ?? ORCAMENTO_FICHA_OBJETO_V6_1012, opcoes?.contaDaCasa === true)
  const meio = { photoreal: 'Photoreal film', animated3d: '3D animated film', anime: 'Anime film', illustration: 'Illustrated film', noir: 'Black and white noir film' }[style.look]
  const medium = !style.doTexto0101 ? meio : meio + '. ' + (style.look === 'illustration' ? style.lookPhrase : style.lookPhrase.split('; ').at(-1))
  const take = (s: string, limit: number) => Array.from(s).slice(0, limit).join('')
  // KINEO-K4-ACAO-INTEIRA-1111 — a cláusula do elenco termina em ", seen from behind or in profile, face not readable. " no filme sem rosto
  // (lib/cinematic/elencoEpoca.ts CLAUSULA_ELENCO). O regex parava antes: o resto ficava na AÇÃO, e o resgate de espaço abaixo tomava
  // esse resto por "a ação" — a ação de verdade era cortada no teto (Pompeia 11/11, plano 3: "crumbling stones falling fr…").
  const cast = /(?:Named )?Characters? in this shot: (.+?) — clearly visible in frame(, seen from behind or in profile, face not readable)?\.?/i.exec(prompt) // KINEO-K4-PLANO-DA-SECAO-1111: era ".?" (qualquer caractere) — o ponto escapado
  const deCostas = !!cast?.[2] // KINEO-K4-ACAO-INTEIRA-1111
  // KINEO-PESSOA-DO-PEDIDO-1111 — a ficha termina no PONTO: "([^\n]+)" levava o sufixo inteiro do prompt clássico (moldura, "no readable
  // text…") para dentro da ficha, e o corte de 140 deixava "Identity: a young blonde woman … no readable text, letters, numbers, l."
  // KINEO-FICHA-INTEIRA-2912 — o ponto de "Dr. Rose" e o de "J. R. Stone" não fecham a ficha: ela saía só "Identity: Dr.", e a pessoa ia ao motor sem descrição
  const identity = /The same main character appears in this scene, consistent design: ((?:[A-Z]\.\s){0,3}[^\n]+?)(?:(?<!\b(?:Dr|Mr|Mrs|Ms|Mx|St|Jr|Sr|Prof|Mt|Sgt|Capt|Gen|Lt|Col|Rev|Fr|Sra|Dra))\.(?=\s|$)|$)/i.exec(prompt)
  // KINEO-K4-PLANO-DA-SECAO-1111 — a época em positivo (KINEO-EPOCA-POSITIVA-1111, "period piece set strictly in the year 79 AD") também
  // entra curta na frente; antes só "Period setting:" contava e a época sumia do plano do Kling 4.
  const period = /Period setting: [^.]+|period piece set strictly in [^:.,]+/i.exec(prompt)?.[0]
  const objectSafety = textSafetySuffix(prompt).replace(/^,\s*/, '')
  const noReadableText = NO_READABLE_TEXT_SUFFIX.replace(/^,\s*/, '')
  const originalTextDirections = [
    /\bNo readable text (?:anywhere in the scene:|or lettering anywhere in the frame;)[^.]+\.(?: If a phone appears,[^.]+\.)?/i.exec(prompt)?.[0],
    prompt.includes(noReadableText) ? noReadableText : '',
    objectSafety && prompt.includes(objectSafety) ? objectSafety : '',
  ].filter((s): s is string => !!s)
  let action = semOrdemNeutra2512(prompt).replace(/^Film visual medium: .+?\. /, '').replace(style.suffix, '') // KINEO-UMA-PESSOA-SO-2512: o plano curto guarda o espaço para a ação
  if (cast) action = action.replace(cast[0], '').replace(/^[,.\s]+/, '')
  action = action.replace(/The same main character appears in this scene, consistent design:[\s\S]*/i, '').trim()
  if (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && style.look !== 'photoreal') { // N4-b (2)/(3): a cláusula de estilo da ficha repete o meio da frente ("3D animated film.")
    if (identity) identity[1] = identity[1].replace(ESTILO_NA_FICHA_0412, '').trim()
    if (cast) cast[1] = cast[1].replace(ESTILO_NA_FICHA_0412, '').trim()
    action = action.replace(ESTILO_NA_FICHA_0412, '').replace(/\s{2,}/g, ' ').trim()
  }
  for (const direction of originalTextDirections) action = action.replace(direction, '').trim()
  // KINEO-PLANO-COM-ACAO-1111 [CEO 11/11, reprise dos 6 filmes] — o argentinossauro (e9418905, 6,5) saiu com os planos 2 e 3 IGUAIS e sem ação:
  // o planejador tinha escrito o gancho ("a measuring tape alongside it showing 35 meters, emphasizing its enormous size"), mas o espaço do
  // plano foi para (1) a ordem do protagonista ("The only person in this shot is the same main character (the dinosaur, …); any other person
  // described below is replaced by this same character.") — que repete a ficha, já dita em "Identity:"/"Visible:" — e (2) o look do meio
  // repetido ("stylized 3D animated film look, …, not photorealistic."). E no vizinho o sujeito obrigatório ("Main subject clearly visible in
  // frame: a new palace.") virava a 1ª frase e a ação de verdade caía no corte. Agora: com ficha no plano, a ordem do protagonista sai; o look
  // do meio sai da ação; o sujeito obrigatório vai DEPOIS da 1ª frase de ação.
  const lookDoMeio = /^Film visual medium: (.+?)\. /.exec(prompt)?.[1]
  if (lookDoMeio) action = action.split(`${lookDoMeio}.`).join(' ').replace(/\s{2,}/g, ' ').trim()
  if (identity || cast) action = action.replace(/The only person in this shot is the same main character \((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\); any other person described below is replaced by this same character\.\s*/gu, '').trim()
  const sujeitoNaFrente = /^(Main subject clearly visible in frame: [^.]+\.)\s+([^.]+[.!?])/u.exec(action)
  if (sujeitoNaFrente && !/^(?:Main subject|Visible|Identity|Named character)/u.test(sujeitoNaFrente[2])) action = `${sujeitoNaFrente[2]} ${sujeitoNaFrente[1]}${action.slice(sujeitoNaFrente[0].length)}`
  // KINEO-QUALIDADE-TODOS-MOTORES-2910 — a long inherited costume must not displace the person/object action.
  const visible = (totalBudget: number) => cast && (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 ? pessoasDoElenco0412(cast[1]) : cast[1].split('; ')).map((person, idx, people) => { // N4-b (1)
    const relation = /holding the (?:glowing )?teddy bear|beside the bicycle|with the hat/i.exec(person)?.[0]
    const avail = Math.max(0, totalBudget - 2 * (people.length - 1))
    // KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012: com 2+ fichas no elenco, encurta a ficha secundária primeiro (60% protagonista / 40% secundários)
    const budget = v6Ativo && people.length >= 2
      ? (idx === 0 ? Math.min(person.length, Math.floor(avail * 0.6)) : Math.max(0, Math.floor((avail - Math.min(people[0].length, Math.floor(avail * 0.6))) / (people.length - 1))))
      : Math.max(0, Math.floor(avail / people.length))
    if (!relation || person.length <= budget) return FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && person.length > budget ? cortaEmFronteira(person, budget).replace(/[\s,;:—-]+$/u, '') : take(person, budget) // N4-b (1): era take() — "natura."
    const description = take(person.replace(relation, '').trim(), Math.max(0, budget - relation.length - 2)).replace(/\s+\S*$/, '').replace(/[,; ]+$/, '')
    return `${description}, ${relation}`
  }).join('; ')
  const who = (budget: number) => cast ? `Visible${deCostas ? ', seen from behind' : ''}: ${FRASE_INTEIRA_NO_TEXTO_CURTO_0412 ? String(visible(budget)).replace(/[\s.,;]+$/u, '') : visible(budget)}. ` : identity ? `Identity: ${cortaEmFronteira(identity[1], budget, false).replace(/[.,;\s]+$/, '')}. ` : '' // KINEO-PESSOA-DO-PEDIDO-1111: corte em fronteira, era take(identity[1], budget) // KINEO-K4-ACAO-INTEIRA-1111: o "de costas" curto, junto da ficha
  // KINEO-PESSOA-DO-PEDIDO-1111 — 657ad797: a ficha do cliente (pele, olhos, tranças, blusa creme, calça preta, ~170 caracteres) caía no
  // corte de 140 e a roupa sumia; o dono quer cabelo e roupa antes do cenário. A ficha sem elenco vai até 220 (era 140).
  const identityBudget = gemini2612 ? FICHA_DO_GEMINI_2612 : cast ? 178 : 220 // KINEO-PLANO-DO-GEMINI-2612
  // KINEO-QUALIDADE-REGRESSOES-2910 — identity compaction removes the old tail.
  // Reserve space for text protection already present, just as for closed mouths;
  // otherwise a previously protected ticket can lose its direction at the provider.
  const compactTextProtection = /no readable text|no legible words/i.test(prompt)
    ? NO_READABLE_TEXT_SUFFIX.replace(' anywhere in the frame', '')
      + (/\bno subtitles\b/i.test(prompt) ? ', no subtitles' : '')
      + (/\bno watermarks?\b/i.test(prompt) ? ', no watermarks' : '')
      + (/screen is off or blurred/i.test(prompt) ? ', phone screen off or blurred' : '')
      + (/out of focus and unreadable/i.test(prompt) ? ', writing out of focus and unreadable' : '') : ''
  // The era is already at the front. Repeating it before the action consumes
  // the room reserved for the original text guard, especially with long casts.
  // KINEO-SEM-PROTECAO-GUARDA-ACAO-0312 [CEO 03/12, N3-a; revisão Gemini do Pedido BA, ressalva filmQuality.ts:142] — sem "no readable text" no prompt
  // a época ficava DUAS vezes (na frente e na ação) e a ação caía no corte (Arthur Hale 1912: 396 caracteres, nenhuma ação). A época curta já
  // vai na frente sempre que é época de verdade; a da ação sai sem depender da proteção de texto, e o ponto órfão que ficava ("Wide shot. . ") sai.
  if (period && (compactTextProtection || (SEM_PROTECAO_GUARDA_ACAO_0312 && !/historical era being narrated/i.test(period)))) {
    action = action.replace(period, '').replace(/^[,.\s]+/, '')
    if (SEM_PROTECAO_GUARDA_ACAO_0312) action = action.replace(/([.!?])\s+\.(?=\s|$)/u, '$1')
  }
  // KINEO-LUGAR-DO-PEDIDO-1111 — a frase longa da época ("…: every person, building, street, vehicle and object belongs to that exact time —
  // period clothing, … as it really looked then") sai INTEIRA da ação: a época curta já vai na frente; tirar só o começo deixava o resto
  // (": every person, building, street…") no plano do 2120f018 refeito.
  action = action.replace(/,?\s*(?:period piece set strictly in [^:]+)?:\s*(?:every person, building, street, vehicle and object belongs to that exact time[^]*?as it really looked then|only the things this shot describes, each exactly as it looked at that time)/giu, '').trim() // KINEO-CENA-SEM-GENTE-1411 (D) — + a trava curta do plano sem gente (lib/cinematic/personagemAjuste EPOCA_SEM_GENTE)
  // KINEO-ORIGEM-DO-ELENCO-0311 — o corte de 140-178 caracteres da ficha jogava a linha da origem fora: ela vai curta, na frente, com a marca que os juízes leem. Sem marca: byte a byte.
  const origensDaCena = [...new Set([...prompt.matchAll(/natural features of ([^.;,]+?) people/g)].map((m) => m[1]))] // KINEO-ORIGEM-DO-ELENCO-0311
  if (origensDaCena.length > 0) action = action.replace(/(?:The main person, if one is shown in this shot, is|The [a-z' -]+ in this shot (?:is|are)) [^.]+?natural features of [^.]+? people\.\s*/g, '').trim() // KINEO-ORIGEM-DO-ELENCO-0311
  // KINEO-PESSOA-DO-PEDIDO-1111 — o look repetido ("photorealistic, ultra-detailed.", já dito no meio) virava a "1ª frase da ação" no
  // corte e tomava o lugar da ação de verdade e da ficha. Sai da frente da ação.
  action = action.replace(/^(?:photorealistic, ultra-detailed\.\s*)+/i, '').trim()
  // KINEO-SUJEITO-DEPOIS-DA-ACAO-0412 [CEO 04/12, N3-j; docs/semana-3/ENSAIO-FILMES-DE-TESTE-N3-0412.md] — a troca do sujeito obrigatório (acima,
  // KINEO-PLANO-COM-ACAO-1111) só olhava o começo da ação ANTES de a época e o look saírem; com "Period setting: 1872, …" na frente, a âncora ^
  // falhava, "Main subject clearly visible in frame: a ghost ship in fog." ficava como 1ª frase, a régua do N3-g media o navio (que cabia) e a ação
  // de verdade ("A foggy night envelops the Mary Celeste as Captain Elena Ward steps aboard…") caía no corte (ensaio de 04/12 08:29, roteiros A e C).
  // Agora a troca se repete com a ação já limpa: a 1ª frase de ação vai na frente, o sujeito logo depois. false = byte a byte o de antes.
  let sujeitoTrocado0412 = false
  if (SUJEITO_DEPOIS_DA_ACAO_0412) {
    const sujeitoAinda = /^(Main subject clearly visible in frame: [^.]+\.)\s+([^.]+[.!?])/u.exec(action)
    if (sujeitoAinda && !/^(?:Main subject|Visible|Identity|Named character)/u.test(sujeitoAinda[2])) {
      action = `${sujeitoAinda[2]} ${sujeitoAinda[1]}${action.slice(sujeitoAinda[0].length)}`
      sujeitoTrocado0412 = true // a 1ª frase de ação entra inteira: a régua do N3-g, abaixo, mede a frase e não só o núcleo
    }
  }
  // KINEO-PESSOA-DO-PEDIDO-1111 (degrau 4) — a ficha do cliente que já diz a origem ("a … South African woman") dispensa a linha repetida
  // no plano do Kling 4 (66 caracteres para a luz e a tela). Os juízes leem a marca nos prompts cheios das cenas (free15GateServer
  // promptsDoClaim0311 = kling4_trial.scene_plan), que continuam com ela.
  const origemNaFicha = !!identity && !cast && origensDaCena.length === 1 && identity[1].includes(origensDaCena[0])
  const origemCurta = origemNaFicha ? '' : origensDaCena.length === 1 ? `Everyone shown has the natural features of ${origensDaCena[0]} people. ` : origensDaCena.length > 1 ? `People: ${origensDaCena.slice(0, 2).join(', ')}. ` : '' // KINEO-ORIGEM-DO-ELENCO-0311 — duas origens: sem a marca (o juiz só pergunta com uma)
  // KINEO-PESSOA-DO-PEDIDO-1111 (degrau 4) — a frase positiva da superfície ("Every screen glows with soft abstract light and colour.")
  // entrava só se sobrasse espaço (cenaKling4) e caiu com a ficha inteira: na prova, a tela do celular mostrou linhas de texto. Ela passa
  // a ser parte da proteção reservada (abaixo), como "no readable text".
  // KINEO-LUZ-DO-PEDIDO-1111 — a luz que o cliente pediu (a rota a põe em toda cena: "Lighting as the customer asked: …") vai curta, na frente,
  // junto do meio; a prova paga do 657ad797 saiu de noite com luminárias num pedido de sol pelas janelas.
  const luzPedida = /Lighting as the customer asked: ([^.]+)\./.exec(prompt)?.[1]?.trim()
  if (luzPedida) action = action.replace(/\s*Lighting as the customer asked: [^.]+\./g, '').trim()
  // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C) — o produto que a ideia descreveu (lib/cinematic/ideiaNaFicha: "The product shown is always this same one: …")
  // vai curto na frente, como o lugar; e, com ele, a frase da embalagem não pede cor lisa (a garrafa de vidro saía laranja/mostarda). Sem a
  // marca no prompt (interruptor desligado): byte a byte o de antes.
  const produtoDaIdeia = new RegExp(`${FRASE_PRODUTO_MARCA} (.+?)\\.(?=\\s|$)`).exec(prompt)?.[1]?.trim()
  if (produtoDaIdeia) action = action.replace(new RegExp(`\\s*${FRASE_PRODUTO_MARCA} .+?\\.(?=\\s|$)`), '').trim()
  const superficie = produtoDaIdeia ? fraseUnicaDeSuperficie(prompt).split(EMBALAGEM_COR_LISA).join(EMBALAGEM_DO_PRODUTO) : fraseUnicaDeSuperficie(prompt) // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C)
  if (superficie) action = action.split(superficie).join('').replace(/\s{2,}/g, ' ').trim()
  // KINEO-LUGAR-DO-PEDIDO-1111 — o lugar que o cliente pediu (a rota o põe em toda cena: "Setting as the customer asked: …") vai curto, na frente
  // KINEO-LUGAR-UNICO-1111 [CEO 11/11] — e o lugar do FILME (sem lugar no pedido, o único que as cenas citam) com o seu rótulo próprio
  const lugarPedido = /(?:Setting as the customer asked|Setting of this film): ([^.]+)\./.exec(prompt)?.[1]?.trim()
  if (lugarPedido) action = action.replace(/\s*(?:Setting as the customer asked|Setting of this film): [^.]+\./g, '').trim()
  // KINEO-LUGAR-DO-PEDIDO-1111 — a época sem época ("…the historical era being narrated", quando o pedido tem cara de época mas não tem ano) não
  // entra no plano, e a época de verdade corta em fronteira: o filme 2120f018 (11/11 17:00) saiu "…the historical era being narrat."
  const periodoUtil = period && !/historical era being narrated/i.test(period) ? cortaEmFronteira(period, 60).replace(/[.,;\s]+$/, '') : ''
  const prefix = `${medium}. ${periodoUtil ? periodoUtil + '. ' : ''}${lugarPedido && !produtoDaIdeia /* KINEO-IDEIA-FICHA-ASSUNTO-1211 (C): com o produto da ideia, o lugar cede (pessoa, produto e ação primeiro; o lugar já está na imagem-chave) */ ? `Place: ${rotulo2612(lugarPedido, 70).replace(/[.,;\s]+$/, '')}. ` : ''}${luzPedida ? `Light: ${rotulo2612(luzPedida, 90).replace(/[.,;\s]+$/, '')}. ` : ''}${produtoDaIdeia ? `Product: ${rotulo2612(produtoDaIdeia, 100).replace(/[.,;\s]+$/, '')}. ` : '' /* KINEO-IDEIA-FICHA-ASSUNTO-1211 (C) */}${origemCurta}` // KINEO-LUZ-DO-PEDIDO-1111
  // KINEO-PONTUACAO-SOLTA-1111 [CEO 11/11, ensaio da alavanca 2] — o que se tira da ação (época, superfície, lugar, luz) deixava pontuação órfã
  // no fim ("…flickering candlelight. , . no readable text" no plano 1 do 2120f018): a ação termina na sua última frase.
  action = action.replace(/([.!?])(?:\s*[,;:.])+\s*$/u, '$1')
  if (gemini2612) action = acaoLimpaDoGemini2612(action, origemCurta) // KINEO-PLANO-DO-GEMINI-2612
  let core = gemini2612 ? `${prefix}${action}${/[.!?]\s*$/u.test(action) || !action ? '' : '.'} ${who(identityBudget)}`.trimEnd() // a ação inteira antes da ficha
    : prefix + who(identityBudget) + action
  const fullTextProtection = originalTextDirections.length ? ' ' + originalTextDirections.join(gemini2612 ? '. ' : ' ') : ''
  const textProtectionBase = fullTextProtection && Array.from(core + fullTextProtection).length <= nucleoMax2612
    && !(style.look === 'animated3d' && compactTextProtection && !/no readable text|no legible words/i.test(fullTextProtection))
    ? fullTextProtection : compactTextProtection
  // KINEO-PESSOA-DO-PEDIDO-1111 (degrau 4) — com a frase positiva da superfície, as negativas que ela substitui (", writing out of focus
  // and unreadable", ", phone screen off or blurred") saem: dizem a mesma coisa em negação e tomavam o lugar da roupa da ficha.
  const textProtection = textProtectionBase && superficie && !textProtectionBase.includes(superficie)
    ? `${textProtectionBase.replace(', writing out of focus and unreadable', '').replace(', phone screen off or blurred', '').replace(/[\s,.]+$/, '')}. ${superficie}`
    : textProtectionBase
  let coreBudget = nucleoMax2612 - Array.from(textProtection).length // KINEO-PESSOA-DO-PEDIDO-1111: let — a ficha do cliente sem elenco ganha +14 (abaixo)
  if (style.look === 'animated3d') {
    core = cartoonCore(prefix, who(identityBudget), action, coreBudget) ?? core
  }
  // KINEO-SEM-PROTECAO-GUARDA-ACAO-0312 [N3-a] — sem proteção de texto (prompt sem "no readable text"), a ficha longa enchia o núcleo e o corte
  // final caía depois de "Wide shot.": a ação sumia (Arthur Hale 1912). Com ficha ou elenco, o mesmo resgate de sempre (ação com piso, ficha antes).
  if ((textProtection || (SEM_PROTECAO_GUARDA_ACAO_0312 && (identity || cast))) && Array.from(core).length > coreBudget) {
    // Restore safety without displacing the action that the old 410-char core
    // retained: trim verbose costume first, keeping the subject and relation.
    const firstAction = /^[\s\S]*?[.!?](?:\s|$)/.exec(action)?.[0] ?? action
    const firstActionLen = Array.from(firstAction.trim()).length
    const whoLabel = cast ? `Visible${deCostas ? ', seen from behind' : ''}: . ` : identity ? 'Identity: . ' : '' // KINEO-K4-ACAO-INTEIRA-1111: o orçamento conta o "de costas"
    const actionBudgetBase = Math.min(Array.from(firstAction).length, 150)
    const actionBudget = v6Ativo && cast && firstActionLen > 150 && perdeuObjetoDaPrimeiraFraseV6(action, cortaEmFronteira(action, 150), cast[1]) && (coreBudget - Array.from(prefix + whoLabel).length - Math.min(firstActionLen, TETO_ACAO_PRIMEIRA_FRASE_V6) - 1 >= PISO_FICHA_ELENCO_V6)
      ? Math.min(firstActionLen, TETO_ACAO_PRIMEIRA_FRASE_V6) + 1
      : actionBudgetBase
    const reducedIdentity = Math.max(0, Math.min(identityBudget, coreBudget - Array.from(prefix + whoLabel).length - actionBudget))
    // Action comes before the shortened costume on overflow; even a relation
    // clause that exceeds its nominal share cannot cut away the action's object.
    // KINEO-PESSOA-DO-PEDIDO-1111 — sem elenco ("Identity:" = a pessoa que o cliente descreveu), a ficha vem inteira ANTES da ação (o dono:
    // cabelo e roupa antes do cenário; 657ad797 perdeu a roupa) e a ação é que cai em fronteira, com piso de 50 caracteres.
    if (identity && !cast) {
      // o teto seguro do plano: 512 − a referência mais longa do montador ("Scene 5: text-directed shot, no new keyframe for this scene. ",
      // 61) − a cauda da boca (27) = 424 de núcleo + proteção; o 410 de sempre deixava 14 sem uso, e aqui eles vão para a ficha.
      coreBudget += 14
      // KINEO-LUGAR-DO-PEDIDO-1111 — cabelo e roupa antes do cenário (o dono): se a ficha inteira não cabe com o lugar na frente, o lugar sai
      const cabeAFicha = (pre: string) => coreBudget - Array.from(pre + whoLabel).length - 50 >= Array.from(identity[1]).length
      // KINEO-LUGAR-CEDE-A-ACAO-1111 [CEO 11/11: "o lugar cede à ação quando os dois não cabem"] — e cede também à AÇÃO: no plano 3 do 657ad797 o
      // "Place:" ficava e a ação era cortada no meio da oração ("…following a woman's face as her expression,"), sumindo o payoff ("transforms
      // from anticipation to joy"). O lugar só sai quando, com ele, o corte da ação cairia no meio da oração; corte em frase ou vírgula fica.
      const fichaComLugar = who(Math.max(0, Math.min(identityBudget, coreBudget - Array.from(prefix + whoLabel).length - 50)))
      const acaoInteiraComLugar = caiEmOracao(action, Math.max(0, coreBudget - Array.from(prefix + fichaComLugar).length))
      const pre = lugarPedido && (!cabeAFicha(prefix) || !acaoInteiraComLugar) ? prefix.replace(/Place: [^.]+\. /, '') : prefix
      const ficha = who(Math.max(0, Math.min(identityBudget, coreBudget - Array.from(pre + whoLabel).length - 50)))
      core = pre + ficha + cortaEmFronteira(action, Math.max(0, coreBudget - Array.from(pre + ficha).length))
      // KINEO-LUGAR-E-ACAO-PRIMEIRO-0312 [N3-f] — quando a ação não cabe inteira: o enchimento sai da ação, a ficha encurta e a 1ª frase da ação
      // (o verbo e o lugar do roteiro) entra inteira; só então o resto. Ação que já cabia: byte a byte o de antes.
      if (LUGAR_E_ACAO_PRIMEIRO_0312 && Array.from(action).length > coreBudget - Array.from(pre + ficha).length && perdeuAPrimeiraOracao0312(action, cortaEmFronteira(action, Math.max(0, coreBudget - Array.from(pre + ficha).length)), identity[1], sujeitoTrocado0412)) {
        const acao = semEnchimentoDaAcao0312(action, identity[1])
        const orcamento = coreBudget - Array.from(pre + whoLabel).length
        const cps = (s: string) => Array.from(s).length
        const fichaMedia = fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil, true) // a roupa do papel inteira, se couber com a ação inteira
        const fichaCurta = cps(fichaMedia) + cps(acao) <= orcamento ? fichaMedia : fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil)
        // a ficha curta vai inteira (só sai enchimento, nunca traço da pessoa: braids, blusa, barba ficam); a ação leva o resto, cortada em fronteira
        const montaFicha = (f: string) => `Identity: ${cortaEmFronteira(f, Math.min(identityBudget, cps(f)), false).replace(/[.,;\s]+$/, '')}. `
        let fichaQueCabe = montaFicha(fichaCurta)
        let cortadaNova = cortaEmFronteira(acao, Math.max(0, coreBudget - cps(pre + fichaQueCabe)))
        // KINEO-REGUA-DO-VERBO-E-LUGAR-0412 — escada: a ficha do N3-f (a média se a ação inteira cabe) → curta → curta sem a frase fotorreal genérica ("a real person filmed in
        // photorealistic live action": o "Photoreal film." da frente já diz). Fica o 1º degrau em que verbo e lugar entram; nenhum traço sai.
        if (REGUA_DO_VERBO_E_LUGAR_0412) {
          const curta = fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil)
          const degraus = [fichaCurta, curta, curta.replace(/;?\s*a real person filmed in photorealistic live action\s*(?=;|$)/i, '')]
          for (const f of degraus.filter((f, i, todos) => f && todos.indexOf(f) === i)) {
            fichaQueCabe = montaFicha(f)
            cortadaNova = cortaEmFronteira(acao, Math.max(0, coreBudget - cps(pre + fichaQueCabe)))
            if (!perdeuAPrimeiraOracao0312(action, cortadaNova, identity[1], sujeitoTrocado0412)) break
          }
        }
        // só troca quando ganha: a 1ª oração (verbo e lugar) entrou; senão fica o texto de antes
        if (!perdeuAPrimeiraOracao0312(action, cortadaNova, identity[1], sujeitoTrocado0412)) {
          core = pre + fichaQueCabe + cortadaNova
          if (textProtection.startsWith(',')) core = core.replace(/[.!?]\s*$/u, '') // "…around her, no readable text…" (era "her., no")
        }
      }
      // KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012 [Item 17, V6: 0412-1035 c2 "logbook"] — quando a 1ª oração coube mas o 3º objeto concreto
      // no fim da 1ª frase (", and an open logbook.") foi decepado porque a ficha comeu ~214 chars, sobe a escada da ficha curta e, se
      // preciso, encurta a cauda secundária respeitando PISO_FICHA_PRINCIPAL_V6 (cabelo + roupa principal ficam) para resgatar o objeto.
      if (v6Ativo) {
        const acaoAtualV6 = core.startsWith(pre) ? core.slice(pre.length).replace(/^Identity: [^.]*\.\s*/u, '') : cortaEmFronteira(action, Math.max(0, coreBudget - Array.from(pre + ficha).length))
        if (perdeuObjetoDaPrimeiraFraseV6(action, acaoAtualV6, identity[1])) {
          const cps = (s: string) => Array.from(s).length
          const acaoLimpaV6 = semEnchimentoDaAcao0312(action, identity[1])
          const primeiraLimpaLen = cps((/^[\s\S]{15,}?[.!?](?=\s|$)/u.exec(acaoLimpaV6)?.[0] ?? acaoLimpaV6).trim())
          const curtaV6 = fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil)
          const curtaSemReal = curtaV6.replace(/;?\s*a real person filmed in photorealistic live action\s*(?=;|$)/i, '').trim()
          const jaTemRoupaAntes = /\b(?:coat|jacket|shirt|blouse|dress|sweater|robe|robes|uniform|suit|cloak|tunic|hoodie|vest|trousers|pants|jeans|skirt|apron|gown)\b/i.test(curtaSemReal.split(';')[0] ?? '')
          const curtaSemPapel = jaTemRoupaAntes ? curtaSemReal.replace(/;\s*dressed for the role:[^;]*/i, '').trim() : curtaSemReal
          const pisoEfetivo = Math.min(cps(curtaSemPapel || curtaSemReal || identity[1]), PISO_FICHA_PRINCIPAL_V6)
          const espacoParaFicha = Math.max(pisoEfetivo, Math.min(identityBudget, coreBudget - cps(pre + whoLabel) - primeiraLimpaLen))
          const caudaCortada = cortaEmFronteira(curtaSemPapel || curtaSemReal || curtaV6 || identity[1], espacoParaFicha, false).replace(/[.,;\s]+$/, '')
          const degrausV6 = [fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil, true), curtaV6, curtaSemReal, curtaSemPapel, caudaCortada]
            .filter((f, i, todos) => !!f && todos.indexOf(f) === i)
          for (const f of degrausV6) {
            const fichaV6 = `Identity: ${cortaEmFronteira(f, Math.min(identityBudget, cps(f)), false).replace(/[.,;\s]+$/, '')}. `
            const acaoResgatada = cortaEmFronteira(acaoLimpaV6, Math.max(0, coreBudget - cps(pre + fichaV6)))
            if (!perdeuObjetoDaPrimeiraFraseV6(action, acaoResgatada, identity[1])) {
              core = pre + fichaV6 + acaoResgatada
              break
            }
          }
        }
      }
    } else core = prefix + firstAction + ' ' + who(reducedIdentity) + action.slice(firstAction.length)
  }
  // KINEO-K4-PLANO-DA-SECAO-1111 — o corte do núcleo cai em FRONTEIRA (frase ou oração), nunca no meio da palavra: era take(core,
  // coreBudget), que deixava "consistent color g" e decapitava proibição (a lição do "menino da bolha", 27/08).
  const nucleo = semTocoNaFicha0412(cortaEmFronteira(core, coreBudget), cast ? undefined : identity?.[1])
  // N4-b: o núcleo que termina em ponto não leva a vírgula da proteção ("…live action., no readable text" → "…live action. no readable text")
  if (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && /[.!?]\s*$/u.test(nucleo) && /^,\s*/u.test(textProtection)) return `${nucleo.trimEnd()} ${textProtection.replace(/^,\s*/u, '')} Mouth closed, no speaking.`
  return `${nucleo}${textProtection} Mouth closed, no speaking.`
}

/** KINEO-FICHA-INTEIRA-2912 — o começo da ficha em que `de` cai, ou o próprio `de`. A cauda que começava no meio dela levava ao motor uma pessoa sem nome ("…, a warm smile, wearing a blue jacket; origin: …"),
 *  e quem tira a ficha de quem não está no plano não a reconhecia. */
function comecoDaFicha2912(texto: string, de: number, fichas?: readonly string[]): number {
  let pos = 0
  for (const t of trechosDaFichaDoPlano(texto, fichas)) {
    const a = texto.indexOf(t, pos)
    if (a < 0) continue
    if (a < de && de < a + t.length) return a
    pos = a + 1
  }
  return de
}
// KINEO-QUALIDADE-TODOS-MOTORES-2910 — retain complete tail sentences, including "Mouth closed, no speaking".
export function compactarTextoDoFilme(prompt: string, max: number, tailChars: number, fichas?: readonly string[] /* KINEO-FICHA-INTEIRA-2912 — as do elenco */): string {
  if (prompt.length <= max) return prompt
  const text = prompt.replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const tailOffset = Math.max(0, text.length - tailChars)
  const nextSentence = /[.!?] /.exec(text.slice(tailOffset))
  let tailStart = nextSentence ? tailOffset + nextSentence.index + 2 : tailOffset
  if (!nextSentence && FRASE_INTEIRA_NO_TEXTO_CURTO_0412) { // N4-b (5): sem ". " na janela, a cauda começa na oração seguinte, nunca no meio da palavra ("cross all scenes")
    const fronteira = /, /.exec(text.slice(tailOffset)) ?? / /.exec(text.slice(tailOffset))
    if (fronteira) tailStart = tailOffset + fronteira.index + fronteira[0].length
  }
  const partir = (de: number) => {
    const tail = text.slice(de), prefix = text.slice(0, Math.max(0, max - tail.length - 1))
    return { tail, prefix, end: Math.max(prefix.lastIndexOf('. '), prefix.lastIndexOf('! '), prefix.lastIndexOf('? ')) }
  }
  const comoAntes = partir(tailStart), comAFicha = partir(comecoDaFicha2912(text, tailStart, fichas)) // KINEO-FICHA-INTEIRA-2912 — a ficha vai inteira quando o começo da cena não perde frase nenhuma por isso
  const { tail, prefix, end } = comAFicha.end === comoAntes.end && comAFicha.tail.length < max ? comAFicha : comoAntes
  return `${end >= 0 ? prefix.slice(0, end + 1) + ' ' : ''}${tail}`
}

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — quality runs after the old 2.5 limit; enforce it once more on the final vector.
export function limitarPromptDoFilmeKling25(prompt: string, index: number): string {
  if (prompt.length <= 2500) return prompt
  const axis = kling25ShotAxis(index), tinha = ENQUADRAMENTO_CABE_2612 !== 'public' || prompt.includes(`${axis}. `) // KINEO-ENQUADRAMENTO-CABE-2612 — quem saiu sem enquadramento não ganha um no corte
  let body = prompt.replace(`${axis}. `, '')
  const period = /Period setting: [^.]+\./i.exec(body)?.[0]
  if (period) body = `${period} ${body.replace(period, '')}`
  return tinha ? `${axis}. ${compactarTextoDoFilme(body, 2500 - axis.length - 2, 900)}` : compactarTextoDoFilme(body, 2500, 900)
}

// KINEO-CENA-ACAO-LADO-3110 — "quase igual": as palavras de conteúdo (≥ 4 letras, fora a moldura comum) de uma cena cobrem ≥ 60%
// das da outra. Plano de abertura e de fecho com o mesmo cenário e o mesmo sujeito = a repetição que o revisor marca.
const MOLDURA_COMUM = new Set(['shot', 'camera', 'slow', 'push', 'tracking', 'cinematic', 'light', 'lighting', 'mood', 'scene', 'frame', 'framing', 'with', 'from', 'into', 'that', 'this', 'their', 'over', 'under', 'film', 'visual', 'medium', 'photorealistic', 'realistic', 'detailed', 'ultra', 'mouth', 'closed', 'speaking', 'lower', 'third', 'clear', 'captions', 'text', 'logo', 'logos', 'vertical'])
function palavrasDoPlano(p: string): Set<string> {
  return new Set(String(p ?? '').toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !MOLDURA_COMUM.has(w)))
}
export function cenaQuaseIgual(a: string, b: string, ignorar: ReadonlyArray<string> = []): boolean {
  const fora = new Set(ignorar)
  const A = new Set([...palavrasDoPlano(a)].filter((w) => !fora.has(w))), B = new Set([...palavrasDoPlano(b)].filter((w) => !fora.has(w)))
  if (A.size < 4 || B.size < 4) return false
  let comuns = 0
  for (const w of A) if (B.has(w)) comuns++
  return comuns / Math.min(A.size, B.size) >= 0.6
}
export const FINAL_DIFERENTE_DA_ABERTURA = 'final moment of the story, a different place and angle from the opening shot, showing how it ends'

/** KINEO-FICHA-DO-AUTOR-MANDA-1411 [CEO 14/11, dry-run da Earhart] — 'off' = a camada de época não recebe as fichas do autor (byte a byte o de antes). */
export const FICHA_DO_AUTOR_MANDA_1411: 'off' | 'all' = 'all'

export function prepararQualidadeDoFilme(args: {
  presenca?: { elenco: readonly string[]; planos: ReadonlyArray<ReadonlyArray<string> | null> } | null // KINEO-QUEM-APARECE-2511 — ausente = o de sempre
  prompts: ReadonlyArray<string>; falas: ReadonlyArray<string>; contextoOriginal: string
  contextoFiltro: string | null | undefined; modo: ModoVisualDoElenco; tagFaceless: boolean
  style: StyleAnchor; elenco?: ReadonlyArray<FichaDePersonagem>; preservarElenco?: boolean
  kidsCartoon?: boolean; aplicarContrato?: boolean
  /** KINEO-PROTAGONISTA-SEEDANCE-0111 — repassado à camada elencoEpoca (aplicarElencoEEpoca). */
  elencoSemantico?: { nomes: ReadonlyArray<string>; protagonista: string; leitura?: ReadonlyArray<LeituraDaFicha> } | null
  /** KINEO-ORIGEM-DO-ELENCO-0311 — repassado à camada elencoEpoca (aplicarElencoEEpoca); ausente = byte a byte o de antes. */
  origemDoElenco?: Parameters<typeof aplicarElencoEEpoca>[0]['origemDoElenco']
  /** KINEO-HISTORIA-REAL-1411 — repassado à camada elencoEpoca (aplicarElencoEEpoca); ausente (anúncio, hollywood, herdado) = byte a byte o de antes. */
  historiaReal?: Parameters<typeof aplicarElencoEEpoca>[0]['historiaReal']
  /** KINEO-ELENCO-PROVA-DE-GENTE-1211 — repassado a elencoDoRoteiro e à camada elencoEpoca; ausente = byte a byte o de antes. */
  provaDeGente?: boolean
  /** KINEO-EPOCA-POR-CENA-2512 — repassado à camada elencoEpoca; ausente = a época do filme em todas as cenas. */
  epocaDaCena?: Parameters<typeof aplicarElencoEEpoca>[0]['epocaDaCena']
}) {
  const elenco = args.tagFaceless ? [] : args.preservarElenco
    ? [...(args.elenco ?? [])]
    : (() => { const base = args.elenco ?? elencoDoRoteiro(args.contextoOriginal, args.provaDeGente === true ? { generoDoNome } : false) /* KINEO-ELENCO-PROVA-DE-GENTE-1211 */; return conferirFichaLiteral(elencoComFichaLiteral(args.contextoOriginal, base), base, args.elencoSemantico).elenco })() // KINEO-PROTAGONISTA-SEEDANCE-0111 — a ficha semântica não é apagada por "night Pip"; sem elenco semântico = o juiz
  const contracted = args.prompts.map((prompt, indice) => args.aplicarContrato === false ? prompt
    : aplicarContrato(montarContrato({ indice, falaFinal: args.falas[indice] ?? '', promptFinal: prompt, palavraInteira: true })).promptCorrigido)
  // Only genuinely identical adjacent shots get a new axis; never change speech or scene duration.
  const variedAdj = contracted.map((p, i) => i > 0 && p === contracted[i - 1] && args.falas[i] !== args.falas[i - 1]
    ? aplicarEixoVisual(p, '', 'medium detail shot of the action described in this scene') : p)
  // KINEO-CENA-ACAO-LADO-3110 — revisor 30/10 (fd0a408e, Kling 4, árabe): a ÚLTIMA cena saiu o mesmo plano da primeira (homem na
  // escotilha) e o desfecho ficou só na legenda. A regra do desfecho (comDesfechoDaFala) só lê then/finally/depois — em árabe não
  // dispara. Aqui, em qualquer língua: a última cena quase igual à 1ª (mesmas palavras do plano) ganha o eixo do desfecho.
  // a moldura que TODAS as cenas carregam (estilo, ficha, época) não conta como repetição: só o que é próprio de cada cena (com ≥ 3 cenas).
  const molduraDoFilme = variedAdj.length >= 3 ? [...palavrasDoPlano(variedAdj[0])].filter((w) => variedAdj.every((q) => palavrasDoPlano(q).has(w))) : []
  const varied = variedAdj.map((p, i) => i > 0 && i === variedAdj.length - 1 && args.falas[i] !== args.falas[0] && cenaQuaseIgual(p, variedAdj[0], molduraDoFilme)
    ? (ENQUADRAMENTO_CABE_2612 !== 'public' || mudouDeLugar2612(variedAdj[0], p) ? aplicarEixoVisual(p, '', FINAL_DIFERENTE_DA_ABERTURA) : aplicarEixoVisual(p, '', FECHO_MESMO_LUGAR_2612)) : p) // KINEO-ENQUADRAMENTO-CABE-2612 — outro lugar só quando o roteiro muda de lugar
  // KINEO-QUALIDADE-TODOS-MOTORES-2910 — reserve room before elencoEpoca's 2500-char insertion gate.
  const withRoom = args.modo === 'presenter' || args.tagFaceless ? varied : varied.map(p => compactarTextoDoFilme(p, 1800, 650, elenco.map((f) => f.canonica)))
  const cast = aplicarElencoEEpoca({ ...args, prompts: withRoom, ...(FICHA_DO_AUTOR_MANDA_1411 === 'all' ? { fichasDoAutor: elenco.filter((f) => f.origem === 'autor' && f.tipo === 'humano' && String(f.canonica ?? '').trim()).map((f) => ({ nome: f.nome, canonica: f.canonica })) } : {}) }) // KINEO-FICHA-DO-AUTOR-MANDA-1411 — a aparência escrita pelo autor manda sobre a sorteada da camada de época
  const cenas = cenasDoElenco(cast.prompts, args.falas, elenco, false, args.presenca ?? null) // KINEO-QUEM-APARECE-2511
  const prompts = cast.prompts.map((prompt, i) => {
    let p = prompt
    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — an incomplete old snapshot authorizes a role/name, never a newly invented design.
    if (args.preservarElenco) for (const detected of cast.relato.elenco) {
      const frozen = elenco.find(f => f.nome.toLowerCase() === detected.nome.toLowerCase())
      if (detected.nomeado || frozen) p = p.split(detected.descricao).join(frozen?.canonica ?? detected.nome)
    }
    // Reuse the canonical source description, never cast the continuation again.
    for (const ficha of elenco.filter(f => cenas[i]?.nomes.includes(f.nome))) {
      const detected = cast.relato.elenco.find(e => mesmoPersonagem(e.nome, ficha.nome)) // KINEO-CITADO-NAO-AGE-0311 — era nome exato: "the woman" x "the mystery woman" (e "F. Kennedy" x "Kennedy") ficavam com DUAS descrições na mesma cena
      if (detected && detected.descricao !== ficha.canonica) p = p.split(detected.descricao).join(ficha.canonica)
      // KINEO-CONSISTENCIA-SER-3010 — ser não humano: a cena perde a descrição concorrente (fora do texto da ficha) e a ficha literal ganha o desenho fixo
      if (ficha.tipo !== 'humano') p = p.split(ficha.canonica).map((trecho) => semDescricaoConcorrente(trecho, ficha.nucleo)).join(ficha.canonica)
      if (!p.includes(ficha.canonica)) p += CLAUSULA_FICHA(canonicaComDesenhoFixo(ficha))
    }
    // KINEO-SUJEITO-DA-FALA-3010 — o assunto que a fala nomeia (Vênus) entra na cena que não o mostra; gente do elenco fica com a ficha
    if (args.modo !== 'presenter') p = args.provaDeGente === true ? comSujeitoDaFala(p, args.falas[i] ?? '', [...elenco.map(f => f.nome), ...cast.relato.elenco.map(e => e.nome)], true) : comSujeitoDaFala(p, args.falas[i] ?? '', [...elenco.map(f => f.nome), ...cast.relato.elenco.map(e => e.nome)]) // KINEO-IDEIA-FICHA-ASSUNTO-1211 (B) — ligado: o nome de referência ("from Africa") não vira o assunto do plano
    // KINEO-DESFECHO-3010 — a ÚLTIMA cena mostra o último acontecimento da fala (a festa do pijama), nunca volta ao começo
    if (args.modo !== 'presenter' && i === cast.prompts.length - 1) p = comDesfechoDaFala(p, args.falas[i] ?? '')
    p = comUniformeSemMarca(p, args.contextoOriginal) // KINEO-SEM-MARCA-3010
    return travarEstiloDoFilme(p, args.style)
  })
  return { prompts, elenco, style: args.style, cenas, relato: cast.relato }
}

// KINEO-SEM-MARCA-3010 [TRAVA 8.2 — vai do fundador 30/10 "estão todos autorizados"] — revisor 29/10 (Seedance 1.5): "Did
// Guardiola invent the false 9?" saiu com escudo do Barcelona, Rakuten e Adidas nas camisas — marca de terceiro no vídeo do
// cliente. O motor não tem negative_prompt ("no logo" desenha logo): a frase é POSITIVA e curta (cabe no orçamento do Kling 4),
// e só entra quando o pedido fala de clube/uniforme. Marca do PRÓPRIO cliente (anúncio) não dispara: a lista é de futebol/kit.
const CLUBE_OU_UNIFORME_RE = /\b(?:barcelona|bar[çc]a|real madrid|atl[eé]tico de madrid|manchester (?:united|city)|liverpool|chelsea|arsenal|tottenham|juventus|inter de mil[aã]o|milan|psg|paris saint-germain|bayern|borussia|flamengo|corinthians|palmeiras|s[aã]o paulo fc|santos fc|boca juniors|river plate|al[- ]nassr|al[- ]hilal|inter miami|messi|ronaldo|neymar|mbapp[eé]|guardiola|jerseys?|football kits?|soccer kits?|team kits?|camisas? d[eo] (?:time|clube)|camisetas? del (?:equipo|club))\b/i
export const UNIFORME_SEM_MARCA = ' Plain unbranded shirts and kits in solid team colours.'
export function comUniformeSemMarca(prompt: string, contexto: string): string {
  if (prompt.includes(UNIFORME_SEM_MARCA.trim())) return prompt
  return CLUBE_OU_UNIFORME_RE.test(`${contexto ?? ''} ${prompt}`) ? `${prompt.replace(/\s+$/, '')}${UNIFORME_SEM_MARCA}` : prompt
}

// KINEO-SUJEITO-DA-FALA-3010 — revisão de 30/10 (Kling 4, 1º filme, BR): "On Venus, the year ends before a single day does!" saiu
// sobre a etiqueta do cliente "[Pexels: stars and galaxy view]" — galáxia genérica, e Vênus some justo no fecho (FINAL_FRACO).
// Palavra comum que abre frase, pronome e quem já tem ficha não entram; fala com pronome de gente (he/she…) fica de fora
// (pessoa real não ganha "clearly visible" aqui — essa é a regra do elenco).
const NAO_SUJEITO = new Set(['The', 'And', 'But', 'This', 'That', 'These', 'Those', 'Its', 'You', 'Did', 'Does', 'What', 'Why', 'How', 'Who', 'Where', 'When', 'Then', 'Yes', 'Now', 'Here', 'There', 'Just', 'Even', 'Every', 'One', 'Our', 'Your', 'His', 'Her', 'Their', 'Today', 'Tomorrow', 'Yesterday', 'Wow', 'Imagine', 'Meet', 'Look', 'Watch', 'Follow', 'Subscribe', 'Fun', 'Fact', 'Day', 'Year'])
// KINEO-SUJEITO-LIMPO-0411 — claims reais de 01-04/11: "Texas and November", "Northwest and Flight", "Segunda and Guerra", "World and War", "Flannan and Isles", "Wagen and Motor", "São", "Tuesday", "German" na FRENTE do
// prompt do 1º filme. Aqui só se SUBTRAI: nada de reconstruir nome inteiro (reprovou 3 voltas em 04/11). O erro seguro é não inserir nada, porque o sujeito obrigatório semântico (sujeitoTodosMotores.ts) cobre o tema.
const ARTIGO_ANTES_0411 = /^(?:the|an?|os?|as|um|uma|uns|umas|el|la|los|las|un|una|unos|unas|le|les|une|il|lo|gli|der|die|das|den|dem|ein|eine)$/i
const ARTIGO_DEPOIS_0411 = /^(?:the|os?|el|la|los|las|le|les|il|der)\s/ // artigo logo depois prova que a palavra é nome ("In London the"); adjetivo pátrio nunca vem antes de artigo
const PREPOSICAO_INICIAL_0411 = new Set(['On', 'In', 'At', 'From', 'To', 'Near', 'Over', 'Inside', 'Em', 'No', 'Na', 'Nos', 'Nas', 'Para', 'De', 'Do', 'Da', 'En', 'Desde', 'Hacia', 'Dans', 'Sur', 'Vers'])
const DATA_0411 = new Set('january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro segunda terca quarta quinta sexta sabado domingo enero febrero marzo mayo junio julio septiembre octubre noviembre diciembre lunes martes miercoles jueves viernes janvier fevrier avril juin juillet aout septembre octobre novembre decembre lundi mardi mercredi jeudi vendredi samedi dimanche gennaio febbraio aprile maggio giugno luglio settembre ottobre dicembre lunedi martedi mercoledi giovedi venerdi sabato domenica januar februar marz juni juli oktober dezember montag dienstag mittwoch donnerstag freitag samstag sonntag jan feb mar apr jun jul aug sep sept oct nov dec fev abr mai ago set out dez ene dic gen sun'.split(' ')) // abreviações de mês; "sun" também é o astro: "the Sun" não disputa com Venus
const ALEMAO_0411 = /\b(?:und|nicht|ist|sind|einer?|einem|einen|eine|dem|auf|mit)\b/i // em alemão todo substantivo tem maiúscula: maiúscula não prova nome próprio ("Wagen and Motor")
/** O único nome próprio limpo e isolado que a fala cita no meio da frase ("On Venus,", "is Venus!"); na dúvida, nenhum. Nunca dois. */
// KINEO-IDEIA-FICHA-ASSUNTO-1211 (B) — filme pago "Jonathan" (12/11, Kling 4): "Jonathan lives on a tiny island, nearly 2,000 kilometres from
// Africa." virou "Africa clearly visible as the subject of this shot." e o plano saiu um mapa da África, sem penhasco nem mar. O nome regido por
// preposição de REFERÊNCIA (distância, comparação, origem: "from X", "away from X", "older than X", "bigger than X", "like X", "via X") é ponto de
// referência, não o assunto do plano: não entra, e por ter sido citado também não deixa outro nome sair sozinho (o assunto e a etiqueta da
// própria cena vencem). Regra pela palavra anterior, sem lista de lugares. Atrás de ELENCO_PROVA_DE_GENTE (o mesmo interruptor que chega aqui).
const REFERENCIA_NAO_SUJEITO_1211 = new Set(['from', 'than', 'like', 'unlike', 'via', 'beyond', 'versus', 'vs']) // KINEO-IDEIA-FICHA-ASSUNTO-1211
export function sujeitosDaFala(fala: string, referenciaNaoESujeito = false): string[] { // KINEO-IDEIA-FICHA-ASSUNTO-1211: referenciaNaoESujeito
  const t = String(fala ?? '')
  if (/\b(?:he|she|his|her|him|hers)\b/i.test(t) || ALEMAO_0411.test(t)) return []
  const out = new Set<string>(), citadas = new Set<string>()
  for (const m of t.matchAll(/(?<![\p{L}\p{N}'’])\p{Lu}[\p{L}\p{N}'’]+/gu)) {
    const crua = t.slice(0, m.index ?? 0), antes = crua.trimEnd(), depois = t.slice((m.index ?? 0) + m[0].length), resto = depois.trimStart()
    if (NAO_SUJEITO.has(m[0]) || DATA_0411.has(m[0].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase())) continue
    if (regrasDeLinguaLigadas() && marcaDeEstilo(m[0])) continue // KINEO-APARENCIA-DO-PEDIDO-1311 — "В стиле Пиксар" fala do look: "Пиксар clearly visible as the subject of this shot" saía no plano 4 (7f92fe17)
    // antes: só letra, número ou vírgula. Início de frase depois de ponto, emoji, aspas, travessão, hífen ou quebra de linha não conta.
    if (!/[\p{L}\p{N},;]$/u.test(antes) || crua.slice(antes.length).includes('\n')) continue
    // Conta ANTES dos filtros, inclusive o que eles descartam: "In 1912, the Titanic sank near Newfoundland" tem dois nomes, e o coadjuvante não pode sair sozinho como assunto.
    citadas.add(m[0])
    // KINEO-B4-MONTAGEM-1311 [CEO 13/11, fila b4] — Pompeia em russo (42bcd59f, nota 6): "Арену в Помпеях…" virou "Помпеях clearly visible as
    // the subject of this shot." O plano é escrito em inglês; um nome em outra escrita (cirílico, grego…) chega FLEXIONADO ("Помпеях" é o
    // locativo de Помпеи) e o motor não o lê como assunto. Só nome em letra latina vira assunto obrigatório. O de outra escrita CONTA como
    // citado (revisão da CEO, C7): numa fala russa, um nome latino solto não sai sozinho como assunto.
    if (regrasDeLinguaLigadas() && !/^\p{Script=Latin}[\p{Script=Latin}\p{N}'’]*$/u.test(m[0])) continue // KINEO-B4-MONTAGEM-1311
    if (!/^\p{Lu}\p{Ll}{2,}$/u.test(m[0])) continue
    const anterior = antes.split(/\s+/).pop()!.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    if (referenciaNaoESujeito && REFERENCIA_NAO_SUJEITO_1211.has(anterior.toLowerCase())) continue // KINEO-IDEIA-FICHA-ASSUNTO-1211 (B) — "from Africa" é referência
    // artigo antes ("the Roman") e maiúscula antes, por espaço, hífen ou vírgula ("World War", "Sexta-feira Santa", "Dallas, Texas"); preposição que abre a frase ("On Venus") é a única exceção.
    if (ARTIGO_ANTES_0411.test(anterior) || (/^\p{Lu}/u.test(anterior) && !PREPOSICAO_INICIAL_0411.has(anterior))) continue
    // depois: fim, pontuação ou artigo. Palavra minúscula ("Roman army"), maiúscula ("Northwest Flight"), número ("Flight 2501"), hífen ("Sexta-feira"), & ("Achados & Variedades") e vírgula + nome ("Dallas, Texas") não contam.
    if (/^[-‐‑]/.test(depois)) continue
    if (resto && !/^[^\S\n]*\n/.test(depois) && (/^[\p{L}\p{N}]/u.test(resto) ? !ARTIGO_DEPOIS_0411.test(resto) : /^[&+]|^[,;]\s*\p{Lu}/u.test(resto))) continue
    out.add(m[0])
  }
  return out.size === 1 && citadas.size === 1 ? [...out] : [] // outra maiúscula em qualquer ponto da fala = nenhum sai limpo; "X and Y" nunca mais
}
// KINEO-DESFECHO-3010 — revisão de 30/10 (Kling 4, 1º filme, US, nota 7): "At the mall, she buys a puppy and more... then a slumber
// party!" — a última cena seguiu a etiqueta "[Pexels: shopping mall puppy store]" e o filme acabou de volta na cozinha; a festa nunca
// apareceu. Regra do revisor: a última cena mostra o desfecho do pedido, não repete a anterior nem cai em paisagem genérica.
const PALAVRA_VAZIA = new Set(['then', 'that', 'this', 'with', 'from', 'into', 'more', 'some', 'they', 'them', 'their', 'there', 'what', 'when', 'where', 'which', 'while', 'very', 'really', 'just', 'even', 'only', 'also', 'before', 'after', 'does', 'have', 'been', 'will', 'your', 'ends', 'single', 'depois', 'quando', 'muito', 'mais', 'para', 'pela', 'pelo', 'como', 'entonces', 'luego', 'despues', 'después'])
/** O último acontecimento da fala: o trecho depois do último "then / finally / and then / … / depois / então / luego". */
export function desfechoDaFala(fala: string): string | null {
  const frases = String(fala ?? '').split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
  const ultima = frases[frases.length - 1] ?? ''
  const partes = ultima.split(/\.{3}|…|\b(?:and then|then|finally|at last|in the end|e então|então|depois|por fim|no fim|y luego|luego|al final|finalmente)\b/i)
  if (partes.length < 2) return null
  const trecho = partes[partes.length - 1].replace(/^[\s,;:—-]+|[\s.!?…]+$/g, '').trim()
  const palavras = trecho.split(/\s+/).filter(Boolean)
  return palavras.length >= 1 && palavras.length <= 10 ? trecho : null
}
/** A última cena que não mostra o desfecho ganha "Final moment of the story, clearly shown: <desfecho>." na frente. */
export function comDesfechoDaFala(prompt: string, fala: string): string {
  const desfecho = desfechoDaFala(fala)
  if (!desfecho) return prompt
  const chave = desfecho.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !PALAVRA_VAZIA.has(w))
  if (chave.length === 0 || chave.some((w) => new RegExp(`\\b${w}`, 'i').test(prompt))) return prompt
  return `Final moment of the story, clearly shown: ${desfecho}. ${prompt}`
}
/** A cena que não mostra o assunto nomeado pela fala ganha "<assunto> clearly visible as the subject of this shot." na frente. */
export function comSujeitoDaFala(prompt: string, fala: string, ignorar: ReadonlyArray<string>, referenciaNaoESujeito = false): string { // KINEO-IDEIA-FICHA-ASSUNTO-1211: referenciaNaoESujeito
  const ign = new Set(ignorar.flatMap((n) => String(n).split(/\s+/)).map((w) => w.toLowerCase()))
  const sujeitos = (referenciaNaoESujeito ? sujeitosDaFala(fala, true) : sujeitosDaFala(fala)).filter((s) => !ign.has(s.toLowerCase())) // KINEO-IDEIA-FICHA-ASSUNTO-1211 (B)
  const faltando = sujeitos.filter((s) => !new RegExp(`\\b${s}\\b`, 'i').test(prompt))
  // a cena já mostra um dos assuntos ("A close-up of Venus" com fala "…orbit the Sun"): fica como está
  return faltando.length && faltando.length === sujeitos.length ?`${faltando.join(' and ')} clearly visible as the subject of this shot. ${prompt}` : prompt
}

/** Reuse a source still only for matching speech/action, not merely because the same person appears. */
export function stillHerdadoDaCena(source: FilmQualitySnapshot | null, fala: string, prompt: string): string | null {
  const normalized = (v: string) => v.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const speech = normalized(fala), visual = normalized(prompt)
  return source?.approvedStills.find(s => (speech.length > 12 && normalized(s.voiceover) === speech)
    || (visual.length > 30 && normalized(s.prompt) === visual))?.url ?? null
}

/** A reference is selected by character identity; a girl's sheet cannot judge a robot scene. */
export function referenciaDaCena(source: FilmQualitySnapshot | null, fichas: ReadonlyArray<FichaDePersonagem>) {
  for (const ficha of fichas) {
    const url = source?.characterReferences.find(r => r.nome === ficha.nome)?.url
      ?? source?.approvedStills.find(s => s.characterNames.includes(ficha.nome))?.url
    if (url) return { url, descricao: ficha.canonica }
  }
  return undefined
}
