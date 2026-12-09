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
