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
  /^period piece set strictly in the year [^.;:]+\.+\s*/i, // KINEO-OMNI-LONGO-ACAO-PRIMEIRO-0912 — o 60 s de 09/12 06:23 levou a época como "última ação"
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

const IDENTIDADE_COM_ORIGEM_RE = /\bIdentity:\s[^\n]*?\borigin:\s*[^.;\n]*\.?/i
const IDENTIDADE_SEM_ORIGEM_RE = /\bIdentity:\s[^.\n]*\.?/i
const ROUPA_COMUM_RE = /,\s*wearing\s[^;,]*(?=[;,]|$)/gi
const BOCA_FIM_RE = /\s*Mouth closed, no speaking\.?\s*$/i
const EPOCA_FRASE_RE = /(?:period piece set strictly in the year [^.;:]+|Period setting:\s*[^.;:]+)\.\s*/gi

/** Deixa só a 1ª menção de época do plano (as outras saem). */
export function epocaUmaVez0912(texto: string): string {
  let vistas = 0
  return limpaEspaco(texto.replace(EPOCA_FRASE_RE, (m) => (vistas++ === 0 ? m : ' ')))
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
  // Até 3 fichas (uma por pessoa do elenco), na ordem em que aparecem.
  const fichas: string[] = []
  let resto = t
  for (let i = 0; i < 3; i++) {
    const m = IDENTIDADE_COM_ORIGEM_RE.exec(resto) ?? IDENTIDADE_SEM_ORIGEM_RE.exec(resto)
    if (!m) break
    fichas.push(limpaEspaco(m[0]))
    resto = limpaEspaco(`${resto.slice(0, m.index)} ${resto.slice(m.index + m[0].length)}`)
  }
  let ficha = ''
  // Só move quando sobra ação de verdade (4+ palavras fora da época e do estilo); senão o plano fica como veio.
  if (fichas.length && acaoDoPlano0912(epocaUmaVez0912(resto).replace(EPOCA_FRASE_RE, '')).split(/\s+/).filter(Boolean).length >= 4) {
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

const EQUIPAMENTO_RE = /\b(?:(?:brass|copper|diving|canvas|rubber|space|flight|pressure|protective|hazmat|welding|fire|riot|racing)\s+(?:helmet|suit|mask|goggles)s?|diving suit|wetsuit|spacesuit|space suit|flight suit|scuba (?:gear|tank|mask)|oxygen tank|armou?r|chainmail|spacesuits)\b/gi

/** Equipamentos citados na narração até aqui (sem repetir, no máximo 3), para a cláusula de figurino da Parte. */
export function equipamentosCitados0912(narracaoAteAqui: string): string[] {
  const achados: string[] = []
  for (const m of limpaEspaco(narracaoAteAqui).matchAll(EQUIPAMENTO_RE)) {
    const g = m[0].toLowerCase()
    if (!achados.includes(g)) achados.push(g)
    if (achados.length >= 3) break
  }
  return achados
}

export function clausulaEquipamento0912(equipamentos: readonly string[]): string | null {
  if (!equipamentos.length) return null
  return `WARDROBE CONTINUITY: once the story puts on the ${equipamentos.join(' and ')}, keep that gear on in every following shot until the narration says it comes off.`
}

/** A última frase narrada do filme (para o plano final). */
export function ultimaFraseNarrada0912(frases: readonly string[]): string | null {
  const f = frases.length ? limpaEspaco(frases[frases.length - 1]) : ''
  return f.split(/\s+/).filter(Boolean).length >= 4 ? f : null
}

const chaveComparacao = (s: string) => limpaEspaco(s).toLowerCase().replace(/[^a-z0-9 ]/g, '')

/**
 * Garante que o último plano do filme mostre a última frase narrada: se o plano ainda não traz essa frase,
 * ela entra NA FRENTE (depois do estilo), em plano médio-aberto, e o resto do plano vem depois.
 */
export function planoFinalComUltimaFrase0912(promptPlano: string, ultimaFrase: string | null): string {
  if (!ultimaFrase) return limpaEspaco(promptPlano)
  const base = limpaEspaco(promptPlano)
  const alvo = chaveComparacao(ultimaFrase).slice(0, 40)
  if (alvo && chaveComparacao(base).includes(alvo)) return base
  const tinhaBoca = BOCA_FIM_RE.test(base)
  const semBoca = base.replace(BOCA_FIM_RE, '')
  const estilo = /^(?:Photoreal film\.|3D animated film\.|2D animated film\.)\s*/i.exec(semBoca)?.[0] ?? ''
  // O fecho é médio-aberto: o close-up do planejador escondia o objeto (60 s de 09/12: a máquina nunca apareceu).
  const resto = semBoca.slice(estilo.length).trim().replace(/\b(?:extreme\s+)?close-up(?:\s+shot)?(?:\s+(?:of|on))?\s*/gi, '')
  const frase = /[.!?]$/.test(ultimaFrase) ? ultimaFrase : `${ultimaFrase}.`
  return limpaEspaco(`${estilo}Final shot, medium-wide framing so the whole action and its object are visible: ${frase} ${resto}${tinhaBoca ? ' Mouth closed, no speaking.' : ''}`)
}
