// KINEO-ADMIN-AGORA-2512 — quem está no site agora: em que tela, fazendo o quê, e quem abriu o pagamento.
// Pedido do Joseph em 25/12/2026. Módulo puro: recebe linhas, devolve o quadro. Quem lê o banco é leitura.ts.
// Presença é sinal do navegador (is_bot=false). A página do cartão é da Stripe, fora do site: lá só se sabe que a pessoa
// abriu o pagamento, e a tela diz isso.
import { rede, visitasDeGente } from './visitaDeGente0101'
import { visitPage } from '@/lib/visitPage'
import { landingSessionSourceClass } from '@/lib/acquisitionSource'
import { ehOferta, ehPagamentoAberto, nomeDaOrigem, nomeDoPais } from './contas'

const MIN = 60_000
export const ONLINE_MS = 5 * MIN
export const RECENTE_MS = 30 * MIN

export type Sinal = {
  user_id: string | null; session_id: string | null; name: string; path: string | null; created_at: string
  is_bot?: string | null; ip?: string | null; clicked?: unknown; scrolled?: unknown; seconds?: unknown
  doc?: string | null; country?: string | null; source?: string | null; referrer_host?: string | null; utm_source?: string | null; device?: string | null
}
export type AvisoDePagamento = {
  id: string; user_id: string | null; session_id: string | null; name: string; created_at: string
  tier?: string | null; film_complete_id?: string | null; ua_class?: string | null; prefetch?: string | null
}
export type PerfilAgora = { id: string; email: string; created_at: string; pais: string | null; assinante: boolean }
export type FilmeAndando = { titulo: string; segundos: number | null; etapa: 'cenas' | 'montagem'; desde: number }
export type PagamentoAgora = { estado: 'aberto' | 'voltou' | 'pagou'; em: number; plano: string | null }
export type PessoaAgora = {
  id: string; email: string; pais: string; assinante: boolean; nova: boolean
  online: boolean; oculta: boolean; sinal: number | null; tela: string | null
  fez: { frase: string; em: number } | null; filme: FilmeAndando | null; pagamento: PagamentoAgora | null
}
/** Quem está olhando sem ter cadastro. Não há nome nem e-mail: só o país, de onde veio, o aparelho e a tela. */
export type VisitanteAgora = { pais: string; origem: string | null; aparelho: string | null; tela: string | null; sinal: number }
export type Agora = {
  em: number; contas: number; visitantes: number; pagando: number; filmes: number | null
  telas: { nome: string; n: number }[]; pessoas: PessoaAgora[]
  /** Quem abriu o pagamento sem ter conta. */
  semConta: (PagamentoAgora & Omit<VisitanteAgora, 'sinal'>)[]
  /** QUEM-E-2612 — os visitantes sem cadastro, do sinal mais novo ao mais antigo. Quem abriu o pagamento está em `semConta`, uma vez só. */
  semCadastro: VisitanteAgora[]
}
const APARELHOS: Record<string, string> = { mobile: 'celular', tablet: 'tablet', desktop: 'computador' }
/** "Direto" é quem digitou o endereço ou veio sem origem. */
export const veioDe = (origem: string | null): string | null => (origem === 'Direto' ? 'entrou direto' : origem && `veio de ${origem}`)
export const aparelhoDe = (sinais: Sinal[]): string | null => APARELHOS[sinais.find(s => s.device)?.device ?? ''] ?? null

const TELAS: Record<string, string> = {
  '/': 'Início', '/create': 'Criar', '/create/film': 'Criar filme', '/create/cartoon': 'Criar Cartoon', '/create/image': 'Criar imagem',
  '/create/clip': 'Criar clipe', '/create/ads': 'Criar anúncio', '/studio': 'Studio', '/studio/create': 'Roteiro e gravação',
  '/studio/previa': 'Prévia da cena', '/studio/film-ready': 'Filme pronto', '/library': 'Biblioteca', '/history': 'Biblioteca',
  '/my-videos': 'Biblioteca', '/dashboard': 'Biblioteca', '/pricing': 'Planos', '/account': 'Conta', '/signup': 'Cadastro', '/login': 'Entrada',
  '/affiliate': 'Afiliados', '/partners': 'Afiliados', '/checkout/cancelled': 'Voltou do pagamento', '/checkout/cancel': 'Voltou do pagamento',
  '/checkout/success': 'Pagamento feito', '/business': 'Empresas', '/install': 'Instalar o app', '/chatgpt': 'Kineo no ChatGPT', '/kineo-in-claude': 'Kineo no Claude',
  '/…': 'Outra página',
}
/** Nome da tela em português. Página pública que não está na lista entra junto, sem mostrar endereço. */
export function nomeDaTela(path: string | null | undefined): string {
  if (!path) return 'Outra página'
  const limpo = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/'
  if (Object.hasOwn(TELAS, limpo)) return TELAS[limpo]
  return /^\/(v|watch)\//.test(limpo) ? 'Filme compartilhado' : 'Páginas de busca'
}

