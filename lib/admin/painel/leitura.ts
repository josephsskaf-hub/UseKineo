// KINEO-ADMIN-NOVO-2312 — as leituras da tela /admin, uma por bloco. Só leitura; contas da casa fora de tudo.
// Dinheiro e assinante saem da régua única (_shared/mrr). Toda lista passa por readAll, que não corta em mil linhas.
import { ehTelaAntiga, type TelaAntiga } from '@/lib/telasAntigas2912'
import { detalhesDasTelas } from './telasAntigas2912'
import { ENTRADAS, rede, visitasDeGente } from './visitaDeGente0101'
import { lerPorta } from './porta2912'
import { lerQuemFez } from './lerQuemFez0201'
import { paisQueCompra } from './paisQueCompra'
import { temporadasParadas, type TemporadaParada } from '@/lib/temporada2612/atencao'
import type { SupabaseClient } from '@supabase/supabase-js'
import { dinheiro, nomeDoPlano } from '../pessoaTelaRegras'
import { isPayingPlan, MRR_PAID_EVENT_NAMES, normalizePlan, paidMonthlyUsdByUser, subscriberMrr, type PaidAmountEvent } from '@/app/api/admin/_shared/mrr'
import { SALE_EVENT_NAMES, salesFromEvents, type SaleEvent } from '@/app/api/admin/_shared/sales'
import { BRL_PER_USD_HOUSE } from '@/lib/settlementCurrency'
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'
import { acquisitionSource } from '@/lib/acquisitionSource'
import { engineLabelFor } from '@/lib/engineLabel'
import { INTERNAL_EXACT_EMAILS, INTERNAL_LIKE_PATTERNS, isInternalEmail } from '@/lib/internalAccounts'
import { readAll } from '@/lib/supabase/readAll'
import { contaDeTeste } from '@/lib/payments/apple/contaDeTeste'
import { emLotes } from '../emLotes'
import { firstPaidSubscriptions } from '../fluxoPaisComprador'
import { janelasPorDia } from '../fluxoPaisLeitura'
import { pedeAoBanco } from '../ligacoesNoBanco'
import { finishedRenders, jobColumns, jobNames, running, type Job } from '../livePeople'
import { createLiveCache } from '../liveCache'
import {
  diasHa7Dias, funilHa7Dias,
  caminhoDaCompra, caminhoDas24h, COMECOU_FILME, nomeDaPessoa, DIA_MS, DIAS_DOS_MOTORES, PEDIU_FILME, diaADia, diaDe, forcaDosSinais, inicioDaJanela, inicioDoDia, lerMudancas, limitesDasSemanas, notasDas24h, origensDasContas, quemChegou, resumoDosMotores, semanasDeCrescimento, semanasGerais, ultimasContas, comCartaoRecusado, vendasRecentes, visitasPorOrigem, visitaTemPais,
  type Caminho, type Chegada, type Conta, type Dia, type Dinheiro, type Evento, type Filme, type MudancaLida, type Nota, type Pagamento, type Pouso, type SemanaGeral, type TamanhoDoFilme, type Visitas,
} from './contas'
import { dinheiroHa7Dias, planoRecorrente, type AvisoDeSaldo } from './dinheiro'
import { MUDANCAS } from './mudancas'
import { montarAgora, RECENTE_MS, type Agora, type AvisoDePagamento, type FilmeAndando, type PerfilAgora, type Sinal } from './agora'
import { montarUltimas, ULTIMAS_MS, type PerfilDaUltima, type Ultimas, type UltimoFilme } from './ultimas'
import { contarDia, taxaDeCadastro, type PousoDoDia, type Publico } from './publico'
import { montarPrimeiros, SINAIS_DO_PRIMEIRO, type PrimeiroPago, type SinalDoCliente } from './primeiroPago'
import { JANELA_EM_VOO_MS } from '@/lib/renders/emVoo0912'
import { deSaida2512, SAIDA_DESFEITA_2512, SAIDA_MARCADA_2512, type AvisoDeSaida } from '@/lib/billing/saidaMarcada2512'
import { AVISOS_DE_DUAS_2612, COLUNAS_DE_DUAS_2612, comDuasAssinaturas2612 } from '@/lib/billing/duasAssinaturas2612'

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
const visitasDaSemana = new Map<number, Pick<Visitas, 'total' | 'semToque'>>()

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
    .map(e => ({ user_id: e.user_id, created_at: e.created_at, peloApp: e.metadata?.source === 'apple_webhook', valor: dinheiro(e.metadata?.amount_total, e.metadata?.currency) }))
}

async function filmesProntos(db: SupabaseClient, ids: string[]): Promise<Filme[]> {
  const partes = await emLotes(emCem(ids), 3, lote => readAll<{ id: string; user_id: string; created_at: string; video_url: string | null }>(() => db.from('videos')
    .select('id,user_id,created_at,video_url').in('user_id', lote).eq('status', 'completed'), { route, table: 'videos' }))
  return partes.flatMap(p => (p.data ?? []).map(v => ({ id: v.id, user_id: v.user_id, created_at: v.created_at, url: v.video_url })))
}

