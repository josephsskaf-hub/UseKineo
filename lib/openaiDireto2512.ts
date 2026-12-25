// ESCRITOR-DE-JANEIRO-2512 — a OpenAI sem o plano B. A medida do escritor e a prova do admin precisam saber o que ELA respondeu: pelo cliente do site, um 429 iria para a fal, gastaria lá
// e entraria na conta como se fosse resposta dela. Só servidor, só para a conta da casa e o admin; cliente nunca passa por aqui.
import OpenAI from 'openai'

let cliente: OpenAI | null = null
export function openaiDireto2512(): OpenAI {
  cliente ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 35_000, maxRetries: 0 })
  return cliente
}
