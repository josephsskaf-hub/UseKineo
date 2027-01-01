import type { SupabaseClient } from '@supabase/supabase-js'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_UUID, FILM_COMPLETE_VERSION } from '@/lib/growth/filmComplete'
import { isInternalEmail } from '@/lib/internalAccounts'
import { readAll } from '@/lib/supabase/readAll'
import { emLotes } from '../emLotes'

const TELA = ['film15_full_offer_clicked', 'film15_door_viewed', 'film15_door_pay_clicked', 'film15_door_closed']
const route = '/api/admin/painel/porta'
type Evento = { name: string; user_id: string | null; created_at: string; metadata: Record<string, unknown> | null }
type Perfil = { id: string; email: string | null }

/** A pessoa conta uma vez em cada etapa. O clique e a abertura podem chegar
 * em ordem inversa. Ver planos também leva ao caixa sem o botão de pagar. */
export function contarPorta(tela: Evento[], caixa: Evento[], perfis: Perfil[]) {
  const externas = new Map<string, string>()
  for (const p of perfis) {
    const email = p.email?.trim().toLowerCase()
    if (email && !isInternalEmail(email) && !email.endsWith('@usekineo.com')) externas.set(p.id, email)
  }
  const cliques = new Set<string>(), portas = new Set<string>(), pagar = new Set<string>(), pagaram = new Set<string>()
  const comFotos = new Set<string>(), voltaram = new Set<string>(), fecharam = new Set<string>()
  const primeiraPorta = new Map<string, number>()
  for (const { name, user_id: pessoa, metadata: m, created_at } of tela) {
    const email = pessoa && externas.get(pessoa)
    if (!email || m?.surface === 'second_film' || m?.door !== true || m.is_bot !== false ||
        typeof m.source_video_id !== 'string' || !FILM_COMPLETE_UUID.test(m.source_video_id)) continue
    if (name === 'film15_full_offer_clicked') cliques.add(email)
    if (name === 'film15_door_pay_clicked') pagar.add(email)
    if (name === 'film15_door_closed') fecharam.add(email)
    if (name !== 'film15_door_viewed') continue
    portas.add(email)
    if (m.photos_ready === true) comFotos.add(email)
    if (m.after_checkout === true) voltaram.add(email)
    const chave = pessoa + '/' + m.source_video_id
    primeiraPorta.set(chave, Math.min(primeiraPorta.get(chave) ?? Infinity, Date.parse(created_at)))
  }

  // O navegador não grava nenhum dos dois fatos abaixo. Exigir a sessão do
  // pedido visto evita atribuir outra compra da mesma pessoa a esta porta.
  const sessoes = new Map<string, number>()
  const recibos = new Map<string, { email: string; em: number }>()
  for (const { user_id: pessoa, name, metadata: m, created_at } of caixa) {
    const email = pessoa && externas.get(pessoa)
    if (!email || m?.surface === 'second_film' || m?.intent_campaign !== FILM_COMPLETE_CAMPAIGN ||
        m.film_complete_version !== FILM_COMPLETE_VERSION || typeof m.film_complete_id !== 'string' ||
        !FILM_COMPLETE_UUID.test(m.film_complete_id) || typeof m.film_complete_source_video_id !== 'string' ||
        typeof m.stripe_session_id !== 'string' || !/^cs_live_[A-Za-z0-9]+$/.test(m.stripe_session_id)) continue
    const chave = pessoa + '/' + m.film_complete_source_video_id
    const sessao = chave + '/' + m.film_complete_id + '/' + m.stripe_session_id
    const em = Date.parse(created_at)
    if (name === 'checkout_started' && m.film_door_2912 === true &&
        em >= (primeiraPorta.get(chave) ?? Infinity)) sessoes.set(sessao, em)
    if (name === 'payment_success' && m.source === 'stripe_webhook' && m.stripe_livemode === true &&
        m.stripe_payment_status === 'paid' && m.checkout_mode === 'subscription' &&
        typeof m.amount_total === 'number' && Number.isSafeInteger(m.amount_total) && m.amount_total > 0 &&
        !m.card_trial && !m.intro) recibos.set(sessao, { email, em })
  }
  for (const [sessao, recibo] of recibos) {
    if (recibo.em >= (sessoes.get(sessao) ?? Infinity)) pagaram.add(recibo.email)
  }
  return { cliques: cliques.size, portas: portas.size, pagar: pagar.size, pagaram: pagaram.size,
    comFotos: comFotos.size, voltaram: voltaram.size, fecharam: fecharam.size }
}

export async function lerPorta(db: SupabaseClient, agora = Date.now()) {
  const de = new Date(agora - 45 * 86_400_000).toISOString(), ate = new Date(agora).toISOString()
  const eventos = () => db.from('events').select('id,name,user_id,created_at,metadata')
    .gte('created_at', de).lte('created_at', ate)
  const { data: tela } = await readAll<Evento>(() => eventos().in('name', TELA).eq('metadata->>door', 'true'), { route, table: 'events' })
  const ids = [...new Set((tela ?? []).flatMap(e => e.user_id ? [e.user_id] : []))]
  const lotes = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100))
  const perfis = (await emLotes(lotes, 3, lote => readAll<Perfil>(() => db.from('profiles').select('id,email')
    .in('id', lote), { route, table: 'profiles' }))).flatMap(p => p.data ?? [])
  const caixa = ids.length ? (await readAll<Evento>(() => eventos().in('name', ['checkout_started', 'payment_success'])
    .eq('metadata->>intent_campaign', FILM_COMPLETE_CAMPAIGN), { route, table: 'events' })).data ?? [] : []
  return { de, ate, ...contarPorta(tela ?? [], caixa, perfis) }
}