/** SEGUNDO-FILME-2512 — quem pediu filme, para saber quem tentou o segundo. Leitura à parte: se faltar, só essa linha fica sem número. */
async function pedidosDeFilme(db: SupabaseClient, ids: string[], desde: number): Promise<Evento[]> {
  const partes = await emLotes(emCem(ids), 3, lote => readAll<Evento>(() => db.from('events')
    .select('id,name,user_id,created_at').in('user_id', lote).in('name', [...PEDIU_FILME, COMECOU_FILME]).gte('created_at', iso(desde)), { route, table: 'events' }))
  return partes.flatMap(p => p.data ?? [])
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

// KINEO-ADMIN-NOTA-GEMINI-2612 — uma régua só: a média do painel é a do Gemini (desde 30/11); outra fonte não entra na conta
async function notasDosFilmes(db: SupabaseClient, desde: number): Promise<Nota[]> {
  const { data } = await readAll<Nota>(() => db.from('film_review_notes').select('link,quando,nota').eq('produto', 'filme').eq('fonte', 'gemini')
    .not('nota', 'is', null).gte('quando', iso(desde)), { route, table: 'film_review_notes', key: 'link' })
  return data ?? []
}

/** A nota de cada filme, pelo endereço dele. */
async function notasDosLinks(db: SupabaseClient, links: string[]): Promise<Pick<Nota, 'link' | 'nota'>[]> {
  return (await emLotes(emCem(links), 1, lote => readAll<Pick<Nota, 'link' | 'nota'>>(() => db.from('film_review_notes').select('link,nota')
    .in('link', lote).eq('produto', 'filme').eq('fonte', 'gemini').not('nota', 'is', null), { route, table: 'film_review_notes', key: 'link' }))).flatMap(p => p.data ?? [])
}

/** QUEM-E-2612 — o último filme de cada conta, com título, capa e nota. */
async function ultimosFilmes(db: SupabaseClient, filmes: Filme[]): Promise<Map<string, UltimoFilme>> {
  const ultimo = new Map<string, Filme>()
  for (const f of filmes) if (f.user_id && f.id && !(Date.parse(ultimo.get(f.user_id)?.created_at ?? '') > Date.parse(f.created_at))) ultimo.set(f.user_id, f)
  const lista = [...ultimo.values()]
  const [capas, notas] = await Promise.all([
    emLotes(emCem(lista.map(f => f.id!)), 2, lote => readAll<{ id: string; title: string | null; thumbnail_url: string | null; duration: number | null }>(() => db.from('videos')
      .select('id,title,thumbnail_url,duration').in('id', lote), { route, table: 'videos' })),
    notasDosLinks(db, lista.flatMap(f => (f.url ? [f.url] : []))).catch(() => []),
  ])
  const capaDe = new Map(capas.flatMap(p => p.data ?? []).map(v => [v.id, v])), notaDe = new Map(notas.map(x => [x.link, Number(x.nota)]))
  return new Map(lista.map(f => {
    const v = capaDe.get(f.id!)
    return [f.user_id!, { titulo: v?.title?.trim() || 'Sem título', em: Date.parse(f.created_at), segundos: v?.duration ?? null, nota: notaDe.get(f.url ?? '') ?? null, capa: v?.thumbnail_url ?? null }]
  }))
}

// QUEM-COMPROU-2812 — o nome de quem entrou pelo Google mora no cadastro de acesso; profiles.name quase sempre vem vazio. Só para as poucas pessoas da tela, e uma vez por servidor.
const nomesLidos = new Map<string, string | null>()
async function nomesDoCadastro(db: SupabaseClient, ids: readonly string[]): Promise<Map<string, string | null>> {
  const admin = (db as { auth?: { admin?: { getUserById?: (id: string) => Promise<{ data?: { user?: { user_metadata?: Record<string, unknown> } | null } | null; error?: unknown }> } } }).auth?.admin
  if (typeof admin?.getUserById === 'function') await emLotes(ids.filter(id => !nomesLidos.has(id)).slice(0, 12), 6, async id => {
    try { const { data, error } = await admin.getUserById!(id); if (!error && data?.user) nomesLidos.set(id, nomeDaPessoa(data.user.user_metadata?.full_name) ?? nomeDaPessoa(data.user.user_metadata?.name)) } catch { /* sem o nome, a tela mostra o e-mail ou o código */ }
  })
  return nomesLidos
}

// Uma falha ao reconstituir o passado não invalida o que acabamos de ler.
function historico<T>(calcular: () => T): T | undefined {
  try { return calcular() } catch { return undefined }
}

export async function lerDinheiro(db: SupabaseClient, agora = Date.now()): Promise<Dinheiro> {
  const [{ data: perfis }, cortesias, pagos, vendas, { data: recusas }, { data: avisos }, { data: pares }, casa] = await Promise.all([
    readAll<{ id: string; email: string | null; name?: string | null; plan: string | null; plan_expires_at: string | null; stripe_subscription_id?: string | null }>(() => db.from('profiles')
      .select('id,email,name,plan,plan_expires_at,stripe_subscription_id').not('plan', 'is', null).neq('plan', 'free'), { route, table: 'profiles' }),
    loadActiveCourtesyGrants(db, route), lerPagos(db), vendasNovas(db),
    readAll<{ user_id: string | null; created_at: string | null }>(() => db.from('events').select('id,user_id,created_at').eq('name', 'subscription_access_held_during_dunning')
      .gte('created_at', iso(inicioDaJanela(agora, 60))), { route, table: 'events' }),
    // SAIDA-MARCADA-2512 — um plano anual pode marcar a saída com quase um ano de antecedência.
    readAll<AvisoDeSaida>(() => db.from('events').select('id,name,user_id,created_at,ref:metadata->>subscription_ref,stripe_em:metadata->>stripe_at,fim:metadata->>ends_at,motivo:metadata->>feedback,texto:metadata->>comment')
      .in('name', [SAIDA_MARCADA_2512, SAIDA_DESFEITA_2512]).gte('created_at', iso(inicioDaJanela(agora, 400))), { route, table: 'events' }),
    // DUAS-ASSINATURAS-2612
    readAll<AvisoDeSaldo>(() => db.from('events')
      .select(`${COLUNAS_DE_DUAS_2612},payment_id:metadata->>payment_id,plan_dropped:metadata->>plan_dropped,environment:metadata->>environment,tier:metadata->>tier` as const)
      .in('name', [...AVISOS_DE_DUAS_2612, 'apple_refund', 'alternative_payment_reversed']).gte('created_at', iso(inicioDaJanela(agora, 400))), { route, table: 'events' }),
    lerCasa(db), // mesma promessa de vendasNovas
  ])
  const pagoPor = paidMonthlyUsdByUser(pagos)
  // Mesma regra de assinante do painel completo (computeCeoData): paga agora, não é piloto e não venceu.
  const ativos = maskCourtesyPlans(perfis ?? [], cortesias).filter(p => !isInternalEmail(p.email) && planoRecorrente(p.plan) &&
    (!p.plan_expires_at || Date.parse(p.plan_expires_at) > agora))
  // VENDA-DA-APPLE-2812 — só a função do banco pode ler apple_sandbox_accounts. Sem leitura completa, mantemos a lista.
  const semPagamento = ativos.filter(p => !pagoPor.has(p.id))
  const testes = await emLotes(semPagamento, 3, p => contaDeTeste(db, p.id, { redeDaApple: false, ocupa: false }))
  const deTeste = new Set(testes.flatMap((t, i) => t?.listed ? [semPagamento[i].id] : []))
  const assinantes = testes.includes(null) ? ativos : ativos.filter(p => !deTeste.has(p.id))
  // CARTAO-RECUSADO-2512 [25/12: a tela dizia 14 assinantes e 4 estavam com a renovação recusada havia semanas] — quem não pagou sai da conta e aparece à parte.
  const recusados = comCartaoRecusado(recusas ?? [], pagos)
  const soma = (lista: typeof assinantes) => Math.round(lista.reduce((total, p) => total + subscriberMrr(p.plan, pagoPor.get(p.id)).usd, 0) * 100) / 100
  const emDia = assinantes.filter(p => !recusados.has(p.id)), atrasados = assinantes.filter(p => recusados.has(p.id))
  const marcaram = deSaida2512(avisos ?? [], agora, new Map(emDia.map(p => [p.id, p.stripe_subscription_id]))), deSaida = emDia.filter(p => marcaram.has(p.id)) // SAIDA-MARCADA-2512
  const nomeDe = new Map((perfis ?? []).map(p => [p.id, nomeDaPessoa(p.name)])), nomes = await nomesDoCadastro(db, deSaida.map(p => p.id)) // QUEM-COMPROU-2812
  const saindo = deSaida.map(p => ({ quem: p.id, nome: nomeDe.get(p.id) ?? nomes.get(p.id) ?? null, plano: normalizePlan(p.plan), mensal: soma([p]), ...marcaram.get(p.id)! })).sort((a, b) => (a.fim ?? '9').localeCompare(b.fim ?? '9'))
  const antes = historico(() => {
    const elegiveis = new Set(assinantes.map(p => p.id))
    const excluidos = new Set(casa)
    for (const p of perfis ?? []) if (!elegiveis.has(p.id)) excluidos.add(p.id)
    for (const c of cortesias) if (!elegiveis.has(c.user_id)) excluidos.add(c.user_id)
    return dinheiroHa7Dias(agora, { assinantes, excluidos, pagos, recusas: recusas ?? [], saidas: pares ?? [] })
  })
  return { mensal: soma(emDia), assinantes: emDia.length, antes, recusados: atrasados.length, mensalRecusado: soma(atrasados), saindo, mensalSaindo: soma(deSaida),
    duas: comDuasAssinaturas2612(pares ?? [], new Map((perfis ?? []).map(p => [p.id, p.stripe_subscription_id]))), ...vendasRecentes(agora, vendas) }
}

export async function lerCaminho(db: SupabaseClient, agora = Date.now()): Promise<Caminho> {
  const todas = await lerContas(db, agora), contas = ultimasContas(todas, Infinity), ids = contas.map(c => c.id)
  const [filmes, eventos, pagos, pedidos] = await Promise.all([filmesProntos(db, ids), ofertasEPagamentos(db, ids, desdeQuando(agora)), vendasNovas(db), pedidosDeFilme(db, ids, desdeQuando(agora))])
  const passos = [...eventos, ...pedidos]
  return {
    ...caminhoDaCompra(agora, contas, filmes, eventos, pagos), semanas: semanasDeCrescimento(agora, contas, filmes, passos, pagos),
    ha7Dias: historico(() => funilHa7Dias(agora, contas, filmes, eventos, pagos)),
    ultimas24h: caminhoDas24h(agora, contas, filmes, passos, pagos), forcas: forcaDosSinais(contas, filmes, passos, pagos),
    origens: origensDasContas(agora, todas, pagos),
  }
}

/** Todas as contas de clientes desde o começo. Só a contagem: nenhuma linha é lida. Sem leitura, a tela mostra um traço. */
async function contasNoTotal(db: SupabaseClient): Promise<number | null> {
  const [{ count, error }, casa] = await Promise.all([db.from('profiles').select('id', { count: 'exact', head: true }).not('email', 'is', null), lerCasa(db)])
  return error || typeof count !== 'number' ? null : Math.max(0, count - casa.size)
}

type Dias = { dias: Dia[]; antes?: ReturnType<typeof diasHa7Dias>; contasNoTotal?: number | null; notas24h?: Pick<Dia, 'soma' | 'notas'> }
export async function lerDias(db: SupabaseClient, agora = Date.now()): Promise<Dias> {
  const inicio = inicioDaJanela(agora, 30)
  const [contas, casa, filmes, notas, eventos, pagos, total] = await Promise.all([
    lerContas(db, agora), lerCasa(db),
    readAll<Filme>(() => db.from('videos').select('id,user_id,created_at').eq('status', 'completed').gte('created_at', iso(inicio)), { route, table: 'videos' }),
    notasDosFilmes(db, inicio), pagamentosAbertos(db, inicio), vendasNovas(db), contasNoTotal(db).catch(() => null),
  ])
  const deClientes = (filmes.data ?? []).filter(f => f.user_id && !casa.has(f.user_id))
  return { dias: diaADia(agora, contas, deClientes, notas, eventos, pagos), contasNoTotal: total, notas24h: notasDas24h(agora, notas),
    antes: historico(() => diasHa7Dias(agora, contas, deClientes, notas, eventos, pagos, total)) }
}

/** MOTORES-2812 — os filmes de clientes por tamanho e pelo motor que entregou, nunca pelo que foi pedido. A montagem liga o filme à geração, e a geração ao pedido. */
export async function lerMotores(db: SupabaseClient, agora = Date.now()): Promise<{ tamanhos: TamanhoDoFilme[] }> {
  const inicio = agora - DIAS_DOS_MOTORES * DIA_MS, folga = inicio - DIA_MS // o pedido vem antes do filme
  const [casa, { data: filmes }, notas, { data: montagens }, { data: pedidos }] = await Promise.all([
    lerCasa(db),
    readAll<{ user_id: string | null; created_at: string; duration: number | null; engine_used: string | null; render_id: string | null; video_url: string | null; final_video_url: string | null }>(() => db.from('videos')
      .select('id,user_id,created_at,duration,engine_used,render_id,video_url,final_video_url').eq('status', 'completed').gte('created_at', iso(inicio)), { route, table: 'videos' }),
    notasDosFilmes(db, folga),
    readAll<{ session_id: string | null; render_id: string | null }>(() => db.from('events').select('id,session_id,render_id:metadata->>render_id')
      .eq('name', 'compose_submission_claim').gte('created_at', iso(folga)), { route, table: 'events' }),
    readAll<{ session_id: string | null; created_at: string }>(() => db.from('events').select('id,session_id,created_at').eq('name', COMECOU_FILME).gte('created_at', iso(folga)), { route, table: 'events' }),
  ])
  const notaDe = new Map(notas.map(n => [n.link, Number(n.nota)])), pediuEm = new Map((pedidos ?? []).map(p => [p.session_id, Date.parse(p.created_at)]))
  const geracaoDe = new Map((montagens ?? []).flatMap(m => (m.render_id && m.session_id ? [[m.render_id, m.session_id] as const] : [])))
  return { tamanhos: resumoDosMotores(agora, (filmes ?? []).filter(f => f.user_id && !casa.has(f.user_id)).map(f => {
    const espera = (Date.parse(f.created_at) - (pediuEm.get(geracaoDe.get(f.render_id ?? '') ?? '') ?? NaN)) / 60_000
    return {
      em: f.created_at, segundos: Number(f.duration), motor: engineLabelFor(null, f.engine_used) ?? 'Motor não registrado',
      nota: notaDe.get(f.final_video_url || f.video_url || '') ?? null, minutos: espera > 0 ? espera : null,
    }
  })) }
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

const POUSO = 'id,name,session_id,user_id,created_at,path,country:metadata->>country,is_bot:metadata->>is_bot,source:metadata->>source,referrer_host:metadata->>referrer_host,utm_source:metadata->>utm_source,surface:metadata->>surface,ip:metadata->>ip_hash'
const PERMANENCIA = 'seconds:metadata->>seconds,clicked:metadata->>clicked,scrolled:metadata->>scrolled'

// Inclui eventos do servidor, que não têm o carimbo is_bot do navegador.
async function provas(db: SupabaseClient, pousos: PousoDoDia[], de: string, ate: string) {
  const ids = [...new Set(pousos.flatMap(p => p.session_id?.trim() ? [p.session_id] : []))]
  const partes = await emLotes(emCem(ids), 2, lote => readAll<Sinal>(() => db.from('events')
    .select(`id,name,session_id,user_id,created_at,path,${PERMANENCIA}` as const)
    .in('session_id', lote).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }))
  return partes.flatMap(p => p.data ?? [])
}

async function visitasEntre(db: SupabaseClient, inicio: number, fim: number): Promise<Visitas> {
  const de = iso(inicio), ate = iso(fim)
  const [casa, partes] = await Promise.all([sessoesDaCasa(db, de, ate), emLotes(janelasPorDia(de, ate), 4, dia => readAll<PousoDoDia & Pouso>(() => {
    const q = db.from('events').select(POUSO).eq('name', 'landing_session_started').eq('metadata->>is_bot', 'false').gte('created_at', dia.start)
    return dia.last ? q.lte('created_at', dia.end) : q.lt('created_at', dia.end)
  }, { route, table: 'events' }))])
  // Aplicar o recorte antes de agrupar por rede, inclusive nas aberturas sem toque.
  const pousos = partes.flatMap(p => p.data ?? []).filter(p => p.session_id && !casa.has(p.session_id) && paisQueCompra(p.country))
  const eventos = await provas(db, pousos, de, ate)
  const { pessoas, semToque, sessoes } = visitasDeGente(pousos, fim, eventos)
  const recentes = [...sessoes.values()].filter(p => Date.parse(p.created_at) >= fim - DIA_MS)
  return visitasPorOrigem(pessoas.values(), semToque, new Set(recentes.map(rede)).size)
}

export const lerVisitas = (db: SupabaseClient, agora = Date.now()): Promise<Visitas> => visitasEntre(db, inicioDaJanela(agora, 7), agora)

/** Visitas de cada semana. Uma semana que não vem fica sem número e se tenta de novo na próxima leitura. */
async function visitasPorSemana(db: SupabaseClient, agora: number) {
  const semanas = limitesDasSemanas(agora)
  for (const de of visitasDaSemana.keys()) if (!semanas.some(s => s.de === de)) visitasDaSemana.delete(de)
  // Da mais nova para a mais antiga: se o tempo acabar, as que importam já vieram.
  await emLotes([...semanas].reverse().filter(s => visitaTemPais(s.de) && !visitasDaSemana.has(s.de)), 2, async ({ de, ate }) => {
    try { const { total, semToque } = await visitasEntre(db, de, ate - 1); visitasDaSemana.set(de, { total, semToque }) } catch { /* fica sem número */ }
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
    return semanasGerais(agora, contas, (filmes.data ?? []).filter(f => f.user_id && !casa.has(f.user_id)), notas, dinheiro, visitas.map(v => v?.total ?? null))
      .map((s, i) => ({ ...s, semToque: visitas[i]?.semToque }))
  })
  return { gerais }
}

export async function lerPessoas(db: SupabaseClient, agora = Date.now(), quantas = 7): Promise<{ pessoas: Chegada[] }> {
  const contas = ultimasContas(await lerContas(db, agora), quantas), ids = contas.map(c => c.id)
  const [filmes, eventos, pagos] = await Promise.all([filmesProntos(db, ids), ofertasEPagamentos(db, ids, inicioDaJanela(agora, 30, 1)), vendasNovas(db)])
  const notas = await notasDosLinks(db, filmes.flatMap(f => (f.url ? [f.url] : [])))
  return { pessoas: quemChegou(contas, filmes, eventos, pagos, notas) }
}

export async function lerOQueMudou(db: SupabaseClient, agora = Date.now()): Promise<{ mudancas: MudancaLida[] }> {
  if (!MUDANCAS.length) return { mudancas: [] }
  const desde = Math.min(...MUDANCAS.map(m => Date.parse(m.em))) - 7 * DIA_MS
  const [notas, eventos, pagos] = await Promise.all([notasDosFilmes(db, desde), pagamentosAbertos(db, desde), vendasNovas(db)])
  return { mudancas: lerMudancas(agora, MUDANCAS, notas, eventos, pagos) }
}

/** Filme sendo feito agora, por conta. Leitura que falha devolve null: a tela mostra um traço, nunca zero. */
async function filmesAndando(db: SupabaseClient, agora: number): Promise<Map<string, FilmeAndando> | null> {
  try {
    const { data } = await readAll<Job>(() => db.from('events').select(jobColumns).in('name', jobNames).not('user_id', 'is', null)
      .gte('created_at', iso(agora - JANELA_EM_VOO_MS)).lte('created_at', iso(agora)).order('created_at', { ascending: false }) as never, { route, table: 'events' })
    const pedidos = data ?? [], prontos = await finishedRenders(db, pedidos, iso(agora))
    return new Map([...new Set(pedidos.map(p => p.user_id))].flatMap(id => {
      const [filme] = running(pedidos.filter(p => p.user_id === id), prontos)
      return filme ? [[id, { titulo: filme.title, segundos: filme.seconds, etapa: filme.stage === 'Montagem' ? 'montagem' : 'cenas', desde: filme.at }] as const] : []
    }))
  } catch { return null }
}

/** Quem está no site agora e quem passou na última meia hora. Os e-mails ficam só na resposta: nada disto vai para o navegador guardar. */
export async function lerAgora(db: SupabaseClient, agora = Date.now()): Promise<Agora> {
  const de = iso(agora - RECENTE_MS), ate = iso(agora)
  const [sinais, avisos, filmes] = await Promise.all([
    readAll<Sinal>(() => db.from('events')
      .select(SINAL_DA_CONTA)
      .not('session_id', 'is', null).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }),
    readAll<AvisoDePagamento>(() => db.from('events')
      .select('id,user_id,session_id,name,created_at,tier:metadata->>tier,film_complete_id:metadata->>film_complete_id,ua_class:metadata->>ua_class,prefetch:metadata->>prefetch')
      .in('name', ['checkout_started', 'checkout_cancelled', 'payment_success']).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }),
    filmesAndando(db, agora),
  ])
  const entradas = new Map((sinais.data ?? []).flatMap(s => s.session_id && s.user_id && ENTRADAS.includes(s.name) ? [[s.session_id, s.user_id] as const] : []))
  const navegador = (sinais.data ?? []).filter(s => s.is_bot === 'false').map(s => {
    const conta = s.session_id && entradas.get(s.session_id)
    return !s.user_id && conta ? { ...s, user_id: conta } : s
  })
  const ids = [...new Set([...navegador, ...(avisos.data ?? [])].flatMap(l => (l.user_id ? [l.user_id] : [])).concat([...(filmes?.keys() ?? [])]))]
  const lidos = await emLotes(emCem(ids), 2, lote => readAll<{ id: string; email: string | null; plan: string | null; created_at: string; signup_country: string | null; last_country: string | null }>(() => db.from('profiles')
    .select('id,email,plan,created_at,signup_country,last_country').in('id', lote), { route, table: 'profiles' }))
  const perfis: PerfilAgora[] = lidos.flatMap(l => l.data ?? []).flatMap(p => (p.email && !isInternalEmail(p.email)
    ? [{ id: p.id, email: p.email, created_at: p.created_at, pais: p.last_country || p.signup_country, assinante: isPayingPlan(p.plan) }] : []))
  return montarAgora(agora, { sinais: navegador, eventos: sinais.data ?? [], avisos: avisos.data ?? [], perfis, filmes })
}

