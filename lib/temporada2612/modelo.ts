// TEMPORADA-2612 — a chamada ao modelo que escreve. O novo manda o texto conforme sai, para a pessoa ver a história nascer; o atual responde de uma vez.
import { openai } from '@/lib/openai'
import { openaiDireto2512 } from '@/lib/openaiDireto2512'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { pedidoDoCandidato2512, type Cliente, type Corpo } from '@/lib/escritorDeJaneiro2512'
import type { Modelo } from './escritor'

const PASSO_MS = 600
type Parte = { choices?: { delta?: { content?: string | null } }[] }
type Fluxo = { chat: { completions: { create: (corpo: Corpo, opcoes: Record<string, unknown>) => Promise<AsyncIterable<Parte>> } } }

export function modeloDaTemporada(parada: AbortSignal, direto: () => unknown = openaiDireto2512, doSite: () => unknown = () => openai): Modelo {
  return async (p, ms, quem, aoChegar) => {
    const corpo: Corpo = { model: AI_TEXT_MODELS.writer, temperature: 0.8, max_tokens: p.tokens, response_format: { type: 'json_schema', json_schema: { name: p.nome, strict: true, schema: p.schema } },
      messages: [{ role: 'system', content: p.system }, { role: 'user', content: p.user }] }
    const corte = new AbortController(), para = () => corte.abort(), relogio = setTimeout(para, ms)
    if (parada.aborted) para(); else parada.addEventListener('abort', para, { once: true })
    try {
      if (quem === 'atual') {
        const r = await (doSite() as Cliente).chat.completions.create(corpo, { signal: corte.signal, timeout: ms, maxRetries: 0 })
        return JSON.parse((r.choices?.[0] as { message?: { content?: string } } | undefined)?.message?.content ?? 'null')
      }
      const fluxo = await (direto() as Fluxo).chat.completions.create({ ...pedidoDoCandidato2512(corpo, quem === 'novo' ? 'sol-low' : 'luna'), stream: true }, { signal: corte.signal, timeout: ms, maxRetries: 0 })
      let texto = '', dito = 0
      for await (const parte of fluxo) {
        texto += parte.choices?.[0]?.delta?.content ?? ''
        if (aoChegar && Date.now() - dito >= PASSO_MS) { dito = Date.now(); aoChegar(texto) }
      }
      // Fluxo cortado pelo relógio pode terminar sem erro: texto pela metade não é resposta.
      if (corte.signal.aborted) throw new Error('season writer: out of time')
      return JSON.parse(texto || 'null')
    } finally { clearTimeout(relogio); parada.removeEventListener('abort', para) }
  }
}
