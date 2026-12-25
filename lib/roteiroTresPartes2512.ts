// KINEO-TRES-PARTES-2512 — o filme de 15 s tem 3 cenas, e o nosso escritor pedia 4 partes. Medido em 35 dias no descritor forte, com a mesma instrução: roteiro com
// 3 partes, 18 avaliações e 1 com cena errada; com 4, 69 avaliações e 20. A diferença se mantém no mesmo estilo, língua, tamanho de texto e revisor.
// Aqui o escritor pede 3 momentos, um por cena, com o mesmo total de palavras. Não é colar dois momentos numa cena: isso foi pior nos filmes com personagem.
// Só o que o nosso escritor cria de uma ideia: texto colado pela pessoa, diálogo, lista prometida ("3 fatos") e filme mais longo seguem como estavam. Módulo puro: só troca texto da instrução.
export type ModoTresPartes2512 = 'off' | 'public'
/** 'off' = a instrução de 4 partes, byte a byte. */
// 25/12 08:28 — desligado: o corte final do tamanho tirava o bloco do meio, e com 3 partes sobravam só começo e fim (16 de 24 ideias medidas no ar).
// KINEO-MEIO-INTEIRO-2512: o corte agora guarda o meio, cada parte tem o seu orçamento de palavras e o escritor manda 3 versões para escolher. Só a conta da casa
// roda assim, para medir; liga para todos quando a medida no ar mostrar o meio inteiro.
export const TRES_PARTES_2512: ModoTresPartes2512 = 'off'
export const TRES_PARTES_2512_VERSAO = 'tres_partes_2512_v1'

const NUMERO = '(?:[3-9]|1\\d|20|three|four|five|six|seven|eight|nine|ten|tr[eêé]s|quatro|cuatro|cinco|seis|sete|siete|oito|ocho|nove|nueve|dez|diez|trois|quatre|cinq|sept|huit|neuf|dix|drei|vier|fünf|sechs|sieben|acht|neun|zehn|три|четыре|пять|семь|десять)'
const ITEM = '(?:things?|facts?|reasons?|ways?|tips?|myths?|secrets?|signs?|places?|habits?|rules?|lessons?|mistakes?|steps?|tricks?|examples?|coisas?|fatos?|motivos?|raz[õo]es|dicas?|mitos?|segredos?|sinais|lugares?|h[áa]bitos?|regras?|erros?|passos?|cosas?|datos?|hechos?|razones|consejos?|secretos?|señales|reglas?|errores|choses?|faits?|raisons?|conseils?|mythes?|lieux|dinge|fakten|gründe|tipps|mythen|orte|фактов|факта|вещей|вещи|причин|причины|советов|мест)'
const LISTA = new RegExp(`(?<![\\p{L}\\p{N}])(?:top\\s*${NUMERO}|${NUMERO}\\s+(?:[\\p{L}'’-]+\\s+){0,3}?${ITEM})(?![\\p{L}\\p{N}])`, 'iu')
/** A ideia promete 3 ou mais itens ("3 facts about…", "top 5…"): com 3 partes um item sumiria. */
export const ideiaEmLista2512 = (ideia: string): boolean => LISTA.test(String(ideia ?? ''))

export const tresPartesVale2512 = (p: { segundos: number; engine: unknown; naFaixa: boolean; colado: boolean; dialogo: boolean; ideia: string }, modo: ModoTresPartes2512 = TRES_PARTES_2512): boolean =>
  modo === 'public' && p.segundos === 15 && (p.engine === 'cinematic_ai' || p.engine === 'seedance') && p.naFaixa && !p.colado && !p.dialogo && !ideiaEmLista2512(p.ideia)

/** O que cada parte carrega: a história inteira cabe em 3 momentos, com começo, virada e resposta. */
export const REGRA_DAS_TRES_PARTES_2512 = `THREE MOMENTS, THREE PICTURES (overrides any section list above): this film has exactly three scenes, so write exactly three sections: HOOK, MICRO REWARD 1, PAYOFF. No MICRO REWARD 2.
- Each section is ONE moment that a single picture can show: one place, one main action. Never put two events, two places or two different facts in the same section.
- HOOK: who or what this is about and the problem or question. MICRO REWARD 1: the turn, meaning the one event or fact that changes everything, chosen because the ending needs it. PAYOFF: what happens because of it, or the concrete answer.
- Keep the total word count asked for: use the room to make these three moments clear and concrete with what the idea gives, never for a fourth event and never with an invented name or number.
- When the idea has more events than fit, keep the beginning, the turn and the ending the customer asked for, and carry a skipped step in a few words inside a sentence. Never change the ending.
- Each footage cue names what is seen in that one moment.`