const SINAL_DA_CONTA = `id,user_id,session_id,name,path,created_at,doc:metadata->>visit_document,country:metadata->>country,device:metadata->>device,source:metadata->>source,referrer_host:metadata->>referrer_host,utm_source:metadata->>utm_source,ip:metadata->>ip_hash,is_bot:metadata->>is_bot,${PERMANENCIA}` as const
/** Quem apareceu no site nas últimas 24 horas, com as nossas contas marcadas. Os e-mails ficam só na resposta. */
export async function lerUltimas(db: SupabaseClient, agora = Date.now()): Promise<Ultimas> {
  const de = iso(agora - ULTIMAS_MS), ate = iso(agora)
  const [sinais, avisos] = await Promise.all([
    readAll<Sinal>(() => db.from('events').select(SINAL_DA_CONTA)
      .or(`metadata->>is_bot.eq.false,name.in.(${ENTRADAS.join(',')})`).not('user_id', 'is', null).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }),
    readAll<AvisoDePagamento>(() => db.from('events')
      .select('id,user_id,session_id,name,created_at,tier:metadata->>tier,film_complete_id:metadata->>film_complete_id,ua_class:metadata->>ua_class,prefetch:metadata->>prefetch')
      .in('name', ['checkout_started', 'checkout_cancelled', 'payment_success']).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }),
  ])
  const ids = [...new Set((sinais.data ?? []).flatMap(s => (s.user_id ? [s.user_id] : [])))]
  // ANTES-DO-CADASTRO-2612 — o que a pessoa fez antes de ter conta foi na mesma aba: entra na história da conta que nasceu nela.
  const contaDaAba = new Map<string, string>()
  for (const s of sinais.data ?? []) if (s.user_id && s.session_id && !contaDaAba.has(s.session_id)) contaDaAba.set(s.session_id, s.user_id)
  const daSessao = emLotes(emCem([...contaDaAba.keys()]), 2, lote => readAll<Sinal>(() => db.from('events').select(SINAL_DA_CONTA)
    .in('session_id', lote).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }))
    .then(partes => partes.flatMap(p => p.data ?? []))
  const [lidos, lista, gravando, eventos] = await Promise.all([
    emLotes(emCem(ids), 2, lote => readAll<{ id: string; email: string | null; plan: string | null; has_paid: boolean | null; video_credits: number | null; created_at: string; signup_country: string | null; last_country: string | null; signup_utm_source: string | null; utm_source: string | null; signup_referrer: string | null }>(() => db.from('profiles')
      .select('id,email,plan,has_paid,video_credits,created_at,signup_country,last_country,signup_utm_source,utm_source,signup_referrer').in('id', lote), { route, table: 'profiles' })),
    filmesProntos(db, ids).catch(() => null), filmesAndando(db, agora), daSessao,
  ])
  const filmes = lista && lista.reduce((n, f) => (f.user_id ? n.set(f.user_id, (n.get(f.user_id) ?? 0) + 1) : n), new Map<string, number>())
  const ultimoFilme = lista && await ultimosFilmes(db, lista).catch(() => null)
  const perfis = lidos.flatMap(l => l.data ?? []).flatMap((p): PerfilDaUltima[] => (p.email
    ? [{ id: p.id, email: p.email, created_at: p.created_at, pais: p.last_country || p.signup_country, origem: p.signup_utm_source || p.utm_source || p.signup_referrer ? acquisitionSource({ utmSource: p.signup_utm_source, legacyUtmSource: p.utm_source, referrer: p.signup_referrer }) : null, assinante: isPayingPlan(p.plan), plano: isPayingPlan(p.plan) ? nomeDoPlano(p.plan) : null, jaPagou: p.has_paid === true, creditos: p.video_credits, nossa: isInternalEmail(p.email) || /@usekineo\.com$/i.test(p.email) }] : []))
  const semLogin = eventos.filter(s => !s.user_id && s.is_bot === 'false').map(s => ({ ...s, user_id: contaDaAba.get(s.session_id!) ?? null }))
  return montarUltimas(agora, {
    eventos, sinais: [...(sinais.data ?? []).filter(s => s.is_bot === 'false'), ...semLogin], avisos: (avisos.data ?? []).map(a => (a.user_id || !a.session_id ? a : { ...a, user_id: contaDaAba.get(a.session_id) ?? null })),
    perfis, filmes, ultimoFilme, gravando,
  })
}

