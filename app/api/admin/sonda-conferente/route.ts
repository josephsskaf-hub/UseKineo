// CONFERENTE-DO-PEDIDO-2712 — a sonda do conferente (lib/conferenteDoPedido2712.ts): em filmes já feitos, quantos defeitos ele teria acusado, quantos alarmes falsos, e quantas acusações têm o que pôr no lugar.
//   POST { leitor, filmes: [{ id, grupo: 'defeito' | 'bom' }], prazo_ms?, pensa? } → { versao, leitor, filmes: [números], resumo, gasto }
//   POST { fotos: true, filmes, sistema?, teto_usd?, detalhe? } → FOTO-CONTRA-PEDIDO-2712 (lib/cinematic/fotoContraPedido2712.ts): os dois leitores de imagem olham as fotos das cenas contra o pedido e a fala. Até US$ 0,15 por rodada.
// Só o fundador confirmado, uma rodada por vez em todos os servidores, até 40 filmes, com teto de US$ 0,30 em 24 horas contado no banco (cerca de US$ 0,001 a 0,004 por filme, do saldo da fal).
// O texto do cliente é lido do banco e vai ao mesmo fornecedor que já o lê quando o filme nasce. Nenhuma palavra dele volta na resposta, vai para o log ou é gravada: saem o número do filme, a cena, o tipo da acusação e contas.
// Não gera imagem nem filme e não cobra crédito. No banco grava só o próprio começo e fim (evento sonda_conferente: número da rodada e dólar).
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { parseUserScript } from '@/lib/scriptParser'
import { ideiaDoRoteiroEscrito, IDEIA_DO_ROTEIRO_JANELA_MS, PEDIDO_INTEIRO_MAX_CHARS_2512, type ScriptWrittenEvento } from '@/lib/cinematic/ideiaDoEscritor1311'
import { cenasDoEnvio2712, CONFERENTE_2712_VERSAO, custoMaximo2712, lerPedidoDoFilme2712, type PedidoDoFilme2712 } from '@/lib/conferenteDoPedido2712'
import { abrirRodada2712, falasDosPlanos2712, fecharRodada2712, filmeVisto2712, lerPedidoDaSonda2712, linhaDaSonda2712, linhaDasFotos2712, reservaDasFotos2712, resumoDaSonda2712, resumoDasFotos2712, type BancoDaSonda2712, type FotosDaSonda2712, type LinhaDaSonda2712, type LinhaDasFotos2712, type PedidoDaSondaDoConferente2712 } from '@/lib/conferenteSonda2712'
import { conferirFotos2712, custoMaximoDasFotos2712, FOTO_CONTRA_PEDIDO_2712_VERSAO } from '@/lib/cinematic/fotoContraPedido2712' // FOTO-CONTRA-PEDIDO-2712

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 300

const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })
const EM_PARALELO = 5, FOTOS_EM_PARALELO = 3 // cada filme com fotos reserva o máximo dele: menos filmes ao mesmo tempo, menos verba parada
type Reg = Record<string, unknown>
const reg = (v: unknown): Reg | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Reg : null)
const DIA_MS = 86_400_000, MONTAGENS_MAX = 20

