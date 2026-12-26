// KINEO-CREDITO-POR-SEGUNDO-2612 — as duas regras que uma tela precisa, lidas no servidor (ver regraNaTela2701.ts). Só mostra: quem cobra lê a conta de novo
// no pedido, e quem vende decide de novo no caixa.
import { createClient } from '@/lib/supabase/server'
import { lerRegraDoCredito, regraDeQuemChega } from '@/lib/credits/regraDoCredito2701'
import type { RegrasNaTela } from '@/lib/credits/regraNaTela2701'

type Banco = { from: (tabela: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * `banco` e `pessoa` são os que a página já leu; sem eles, lê a sessão aqui. Visitante, conta sem perfil ou leitura que falhou = a regra de quem chega agora:
 * antes da virada é a de hoje, depois é a mais cara, e a tela nunca mostra menos do que se cobra.
 */
export async function regrasNaTela(banco?: Banco, pessoa?: { id: string } | null): Promise<RegrasNaTela> {
  const deQuemChega = regraDeQuemChega(Date.now())
  try {
    const sessao = banco ? null : createClient()
    const quem = sessao ? (await sessao.auth.getUser()).data.user : pessoa
    if (quem) {
      const { data, error } = await (banco ?? sessao!).from('profiles').select('credit_rule, plan, is_pro').eq('id', quem.id).maybeSingle()
      if (data && !error) {
        const conta = lerRegraDoCredito(data.credit_rule)
        const assina = data.is_pro === true || !['', 'free'].includes(String(data.plan ?? '').trim().toLowerCase())
        return { conta, compra: assina ? conta : deQuemChega }
      }
    }
  } catch { /* só mostra: o número de quem chega agora */ }
  return { conta: deQuemChega, compra: deQuemChega }
}