/** PRIMEIRO-PAGO-2612 — os últimos clientes novos e o primeiro filme que cada um fez depois de pagar. Os e-mails ficam só na resposta. */
export async function lerPrimeiros(db: SupabaseClient, agora = Date.now(), quantos = 6): Promise<{ primeiros: PrimeiroPago[] }> {
  const novos = (await vendasNovas(db)).flatMap(v => (v.user_id && Date.parse(v.created_at) <= agora ? [{ id: v.user_id, pagou: Date.parse(v.created_at), valor: v.valor ?? null }] : []))
    .sort((a, b) => b.pagou - a.pagou).slice(0, quantos), ids = novos.map(v => v.id)
  if (!ids.length) return { primeiros: [] }
  const [{ data: perfis }, filmes, { data: sinais }] = await Promise.all([
    readAll<{ id: string; email: string | null; name?: string | null; plan: string | null; signup_country: string | null; last_country: string | null }>(() => db.from('profiles')
      .select('id,email,name,plan,signup_country,last_country').in('id', ids), { route, table: 'profiles' }),
    filmesProntos(db, ids),
    readAll<SinalDoCliente>(() => db.from('events').select('id,user_id,name,created_at,video_id:metadata->>video_id').in('user_id', ids).in('name', [...SINAIS_DO_PRIMEIRO])
      .gte('created_at', iso(Math.min(...novos.map(v => v.pagou)))), { route, table: 'events' }),
  ])
  const pagouEm = new Map(novos.map(v => [v.id, v.pagou])), primeiro = new Map<string, Filme>(), antes = filmes.filter(f => f.user_id && Date.parse(f.created_at) < pagouEm.get(f.user_id)!)
  for (const f of filmes) if (f.user_id && Date.parse(f.created_at) >= pagouEm.get(f.user_id)! && !(Date.parse(primeiro.get(f.user_id)?.created_at ?? '') <= Date.parse(f.created_at))) primeiro.set(f.user_id, f)
  const perfilDe = new Map((perfis ?? []).map(p => [p.id, p])), [doPrimeiro, doAnterior, nomes] = await Promise.all([ultimosFilmes(db, [...primeiro.values()]), ultimosFilmes(db, antes), nomesDoCadastro(db, ids)])
  return { primeiros: montarPrimeiros(agora, {
    clientes: novos.flatMap(v => { const p = perfilDe.get(v.id); return p?.email ? [{ ...v, email: p.email, nome: nomeDaPessoa(p.name) ?? nomes.get(v.id) ?? null, pais: p.last_country || p.signup_country, plano: isPayingPlan(p.plan) ? nomeDoPlano(p.plan) : null }] : [] }),
    filmes, primeiro: doPrimeiro, anterior: doAnterior, sinais: sinais ?? [],
  }) }
}

