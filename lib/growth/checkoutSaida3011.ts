// KINEO-ATAQUE-CHECKOUT-3011 [dono 30/11: "Sim pode ser tudo junto"] — descobrir por que as pessoas não pagam.
// Medido em 30/11 (14 dias, banco de produção): 34 pessoas abriram o checkout e só 6 chegaram à tela de volta da Stripe
// (/checkout/cancelled). A pergunta antiga dali (KINEO-CANCEL-REASON-2026-08-03) teve 0 respostas. Quase todo mundo sai pelo
// "voltar" do navegador ou fecha a aba, então a pergunta aparece nos DOIS caminhos de volta: na tela de cancelamento e em
// qualquer tela comercial a que a pessoa volte com um checkout aberto e não pago (o mesmo /api/stripe/checkout/resume do banner
// de retomada). Junto, quem ainda tem o filme grátis e nenhum filme pronto é convidado a fazê-lo antes de decidir; a compra
// continua visível e clicável ("o botão de compra nunca se esconde antes do 1º filme", CLAUDE.md).
// MÓDULO PURO: sem React, sem rede, sem preço (nenhum valor de dinheiro aparece aqui).

/** Interruptores: false desliga cada peça sem tirar código. */
export const PERGUNTA_SAIDA_LIGADA = true
export const CONVITE_GRATIS_LIGADO = true

export const MOTIVOS_DE_SAIDA = ['preco', 'testar_antes', 'so_olhando', 'outro'] as const
export type MotivoDeSaida = (typeof MOTIVOS_DE_SAIDA)[number]

export type Lingua = 'pt' | 'en'
/** Português para pt-*; o resto, inglês (a Stripe já abre na língua do país; aqui seguimos a interface). */
export function linguaDaSaida(interfaceLanguage: string | null | undefined): Lingua {
  return String(interfaceLanguage ?? '').toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

export const COPIA_SAIDA: Readonly<Record<Lingua, {
  titulo: string; motivos: Readonly<Record<MotivoDeSaida, string>>; outroDica: string; enviar: string; fechar: string; obrigado: string
}>> = {
  en: {
    titulo: 'What was missing?',
    motivos: { preco: 'Price', testar_antes: 'I want to try it first', so_olhando: 'Just looking', outro: 'Other reason' },
    outroDica: 'Tell us in a few words (optional)', enviar: 'Send', fechar: 'Close', obrigado: 'Thanks, that helps.',
  },
  pt: {
    titulo: 'O que faltou?',
    motivos: { preco: 'Preço', testar_antes: 'Quero testar antes', so_olhando: 'Só estava olhando', outro: 'Outro motivo' },
    outroDica: 'Conte em poucas palavras (opcional)', enviar: 'Enviar', fechar: 'Fechar', obrigado: 'Obrigado, isso ajuda.',
  },
}

export const COPIA_CONVITE: Readonly<Record<Lingua, { titulo: string; texto: string; botao: string; comIdeia: string }>> = {
  en: {
    titulo: 'Make your free film before you decide',
    texto: 'Your first film is still free. See the result on your own idea, then pick a plan if you like it.',
    botao: 'Make my free film', comIdeia: 'Your last idea is already filled in.',
  },
  pt: {
    titulo: 'Faça seu filme grátis antes de decidir',
    texto: 'Seu primeiro filme ainda é grátis. Veja o resultado com a sua ideia e escolha um plano se gostar.',
    botao: 'Fazer meu filme grátis', comIdeia: 'Sua última ideia já vem preenchida.',
  },
}

/** Nomes dos eventos (o /api/events aceita; nenhum é do servidor). */
export const EVENTOS_SAIDA = {
  perguntaVista: 'checkout_exit_question_shown',
  escolha: 'checkout_exit_option_selected',
  motivo: 'checkout_exit_reason',
  perguntaFechada: 'checkout_exit_question_closed',
  conviteVisto: 'checkout_free_film_invite_shown',
  conviteClicado: 'checkout_free_film_invite_clicked',
} as const

/** Texto livre de "Outro motivo": curto, uma linha, sem e-mail, link, telefone nem @usuário (não guardamos dado pessoal). */
export const TEXTO_LIVRE_MAX = 140
export function limpaTextoLivre(texto: unknown, limit: 140 | 160 = TEXTO_LIVRE_MAX): string {
  if (typeof texto !== 'string') return ''
  return texto
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\S+@\S+\.\S+/g, '[email]')
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[link]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]')
    .replace(/(^|\s)@[\w.]{2,}/g, (_, antes: string) => antes + '[user]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit)
}

