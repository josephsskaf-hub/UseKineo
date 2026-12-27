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
import { filmeFeito2712 } from '@/lib/cinematic/pedidoDoFilmeFeito2712'
import { CONFERENTE_2712_VERSAO, custoMaximo2712, lerPedidoDoFilme2712 } from '@/lib/conferenteDoPedido2712'
import { abrirRodada2712, fecharRodada2712, filmeVisto2712, lerPedidoDaSonda2712, linhaDaSonda2712, linhaDasFotos2712, resumoDaSonda2712, resumoDasFotos2712, type BancoDaSonda2712, type FotosDaSonda2712, type LinhaDaSonda2712, type LinhaDasFotos2712, type PedidoDaSondaDoConferente2712 } from '@/lib/conferenteSonda2712'
import { conferirFotos2712, FOTO_CONTRA_PEDIDO_2712_VERSAO } from '@/lib/cinematic/fotoContraPedido2712' // FOTO-CONTRA-PEDIDO-2712

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 300

const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })
const EM_PARALELO = 5, FOTOS_EM_PARALELO = 3 // cada filme com fotos reserva o máximo dele: menos filmes ao mesmo tempo, menos verba parada

const FOTOS_MAX = 60
/** FOTO-CONTRA-PEDIDO-2712 — as fotos das cenas contra o pedido. Cada pergunta reserva o máximo dela antes de sair. */
async function verUm(db: BancoDaSonda2712, f: PedidoDaSondaDoConferente2712['filmes'][number], p: PedidoDaSondaDoConferente2712, fotos: FotosDaSonda2712, conta: { gasto: number; limite: number }): Promise<LinhaDasFotos2712> {
  try {
    const { filme, pedido, envio } = await filmeFeito2712(db, f.id)
    if (!pedido || !envio) return linhaDasFotos2712(f, filme ? 'sem_texto' : 'sem_filme')
    const { data } = await db.from('events').select('created_at, metadata').eq('name', 'cinematic_still_critic').eq('user_id', envio.dono).eq('session_id', envio.geracao).order('created_at', { ascending: true }).limit(FOTOS_MAX)
    const e = filmeVisto2712(envio.resposta, (Array.isArray(data) ? data : []).map((x: { metadata?: unknown }) => x.metadata), pedido)
    if (!e) return linhaDasFotos2712(f, 'sem_foto')
    const v = await conferirFotos2712(e, { prazoMs: p.prazoMs, sistema: fotos.sistema ?? undefined, detalhe: fotos.detalhe, verba: { pega: (maximo) => { if (conta.gasto + maximo > conta.limite) return false; conta.gasto += maximo; return true }, acerta: (maximo, real) => { if (real !== null) conta.gasto += real - maximo } } })
    if (v.olhares.some((x) => x.erro === 'sem_verba')) return linhaDasFotos2712(f, 'sem_verba', e, v)
    return linhaDasFotos2712(f, v.reprovadas ? 'lido' : v.como === 'incompleta' || v.como === 'desempate_mudo' ? 'parcial' : 'sem_resposta', e, v, v.reprovadas ? null : v.olhares.map((x) => x.erro).filter(Boolean).join('+') || v.como)
  } catch { return linhaDasFotos2712(f, 'sem_resposta', null, null, 'banco') }
}

async function lerUm(db: BancoDaSonda2712, f: PedidoDaSondaDoConferente2712['filmes'][number], p: PedidoDaSondaDoConferente2712, conta: { gasto: number; limite: number }): Promise<LinhaDaSonda2712> {
  try {
    const { filme, pedido } = await filmeFeito2712(db, f.id)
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
  const db = createAdminClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as BancoDaSonda2712, vez = await abrirRodada2712(db, { userId: user.id, id: randomUUID(), leitor: p.leitor, filmes: p.filmes.length, ...(p.fotos ? { reservaUsd: p.fotos.tetoUsd } : {}) })
  if (!vez.ok) return diz({ erro: vez.erro, ...(vez.gasto === undefined ? {} : { gasto: vez.gasto }) }, vez.erro === 'ocupada' ? 409 : vez.erro === 'teto' ? 429 : 503)
  const conta = { gasto: 0, limite: vez.limite }
  try {
    if (p.fotos) {
      const fotos = p.fotos, fila = p.filmes.map((f, i) => [f, i] as const), linhas: LinhaDasFotos2712[] = []
      await Promise.all(Array.from({ length: FOTOS_EM_PARALELO }, async () => { for (let x = fila.shift(); x; x = fila.shift()) linhas[x[1]] = await verUm(db, x[0], p, fotos, conta) }))
      for (const [i, l] of linhas.entries()) if (l.estado === 'sem_verba') { const agora = await verUm(db, p.filmes[i], p, fotos, conta); linhas[i] = { ...agora, usd: agora.usd + l.usd } } // a verba estava só reservada por quem corria ao lado
      return diz({ versao: FOTO_CONTRA_PEDIDO_2712_VERSAO, pergunta: fotos.sistema ? 'outra' : 'da_casa', filmes: linhas, resumo: resumoDasFotos2712(linhas), gasto: Math.round(conta.gasto * 1e6) / 1e6 })
    }
    const fila = p.filmes.map((f, i) => [f, i] as const), linhas: LinhaDaSonda2712[] = []
    await Promise.all(Array.from({ length: EM_PARALELO }, async () => { for (let x = fila.shift(); x; x = fila.shift()) linhas[x[1]] = await lerUm(db, x[0], p, conta) }))
    return diz({ versao: CONFERENTE_2712_VERSAO, leitor: p.leitor, filmes: linhas, resumo: resumoDaSonda2712(linhas), gasto: Math.round(conta.gasto * 1e6) / 1e6 })
  } finally { await fecharRodada2712(db, { userId: user.id, id: vez.id, usd: conta.gasto }).catch(() => false) }
}
