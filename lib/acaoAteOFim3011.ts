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

/** KINEO-LIMPEZA-FINAL-V8-1012 [Item 16, Lista de 10 · V8] — migra para o último plano a limpeza da câmera parada do NOSSO molde
 *  ("slow pull-back", ver KINEO-CAMERA-DO-MOLDE-2712 abaixo) e do enchimento contemplativo morto (", evoking…", ", capturing the vastness…")
 *  sem duplicar FRASE_ACAO_ATE_O_FIM, sem tocar escala íntima e preservando ações físicas ("capturing the spirit inside it",
 *  "capturing the bird", "reflecting the lantern light", "she holds still"). Nasceu 'internal' em 10/12; 'off' = byte a byte. */
export type ModoLimpezaFinalV8 = 'off' | 'internal' | 'public'
export const LIMPEZA_FINAL_V8_1012: ModoLimpezaFinalV8 = 'public' // KINEO-ABRE-ESQUECIDAS-2712 [CEO 27/12] — só a casa desde 10/12; agora todo filme que passa por kling4PorSecao (15 s no Gemini e a reserva do Kling 4). Desligar = 'off'
export const LIMPEZA_FINAL_V8_1012_VERSAO = 'limpeza_final_v8_1012_v1'
export const limpezaFinalV8Ligada = (modo: ModoLimpezaFinalV8, contaDaCasa: boolean): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasa === true)

/** A outra metade da limpeza: o enchimento (", evoking…", ", highlighting the contrast…"). Fica na casa: a frase pode levar junto um objeto ou uma cor que a pessoa descreveu. Para o cliente sai só a câmera do nosso molde. */
export const LIMPEZA_DE_FRASES_2712: ModoLimpezaFinalV8 = 'internal'

export type OpcoesAcaoAteOFimV8 = { contaDaCasa?: boolean; modoLimpezaV8?: ModoLimpezaFinalV8; modoFrases?: ModoLimpezaFinalV8 }

const ADJ_ABSTRATO_V8 = '(?:(?:quiet|deep|pure|raw|vast|silent|gentle|serene|haunting|timeless|sheer|unmistakable|overwhelming|subtle|profound|poignant|dramatic|visual|emotional|inner)\\s+){0,2}'
const SUBST_ABSTRATO_EDITORIAL_V8 = '(?:vastness|essence|beauty|mood|scale|feeling|sense|solitude|wonder|serenity|grandeur|triumph|emotion|atmosphere|drama|tension|mystery|loneliness|freedom|stillness|calm|warmth|weight|fragility|harmony|magnitude|grace|determination|resilience|peace|contrast|isolation|melancholy|awe|power|depth|elegance)'
const SUBST_CAPTURING_ABSTRATO_V8 = '(?:vastness|essence|beauty|grandeur|serenity|solitude|wonder|awe|scale|mood|atmosphere|emotion|loneliness|melancholy|isolation|stillness|sense\\s+of|feeling\\s+of|spirit\\s+of\\s+(?:adventure|freedom|discovery|the\\s+era|the\\s+moment|hope|resilience|wonder))'
const SUBST_REFLECTING_ABSTRATO_V8 = '(?:mood|emotion|solitude|loneliness|resilience|determination|triumph|melancholy|isolation|tension|harmony|contrast|inner\\s+peace|quiet\\s+strength|weight\\s+of|passage\\s+of\\s+time|sense\\s+of|feeling\\s+of|spirit\\s+of)'