/** Uma vez por sessão de checkout. A tela de volta (cancel_url) não recebe o id da sessão e a rota de retomada devolve sempre o mesmo
 *  resumeUrl ('/api/stripe/checkout/resume?go=1'), então as DUAS origens usam a mesma chave: plano + ciclo + dia (Brasília). Quem responde
 *  na tela de volta não é perguntado de novo ao voltar ao /pricing no mesmo dia (revisor independente 30/11, achados 2 e 3). */
export function diaDeBrasilia(agora: Date = new Date()): string {
  return new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10)
}
export function chaveDaSessaoDeCheckout(parte: { tier?: string | null; billing?: string | null; dia: string }): string {
  const base = `${parte.tier ?? '?'}|${parte.billing ?? '?'}|${parte.dia}`
  let h = 5381
  for (let i = 0; i < base.length; i++) h = ((h * 33) ^ base.charCodeAt(i)) >>> 0
  return 'kineo:checkout-saida:' + h.toString(36)
}

/** Onde a pergunta global NÃO aparece. KINEO-CONVERSAO-A-0112 [dono 01/12 ~19:28 "A: conversão primeiro"]: era uma lista de
 *  telas PERMITIDAS (/pricing, /studio, /create…) e a home ficava fora — medido 30 dias: quem volta com checkout aberto volta mais
 *  para a home (9 pessoas), /studio/create (11), /studio/previa (6), /film-complete (3) e páginas de nicho. Agora é a MESMA régua do
 *  banner de retomada (CheckoutResumeBanner): toda tela, menos login/cadastro, as telas do próprio checkout (a de volta tem a
 *  pergunta dela; a de sucesso nunca pergunta), as não comerciais e as de leitura (/v, /admin, /unsubscribe). */
const TELAS_SEM_PERGUNTA = [
  '/login', '/signup', '/forgot-password', '/reset-password', '/auth', '/checkout', '/v', '/admin', '/unsubscribe',
  '/go', '/support', '/contact', '/privacy', '/terms', '/film-complete',
]
export function telaDeRetorno(pathname: string | null | undefined): boolean {
  const p = String(pathname ?? '')
  if (!p.startsWith('/')) return false
  return !TELAS_SEM_PERGUNTA.some((t) => p === t || p.startsWith(t + '/'))
}

/** A rota de retomada ignora, para a PERGUNTA, o "x" do banner e o adiamento do filme grátis (os dois calam o banner de compra,
 *  não uma pergunta de 1 clique). Medido 14 dias: 24 "x" no banner; e o trial com filme grátis pendente é a coorte que mais abre
 *  o checkout sem pagar. */
export const SUPERFICIE_DA_PERGUNTA = 'exit_question' as const

/** Marca local de checkout aberto: quem compra SEM conta (checkout de visitante) não tem o que a rota de retomada consultar.
 *  O clique de compra grava plano + ciclo + hora; a tela de sucesso apaga; ao voltar ao site sem pagar (aba nova ou o "voltar" do
 *  navegador), a pergunta aparece. Vale 24 h. Só o necessário: nada de e-mail, id de sessão nem preço. */
export const CHAVE_CHECKOUT_ABERTO = 'kineo:checkout-saida:aberto'
export const VALIDADE_DO_CHECKOUT_ABERTO_MS = 24 * 3600_000
const PLANOS = new Set(['starter', 'basic', 'pro', 'business', 'autopilot'])
export function planoDoLinkDeCheckout(href: string | null | undefined, base = 'https://www.usekineo.com'): { tier: string; billing: string } | null {
  if (typeof href !== 'string' || !href) return null
  let u: URL
  try { u = new URL(href, base) } catch { return null }
  if (u.pathname !== '/api/stripe/checkout') return null
  const tier = String(u.searchParams.get('tier') ?? '').toLowerCase()
  if (!PLANOS.has(tier)) return null
  return { tier, billing: u.searchParams.get('billing') === 'annual' ? 'annual' : 'monthly' }
}
export function valorDoCheckoutAberto(plano: { tier: string; billing: string }, agora: number = Date.now()): string {
  return JSON.stringify({ tier: plano.tier, billing: plano.billing, at: agora })
}
export function leCheckoutAberto(raw: string | null | undefined, agora: number = Date.now()): { tier: string; billing: string; at: number } | null {
  if (!raw) return null
  try {
    const o = JSON.parse(raw) as { tier?: unknown; billing?: unknown; at?: unknown }
    if (typeof o.tier !== 'string' || !PLANOS.has(o.tier) || typeof o.at !== 'number') return null
    if (agora - o.at < 0 || agora - o.at > VALIDADE_DO_CHECKOUT_ABERTO_MS) return null
    return { tier: o.tier, billing: o.billing === 'annual' ? 'annual' : 'monthly', at: o.at }
  } catch { return null }
}
/** Telas que APAGAM a marca: todo /checkout/* menos a tela de volta (sucesso do assinante, /checkout/guest do visitante que
 *  pagou, /checkout/item…) e login/cadastro (o servidor mandou a pessoa se cadastrar: ela nem chegou à Stripe). Revisor 01/12. */
