// TEMPORADA-2612 — o que as portas podem dizer a esta pessoa. Só leitura. A história é a mesma da caixa de Film (o próximo episódio já escrito do último filme); o personagem só vem
// se o filme dela puder ser o piloto. Quem já comprou uma temporada não vê oferta.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ProximoNaCaixa } from '@/lib/create/proximoNaCaixa2612'
import { precoDaTemporada2612 } from './compra'
import { filmePiloto2612 } from './filmeDela'
import { ORDERS } from './pedido'
import { EPISODIOS_NA_PORTA, type Oferta } from './portas'
import { IDEIA_MAX, VISUAIS } from './regras'

/** Até o fim de uma frase: a ideia não chega cortada no meio. */
const inteira = (t: string): string => { const x = t.replace(/\s+/g, ' ').trim(); if (x.length <= IDEIA_MAX) return x; const c = x.slice(0, IDEIA_MAX), i = Math.max(...['. ', '! ', '? ', '… ', '。'].map(p => c.lastIndexOf(p))); return i > IDEIA_MAX / 2 ? c.slice(0, i + 1) : c.slice(0, c.lastIndexOf(' ')) }
export async function ofertaDaPessoa(servico: SupabaseClient, conta: string, proximo: ProximoNaCaixa | null): Promise<Oferta | null> {
  const preco = precoDaTemporada2612(EPISODIOS_NA_PORTA)
  if (!preco) return null
  const ja = await servico.from(ORDERS).select('id').eq('user_id', conta).not('stripe_session_id', 'is', null).neq('status', 'cancelled').limit(1)
  if (ja.error || (ja.data ?? []).length) return null
  if (!proximo) return { episodios: EPISODIOS_NA_PORTA, preco, historia: null }
  const f = await filmePiloto2612(servico, conta, proximo.filme.id), visual = f?.visual ?? VISUAIS.find(v => v === proximo.ajustes.look)
  return { episodios: EPISODIOS_NA_PORTA, preco, historia: { ideia: inteira(proximo.texto), ...(proximo.ajustes.language ? { lingua: proximo.ajustes.language } : {}), ...(visual ? { visual } : {}), filme: f ? proximo.filme.id : null, mesmo: f?.foto === true } }
}
