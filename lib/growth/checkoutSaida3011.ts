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
  motivo: 'checkout_exit_reason',
  perguntaFechada: 'checkout_exit_question_closed',
  conviteVisto: 'checkout_free_film_invite_shown',
  conviteClicado: 'checkout_free_film_invite_clicked',
} as const

/** Texto livre de "Outro motivo": curto, uma linha, sem e-mail, link, telefone nem @usuário (não guardamos dado pessoal). */
export const TEXTO_LIVRE_MAX = 140
export function limpaTextoLivre(texto: unknown): string {
  if (typeof texto !== 'string') return ''
  return texto
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\S+@\S+\.\S+/g, '[email]')
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[link]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]')
    .replace(/(^|\s)@[\w.]{2,}/g, (_, antes: string) => antes + '[user]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TEXTO_LIVRE_MAX)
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

/** Telas onde a pergunta global aparece quando há checkout aberto e não pago (de onde o checkout sai e para onde a pessoa volta). */
const TELAS_DE_RETORNO = ['/pricing', '/studio', '/create', '/library', '/my-videos', '/history', '/kids-cartoon', '/ads']
export function telaDeRetorno(pathname: string | null | undefined): boolean {
  const p = String(pathname ?? '')
  if (p.startsWith('/checkout/')) return false // a tela de volta tem a própria pergunta; a de sucesso nunca pergunta
  return TELAS_DE_RETORNO.some((t) => p === t || p.startsWith(t + '/'))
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
