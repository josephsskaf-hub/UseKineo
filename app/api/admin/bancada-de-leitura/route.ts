// BANCADA-DE-LEITURA-3112 — um texto novo (leitor de idade, clima da música, escritor) é medido no modelo de verdade ANTES de ir ao ar.
// Só administrador, com histórias inventadas. O texto não é gravado: o evento guarda modelo, quantidade, tempo e custo.
//   POST { modelo, system, itens: string[], schema?: {…}, max_tokens?, guardar? } → { itens: [{ ms, texto, motivo, erro }], custo_usd, gasto_24h_usd }
//   guardar: 'nome' → as respostas vão para um arquivo de nome sorteado, e a resposta traz o endereço e o resumo.
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { openaiDireto2512 } from '@/lib/openaiDireto2512'
import { isAdminEmail, serviceClient } from '../_shared/db'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const EVENTO = 'bancada_de_leitura_3112'
const TETO_24H_USD = 3
const ITENS_MAX = 24, LADO_A_LADO = 8, PRAZO_ITEM_MS = 20_000, PRAZO_TOTAL_MS = 45_000
// US$ por milhão de tokens (entrada, saída). Serve ao teto: na dúvida, para cima.
const MODELOS: Record<string, { modelo: string; esforco?: 'none' | 'low'; entrada: number; saida: number }> = {
  luna: { modelo: 'gpt-6-luna', esforco: 'none', entrada: 0.1, saida: 0.5 },
  'luna-low': { modelo: 'gpt-6-luna', esforco: 'low', entrada: 0.1, saida: 0.5 },
  sol: { modelo: 'gpt-6.1-sol', esforco: 'low', entrada: 3, saida: 15 },
  'sol-low': { modelo: 'gpt-6.1-sol', esforco: 'low', entrada: 3, saida: 15 },
  '4o': { modelo: 'gpt-4o', entrada: 2.5, saida: 10 },
  '4o-mini': { modelo: 'gpt-4o-mini', entrada: 0.15, saida: 0.6 },
}
const headers = { 'Cache-Control': 'private, no-store' }
const nao = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status, headers })
const texto = (x: unknown, max: number): x is string => typeof x === 'string' && x.trim().length > 0 && x.length <= max

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if ((origin && origin !== new URL(req.url).origin) || req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return nao('forbidden', 403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return nao('unauthorized', 401)
  if (!isAdminEmail(user.email)) return nao('forbidden', 403)

  const b = (await req.json().catch(() => null)) as { modelo?: unknown; system?: unknown; itens?: unknown; schema?: unknown; max_tokens?: unknown; guardar?: unknown } | null
  const m = typeof b?.modelo === 'string' && Object.prototype.hasOwnProperty.call(MODELOS, b.modelo) ? MODELOS[b.modelo] : null
  if (!b || !m) return nao('modelo', 400, { modelos: Object.keys(MODELOS) })
  const itens = b.itens
  if (!texto(b.system, 24_000)) return nao('system', 400)
  if (!Array.isArray(itens) || !itens.length || itens.length > ITENS_MAX || !itens.every((x) => texto(x, 12_000))) return nao('itens', 400, { max: ITENS_MAX })
  if (b.schema !== undefined && (typeof b.schema !== 'object' || !b.schema || Array.isArray(b.schema))) return nao('schema', 400)
  const maxTokens = b.max_tokens === undefined ? 600 : b.max_tokens
  if (typeof maxTokens !== 'number' || !Number.isInteger(maxTokens) || maxTokens < 16 || maxTokens > 3000) return nao('max_tokens', 400)

  if (b.guardar !== undefined && !(typeof b.guardar === 'string' && /^[a-z0-9_-]{3,60}$/.test(b.guardar))) return nao('guardar', 400)

  // O pior custo deste pedido é anotado antes de ler a soma das últimas 24 h: dois pedidos juntos não passam do teto, e quem não consegue anotar ou ler fecha.
  const db = serviceClient()
  if (!db) return nao('sem_banco', 503)
  const teto = (itens as string[]).reduce((s, x) => s + ((b.system as string).length + x.length + (b.schema ? JSON.stringify(b.schema).length : 0)) / 3 * m.entrada + maxTokens * m.saida, 0) / 1e6
  const anotar = (custo_usd: number, ms = 0) => ({ modelo: b.modelo, itens: itens.length, ms, custo_usd })
  const reserva = await Promise.resolve(db.from('events').insert({ user_id: user.id, name: EVENTO, path: '/api/admin/bancada-de-leitura', metadata: anotar(teto) }).select('id').single()).then((r) => (r.error ? null : (r.data as { id?: unknown } | null)?.id ?? null), () => null)
  if (reserva === null) return nao('gasto_ilegivel', 503)
  const fechar = (custo_usd: number, ms?: number) => Promise.resolve(db.from('events').update({ metadata: anotar(custo_usd, ms) }).eq('id', reserva)).catch(() => undefined)
  const lido = await Promise.resolve(db.from('events').select('metadata').eq('name', EVENTO).gte('created_at', new Date(Date.now() - 86_400_000).toISOString()).limit(1000))
    .then((r) => (r.error || !Array.isArray(r.data) || r.data.length >= 1000 ? null : (r.data as { metadata?: { custo_usd?: unknown } | null }[])), () => null)
  if (!lido) { await fechar(0); return nao('gasto_ilegivel', 503) }
  const gasto = lido.reduce((s, x) => s + (typeof x.metadata?.custo_usd === 'number' ? x.metadata.custo_usd : TETO_24H_USD), 0)
  if (gasto > TETO_24H_USD) { await fechar(0); return nao('teto_do_dia', 429, { teto_usd: TETO_24H_USD, gasto_24h_usd: gasto - teto, este_pedido_usd: teto }) }

  const inicio = Date.now(), respostas: object[] = new Array(itens.length)
  let proximo = 0, entrada = 0, saida = 0
  // Sem a conta do fornecedor (o tempo acabou no meio), vale o pior custo.
  const incerto = (i: number) => { entrada += ((b.system as string).length + (itens[i] as string).length) / 3; saida += maxTokens }
  const trabalhar = async () => {
    for (let i = proximo++; i < itens.length; i = proximo++) {
      const t = Date.now(), resta = PRAZO_TOTAL_MS - (t - inicio)
      if (resta < 1_000) { respostas[i] = { erro: 'sem_tempo' }; continue }
      try {
        const r = await openaiDireto2512().chat.completions.create({
          model: m.modelo, max_completion_tokens: maxTokens, store: false,
          ...(m.esforco ? { reasoning_effort: m.esforco } : {}),
          ...(b.schema ? { response_format: { type: 'json_schema', json_schema: { name: 'bancada', strict: true, schema: b.schema } } } : {}),
          messages: [{ role: 'system', content: b.system as string }, { role: 'user', content: itens[i] as string }],
        } as never, { timeout: Math.min(PRAZO_ITEM_MS, resta), maxRetries: 0 }) as { choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } }
        const c = r.choices?.[0]
        if (r.usage) { entrada += r.usage.prompt_tokens ?? 0; saida += r.usage.completion_tokens ?? 0 } else incerto(i)
        respostas[i] = { ms: Date.now() - t, texto: c?.message?.content ?? null, motivo: c?.finish_reason ?? null, ...(c?.message?.refusal ? { recusa: c.message.refusal.slice(0, 200) } : {}) }
      } catch (e) {
        const s = (e as { status?: unknown } | null)?.status
        if (typeof s !== 'number') incerto(i)
        respostas[i] = { ms: Date.now() - t, erro: typeof s === 'number' ? 'http_' + s : 'falhou', detalhe: (e instanceof Error ? e.message : '').slice(0, 200) }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(LADO_A_LADO, itens.length) }, trabalhar))
  const custo = Math.round((entrada * m.entrada + saida * m.saida) / 1e6 * 1e6) / 1e6
  await fechar(custo, Date.now() - inicio)
  const resumo = { modelo: m.modelo, ms: Date.now() - inicio, custo_usd: custo, gasto_24h_usd: gasto - teto + custo }
  if (b.guardar) {
    const pasta = db.storage.from('renders'), caminho = `${user.id}/bancada/${randomUUID()}-${b.guardar}.json`
    const guardado = await pasta.upload(caminho, JSON.stringify({ ...resumo, itens: respostas }), { contentType: 'application/json', cacheControl: '0' }).then((r) => !r.error, () => false)
    if (guardado) return NextResponse.json({ ...resumo, itens: respostas.map((x) => ({ ...x, texto: undefined })), arquivo: pasta.getPublicUrl(caminho).data.publicUrl }, { headers })
  }
  return NextResponse.json({ ...resumo, itens: respostas }, { headers })
}
