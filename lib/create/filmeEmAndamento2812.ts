// FILME-EM-ANDAMENTO-2812 — quem está em /create/film ou /create/cartoon com um filme sendo feito lê isso numa linha acima da caixa, com o tempo que
// falta. Um toque abre a espera, com as fotos da história, por cima da página: o texto da caixa não sai do lugar e nenhum filme começa.
// A pergunta ao servidor, o intervalo e a medida são os da pílula (components/ActiveRenderPill.tsx). Aqui mora só o que a linha diz.
// VOLTA: 'off' devolve a tela de antes, sem a linha e sem a pergunta. Guardião: scripts/test-filme-em-andamento-na-criacao-2812.mjs.
import { firstFilmReadyKey } from '@/lib/growth/firstFilmReadyGate1012'
import { deriveRenderWaitBounds } from '@/lib/renderWaitCopy'

export const FILME_NA_CRIACAO_2812 = 'public' as 'off' | 'public'

/** Fora do filme medido (15 s no motor Standard), a faixa é a que a sala de espera já mostra: "Usually ready in 5–10 minutes." */
export const FAIXA_SEM_MEDIDA_2812 = [5, 10] as const

/** A frase da linha, em inglês: "o que acontece · quanto falta". É a faixa medida da sala de espera menos os minutos que já passaram. */
export function linhaDoFilme2812(f: { comecouEm: number; agora: number; segundos?: number | null; motor?: string | null }): string {
  // Antes de o servidor aceitar o pedido ninguém sabe o tamanho do filme, e a linha não chuta.
  if (!f.segundos) return 'Your film is being made · it just started'
  const medido = deriveRenderWaitBounds()
  const [cedo, tarde] = f.motor === 'cinematic_ai' && f.segundos === medido.durationSec ? [medido.p50FloorMin, medido.p90CeilingMin] : FAIXA_SEM_MEDIDA_2812
  const foram = Math.max(0, Math.floor((f.agora - f.comecouEm) / 60_000) || 0)
  if (foram >= tarde) return 'Your film is being made · taking longer'
  return cedo > foram ? `Your film is being made · ${cedo - foram}–${tarde - foram} min left` : `Your film is being made · about ${tarde - foram} min left`
}

/** A pessoa já viu este filme pronto na tela do gerador: a linha não conta de novo. */
export function jaViu2812(conta: string | null | undefined, filme: string | null): boolean {
  try { return Boolean(conta && filme) && localStorage.getItem(firstFilmReadyKey(conta!)) === filme } catch { return false }
}
