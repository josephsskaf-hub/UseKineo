// TEMPORADA-2612 (T2) — o passe 5 do cron de hora em hora: grava os episódios das temporadas pedidas. Molde: lib/serieAuto/cron.ts (age como a pessoa, a casa monta, o
// débito da rota diz o que foi cobrado, e a gravação nasce antes de qualquer gasto).
// Diferenças: o crédito não passa pelo saldo da pessoa (cada episódio nasce no banco com a reserva dele, e a rota cobra dela), e o rosto de todos sai do piloto.
//   A. CONFERIR o que está em curso: filme pronto = entregue; estornado = falhou, solta a reserva e tenta de novo; guardado pela rota (fal sem saldo) = espera, nunca grava
//      outro; débito que não deu para ler = não decide nada; cobrado e sem filme = parado por um dia, depois tenta de novo.
//   B. GRAVAR: até dois por pedido, com teto por passada. Três falhas no mesmo episódio param o pedido e avisam a CEO.
// Sem as tabelas, sem pedido ou com a chave desligada, o passe volta sem fazer nada. Pedido de ensaio de quem não vê a temporada não anda; pedido
// pago anda sempre, também com a venda fechada ('internal'). Só 'off', a parada de emergência, para todos.
import type { SupabaseClient } from '@supabase/supabase-js'
import { callAsUser as callReal, mintUserSession as mintReal, type ApiCallResult, type UserSession } from '@/lib/autopilot/session'
import { cinematicClaimId } from '@/lib/cinematic/claim'
import { cabecalhoDaCasa2912 } from '@/lib/safety/pedidoDaCasa2912'
import { writeServerEvent } from '@/lib/serverEvents'
import { PARKED_CLOSED_EVENT, PARKED_EVENT, PARKED_LEASE_EVENT, PARKED_TTL_MS } from '@/lib/filaQuedaFal'
import { idDaRetomada } from '@/lib/filaQuedaFalIds'
import { kidsFalPaused, KIDS_FAL_BALANCE_EVENT } from '@/lib/kidsVenda/kidsVenda'
import { serieRespostaEstacionada } from '@/lib/serieAuto/serieAuto'
import { TEMPORADA_2612, temporadaVisivel2612, type ModoTemporada2612 } from './release'
import { corpoDoFilme, falaDoRoteiro, GRAVACAO_COLUNAS, lerPedido, ORDERS, PEDIDO_COLUNAS, pedidoDoEpisodio, pedidoPago2612, proximosPassos, RUNS, SEGUNDOS_DO_EPISODIO, VIVAS, type Gravacao, type Pedido } from './pedido'

const CAMINHO = '/api/cron/autopilot-generate', MIN = 60_000, HORA = 60 * MIN
export const PENDENTE_VELHA_MS = 30 * MIN, SEM_FILME_MS = 6 * HORA, PARADA_FECHA_MS = 24 * HORA, GUARDADA_PERDIDA_MS = PARKED_TTL_MS + 6 * HORA, DE_NOVO_MS = HORA, MAX_POR_PASSADA = 4
/** Os dois eventos com que a casa prova que montou o filme. */
const MONTADO = ['stranded_composed', 'stranded_recovery_composed']
export type TemporadaPassResumo = { ligada: boolean; pronta: boolean; pausada: boolean; conferidas: number; entregues: number; falhas: number; guardadas: number; gravando: number; paradas: number }
type Debito = 'unknown' | 'none' | 'refunded' | 'live'
type RespostaDoFilme = { error?: string; charged?: boolean; refunded?: boolean; reason?: string; queued?: boolean; parked?: boolean }
export type Deps = {
  callAsUser: <T>(a: { baseUrl: string; path: string; session: UserSession; method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number; headers?: Record<string, string> }) => Promise<ApiCallResult<T>>
  mintUserSession: (u: string) => Promise<UserSession | null>
  evento: (name: string, userId: string | undefined, sessionId: string | null | undefined, metadata: Record<string, unknown>) => Promise<unknown>
  agora: () => number; modo: ModoTemporada2612
}
const REAIS: Deps = { callAsUser: a => callReal(a), mintUserSession: mintReal, evento: (name, userId, sessionId, metadata) => writeServerEvent({ name, userId, path: CAMINHO, sessionId: sessionId ?? undefined, metadata }), agora: () => Date.now(), modo: TEMPORADA_2612 }