// Só o que a pessoa fez ou viu de verdade. Evento que o site dispara sozinho não vira frase.
const FEZ: Record<string, string> = {
  mrr_idea_entered: 'Escreveu a ideia', create_example_clicked: 'Escolheu um exemplo',
  mrr_generate_clicked: 'Pediu o filme', studio_simple_generate_clicked: 'Pediu o filme', analyze_idea_clicked: 'Pediu o roteiro',
  film_plan_shown: 'Viu as cenas antes de gravar', film_plan_edit: 'Mudou as cenas', film_plan_confirmed: 'Aprovou as cenas', generate_started: 'Mandou gravar',
  generation_failed_screen_shown: 'O filme falhou', generate_failed: 'O filme falhou', video_generation_failed: 'O filme falhou', render_wait_abandoned: 'Saiu durante a espera do filme',
  video_ready_viewed: 'Viu o filme pronto', premiere_ready_seen: 'Viu o resultado pronto', premiere_shown: 'Ficou na tela de espera', film15_free_film_watched: 'Assistiu ao filme', video_downloaded: 'Baixou o filme',
  next_episode_button_clicked: 'Pediu o próximo episódio', region_paid_only_preview_clicked: 'Pediu a prévia de uma cena', image_result_seen: 'Recebeu uma imagem',
  region_paid_only_notice_shown: 'Viu o aviso: sem filme grátis no país', scene_preview_shown: 'Viu a prévia da cena',
  script_too_long_offer_shown: 'Viu o aviso: texto maior que o filme', wall_before_script: 'Os créditos não bastaram', film_voice_selected: 'Escolheu a voz',
  kids_cartoon_generate_clicked: 'Pediu o desenho', kids_cartoon_plans_clicked: 'Abriu os planos', second_film_plans_opened: 'Abriu os planos',
  pricing_view: 'Olhou os planos', kids_cartoon_plans_viewed: 'Olhou os planos', film_credit_plans_opened: 'Abriu os planos para filmar', upgrade_modal_opened: 'Abriu os planos', pricing_plan_selected: 'Escolheu um plano',
  checkout_cta_clicked: 'Tocou em comprar', kids_cartoon_checkout_clicked: 'Tocou em comprar', affiliate_apply_succeeded: 'Entrou nos afiliados',
}
export const fraseDe = (nome: string) => (Object.hasOwn(FEZ, nome) ? FEZ[nome] : ehOferta(nome) ? 'Viu uma oferta' : null)

const PLANOS: Record<string, string> = { starter: 'Starter', basic: 'Creator', creator: 'Creator', pro: 'Studio', studio: 'Studio' }
const planoDe = (a: AvisoDePagamento) => (a.film_complete_id ? 'Filme completo' : PLANOS[a.tier ?? ''] ?? null)

export const ESCONDEU = 'visit_tab_hidden'
export const DA_ABA = new Set(['visit_page_seen', 'visit_active_heartbeat', ESCONDEU])
export const FORA = /^\/(?:admin|api|auth|_next)(?:\/|$)/
const ms = (quando: string) => Date.parse(quando)

