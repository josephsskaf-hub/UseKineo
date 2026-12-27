import { STANDARD_FILM_NAME } from '../seo/citacoesRotina1711'
// KINEO-CREDITO-EM-MINUTOS-2026-09-25 — decisão do fundador ("minutos"): a moeda continua o crédito universal, mas a
// TELA traduz crédito em tempo de vídeo por motor. Fonte única: o mesmo creditCostForDuration que cobra o render.
// Nada aqui muda preço; é só leitura da régua que já existe.
import { creditCostForDuration, DURATION_REFERENCE_SECONDS, type Quality } from '@/lib/credits/engineCost'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export interface EngineMinutes { quality: Quality; label: string; creditsPerMinute: number; minutes: number }

/** Motores mostrados na tradução, do mais barato ao mais caro (nomes públicos do site). */
export const MINUTE_ENGINES: ReadonlyArray<{ quality: Quality; label: string }> = [
  { quality: 'fast', label: 'Kineo 1' },
  { quality: 'cinematic_ai', label: STANDARD_FILM_NAME },
  { quality: 'cinematic_h3', label: 'MiniMax H3' }, // KINEO-MOTORES-SAEM-0511: saem Kling 2.5 e Veo 3.1
  { quality: 'cinematic_hollywood', label: 'Kling 4.0' },
]

/** Quantos minutos de vídeo pago um saldo de créditos rende em cada motor (arredondado para baixo, meio minuto). */
export function creditsToMinutes(credits: number, engines = MINUTE_ENGINES, regra?: RegraDoCredito): EngineMinutes[] {
  const saldo = Number.isFinite(credits) ? Math.max(0, Math.floor(credits)) : 0
  return engines.map(({ quality, label }) => {
    const creditsPerMinute = creditCostForDuration(quality, true, DURATION_REFERENCE_SECONDS, regra)
    const minutes = creditsPerMinute > 0 ? Math.floor((saldo / creditsPerMinute) * 2) / 2 : 0
    return { quality, label, creditsPerMinute, minutes }
  })
}

/** "6 min of Seedance 1.5 · 2.5 min of Kling 2.5 · 1 min of Kling 3" — só os motores que rendem ao menos meio minuto. */
// KINEO-FILME-GRATIS-15S-2026-09-29 — o exemplo padrão trocou o Kineo 1 (fora do catálogo público) pelo Kling 2.5. Só o
// EXEMPLO muda: créditos e preços cobrados (inclusive a descrição da Stripe do passe de anúncios) seguem os mesmos.
export function minutesLine(
  credits: number,
  pick: Quality[] = ['cinematic_ai', 'cinematic_h3', 'cinematic_hollywood'], // KINEO-MOTORES-SAEM-0511
  format: (engine: EngineMinutes) => string = (e) => `${Number.isInteger(e.minutes) ? e.minutes : e.minutes.toFixed(1)} min of ${e.label}`,
  regra?: RegraDoCredito,
): string {
  return creditsToMinutes(credits, MINUTE_ENGINES, regra)
    .filter((e) => pick.includes(e.quality) && e.minutes >= 0.5)
    .map(format)
    .join(' · ')
}