// O enchimento acaba onde começa outra oração ("… as the camera pulls back") e não sai pela metade de uma lista ("evoking wonder, hope and joy"): aí o plano fica como está.
const FIM_DO_ENCHIMENTO_2712 = String.raw`\b[^,.]*?(?=\s+(?:as|while|when|until)\b|[,.]|$)(?!,\s*(?:[\p{L}-]+\s+){0,2}[\p{L}-]+(?:,\s*(?:[\p{L}-]+\s+){0,2}[\p{L}-]+)*,?\s+and\s+(?:[\p{L}-]+\s+){0,2}[\p{L}-]+\s*(?:[.,]|$))`
const ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE = new RegExp(`,\\s*(?:evoking|conveying|symboli[sz]ing|creating a sense of|hinting at)${FIM_DO_ENCHIMENTO_2712}`, 'giu')
const ENCHIMENTO_EDITORIAL_V8_RE = new RegExp(`,\\s*(?:representing|highlighting|emphasi[sz]ing|showcasing|suggesting)\\s+(?:(?:the|a|an|their|its|his|her)\\s+)?${ADJ_ABSTRATO_V8}${SUBST_ABSTRATO_EDITORIAL_V8}${FIM_DO_ENCHIMENTO_2712}`, 'giu')
const ENCHIMENTO_CAPTURING_V8_RE = new RegExp(`,\\s*capturing\\s+(?:(?:the|a|an|their|its|his|her)\\s+)?${ADJ_ABSTRATO_V8}${SUBST_CAPTURING_ABSTRATO_V8}${FIM_DO_ENCHIMENTO_2712}`, 'giu')
const ENCHIMENTO_REFLECTING_V8_RE = new RegExp(`,\\s*reflecting\\s+(?:(?:the|a|an|their|its|his|her)\\s+)?${ADJ_ABSTRATO_V8}${SUBST_REFLECTING_ABSTRATO_V8}${FIM_DO_ENCHIMENTO_2712}`, 'giu')
const ACAO_FISICA_CONTENCAO_V8_RE = /\b(?:inside|into|within|under|beneath|behind|in a jar|in the jar|in a bottle|in the net|in a net|mid-flight|alive|trap(?:ped)?)\b/iu
// KINEO-CAMERA-DO-MOLDE-2712 [CEO 27/12: "que ela não apaga câmera que a pessoa pediu"] — a única câmera que sai é a que o NOSSO molde do último plano pôs (cenaKling4, 'final'). Fora dele, "static shot", "locked-off
// camera", "slow pull-back" ou "fades to black" pode ter vindo do pedido, escrito assim ou traduzido de qualquer língua, e o plano pronto não diz de quem é: fica.
// As peças que reconhecem o molde (shotFidelity, visualMemory, finalShotAudit, cartoonShotContinuity) aceitam as duas formas; sem isso, a cor e a ação que
// elas consertam voltavam ao erro no último plano.
const semCameraDoMolde2712 = (t: string): string => t.split(`${MOLDE_DO_FIM_2712}. `).join(`${MOLDE_DO_FIM_SEM_CAMERA_2712}. `)

const soProtecaoFim = (s: string): boolean =>
  s.replace(/,?\s*no (?:readable text|legible words)[^.]*\.?/giu, ' ').replace(/Mouth closed, no speaking\.?/giu, ' ').replace(/[^\p{L}]+/gu, '').length < 20

/** Limpa a câmera do nosso molde e o enchimento contemplativo morto antes da proteção final; preserva a ação física e a câmera pedida, e nunca quebra pontuação. Nada a limpar = o plano byte a byte. */
export function limparDesfechoEstaticoV8(plano: string, opcoes: { ativo?: boolean; frases?: boolean } = {}): string {
  const ativo = opcoes.ativo ?? (LIMPEZA_FINAL_V8_1012 === 'public')
  if (!ativo || typeof plano !== 'string' || !plano) return plano
  if (opcoes.frases === false) return semCameraDoMolde2712(plano)
  const m = [...plano.matchAll(PROTECAO_RE)].find((x) => soProtecaoFim(plano.slice(x.index ?? 0)))
  const acao = m && m.index !== undefined ? plano.slice(0, m.index) : plano
  const prot = m && m.index !== undefined ? plano.slice(m.index) : ''
  const limparSeguro = (re: RegExp) => (txt: string) => txt.replace(re, (trecho) => (ACAO_FISICA_CONTENCAO_V8_RE.test(trecho) ? trecho : ''))
  let limpa = acao
    .replace(ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE, '')
    .replace(ENCHIMENTO_EDITORIAL_V8_RE, '')
  limpa = limparSeguro(ENCHIMENTO_CAPTURING_V8_RE)(limpa)
  limpa = semCameraDoMolde2712(limparSeguro(ENCHIMENTO_REFLECTING_V8_RE)(limpa))
  if (limpa === acao) return plano
  limpa = limpa
    .replace(/\s+([,.;!?])/gu, '$1')
    .replace(/([.!?])[,;]+/gu, '$1')
    .replace(/[,;]\s*([.!?])/gu, '$1')
    .replace(/\.\s*\./gu, '.')
    .replace(/[,;:]+\s*$/u, '')
    .replace(/\s{2,}/gu, ' ')
    .trim()
  if (limpa === acao.trim() || limpa.replace(/[^\p{L}]+/gu, '').length < 12) return plano
  if (!prot) return limpa
  if (/[.!?]$/u.test(limpa) && /^,/u.test(prot)) return `${limpa} ${prot.replace(/^,\s*/u, '')}`
  return `${limpa}${prot}`
}

