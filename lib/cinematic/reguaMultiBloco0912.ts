// KINEO-REGUA-MULTIBLOCO-0912 [CEO 09/12, "Sim" do dono 09/12 para "conserto a conta de palavras que deixa o filme curto"]
//
// O filme longo Standard que vai ao Gemini Omni em blocos (omni_multibloco_0612: casa e, desde a decisão A de 09/12, o
// assinante de 17..60 s) é narrado pela voz clássica da casa numa faixa só. A régua por voz (lib/speechRate
// CLASSIC_VOICE_WORDS_PER_SECOND, medida em 15/09 em filmes de muitas cenas) dá alloy × 0,9 e onyx × 0,92 = 2,3 pal/s;
// medido nos filmes multibloco entregues (render_delivered_measured, palavras ÷ segundos do MP4):
//   · alloy × 0,90: 2,78 (45 s, 114 pal, 41,0 s) · 2,81 (35 s, 97 pal, 34,5 s, duas vezes) · 2,75 (35 s, 84 pal, 30,5 s)
//   · onyx × 0,92: 2,88 (60 s, 171 pal, 59,4 s, duas vezes) · 2,75 (60 s, 163 pal, 59,4 s)
//   · nova × 0,97: 2,85 (35 s, 114 pal, 40,0 s)
// → 2,94 a 3,13 pal/s na velocidade 1,0. A régua antiga errava ~20 % para baixo, e isso tinha três efeitos:
//   1. o ensaio de US$ 0 esperava 103 palavras para 45 s e aprovava um roteiro que sai com 41 s (91 %);
//   2. o portão do roteiro literal (95 % do alvo) deixava passar roteiro que entrega ~82 % do tempo;
//   3. a montagem (escalador, lib/compose) CORTAVA a narração da IA para 2,3 × segundos (140 → 103 palavras em 45 s:
//      um quarto da história fora, e o filme ainda saía curto).
// Conserto: nesse caminho, e só em inglês (a língua medida), a régua passa a 3,1 × velocidade da persona × velocidade
// do roteiro — a ponta de cima do medido, a mesma base 3,1 do escritor do Standard (lib/scriptWriterRate). Errar para
// cima deixa o filme um pouco MAIS longo que o alvo ("passar do alvo é bom; ficar abaixo é defeito", dono 02/09).
// Chave 'off' = a régua de sempre, byte a byte (a função devolve null e ninguém muda nada).

import { duracoesDosBlocosOmni0612 } from '@/lib/cinematic/omniMultiBloco0612'

export type ModoReguaMultiBloco0912 = 'public' | 'off'
export const REGUA_MULTIBLOCO_0912: ModoReguaMultiBloco0912 = 'public'
export const REGUA_MULTIBLOCO_0912_VERSAO = 'regua_multibloco_0912_v1'
/** Palavras por segundo da voz clássica, a 1,0, nos filmes multibloco (ponta de cima do medido: 2,94–3,13). */
export const MULTIBLOCO_PAL_S_A_1_0912 = 3.1
/** Línguas com medida. Fora delas, a régua de sempre. */
export const MULTIBLOCO_LINGUAS_MEDIDAS_0912: ReadonlySet<string> = new Set(['en'])

const faixa = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(2, Math.max(0.5, v)) : 1 // a mesma faixa de lib/speechRate

/**
 * A régua (pal/s) do filme multibloco narrado pela voz clássica, ou null quando não se aplica (chave off, não é
 * multibloco, família hollywood, língua sem medida). null = o chamador fica com a régua que já tinha.
 */
export function reguaDoMultiBloco0912(a: {
  modo?: ModoReguaMultiBloco0912
  ehMultiBloco: boolean
  family: 'classic' | 'hollywood'
  personaSpeed?: number | null
  speed?: number | null
  language?: string | null
}): number | null {
  const modo = a.modo ?? REGUA_MULTIBLOCO_0912
  if (modo !== 'public') return null
  if (a.ehMultiBloco !== true || a.family !== 'classic') return null
  const lingua = String(a.language ?? 'en').trim().toLowerCase().slice(0, 2)
  if (!MULTIBLOCO_LINGUAS_MEDIDAS_0912.has(lingua)) return null
  return Math.round(MULTIBLOCO_PAL_S_A_1_0912 * faixa(a.personaSpeed) * faixa(a.speed) * 100) / 100
}

/**
 * [revisor 09/12, defeito 1] A previsão da rota: o filme VAI em blocos? A porta (resolverViaMultiBloco0612) devolve ativa para
 * toda conta da casa, mas o despacho ainda exige Standard, sem estrela, 16..60 s, aspecto 9:16|16:9 e nenhum Kling 4 grátis
 * no lugar (omniMultiBlocoDespacho0612 + montarBlocosOmni0612). Sem estas travas, a casa planejaria Kling/Veo/90 s na régua errada.
 */
export function vaiEmBlocos0912(a: {
  viaAtiva: boolean
  hollywoodPath: boolean
  ehStandard: boolean
  estrelaAtiva: boolean
  segundos: number
  aspecto: string | null | undefined
  kling4Candidato: boolean
}): boolean {
  if (a.viaAtiva !== true || a.hollywoodPath || a.ehStandard !== true || a.estrelaAtiva || a.kling4Candidato) return false
  if (a.aspecto && a.aspecto !== '9:16' && a.aspecto !== '16:9') return false
  return duracoesDosBlocosOmni0612(a.segundos) != null
}

/** O claim assinado do nascimento diz se o filme foi despachado em blocos ao Gemini (a montagem lê isto). */
export function claimEhMultiBloco0912(response: unknown): boolean {
  if (!response || typeof response !== 'object') return false
  const mb = (response as Record<string, unknown>).omni_multibloco_0612
  return !!mb && typeof mb === 'object'
}
