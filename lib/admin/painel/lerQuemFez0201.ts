import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { emLotes } from '../emLotes'
import { DIA_MS } from './contas'
import { quemFez, SINAIS_FILME, type FilmeEntregue, type SinalFilme } from './quemFez0201'

const MAX_FILMES = 600
const MAX_IDAS = 14
const PRAZO = 8_000
const route = '/api/admin/painel/quemfez'
type Video = Pick<FilmeEntregue, 'id' | 'user_id' | 'created_at' | 'title' | 'render_id' | 'engine_used' | 'duration' | 'thumbnail_url'> & {
  video_url: string | null; final_video_url: string | null
}
type Perfil = Pick<FilmeEntregue, 'email' | 'plan' | 'has_paid' | 'video_credits'> & {
  id: string; signup_country: string | null; last_country: string | null
}
type Nota = { link: string; nota: number | null }
const iso = (t: number) => new Date(t).toISOString()
const link = (v: Video) => v.final_video_url || v.video_url
const falha = () => new Error('Filmes sem leitura agora')

// Manter os booleanos dos recibos como JSON. O pedido e o restante de metadata não entram na leitura.
const colunas = `name,user_id,session_id,created_at,
  video_id:metadata->>video_id,source_video_id:metadata->>source_video_id,render_id:metadata->>render_id,
  attempt_id:metadata->>attempt_id,kind:metadata->>kind,surface:metadata->>surface,
  is_bot:metadata->is_bot,ua_class:metadata->>ua_class,prefetch:metadata->prefetch,source:metadata->>source,
  stripe_subscription_id:metadata->>stripe_subscription_id,stripe_livemode:metadata->stripe_livemode,
  trial_conversion:metadata->trial_conversion,stripe_invoice_id:metadata->>stripe_invoice_id,amount_paid:metadata->amount_paid,
  checkout_mode:metadata->>checkout_mode,stripe_payment_status:metadata->>stripe_payment_status,card_trial:metadata->card_trial,
  stripe_session_id:metadata->>stripe_session_id,amount_total:metadata->amount_total,environment:metadata->>environment,
  renewal:metadata->renewal,apple_transaction_id:metadata->>apple_transaction_id,pack:metadata->pack,billing_reason:metadata->>billing_reason`
type Linha = Omit<SinalFilme, 'metadata'> & Record<string, unknown>

function lotes(valores: string[], tamanho: number) {
  const lista = [...new Set(valores)]
  return Array.from({ length: Math.ceil(lista.length / tamanho) }, (_, i) => lista.slice(i * tamanho, (i + 1) * tamanho))
}

export async function lerQuemFez(db: SupabaseClient, agora = Date.now()) {
  const controle = new AbortController(), { signal } = controle
  const fim = Date.now() + PRAZO
  let idas = 0
  // readAll chama esta função de novo a cada página. O teto é compartilhado pelas leituras paralelas.
  function tabela(nome: string) {
    if (signal.aborted || Date.now() >= fim || ++idas > MAX_IDAS) throw falha()
    return db.from(nome)
  }

  async function ler() {
    const { data: filmes, error } = await tabela('videos')
      .select('id,user_id,created_at,title,render_id,engine_used,duration,thumbnail_url,video_url,final_video_url')
      .eq('status', 'completed').not('user_id', 'is', null)
      .gte('created_at', iso(agora - 14 * DIA_MS)).lte('created_at', iso(agora))
      .order('created_at', { ascending: false }).limit(MAX_FILMES + 1).retry(false).abortSignal(signal)
    if (error || !filmes || filmes.length > MAX_FILMES) throw falha()
    if (!filmes.length) return quemFez([], [], agora)

    const ids = lotes(filmes.map(f => f.user_id), 150)
    const videos = lotes(filmes.map(f => f.id), 150)
    // Só a semana exibida nos cartões precisa das notas.
    const links = lotes(filmes.flatMap(f => {
      const url = link(f)
      return url && Date.parse(f.created_at) >= agora - 7 * DIA_MS ? [url] : []
    }), 60)
    if (idas + 2 * ids.length + videos.length + links.length > MAX_IDAS) throw falha()
    const desde = iso(Math.min(...filmes.map(f => Date.parse(f.created_at))) - DIA_MS)
    const ate = iso(agora)
    const [perfis, notas, eventos, emails] = await Promise.all([
      emLotes(ids, 2, lote => readAll<Perfil>(() => tabela('profiles')
        .select('id,email,plan,has_paid,video_credits,signup_country,last_country').in('id', lote)
        .retry(false).abortSignal(signal), { route, table: 'profiles' })),
      emLotes(links, 2, lote => readAll<Nota>(() => tabela('film_review_notes')
        .select('link,nota').in('link', lote).eq('produto', 'filme').eq('fonte', 'gemini').not('nota', 'is', null)
        .retry(false).abortSignal(signal), { route, table: 'film_review_notes', key: 'link' })),
      emLotes(ids, 2, lote => readAll<Linha>(() => tabela('events')
        .select(colunas).in('name', SINAIS_FILME).in('user_id', lote)
        .gte('created_at', desde).lte('created_at', ate).order('created_at')
        .retry(false).abortSignal(signal), { route, table: 'events' })),
      // O player do e-mail grava sem login, com o id do vídeo no lugar da sessão.
      emLotes(videos, 1, lote => readAll<Linha>(() => tabela('events')
        .select('name,user_id,session_id,created_at,video_id:metadata->>video_id')
        .eq('name', 'video_ready_email_watched').is('user_id', null).in('session_id', lote)
        .gte('created_at', desde).lte('created_at', ate).order('created_at')
        .retry(false).abortSignal(signal), { route, table: 'events' })),
    ])

    const perfil = new Map(perfis.flatMap(p => p.data ?? []).map(p => [p.id, p]))
    if (!perfil.size) throw falha()
    const nota = new Map(notas.flatMap(n => n.data ?? []).map(n => [n.link, n.nota]))
    const sinais = [...eventos, ...emails].flatMap(p => p.data ?? [])
      .map(({ name, user_id, session_id, created_at, ...metadata }) => ({ name, user_id, session_id, created_at, metadata }))
    return quemFez(filmes.flatMap(f => {
      const p = perfil.get(f.user_id)
      return p ? [{ ...p, ...f, pais: p.last_country || p.signup_country, nota: nota.get(link(f) ?? '') ?? null }] : []
    }), sinais, agora)
  }

  let prazo: ReturnType<typeof setTimeout> | undefined
  const limite = new Promise<never>((_, rejeitar) => {
    prazo = setTimeout(() => { controle.abort(); rejeitar(falha()) }, PRAZO)
  })
  try {
    const dados = await Promise.race([ler(), limite])
    if (Date.now() >= fim) throw falha()
    return dados
  } catch {
    throw falha()
  } finally {
    clearTimeout(prazo)
    controle.abort()
  }
}
