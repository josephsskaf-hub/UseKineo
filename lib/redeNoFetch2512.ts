// REDE-DE-JANEIRO-2512, parte 2 — 38 leituras e juízes do site (elenco, folha, coerência, próximo episódio) chamam a OpenAI com `fetch`, por fora do cliente único, e a rede de
// lib/llmFallback.ts não os alcança. Aqui a mesma regra entra no `fetch` do servidor, ligada uma vez por processo em instrumentation.ts. Só olha UM endereço: qualquer outra
// chamada passa direto, com os mesmos argumentos. Enquanto o modelo responde, a resposta volta intocada.
import { pedirVersoes3112, variasVersoes3112, campoRecusado2512, corpoDoSubstituto2512, ehSubstituto2612, jaPedeSimples2512, jaSaiu2512, marcarSaida2512, marcarSimples2512, modeloSaiu2512, substitutoDe2512 } from '@/lib/modelosDesligados2512'
import { cabeDesvio2512, leituraPelaFal2512, rastroDoDesvio2512, semCredito2512 } from '@/lib/semCreditoOpenAI2512' // SEM-CREDITO-2512

export const ENDERECO_2512 = 'https://api.openai.com/v1/chat/completions'
const MARCA = Symbol.for('kineo.rede-janeiro-2512'), DE_BAIXO = Symbol.for('kineo.rede-janeiro-2512.de-baixo')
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
    if (!pedido || pedido.stream === true || (!substituto && !ehSubstituto2612(modelo))) return base(input, init)
    // SEM-CREDITO-2512 — a conta da OpenAI zerou: a mesma leitura, no mesmo modelo, pela fal. Não deu: a resposta original. null = o erro é outro.
    // LEITURAS-DE-JANEIRO-2612 — vale também para quem já pede o modelo novo e para o substituto depois do desligamento.
    const semSaldo = async (r: Response, erro: unknown, enviado: Record<string, unknown>): Promise<Response | null> => {
    if (semCredito2512(erro)) {
      if (!cabeDesvio2512('leitura')) return r
      const comecou = Date.now(), daFal = await leituraPelaFal2512(base, enviado, init.signal)
      const rastro = rastroDoDesvio2512('leitura', String(enviado.model), Date.now() - comecou, daFal !== null)
      void import('@/lib/serverEvents').then(({ writeServerEvent }) => writeServerEvent(rastro)).catch(() => false)
      return daFal ?? r
    }
    return null
    }
    if (!substituto) { const r = await base(input, init); return r.ok ? r : (await semSaldo(r, await lerErro(r), pedido)) ?? r }
    const umaVersao = async (dito: Record<string, unknown>): Promise<Response> => {
      const mandar = (simples: boolean) => base(input, { ...semTamanho(init), body: JSON.stringify(corpoDoSubstituto2512(dito, substituto, simples)) })
      const simples = jaPedeSimples2512(substituto), r = await mandar(simples)
      const pelaFal = r.ok ? null : await semSaldo(r, await lerErro(r), corpoDoSubstituto2512(dito, substituto, simples))
      if (pelaFal) return pelaFal
      if (simples || r.status !== 400 || !campoRecusado2512(await lerErro(r))) return r
      const segunda = await mandar(true), segundaPelaFal = segunda.ok ? null : await semSaldo(segunda, await lerErro(segunda), corpoDoSubstituto2512(dito, substituto, true))
      if (segundaPelaFal) return segundaPelaFal
      if (segunda.ok) marcarSimples2512(substituto) // só fica na memória o que deu certo
      return segunda
    }
    const dito = pedido
    const peloSubstituto = async (): Promise<Response> => {
      if (!variasVersoes3112(dito)) return umaVersao(dito)
      try {
        return Response.json(await pedirVersoes3112(dito, async uma => {
          const r = await umaVersao(uma)
          if (!r.ok) throw r
          return r.json()
        }))
      } catch (e) {
        if (e instanceof Response) return e
        throw e
      }
    }
    if (jaSaiu2512(modelo)) return peloSubstituto()
    const r = await base(input, init)
    if (r.ok) return r
    const erro = await lerErro(r)
    const pelaFal = await semSaldo(r, erro, dito)
    if (pelaFal) return pelaFal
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
  g[DE_BAIXO] = alvo.fetch
  alvo.fetch = comRede2512(alvo.fetch)
  g[MARCA] = true
  return true
}
/** O `fetch` de antes da rede: sem substituto e sem fal. Só para medir um modelo (lib/medidor2612.ts); filme nunca sai por aqui. */
export const fetchSemRede2612 = (alvo: typeof globalThis = globalThis): Fetch => ((alvo as unknown as Record<symbol, unknown>)[DE_BAIXO] as Fetch | undefined) ?? alvo.fetch
export const redeNoFetchLigada2512 = (alvo: typeof globalThis = globalThis): boolean => (alvo as unknown as Record<symbol, unknown>)[MARCA] === true