export function telaApagaAMarca(pathname: string | null | undefined): boolean {
  const p = String(pathname ?? '')
  if (p === '/checkout/cancelled' || p.startsWith('/checkout/cancelled/')) return false
  return ['/checkout', '/login', '/signup', '/auth'].some((t) => p === t || p.startsWith(t + '/'))
}

/** Descanso depois de perguntar: o mesmo plano + ciclo não é perguntado de novo por 7 dias, em nenhuma tela (a chave diária
 *  sozinha virava "uma vez por dia por 30 dias", o tempo que a rota de retomada guarda a sessão). Revisor 01/12, achado 3. */
export const PREFIXO_PLANO_PERGUNTADO = 'kineo:checkout-saida:plano:'
export const DESCANSO_DA_PERGUNTA_MS = 7 * 24 * 3600_000
export function chaveDoPlanoPerguntado(tier: string | null | undefined, billing: string | null | undefined): string {
  return `${PREFIXO_PLANO_PERGUNTADO}${tier ?? '?'}|${billing ?? '?'}`
}
export function planoEmDescanso(raw: string | null | undefined, agora: number = Date.now()): boolean {
  const at = Number(raw)
  return Number.isFinite(at) && at > 0 && agora - at >= 0 && agora - at < DESCANSO_DA_PERGUNTA_MS
}

/** "Sem checkout aberto" vale 10 min na aba (sessionStorage): a rota fala com a Stripe e a pergunta passou a valer em quase toda
 *  tela. Um clique de compra MAIS NOVO que essa resposta anula o atalho (a pessoa foi à Stripe e voltou). Revisor 01/12, achado 4. */
export const CHAVE_SEM_CHECKOUT = 'kineo:checkout-saida:sem-checkout'
export const ATALHO_SEM_CHECKOUT_MS = 10 * 60_000
export function podePularAConsulta(semCheckoutEm: string | null | undefined, marcaEm: number | null | undefined, agora: number = Date.now()): boolean {
  const at = Number(semCheckoutEm)
  if (!Number.isFinite(at) || at <= 0 || agora - at < 0 || agora - at >= ATALHO_SEM_CHECKOUT_MS) return false
  return !(typeof marcaEm === 'number' && marcaEm >= at)
}
/** Chamado no clique de compra (useCheckoutLaunch e links diretos). Nunca lança. */
export function marcaCheckoutAberto(href: string | null | undefined): void {
  const plano = planoDoLinkDeCheckout(href, typeof window !== 'undefined' ? window.location.origin : undefined)
  if (!plano) return
  try { window.localStorage.setItem(CHAVE_CHECKOUT_ABERTO, valorDoCheckoutAberto(plano)) } catch { /* nada */ }
}
export function apagaCheckoutAberto(): void {
  try { window.localStorage.removeItem(CHAVE_CHECKOUT_ABERTO) } catch { /* nada */ }
}

/** O convite aparece só com prova do servidor: o filme grátis ainda disponível e nenhum filme entregue. */
export function deveConvidarAoFilmeGratis(creditos: unknown, filmeGratisDisponivel: (payload: unknown) => boolean): boolean {
  if (!creditos || typeof creditos !== 'object') return false
  const entregues = (creditos as { filmsDelivered?: unknown }).filmsDelivered
  return typeof entregues === 'number' && entregues === 0 && filmeGratisDisponivel(creditos)
}

/** O título que /api/videos devolve quando não há ideia ("Untitled Short") não é ideia: o editor abre vazio. */
export function ultimaIdeiaUtil(titulo: unknown): string {
  const t = typeof titulo === 'string' ? titulo.replace(/\s+/g, ' ').trim() : ''
  return /^untitled\b/i.test(t) ? '' : t
}
/** Para o editor do Film, com a última ideia (se houver) e a campanha que mede o convite. */
export const CAMPANHA_CONVITE = 'checkout_gratis_antes'
export function hrefDoConvite(ultimaIdeia: string | null | undefined): string {
  const q = new URLSearchParams({ intent_campaign: CAMPANHA_CONVITE })
  const ideia = ultimaIdeiaUtil(ultimaIdeia)
  if (ideia && !/^https?:\/\//i.test(ideia)) q.set('ideia', ideia.slice(0, 2000))
  return '/create/film?' + q.toString()
}
