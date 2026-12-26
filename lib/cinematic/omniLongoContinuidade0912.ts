// KINEO-OMNI-LONGO-CONTINUIDADE-0912 [Div. 2 · 09/12 · MOTORES-LONGOS-0912 · ordem do dono 09/12 ~04h45: "todos têm que estar bons"]
//
// Achado no ensaio grátis de 60 s (09/12 02:3x, conta da casa, main 2beb99ffe): a costura entre blocos do Omni
// multi-bloco (35, 45 e 60 s) mandava ao motor, no início das Partes 2+, uma linha de continuidade VAZIA:
//   "CONTINUING IMMEDIATELY AFTER: Film visual medium: photorealistic, ultra-detailed.."
// Causa: `resumoContextoAnterior` pega a 1ª frase do último plano do bloco anterior, e o planejador começa esse plano
// pelo estilo ("Film visual medium: ...", "Period setting: 1951 (1950s).", "Depict this exact action and setting:").
// O motor recebia o estilo no lugar da última ação, e cada bloco recomeçava do zero (filme de 60 s de 06/12: "fim
// recicla a abertura", "imagem uma frase atrás da fala"; 35 s: "fala e imagem não batem no 3º bloco").
//
// Conserto (dois pedaços, uma chave):
//   1. a linha de continuidade leva a ÚLTIMA AÇÃO do bloco anterior, sem o estilo e sem "Mouth closed, no speaking.";
//   2. a última Parte de um filme longo ganha a cláusula de desfecho (a mesma ideia do FINAL_FRACO do Omni 15 s de 08/12):
//      termina numa ação concluída que bate com a última frase, sem congelar e sem voltar à cena de abertura.
//
// 'off' = origin/main byte a byte · 'internal' = só a conta da casa exata (nascimento) · 'public' = todo multi-bloco.
// Módulo PURO (sem banco, sem rede). Guardião: scripts/test-omni-longo-continuidade-0912.mjs.

import { fimFilmavelLigado1112, ultimaFraseFilmavel1112, caudaDaFrase1112, acaoAntesDaFicha1112, TETO_DA_CAUDA_1112 } from './cenaComAcao1112' // KINEO-FIM-FILMAVEL-1112
import { planoDoGeminiLigado2612 } from './planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
export type ModoOmniLongoContinuidade0912 = 'off' | 'internal' | 'public'
export const OMNI_LONGO_CONTINUIDADE_0912: ModoOmniLongoContinuidade0912 = 'public' // AUTORIZADO-PUBLIC [CEO 09/12 'aprovado A + B': o conserto vale também para o cliente] — reverter = 'internal'
export const OMNI_LONGO_CONTINUIDADE_0912_VERSAO = 'omni_longo_continuidade_0912_v1'

export const OMNI_LONGO_CLAUSULA_DESFECHO_0912 =
  'Final shot of the whole film: end on a clear, completed action that matches the last narrated line; no freeze, fade-out, blur or empty frame, and do not return to the opening scene.'

export function omniLongoContinuidadeLigada0912(casaExata: boolean, modo: ModoOmniLongoContinuidade0912 = OMNI_LONGO_CONTINUIDADE_0912): boolean {
  if (modo === 'off') return false
  if (modo === 'internal') return casaExata === true
  return true
}

const limpaEspaco = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim()

