import { pedidoDaLeitura2612, trocaAtiva0101, TROCAS_0101, type Troca0101 } from '@/lib/leiturasDeJaneiro2612'
import { pedirVersoes3112, variasVersoes3112 } from '@/lib/modelosDesligados2512'

// A rota fornece só a consulta. O valor da conta fica no contexto de cada despacho.
let daCasa = () => false
export function contextoLeituras0101(consultar: () => boolean) { daCasa = consultar }

export function chaveLeitura0101(nome: string): Troca0101 | undefined {
  return Object.prototype.hasOwnProperty.call(TROCAS_0101, nome) ? nome as Troca0101 : undefined
}

export type Fase0101 = 'juizAntes' | 'juizDepois' | 'juizFinal'
type Escolha = { message?: { content?: string; refusal?: string }; finish_reason?: string }
type Resposta = { choices?: Escolha[]; model?: string }
type Validar = (valor: unknown) => boolean

/** O sinal da leitura original continua contando durante as duas tentativas. */
export function leitura0101(qual: Troca0101 | undefined, base: typeof fetch, teto: number, validar: Validar): typeof fetch {
  const casa = daCasa()
  if (!qual || !trocaAtiva0101(qual, casa)) return base
  return (async (url, init) => {
    if (typeof init?.body !== 'string' || init.signal?.aborted) return base(url, init)
    const pedido = JSON.parse(init.body) as Record<string, unknown>
    const novo = pedidoDaLeitura2612(qual, pedido, casa)
    const ctrl = new AbortController()
    const cancelar = () => ctrl.abort()
    init.signal?.addEventListener('abort', cancelar, { once: true })
    const timer = setTimeout(cancelar, Math.min(5000, Math.floor(teto * 0.55)))
    const enviar = async (corpo: Record<string, unknown>) => {
      const res = await base(url, { ...init, signal: ctrl.signal, body: JSON.stringify(corpo) })
      if (!res.ok) throw Error('http')
      const data: Resposta = await res.json()
      const ch = data.choices?.[0]
      if (!ch || ch.message?.refusal || (ch.finish_reason && ch.finish_reason !== 'stop') ||
          !validar(JSON.parse(ch.message?.content ?? ''))) throw Error('formato')
      return data
    }
    try {
      const fim = new Promise<never>((_, falha) => ctrl.signal.addEventListener('abort', () => falha(Error('prazo')), { once: true }))
      const resultado = await Promise.race([fim, variasVersoes3112(novo) ? pedirVersoes3112(novo, enviar) : enviar(novo)])
      if (ctrl.signal.aborted || (typeof novo.n === 'number' && (resultado.choices?.length ?? 0) < 2)) throw Error('quorum')
      return Response.json({ ...resultado, model: resultado.model ?? novo.model })
    } catch (e) {
      if (init.signal?.aborted) throw e
      return base(url, init)
    } finally {
      clearTimeout(timer)
      init.signal?.removeEventListener('abort', cancelar)
    }
  }) as typeof fetch
}