export async function temporadaPass(a: { db: SupabaseClient; baseUrl: string; deadline: number; sessions: Map<string, UserSession | null>; /** Os pedidos pagos cujo dinheiro a Stripe confirmou nesta passada (devolucao.ts). Pago e fora da lista: espera a próxima hora. */ emDia?: ReadonlySet<string>; deps?: Partial<Deps> }): Promise<TemporadaPassResumo> {
  const d: Deps = { ...REAIS, ...a.deps }, { db } = a, r: TemporadaPassResumo = { ligada: d.modo !== 'off', pronta: true, pausada: false, conferidas: 0, entregues: 0, falhas: 0, guardadas: 0, gravando: 0, paradas: 0 }
  if (!r.ligada) return r
  const iso = (ms = d.agora()) => new Date(ms).toISOString(), ev = (n: string, u: string | undefined, s: string | null | undefined, m: Record<string, unknown>) => d.evento(n, u, s, m).catch(() => false)
  /** true só quando gravou. Um passo que depende do outro não segue sem isto. */
  const muda = async (tabela: string, id: string, m: Record<string, unknown>): Promise<boolean> => { const { error } = await db.from(tabela).update(tabela === ORDERS ? { ...m, updated_at: iso() } : m).eq('id', id); if (error) console.error('[temporada] update:', tabela, id, error.message); return !error }
  /** Muda a gravação só se ela ainda está no estado em que foi lida: outra passada pode ter andado com ela. */
  const mudaDe = async (x: Pick<Gravacao, 'id' | 'status'>, m: Record<string, unknown>): Promise<boolean> => { const { data, error } = await db.from(RUNS).update(m).eq('id', x.id).eq('status', x.status).select('id'); if (error) console.error('[temporada] run:', x.id, error.message); return !error && (data ?? []).length > 0 }
  const debitoDe = async (u: string, g: string): Promise<Debito> => { const q = await db.from('credit_debits').select('user_id, refunded_at').eq('render_id', `cinematic-${cinematicClaimId(u, g)}`).maybeSingle(); return q.error ? 'unknown' : !q.data ? 'none' : (q.data as { refunded_at?: string | null }).refunded_at ? 'refunded' : 'live' }
  /** A gravação não virou filme: o banco marca a falha e solta a reserva, juntos. Filme cobrado não fecha, a não ser que se diga que ele se perdeu. */
  const falhou = async (x: Gravacao, motivo: string, perdido = false) => {
    const q = await db.rpc('season_close_run_2612', { p_run: x.id, p_error: motivo.slice(0, 300), p_lost: perdido })
    if (q.error || q.data !== true) { if (q.error) console.error('[temporada] close:', x.id, q.error.message); return }
    r.falhas++
    await ev('season_run_failed', x.user_id, x.generation_id, { order_id: x.order_id, run_id: x.id, episode: x.episode, attempt: x.attempt, reason: motivo.slice(0, 160), lost: perdido })
    if (x.take === 2) {
      // Três falhas no refeito: o banco devolve o original e a vez da pessoa, e fecha a temporada se ela já estava inteira. A CEO fica sabendo.
      const o = await db.from(RUNS).select('remake_requested_at').eq('order_id', x.order_id).eq('episode', x.episode).eq('status', 'delivered').maybeSingle()
      if (!o.error && o.data && !(o.data as { remake_requested_at: string | null }).remake_requested_at) { await ev('season_remake_failed', x.user_id, x.generation_id, { order_id: x.order_id, episode: x.episode }); return }
    }
    await muda(ORDERS, x.order_id, { next_run_at: iso(d.agora() + (motivo.startsWith('render_') ? 0 : DE_NOVO_MS)) })
  }
  try {
    const sonda = await db.from(ORDERS).select('id').limit(0)
    if (sonda.error) return { ...r, pronta: false }

    // ── A. CONFERIR ──
    const abertas = await db.from(RUNS).select(GRAVACAO_COLUNAS).in('status', VIVAS as string[]).order('started_at', { ascending: true }).range(0, 199)
    for (const x of (abertas.data ?? []) as Gravacao[]) {
      if (d.agora() > a.deadline) break
      r.conferidas++
      if (!x.generation_id) continue
      let gera = x.resume_generation_id || x.generation_id, debito = await debitoDe(x.user_id, gera)
      /** A rota guardou este pedido (fal sem saldo)? O que o cron da retomada já escreveu sobre ele. */
      const guardado = async (): Promise<null | 'unknown' | { em: number; fechado: { como: string; id: string | null; em: number } | null; alugueis: { como: string; id: string | null; em: number }[] }> => {
        const p = await db.from('events').select('created_at').eq('name', PARKED_EVENT).eq('session_id', gera).eq('user_id', x.user_id).order('created_at', { ascending: true }).limit(1)
        if (p.error) return 'unknown'
        const l = (p.data ?? [])[0] as { created_at?: string } | undefined
        if (!l) return null
        const [c, k] = await Promise.all([db.from('events').select('created_at, metadata').eq('name', PARKED_CLOSED_EVENT).eq('session_id', gera).order('created_at', { ascending: false }).limit(1), db.from('events').select('created_at, metadata').eq('name', PARKED_LEASE_EVENT).eq('session_id', gera).order('created_at', { ascending: false }).limit(20)])
        if (c.error || k.error) return 'unknown'
        const le = (z: unknown) => { const y = z as { created_at?: string; metadata?: { outcome?: unknown; resume_generation_id?: unknown; attempt?: unknown } }, m = y.metadata ?? {}, n = Number(m.attempt); return { como: String(m.outcome ?? ''), id: typeof m.resume_generation_id === 'string' && m.resume_generation_id ? m.resume_generation_id : Number.isInteger(n) && n >= 1 ? idDaRetomada(gera, n) : null, em: Date.parse(String(y.created_at)) || d.agora() } }
        const f = (c.data ?? [])[0]
        return { em: Date.parse(String(l.created_at)) || d.agora(), fechado: f ? le(f) : null, alugueis: (k.data ?? []).map(le) }
      }
      /** Antes de qualquer falha sem débito vivo: se a rota guardou o pedido, o estorno foi do estacionamento, e gravar de novo faria dois filmes. */
      const foiGuardado = async (): Promise<boolean> => { const g = await guardado(); if (g === 'unknown') return true; if (!g) return false; r.guardadas++; if (await mudaDe(x, { status: 'parked', parked_at: iso(g.em) })) await ev('season_run_parked', x.user_id, x.generation_id, { order_id: x.order_id, episode: x.episode, seen_by: 'settle' }); return true }

      if (x.status === 'parked') {
        const g = await guardado()
        if (g === 'unknown') { r.guardadas++; continue }
        if (!g) { if (debito === 'live') await mudaDe(x, { status: 'dispatched' }); else if (debito !== 'unknown') await falhou(x, 'dispatch_queued_not_parked'); continue }
        let volta = g.fechado?.como === 'resumed' && g.fechado.id ? g.fechado : g.alugueis.find(z => z.como === 'started' && z.id) ?? null
        if (!volta && g.fechado && g.fechado.como !== 'expired_unverified') { await falhou(x, 'parked_' + (g.fechado.como || 'closed')); continue }
        if (!volta && d.agora() - g.em > GUARDADA_PERDIDA_MS) {
          let naoLeu = false
          for (const z of g.alugueis) { if (!z.id) continue; const q = await debitoDe(x.user_id, z.id); if (q === 'unknown') naoLeu = true; if (q === 'live') { volta = z; break } }
          if (!volta) { if (!naoLeu) await falhou(x, 'parked_never_resumed'); continue }
        }
        if (!volta?.id) { r.guardadas++; continue }
        gera = volta.id
        if (!await mudaDe(x, { status: 'dispatched', resume_generation_id: gera, dispatched_at: iso(volta.em), render_id: null, error: null })) continue
        x.status = 'dispatched'; x.dispatched_at = iso(volta.em); x.render_id = null; debito = await debitoDe(x.user_id, gera)
      }
      const idade = d.agora() - Date.parse(x.dispatched_at ?? x.started_at)
      if (x.status === 'pending') {
        if (debito === 'live') await mudaDe(x, { status: 'dispatched', dispatched_at: iso() })
        else if (debito !== 'unknown' && idade > PENDENTE_VELHA_MS && !await foiGuardado()) await falhou(x, debito === 'refunded' ? 'dispatch_refunded' : 'dispatch_lost')
        continue
      }
      // Filme pronto só vale com a cobrança desta tentativa de pé. O banco confere de novo, e confere também que o filme é o desta geração.
      let filme = x.render_id
      if (!filme) { const m = await db.from('events').select('metadata').in('name', MONTADO).eq('session_id', gera).order('created_at', { ascending: false }).limit(1); if (m.error) continue; const id = ((m.data ?? [])[0] as { metadata?: { render_id?: unknown } } | undefined)?.metadata?.render_id; if (typeof id === 'string' && id) { filme = id; await muda(RUNS, x.id, { render_id: id }) } }
      const v = filme ? await db.from('videos').select('id, status, video_url, final_video_url').eq('user_id', x.user_id).eq('render_id', filme).maybeSingle() : null
      // Não deu para ler se o filme chegou: não se decide nada, muito menos que ele se perdeu.
      if (v?.error) continue
      const video = v?.data as { id: string; status?: string; video_url?: string; final_video_url?: string } | null | undefined
      if (debito === 'live' && video?.status === 'completed' && (video.final_video_url || video.video_url)) { await entregue(x, video.id); continue }
      if (debito === 'refunded') { if (!await foiGuardado()) await falhou(x, 'render_refunded'); continue }
      if (debito === 'unknown' || idade <= SEM_FILME_MS) continue
      if (debito === 'none') { if (!await foiGuardado()) await falhou(x, 'render_timeout'); continue }
      // Cobrado e sem filme: pode chegar atrasado. Espera um dia; depois grava outro, por conta da casa (losses_max do pedido).
      if (x.status !== 'stuck') { if (await mudaDe(x, { status: 'stuck', error: 'render_timeout_debit_live' })) await ev('season_run_stuck', x.user_id, x.generation_id, { order_id: x.order_id, episode: x.episode, age_ms: idade }) }
      else if (idade > PARADA_FECHA_MS) await falhou(x, 'render_lost_debit_live', true)
    }
    /** Episódio, contagem, rosto e fim da temporada entram juntos no banco. */
    async function entregue(x: Gravacao, video: string) {
      const q = await db.rpc('season_deliver_run_2612', { p_run: x.id, p_video: video })
      if (q.error || typeof q.data !== 'number') { console.error('[temporada] deliver:', x.id, q.error?.message); return }
      r.entregues++
      await ev('season_run_delivered', x.user_id, x.generation_id, { order_id: x.order_id, run_id: x.id, episode: x.episode, attempt: x.attempt, delivered: q.data, video_id: video })
      const p = await db.from(ORDERS).select('status').eq('id', x.order_id).maybeSingle()
      if ((p.data as { status?: string } | null)?.status === 'completed') await ev('season_order_completed', x.user_id, null, { order_id: x.order_id, episodes: q.data })
    }

    // ── B. GRAVAR ──
    const dev = await db.from(ORDERS).select(PEDIDO_COLUNAS).eq('status', 'active').or(`next_run_at.is.null,next_run_at.lte.${iso()}`).order('next_run_at', { ascending: true, nullsFirst: true }).range(0, 49), pedidos = (dev.data ?? []) as Pedido[]
    if (!pedidos.length) return r
    const fal = await db.from('events').select('created_at').eq('name', KIDS_FAL_BALANCE_EVENT).order('created_at', { ascending: false }).limit(1)
    if (kidsFalPaused(((fal.data ?? [])[0] as { created_at?: string } | undefined)?.created_at ?? null, d.agora())) { r.pausada = true; await ev('season_pass_paused', undefined, null, { reason: 'fal_balance_exhausted', due: pedidos.length }); return r }
    let feitas = 0
    for (const p of pedidos) {
      if (feitas >= MAX_POR_PASSADA || d.agora() > a.deadline) break
      const perfil = await db.from('profiles').select('email').eq('id', p.user_id).maybeSingle(), email = (perfil.data as { email?: string | null } | null)?.email
      if (perfil.error || (!pedidoPago2612(p) && !temporadaVisivel2612(email, d.modo))) { await muda(ORDERS, p.id, { next_run_at: iso(d.agora() + 6 * HORA) }); continue }
      // Pago, e a Stripe não confirmou nesta hora que o dinheiro está aqui: não se grava no escuro. Continua na fila, e a próxima passada pergunta de novo.
      if (pedidoPago2612(p) && a.emDia && !a.emDia.has(p.id)) continue
      // Só para quem ainda anda: o aviso de que o dinheiro voltou pode ter parado este pedido no meio da passada, e o motivo dele fica.
      const parar = async (motivo: string) => { r.paradas++; const z = await db.from(ORDERS).update({ status: 'paused', pause_reason: motivo, next_run_at: null, updated_at: iso() }).eq('id', p.id).eq('status', 'active').select('id'); if (z.error) console.error('[temporada] pause:', p.id, z.error.message); else if (!(z.data ?? []).length) return; await ev('season_order_paused', p.user_id, null, { order_id: p.id, reason: motivo, delivered: p.episodes_delivered }) }
      const lido = lerPedido(p)
      if (!lido) { await parar('bible_unreadable'); continue }
      // Personagem falando em 30 s ainda é ensaio da casa, por outro caminho: a fila não entrega narrador a quem pediu personagens.
      if (lido.escolhas.voz === 'personagens') { await parar('characters_voice_not_ready'); continue }
      const tudo = await db.from(RUNS).select(GRAVACAO_COLUNAS).eq('order_id', p.id).order('episode', { ascending: true }).range(0, 199)
      if (tudo.error) continue
      const runs = (tudo.data ?? []) as Gravacao[]
      for (const passo of proximosPassos(p, runs)) {
        if (passo.tipo === 'pronto') { await muda(ORDERS, p.id, { status: 'completed', completed_at: iso(), next_run_at: null }); break }
        if (passo.tipo === 'parar') { await parar(passo.motivo); break }
        if (passo.tipo === 'esperar') { await muda(ORDERS, p.id, { next_run_at: iso(d.agora() + DE_NOVO_MS) }); break }
        if (feitas >= MAX_POR_PASSADA || d.agora() > a.deadline) break
        feitas++
        // A gravação nasce no banco com a reserva dela, antes de qualquer gasto. Os limites (dono, episódio, tentativas, perdas, um vivo por vez) são conferidos lá.
        const nasce = await db.rpc('season_open_run_2612', { p_order: p.id, p_episode: passo.episodio }), x = (Array.isArray(nasce.data) ? nasce.data[0] : nasce.data) as Gravacao | null
        if (nasce.error || !x?.id || !x.generation_id) {
          const m = nasce.error?.message ?? 'empty', limite = /season_(attempts|losses)_exhausted/.exec(m)?.[0]
          if (limite) await parar(limite); else if (!/season_episode_busy/.test(m)) console.error('[temporada] open:', p.id, m)
          break
        }
        const id = x.id, gera = x.generation_id
        if (!a.sessions.has(p.user_id)) a.sessions.set(p.user_id, await d.mintUserSession(p.user_id))
        const session = a.sessions.get(p.user_id) ?? null
        if (!session) { await falhou(x, 'session_unavailable'); break }
        const contados = runs.filter(z => z.episode < passo.episodio && z.script && (z.status === 'delivered' || VIVAS.includes(z.status))).sort((m, n) => m.episode - n.episode).map(z => falaDoRoteiro(z.script!)), ideia = pedidoDoEpisodio(lido.temporada, lido.escolhas, passo.episodio, contados)
        let roteiro = passo.roteiro
        if (!roteiro) {
          const s = await d.callAsUser<{ script?: string; error?: string }>({ baseUrl: a.baseUrl, session, path: '/api/generate-script', method: 'POST', timeoutMs: 58_000, body: { topic: ideia, language: p.language, targetSeconds: SEGUNDOS_DO_EPISODIO, engine: 'cinematic_ai', forceAuthoring: true } })
          roteiro = (s.body?.script ?? '').trim()
          if (!s.ok || !roteiro) { await falhou(x, `script_${s.status}: ${s.body?.error ?? s.errorText ?? 'empty'}`); break }
        }
        // A rota só aceita o roteiro que está gravado aqui: sem gravar, não manda.
        x.script = roteiro
        if (!await muda(RUNS, id, { script: roteiro })) { await falhou(x, 'script_not_saved'); break }
        const f = await d.callAsUser<RespostaDoFilme>({ baseUrl: a.baseUrl, session, path: '/api/generate-video-cinematic', method: 'POST', headers: cabecalhoDaCasa2912(p.user_id, gera), timeoutMs: Math.max(15_000, Math.min(170_000, a.deadline - d.agora() - 5_000)), body: corpoDoFilme({ pedido: p.id, geracao: gera, roteiro, lingua: p.language, escolhas: lido.escolhas, ideia }) })
        const conta = { order_id: p.id, run_id: id, episode: passo.episodio, attempt: x.attempt, http: f.status, with_face: Boolean(p.face_video_id) }
        if (f.ok || (f.body?.charged === true && f.body.refunded !== true)) { r.gravando++; await mudaDe(x, { status: 'dispatched', dispatched_at: iso(), error: f.ok ? null : `http_${f.status}_charged` }); await ev('season_run_dispatched', p.user_id, gera, conta) }
        else if (f.status === 0) { r.gravando++; await ev('season_run_dispatched', p.user_id, gera, { ...conta, unconfirmed: true }) } // sem resposta: pode estar vivo; a próxima passada lê o débito
        else if (serieRespostaEstacionada(f.status, f.body)) { r.guardadas++; await mudaDe(x, { status: 'parked', dispatched_at: iso(), parked_at: iso(), error: 'parked' }); await ev('season_run_parked', p.user_id, gera, { ...conta, reason: f.body?.reason ?? null }) }
        else {
          // A recusa não prova que nada foi cobrado: só o débito prova.
          const debito = await debitoDe(p.user_id, gera)
          if (debito === 'none' || debito === 'refunded') { await falhou(x, `dispatch_${f.status}: ${f.body?.reason ?? f.body?.error ?? f.errorText ?? ''}`); break }
          r.gravando++; await mudaDe(x, debito === 'live' ? { status: 'dispatched', dispatched_at: iso(), error: `http_${f.status}_debit_live` } : { error: `http_${f.status}_debit_unknown` })
          await ev('season_run_dispatched', p.user_id, gera, { ...conta, debit: debito })
        }
        runs.push({ ...x, script: roteiro, status: 'dispatched' })
        await muda(ORDERS, p.id, { next_run_at: iso() })
      }
    }
    return r
  } catch (e) { console.error('[temporada] pass:', e instanceof Error ? e.message : String(e)); return r }
}
