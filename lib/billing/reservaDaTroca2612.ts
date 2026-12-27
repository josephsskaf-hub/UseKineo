// TROCA-DE-PLANO-SALDO-2612 — uma troca de plano por vez em cada assinatura. A reserva é uma linha em stripe_events, a tabela das marcas de uma vez só (id único, received_at): entra antes de a
// rota ler a assinatura na Stripe e sai depois de a conta gravar.
import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

/** A assinatura que a tela mostrou quando a pessoa confirmou, sem expor o id dela. O pedido traz de volta: se a conta já está em outra, a troca não vale e a tela pede nova confirmação. */
export const referenciaDaAssinatura = (assinatura: string): string => createHash('sha256').update(`subscription_ref:${assinatura}`).digest('hex').slice(0, 24)

/** Três vezes a vida da rota no servidor (maxDuration de app/api/stripe/change-plan). Uma reserva mais velha é de quem parou no meio, e a próxima troca a substitui. */
export const RESERVA_DA_TROCA_MS = 3 * 60_000
/** TROCA-SOBE-E-DESCE-2612 — quem fez a reserva só grava até um minuto antes de ela vencer (`gravaAte`): se responder depois, outra troca já pode ter levado a conta e a trazido de volta ao mesmo plano. */
const FOLGA_MS = 60_000

/** 'ocupada' = outra troca desta assinatura está em curso. 'falhou' = o banco não respondeu, e nada foi reservado. */
export async function reservaDaTroca2612(admin: SupabaseClient, assinatura: string, agoraMs: number = Date.now()): Promise<{ gravaAte: number; solta: () => Promise<void> } | 'ocupada' | 'falhou'> {
  const id = `plan_switch:${assinatura}`, feita = new Date(agoraMs).toISOString(), vencida = new Date(agoraMs - RESERVA_DA_TROCA_MS).toISOString()
  for (let vez = 1; vez <= 2; vez++) {
    const { error } = await admin.from('stripe_events').insert({ id, received_at: feita })
    if (!error) {
      return {
        gravaAte: agoraMs + RESERVA_DA_TROCA_MS - FOLGA_MS,
        // Só a própria reserva: se ela venceu e outra troca a substituiu, a de lá fica.
        async solta() {
          const { error: naoSaiu } = await admin.from('stripe_events').delete().eq('id', id).eq('received_at', feita)
          if (naoSaiu) console.error('[change-plan] reservation not released, it expires by itself:', naoSaiu.message)
        },
      }
    }
    if (error.code !== '23505') return 'falhou'
    if (vez === 1) {
      const { error: naoLimpou } = await admin.from('stripe_events').delete().eq('id', id).lt('received_at', vencida)
      if (naoLimpou) return 'falhou'
    }
  }
  return 'ocupada'
}
