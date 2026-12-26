// REDE-DE-JANEIRO-2512, parte 2 — 38 leituras e juízes do site (elenco, folha, coerência, próximo episódio) chamam a OpenAI com `fetch`, por fora do cliente único, e a rede de
// lib/llmFallback.ts não os alcança. Aqui a mesma regra entra no `fetch` do servidor, ligada uma vez por processo em instrumentation.ts. Só olha UM endereço: qualquer outra
// chamada passa direto, com os mesmos argumentos. Enquanto o modelo responde, a resposta volta intocada.
import { campoRecusado2512, corpoDoSubstituto2512, jaPedeSimples2512, jaSaiu2512, marcarSaida2512, marcarSimples2512, modeloSaiu2512, substitutoDe2512 } from '@/lib/modelosDesligados2512'
import { leituraPelaFal2512, primeiroAviso2512, semCredito2512, SEM_CREDITO_EVENTO_2512 } from '@/lib/semCreditoOpenAI2512' // SEM-CREDITO-2512

export const ENDERECO_2512 = 'https://api.openai.com/v1/chat/completions'
const MARCA = Symbol.for('kineo.rede-janeiro-2512')
type Fetch = typeof fetch

/** O erro da resposta no formato que as regras leem. A resposta original continua inteira para quem chamou. */
async function lerErro(r: Response): Promise<{ status: number; code?: unknown; message?: unknown; param?: unknown }> {
  const corpo = (await r.clone().json().catch(() => null)) as { error?: { code?: unknown; message?: unknown; param?: unknown } } | null
  return { status: r.status, code: corpo?.error?.code, message: corpo?.error?.message, param: corpo?.error?.param }
}

/** O corpo mudou de tamanho: o cabeçalho que dizia o antigo sai, e o próprio fetch escreve o certo. Sem ele, os cabeçalhos seguem os mesmos. */
function semTamanho(init: NonNullable<Parameters<Fetch>[1]>): NonNullable<Parameters<Fetch>[1]> {
  const h = new Headers(init.headers)
  if (!h.has('content-length')) return init
  h.delete('content-length')
  return { ...init, headers: h }
}

export function comRede2512(base: Fetch): Fetch {
  const protegido = async (input: Parameters<Fetch>[0], init?: Parameters<Fetch>[1]): Promise<Response> => {
    if (input !== ENDERECO_2512 || typeof init?.body !== 'string') return base(input, init)
    let pedido: Record<string, unknown> | null = null
    try { pedido = JSON.parse(init.body) as Record<string, unknown> } catch { return base(input, init) }
    const modelo = pedido?.model, substituto = substitutoDe2512(modelo)
    if (!pedido || !substituto || pedido.stream === true) return base(input, init)
    const dito = pedido, mandar = (simples: boolean) => base(input, { ...semTamanho(init), body: JSON.stringify(corpoDoSubstituto2512(dito, substituto, simples)) })
    const peloSubstituto = async (): Promise<Response> => {
      const simples = jaPedeSimples2512(substituto), r = await mandar(simples)
      if (simples || r.status !== 400 || !campoRecusado2512(await lerErro(r))) return r
      const segunda = await mandar(true)
      if (segunda.ok) marcarSimples2512(substituto) // só fica na memória o que deu certo
      return segunda
    }
    if (jaSaiu2512(modelo)) return peloSubstituto()
    const r = await base(input, init)
    if (r.ok) return r
    const erro = await lerErro(r)
    // SEM-CREDITO-2512 — a conta da OpenAI zerou: a mesma leitura, no mesmo modelo, pela fal. Não deu: a resposta original.
    if (semCredito2512(erro)) {
      const daFal = await leituraPelaFal2512(base, dito, init.signal)
      if (daFal && primeiroAviso2512()) {
        console.error('[sem-credito] a conta da OpenAI ficou sem crédito: as leituras auxiliares saem pela fal')
        void import('@/lib/serverEvents').then(({ writeServerEvent }) => writeServerEvent({ name: SEM_CREDITO_EVENTO_2512, path: '/lib/redeNoFetch2512', metadata: { modelo: String(modelo), via: 'leitura' } })).catch(() => false)
      }
      return daFal ?? r
    }
    if (!modeloSaiu2512(erro, modelo)) return r
    if (marcarSaida2512(String(modelo))) console.error(`[rede-de-janeiro] a OpenAI recusou ${String(modelo)} numa leitura auxiliar: a chamada sai por ${substituto}`)
    return peloSubstituto()
  }
  return Object.assign(protegido, base) as Fetch // o Next marca o fetch dele com propriedades: elas continuam no lugar
}

/** Liga a rede uma vez neste processo. */
export function ligarRedeNoFetch2512(alvo: typeof globalThis = globalThis): boolean {
  const g = alvo as unknown as Record<symbol, unknown>
  if (g[MARCA] || typeof alvo.fetch !== 'function') return false
  alvo.fetch = comRede2512(alvo.fetch)
  g[MARCA] = true
  return true
}
export const redeNoFetchLigada2512 = (alvo: typeof globalThis = globalThis): boolean => (alvo as unknown as Record<symbol, unknown>)[MARCA] === true