// Dia que já acabou não muda: fica na memória do servidor. Só o de hoje se lê de novo.
const diasDoPublico = new Map<string, ReturnType<typeof contarDia>>()
/** QUEM-E-2612 — pessoas com cadastro e sem cadastro, por dia, nos últimos 14 dias. */
export async function lerPublico(db: SupabaseClient, agora = Date.now(), quantos = 14): Promise<Publico> {
  const [casa, contas] = await Promise.all([lerCasa(db), lerContas(db, agora)]), hoje = diaDe(agora)
  const inicios = Array.from({ length: quantos }, (_, i) => inicioDoDia(agora) - i * DIA_MS), dias = inicios.map(diaDe)
  for (const dia of diasDoPublico.keys()) if (!dias.includes(dia)) diasDoPublico.delete(dia)
  const lidos = await emLotes(inicios, 4, async comeco => {
    const dia = diaDe(comeco), pronto = diasDoPublico.get(dia)
    if (pronto) return pronto
    const de = iso(comeco), ate = iso(Math.min(agora, comeco + DIA_MS - 1))
    const { data } = await readAll<PousoDoDia>(() => db.from('events').select(POUSO)
      .eq('name', 'landing_session_started').eq('metadata->>is_bot', 'false').gte('created_at', de).lte('created_at', ate), { route, table: 'events' })
    const pousos = data ?? [], eventos = await provas(db, pousos, de, ate)
    const lido = contarDia(dia, Date.parse(ate), { pousos, eventos, casa, novas: contas.filter(c => diaDe(c.created_at) === dia).map(c => c.id) })
    if (dia !== hoje) diasDoPublico.set(dia, lido)
    return lido
  })
  const anteriores = lidos.slice(1, 8)
  const taxaAnterior = taxaDeCadastro(anteriores.map(d => d.resumo), new Set(anteriores.flatMap(d => d.chaves)).size)
  return { dias: lidos.reverse().map(d => d.resumo), taxaAnterior }
}

