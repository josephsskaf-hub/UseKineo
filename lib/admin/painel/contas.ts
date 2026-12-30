// KINEO-ADMIN-NOVO-2312 — as contas e as frases da tela /admin. Módulo puro: recebe linhas, devolve números.
// Dia é sempre o de Brasília, e "30 dias" é hoje mais os 29 anteriores.
import { landingSessionSourceClass, acquisitionSource, AI_ASSISTANT_LIKELY_SOURCE } from '@/lib/acquisitionSource'
import nomes from '@/lib/admin/countryNames.pt-BR.json'
import { paisQueCompra, visitaSuspeita } from './paisQueCompra'
import type { Mudanca } from './mudancas'

export const META_VENDAS_SEMANA = 10
export const META_NOTA = 8
export const DIA_MS = 86_400_000

export type Conta = {
  id: string; created_at: string; signup_country: string | null
  signup_utm_source?: string | null; utm_source?: string | null; signup_referrer?: string | null
}
export type Filme = { id?: string; user_id: string | null; created_at: string; url?: string | null }
export type Evento = { name: string; user_id: string | null; created_at: string; ua_class?: string | null; prefetch?: string | null }
export type Pagamento = { user_id: string; created_at: string; peloApp?: boolean; /** "US$ 13,30": o que a pessoa pagou de fato, já com desconto. */ valor?: string | null }
/** QUEM-COMPROU-2812 — o nome que a pessoa deu ao criar a conta. Sem nome, ou com um e-mail no lugar dele, a tela mostra o e-mail ou o código. */
export const nomeDaPessoa = (nome: unknown): string | null => { const t = typeof nome === 'string' ? nome.replace(/\s+/g, ' ').trim() : ''; return t && !t.includes('@') ? t.slice(0, 40) : null }
export type Nota = { link: string; quando: string; nota: number | string }
export type Pouso = {
  created_at: string; path: string | null; country: string | null
  source?: string | null; referrer_host?: string | null; utm_source?: string | null; surface?: string | null
}

export const diaDe = (quando: string | number) => new Date(new Date(quando).getTime() - 3 * 3_600_000).toISOString().slice(0, 10)
export const inicioDoDia = (quando: number) => Date.parse(diaDe(quando) + 'T00:00:00-03:00')
/** Começo da janela de `dias` dias que termina hoje, voltando `janelas` janelas inteiras. */
export const inicioDaJanela = (agora: number, dias: number, janelas = 0) => inicioDoDia(agora) - (dias * (janelas + 1) - 1) * DIA_MS
const ms = (quando: string) => Date.parse(quando)
export const nomeDoPais = (codigo: string | null | undefined) => {
  const c = (codigo ?? '').trim().toUpperCase()
  return (nomes as Record<string, string>)[c] ?? 'País não informado'
}

const OFERTA = /offer.*(viewed|shown)$/
/** Viu uma oferta: qualquer aviso de oferta que apareceu na tela, ou a página de planos. */
export const ehOferta = (nome: string) => nome === 'pricing_view' || OFERTA.test(nome)
/** SEGUNDO-FILME-2512 — a pessoa pediu mais um filme ou desenho: apertou gerar, ou bateu no limite tentando. É o passo que anda junto com as vendas. */
export const PEDIU_FILME = ['studio_simple_generate_clicked', 'analyze_idea_clicked', 'kids_cartoon_generate_clicked', 'kids_cartoon_plans_clicked', 'wall_before_script', 'upgrade_modal_opened', 'film_credit_plans_opened', 'second_film_plans_opened',
  // PEDIDOS-NOVOS-2712: o botão do próximo episódio e o convite da Library também são pedido de outro filme.
  'next_episode_button_clicked', 'next_episode_generate_clicked', 'library_ep2_hero_clicked'] as const
export const ehPedidoDeFilme = (nome: string) => (PEDIU_FILME as readonly string[]).includes(nome)
/** O clique do primeiro filme ainda chega segundos depois de ele ficar pronto: só conta o pedido feito depois disso. */
const DEPOIS_DO_PRIMEIRO_MS = 20_000
/** DESDE-A-ESPERA-2712 — o servidor aceitou o filme. Daqui em diante, pedir outro já é querer continuar, mesmo com o primeiro ainda sendo feito. */
export const COMECOU_FILME = 'cinematic_submission_claim'
const DEPOIS_DE_COMECAR_MS = 25_000
/** Desde quando um pedido desta conta conta como o próximo: do começo do primeiro filme; sem esse registro, de quando ele ficou pronto. */
function desdeOPrimeiro(eventos: Evento[], primeiroFilme: Map<string, number>): (id: string) => number {
  const comecou = new Map<string, number>()
  for (const e of eventos) if (e.user_id && e.name === COMECOU_FILME) comecou.set(e.user_id, Math.min(comecou.get(e.user_id) ?? Infinity, ms(e.created_at)))
  return id => {
    const pronto = primeiroFilme.get(id), comeco = comecou.get(id)
    return pronto === undefined ? Infinity : comeco !== undefined && comeco < pronto ? comeco + DEPOIS_DE_COMECAR_MS : pronto + DEPOIS_DO_PRIMEIRO_MS
  }
}
export const ehPagamentoAberto = (e: Evento) => e.name === 'checkout_started' && e.ua_class !== 'bot' && e.prefetch !== 'true'
/** QUIS-MAIS-2712 — com o primeiro filme sendo feito ou pronto, a pessoa pediu outro, abriu os planos ou abriu o pagamento. */
export const quisMais = (e: Evento) => ehPedidoDeFilme(e.name) || e.name === 'pricing_view' || ehPagamentoAberto(e)

// ── Caminho da compra ─────────────────────────────────────────────────────────
export type Passos = { filme: boolean; oferta: boolean; pagamento: boolean; pagamentoDepoisDaOferta: boolean; pagou: boolean }

