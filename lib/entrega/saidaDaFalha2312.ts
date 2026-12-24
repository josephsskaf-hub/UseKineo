// SAIDA-DA-FALHA-2312 — a tela "Your film didn't finish" oferece uma saída que funciona na hora, com o mesmo texto.
// Puro: só lê a resposta que a rota já deu e o saldo já gravado. Nada daqui cobra, devolve ou despacha.

/** O pedido não tem motor com estes ajustes: repetir igual para no mesmo lugar. */
export function pedidoSemMotor(error: string | null | undefined): boolean {
  return /^No compatible Gemini or Kling engine/i.test((error ?? '').trim())
}

/** A frase que a pessoa lê. O erro original segue intacto no estado, nos eventos e nos classificadores. */
export function fraseDaFalha(error: string): string {
  if (pedidoSemMotor(error)) return 'We can’t make this film with the current settings. Change the length or the text to continue.'
  if (/^This AI generation was safely closed/i.test(error.trim())) return 'That attempt was closed and no film was made. Press Retry to start a new one.'
  return error
}

/** O servidor disse, no próprio corpo, que esta tentativa não cobrou nada. Silêncio não vira afirmação. */
export function respostaSemCobranca(body: unknown): boolean {
  return Boolean(body) && typeof body === 'object' && (body as Record<string, unknown>).charged === false
}

/** O saldo de agora, pela mesma leitura da tela. Sem resposta clara, null: a decisão fica com quem já a tinha. */
export async function saldoDeAgora(ler: typeof fetch): Promise<number | null> {
  const parar = new AbortController(), relogio = setTimeout(() => parar.abort(), 5000)
  try {
    const res = await ler('/api/credits', { cache: 'no-store', credentials: 'same-origin', signal: parar.signal })
    if (!res.ok) return null
    const data = await res.json() as { credits?: unknown } | null
    return typeof data?.credits === 'number' && Number.isFinite(data.credits) ? data.credits : null
  } catch { return null } finally { clearTimeout(relogio) }
}
