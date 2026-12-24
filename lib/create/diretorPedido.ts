// O pedido de texto ao diretor. Devolve o que o servidor escreveu ou uma falha já em frase de tela. Não cobra nada.
export type FalhaDoDiretor = { texto: string; tentar: boolean }

export async function pedirAoDiretor(corpo: Record<string, unknown>): Promise<Record<string, unknown> | FalhaDoDiretor> {
  try {
    const r = await fetch('/api/film-director', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(corpo) })
    const d = await r.json().catch(() => null) as Record<string, unknown> | null
    if (r.ok && d) return d
    if (r.status === 401) return { texto: 'Your session ended. Log in again to continue.', tentar: false }
    return { texto: typeof d?.error === 'string' && r.status !== 500 ? d.error : 'The director lost the thread. Try again.', tentar: r.status >= 500 }
  } catch { return { texto: 'No connection. Your story is still here. Try again.', tentar: true } }
}
export const falhou = (x: Record<string, unknown> | FalhaDoDiretor): x is FalhaDoDiretor => typeof x.texto === 'string'
