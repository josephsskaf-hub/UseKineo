// REDE-DE-JANEIRO-2512 — a prova da rede antes do prazo (voz 06/01/2027, texto 14/01/2027). Chama o substituto com os pedidos que o site faz (texto, JSON, esquema e imagem), já
// traduzidos pela MESMA função da rede, e diz o que ele aceitou. Com {"voz":true}, grava a mesma frase em inglês nas duas vozes da Gemini, em WAV, e diz quanto cada uma durou:
// é a medida do passo que falta para o inglês. Com {"ouvir":"texto em inglês"}, grava esse texto em quatro vozes (homem e mulher de hoje, homem e mulher da Gemini), guarda no nosso
// balde e devolve os endereços: é o que o dono ouve para escolher. Só conta admin. GET só informa e não gasta; quem gasta é o POST, menos de um centavo de dólar por vez e no máximo 3 por hora do
// relógio, com vaga reservada no banco. Não lê dado de cliente, não faz filme, não expõe chave.
import { createHash, randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import type OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { openaiDireto2512 } from '@/lib/openaiDireto2512'
import { primaryStatusOf } from '@/lib/llmFallback'
import { corpoDoSubstituto2512, pedirVersoes3112, variasVersoes3112, REDE_DE_JANEIRO_2512, substitutoDe2512 } from '@/lib/modelosDesligados2512'
import { OPENAI_SHUTDOWN_DATES } from '@/lib/aiModels'
import { redeNoFetchLigada2512 } from '@/lib/redeNoFetch2512'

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
const TRES_VERSOES: Pedido = { nome: 'tres_versoes', corpo: { ...PEDIDOS[0].corpo, n: 3, max_tokens: 60 }, certo: (t) => t.length > 20 }
const PROVAS: readonly Pedido[] = [...PEDIDOS, TRES_VERSOES]
const FRASE = 'The keeper climbed the stairs every night for forty years. On the last night, the lamp went out by itself. He lit it again, and far away a ship answered with a single light.'

async function provar(p: Pedido, signal: AbortSignal) {
  const t0 = Date.now(), substituto = substitutoDe2512(p.corpo.model)
  if (!substituto) return { pedido: p.nome, ok: false, erro: 'rede desligada' }
  if (variasVersoes3112(p.corpo)) {
    const opcoes = { timeout: 20_000, maxRetries: 0, signal }
    try {
      const r = await pedirVersoes3112(p.corpo, uma => openaiDireto2512().chat.completions.create(
        corpoDoSubstituto2512(uma, substituto) as unknown as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming, opcoes))
      return { pedido: p.nome, modelo: r.model ?? substituto, ok: r.choices.length === p.corpo.n && r.choices.every(c => p.certo(c.message?.content ?? '')), versoes: r.choices.length, ms: Date.now() - t0 }
    } catch (e) {
      return { pedido: p.nome, ok: false, versoes: 0, ms: Date.now() - t0, status: primaryStatusOf(e) }
    }
  }
  try {
    const r = await openaiDireto2512().chat.completions.create(corpoDoSubstituto2512(p.corpo, substituto) as unknown as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming, { timeout: 20_000, maxRetries: 0 })
    const texto = r.choices?.[0]?.message?.content ?? ''
    return { pedido: p.nome, modelo: substituto, ok: p.certo(texto) && r.choices.length === (p.corpo.n ?? 1), ms: Date.now() - t0, versoes: r.choices?.length ?? 0, fim: r.choices?.[0]?.finish_reason ?? null, tokens: r.usage?.completion_tokens ?? null, amostra: texto.slice(0, 160) }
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

/** As quatro amostras do dono, com o mesmo texto e o passo que o filme usaria. Quem falhar volta sem endereço; as outras seguem. */
async function amostras(texto: string) {
  const { generateTTS, estimateMp3DurationSeconds } = await import('@/lib/compose'), { narrarComGemini2212 } = await import('@/lib/vozGeminiServidor2212')
  const db = serviceClient(), pasta = `amostras/${randomUUID()}`
  const gravar: ReadonlyArray<readonly [string, () => Promise<Buffer | null>]> = [
    ['hoje-homem', () => generateTTS(texto, 1, undefined, 'cinematic', 'en', 'male', { reserva: true })], ['hoje-mulher', () => generateTTS(texto, 1, undefined, 'cinematic', 'en', 'female', { reserva: true })],
    ['gemini-homem', () => narrarComGemini2212({ texto, vozDaCasa: 'onyx', velocidade: 1, lingua: 'en' })], ['gemini-mulher', () => narrarComGemini2212({ texto, vozDaCasa: 'nova', velocidade: 1, lingua: 'en' })],
  ]
  return Promise.all(gravar.map(async ([nome, fala]) => {
    try {
      const som = await fala(); if (!som?.length || !db) return { nome, ok: false }
      const caminho = `${pasta}/${nome}.mp3`, { error } = await db.storage.from('voiceovers').upload(caminho, new Uint8Array(som.buffer, som.byteOffset, som.byteLength), { contentType: 'audio/mpeg', upsert: false })
      return error ? { nome, ok: false, erro: error.message.slice(0, 120) } : { nome, ok: true, segundos: Math.round(estimateMp3DurationSeconds(som) * 100) / 100, endereco: db.storage.from('voiceovers').getPublicUrl(caminho).data.publicUrl }
    } catch (e) { return { nome, ok: false, erro: (e instanceof Error ? e.message : String(e)).slice(0, 120) } }
  }))
}

const SONDA = 'rede_janeiro_sonda_2512', POR_HORA = 3
/** Três vagas por hora do relógio, cada uma com endereço fixo no banco: dois pedidos ao mesmo tempo nunca levam a mesma. null = reservou. Sem conseguir reservar, não gasta. */
async function reservar(userId: string): Promise<string | null> {
  const db = serviceClient()
  if (!db) return 'sem_banco'
  const hora = Math.floor(Date.now() / 3_600_000)
  for (let vaga = 0; vaga < POR_HORA; vaga++) {
    const h = createHash('sha256').update(`kineo:${SONDA}:${hora}:${vaga}`).digest('hex'), id = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join('-')
    const { error } = await db.from('events').insert({ id, name: SONDA, user_id: userId, path: '/api/admin/rede-janeiro', metadata: { hora, vaga } })
    if (!error) return null
    if (error.code !== '23505') return 'sem_registro'
  }
  return 'limite_por_hora'
}
async function admin(): Promise<string | null> {
  const { data: { user } } = await createClient().auth.getUser()
  return user && isAdminEmail(user.email) ? user.id : null
}

export async function GET() {
  if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  return NextResponse.json({ rede: REDE_DE_JANEIRO_2512, leituras_protegidas: redeNoFetchLigada2512(), prazos: OPENAI_SHUTDOWN_DATES, pedidos: PROVAS.map((p) => p.nome) })
}

export async function POST(req: Request) {
  try {
    const quem = await admin()
    if (!quem) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const corpo = (await req.json().catch(() => null)) as { voz?: unknown; ouvir?: unknown; n?: unknown } | null, comVoz = corpo?.voz === true
    const ouvir = typeof corpo?.ouvir === 'string' ? corpo.ouvir.trim() : null
    if (ouvir !== null && (ouvir.length < 20 || ouvir.length > 700)) return NextResponse.json({ ok: false, parou: 'texto_fora_do_tamanho' }, { status: 400 })
    const parou = await reservar(quem)
    if (parou) return NextResponse.json({ ok: false, parou }, { status: 429 })
    if (corpo?.n === 3) return NextResponse.json(await provar(TRES_VERSOES, req.signal))
    if (ouvir !== null) { const vozes = await amostras(ouvir); return NextResponse.json({ ok: vozes.every((r) => r.ok), vozes }) }
    const [textos, vozes] = await Promise.all([Promise.all(PROVAS.map(p => provar(p, req.signal))), comVoz ? Promise.all(['onyx', 'nova'].map(falar)) : Promise.resolve([])])
    return NextResponse.json({ ok: [...textos, ...vozes].every((r) => r.ok), rede: REDE_DE_JANEIRO_2512, textos, vozes, conferido_em: new Date().toISOString() })
  } catch (e) {
    console.error('[admin/rede-janeiro]', e instanceof Error ? e.message : String(e))
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