/** O pedido e o texto do motor de um filme já feito, dos registros do DONO do filme. `pedido` null = não há texto gravado, ou os registros não apontam para um pedido só. */
async function doFilme(db: BancoDaSonda2712, id: string): Promise<{ filme: boolean; pedido: PedidoDoFilme2712 | null; envio?: { dono: string; geracao: string; resposta: Reg } }> {
  const { data: video } = await db.from('videos').select('id, user_id, render_id, created_at').eq('id', id).maybeSingle()
  const nasceu = Date.parse(String(video?.created_at ?? ''))
  if (typeof video?.render_id !== 'string' || typeof video.user_id !== 'string' || !Number.isFinite(nasceu)) return { filme: false, pedido: null }
  const { data: montagem } = await db.from('events').select('metadata').in('name', ['compose_submission_claim', 'compose_stage_timing']).gte('created_at', new Date(nasceu - 2 * DIA_MS).toISOString()).lte('created_at', new Date(nasceu + 2 * DIA_MS).toISOString())
    .eq('user_id', video.user_id).eq('metadata->>render_id', video.render_id).not('metadata->>generation_id', 'is', null).limit(MONTAGENS_MAX + 1)
  const geracoes = [...new Set((Array.isArray(montagem) ? montagem : []).map((x: { metadata?: unknown }) => reg(x.metadata)?.generation_id))], geracao = geracoes[0]
  if (geracoes.length !== 1 || montagem.length > MONTAGENS_MAX /* lista cortada: a colisão pode estar no que ficou de fora */ || typeof geracao !== 'string') return { filme: true, pedido: null }
  const { data: envio } = await db.from('events').select('user_id, created_at, metadata').eq('name', 'cinematic_submission_claim').eq('user_id', video.user_id).eq('session_id', geracao).limit(2)
  if (!Array.isArray(envio) || envio.length !== 1) return { filme: true, pedido: null }
  const linha = envio[0], r = reg(reg(linha?.metadata)?.response), roteiro = typeof r?.prompt === 'string' ? r.prompt : '', textos = cenasDoEnvio2712(r?.scene_fal_inputs), quando = Date.parse(String(linha?.created_at ?? ''))
  if (!r || !roteiro.trim() || !textos.length || !Number.isFinite(quando)) return { filme: true, pedido: null }
  const { data: escritos } = await db.from('events').select('created_at, metadata').eq('user_id', video.user_id).eq('name', 'script_written').gte('created_at', new Date(quando - IDEIA_DO_ROTEIRO_JANELA_MS).toISOString()).lte('created_at', new Date(quando + 60_000).toISOString()).order('created_at', { ascending: false }).limit(50)
  const ideia = ideiaDoRoteiroEscrito(roteiro, (escritos ?? []) as ScriptWrittenEvento[], quando, PEDIDO_INTEIRO_MAX_CHARS_2512), texto = ideia ?? roteiro, lido = parseUserScript(roteiro), falada = typeof r.voiceover_script === 'string' ? r.voiceover_script : lido.narration
  const falas = falasDosPlanos2712(lido.segments.map((s) => s.voiceover), reg(r.kling4_planos)?.secoes_por_cena, textos.length, falada)
  return { filme: true, pedido: { tipo: ideia ? 'ideia' : 'roteiro', texto, cenas: textos.map((prompt, i) => ({ ...falas[i], prompt })) }, envio: { dono: video.user_id, geracao, resposta: r } }
}

const FOTOS_MAX = 60
/** FOTO-CONTRA-PEDIDO-2712 — as fotos das cenas contra o pedido. O máximo do filme, com quem desempata, é reservado antes da primeira olhada. */
async function verUm(db: BancoDaSonda2712, f: PedidoDaSondaDoConferente2712['filmes'][number], p: PedidoDaSondaDoConferente2712, fotos: FotosDaSonda2712, conta: { gasto: number; limite: number }): Promise<LinhaDasFotos2712> {
  try {
    const { filme, pedido, envio } = await doFilme(db, f.id)
    if (!pedido || !envio) return linhaDasFotos2712(f, filme ? 'sem_texto' : 'sem_filme')
    const { data } = await db.from('events').select('created_at, metadata').eq('name', 'cinematic_still_critic').eq('user_id', envio.dono).eq('session_id', envio.geracao).order('created_at', { ascending: true }).limit(FOTOS_MAX)
    const e = filmeVisto2712(envio.resposta, (Array.isArray(data) ? data : []).map((x: { metadata?: unknown }) => x.metadata), pedido), o = { sistema: fotos.sistema ?? undefined, detalhe: fotos.detalhe }
    if (!e) return linhaDasFotos2712(f, 'sem_foto')
    const maximo = custoMaximoDasFotos2712(e.cenas.length, o)
    if (conta.gasto + maximo > conta.limite) return linhaDasFotos2712(f, 'sem_verba', e)
    conta.gasto += maximo
    const v = await conferirFotos2712(e, { prazoMs: p.prazoMs, ...o })
    if (v.olhares.every((x) => !x.erro || x.usd > 0)) conta.gasto += v.usd - maximo // sem a conta do fornecedor (prazo, rede), fica o máximo
    return linhaDasFotos2712(f, v.reprovadas ? 'lido' : v.como === 'incompleta' || v.como === 'desempate_mudo' ? 'parcial' : 'sem_resposta', e, v, v.reprovadas ? null : v.olhares.map((x) => x.erro).filter(Boolean).join('+') || v.como)
  } catch { return linhaDasFotos2712(f, 'sem_resposta', null, null, 'banco') }
}

