// KINEO-ADMIN-NOVO-2312 — as leituras da tela /admin, uma por bloco. Só leitura; contas da casa fora de tudo.
// Dinheiro e assinante saem da régua única (_shared/mrr). Toda lista passa por readAll, que não corta em mil linhas.
import type { SupabaseClient } from '@supabase/supabase-js'
import { isPayingPlan, MRR_PAID_EVENT_NAMES, normalizePlan, paidMonthlyUsdByUser, subscriberMrr, type PaidAmountEvent } from '@/app/api/admin/_shared/mrr'
import { SALE_EVENT_NAMES, salesFromEvents, type SaleEvent } from '@/app/api/admin/_shared/sales'
import { BRL_PER_USD_HOUSE } from '@/lib/settlementCurrency'
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'
import { INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS, isInternalEmail } from '@/lib/internalAccounts'
import { readAll } from '@/lib/supabase/readAll'
import { emLotes } from '../emLotes'
import { firstHumanLandings, firstPaidSubscriptions, type Landing } from '../fluxoPaisComprador'
import { janelasPorDia } from '../fluxoPaisLeitura'
import { pedeAoBanco } from '../ligacoesNoBanco'
import { createLiveCache } from '../liveCache'
import {
  caminhoDaCompra, DIA_MS, diaADia, inicioDaJanela, lerMudancas, limitesDasSemanas, quemChegou, semanasDeCrescimento, semanasGerais, ultimasContas, vendasRecentes, visitasDeQuemCompra, visitaTemPais,
  type Caminho, type Chegada, type Conta, type Dia, type Dinheiro, type Evento, type Filme, type MudancaLida, type Nota, type Pagamento, type Pouso, type SemanaGeral, type Visitas,
} from './contas'
import { MUDANCAS } from './mudancas'

const route = '/api/admin/painel'
const iso = (quando: number) => new Date(quando).toISOString()
const emCem = <T,>(lista: T[]) => Array.from({ length: Math.ceil(lista.length / 100) }, (_, i) => lista.slice(i * 100, i * 100 + 100))
const OFERTA_OU_PAGAMENTO = 'name.eq.pricing_view,name.eq.checkout_started,name.like.*offer*viewed,name.like.*offer*shown'

// Três leituras servem a mais de um bloco. Ficam 45 s na memória; leitura que falha não fica.
const casaCache = createLiveCache<Set<string>>(45_000)
const contasCache = createLiveCache<Conta[]>(45_000)
const pagosCache = createLiveCache<PaidAmountEvent[]>(45_000)
// Semana completa quase não muda: o quadro fica 5 minutos na memória, e as visitas de cada semana, enquanto o servidor durar.
const semanasCache = createLiveCache<SemanaGeral[]>(300_000)
const visitasDaSemana = new Map<number, number>()

function lerCasa(db: SupabaseClient): Promise<Set<string>> {
  const filtro = [...INTERNAL_EXACT_EMAILS, ...INTERNAL_LIKE_PATTERNS].map(p => 'email.ilike.' + p).join(',')
  return casaCache.get(async () => {
    const { data } = await readAll<{ id: string; email: string | null }>(() => db.from('profiles').select('id,email').or(filtro), { route, table: 'profiles' })
    return new Set((data ?? []).filter(p => isInternalEmail(p.email)).map(p => p.id))
  })
}

/** Contas de clientes criadas nos últimos 90 dias, sem o e-mail. Um mês além das 8 semanas: quem abriu o pagamento na mais antiga pode ter criado a conta antes dela. */
const desdeQuando = (agora: number) => inicioDaJanela(agora, 30, 2)
function lerContas(db: SupabaseClient, agora: number): Promise<Conta[]> {
  return contasCache.get(async () => {
    const { data } = await readAll<Conta & { email: string | null }>(() => db.from('profiles')
      .select('id,email,created_at,signup_country,signup_utm_source,utm_source,signup_referrer').gte('created_at', iso(desdeQuando(agora))), { route, table: 'profiles' })
    return (data ?? []).filter(p => p.email && !isInternalEmail(p.email)).map(({ email: _email, ...conta }) => conta)
  })
}