type Vista = { user_id: string | null; session_id: string | null; codigo: string; created_at: string; aparelho: string; country: string | null }
type PerfilDaTela = { id: string; email: string | null; plan: string | null; plan_expires_at: string | null; signup_country: string | null }
export async function lerAntigas(db: SupabaseClient, agora = Date.now()) {
  const de = iso(inicioDaJanela(agora, 7)), ate = iso(agora)
  const avisos = () => db.from('events').select('id,user_id,session_id,created_at,codigo:metadata->>codigo,aparelho:metadata->>aparelho,country:metadata->>country')
    .eq('name', 'legacy_block_seen').eq('metadata->>is_bot', 'false').gte('created_at', de).lte('created_at', ate)
  async function semLogin() {
    const visitas = ((await readAll<Vista>(() => avisos().is('user_id', null).not('session_id', 'is', null), { route, table: 'events' })).data ?? []).filter(v => v.session_id?.trim() && ehTelaAntiga(v.codigo))
    const sessoes = [...new Set(visitas.map(v => v.session_id!))]
    // O alarme toca só uma vez. Um evento autenticado posterior na mesma aba identifica a visita.
    const lotes = await emLotes(emCem(sessoes), 2, lote => readAll<Sinal>(() => db.from('events').select(SINAL_DA_CONTA)
      .in('session_id', lote).gte('created_at', de).lte('created_at', ate), { route, table: 'events' }))
    const linhas = lotes.flatMap(l => l.data ?? []).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    const gente = visitasDeGente(linhas, agora)
    const entradas = new Map<string, Sinal[]>()
    for (const e of linhas) {
      if (!e.session_id || !e.user_id || (String(e.is_bot) !== 'false' && !ENTRADAS.includes(e.name))) continue
      if (!entradas.has(e.session_id)) entradas.set(e.session_id, [])
      entradas.get(e.session_id)!.push(e)
    }
    return visitas.flatMap(v => {
      const p = gente.sessoes.get(v.session_id!)
      if (!p) return []
      const user_id = entradas.get(v.session_id!)?.find(e => Date.parse(e.created_at) >= Date.parse(v.created_at))?.user_id ?? null
      return [{ ...v, user_id, session_id: rede(p) }]
    })
  }
  const [{ data }, visitas] = await Promise.all([readAll<Vista>(() => avisos().not('user_id', 'is', null), { route, table: 'events' }), semLogin().catch(() => null)])
  const visitasDisponiveis = visitas !== null
  const vistas = [...(data ?? []), ...(visitas ?? [])].filter((v): v is Vista & { codigo: TelaAntiga } => ehTelaAntiga(v.codigo))
  const ids = [...new Set(vistas.flatMap(v => v.user_id ? [v.user_id] : []))]
  const [lotes, cortesias, pagos, recusas] = await Promise.all([
    emLotes(emCem(ids), 2, lote => readAll<PerfilDaTela>(() => db.from('profiles')
      .select('id,email,plan,plan_expires_at,signup_country').in('id', lote), { route, table: 'profiles' })),
    ids.length ? loadActiveCourtesyGrants(db, route) : [], ids.length ? lerPagos(db) : [],
    ids.length ? readAll<{ user_id: string; created_at: string }>(() => db.from('events').select('id,user_id,created_at')
      .eq('name', 'subscription_access_held_during_dunning').gte('created_at', iso(inicioDaJanela(agora, 60))), { route, table: 'events' }) : { data: [] },
  ])
  const perfis = maskCourtesyPlans(lotes.flatMap(l => l.data ?? []), cortesias)
  const pagamentos = paidMonthlyUsdByUser(pagos)
  const conferir = perfis.filter(p => isPayingPlan(p.plan) && !pagamentos.has(p.id))
  const testes = await emLotes(conferir, 2, p => contaDeTeste(db, p.id, { redeDaApple: false, ocupa: false }))
  const sandbox = new Set(conferir.filter((_, i) => testes[i]?.listed).map(p => p.id))
  const porId = new Map(perfis.map(p => [p.id, p])), recusados = comCartaoRecusado(recusas.data ?? [], pagos)
  type Pessoa = { anonima: boolean; paga: boolean; compra: boolean; em: number; aparelho: string }
  const grupos = new Map<TelaAntiga, Map<string, Pessoa>>()
  for (const v of vistas) {
    const p = v.user_id ? porId.get(v.user_id) : undefined, email = p?.email?.trim().toLowerCase()
    if (v.user_id && (!p || sandbox.has(p.id) || !email || isInternalEmail(email) || email.endsWith('@usekineo.com'))) continue
    const grupo = grupos.get(v.codigo) ?? new Map<string, Pessoa>(), chave = email ? 'u:' + email : 's:' + v.session_id
    grupos.set(v.codigo, grupo)
    const pessoa = grupo.get(chave), em = Date.parse(v.created_at)
    const paga = p && isPayingPlan(p.plan) && !normalizePlan(p.plan).endsWith('_pilot') && !recusados.has(p.id) &&
      (!p.plan_expires_at || Date.parse(p.plan_expires_at) > agora)
    grupo.set(chave, { anonima: !p, paga: paga || !!pessoa?.paga, compra: !!p && (paisQueCompra(v.country || p.signup_country) || !!pessoa?.compra),
      em: Math.max(em, pessoa?.em ?? 0), aparelho: pessoa && pessoa.em > em ? pessoa.aparelho : v.aparelho })
  }
  const telas = [...grupos].map(([codigo, grupo]) => {
    const lista = [...grupo.values()], [nome, gravidade] = detalhesDasTelas[codigo], semLogin = lista.filter(p => p.anonima).length
    return { codigo, nome, gravidade, pessoas: lista.length - semLogin, semLogin: visitasDisponiveis ? semLogin : null,
      pagam: lista.filter(p => p.paga).length, pais: lista.filter(p => p.compra).length,
      ultima: lista.reduce((a, b) => a.em > b.em ? a : b).em, aparelhos: [...new Set(lista.map(p => p.aparelho))].sort().map(a => lista.filter(p => p.aparelho === a).length + ' no ' + a) }
  }).sort((a, b) => b.pagam - a.pagam || b.pais - a.pais || b.ultima - a.ultima)
  return { telas, visitasDisponiveis }
}