/** Até onde cada conta foi. A oferta só vale depois do primeiro filme pronto. */
export function passosPorConta(ids: Iterable<string>, filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Map<string, Passos> {
  const primeiroFilme = new Map<string, number>()
  for (const f of filmes) if (f.user_id) primeiroFilme.set(f.user_id, Math.min(primeiroFilme.get(f.user_id) ?? Infinity, ms(f.created_at)))
  const primeiraOferta = new Map<string, number>(), ultimoPagamento = new Map<string, number>()
  for (const e of eventos) {
    if (!e.user_id) continue
    const quando = ms(e.created_at), filme = primeiroFilme.get(e.user_id)
    if (ehOferta(e.name) && filme !== undefined && quando >= filme)
      primeiraOferta.set(e.user_id, Math.min(primeiraOferta.get(e.user_id) ?? Infinity, quando))
    if (ehPagamentoAberto(e)) ultimoPagamento.set(e.user_id, Math.max(ultimoPagamento.get(e.user_id) ?? 0, quando))
  }
  // VENDA-DA-APPLE-2812 — a compra prova a abertura da janela do iPhone, mesmo sem checkout_started.
  for (const p of pagos) if (p.peloApp) ultimoPagamento.set(p.user_id, Math.max(ultimoPagamento.get(p.user_id) ?? 0, ms(p.created_at)))
  const pagou = new Set(pagos.map(p => p.user_id))
  return new Map([...new Set(ids)].map(id => {
    const oferta = primeiraOferta.get(id), pagamento = ultimoPagamento.get(id)
    return [id, {
      filme: primeiroFilme.has(id), oferta: oferta !== undefined, pagamento: pagamento !== undefined,
      pagamentoDepoisDaOferta: oferta !== undefined && pagamento !== undefined && pagamento >= oferta, pagou: pagou.has(id),
    }]
  }))
}

export type Periodo = { contas: number; filme: number; oferta: number; pagamento: number; depoisDaOferta: number; pagou: number; conversoes?: number }
export type Caminho = { agora: Periodo; antes: Periodo; ha7Dias?: Periodo; semanas?: Semana[]; ultimas24h?: Semana; forcas?: Forcas; origens?: OrigemDasContas[] }

/** Contas novas de país que compra, nos últimos 30 dias e nos 30 anteriores. */
export function caminhoDaCompra(agora: number, contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Caminho {
  const corte = inicioDaJanela(agora, 30), comeco = inicioDaJanela(agora, 30, 1)
  // Os passos dependem da pessoa. Monte o índice uma só vez para as duas coortes.
  const atuais = new Set<string>(), anteriores = new Set<string>()
  for (const c of contas) {
    const em = ms(c.created_at)
    if (paisQueCompra(c.signup_country) && em >= comeco && em <= agora) (em >= corte ? atuais : anteriores).add(c.id)
  }
  const porConta = passosPorConta([...atuais, ...anteriores], filmes, eventos, pagos)
  const periodo = (ids: Set<string>): Periodo => {
    const passos = [...ids].map(id => porConta.get(id)!)
    const quantos = (quais: (p: Passos) => boolean) => passos.filter(quais).length
    // VENDA-DA-APPLE-2812 — no período misto, uma venda do site sem abertura não cobre a desistência de outra conta.
    const temApp = pagos.some(p => p.peloApp && ids.has(p.user_id))
    return {
      contas: passos.length, filme: quantos(p => p.filme), oferta: quantos(p => p.oferta), pagamento: quantos(p => p.pagamento),
      depoisDaOferta: quantos(p => p.pagamentoDepoisDaOferta), pagou: quantos(p => p.pagou),
      ...(temApp ? { conversoes: quantos(p => p.pagamento && p.pagou) } : {}),
    }
  }
  return { agora: periodo(atuais), antes: periodo(anteriores) }
}

/** A coorte usa a data da conta. Os passos também precisam parar no relógio daquela semana. */
export function funilHa7Dias(agora: number, contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Periodo {
  const corte = agora - 7 * DIA_MS
  const ate = (e: { created_at: string }) => ms(e.created_at) <= corte
  return caminhoDaCompra(corte, contas, filmes.filter(ate), eventos.filter(ate), pagos.filter(ate)).agora
}

// ── Estamos crescendo? ────────────────────────────────────────────────────────
/** Uma semana inteira. Contas, filme e pagamento são de país que compra; venda é a primeira assinatura de qualquer cliente. */
export type Semana = { de: string; ate: string; contas: number; filme: number; segundo: number; quis: number; oferta: number; pagamento: number; vendas: number }
export const SEMANAS = 8

/** Começo e fim de cada semana completa, da mais antiga para a mais nova. A última termina ontem: hoje ainda está pela metade. */
export function limitesDasSemanas(agora: number, quantas = SEMANAS): { de: number; ate: number }[] {
  const hoje = inicioDoDia(agora)
  return Array.from({ length: quantas }, (_, i) => { const ate = hoje - (quantas - 1 - i) * 7 * DIA_MS; return { de: ate - 7 * DIA_MS, ate } })
}

/** O caminho de quem compra, semana a semana. A oferta e o 2º filme contam na semana da primeira vez, já com um filme pronto. */
export const semanasDeCrescimento = (agora: number, contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[], quantas = SEMANAS): Semana[] =>
  caminhoEm(limitesDasSemanas(agora, quantas), contas, filmes, eventos, pagos)

/** ULTIMAS-24H-2812 — o mesmo caminho nas últimas 24 horas. A meia-noite não zera nada. */
export const caminhoDas24h = (agora: number, contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Semana =>
  caminhoEm([{ de: agora - DIA_MS, ate: agora + 1 }], contas, filmes, eventos, pagos)[0]

function caminhoEm(limites: { de: number; ate: number }[], contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Semana[] {
  const quemCompra = contas.filter(c => paisQueCompra(c.signup_country)), criada = new Map(quemCompra.map(c => [c.id, ms(c.created_at)]))
  const noPrimeiroDia = new Set<string>(), abriu = new Map<string, number>(), viu = new Map<string, number>(), primeiroFilme = new Map<string, number>(), segundo = new Map<string, number>(), quis = new Map<string, number>()
  for (const f of filmes) {
    const nasceu = f.user_id ? criada.get(f.user_id) : undefined
    if (nasceu !== undefined && ms(f.created_at) < nasceu + DIA_MS) noPrimeiroDia.add(f.user_id!)
    if (nasceu !== undefined) primeiroFilme.set(f.user_id!, Math.min(primeiroFilme.get(f.user_id!) ?? Infinity, ms(f.created_at)))
  }
  for (const e of eventos) if (e.user_id && ehOferta(e.name) && ms(e.created_at) >= (primeiroFilme.get(e.user_id) ?? Infinity)) viu.set(e.user_id, Math.min(viu.get(e.user_id) ?? Infinity, ms(e.created_at)))
  for (const e of eventos) if (e.user_id && criada.has(e.user_id) && ehPagamentoAberto(e)) abriu.set(e.user_id, Math.min(abriu.get(e.user_id) ?? Infinity, ms(e.created_at)))
  const desde = desdeOPrimeiro(eventos, primeiroFilme)
  for (const e of eventos) if (e.user_id && ehPedidoDeFilme(e.name) && ms(e.created_at) > desde(e.user_id)) segundo.set(e.user_id, Math.min(segundo.get(e.user_id) ?? Infinity, ms(e.created_at)))
  for (const e of eventos) if (e.user_id && quisMais(e) && ms(e.created_at) > desde(e.user_id)) quis.set(e.user_id, Math.min(quis.get(e.user_id) ?? Infinity, ms(e.created_at)))
  return limites.map(({ de, ate }) => {
    const dentro = (quando: number) => quando >= de && quando < ate
    const novas = quemCompra.filter(c => dentro(ms(c.created_at)))
    return {
      de: diaDe(de), ate: diaDe(ate - 1), contas: novas.length, filme: novas.filter(c => noPrimeiroDia.has(c.id)).length,
      segundo: [...segundo.values()].filter(dentro).length, quis: [...quis.values()].filter(dentro).length, oferta: [...viu.values()].filter(dentro).length, pagamento: [...abriu.values()].filter(dentro).length, vendas: pagos.filter(p => dentro(ms(p.created_at))).length,
    }
  })
}

/** FORCA-DO-SINAL-2712 — quantas pessoas deram o sinal e quantas delas assinaram depois dele. País que compra, contas dos últimos 90 dias. */
export type Forca = { pessoas: number; assinaram: number }
export type Forcas = { contas: Forca; quis: Forca; naoQuis: Forca; pagamento: Forca }
export function forcaDosSinais(contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[]): Forcas {
  const quem = new Set(contas.filter(c => paisQueCompra(c.signup_country)).map(c => c.id))
  const primeiro = () => { const m = new Map<string, number>(); return { m, ve: (id: string | null, em: string) => { if (id && quem.has(id)) m.set(id, Math.min(m.get(id) ?? Infinity, ms(em))) } } }
  const filme = primeiro(), pagou = primeiro(), quis = primeiro(), abriu = primeiro()
  for (const f of filmes) filme.ve(f.user_id, f.created_at)
  for (const p of pagos) pagou.ve(p.user_id, p.created_at)
  const desde = desdeOPrimeiro(eventos, filme.m)
  for (const e of eventos) {
    if (ehPagamentoAberto(e)) abriu.ve(e.user_id, e.created_at)
    if (e.user_id && quisMais(e) && ms(e.created_at) > desde(e.user_id)) quis.ve(e.user_id, e.created_at)
  }
  // Só conta quem ainda não tinha pago quando deu o sinal: o sinal tem de vir antes da venda.
  const forca = (ids: string[], sinal: (id: string) => number): Forca => {
    const antes = ids.filter(id => sinal(id) <= (pagou.m.get(id) ?? Infinity))
    return { pessoas: antes.length, assinaram: antes.filter(id => pagou.m.has(id)).length }
  }
  const quisAntes = (id: string) => (quis.m.get(id) ?? Infinity) <= (pagou.m.get(id) ?? Infinity) && quis.m.has(id)
  return {
    contas: forca([...quem], () => 0), pagamento: forca([...abriu.m.keys()], id => abriu.m.get(id)!),
    quis: forca([...quis.m.keys()], id => quis.m.get(id)!), naoQuis: forca([...filme.m.keys()].filter(id => !quisAntes(id)), id => filme.m.get(id)!),
  }
}

/** O resto dos números da mesma semana, de todos os clientes. `visitas` é de país que compra; null é semana sem leitura. */
export type SemanaGeral = { de: string; ate: string; visitas: number | null; contas: number; filmes: number; notas: number; soma: number; boas: number; entrou: number }

/** O país da visita só é gravado desde 04/12/2026. A semana que começa antes disso não tem número: traço, nunca zero. */
export const visitaTemPais = (de: number): boolean => de >= Date.parse('2026-12-04T03:00:00Z')

export function semanasGerais(agora: number, contas: Pick<Conta, 'created_at'>[], filmes: Pick<Filme, 'created_at'>[], notas: Nota[], cobrancas: { at: string; usd: number }[], visitas: (number | null)[]): SemanaGeral[] {
  return limitesDasSemanas(agora).map(({ de, ate }, i) => {
    const dentro = (quando: string) => ms(quando) >= de && ms(quando) < ate
    const valores = notas.filter(n => dentro(n.quando)).map(n => Number(n.nota)).filter(Number.isFinite)
    return {
      de: diaDe(de), ate: diaDe(ate - 1), visitas: visitaTemPais(de) ? visitas[i] ?? null : null, contas: contas.filter(c => dentro(c.created_at)).length, filmes: filmes.filter(f => dentro(f.created_at)).length,
      notas: valores.length, soma: valores.reduce((t, v) => t + v, 0), boas: valores.filter(v => v >= META_NOTA).length,
      entrou: Math.round(cobrancas.filter(c => dentro(c.at)).reduce((t, c) => t + c.usd, 0) * 100) / 100,
    }
  })
}

/** Uma linha do quadro semana a semana, da semana mais nova para a mais antiga. `tipo` diz como escrever o número. */
export type LinhaDaSemana = { nome: string; tipo: 'conta' | 'nota' | 'parte' | 'dinheiro'; valores: (number | null)[] }
export type QuadroDasSemanas = { semanas: { de: string; ate: string }[]; linhas: LinhaDaSemana[] }

/** Junta as duas leituras pela data da semana. Leitura que falta vira traço, nunca zero. */
export function quadroDasSemanas(caminho: Semana[] | undefined, gerais: SemanaGeral[] | undefined): QuadroDasSemanas | null {
  const base = caminho?.length && gerais?.length ? (caminho[caminho.length - 1].de >= gerais[gerais.length - 1].de ? caminho : gerais) : caminho?.length ? caminho : gerais
  if (!base?.length) return null
  const semanas = [...base].reverse().map(({ de, ate }) => ({ de, ate }))
  const c = new Map((caminho ?? []).map(s => [s.de, s])), g = new Map((gerais ?? []).map(s => [s.de, s]))
  const numero = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const parte = (v: number | undefined, de: number | undefined) => (v !== undefined && de ? Math.round(100 * v / de) : null)
  const doCaminho = (nome: string, le: (s: Semana) => number | null | undefined, tipo: LinhaDaSemana['tipo'] = 'conta') => ({ nome, tipo, valores: semanas.map(({ de }) => { const s = c.get(de); return s ? numero(le(s)) : null }) })
  const geral = (nome: string, le: (s: SemanaGeral) => number | null | undefined, tipo: LinhaDaSemana['tipo'] = 'conta') => ({ nome, tipo, valores: semanas.map(({ de }) => { const s = g.get(de); return s ? numero(le(s)) : null }) })
  return { semanas, linhas: [
    geral('Visitas de país que compra', s => s.visitas), geral('Contas novas', s => s.contas), doCaminho('Podem comprar', s => s.contas),
    doCaminho('Filme no 1º dia', s => s.filme), doCaminho('Parte que faz filme no 1º dia', s => parte(s.filme, s.contas), 'parte'),
    geral('Filmes prontos', s => s.filmes), geral('Nota dos filmes', s => (s.notas ? s.soma / s.notas : null), 'nota'), geral(`Filmes com nota ${META_NOTA} ou mais`, s => parte(s.boas, s.notas), 'parte'),
    doCaminho('Tentaram o 2º filme', s => s.segundo), doCaminho('Quiseram continuar', s => s.quis), doCaminho('Viram uma oferta', s => s.oferta), doCaminho('Abriram o pagamento', s => s.pagamento), doCaminho('Vendas novas', s => s.vendas), geral('Dinheiro que entrou', s => s.entrou, 'dinheiro'),
  ] }
}

/** Mesma régua para a contagem de altas e os selos, inclusive quando a diferença some ao arredondar. */
export function variacao(agora: number, antes: number, pontos = false) {
  const novo = !pontos && antes === 0 && agora > 0
  const dif = pontos ? agora - antes : antes === 0 ? 0 : (agora - antes) / antes * 100
  const valor = Math.round(Math.abs(dif))
  return { novo, valor, sobe: novo || (valor > 0 && dif > 0) }
}

/** Quanto mudou de uma semana para a outra, já no arredondamento da tela: diferença que some na tela é "igual". */
export function mudou(agora: number | null, antes: number | null | undefined, tipo: LinhaDaSemana['tipo']): number | null {
  if (agora === null || antes === null || antes === undefined) return null
  const r = (v: number) => (tipo === 'nota' ? Math.round(v * 10) / 10 : Math.round(v))
  return Math.round((r(agora) - r(antes)) * 10) / 10
}

const pessoas = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'pessoa' : 'pessoas'}`

/** A maior perda entre uma etapa e a seguinte. Sem perda, sem frase. */
export function maiorPerda(p: Periodo): string | null {
  const plural = (n: number, um: string, varios: string) => `${pessoas(n)} ${n === 1 ? um : varios}`
  const desistiram = p.pagamento - (p.conversoes ?? p.pagou)
  const perdas: [number, string][] = [
    [p.contas - p.filme, plural(p.contas - p.filme, 'criou a conta e não teve filme pronto.', 'criaram a conta e não tiveram filme pronto.')],
    [p.filme - p.oferta, plural(p.filme - p.oferta, 'teve o filme pronto e não viu oferta.', 'tiveram o filme pronto e não viram oferta.')],
    [p.oferta - p.depoisDaOferta, plural(p.oferta - p.depoisDaOferta, 'viu uma oferta e não abriu o pagamento.', 'viram uma oferta e não abriram o pagamento.')],
    [desistiram, plural(desistiram, 'abriu o pagamento e não pagou.', 'abriram o pagamento e não pagaram.')],
  ]
  const [quantos, frase] = perdas.reduce((a, b) => (b[0] > a[0] ? b : a))
  return quantos > 0 ? frase : null
}

// ── Dinheiro ──────────────────────────────────────────────────────────────────
/** SAIDA-MARCADA-2512 — ainda paga, mas já marcou o fim. `texto`: as palavras da pessoa. */
export type DeSaida = { quem: string; nome?: string | null; plano: string; mensal: number; fim: string | null; motivo: string | null; texto: string | null }
/** `assinantes` e `mensal` são de quem está em dia. `recusados`: tem plano, mas a última renovação foi recusada pelo cartão. `saindo` está dentro dos em dia.
 *  DUAS-ASSINATURAS-2612 — `duas`: contas com duas assinaturas cobrando ao mesmo tempo, desde quando. Só uma vale na conta. */
type Saldo = { mensal: number; assinantes: number }
export type Dinheiro = Saldo & { antes?: Saldo; recusados?: number; mensalRecusado?: number; saindo?: DeSaida[]; mensalSaindo?: number; duas?: { quem: string; desde: string; vale: string | null }[]; ultimaVenda: string | null; vendas7: number; vendas7Antes?: number; vendas30?: number; vendas30Ha7?: number }

/** CARTAO-RECUSADO-2512 — a recusa vale enquanto não vier um pagamento depois dela. */
export function comCartaoRecusado(recusas: readonly { user_id: string | null; created_at?: string | null }[], pagos: readonly { user_id: string | null; created_at?: string | null }[]): Set<string> {
  const ultimo = (lista: readonly { user_id: string | null; created_at?: string | null }[]) => {
    const m = new Map<string, number>()
    for (const e of lista) if (e.user_id && e.created_at) m.set(e.user_id, Math.max(m.get(e.user_id) ?? 0, Date.parse(e.created_at)))
    return m
  }
  const pagou = ultimo(pagos)
  return new Set([...ultimo(recusas)].filter(([id, quando]) => quando > (pagou.get(id) ?? 0)).map(([id]) => id))
}

type Registro = { user_id: string | null; created_at?: string | null }

/** Desfaz as mudanças por pessoa, inclusive quando a recusa virou saída ou a conta entrou e saiu na mesma semana. */
export function dinheiroHa7Dias(agora: number, emDia: string[], vendas: Pagamento[], saidas: Evento[], recusas: Registro[],
  pagos: Registro[], pagoPor: ReadonlyMap<string, { usd: number }>, casa: ReadonlySet<string>): Saldo | undefined {
  const corte = agora - 7 * DIA_MS
  const ate = (fim: number) => (e: Registro) => !!e.created_at && ms(e.created_at) <= fim
  const antes = new Set(emDia)
  const jaRecusados = comCartaoRecusado(recusas.filter(ate(corte)), pagos.filter(ate(corte)))
  const recusados = comCartaoRecusado(recusas.filter(ate(agora)), pagos.filter(ate(agora)))
  for (const id of recusados) antes.add(id)
  for (const e of saidas) {
    if (e.name === 'subscription_ended' && e.user_id && ms(e.created_at) > corte && ms(e.created_at) <= agora) antes.add(e.user_id)
  }
  for (const id of jaRecusados) antes.delete(id)
  for (const v of vendas) if (ms(v.created_at) > corte && ms(v.created_at) <= agora) antes.delete(v.user_id)
  let centavos = 0
  for (const id of new Set([...emDia, ...antes])) {
    if (casa.has(id)) { antes.delete(id); continue }
    const usd = pagoPor.get(id)?.usd
    if (usd === undefined || !Number.isFinite(usd) || usd <= 0) return undefined
    if (antes.has(id)) centavos += Math.round(usd * 100)
  }
  return { mensal: centavos / 100, assinantes: antes.size }
}

export function vendasRecentes(agora: number, pagos: Pagamento[]): Pick<Dinheiro, 'ultimaVenda' | 'vendas7' | 'vendas7Antes' | 'vendas30' | 'vendas30Ha7'> {
  const datas = pagos.map(p => ms(p.created_at)).filter(q => q <= agora)
  const ultima = datas.length ? Math.max(...datas) : null
  const corte = agora - 7 * DIA_MS
  const entre = (dias: number, fim: number) => {
    const de = inicioDaJanela(fim, dias)
    return datas.filter(q => q >= de && q <= fim).length
  }
  return {
    ultimaVenda: ultima === null ? null : new Date(ultima).toISOString(),
    vendas7: entre(7, agora), vendas7Antes: entre(7, corte), vendas30: entre(30, agora), vendas30Ha7: entre(30, corte),
  }
}

/** ULTIMA-VENDA-2812 — menos de 1 h em minutos, menos de 24 h em horas e minutos, depois dias inteiros de 24 h. Conta do relógio, não do calendário. */
function tempoDesde(agora: number, quando: string): string {
  const min = Math.floor(Math.max(0, agora - ms(quando)) / 60_000), h = Math.floor(min / 60), d = Math.floor(h / 24)
  if (d) return `${d} ${d === 1 ? 'dia' : 'dias'}`
  return h ? `${h} h${min % 60 ? ` ${min % 60} min` : ''}` : min ? `${min} min` : 'menos de 1 min'
}

/** As vendas de 30 dias saem da mesma lista da barra de 7 dias: toda venda nova. */
export function fraseDaUltimaVenda(agora: number, { ultimaVenda, vendas30 }: Pick<Dinheiro, 'ultimaVenda' | 'vendas30'>): string {
  if (!ultimaVenda) return 'Nenhuma venda ainda.'
  const ultima = `Última venda há ${tempoDesde(agora, ultimaVenda)}.`
  if (vendas30 === undefined) return ultima
  return `${ultima} Em 30 dias ${vendas30 === 0 ? 'não houve nenhuma' : vendas30 === 1 ? 'foi 1' : `foram ${vendas30}`}.`
}

// ── Dia a dia ─────────────────────────────────────────────────────────────────
export type Dia = {
  dia: string; contas: number; compra: number; filmes: number
  soma: number; notas: number; boas: number; pagamento: number; vendas: number
}

export function diaADia(agora: number, contas: Conta[], filmes: Filme[], notas: Nota[], eventos: Evento[], pagos: Pagamento[], dias = 30): Dia[] {
  const inicio = inicioDaJanela(agora, dias)
  // Índice pelo dia de Brasília, sem formatar uma data para cada evento das duas janelas.
  const linhas = Array.from({ length: dias }, (_, i): Dia => ({
    dia: diaDe(inicio + i * DIA_MS), contas: 0, compra: 0, filmes: 0, soma: 0, notas: 0, boas: 0, pagamento: 0, vendas: 0,
  }))
  const linha = (quando: string) => {
    const em = ms(quando)
    return em >= inicio && em <= agora ? linhas[Math.floor((em - inicio) / DIA_MS)] : undefined
  }
  for (const c of contas) { const l = linha(c.created_at); if (l) { l.contas++; if (paisQueCompra(c.signup_country)) l.compra++ } }
  for (const f of filmes) { const l = linha(f.created_at); if (l) l.filmes++ }
  for (const n of notas) {
    const l = linha(n.quando), valor = Number(n.nota)
    if (l && Number.isFinite(valor)) { l.soma += valor; l.notas++; if (valor >= META_NOTA) l.boas++ }
  }
  const abriram = new Set<string>()
  for (const e of eventos) {
    const l = linha(e.created_at)
    if (!l || !e.user_id || !ehPagamentoAberto(e)) continue
    const chave = l.dia + e.user_id
    if (!abriram.has(chave)) { abriram.add(chave); l.pagamento++ }
  }
  for (const p of pagos) { const l = linha(p.created_at); if (l) l.vendas++ }
  return linhas
}

export function mediaDasNotas(dias: Pick<Dia, 'soma' | 'notas'>[]): number | null {
  const n = dias.reduce((t, d) => t + d.notas, 0)
  return n ? dias.reduce((t, d) => t + d.soma, 0) / n : null
}

/** Só as contas cobrem os 37 dias. Para os outros gráficos há 30 dias lidos, suficientes para 7 e 14. */
export function diasHa7Dias(agora: number, contas: Conta[], filmes: Filme[], notas: Nota[], eventos: Evento[], pagos: Pagamento[], total: number | null) {
  const corte = agora - 7 * DIA_MS
  const dias = diaADia(corte, contas, filmes, notas, eventos, pagos, 14)
  const resumo = (janela: Dia[]) => ({
    nota: mediaDasNotas(janela),
    contas: janela.reduce((t, d) => t + d.contas, 0),
    filmes: janela.reduce((t, d) => t + d.filmes, 0),
    pagamento: janela.reduce((t, d) => t + d.pagamento, 0),
  })
  const inicio = inicioDaJanela(corte, 30)
  let mes = 0, novas = 0
  for (const c of contas) {
    const em = ms(c.created_at)
    if (em > corte && em <= agora) novas++
    if (em >= inicio && em <= corte) mes++
  }
  const graficos = { 7: resumo(dias.slice(-7)), 14: resumo(dias) }
  return { total: total !== null && total >= novas ? total - novas : null, mes, hoje: dias[dias.length - 1], nota7: graficos[7].nota, graficos }
}

/** ULTIMAS-24H-2812 — as notas das últimas 24 horas, para ficar ao lado da semana. */
export function notasDas24h(agora: number, notas: Nota[]): Pick<Dia, 'soma' | 'notas'> {
  const valores = notas.filter(n => ms(n.quando) >= agora - DIA_MS && ms(n.quando) <= agora).map(n => Number(n.nota)).filter(Number.isFinite)
  return { soma: valores.reduce((t, v) => t + v, 0), notas: valores.length }
}

// ── Motores ───────────────────────────────────────────────────────────────────
/** MOTORES-2812 — um filme entregue. `motor`: o nome público de quem o entregou. `minutos`: do pedido até ficar pronto; null quando não dá para ligar os dois. */
export type FilmeDoMotor = { em: string; segundos: number; motor: string; nota: number | null; minutos: number | null }
/** `boas`: de cada 100 filmes com nota, quantos chegaram à meta. `semana`: a nota dos últimos 7 dias contra a dos 7 anteriores. */
export type LinhaDoMotor = { motor: string; filmes: number; comNota: number; nota: number | null; boas: number | null; minutos: number | null; semana: number | null; notaSemana?: number | null; notaAntes?: number | null }
export type TamanhoDoFilme = { nome: string; motores: LinhaDoMotor[] }
export const DIAS_DOS_MOTORES = 14
/** Com menos filmes com nota do que isto, a média ainda não diz nada. */
const POUCOS_FILMES = 5
const TAMANHOS: [number, string][] = [[20, '15 s'], [38, '30 a 35 s'], [52, '45 s'], [75, '60 s'], [Infinity, '90 s']]

/** Uma linha por tamanho e, dentro dele, uma por motor, do que entregou mais filmes para o que entregou menos. Filme sem duração gravada fica fora. */
export function resumoDosMotores(agora: number, filmes: FilmeDoMotor[]): TamanhoDoFilme[] {
  const notasDe = (lista: FilmeDoMotor[]) => lista.flatMap(f => (f.nota === null ? [] : [f.nota]))
  const media = (v: number[]) => (v.length ? v.reduce((t, x) => t + x, 0) / v.length : null)
  const mediana = (v: number[]) => { const o = [...v].sort((a, b) => a - b), m = Math.floor(o.length / 2); return !o.length ? null : o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2 }
  const linha = (motor: string, lista: FilmeDoMotor[]): LinhaDoMotor => {
    const corte = agora - 7 * DIA_MS, notas = notasDe(lista), novas = notasDe(lista.filter(f => ms(f.em) >= corte)), velhas = notasDe(lista.filter(f => ms(f.em) < corte))
    const semana = Math.min(novas.length, velhas.length) < POUCOS_FILMES ? null : mudou(media(novas), media(velhas), 'nota')
    return {
      motor, filmes: lista.length, comNota: notas.length, nota: media(notas),
      boas: notas.length ? Math.round(100 * notas.filter(v => v >= META_NOTA).length / notas.length) : null,
      minutos: mediana(lista.flatMap(f => (f.minutos === null ? [] : [f.minutos]))),
      semana, ...(semana === null ? {} : { notaSemana: media(novas), notaAntes: media(velhas) }),
    }
  }
  const daJanela = filmes.filter(f => f.segundos > 0 && ms(f.em) >= agora - DIAS_DOS_MOTORES * DIA_MS && ms(f.em) <= agora)
  return TAMANHOS.flatMap(([, nome], i) => {
    const dele = daJanela.filter(f => TAMANHOS.findIndex(([ate]) => f.segundos <= ate) === i)
    if (!dele.length && nome === '90 s') return []
    return [{ nome, motores: [...new Set(dele.map(f => f.motor))].map(m => linha(m, dele.filter(f => f.motor === m))).sort((a, b) => b.filmes - a.filmes || a.motor.localeCompare(b.motor)) }]
  })
}

/** "12 filmes", "50% com 8 ou mais", "pronto em 4 min". */
export const detalhesDoMotor = (l: LinhaDoMotor): string[] => [
  `${l.filmes.toLocaleString('pt-BR')} ${l.filmes === 1 ? 'filme' : 'filmes'}`, l.boas === null ? 'sem nota ainda' : `${l.boas}% com ${META_NOTA} ou mais`,
  ...(l.minutos === null ? [] : [`pronto em ${Math.max(1, Math.round(l.minutos))} min`]),
]

/** A cor segue o número que a tela mostra, já arredondado: verde na meta, vermelho abaixo de 7, apagada com poucos filmes com nota. */
export function tomDaNota({ nota, comNota }: Pick<LinhaDoMotor, 'nota' | 'comNota'>): 'pouco' | 'bom' | 'meio' | 'ruim' {
  if (nota === null || comNota < POUCOS_FILMES) return 'pouco'
  const naTela = Math.round(nota * 10) / 10
  return naTela >= META_NOTA ? 'bom' : naTela < 7 ? 'ruim' : 'meio'
}

// ── Visitas ───────────────────────────────────────────────────────────────────
// Os nossos links dentro do ChatGPT e do Claude gravam o nome com "_" (chatgpt_gpt, claude_connector): contam para eles.
const ORIGENS: [RegExp, string][] = [
  [/^direct$/, 'Direto'], [/^(chatgpt|openai)([._]|$)/, 'ChatGPT'], [/(^|_)claude([._]|$)/, 'Claude'], [new RegExp(`^${AI_ASSISTANT_LIKELY_SOURCE}$`), 'Outra IA, provável'],
  [/^gemini$/, 'Gemini'], [/^(perplexity|copilot|grok)(\.|$)/, 'Outra IA'], [/(^|\.)bing(\.|$)/, 'Bing'], [/^google$/, 'Google'], [/^duckduckgo(\.|$)/, 'DuckDuckGo'],
  [/(^|\.)yahoo\./, 'Yahoo'], [/(^|\.)brave\./, 'Brave'], [/^taaft$/, 'TAAFT'], [/^(gmail|google-keep)$/, 'Gmail'], [/email/, 'E-mail nosso'],
  [/^facebook$/, 'Facebook'], [/^(instagram|ig)$/, 'Instagram'], [/^tiktok$/, 'TikTok'], [/^youtube$/, 'YouTube'], [/^reddit$/, 'Reddit'],
  [/^affiliate$/, 'Afiliado'], [/^seo$/, 'Páginas de busca'],
]
export function nomeDaOrigem(origem: string): string {
  const limpa = origem.trim().toLowerCase().replace(/^www\./, '')
  return ORIGENS.find(([padrao]) => padrao.test(limpa))?.[1] ?? (limpa.slice(0, 40) || 'Direto')
}

export type Barra = { nome: string; n: number }
export type Visitas = { total: number; ultimas24h?: number; origens: Barra[]; paises: Barra[]; robos: Barra | null }

/** Recebe só o primeiro pouso humano de cada visita (firstHumanLandings). `fim` é o fim da janela lida: as últimas 24 horas se contam dele para trás. */
export function visitasDeQuemCompra(pousos: Pouso[], fim: number, quantos = 6): Visitas {
  const origens = new Map<string, number>(), paises = new Map<string, number>(), suspeitas = new Map<string, { n: number; semOrigem: number }>()
  const soma = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
  let total = 0, ultimas24h = 0
  for (const p of pousos) {
    const origem = nomeDaOrigem(landingSessionSourceClass(p, p.path))
    if (visitaSuspeita(p.country)) {
      const nome = nomeDoPais(p.country), s = suspeitas.get(nome) ?? { n: 0, semOrigem: 0 }
      s.n++; if (origem === 'Direto') s.semOrigem++
      suspeitas.set(nome, s)
      continue
    }
    if (!paisQueCompra(p.country)) continue
    total++; soma(origens, origem); soma(paises, nomeDoPais(p.country))
    if (ms(p.created_at) >= fim - DIA_MS) ultimas24h++
  }
  const maiores = (m: Map<string, number>) => [...m].map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome)).slice(0, quantos)
  const robo = [...suspeitas].filter(([, s]) => s.n >= 50 && s.semOrigem >= s.n * 0.8).sort((a, b) => b[1].n - a[1].n)[0]
  return { total, ultimas24h, origens: maiores(origens), paises: maiores(paises), robos: robo ? { nome: robo[0], n: robo[1].n } : null }
}

// ── De onde vêm as contas novas ───────────────────────────────────────────────
/** ORIGENS-2812 — contas de qualquer país. `semana` e `antes` são as duas últimas semanas completas, as mesmas do primeiro bloco da tela; `compra`: as da semana que são de país que compra; `assinaram`: de todas as contas recebidas. */
export type OrigemDasContas = { nome: string; semana: number; antes: number; compra: number; ultimas24h: number; assinaram: number }
/** Aparecem sempre, mesmo zeradas. */
const ORIGENS_FIXAS = ['ChatGPT', 'Google', 'Bing', 'Claude']
const LINHAS_DE_ORIGEM = 8

export function origensDasContas(agora: number, contas: Conta[], pagos: Pagamento[]): OrigemDasContas[] {
  const [antes, semana] = limitesDasSemanas(agora, 2), pagou = new Set(pagos.map(p => p.user_id))
  const linhas = new Map<string, OrigemDasContas>()
  const linha = (nome: string) => { const l = linhas.get(nome) ?? { nome, semana: 0, antes: 0, compra: 0, ultimas24h: 0, assinaram: 0 }; linhas.set(nome, l); return l }
  const fixas = ORIGENS_FIXAS.map(linha)
  for (const c of contas) {
    const l = linha(nomeDaOrigem(acquisitionSource({ utmSource: c.signup_utm_source, legacyUtmSource: c.utm_source, referrer: c.signup_referrer }))), em = ms(c.created_at)
    if (em >= semana.de && em < semana.ate) { l.semana++; if (paisQueCompra(c.signup_country)) l.compra++ }
    if (em >= antes.de && em < antes.ate) l.antes++
    if (em >= agora - DIA_MS && em <= agora) l.ultimas24h++
    if (pagou.has(c.id)) l.assinaram++
  }
  const maior = (a: OrigemDasContas, b: OrigemDasContas) => b.semana - a.semana || b.antes - a.antes || b.ultimas24h - a.ultimas24h
  const demais = [...linhas.values()].filter(l => !fixas.includes(l) && l.semana + l.antes + l.ultimas24h > 0).sort((a, b) => maior(a, b) || a.nome.localeCompare(b.nome))
  const cabem = LINHAS_DE_ORIGEM - fixas.length, resto = demais.slice(cabem), lista = [...fixas, ...demais.slice(0, cabem)].sort(maior)
  const soma = (k: Exclude<keyof OrigemDasContas, 'nome'>) => resto.reduce((t, l) => t + l[k], 0)
  return resto.length ? [...lista, { nome: 'Outras', semana: soma('semana'), antes: soma('antes'), compra: soma('compra'), ultimas24h: soma('ultimas24h'), assinaram: soma('assinaram') }] : lista
}

// ── Quem chegou por último ────────────────────────────────────────────────────
/** Sem nome e sem e-mail: a pessoa se abre em /admin/people/[id]. */
export type Chegada = Omit<Passos, 'pagamentoDepoisDaOferta'> & { id: string; pais: string; origem: string; em: string; nota: number | null }

export function ultimasContas(contas: Conta[], quantas: number): Conta[] {
  return contas.filter(c => paisQueCompra(c.signup_country)).sort((a, b) => ms(b.created_at) - ms(a.created_at)).slice(0, quantas)
}

export function quemChegou(contas: Conta[], filmes: Filme[], eventos: Evento[], pagos: Pagamento[], notas: Pick<Nota, 'link' | 'nota'>[]): Chegada[] {
  const passos = passosPorConta(contas.map(c => c.id), filmes, eventos, pagos)
  const notaDe = new Map(notas.map(n => [n.link, Number(n.nota)]))
  return contas.map(c => {
    const { filme, oferta, pagamento, pagou } = passos.get(c.id)!
    const comNota = filmes.filter(f => f.user_id === c.id && f.url && notaDe.has(f.url)).sort((a, b) => ms(b.created_at) - ms(a.created_at))[0]
    return {
      id: c.id, pais: nomeDoPais(c.signup_country), em: c.created_at,
      origem: nomeDaOrigem(acquisitionSource({ utmSource: c.signup_utm_source, legacyUtmSource: c.utm_source, referrer: c.signup_referrer })),
      filme, oferta, pagamento, pagou, nota: comNota ? notaDe.get(comNota.url!)! : null,
    }
  })
}

export function ateOndeFoi(c: Pick<Chegada, 'filme' | 'oferta' | 'pagamento' | 'pagou'>): string {
  const base = c.pagou ? 'Pagou' : c.pagamento ? 'Abriu o pagamento' : c.oferta ? 'Viu uma oferta' : c.filme ? 'Fez o filme' : 'Só criou a conta'
  return !c.filme && (c.pagou || c.pagamento) ? `${base}, sem filme` : base
}

// ── O que mudou no site ───────────────────────────────────────────────────────
export type MudancaLida = { em: string; titulo: string; frase: string }

export function lerMudancas(agora: number, mudancas: readonly Mudanca[], notas: Nota[], eventos: Evento[], pagos: Pagamento[]): MudancaLida[] {
  return [...mudancas].sort((a, b) => ms(b.em) - ms(a.em)).map(m => {
    const em = ms(m.em), depois = Math.min(agora, em + 7 * DIA_MS), tempo = Math.max(0, depois - em)
    const entre = (quando: string, de: number, ate: number) => ms(quando) >= de && ms(quando) < ate
    let frase: string
    if (m.olhar === 'nota') {
      const novas = notas.filter(n => entre(n.quando, em, depois)), velhas = notas.filter(n => entre(n.quando, em - 7 * DIA_MS, em))
      const media = (l: Nota[]) => (l.reduce((t, n) => t + Number(n.nota), 0) / l.length).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      frase = novas.length
        ? `${novas.length === 1 ? '1 filme' : `${novas.length} filmes`} depois dele, nota ${media(novas)}${velhas.length ? `. Na semana antes: ${media(velhas)}` : ''}`
        : 'Ainda sem filme para medir'
    } else {
      const quem = (de: number, ate: number) => m.olhar === 'venda'
        ? pagos.filter(p => entre(p.created_at, de, ate)).length
        : new Set(eventos.filter(e => ehPagamentoAberto(e) && entre(e.created_at, de, ate)).map(e => e.user_id)).size
      const novos = quem(em, depois), velhos = quem(em - tempo, em)
      const texto = m.olhar === 'venda'
        ? (novos === 1 ? '1 venda depois' : `${novos} vendas depois`)
        : (novos === 1 ? '1 pessoa abriu o pagamento depois' : `${novos} pessoas abriram o pagamento depois`)
      frase = novos || velhos ? `${novos ? texto : m.olhar === 'venda' ? 'Nenhuma venda depois' : 'Ninguém abriu o pagamento depois'}. No mesmo tempo antes: ${velhos}` : 'Ainda sem cliente para medir'
    }
    if (m.ate) frase = `${agora < Date.parse(m.ate + 'T23:59:59-03:00') ? 'Vale até' : 'Valeu até'} ${m.ate.slice(8, 10)}/${m.ate.slice(5, 7)}. ${frase}`
    return { em: m.em, titulo: m.titulo, frase }
  })
}

// ── Precisa de atenção ────────────────────────────────────────────────────────
export type Aviso = { grave: boolean; titulo: string; detalhe: string }

/** Cada aviso nasce de uma conta sobre os dados lidos e some quando a conta deixa de valer. Bloco não lido não gera aviso. */
export function precisaDeAtencao({ caminho, dias, visitas, temporadas }: { caminho?: Caminho | null; dias?: Dia[] | null; visitas?: Visitas | null; /** Temporadas pagas que pararam e esperam gente. */ temporadas?: { conta: string; pedido: string; motivo: string; prontos: number; total: number }[] | null }): Aviso[] {
  const avisos: Aviso[] = []
  const n = (v: number) => v.toLocaleString('pt-BR')
  // Alguém pagou e está esperando: vem antes de qualquer média.
  for (const p of temporadas ?? [])
    avisos.push({ grave: true, titulo: `Temporada paga ${p.pedido} ${p.motivo === 'disputed' ? 'contestada no banco' : 'parada'}`, detalhe: `Conta ${p.conta}, ${n(p.prontos)} de ${n(p.total)} episódios prontos${p.motivo && p.motivo !== 'disputed' ? `. Motivo: ${p.motivo}` : ''}` })
  if (caminho) {
    const p = caminho.agora
    if (p.oferta >= 20 && p.depoisDaOferta < p.oferta * 0.25)
      avisos.push({ grave: true, titulo: 'A oferta convence pouca gente', detalhe: `${n(p.depoisDaOferta)} de ${n(p.oferta)} abriram o pagamento depois dela` })
    const sem = p.contas - p.filme
    if (p.contas >= 20 && sem >= p.contas * 0.15)
      avisos.push({ grave: true, titulo: `${n(sem)} contas ficaram sem nenhum filme`, detalhe: `${sem === p.contas ? 'Todas as contas' : `1 em cada ${Math.round(p.contas / sem)}`} de país que compra` })
  }
  if (dias && dias.length > 1) {
    const ontem = dias[dias.length - 2], semana = dias.slice(-7), media = mediaDasNotas(semana)
    if (ontem.filmes === 0 && dias.some(d => d.filmes > 0))
      avisos.push({ grave: true, titulo: 'Nenhum filme entregue ontem', detalhe: 'Nos outros dias houve entrega' })
    if (media !== null && semana.reduce((t, d) => t + d.notas, 0) >= 5 && Math.round(media * 10) / 10 < META_NOTA)
      avisos.push({ grave: false, titulo: `Nota dos filmes em ${media.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`, detalhe: `Média dos últimos 7 dias. A meta é ${META_NOTA}` })
  }
  if (visitas?.robos)
    avisos.push({ grave: false, titulo: `${n(visitas.robos.n)} visitas de ${visitas.robos.nome} em 7 dias`, detalhe: 'Parecem robôs. Ficam fora das contas daqui' })
  return avisos.sort((a, b) => Number(b.grave) - Number(a.grave))
}