// Prefixos de estilo/época/rótulo que o planejador põe ANTES da ação (nunca são a ação).
const PREFIXOS_SEM_ACAO_RE: readonly RegExp[] = [
  /^Film visual medium:[^.]*\.+\s*/i,
  /^Period setting:[^.]*\.+\s*/i,
  /^Depict this exact action and setting:\s*/i,
  /^Opening shot:[^.]*\.+\s*/i,
  /^Photoreal(?:istic)? film\.+\s*/i,
  /^(?:photorealistic|ultra-detailed|cinematic)(?:,\s*(?:photorealistic|ultra-detailed|cinematic))*\.+\s*/i,
  /^STYLE:[^.]*\.+\s*/i,
  // ensaio de 60 s de 09/12 03:1x: o planejador soltou "wreck, photorealistic, ultra-detailed." antes da ação (até 3 palavras + estilo)
  /^(?:[\w'-]+\s+){0,2}[\w'-]+,\s*(?:photorealistic|ultra-detailed|cinematic)(?:,\s*(?:photorealistic|ultra-detailed|cinematic))*\.+\s*/i,
]
// Rabos fixos que também não são ação.
const RABOS_SEM_ACAO_RE: readonly RegExp[] = [
  /\s*Mouth closed, no speaking\.?/gi,
  /\s*No dialogue\.?/gi,
]

/** Tira os prefixos de estilo/época do começo do plano, quantos houver, e os rabos fixos. */
export function acaoDoPlano0912(texto: string): string {
  let t = limpaEspaco(texto)
  for (let rodada = 0; rodada < 8; rodada++) {
    const antes = t
    for (const re of PREFIXOS_SEM_ACAO_RE) t = t.replace(re, '')
    if (t === antes) break
  }
  for (const re of RABOS_SEM_ACAO_RE) t = t.replace(re, '')
  return limpaEspaco(t)
}

const cortaNoTeto = (s: string, teto: number): string => {
  const arr = Array.from(s)
  return arr.length <= teto ? s : `${arr.slice(0, teto - 1).join('').trimEnd()}…`
}

/**
 * Resumo da continuidade para a Parte seguinte: a última ação do plano anterior (1ª frase com conteúdo, até 160).
 * Sem ação legível (só estilo) devolve null — quem chama mantém a linha antiga.
 */
/**
 * Tira a pontuação final do resumo, porque a linha de continuidade põe o próprio "." (ou o HARD CUT) depois.
 * Mantém a aspa de fechamento ('"Keep the map."' vira '"Keep the map"'). Nunca devolve vazio: sem sobra, fica o original.
 * Revisor 09/12: cobre também a linha antiga (só-estilo ou ação curta), que ainda saía com "..".
 */
export function semPontoFinal0912(resumo: string): string {
  const t = resumo.replace(/[.!?…]+(["'”’)]*)$/u, '$1')
  return t.trim() ? t : resumo
}

export function resumoUltimaAcao0912(textoDoUltimoPlano: string): string | null {
  const acao = acaoDoPlano0912(textoDoUltimoPlano)
  if (acao.split(/\s+/).filter(Boolean).length < 4) return null
  const primeira = /^(.{12,}?[.!?])(?:\s|$)/.exec(acao)?.[1] ?? acao
  return cortaNoTeto(primeira, 160)
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 [CEO 09/12 07h · dono 09/12: "todos têm que estar bons", "já arruma na hora"]
//
// Achado nos prompts reais enviados à fal (events.cinematic_submission_claim.response.scene_fal_inputs, 09/12 06:23 UTC):
//   · 60 s (835cd165): as 3 cenas da Parte 1 foram ao Gemini SÓ com "Identity: Marcus Hale, diver …; appearance anchors:
//     …, wearing light shirt and dark pants; origin: …" — a ação (convés, capacete, descida) sumiu. Resultado: mergulhador
//     de casaco na praia, nunca de escafandro.
//   · 35 s (f87abc7d): os 2 planos da Parte 2 (o conserto do cano) e o ÚLTIMO plano do filme (a decolagem) foram só com a
//     identidade — "o final não mostra a decolagem" não era o motor, éramos nós.
// Causa: o planejador põe a ficha do elenco ANTES da ação; `vincularReferenciasNoPlano0612` corta o plano no teto de
// 512 caracteres pela última frase inteira, e a ação (uma frase longa no fim) é a que cai.
// Conserto (uma chave):
//   1. a ação vem antes da ficha; a ficha vai para o fim (se algo cair no teto, cai a ficha — o rosto já vem da referência);
//   2. com referência de imagem, a roupa comum da ficha ("wearing light shirt …") sai do plano, e a regra de figurino
//      do cabeçalho deixa o elenco vestir o equipamento que a história pede (escafandro, macacão de voo) e mantê-lo;
//   3. a época aparece uma vez só por plano (o "1936" escrito no céu veio de um plano com o ano duas vezes);
//   4. o último plano do filme leva a última frase narrada como ação, em plano médio-aberto.
// 'off' = como antes · 'internal' = só a casa exata · 'public' = todo multi-bloco.

export type ModoOmniLongoAcaoPrimeiro0912 = 'off' | 'internal' | 'public'
export const OMNI_LONGO_ACAO_PRIMEIRO_0912: ModoOmniLongoAcaoPrimeiro0912 = 'public' // AUTORIZADO-PUBLIC [dono 09/12 "já arruma na hora" + CEO 09/12 07h] — reverter = 'off'
export const OMNI_LONGO_ACAO_PRIMEIRO_0912_VERSAO = 'omni_longo_acao_primeiro_0912_v1'

export function omniLongoAcaoPrimeiroLigada0912(casaExata: boolean, modo: ModoOmniLongoAcaoPrimeiro0912 = OMNI_LONGO_ACAO_PRIMEIRO_0912): boolean {
  if (modo === 'off') return false
  if (modo === 'internal') return casaExata === true
  return true
}

// A ficha nunca atravessa um ponto final (só abreviações de nome/lugar), então não engole a ação seguinte (revisor 09/12, #4).
const ABREV_FICHA = String.raw`\b(?:St|Mt|Ft|Dr|Mr|Mrs|Ms|Jr|Sr)\.`
const IDENTIDADE_COM_ORIGEM_RE = new RegExp(String.raw`\bIdentity:\s(?:${ABREV_FICHA}|[^.\n])*?\borigin:\s*(?:${ABREV_FICHA}|[^.;\n])*\.?`, 'i')
const IDENTIDADE_SEM_ORIGEM_RE = new RegExp(String.raw`\bIdentity:\s(?:${ABREV_FICHA}|[^.\n])*\.?`, 'i')
const ROUPA_COMUM_RE = /,\s*wearing\s[^;,]*(?=[;,]|$)/gi
const BOCA_FIM_RE = /\s*Mouth closed, no speaking\.?\s*$/i
// "79 A.D." fica inteiro (revisor 09/12): o ano com A.D./B.C. vem antes da forma geral.
const EPOCA_FRASE_RE = /(?:period piece set strictly in the year (?:\d+\s*(?:A\.D\.|B\.C\.)|[^.;:]+\.)|Period setting:\s*[^.;:]+\.)\s*/gi
// Época na frente do plano, curta ou longa ("…in the year 1912: every person … as it really looked then."), e o meio ("Photoreal film.").
const EPOCA_OU_MEIO_NA_FRENTE_RE = [
  /^(?:Photoreal|3D animated|2D animated) film\.+\s*/i,
  /^period piece set strictly in the year \d+\s*(?:A\.D\.|B\.C\.)\s*/i, // "79 A.D." inteiro, antes da forma geral
  /^period piece set strictly in [^:.]*(?:\d+\s*(?:A\.D\.|B\.C\.))?(?::[^.]*)?\.+\s*/i,
  /^Period setting:\s*[^.]*\.+\s*/i,
]

/** Deixa só a 1ª menção de época do plano (as outras saem). */
export function epocaUmaVez0912(texto: string): string {
  let vistas = 0
  return limpaEspaco(texto.replace(EPOCA_FRASE_RE, (m) => (vistas++ === 0 ? m : ' ')))
}

/** Tira do começo do plano a época e o meio, quantos houver (para a linha de continuidade não levar a época como ação). */
export function semEpocaNaFrente0912(texto: string): string {
  let t = limpaEspaco(texto)
  for (let rodada = 0; rodada < 6; rodada++) {
    const antes = t
    for (const re of EPOCA_OU_MEIO_NA_FRENTE_RE) t = t.replace(re, '')
    if (t === antes) break
  }
  return t
}

/**
 * Leva a ficha do elenco ("Identity: …; origin: ….") para o fim do plano, depois da ação, e deixa a época uma vez só.
 * Com `tirarRoupaComum`, a roupa comum da ficha ("wearing …") sai (a referência de imagem já traz o rosto e o figurino).
 * Sem ficha, devolve o plano só com a época deduplicada.
 */
export function acaoAntesDaIdentidade0912(prompt: string, opts?: { tirarRoupaComum?: boolean }): string {
  let t = limpaEspaco(prompt)
  const tinhaBoca = BOCA_FIM_RE.test(t)
  t = t.replace(BOCA_FIM_RE, '')
  // KINEO-PLANO-DO-GEMINI-2612 — a ação já está na frente da ficha: nada muda de lugar (a ficha inteira não se parte em "; as the request…")
  const jaNaOrdem2612 = planoDoGeminiLigado2612() ? /\bIdentity:\s/.exec(t) : null
  if (jaNaOrdem2612 && semEpocaNaFrente0912(epocaUmaVez0912(t.slice(0, jaNaOrdem2612.index))).split(/\s+/).filter(Boolean).length >= 4) {
    const fichaInteira = new RegExp(IDENTIDADE_SEM_ORIGEM_RE.source, 'i').exec(t.slice(jaNaOrdem2612.index))?.[0] ?? ''
    const semRoupa = opts?.tirarRoupaComum ? fichaInteira.replace(ROUPA_COMUM_RE, '') : fichaInteira
    t = epocaUmaVez0912(`${t.slice(0, jaNaOrdem2612.index)}${semRoupa}${t.slice(jaNaOrdem2612.index + fichaInteira.length)}`)
    return limpaEspaco(`${/[.!?]$/.test(t) ? t : `${t}.`}${tinhaBoca ? ' Mouth closed, no speaking.' : ''}`)
  }
  // Até 3 fichas (uma por pessoa do elenco), sempre a que aparece primeiro.
  const fichas: string[] = []
  let resto = t
  for (let i = 0; i < 3; i++) {
    const a = IDENTIDADE_COM_ORIGEM_RE.exec(resto)
    const b = IDENTIDADE_SEM_ORIGEM_RE.exec(resto)
    const m = a && (!b || a.index <= b.index) ? a : b
    if (!m) break
    fichas.push(limpaEspaco(m[0]))
    resto = limpaEspaco(`${resto.slice(0, m.index)} ${resto.slice(m.index + m[0].length)}`)
  }
  let ficha = ''
  // Só move quando sobra ação de verdade (4+ palavras fora da época e do estilo); senão o plano fica como veio.
  if (fichas.length && acaoDoPlano0912(semEpocaNaFrente0912(epocaUmaVez0912(resto)).replace(EPOCA_FRASE_RE, '')).split(/\s+/).filter(Boolean).length >= 4) {
    t = resto
    ficha = fichas
      .map((f) => (opts?.tirarRoupaComum ? f.replace(ROUPA_COMUM_RE, '') : f))
      .map((f) => (/[.!?]$/.test(f) ? f : `${f}.`))
      .join(' ')
  }
  t = epocaUmaVez0912(t)
  if (t && !/[.!?]$/.test(t)) t = `${t}.`
  return limpaEspaco(`${t}${ficha ? ` ${ficha}` : ''}${tinhaBoca ? ' Mouth closed, no speaking.' : ''}`)
}

/** Regra de figurino do cabeçalho com referência: rosto, idade e cabelo fixos; o equipamento da história pode entrar e fica. */
export const OMNI_LONGO_REGRA_FIGURINO_0912 =
  "Keep each reference's exact face, age and hair identical across every shot where it appears. Keep the same outfit and headwear too, except work gear the story puts on (diving suit and helmet, flight suit, uniform, protective gear): once on, it stays on in every following shot until the story takes it off."

// Só equipamento de ofício concreto (sem "armor", que vira metáfora: "emotional armor" — revisor 09/12, #6).
const EQUIPAMENTO_RE = /\b(?:(?:brass|copper|diving|canvas|rubber|space|flight|pressure|protective|hazmat|welding|fire|riot|racing)\s+(?:helmet|suit|mask|goggles)s?|diving suit|wetsuit|spacesuits?|space suit|flight suit|scuba (?:gear|tank|mask))\b/gi
// "Tirou" só quando o verbo vem até 3 palavras antes da peça ("pulled off his helmet"); "the plane took off … flight suit" não tira (revisor 09/12, 2ª).
const TIRA_PECA_RE = /\b(?:(?:pull(?:ed|s|ing)?|took|tak(?:e|es|ing)|strip(?:ped|s|ping)?|peel(?:ed|s|ing)?|shrug(?:ged|s)?)\s+off|remov(?:e|ed|es|ing)|unbolt(?:ed|s)?|unstrap(?:ped|s)?|unbuckl(?:e|ed|es)|unzip(?:ped|s)?)\s+(?:[\w'-]+\s+){0,3}?(helmet|suit|mask|goggles|wetsuit|spacesuit|gear|tank)s?\b/gi

const frasesSimples = (texto: string): string[] => limpaEspaco(texto).split(/(?<=[.!?])\s+/).filter(Boolean)
const equipamentosDaFrase = (frase: string): string[] => Array.from(frase.matchAll(EQUIPAMENTO_RE), (m) => m[0].toLowerCase())
const pecasTiradas = (frase: string): string[] => Array.from(frase.matchAll(TIRA_PECA_RE), (m) => m[1].toLowerCase())

/**
 * Equipamento desta Parte: `herdado` = vestido na narração ANTERIOR e não tirado (está no corpo desde o 1º plano);
 * `novo` = vestido na narração DESTA Parte (só depois de vestir). No máximo 3 no total.
 */
export function equipamentoDaParte0912(narracaoAnterior: string, narracaoDaParte: string): { herdado: string[]; novo: string[] } {
  const herdado: string[] = []
  for (const frase of frasesSimples(narracaoAnterior)) {
    const tiradas = pecasTiradas(frase)
    for (const g of equipamentosDaFrase(frase)) if (!herdado.includes(g) && !tiradas.some((p) => g.endsWith(p))) herdado.push(g)
    for (const p of tiradas) for (let i = herdado.length - 1; i >= 0; i--) if (herdado[i].endsWith(p)) herdado.splice(i, 1)
  }
  const novo: string[] = []
  for (const frase of frasesSimples(narracaoDaParte)) {
    const tiradas = pecasTiradas(frase)
    for (const g of equipamentosDaFrase(frase)) if (!herdado.includes(g) && !novo.includes(g) && !tiradas.some((p) => g.endsWith(p))) novo.push(g)
  }
  const h = herdado.slice(0, 3)
  return { herdado: h, novo: novo.slice(0, Math.max(0, 3 - h.length)) }
}

/** Tudo o que está ou entra no corpo nesta Parte (herdado + novo). */
export function equipamentoAtivo0912(narracaoAnterior: string, narracaoDaParte: string): string[] {
  const { herdado, novo } = equipamentoDaParte0912(narracaoAnterior, narracaoDaParte)
  return [...herdado, ...novo]
}

const listaPecas = (xs: readonly string[]) => xs.join(' and ')

/** Herdado: vestido desde o 1º plano. Novo: só depois do plano que o veste. */
export function clausulaEquipamento0912(herdado: readonly string[], novo: readonly string[] = []): string | null {
  const partes: string[] = []
  if (herdado.length) partes.push(`the ${listaPecas(herdado)} ${herdado.length > 1 ? 'are' : 'is'} already on from the first shot of this Part`)
  if (novo.length) partes.push(`once a shot puts on the ${listaPecas(novo)}, ${novo.length > 1 ? 'they stay' : 'it stays'} on in the later shots`)
  if (!partes.length) return null
  return `WARDROBE CONTINUITY: ${partes.join('; ')}; take gear off only in a shot that shows it being taken off.`
}

// Frase final que não é imagem (fecho de narrador, chamada para seguir): não vira plano (revisor 09/12, #3).
const FECHO_NAO_VISUAL_RE = /\b(?:subscribe|follow (?:us|for|me)|like and|comment below|link in (?:the )?(?:bio|description)|kineo|stay tuned|watch (?:part|the next))\b/i
const FECHO_NARRADOR_RE = /^(?:and )?(?:that(?:'s| is| was) (?:how|why|when)|this (?:is|was) (?:how|why)|now you know|so next time|and (?:the rest|that) is history|history (?:would|will) remember)\b/i

/** A última frase narrada do filme, se ela descreve algo que se filma (para o plano final). */
export function ultimaFraseNarrada0912(frases: readonly string[]): string | null {
  // KINEO-FIM-FILMAVEL-1112 [CEO 11/12 19:44] — fecho abstrato (pergunta, imperativo ao espectador, sujeito abstrato, opinião) não vira
  // plano: o plano final mostra a última ação filmável da narração; a voz continua dizendo tudo
  if (fimFilmavelLigado1112()) return ultimaFraseFilmavel1112(frases, (f) => FECHO_NAO_VISUAL_RE.test(f) || FECHO_NARRADOR_RE.test(f))
  const f = frases.length ? limpaEspaco(frases[frases.length - 1]) : ''
  if (f.split(/\s+/).filter(Boolean).length < 4) return null
  if (FECHO_NAO_VISUAL_RE.test(f) || FECHO_NARRADOR_RE.test(f)) return null
  return f
}

const chaveComparacao = (s: string) => limpaEspaco(s).toLowerCase().replace(/[^a-z0-9 ]/g, '')

/** Corta pelo fim da última frase (ou palavra) que cabe; abaixo de 20 caracteres, devolve vazio. */
function cortaPorFrase(s: string, teto: number): string {
  const arr = Array.from(limpaEspaco(s))
  if (arr.length <= teto) return arr.join('')
  if (teto < 20) return ''
  const corte = arr.slice(0, teto).join('')
  const fim = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
  if (fim >= Math.floor(teto * 0.4)) return corte.slice(0, fim + 1).trim()
  const esp = corte.lastIndexOf(' ')
  // Corte no meio da frase: tira a palavra solta do fim ("labels or") e fecha com ponto.
  let t = (esp > 0 ? corte.slice(0, esp) : corte).replace(/[,;:\s]+$/, '').trim()
  for (let i = 0; i < 3; i++) t = t.replace(/[,;:\s]+(?:or|and|of|the|a|an|with|to|in|on|at|as|by|for|while|his|her|their|its|beside|near|into|onto|from|over|under|around|through|toward|towards|across|behind|after|before|that|which)$/i, '').trim()
  return t ? `${t.replace(/[,;:]+$/, '')}.` : ''
}

// O vínculo da referência que `vincularReferenciasNoPlano0612` põe no fim do plano ("X (…) clearly visible in the foreground.").
const VINCULO_FIM_RE = /(?:^|(?<=[.!?]\s))((?:Both\s)?[^.!?]*\bclearly visible\b[^.!?]*\.)\s*$/

/**
 * Garante que o último plano do filme mostre a última frase narrada: se o plano ainda não traz essa frase,
 * ela entra NA FRENTE (depois do estilo), em plano médio-aberto. O vínculo da referência e "Mouth closed" ficam
 * no fim, sempre; o que não couber no teto sai do MEIO (o texto antigo do planejador). Revisor 09/12, #1 e #2.
 */
export function planoFinalComUltimaFrase0912(promptPlano: string, ultimaFrase: string | null, teto = 512): string {
  const base = limpaEspaco(promptPlano)
  if (!ultimaFrase) return base
  const alvo = chaveComparacao(ultimaFrase).slice(0, 40)
  // KINEO-FIM-FILMAVEL-1112 [CEO 11/12 19:40/19:44] — o plano só "já tem" a última frase se tiver o FIM dela (a última palavra do roteiro)
  const cauda1112 = fimFilmavelLigado1112()
  const alvoConfere = cauda1112 ? chaveComparacao(ultimaFrase).slice(-40) : alvo
  if (alvoConfere && chaveComparacao(base).includes(alvoConfere)) return base
  const tinhaBoca = BOCA_FIM_RE.test(base)
  let corpo = base.replace(BOCA_FIM_RE, '')
  const vinculo = VINCULO_FIM_RE.exec(corpo)?.[1] ?? ''
  if (vinculo) corpo = corpo.slice(0, corpo.length - vinculo.length).trim()
  // O estilo e a época que abrem o plano ficam na frente; a última frase entra logo depois deles.
  const semFrente = semEpocaNaFrente0912(corpo)
  const estilo = corpo.slice(0, corpo.length - semFrente.length).trim() ? `${corpo.slice(0, corpo.length - semFrente.length).trim()} ` : ''
  // Só o close-up que ABRE o texto do planejador sai (o fecho é médio-aberto); palavras no meio ficam intactas.
  const resto = corpo.slice(estilo.length).trim().replace(/^(?:an?\s+)?(?:extreme\s+)?close-up(?:\s+shot)?\s+(?:of|on)\s+/i, '')
    .replace(/^\p{Ll}/u, (c) => c.toUpperCase()) // "Close-up of the machine." vira "The machine."
  // Ordem de prioridade no teto (revisor 09/12, 2ª passada): vínculo + "Mouth closed" > rótulo do fecho > última frase > estilo/época > resto.
  const cauda = `${vinculo ? ` ${vinculo}` : ''}${tinhaBoca ? ' Mouth closed, no speaking.' : ''}`
  const rotulo = 'Final shot, medium-wide framing so the whole action and its object are visible: '
  // A época longa ("…in the year 1912: every person … as it really looked then.") vira a curta ("…in the year 1912.") no fecho.
  const estiloSemLonga = estilo.replace(/(period piece set strictly in the year [^:.]+):[^.]*\./i, '$1.')
  const estiloCurto = estiloSemLonga.trim() ? `${cortaPorFrase(estiloSemLonga, 80)} `.replace(/^\s+$/, '') : ''
  const cps = (s: string) => Array.from(s).length
  const tetoFrase = Math.min(260, teto - cps(estiloCurto) - cps(rotulo) - cps(cauda) - 1)
  if (tetoFrase < 40) return base // sem espaço para a frase inteira: fica o plano de antes (já dentro do teto)
  const frase = cauda1112
    ? caudaDaFrase1112(ultimaFrase, cps(ultimaFrase) + 1 <= tetoFrase ? tetoFrase : Math.min(TETO_DA_CAUDA_1112, tetoFrase)) // KINEO-FIM-FILMAVEL-1112 — a frase que não cabe vai pela CAUDA: termina na última palavra do roteiro
    : cortaPorFrase(/[.!?]$/.test(ultimaFrase) ? ultimaFrase : `${ultimaFrase}.`, tetoFrase)
  const cabeca = `${estiloCurto}${rotulo}${frase}`
  const meio = cortaPorFrase(cauda1112 ? acaoAntesDaFicha1112(resto) : resto, teto - cps(cabeca) - cps(cauda) - 1) // KINEO-FIM-FILMAVEL-1112 — no meio, a ação da última cena antes da ficha; o texto abstrato sai
  const saida = limpaEspaco(`${cabeca}${meio ? ` ${meio}` : ''}${cauda}`)
  return cps(saida) <= teto ? saida : base // guarda final: nunca passa do teto
}