/** Quantas palavras cada parte leva, para o roteiro nascer do tamanho certo em vez de ser cortado depois. */
export function orcamentoDasTresPartes2512(faixa: { min: number; max: number } | null | undefined): string {
  if (!faixa || !(faixa.min > 0) || !(faixa.max >= faixa.min)) return ''
  const de = Math.floor(faixa.min / 3), ate = Math.ceil(faixa.max / 3)
  return `\n- Word budget, counted word by word without the footage cues: HOOK ${de} to ${ate}, MICRO REWARD 1 ${de} to ${ate}, PAYOFF ${de} to ${ate}, and ${faixa.min} to ${faixa.max} in total. One sentence per section; use two only when both are very short. Count every section before you answer and rewrite the one that is outside its budget.`
}

/** O escritor manda 3 versões na mesma chamada: a que cabe sem corte vence. */
export const CANDIDATOS_2512 = 3
/** A melhor versão: escrita de verdade > serve (não é recusa, tem resposta no fim) > as 3 partes > mais perto da faixa > a primeira. Vazio só se todas vierem vazias. */
export function melhorDosCandidatos2512(textos: readonly string[], a: { faixa: { min: number; max: number }; contar: (t: string) => number; partes: (t: string) => ReadonlyArray<{ label: string; words: number }>; serve: (t: string) => boolean }): string {
  const nota = (t: string, i: number): number[] => {
    if (!t) return [0, 0, 0, 0, -i]
    const partes = a.partes(t).filter((s) => s.words > 0).map((s) => s.label).join('|')
    const n = a.contar(t), fora = n < a.faixa.min ? a.faixa.min - n : n > a.faixa.max ? n - a.faixa.max : 0
    return [1, a.serve(t) ? 1 : 0, partes === 'HOOK|MICRO REWARD 1|PAYOFF' ? 1 : 0, -fora, -i]
  }
  const vence = (x: number[], y: number[]): boolean => { for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] > y[k]; return false }
  let melhor = '', dele: number[] | null = null
  textos.forEach((t, i) => { const v = nota(String(t ?? ''), i); if (!dele || vence(v, dele)) { melhor = String(t ?? ''); dele = v } })
  return melhor
}

const TROCAS: ReadonlyArray<readonly [RegExp, string]> = [
  // instrução curta (editor da web)
  [/Keep the four headers and footage cues in English\./g, 'Keep the three headers and footage cues in English.'],
  [/Output exactly four lines with a complete short sentence on each\./g, 'Output exactly three lines, each with one or two complete short sentences about the same moment.'],
  [/^MICRO REWARD 1: \[Pexels: FOOTAGE_CUE\] The next action or first concrete clue\.\nMICRO REWARD 2: [^\n]*\n/gm, 'MICRO REWARD 1: [Pexels: FOOTAGE_CUE] The turn: the one action or concrete clue that changes everything.\n'],
  [/across the four lines\./g, 'across the three lines.'],
  [/^Keep the two middle actions continuous\. /gm, ''],
  // instrução longa, faixa do filme grátis e nova tentativa
  [/use ONLY these sections, in this order: HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF\. Skip MICRO REWARD 3,/g, 'use ONLY these sections, in this order: HOOK, MICRO REWARD 1, PAYOFF. Skip MICRO REWARD 2, MICRO REWARD 3,'],
  [/^- Still HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF — and/gm, '- Only HOOK, MICRO REWARD 1, PAYOFF — and'],
  [/ONLY these 4 sections, each on its own line, in this order: HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF\. Do NOT write MICRO REWARD 3,/g, 'ONLY these 3 sections, each on its own line, in this order: HOOK, MICRO REWARD 1, PAYOFF. Do NOT write MICRO REWARD 2, MICRO REWARD 3,'],
]

/** A instrução do escritor com 3 partes no lugar de 4. `regra` = acrescenta a regra dos três momentos no fim (uma vez); `faixa` = com o orçamento de cada parte. */
export function comTresPartes2512(instrucao: string, vale: boolean, regra = true, faixa: { min: number; max: number } | null = null): string {
  if (!vale) return instrucao
  let saida = String(instrucao ?? '')
  for (const [de, para] of TROCAS) saida = saida.replace(de, para)
  return regra && !saida.includes(REGRA_DAS_TRES_PARTES_2512) ? `${saida}\n\n${REGRA_DAS_TRES_PARTES_2512}${orcamentoDasTresPartes2512(faixa)}` : saida
}