function lerPagos(db: SupabaseClient): Promise<PaidAmountEvent[]> {
  return pagosCache.get(async () => (await readAll<PaidAmountEvent>(() => db.from('events')
    .select('id,user_id,name,created_at,metadata').in('name', [...MRR_PAID_EVENT_NAMES]), { route, table: 'events' })).data ?? [])
}

/** A primeira assinatura paga de cada cliente: é isso que a tela chama de venda nova. */
async function vendasNovas(db: SupabaseClient): Promise<Pagamento[]> {
  const [pagos, casa] = await Promise.all([lerPagos(db), lerCasa(db)])
  return firstPaidSubscriptions(pagos.flatMap(e => e.user_id && e.created_at && !casa.has(e.user_id)
    ? [{ user_id: e.user_id, name: e.name, created_at: e.created_at, metadata: (e.metadata ?? null) as Record<string, unknown> | null }] : []))
    .map(e => ({ user_id: e.user_id, created_at: e.created_at }))
}

async function filmesProntos(db: SupabaseClient, ids: string[]): Promise<Filme[]> {
  const partes = await emLotes(emCem(ids), 3, lote => readAll<{ user_id: string; created_at: string; video_url: string | null }>(() => db.from('videos')
    .select('id,user_id,created_at,video_url').in('user_id', lote).eq('status', 'completed'), { route, table: 'videos' }))
  return partes.flatMap(p => (p.data ?? []).map(v => ({ user_id: v.user_id, created_at: v.created_at, url: v.video_url })))
}

async function ofertasEPagamentos(db: SupabaseClient, ids: string[], desde: number): Promise<Evento[]> {
  const partes = await emLotes(emCem(ids), 3, lote => readAll<Evento>(() => db.from('events')
    .select('name,user_id,created_at,ua_class:metadata->>ua_class,prefetch:metadata->>prefetch').in('user_id', lote).or(OFERTA_OU_PAGAMENTO).gte('created_at', iso(desde)), { route, table: 'events' }))
  return partes.flatMap(p => p.data ?? [])
}

async function pagamentosAbertos(db: SupabaseClient, desde: number): Promise<Evento[]> {
  const [casa, { data }] = await Promise.all([lerCasa(db), readAll<Evento>(() => db.from('events')
    .select('name,user_id,created_at,ua_class:metadata->>ua_class,prefetch:metadata->>prefetch').eq('name', 'checkout_started').gte('created_at', iso(desde)), { route, table: 'events' })])
  return (data ?? []).filter(e => e.user_id && !casa.has(e.user_id))
}

async function notasDosFilmes(db: SupabaseClient, desde: number): Promise<Nota[]> {
  const { data } = await readAll<Nota>(() => db.from('film_review_notes').select('link,quando,nota').eq('produto', 'filme').neq('fonte', 'auto')
    .not('nota', 'is', null).gte('quando', iso(desde)), { route, table: 'film_review_notes', key: 'link' })
  return data ?? []
}

export async function lerDinheiro(db: SupabaseClient, agora = Date.now()): Promise<Dinheiro> {
  const [{ data: perfis }, cortesias, pagos, vendas] = await Promise.all([
    readAll<{ id: string; email: string | null; plan: string | null; plan_expires_at: string | null }>(() => db.from('profiles')
      .select('id,email,plan,plan_expires_at').not('plan', 'is', null).neq('plan', 'free'), { route, table: 'profiles' }),
    loadActiveCourtesyGrants(db, route), lerPagos(db), vendasNovas(db),
  ])
  const pagoPor = paidMonthlyUsdByUser(pagos)
  // Mesma regra de assinante do painel completo (computeCeoData): paga agora, não é piloto e não venceu.
  const assinantes = maskCourtesyPlans(perfis ?? [], cortesias).filter(p => !isInternalEmail(p.email) && isPayingPlan(p.plan) &&
    !normalizePlan(p.plan).endsWith('_pilot') && (!p.plan_expires_at || Date.parse(p.plan_expires_at) > agora))
  const mensal = assinantes.reduce((total, p) => total + subscriberMrr(p.plan, pagoPor.get(p.id)).usd, 0)
  return { mensal: Math.round(mensal * 100) / 100, assinantes: assinantes.length, ...vendasRecentes(agora, vendas) }
}

