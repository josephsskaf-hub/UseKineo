// KINEO-ORDEM-DO-FIM-2612 — no filme em blocos, o que ceder quando a voz é maior que a imagem. A voz nunca é cortada.
//
// Antes a voz acelerava primeiro, até 1,25 vez, e o que ainda faltasse era cortado (de 10 a 23/12 a voz passou da imagem em 11 de 16 filmes). A ordem da CEO, 26/12:
//   (a) meio segundo de filme depois da voz (KINEO-FOLGA-NO-FIM-2612);
//   (b) a imagem mais lenta, até 80 %;
//   (c) a voz mais rápida, até 1,15 vez;
//   (d) o fim do último bloco em câmera lenta, a 50 % (o mínimo documentado do Creatomate), por até 2,5 s a mais; só se nem isso bastar a voz vai até 1,25.
// O que faltar depois disso ainda sai da câmera lenta: a montagem (imagemLentaParaOFim2412) cobre a voz medida, seja ela qual for. Módulo puro.
import type { ModoDaChave2612 } from '@/lib/cinematic/chaveCasa2612'

export type ModoOrdemDoFim2612 = ModoDaChave2612
/** 'off' = a ordem de antes: voz até 1,25, imagem até 80 %, e o filme acaba na última imagem. */
export const ORDEM_DO_FIM_2612: ModoOrdemDoFim2612 = 'public'
export const ORDEM_DO_FIM_VERSAO_2612 = 'ordem_do_fim_2612'
export const FOLGA_DA_ORDEM_2612 = 0.5
export const IMAGEM_MIN_2612 = 0.8
export const VOZ_CONFORTO_2612 = 1.15
export const VOZ_MAX_2612 = 1.25
export const CAUDA_LENTA_MAX_2612 = 2.5
export const VELOCIDADE_DA_CAUDA_2612 = 0.5

const TRIM = 0.1, OVERLAP = 0.06
/** Quanto a imagem dos blocos cobre a esta velocidade, na conta do planejador. */
export const imagemCobre2612 = (blocos: readonly number[], velocidade: number): number => blocos.reduce((t, s) => t + (s - TRIM) / velocidade - OVERLAP, 0)

export type Aceleracao2612 = { precisa: boolean; fator: number; acimaDoNatural: boolean; cobreTudo: boolean }
/** Quanto a voz precisa acelerar, já contando com a imagem mais lenta. null = desligada, ou sem os blocos: vale a conta de antes. */
export function aceleracaoNaOrdem2612(a: { vozSegundos: number; blocos: ReadonlyArray<number> | null | undefined; modo?: ModoOrdemDoFim2612 }): Aceleracao2612 | null {
  const { vozSegundos: voz, blocos } = a
  if ((a.modo ?? ORDEM_DO_FIM_2612) !== 'public' || !Array.isArray(blocos) || !blocos.length || !blocos.every((s) => Number.isFinite(s) && s > 1 && s <= 30) || !(voz > 0)) return null
  const alcance = imagemCobre2612(blocos, IMAGEM_MIN_2612) - FOLGA_DA_ORDEM_2612, cima = (x: number) => Math.ceil(x * 1000 - 1e-6) / 1000
  if (voz <= alcance) return { precisa: false, fator: 1, acimaDoNatural: false, cobreTudo: true }
  const so = cima(voz / alcance), comCauda = cima(voz / (alcance + CAUDA_LENTA_MAX_2612))
  const fator = so <= VOZ_CONFORTO_2612 ? so : Math.min(VOZ_MAX_2612, Math.max(VOZ_CONFORTO_2612, comCauda))
  return { precisa: true, fator, acimaDoNatural: fator > VOZ_CONFORTO_2612, cobreTudo: comCauda <= VOZ_MAX_2612 }
}

/** A voz refeita nem sempre encurta o que se pediu. Mede de novo: se a câmera lenta ainda passaria de 2,5 s e há voz para acelerar, o próximo fator (sobre a voz original). null = já está bom. */
export function maisAceleracao2612(a: { vozMedida: number; fator: number; blocos: ReadonlyArray<number> | null | undefined }): number | null {
  if (!Array.isArray(a.blocos) || !a.blocos.length || !(a.vozMedida > 0) || !(a.fator < VOZ_MAX_2612)) return null
  const limite = imagemCobre2612(a.blocos, IMAGEM_MIN_2612) - FOLGA_DA_ORDEM_2612 + CAUDA_LENTA_MAX_2612
  return a.vozMedida <= limite + 0.05 ? null : Math.min(VOZ_MAX_2612, Math.ceil(a.fator * (a.vozMedida / limite) * 1000) / 1000)
}

/** Até quanto a voz cabe só com a imagem mais lenta: o teto de uma regravação. null = desligada ou sem os blocos. */
export const tetoDaVoz2612 = (blocos: ReadonlyArray<number> | null | undefined, modo: ModoOrdemDoFim2612 = ORDEM_DO_FIM_2612): number | null => (modo === 'public' && Array.isArray(blocos) && blocos.length ? imagemCobre2612(blocos, IMAGEM_MIN_2612) - FOLGA_DA_ORDEM_2612 : null)

export type Peca2612 = { time: number; duration: number; trimStart: number; velocidade: number }
/** O trecho de um bloco na tela: uma peça na velocidade do filme, ou duas quando ele dura mais que o arquivo: a segunda, no fim, é a câmera lenta. Nenhuma pede quadro que o arquivo não tem. */
export function pecasDoTrecho2612(t: { time: number; duration: number; trimStart: number }, arquivo: number, velocidade: number): Peca2612[] {
  const r3 = (v: number) => Math.round(v * 1000) / 1000, resta = arquivo - t.trimStart, inteira = [{ ...t, velocidade }]
  if (!(resta > 0) || t.duration * velocidade <= resta + 0.002 || velocidade <= VELOCIDADE_DA_CAUDA_2612) return inteira
  const lenta = Math.min(t.duration, (t.duration * velocidade - resta) / (velocidade - VELOCIDADE_DA_CAUDA_2612)), normal = Math.floor((t.duration - lenta) * 1000) / 1000
  if (normal < 0.05) return [{ ...t, velocidade: VELOCIDADE_DA_CAUDA_2612 }]
  return [{ ...t, duration: r3(normal + OVERLAP), velocidade }, { time: r3(t.time + normal), duration: r3(t.duration - normal), trimStart: r3(t.trimStart + normal * velocidade), velocidade: VELOCIDADE_DA_CAUDA_2612 }]
}

/** O zoom do bloco partido em duas peças é um movimento só: cada peça faz a sua parte do caminho de 100 a 108 % (ou de volta), e a segunda começa onde a primeira está naquele instante. */
export function escalasDaPeca2612(p: { time: number; duration: number }, inicio: number, duracao: number, aproxima: boolean): [number, number] {
  const em = (t: number) => { const x = Math.max(0, Math.min(1, (t - inicio) / duracao)) * 8; return Math.round((aproxima ? 100 + x : 108 - x) * 100) / 100 }
  return [em(p.time), em(p.time + p.duration)]
}