/** A abertura mais nova do pagamento de uma pessoa e o que veio depois dela. */
function pagamentoComSessao(avisos: AvisoDePagamento[]): (PagamentoAgora & { sessao: string | null }) | null {
  const lista = [...avisos].sort((a, b) => ms(b.created_at) - ms(a.created_at)), abriu = lista.find(ehPagamentoAberto), pagou = lista.find(a => a.name === 'payment_success'), base = abriu ?? pagou
  if (!base) return null
  const voltou = lista.find(a => a.name === 'checkout_cancelled' && ms(a.created_at) >= ms(base.created_at))
  return { estado: pagou ? 'pagou' : voltou ? 'voltou' : 'aberto', em: ms((pagou ?? voltou ?? base).created_at), plano: planoDe(base), sessao: base.session_id }
}
export function pagamentoDe(avisos: AvisoDePagamento[]): PagamentoAgora | null {
  const p = pagamentoComSessao(avisos)
  return p && { estado: p.estado, em: p.em, plano: p.plano }
}
const maisNovo = <T extends { created_at: string }>(a: T, b: T) => ms(b.created_at) - ms(a.created_at)

function porChave<T>(linhas: T[], chave: (l: T) => string | null): Map<string, T[]> {
  const grupos = new Map<string, T[]>()
  for (const l of linhas) { const c = chave(l); if (c) grupos.set(c, [...(grupos.get(c) ?? []), l]) }
  return grupos
}

/** A tela do sinal mais novo. O sinal de aba esconde o endereço de telas fora da lista ("/…"): aí vale o evento da própria tela. */
function telaDe(sinais: Sinal[]): string | null {
  const atual = sinais.find(s => s.name !== ESCONDEU) ?? sinais[0]
  if (!atual) return null
  if (atual.path !== '/…') return nomeDaTela(atual.path)
  return nomeDaTela(sinais.find(s => s.session_id === atual.session_id && s.path !== '/…' && visitPage(s.path) === '/…')?.path ?? '/…')
}