/** Limpa só o último plano antes de planosComAcaoAteOFim quando LIMPEZA_FINAL_V8_1012 estiver ligada para a conta. */
export function planosComLimpezaFinalV8(planos: readonly string[], opcoes?: OpcoesAcaoAteOFimV8): string[] {
  const out = [...planos]
  const k = out.length - 1
  if (k < 0 || !limpezaFinalV8Ligada(opcoes?.modoLimpezaV8 ?? LIMPEZA_FINAL_V8_1012, opcoes?.contaDaCasa === true)) return out
  out[k] = limparDesfechoEstaticoV8(out[k], { ativo: true, frases: limpezaFinalV8Ligada(opcoes?.modoFrases ?? LIMPEZA_DE_FRASES_2712, opcoes?.contaDaCasa === true) })
  return out
}

/** O último plano de PLANO_LONGO_3011 s ou mais ganha a frase do movimento até o fim, antes da proteção do FIM do plano. Os outros ficam byte a byte. */
export function comAcaoAteOFim(planos: readonly string[], segundos: readonly number[], opcoes?: OpcoesAcaoAteOFimV8): string[] {
  const out = [...planos]
  const k = out.length - 1
  if (k >= 0 && segundos.length === out.length && limpezaFinalV8Ligada(opcoes?.modoLimpezaV8 ?? LIMPEZA_FINAL_V8_1012, opcoes?.contaDaCasa === true)) {
    out[k] = limparDesfechoEstaticoV8(out[k], { ativo: true, frases: limpezaFinalV8Ligada(opcoes?.modoFrases ?? LIMPEZA_DE_FRASES_2712, opcoes?.contaDaCasa === true) })
  }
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
import { MOLDE_DO_FIM_2712, MOLDE_DO_FIM_SEM_CAMERA_2712 } from '@/lib/cinematic/cenaKling4' // KINEO-CAMERA-DO-MOLDE-2712
import { kling4TrialClipTotal, kling4TrialSceneDurations, kling4TrialSceneDurationsPelaVoz } from '@/lib/kling4Trial'
import type { PalavraDaVoz2612 } from '@/lib/cinematic/corteNaFala2612'
/** Os planos que vão ao montador do Kling 4, com a frase no último plano longo. `timing` = o mesmo que o montador recebe. */
export function planosComAcaoAteOFim(planos: readonly string[], timing: { voiceovers: readonly string[]; wordsPerSecond: number; pelaVoz?: { segundosDaVoz: number; palavras?: readonly PalavraDaVoz2612[] } | null; clipSeconds?: unknown } | undefined, opcoes?: OpcoesAcaoAteOFimV8): string[] {
  if (!timing || timing.voiceovers.length !== planos.length || !planos.length) return [...planos]
  try {
    const total = kling4TrialClipTotal(timing.clipSeconds)
    const segundos = (timing.pelaVoz ? kling4TrialSceneDurationsPelaVoz(timing.voiceovers, timing.pelaVoz.segundosDaVoz, total, timing.pelaVoz.palavras) : null) ?? kling4TrialSceneDurations(timing.voiceovers, timing.wordsPerSecond, total)
    if (opcoes) return comAcaoAteOFim(planos, segundos, opcoes)
    return comAcaoAteOFim(planos, segundos)
  } catch { return [...planos] }
}