async function lerUm(db: BancoDaSonda2712, f: PedidoDaSondaDoConferente2712['filmes'][number], p: PedidoDaSondaDoConferente2712, conta: { gasto: number; limite: number }): Promise<LinhaDaSonda2712> {
  try {
    const { filme, pedido } = await doFilme(db, f.id)
    if (!pedido) return linhaDaSonda2712(f, { estado: filme ? 'sem_texto' : 'sem_filme' })
    const fala_por_plano = !pedido.cenas.some((c) => c.junta), maximo = custoMaximo2712(p.leitor, pedido.cenas.length)
    if (conta.gasto + maximo > conta.limite) return linhaDaSonda2712(f, { estado: 'sem_verba', fala_por_plano })
    conta.gasto += maximo // reservado antes, para as leituras juntas não passarem do teto
    const { edicoes, relato } = await lerPedidoDoFilme2712(pedido, { leitor: p.leitor, timeoutMs: p.prazoMs, pensa: p.pensa })
    if (!relato.custo_incerto) conta.gasto += relato.usd - maximo // sem a conta do fornecedor (prazo, rede, erro), fica o máximo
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
  const db = createAdminClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as BancoDaSonda2712, vez = await abrirRodada2712(db, { userId: user.id, id: randomUUID(), leitor: p.leitor, filmes: p.filmes.length, ...(p.fotos ? { reservaUsd: reservaDasFotos2712(p.filmes.length, p.fotos) } : {}) })
  if (!vez.ok) return diz({ erro: vez.erro, ...(vez.gasto === undefined ? {} : { gasto: vez.gasto }) }, vez.erro === 'ocupada' ? 409 : vez.erro === 'teto' ? 429 : 503)
  const conta = { gasto: 0, limite: vez.limite }
  try {
    if (p.fotos) {
      const fotos = p.fotos, fila = p.filmes.map((f, i) => [f, i] as const), linhas: LinhaDasFotos2712[] = []
      await Promise.all(Array.from({ length: FOTOS_EM_PARALELO }, async () => { for (let x = fila.shift(); x; x = fila.shift()) linhas[x[1]] = await verUm(db, x[0], p, fotos, conta) }))
      for (const [i, l] of linhas.entries()) if (l.estado === 'sem_verba') linhas[i] = await verUm(db, p.filmes[i], p, fotos, conta) // a verba estava só reservada por quem corria ao lado
      return diz({ versao: FOTO_CONTRA_PEDIDO_2712_VERSAO, pergunta: fotos.sistema ? 'outra' : 'da_casa', filmes: linhas, resumo: resumoDasFotos2712(linhas), gasto: Math.round(conta.gasto * 1e6) / 1e6 })
    }
    const fila = p.filmes.map((f, i) => [f, i] as const), linhas: LinhaDaSonda2712[] = []
    await Promise.all(Array.from({ length: EM_PARALELO }, async () => { for (let x = fila.shift(); x; x = fila.shift()) linhas[x[1]] = await lerUm(db, x[0], p, conta) }))
    return diz({ versao: CONFERENTE_2712_VERSAO, leitor: p.leitor, filmes: linhas, resumo: resumoDaSonda2712(linhas), gasto: Math.round(conta.gasto * 1e6) / 1e6 })
  } finally { await fecharRodada2712(db, { userId: user.id, id: vez.id, usd: conta.gasto }).catch(() => false) }
}
