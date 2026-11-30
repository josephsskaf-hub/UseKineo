// ═══ KINEO-VOZ-QUE-CABE-3011 [CEO semana 3, 30/11: opção A — dry-run do pacote 1 deu PASS false em 7 de 10 filmes] ═══════════════════════════════
// Causa nos claims da auditoria: a voz de verdade durou 11,3 a 14,0 s para um clipe de 15 s (28 a 32 palavras, velocidade 0,90 a 0,96). Abaixo dos 95% do
// alvo (14,25 s) o ensaio reprova e o filme termina com 1 a 3,7 s mudos — a mesma família dos finais parados. Decisão da CEO (30/11, opção A): a voz
// desacelera SÓ quando ficaria abaixo de 95% do alvo, até o piso de 0,85; voz já longa não muda. A velocidade nova vale ao mesmo tempo para a régua do
// ensaio (narrationRate) e para a voz assinada no claim (narration_voice.speed_factor, que o /api/compose aplica). Puro. Guardião: scripts/test-voz-que-cabe-3011.mjs.
export type ModoVozQueCabe = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio, com o pedido explícito (dry_run ou direcao_3011); 'all' só com o sim da CEO depois do dono ouvir. */
export const VOZ_QUE_CABE_3011: ModoVozQueCabe = 'all' // KINEO-VIRAR-PACOTE2-3011 [dono 30/11: "Videos ficaram perfeitos / Geraram cada imagem que a pessoa pediu"]: todo cliente; a casa exata só com o pedido explícito (na rota)
export const vozQueCabeLigada = (modo: ModoVozQueCabe, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
export const PISO_DA_VOZ_3011 = 0.85
export const COBERTURA_3011 = 0.95

/** A voz que cobre 95% do alvo: `segundosNa(velocidade)` estima a fala nessa velocidade. Voz que já cobre, alvo inválido ou estimativa inválida = a mesma voz. */
export function vozQueCabe<T extends { defaultSpeed: number; speedFactor: number }>(voz: T, segundosNa: (velocidade: number) => number, alvo: number): T {
  if (!voz || !(alvo > 0) || !(voz.defaultSpeed > 0) || !(voz.speedFactor > 0)) return voz
  const d0 = segundosNa(voz.defaultSpeed)
  const minimo = COBERTURA_3011 * alvo
  if (!Number.isFinite(d0) || d0 <= 0 || d0 >= minimo) return voz
  const novo = Math.max(PISO_DA_VOZ_3011, Math.floor((voz.defaultSpeed * d0 / minimo) * 100) / 100) // para BAIXO: a fala nunca fica mais curta que a conta
  if (novo >= voz.defaultSpeed) return voz
  return { ...voz, defaultSpeed: novo, speedFactor: Math.round((voz.speedFactor * novo / voz.defaultSpeed) * 10_000) / 10_000 }
}
