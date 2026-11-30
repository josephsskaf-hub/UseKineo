// ═══ KINEO-ACAO-ATE-O-FIM-3011 [CEO semana 3, 30/11: Direção do filme — auditoria 1 do Gemini, filmes 05 a 09] ═══════════════════════════════════
// Os 3 a 7 s finais saíam parados ou mudos (05 relógio parado nos 6 s finais, 07 "4 s finais sem narração", 08 final de costas e parado, 09). Causa nos
// claims: o último plano leva a sobra do clipe — 05 0-4/4-8/8-15, 06 …/9-15, 07 3+3+3+6, 08 …/9-15, 09 2+3+3+7 — com UMA ação curta; com a duração pela voz,
// ele também absorve o rabo depois que a voz acaba. O guia oficial (docs/semana-3/GUIA-PROMPT-POR-MOTOR-3011.md §5, regra 5; Kling e Omni: o parâmetro de
// duração manda sobre o texto) pede que o último trecho tenha ação própria até o fim. Aqui, com o interruptor: o último plano de 5 s ou mais ganha, antes
// da proteção do fim, uma frase POSITIVA de movimento contínuo até o último quadro. Nada de "no static ending". Puro; o teto de 512 do Kling 4 continua
// sendo do montador (cabeNoTetoDoPlano / cabeComProtecao2611). Guardião: scripts/test-acao-ate-o-fim-3011.mjs.
export type ModoAcaoAteOFim = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio, com o pedido explícito (dry_run ou direcao_3011). */
export const ACAO_ATE_O_FIM_3011: ModoAcaoAteOFim = 'all' // KINEO-VIRAR-PACOTE2-3011 [dono 30/11: "Videos ficaram perfeitos / Geraram cada imagem que a pessoa pediu"]: todo cliente; a casa exata só com o pedido explícito (na rota)
export const acaoAteOFimLigada = (modo: ModoAcaoAteOFim, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
export const PLANO_LONGO_3011 = 5
export const FRASE_ACAO_ATE_O_FIM = 'The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame.'
const PROTECAO_RE = /,?\s*(?:no readable text|no legible words|Mouth closed, no speaking)/gu
/** [revisor 30/11, pacote 2] o plano com a frase tem de caber com folga no teto de 512 do Kling 4: a referência "Scene N: use middle keyframe N. " (até 63) entra
 *  depois, e o montador corta o que passa — cortava a proteção ("no readable text…") e a frase nova. Sem folga = o plano fica como está. */
export const TETO_COM_A_FRASE_3011 = 512 - 70

/** O último plano de PLANO_LONGO_3011 s ou mais ganha a frase do movimento até o fim, antes da proteção do FIM do plano. Os outros ficam byte a byte. */
export function comAcaoAteOFim(planos: readonly string[], segundos: readonly number[]): string[] {
  const out = [...planos]
  const k = out.length - 1
  if (k < 0 || segundos.length !== out.length || (segundos[k] ?? 0) < PLANO_LONGO_3011 || out[k].includes(FRASE_ACAO_ATE_O_FIM)) return out
  const p = out[k]
  // a proteção que FECHA o plano: depois dela só há proteção; a do começo ("no readable text anywhere. A long tracking shot…") não é o fim
  const soProtecao = (s: string) => s.replace(/,?\s*no (?:readable text|legible words)[^.]*\.?/giu, ' ').replace(/Mouth closed, no speaking\.?/giu, ' ').replace(/[^\p{L}]+/gu, '').length < 20
  const m = [...p.matchAll(PROTECAO_RE)].find((x) => soProtecao(p.slice(x.index ?? 0)))
  const novo = !m || m.index === undefined
    ? `${p.replace(/[\s.]+$/u, '')}. ${FRASE_ACAO_ATE_O_FIM}`
    : `${p.slice(0, m.index).replace(/[\s.,;]+$/u, '')}. ${FRASE_ACAO_ATE_O_FIM} ${p.slice(m.index).replace(/^,?\s*/u, '')}` // [revisor 30/11] sem o espaço duplo antes de "Mouth closed"
  if (Array.from(novo).length > TETO_COM_A_FRASE_3011) return out
  out[k] = novo
  return out
}

// lib/kling4Trial.ts é preso pelo recibo do test-k4-despacho-0211 (igual à main): a frase entra nos planos ANTES do montador, com os mesmos segundos que ele
// vai calcular (a régua pela voz quando a rota a mediu; senão a régua pelas palavras), e o montador segue byte a byte.
import { kling4TrialClipTotal, kling4TrialSceneDurations, kling4TrialSceneDurationsPelaVoz } from '@/lib/kling4Trial'
/** Os planos que vão ao montador do Kling 4, com a frase no último plano longo. `timing` = o mesmo que o montador recebe. */
export function planosComAcaoAteOFim(planos: readonly string[], timing: { voiceovers: readonly string[]; wordsPerSecond: number; pelaVoz?: { segundosDaVoz: number } | null; clipSeconds?: unknown } | undefined): string[] {
  if (!timing || timing.voiceovers.length !== planos.length || !planos.length) return [...planos]
  try {
    const total = kling4TrialClipTotal(timing.clipSeconds)
    const segundos = (timing.pelaVoz ? kling4TrialSceneDurationsPelaVoz(timing.voiceovers, timing.pelaVoz.segundosDaVoz, total) : null) ?? kling4TrialSceneDurations(timing.voiceovers, timing.wordsPerSecond, total)
    return comAcaoAteOFim(planos, segundos)
  } catch { return [...planos] }
}