export async function lerCaminho(db: SupabaseClient, agora = Date.now()): Promise<Caminho> {
  const contas = ultimasContas(await lerContas(db, agora), Infinity), ids = contas.map(c => c.id)
  const [filmes, eventos, pagos] = await Promise.all([filmesProntos(db, ids), ofertasEPagamentos(db, ids, desdeQuando(agora)), vendasNovas(db)])
  return { ...caminhoDaCompra(agora, contas, filmes, eventos, pagos), semanas: semanasDeCrescimento(agora, contas, filmes, eventos, pagos) }
}

/** Todas as contas de clientes desde o começo. Só a contagem: nenhuma linha é lida. Sem leitura, a tela mostra um traço. */
async function contasNoTotal(db: SupabaseClient): Promise<number | null> {
  const [{ count, error }, casa] = await Promise.all([db.from('profiles').select('id', { count: 'exact', head: true }).not('email', 'is', null), lerCasa(db)])
  return error || typeof count !== 'number' ? null : Math.max(0, count - casa.size)
}

export async function lerDias(db: SupabaseClient, agora = Date.now()): Promise<{ dias: Dia[]; contasNoTotal?: number | null }> {
  const inicio = inicioDaJanela(agora, 30)
  const [contas, casa, filmes, notas, eventos, pagos, total] = await Promise.all([
    lerContas(db, agora), lerCasa(db),
    readAll<Filme>(() => db.from('videos').select('id,user_id,created_at').eq('status', 'completed').gte('created_at', iso(inicio)), { route, table: 'videos' }),
    notasDosFilmes(db, inicio), pagamentosAbertos(db, inicio), vendasNovas(db), contasNoTotal(db).catch(() => null),
  ])
  return { dias: diaADia(agora, contas, (filmes.data ?? []).filter(f => f.user_id && !casa.has(f.user_id)), notas, eventos, pagos), contasNoTotal: total }
}

/** Sessões em que uma conta da casa apareceu: não contam como visita. */
async function sessoesDaCasa(db: SupabaseClient, de: string, ate: string): Promise<Set<string>> {
  const contas = [...await lerCasa(db)]
  if (!contas.length) return new Set()
  const prontas = await pedeAoBanco(db, 'admin_sessoes_de_contas', { p_contas: contas, p_de: de, p_ate: ate }, (d): d is string[] => Array.isArray(d))
  if (prontas) return new Set(prontas)
  const partes = await emLotes(emCem(contas), 2, lote => readAll<{ session_id: string }>(() => db.from('events').select('session_id').in('user_id', lote)
    .not('session_id', 'is', null).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }))
  return new Set(partes.flatMap(p => (p.data ?? []).map(e => e.session_id)))
}

async function visitasEntre(db: SupabaseClient, inicio: number, fim: number): Promise<Visitas> {
  const de = iso(inicio), ate = iso(fim)
  const colunas = 'session_id,user_id,created_at,path,country:metadata->>country,is_bot:metadata->>is_bot,source:metadata->>source,referrer_host:metadata->>referrer_host,utm_source:metadata->>utm_source,surface:metadata->>surface'
  const [casa, partes] = await Promise.all([sessoesDaCasa(db, de, ate), emLotes(janelasPorDia(de, ate), 4, dia => readAll<Landing & Pouso>(() => {
    const q = db.from('events').select(colunas).eq('name', 'landing_session_started').eq('metadata->>is_bot', 'false').gte('created_at', dia.start)
    return dia.last ? q.lte('created_at', dia.end) : q.lt('created_at', dia.end)
  }, { route, table: 'events' }))])
  return visitasDeQuemCompra([...firstHumanLandings(fim, partes.flatMap(p => p.data ?? []), casa).values()])
}

export const lerVisitas = (db: SupabaseClient, agora = Date.now()): Promise<Visitas> => visitasEntre(db, inicioDaJanela(agora, 7), agora)

/** Visitas de cada semana. Uma semana que não vem fica sem número e se tenta de novo na próxima leitura. */
async function visitasPorSemana(db: SupabaseClient, agora: number): Promise<(number | null)[]> {
  const semanas = limitesDasSemanas(agora)
  for (const de of visitasDaSemana.keys()) if (!semanas.some(s => s.de === de)) visitasDaSemana.delete(de)
  // Da mais nova para a mais antiga: se o tempo acabar, as que importam já vieram.
  await emLotes([...semanas].reverse().filter(s => visitaTemPais(s.de) && !visitasDaSemana.has(s.de)), 2, async ({ de, ate }) => {
    try { visitasDaSemana.set(de, (await visitasEntre(db, de, ate - 1)).total) } catch { /* fica sem número */ }
  })
  return semanas.map(s => visitasDaSemana.get(s.de) ?? null)
}

