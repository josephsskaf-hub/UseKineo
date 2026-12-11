// KINEO-FIM-ATE-A-IMAGEM-1112 v2 [CEO 11/12 16:30 "31,2 s para 35 pedidos … abaixo do alvo é defeito" · revisão da CEO 16:55: "o conserto troca
// um defeito por outro"]. Filme de prova 44ec2f66 (Gemini Omni 15 + 9 + 11 s): a fal entregou 15,04 + 9,02 + 11,03 s de imagem, a voz leu 96
// palavras em 31,2 s e a montagem (lib/compose.ts, Push #199) fecha o filme na voz — 3,9 s de imagem paga cortados dos blocos 2 e 3.
// A v1 esticava até a imagem útil inteira e o planejador (planCappedClipTimeline) largava a âncora da fala: com total 34,8 s o bloco 3 entrava
// 1,1 s DEPOIS da fala dele — voz fora de sincronia na virada de bloco.
// Regra v2: as âncoras da fala mandam. Só o ÚLTIMO bloco toca inteiro: total = min(imagem útil, entrada do último bloco + o comprimento útil
// dele, voz + RABO_MAX_1112), um décimo para baixo, nunca abaixo da voz. Sem âncoras da fala (clipSpeech) não estica. E a prova é o próprio
// planejador: com o total novo nenhum bloco pode entrar depois de onde entrava com o total da voz (tolerância de 0,05 s); se entrar, não estica.
// Fora do multibloco Omni, com avatar ou com a chave 'off': nada muda. Puro (o planejador vem injetado).

export type ModoFimAteAImagem1112 = 'off' | 'public'
export const FIM_ATE_A_IMAGEM_1112: ModoFimAteAImagem1112 = 'public'
export const FIM_ATE_A_IMAGEM_VERSAO_1112 = 'fim_ate_a_imagem_1112_v2'
/** Segundos de imagem depois da última palavra, no máximo (o plano final com a música). */
export const RABO_MAX_1112 = 5
/** Quanto um bloco pode entrar depois de onde entrava com o total da voz (arredondamento do planejador). */
export const TOLERANCIA_ENTRADA_1112 = 0.05

type Trecho = { clip: number; time: number; len: number }
export type PlanejadorDaLinha1112 = (input: {
  totalDuration: number
  clipSeconds: ReadonlyArray<number>
  anchors?: ReadonlyArray<number> | null
  trimStart: number
  overlap: number
  naoReciclar?: boolean
}) => ReadonlyArray<Trecho>

export type MotivoFim1112 = 'esticou' | 'chave_off' | 'fora_do_multibloco' | 'sem_ancoras' | 'voz_ja_cobre' | 'atrasaria_bloco'

const floor3 = (v: number): number => Math.floor(v * 1000 + 1e-6) / 1000
const floor1 = (v: number): number => Math.floor(v * 10 + 1e-6) / 10

/** Instante em que cada clipe entra na linha do tempo (o 1º trecho dele); null = o clipe não aparece. */
function entradas(trechos: ReadonlyArray<Trecho>, n: number): Array<number | null> {
  const out: Array<number | null> = new Array(n).fill(null)
  for (const t of trechos) if (t.clip >= 0 && t.clip < n && out[t.clip] === null) out[t.clip] = t.time
  return out
}

export function esticarAteAImagemOmni1112(args: {
  modo?: ModoFimAteAImagem1112
  omniMultiBloco: boolean
  totalDuration: number
  clipSeconds: readonly number[] | null | undefined
  /** Instante em que a fala de cada bloco começa (clipSpeechAnchors), um por bloco. */
  anchors: readonly number[] | null | undefined
  planejar: PlanejadorDaLinha1112
  trimStart?: number
  overlap?: number
}): { versao: string; totalDuration: number; esticou: boolean; motivo: MotivoFim1112; raboSegundos: number; entradaUltimo: number | null } {
  const voz = args.totalDuration
  const fica = (motivo: MotivoFim1112, entradaUltimo: number | null = null) => ({ versao: FIM_ATE_A_IMAGEM_VERSAO_1112, totalDuration: voz, esticou: false, motivo, raboSegundos: 0, entradaUltimo })
  if ((args.modo ?? FIM_ATE_A_IMAGEM_1112) !== 'public') return fica('chave_off')
  if (args.omniMultiBloco !== true) return fica('fora_do_multibloco')
  const clips = args.clipSeconds
  const anc = args.anchors
  if (!Array.isArray(clips) || clips.length < 2 || !clips.every((s) => typeof s === 'number' && Number.isFinite(s) && s > 0.5 && s <= 30)) return fica('sem_ancoras')
  if (!Array.isArray(anc) || anc.length !== clips.length || !anc.every((t) => typeof t === 'number' && Number.isFinite(t) && t >= 0)) return fica('sem_ancoras')
  if (!Number.isFinite(voz) || voz <= 0) return fica('sem_ancoras')
  const trim = Math.max(0, args.trimStart ?? 0.1)
  const overlap = Math.max(0, args.overlap ?? 0.06)
  const caps = clips.map((s) => Math.max(0.5, floor3(s - trim - overlap)))
  const util = caps.reduce((a, b) => a + b, 0)
  const n = clips.length
  const entradaUltimo = anc[n - 1]
  const alvo = floor1(Math.min(util, entradaUltimo + caps[n - 1], voz + RABO_MAX_1112))
  if (!(alvo > voz + 0.05)) return fica('voz_ja_cobre', entradaUltimo)
  // a prova: o planejador de verdade, com o total da voz e com o total novo — nenhum bloco entra mais tarde
  const plano = (total: number) => entradas(args.planejar({ totalDuration: total, clipSeconds: clips, anchors: anc, trimStart: trim, overlap, naoReciclar: true }), n)
  const antes = plano(voz)
  const depois = plano(alvo)
  for (let i = 1; i < n; i++) {
    const a = antes[i]
    const d = depois[i]
    if (d === null) return fica('atrasaria_bloco', entradaUltimo)
    const limite = Math.max(anc[i], a ?? anc[i]) + TOLERANCIA_ENTRADA_1112
    if (d > limite) return fica('atrasaria_bloco', entradaUltimo)
  }
  return { versao: FIM_ATE_A_IMAGEM_VERSAO_1112, totalDuration: alvo, esticou: true, motivo: 'esticou', raboSegundos: Math.round((alvo - voz) * 100) / 100, entradaUltimo }
}
