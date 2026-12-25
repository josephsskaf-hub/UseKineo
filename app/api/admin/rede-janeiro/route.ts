// REDE-DE-JANEIRO-2512 — a prova da rede antes do prazo (voz 06/01/2027, texto 14/01/2027). Chama o substituto com os pedidos que o site faz (texto, JSON, esquema e imagem), já
// traduzidos pela MESMA função da rede, e diz o que ele aceitou. Com {"voz":true}, grava a mesma frase em inglês nas duas vozes da Gemini, em WAV, e diz quanto cada uma durou:
// é a medida do passo que falta para o inglês. Só conta admin. GET só informa e não gasta; quem gasta é o POST, menos de um centavo de dólar por vez e no máximo 3 por hora,
// contados no banco. Não lê dado de cliente, não faz filme, não expõe chave.
import { NextResponse } from 'next/server'
import type OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { openai } from '@/lib/openai'
import { primaryStatusOf } from '@/lib/llmFallback'
import { corpoDoSubstituto2512, REDE_DE_JANEIRO_2512, substitutoDe2512 } from '@/lib/modelosDesligados2512'
import { OPENAI_SHUTDOWN_DATES } from '@/lib/aiModels'
import { writeServerEvent } from '@/lib/serverEvents'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60

type Pedido = { nome: string; corpo: Record<string, unknown>; certo: (texto: string) => boolean }
const DITO = 'Reply with a JSON object: {"cor": "<main color of the picture or of the sky at noon>", "ok": true}'
const ehJson = (t: string) => { try { return (JSON.parse(t) as { ok?: unknown }).ok === true } catch { return false } }
const PEDIDOS: readonly Pedido[] = [
  { nome: 'texto', corpo: { model: 'gpt-4o', temperature: 0.8, max_tokens: 160, messages: [{ role: 'system', content: 'You write short narrations.' }, { role: 'user', content: 'Two sentences about a lighthouse keeper in a storm.' }] }, certo: (t) => t.trim().split(/\s+/).length > 8 },
  { nome: 'json', corpo: { model: 'gpt-4o-mini', temperature: 0, max_tokens: 80, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: DITO }] }, certo: ehJson },
  { nome: 'esquema', corpo: { model: 'gpt-4o-mini', temperature: 0, max_tokens: 80, response_format: { type: 'json_schema', json_schema: { name: 'cor', strict: true, schema: { type: 'object', additionalProperties: false, required: ['cor', 'ok'], properties: { cor: { type: 'string' }, ok: { type: 'boolean', enum: [true] } } } } }, messages: [{ role: 'user', content: DITO }] }, certo: ehJson },
  { nome: 'imagem', corpo: { model: 'gpt-4o-mini', temperature: 0, max_tokens: 80, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: [{ type: 'text', text: DITO }, { type: 'image_url', image_url: { url: 'https://www.usekineo.com/icon-512.png', detail: 'low' } }] }] }, certo: ehJson },
]
const FRASE = 'The keeper climbed the stairs every night for forty years. On the last night, the lamp went out by itself. He lit it again, and far away a ship answered with a single light.'

async function provar(p: Pedido) {
  const t0 = Date.now(), substituto = substitutoDe2512(p.corpo.model)
  if (!substituto) return { pedido: p.nome, ok: false, erro: 'rede desligada' }
  try {
    const r = await openai.chat.completions.create(corpoDoSubstituto2512(p.corpo, substituto) as unknown as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming, { timeout: 20_000, maxRetries: 0 })
    const texto = r.choices?.[0]?.message?.content ?? ''
    return { pedido: p.nome, modelo: substituto, ok: p.certo(texto), ms: Date.now() - t0, fim: r.choices?.[0]?.finish_reason ?? null, tokens: r.usage?.completion_tokens ?? null, amostra: texto.slice(0, 160) }
  } catch (e) {
    return { pedido: p.nome, modelo: substituto, ok: false, ms: Date.now() - t0, status: primaryStatusOf(e), erro: (e instanceof Error ? e.message : String(e)).slice(0, 220) }
  }
}

async function falar(vozDaCasa: string) {
  const t0 = Date.now(), { narrarComGemini2212 } = await import('@/lib/vozGeminiServidor2212'), { lerWav2212 } = await import('@/lib/audioPcm2212')
  const som = await narrarComGemini2212({ texto: FRASE, vozDaCasa, velocidade: 1, lingua: 'en', saida: 'wav' })
  if (!som) return { voz: vozDaCasa, ok: false, ms: Date.now() - t0 }
  const pcm = lerWav2212(som), segundos = pcm.amostras.length / pcm.taxa
  return { voz: vozDaCasa, ok: true, ms: Date.now() - t0, segundos: Math.round(segundos * 100) / 100, palavras_por_segundo: Math.round((FRASE.split(/\s+/).length / segundos) * 100) / 100 }
}

const SONDA = 'rede_janeiro_sonda_2512', POR_HORA = 3
/** null = pode. Sem conseguir contar, não gasta. */
async function trava(userId: string): Promise<string | null> {
  const db = serviceClient()
  if (!db) return 'sem_banco'
  const { count, error } = await db.from('events').select('id', { count: 'exact', head: true }).eq('name', SONDA).gte('created_at', new Date(Date.now() - 3_600_000).toISOString())
  if (error || typeof count !== 'number') return 'sem_contagem'
  if (count >= POR_HORA) return 'limite_por_hora'
  return await writeServerEvent({ name: SONDA, userId, path: '/api/admin/rede-janeiro' }) ? null : 'sem_registro'
}
async function admin(): Promise<string | null> {
  const { data: { user } } = await createClient().auth.getUser()
  return user && isAdminEmail(user.email) ? user.id : null
}

export async function GET() {
  if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return NextResponse.json({ rede: REDE_DE_JANEIRO_2512, prazos: OPENAI_SHUTDOWN_DATES, pedidos: PEDIDOS.map((p) => p.nome) })
}

export async function POST(req: Request) {
  try {
    const quem = await admin()
    if (!quem) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const comVoz = ((await req.json().catch(() => null)) as { voz?: unknown } | null)?.voz === true
    const parou = await trava(quem)
    if (parou) return NextResponse.json({ ok: false, parou }, { status: 429 })
    const [textos, vozes] = await Promise.all([Promise.all(PEDIDOS.map(provar)), comVoz ? Promise.all(['onyx', 'nova'].map(falar)) : Promise.resolve([])])
    return NextResponse.json({ ok: [...textos, ...vozes].every((r) => r.ok), rede: REDE_DE_JANEIRO_2512, textos, vozes, conferido_em: new Date().toISOString() })
  } catch (e) {
    console.error('[admin/rede-janeiro]', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
