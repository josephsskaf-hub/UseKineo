// KINEO-VOZ-LENTA-1112 [CEO 11/12 17:16: "VOZ MAIS LENTA quando a fala fica abaixo de 95% do alvo: SIM"]
//
// O espelho da KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 (que re-sintetiza a MESMA fala mais rápida quando a voz passa da imagem útil).
// No filme em blocos do Omni a voz real lê de 2,4 a 3,3 palavras/s (24 filmes, 14 dias); com a régua de 2,85 a voz rápida fecha
// o filme curto (a614d9da: 95 palavras em 30,67 s para 35 pedidos). Aqui a mesma fala é re-sintetizada mais devagar:
//   - só quando a voz medida fica abaixo de 95% do alvo;
//   - mira 97% do alvo, nunca depois de (imagem útil − 0,5 s) — a mesma folga do fim da régua 0912;
//   - piso ×0,92 (CEO: abaixo disso a voz arrasta e o cliente ouve);
//   - texto idêntico, só o ritmo muda; a voz nova só fica se ficou mais longa e ainda coube na imagem útil.
//   - KINEO-VOZ-PISO-EFETIVO-1112 [VOLTA da CEO 17:36]: o piso vale na voz EFETIVA — velocidade do áudio atual × fator × persona ≥ 0,85
//     (o mesmo VOZ_PISO_EFETIVO do corretivo). Persona 0,92 ou corretivo já no piso: o fator sobe até o piso; se o ganho some, não
//     re-sintetiza (motivo 'piso_efetivo'). Vale o maior dos dois pisos (×0,92 no fator, 0,85 na voz efetiva).
// Módulo puro (sem rede, sem banco, sem env).

import { VOZ_PISO_EFETIVO } from '@/lib/vozPisoEfetivo'

export type ModoVozLenta1112 = 'off' | 'public'

/** 'public' = todas as contas (CEO 17:16: "nasce 'public' (custo de centavos)"). 'off' = como a main 4a3921230. */
export const VOZ_LENTA_1112: ModoVozLenta1112 = 'public'
export const VOZ_LENTA_VERSAO_1112 = 'voz_lenta_multibloco_1112_v4' // v4: piso sem persona na voz MiniMax (KINEO-VOZ-PISO-MINIMAX-1112) // v2: piso efetivo (KINEO-VOZ-PISO-EFETIVO-1112) · v3: a persona é a da TTS sobre o texto final (KINEO-VOZ-PISO-PERSONA-1112)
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

export type MotivoVozLenta1112 = 'lenta' | 'chave_off' | 'sem_medida' | 'voz_ja_cobre' | 'nao_cabe' | 'ganho_pequeno' | 'piso_efetivo'

export function desaceleracaoDaVoz1112(a: {
  modo?: ModoVozLenta1112
  vozSegundos: number
  alvoSegundos: number | null | undefined
  imagemUtilSegundos: number | null | undefined
  /** KINEO-VOZ-PISO-EFETIVO-1112 — a velocidade pedida à TTS no áudio atual (velocidadeDoAudio0912; o corretivo pode tê-la baixado) */
  velocidadeAtual?: number | null
  /** KINEO-VOZ-PISO-EFETIVO-1112 — a velocidade da persona (defaultSpeed), que a TTS multiplica pela pedida */
  personaSpeed?: number | null
}): { precisa: boolean; fator: number; vozAlvo: number | null; vozPrevista: number | null; motivo: MotivoVozLenta1112; velocidadeEfetivaAntes: number; velocidadeEfetivaDepois: number | null } {
  const velocidade = typeof a.velocidadeAtual === 'number' && a.velocidadeAtual > 0 ? a.velocidadeAtual : 1
  const persona = typeof a.personaSpeed === 'number' && a.personaSpeed > 0 ? a.personaSpeed : 1
  const velocidadeEfetivaAntes = Math.round(velocidade * persona * 10000) / 10000
  const fica = (motivo: MotivoVozLenta1112) => ({ precisa: false, fator: 1, vozAlvo: null, vozPrevista: null, motivo, velocidadeEfetivaAntes, velocidadeEfetivaDepois: null })
  if ((a.modo ?? VOZ_LENTA_1112) === 'off') return fica('chave_off')
  const voz = a.vozSegundos
  const alvo = a.alvoSegundos
  const util = a.imagemUtilSegundos
  if (!(voz > 0) || typeof alvo !== 'number' || !(alvo > 0) || typeof util !== 'number' || !(util > VOZ_LENTA_FOLGA_S_1112)) return fica('sem_medida')
  if (voz >= alvo * VOZ_LENTA_GATILHO_1112) return fica('voz_ja_cobre')
  const teto = util - VOZ_LENTA_FOLGA_S_1112
  const vozAlvo = Math.round(Math.min(alvo * VOZ_LENTA_MIRA_1112, teto) * 1000) / 1000
  if (!(vozAlvo > voz)) return fica('nao_cabe')
  const fatorPedido = Math.max(VOZ_LENTA_PISO_1112, Math.ceil((voz / vozAlvo) * 1000) / 1000)
  // KINEO-VOZ-PISO-EFETIVO-1112 — o menor fator que mantém a voz efetiva no piso (arredondado para cima: nunca abaixo de 0,85)
  const fatorPisoEfetivo = Math.ceil((VOZ_PISO_EFETIVO / (velocidade * persona)) * 1000 - 1e-9) / 1000
  const fator = Math.max(fatorPedido, fatorPisoEfetivo)
  if (fator > GANHO_MINIMO_1112) return fica(fatorPisoEfetivo > fatorPedido ? 'piso_efetivo' : 'ganho_pequeno')
  const vozPrevista = Math.round((voz / fator) * 1000) / 1000
  if (vozPrevista > teto) return fica('nao_cabe')
  return { precisa: true, fator, vozAlvo, vozPrevista, motivo: 'lenta', velocidadeEfetivaAntes, velocidadeEfetivaDepois: Math.round(velocidade * persona * fator * 10000) / 10000 }
}

/** A voz re-sintetizada só fica se ficou mais longa que a de antes e ainda termina antes de (imagem útil − 0,5 s). */
export function aceitaVozLenta1112(a: { vozAntes: number; vozDepois: number; imagemUtilSegundos: number }): boolean {
  return a.vozDepois > a.vozAntes && a.vozDepois <= a.imagemUtilSegundos - VOZ_LENTA_FOLGA_S_1112
}