/** Todo dinheiro confirmado, uma vez por cobrança, pela régua única de vendas. Contas da casa fora. */
async function cobrancas(db: SupabaseClient, desde: number): Promise<{ at: string; usd: number }[]> {
  const [casa, { data }] = await Promise.all([lerCasa(db), readAll<SaleEvent>(() => db.from('events')
    .select('id,user_id,name,created_at,metadata').in('name', [...SALE_EVENT_NAMES]).gte('created_at', iso(desde)), { route, table: 'events' })])
  return salesFromEvents(data ?? [], { brlPerUsd: BRL_PER_USD_HOUSE, excluded: id => casa.has(id) })
}

export async function lerSemanas(db: SupabaseClient, agora = Date.now()): Promise<{ gerais: SemanaGeral[] }> {
  const gerais = await semanasCache.get(async () => {
    const inicio = limitesDasSemanas(agora)[0].de
    const [contas, casa, filmes, notas, dinheiro, visitas] = await Promise.all([
      lerContas(db, agora), lerCasa(db),
      readAll<Filme>(() => db.from('videos').select('id,user_id,created_at').eq('status', 'completed').gte('created_at', iso(inicio)), { route, table: 'videos' }),
      notasDosFilmes(db, inicio), cobrancas(db, inicio), visitasPorSemana(db, agora),
    ])
    return semanasGerais(agora, contas, (filmes.data ?? []).filter(f => f.user_id && !casa.has(f.user_id)), notas, dinheiro, visitas)
  })
  return { gerais }
}

export async function lerPessoas(db: SupabaseClient, agora = Date.now(), quantas = 7): Promise<{ pessoas: Chegada[] }> {
  const contas = ultimasContas(await lerContas(db, agora), quantas), ids = contas.map(c => c.id)
  const [filmes, eventos, pagos] = await Promise.all([filmesProntos(db, ids), ofertasEPagamentos(db, ids, inicioDaJanela(agora, 30, 1)), vendasNovas(db)])
  const links = filmes.flatMap(f => (f.url ? [f.url] : []))
  const notas = (await emLotes(emCem(links), 1, lote => readAll<Pick<Nota, 'link' | 'nota'>>(() => db.from('film_review_notes').select('link,nota')
    .in('link', lote).eq('produto', 'filme').neq('fonte', 'auto').not('nota', 'is', null), { route, table: 'film_review_notes', key: 'link' }))).flatMap(p => p.data ?? [])
  return { pessoas: quemChegou(contas, filmes, eventos, pagos, notas) }
}

export async function lerOQueMudou(db: SupabaseClient, agora = Date.now()): Promise<{ mudancas: MudancaLida[] }> {
  if (!MUDANCAS.length) return { mudancas: [] }
  const desde = Math.min(...MUDANCAS.map(m => Date.parse(m.em))) - 7 * DIA_MS
  const [notas, eventos, pagos] = await Promise.all([notasDosFilmes(db, desde), pagamentosAbertos(db, desde), vendasNovas(db)])
  return { mudancas: lerMudancas(agora, MUDANCAS, notas, eventos, pagos) }
}

export type Blocos = {
  dinheiro: Dinheiro; caminho: Caminho; dias: { dias: Dia[]; contasNoTotal?: number | null }; visitas: Visitas; pessoas: { pessoas: Chegada[] }; mudancas: { mudancas: MudancaLida[] }
  semanas: { gerais: SemanaGeral[] }
}
export type NomeDoBloco = keyof Blocos
export const LEITORES: { [B in NomeDoBloco]: (db: SupabaseClient) => Promise<Blocos[B]> } = {
  dinheiro: db => lerDinheiro(db), caminho: db => lerCaminho(db), dias: db => lerDias(db),
  visitas: db => lerVisitas(db), pessoas: db => lerPessoas(db), mudancas: db => lerOQueMudou(db),
  semanas: db => lerSemanas(db),
}
