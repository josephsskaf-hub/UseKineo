// CONFERENTE-DO-PEDIDO-2712 — a sonda do conferente (lib/conferenteDoPedido2712.ts): em filmes já feitos, quantos defeitos ele teria acusado, quantos alarmes falsos, e quantas acusações têm o que pôr no lugar.
//   POST { leitor, filmes: [{ id, grupo: 'defeito' | 'bom' }], gasto, prazo_ms?, pensa? } → { versao, leitor, filmes: [números], resumo, gasto }
// Só o fundador confirmado, uma rodada por vez, até 40 filmes, com teto de dinheiro (cerca de US$ 0,001 a 0,004 por filme, do saldo da fal).
// O texto do cliente é lido do banco e vai ao mesmo fornecedor que já o lê quando o filme nasce. Nenhuma palavra dele volta na resposta, vai para o log ou é gravada: saem o número do filme, a cena, o tipo da acusação e contas.
// Não gera imagem nem filme, não escreve no banco, não cobra crédito.
import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { parseUserScript } from '@/lib/scriptParser'
import { ideiaDoRoteiroEscrito, IDEIA_DO_ROTEIRO_JANELA_MS, PEDIDO_INTEIRO_MAX_CHARS_2512, type ScriptWrittenEvento } from '@/lib/cinematic/ideiaDoEscritor1311'
import { cenasDoEnvio2712, CONFERENTE_2712_VERSAO, lerPedidoDoFilme2712, type PedidoDoFilme2712 } from '@/lib/conferenteDoPedido2712'
import { falasDosPlanos2712, lerPedidoDaSonda2712, linhaDaSonda2712, resumoDaSonda2712, RESERVA_USD_CONFERENTE_2712, TETO_USD_CONFERENTE_2712, type LinhaDaSonda2712, type PedidoDaSondaDoConferente2712 } from '@/lib/conferenteSonda2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 120

const estado = { ocupada: false, gasto: 0 }
const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })
const EM_PARALELO = 5
type Banco = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type Reg = Record<string, unknown>
const reg = (v: unknown): Reg | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Reg : null)
const DIA_MS = 86_400_000

/** O pedido e o texto do motor de um filme já feito, dos registros dele. `pedido` null = não há texto gravado. */
async function doFilme(db: Banco, id: string): Promise<{ filme: boolean; pedido: PedidoDoFilme2712 | null }> {
  const { data: video } = await db.from('videos').select('id, render_id, created_at').eq('id', id).maybeSingle()
  const nasceu = Date.parse(String(video?.created_at ?? ''))
  if (typeof video?.render_id !== 'string' || !Number.isFinite(nasceu)) return { filme: false, pedido: null }
  const { data: montagem } = await db.from('events').select('metadata').in('name', ['compose_submission_claim', 'compose_stage_timing']).gte('created_at', new Date(nasceu - 2 * DIA_MS).toISOString()).lte('created_at', new Date(nasceu + 2 * DIA_MS).toISOString())
    .eq('metadata->>render_id', video.render_id).not('metadata->>generation_id', 'is', null).limit(1)
  const geracao = reg(montagem?.[0]?.metadata)?.generation_id
  if (typeof geracao !== 'string') return { filme: true, pedido: null }
  const { data: envio } = await db.from('events').select('user_id, created_at, metadata').eq('name', 'cinematic_submission_claim').eq('session_id', geracao).order('created_at', { ascending: false }).limit(1)
  const linha = envio?.[0], r = reg(reg(linha?.metadata)?.response), roteiro = typeof r?.prompt === 'string' ? r.prompt : '', textos = cenasDoEnvio2712(r?.scene_fal_inputs), quando = Date.parse(String(linha?.created_at ?? ''))
  if (!r || !roteiro.trim() || !textos.length || typeof linha.user_id !== 'string' || !Number.isFinite(quando)) return { filme: true, pedido: null }
  const { data: escritos } = await db.from('events').select('created_at, metadata').eq('user_id', linha.user_id).eq('name', 'script_written').gte('created_at', new Date(quando - IDEIA_DO_ROTEIRO_JANELA_MS).toISOString()).lte('created_at', new Date(quando + 60_000).toISOString()).order('created_at', { ascending: false }).limit(50)
  const ideia = ideiaDoRoteiroEscrito(roteiro, (escritos ?? []) as ScriptWrittenEvento[], quando, PEDIDO_INTEIRO_MAX_CHARS_2512), texto = ideia ?? roteiro, lido = parseUserScript(roteiro), falada = typeof r.voiceover_script === 'string' ? r.voiceover_script : lido.narration
  const falas = falasDosPlanos2712(lido.segments.map((s) => s.voiceover), reg(r.kling4_planos)?.secoes_por_cena, textos.length, falada)
  return { filme: true, pedido: { tipo: ideia ? 'ideia' : 'roteiro', texto, cenas: textos.map((prompt, i) => ({ ...falas[i], prompt })) } }
}

async function lerUm(db: Banco, f: PedidoDaSondaDoConferente2712['filmes'][number], p: PedidoDaSondaDoConferente2712, conta: { gasto: number }): Promise<LinhaDaSonda2712> {
  try {
    const { filme, pedido } = await doFilme(db, f.id)
    if (!pedido) return linhaDaSonda2712(f, { estado: filme ? 'sem_texto' : 'sem_filme' })
    const fala_por_plano = !pedido.cenas.some((c) => c.junta)
    if (conta.gasto + RESERVA_USD_CONFERENTE_2712 > TETO_USD_CONFERENTE_2712) return linhaDaSonda2712(f, { estado: 'sem_verba', fala_por_plano })
    conta.gasto += RESERVA_USD_CONFERENTE_2712 // reservado antes, para as leituras juntas não passarem do teto
    const { edicoes, relato } = await lerPedidoDoFilme2712(pedido, { leitor: p.leitor, timeoutMs: p.prazoMs, pensa: p.pensa })
    conta.gasto += relato.usd - RESERVA_USD_CONFERENTE_2712
    return linhaDaSonda2712(f, { estado: relato.erro ? 'sem_resposta' : 'lido', fala_por_plano, mudaria: [...new Set(edicoes.map((x) => x.plano))] }, relato)
  } catch { return linhaDaSonda2712(f, { estado: 'sem_resposta', erro: 'banco' }) }
}

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isConfirmedFounder(user)) return diz({ erro: 'so_o_dono' }, 403)
  const p = lerPedidoDaSonda2712(await req.json().catch(() => null))
  if (!p) return diz({ erro: 'pedido_invalido' }, 400)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) return diz({ erro: 'sem_banco' }, 503)
  if (estado.ocupada) return diz({ erro: 'ocupada' }, 409)
  estado.ocupada = true
  try {
    const db = createAdminClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as Banco
    // o servidor guarda a conta dele, mas cada pedido pode cair num servidor diferente: vale o maior
    const conta = { gasto: Math.max(p.gasto, estado.gasto) }, fila = p.filmes.map((f, i) => [f, i] as const), linhas: LinhaDaSonda2712[] = []
    await Promise.all(Array.from({ length: EM_PARALELO }, async () => { for (let x = fila.shift(); x; x = fila.shift()) linhas[x[1]] = await lerUm(db, x[0], p, conta) }))
    estado.gasto = conta.gasto
    return diz({ versao: CONFERENTE_2712_VERSAO, leitor: p.leitor, filmes: linhas, resumo: resumoDaSonda2712(linhas), gasto: Math.round(conta.gasto * 1e6) / 1e6 })
  } finally { estado.ocupada = false }
}
