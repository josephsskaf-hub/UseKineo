// KINEO-COMPRA-APPLE-2312 — o registro da casa para tudo da compra pela Apple. Só servidor.
import { createHash } from 'node:crypto'

type Banco = { from: (tabela: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

function eventId(seed: string): string {
  const h = createHash('sha256').update(seed).digest('hex').slice(0, 32)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Um evento, uma vez por `key`. Não lança: evento não segura crédito nem tela. */
export async function gravaEventoApple(banco: Banco, path: string, name: string, userId: string | null, key: string, metadata: Record<string, unknown>): Promise<void> {
  try {
    const row = { id: eventId(`${name}:apple:${key}`), name, user_id: userId, path, session_id: null, metadata }
    const { error } = await banco.from('events').insert(row)
    if (!error || error.code === '23505') return
    // Conta apagada entre a compra e o aviso: o registro fica, sem a pessoa.
    const semConta = userId && error.code === '23503' ? (await banco.from('events').insert({ ...row, user_id: null })).error : error
    if (semConta && semConta.code !== '23505') console.error('[apple] event insert failed:', name, semConta.code)
  } catch (error) {
    console.error('[apple] event insert threw:', name, error instanceof Error ? error.message : 'unknown')
  }
}
