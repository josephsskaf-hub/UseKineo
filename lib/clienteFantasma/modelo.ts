import type OpenAI from 'openai'
import { ENDERECO_2512, fetchSemRede2612 } from '@/lib/redeNoFetch2512'

// Nanodólares. Tarifas por token em kling4PlanoDaFala1911 e regua95/visaoProvedor.
// Entrada sem desconto de cache. Somente chat de texto, sem ferramentas nem mídia.
const tarifas = new Map([
  ['gpt-4o', [2500, 10000]], ['gpt-4o-mini', [150, 600]], ['gpt-6.1-sol', [2000, 10000]],
])
const teto = 150_000_000
export const usd = (nano: number) => nano / 1e9

export class Orcamento {
  gasto = 0
  reservado = 0
  parou: 'teto' | 'sem_medicao' | null = null
  private pendentes = new Set<Promise<void>>()

  porCaso() {
    let custo = 0, fechado = false
    const locais = new Set<Promise<void>>()
    const controller = new AbortController()
    const criar = async (body: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
      op?: { signal?: AbortSignal | null; timeout?: number }) => {
      const tarifa = tarifas.get(body.model)
      const max = body.max_completion_tokens ?? body.max_tokens
      if (!Number.isSafeInteger(body.n ?? 1) || (body.n ?? 1) < 1 || !tarifa || !max || !Number.isSafeInteger(max) || max < 1 || body.tools ||
          !body.messages.every(m => typeof m.content === 'string')) {
        this.parou = 'sem_medicao'
        throw Error('tarifa')
      }
      // A entrada UTF-8 inteira mais margem para o envelope e o esquema.
      // Aguarda a liquidação de outra reserva antes de reduzir a saída.
      const entrada = (Buffer.byteLength(JSON.stringify(body)) + 512) * tarifa[0]
      const unidade = tarifa[1] * (body.n ?? 1)
      const disponivel = () => teto - this.gasto - this.reservado
      while (!fechado && !this.parou && this.pendentes.size && entrada + max * unidade > disponivel())
        await Promise.race(this.pendentes)
      if (fechado || this.parou) throw Error('encerrado')
      const limite = Math.min(max, Math.floor((disponivel() - entrada) / unidade))
      if (limite < Math.min(max, 256)) {
        this.parou = 'teto'
        throw Error('teto')
      }
      const reserva = entrada + limite * unidade
      this.reservado += reserva
      let liberar!: () => void
      const fim = new Promise<void>(resolve => { liberar = resolve })
      this.pendentes.add(fim)
      locais.add(fim)
      let debito = reserva
      try {
        const campo = body.max_completion_tokens ? 'max_completion_tokens' : 'max_tokens'
        // O fetch global também tem desvio para fal. Usar o transporte do medidor.
        const sinais = [controller.signal, AbortSignal.timeout(op?.timeout ?? 35000)]
        if (op?.signal) sinais.push(op.signal)
        const resposta = await fetchSemRede2612()(ENDERECO_2512, {
          method: 'POST', signal: AbortSignal.any(sinais), redirect: 'error', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
          body: JSON.stringify({ ...body, [campo]: limite }),
        })
        if (!resposta.ok) throw Error('modelo')
        const dados: OpenAI.Chat.Completions.ChatCompletion = await resposta.json()
        const uso = dados.usage
        if (!uso || ![uso.prompt_tokens, uso.completion_tokens].every(n => Number.isSafeInteger(n) && n >= 0))
          throw Error('usage')
        debito = uso.prompt_tokens * tarifa[0] + uso.completion_tokens * tarifa[1]
        return dados
      } catch (e) {
        // Até um timeout pode ser faturado. Reter a reserva e não emitir outro pedido.
        this.parou = 'sem_medicao'
        throw e
      } finally {
        this.gasto += debito
        custo += debito
        this.reservado -= reserva
        if (this.gasto >= teto && !this.parou) this.parou = 'teto'
        this.pendentes.delete(fim)
        locais.delete(fim)
        liberar()
      }
    }
    const cliente = { chat: { completions: { create: criar } } } as unknown as OpenAI
    const juiz: typeof fetch = async (_, init) =>
      Response.json(await criar(JSON.parse(String(init?.body)), { signal: init?.signal }))
    return { cliente, juiz, custo: () => custo, fechar: async () => {
      fechado = true
      controller.abort()
      await Promise.all([...locais])
    } }
  }
}
