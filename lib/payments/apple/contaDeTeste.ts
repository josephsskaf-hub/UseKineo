// KINEO-COMPRA-APPLE-2712 — quem pode fazer compra de teste. O revisor da Apple e todo o TestFlight compram no ambiente de teste, onde ninguém paga: só vale a conta que está na lista do banco
// (apple_sandbox_accounts) ou que cabe na janela do revisor (apple_review_window), que nasce fechada. Quem está nelas é dado do banco, nunca do código. Só servidor.
import { clientIp } from '@/lib/requestIdentity'
import { gravaEventoApple } from '@/lib/payments/apple/evento'

type Banco = { from: (tabela: string) => any; rpc: (nome: string, args: Record<string, unknown>) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

/** As faixas que a Apple publica como dela: 17.0.0.0/8 e três de IPv6, de 32 bits (support.apple.com/en-us/101555). */
const FAIXAS_IPV6 = [[0x2403, 0x300], [0x2620, 0x149], [0x2a01, 0xb740]] as const
/** O pedido vem da rede da Apple? O endereço é escrito pela Vercel, que joga fora o que o cliente mandar (vercel.com/docs/headers/request-headers#x-forwarded-for). */
export function daRedeDaApple(headers: Headers | null | undefined): boolean {
  const ip = (clientIp(headers) ?? '').toLowerCase().replace(/^::ffff:(?=\d+\.)/, '')
  if (/^17(?:\.\d{1,3}){3}$/.test(ip)) return true
  const [a, b] = ip.split(':').map((parte) => (/^[0-9a-f]{1,4}$/.test(parte) ? parseInt(parte, 16) : NaN))
  return FAIXAS_IPV6.some(([x, y]) => a === x && b === y)
}

/** O app do iPhone chama o site sem navegador no meio. */
const deNavegador = (headers: Headers | null | undefined): boolean => /mozilla\//i.test(headers?.get('user-agent') ?? '')

export type ContaDeTeste = {
  allowed: boolean
  /** 'listed' e 'seat' podem comprar. O resto diz por que não: 'expired', 'paying' (tem assinatura de verdade viva na Apple), 'not_listed', 'older_account', 'other_network', 'no_seats'. */
  reason: string
  /** Está na lista do banco (ou já ocupou uma vaga da janela). */
  listed: boolean
  /** Quanto ainda cabe no teto da conta. */
  left: number
  /** Quando a janela do revisor abriu, se está aberta. */
  window: string | null
}

/** null = não deu para ler. `ocupa` = a compra chegou com a pessoa: a vaga da janela fica com ela. */
export async function contaDeTeste(banco: Banco, userId: string, pedido: { redeDaApple: boolean; ocupa: boolean }): Promise<ContaDeTeste | null> {
  try {
    const { data, error } = await banco.rpc('apple_sandbox_account_2712', { p_user: userId, p_apple_network: pedido.redeDaApple, p_take: pedido.ocupa })
    if (error || typeof data?.allowed !== 'boolean') {
      console.error('[apple] sandbox account lookup failed:', error?.code ?? 'no answer')
      return null
    }
    return { allowed: data.allowed, reason: String(data.reason ?? ''), listed: data.listed === true, left: Number(data.left) || 0, window: typeof data.window === 'string' ? data.window : null }
  } catch (error) {
    console.error('[apple] sandbox account lookup threw:', error instanceof Error ? error.message : 'unknown')
    return null
  }
}

/** Uma conta da lista, ou alguém com a janela do revisor aberta, não pôde comprar: fica registrado uma vez por conta e motivo, para a equipe ver no dia do envio. */
export async function anotaRecusaDeTeste(banco: Banco, path: string, userId: string, teste: ContaDeTeste, reason: string, door: 'credits' | 'purchase'): Promise<void> {
  if (!teste.listed && !teste.window) return
  await gravaEventoApple(banco, path, 'apple_review_refused', userId, `${userId}/${teste.window ?? 'list'}/${reason}`, { reason, door, listed: teste.listed })
}

/**
 * O app deve mostrar a compra quando está no ambiente de teste? Só se ela for entregue: a conta pode, e o maior plano cabe no que falta do teto. Quem já assina pela Apple continua vendo o plano dela.
 * `maiorCota` = os créditos do maior plano. Sem ler = não. Só mostra: quem decide é o banco, na hora da compra.
 */
export async function mostraCompraDeTeste(
  banco: Banco, userId: string, headers: Headers | null | undefined, teste: ContaDeTeste | null, maiorCota: number, assinaPelaApple: boolean,
): Promise<boolean> {
  if (!teste) return false
  if (teste.allowed && (assinaPelaApple || teste.left >= maiorCota)) return true
  // Conta de antes da janela não bateu nela, e no navegador não há compra da Apple para mostrar.
  if (teste.reason !== 'older_account' && !deNavegador(headers)) await anotaRecusaDeTeste(banco, '/api/me/credits', userId, teste, teste.allowed ? 'cap' : teste.reason, 'credits')
  return false
}