export type Blocos = {
  quemfez: Awaited<ReturnType<typeof lerQuemFez>>
  porta: Awaited<ReturnType<typeof lerPorta>>
  antigas: Awaited<ReturnType<typeof lerAntigas>>
  dinheiro: Dinheiro; caminho: Caminho; dias: Dias; motores: { tamanhos: TamanhoDoFilme[] }; visitas: Visitas; pessoas: { pessoas: Chegada[] }; mudancas: { mudancas: MudancaLida[] }
  semanas: { gerais: SemanaGeral[] }; agora: Agora; ultimas: Ultimas; publico: Publico; primeiros: { primeiros: PrimeiroPago[] }
  temporadas: { paradas: TemporadaParada[] }
}
export type NomeDoBloco = keyof Blocos
export const LEITORES: { [B in NomeDoBloco]: (db: SupabaseClient) => Promise<Blocos[B]> } = {
  quemfez: db => lerQuemFez(db),
  dinheiro: db => lerDinheiro(db), caminho: db => lerCaminho(db), dias: db => lerDias(db), motores: db => lerMotores(db),
  visitas: db => lerVisitas(db), pessoas: db => lerPessoas(db), mudancas: db => lerOQueMudou(db),
  semanas: db => lerSemanas(db), agora: db => lerAgora(db), ultimas: db => lerUltimas(db), publico: db => lerPublico(db), primeiros: db => lerPrimeiros(db),
  antigas: db => lerAntigas(db),
  porta: db => lerPorta(db),
  temporadas: async db => ({ paradas: await temporadasParadas(db) }),
}
