// KINEO-VOZ-LENTA-1112 [CEO 11/12 17:16: "VOZ MAIS LENTA quando a fala fica abaixo de 95% do alvo: SIM"]
//
// O espelho da KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 (que re-sintetiza a MESMA fala mais rápida quando a voz passa da imagem útil).
// No filme em blocos do Omni a voz real lê de 2,4 a 3,3 palavras/s (24 filmes, 14 dias); com a régua de 2,85 a voz rápida fecha
// o filme curto (a614d9da: 95 palavras em 30,67 s para 35 pedidos). Aqui a mesma fala é re-sintetizada mais devagar:
//   - só quando a voz medida fica abaixo de 95% do alvo;
//   - mira 97% do alvo, nunca depois de (imagem útil − 0,5 s) — a mesma folga do fim da régua 0912;
//   - piso ×0,92 (CEO: abaixo disso a voz arrasta e o cliente ouve);
//   - texto idêntico, só o ritmo muda; a voz nova só fica se ficou mais longa e ainda coube na imagem útil.
// Módulo puro (sem rede, sem banco, sem env).

export type ModoVozLenta1112 = 'off' | 'public'

/** 'public' = todas as contas (CEO 17:16: "nasce 'public' (custo de centavos)"). 'off' = como a main 4a3921230. */
export const VOZ_LENTA_1112: ModoVozLenta1112 = 'public'
export const VOZ_LENTA_VERSAO_1112 = 'voz_lenta_multibloco_1112_v1'
export const VOZ_LENTA_EVENTO_1112 = 'multibloco_voz_lenta_1112'

/** Abaixo desta fração do alvo a voz é curta. */
export const VOZ_LENTA_GATILHO_1112 = 0.95
/** A voz nova mira esta fração do alvo. */
export const VOZ_LENTA_MIRA_1112 = 0.97
/** Nunca mais lenta que isto. */
export const VOZ_LENTA_PISO_1112 = 0.92
/** A voz termina pelo menos isto antes do fim da imagem útil (MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912). */
export const VOZ_LENTA_FOLGA_S_1112 = 0.5
/** Ganho menor que isto (fator acima de 0,995) não paga a TTS. */
const GANHO_MINIMO_1112 = 0.995

export type MotivoVozLenta1112 = 'lenta' | 'chave_off' | 'sem_medida' | 'voz_ja_cobre' | 'nao_cabe' | 'ganho_pequeno'

export function desaceleracaoDaVoz1112(a: {
  modo?: ModoVozLenta1112
  vozSegundos: number
  alvoSegundos: number | null | undefined
  imagemUtilSegundos: number | null | undefined
}): { precisa: boolean; fator: number; vozAlvo: number | null; vozPrevista: number | null; motivo: MotivoVozLenta1112 } {
  const fica = (motivo: MotivoVozLenta1112) => ({ precisa: false, fator: 1, vozAlvo: null, vozPrevista: null, motivo })
  if ((a.modo ?? VOZ_LENTA_1112) === 'off') return fica('chave_off')
  const voz = a.vozSegundos
  const alvo = a.alvoSegundos
  const util = a.imagemUtilSegundos
  if (!(voz > 0) || typeof alvo !== 'number' || !(alvo > 0) || typeof util !== 'number' || !(util > VOZ_LENTA_FOLGA_S_1112)) return fica('sem_medida')
  if (voz >= alvo * VOZ_LENTA_GATILHO_1112) return fica('voz_ja_cobre')
  const teto = util - VOZ_LENTA_FOLGA_S_1112
  const vozAlvo = Math.round(Math.min(alvo * VOZ_LENTA_MIRA_1112, teto) * 1000) / 1000
  if (!(vozAlvo > voz)) return fica('nao_cabe')
  const fator = Math.max(VOZ_LENTA_PISO_1112, Math.ceil((voz / vozAlvo) * 1000) / 1000)
  if (fator > GANHO_MINIMO_1112) return fica('ganho_pequeno')
  const vozPrevista = Math.round((voz / fator) * 1000) / 1000
  if (vozPrevista > teto) return fica('nao_cabe')
  return { precisa: true, fator, vozAlvo, vozPrevista, motivo: 'lenta' }
}

/** A voz re-sintetizada só fica se ficou mais longa que a de antes e ainda termina antes de (imagem útil − 0,5 s). */
export function aceitaVozLenta1112(a: { vozAntes: number; vozDepois: number; imagemUtilSegundos: number }): boolean {
  return a.vozDepois > a.vozAntes && a.vozDepois <= a.imagemUtilSegundos - VOZ_LENTA_FOLGA_S_1112
}