export function montarAgora(agora: number, dados: {
  sinais: Sinal[]; eventos?: Sinal[]; avisos: AvisoDePagamento[]; perfis: PerfilAgora[]; filmes: Map<string, FilmeAndando> | null
}): Agora {
  const perfis = new Map(dados.perfis.map(p => [p.id, p]))
  const noPrazo = (l: { created_at: string }) => { const t = ms(l.created_at); return t <= agora && t >= agora - RECENTE_MS }
  const { sessoes } = visitasDeGente(dados.sinais.filter(noPrazo), agora, dados.eventos ?? dados.sinais)
  const sinais = dados.sinais.filter(s => s.session_id && s.path && !FORA.test(s.path) && noPrazo(s)).sort(maisNovo)
  const avisos = dados.avisos.filter(noPrazo).sort(maisNovo)
  // Conta da casa, ou sem perfil: some junto com a navegação dela sem login.
  const deFora = new Set([...sinais, ...avisos].flatMap(l => (l.user_id && !perfis.has(l.user_id) && l.session_id ? [l.session_id] : [])))
  const comConta = new Set(sinais.flatMap(s => (s.user_id ? [s.session_id] : [])))
  const daConta = porChave(sinais.filter(s => sessoes.has(s.session_id!)), s => s.user_id), telas = new Map<string, number>()
  const soma = (nome: string | null) => { if (nome) telas.set(nome, (telas.get(nome) ?? 0) + 1) }

  // ── pagamento: a abertura mais nova de cada pessoa e o que veio depois dela ──
  // Quem pagou sem ter conta ganha a conta na mesma aba: o pagamento é dela, não de outro visitante.
  const contaDaAba = new Map(sinais.flatMap(s => (s.user_id && s.session_id && perfis.has(s.user_id) ? [[s.session_id, s.user_id] as const] : [])))
  const quem = (a: AvisoDePagamento) => a.user_id ?? (a.session_id ? contaDaAba.get(a.session_id) ?? 's:' + a.session_id : 'a:' + a.id)
  const pagamentos = new Map<string, PagamentoAgora & { sessao: string | null }>()
  for (const [chave, lista] of porChave(avisos.filter(a => !(a.user_id ? !perfis.has(a.user_id) : deFora.has(a.session_id ?? ''))), quem)) {
    const p = pagamentoComSessao(lista)
    if (p) pagamentos.set(chave, p)
  }

  const pessoas: PessoaAgora[] = dados.perfis.flatMap(p => {
    const seus = daConta.get(p.id) ?? [], filme = dados.filmes?.get(p.id) ?? null, aberto = pagamentos.get(p.id)
    if (!seus.length && !filme && !aberto) return []
    // O último sinal de cada aba diz se ela está à vista. Basta uma à vista.
    const abas = new Map<string, string>()
    for (const s of seus) if (DA_ABA.has(s.name) && s.doc && !abas.has(s.doc)) abas.set(s.doc, s.name)
    const oculta = abas.size > 0 && [...abas.values()].every(nome => nome === ESCONDEU)
    const sinal = seus.length ? ms(seus[0].created_at) : null
    const fez = seus.find(s => fraseDe(s.name))
    return [{
      id: p.id, email: p.email, pais: nomeDoPais(p.pais ?? seus.find(s => s.country)?.country ?? sinais.find(s => s.country && contaDaAba.get(s.session_id ?? '') === p.id)?.country), assinante: p.assinante, nova: agora - ms(p.created_at) < 24 * 60 * MIN,
      online: sinal !== null && !oculta && sinal >= agora - ONLINE_MS, oculta, sinal, tela: telaDe(seus),
      fez: fez ? { frase: fraseDe(fez.name)!, em: ms(fez.created_at) } : null, filme,
      pagamento: aberto ? { estado: aberto.estado, em: aberto.em, plano: aberto.plano } : null,
    }]
  })
  const peso = (p: PessoaAgora) => (p.pagamento && p.pagamento.estado !== 'voltou' ? 4 : 0) + (p.filme ? 2 : 0) + (p.online ? 1 : 0)
  pessoas.sort((a, b) => peso(b) - peso(a) || (b.sinal ?? 0) - (a.sinal ?? 0))
  const contadas = new Set<string>()
  for (const pessoa of pessoas) {
    if (!pessoa.online) continue
    const ultimo = daConta.get(pessoa.id)?.[0], pouso = ultimo?.session_id && sessoes.get(ultimo.session_id)
    if (!pouso || contadas.has(rede(pouso))) continue
    contadas.add(rede(pouso))
    soma(pessoa.tela)
  }
  const contas = contadas.size

  // De onde é, de onde veio e com que aparelho: o que se sabe de quem não tem cadastro.
  const quemE = (seus: Sinal[]) => {
    const pouso = sessoes.get(seus[0]?.session_id ?? '')
    return { pais: nomeDoPais(seus.find(s => s.country)?.country), origem: pouso ? nomeDaOrigem(landingSessionSourceClass(pouso, pouso.path)) : null, aparelho: aparelhoDe(seus) }
  }
  const noPagamento = new Set([...pagamentos].flatMap(([chave, p]) => (perfis.has(chave) || !p.sessao ? [] : [p.sessao])))
  let visitantes = 0
  const semCadastro: VisitanteAgora[] = []
  for (const [sessao, seus] of porChave(sinais.filter(s => !s.user_id), s => s.session_id)) {
    if (comConta.has(sessao) || deFora.has(sessao) || ms(seus[0].created_at) < agora - ONLINE_MS) continue
    const pouso = sessoes.get(sessao)
    if (!pouso || contadas.has(rede(pouso))) continue
    contadas.add(rede(pouso))
    const tela = telaDe(seus)
    visitantes++
    if (!noPagamento.has(sessao)) semCadastro.push({ ...quemE(seus), tela, sinal: ms(seus[0].created_at) })
    soma(tela)
  }
  semCadastro.sort((a, b) => b.sinal - a.sinal)

  const semConta = [...pagamentos].filter(([chave]) => !perfis.has(chave)).map(([, { sessao, ...p }]) => {
    const seus = sessao ? sinais.filter(s => s.session_id === sessao) : []
    return { ...p, ...quemE(seus), tela: telaDe(seus) }
  })
    .sort((a, b) => b.em - a.em)
  return {
    em: agora, contas, visitantes, semConta, semCadastro: semCadastro.slice(0, 8), pessoas,
    pagando: [...pagamentos.values()].filter(p => p.estado === 'aberto').length,
    filmes: dados.filmes ? pessoas.filter(p => p.filme).length : null,
    telas: [...telas].map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, 'pt-BR')),
  }
}

export function haQuanto(de: number, agora: number): string {
  const min = Math.floor(Math.max(0, agora - de) / MIN)
  return min < 1 ? 'agora' : min < 60 ? `há ${min} min` : min < 2880 ? `há ${Math.floor(min / 60)} h` : `há ${Math.floor(min / 1440)} dias`
}
