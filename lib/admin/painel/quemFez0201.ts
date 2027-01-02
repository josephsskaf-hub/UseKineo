import { isPayingPlan } from '@/app/api/admin/_shared/mrr'
import { isInternalEmail } from '@/lib/internalAccounts'
import { engineLabelFor } from '@/lib/engineLabel'
import { firstPaidSubscriptions } from '../fluxoPaisComprador'
import { nomeDoPlano } from '../pessoaTelaRegras'
import { COMECOU_FILME, DIA_MS, diaDe, ehPagamentoAberto, nomeDoPais } from './contas'

export type FilmeEntregue = {
  id: string; user_id: string; created_at: string; render_id: string | null; engine_used: string | null
  title: string | null; thumbnail_url: string | null; duration: number | null; nota: number | null
  email: string; plan: string | null; has_paid: boolean; video_credits: number | null; pais: string | null
}
export type SinalFilme = {
  name: string; user_id: string | null; session_id: string | null; created_at: string
  metadata: Record<string, unknown> | null
}
const REPRODUCAO = ['film_reveal_played_5s', 'film15_free_film_watched', 'result_video_value_sampled', 'video_ready_email_watched', 'film_return_watched']
const PLANOS = ['pricing_view', 'film_credit_plans_opened', 'second_film_plans_opened']
const PEDIDOS = [COMECOU_FILME, 'next_episode_generate_clicked', 'studio_simple_generate_clicked', 'kids_cartoon_generate_clicked', 'generate_started']
export const SINAIS_FILME = [
  ...REPRODUCAO, ...PLANOS, ...PEDIDOS, 'video_ready_viewed', 'premiere_ready_seen', 'video_shared', 'video_downloaded',
  'compose_submission_claim', 'generate_completed', 'video_generation_completed', 'render_wait_abandoned',
  'checkout_started', 'payment_success', 'subscription_invoice_paid', 'visit_page_seen', 'visit_tab_hidden',
]

function motorEntregue(valor: string | null) {
  const codigo = valor?.trim().toLowerCase() ?? ''
  if (/^(?:meta\/)?muse(?:[_-]?video)?[_-]?2(?:\/(?:image|text)-to-video)?$/.test(codigo) || codigo === 'muse') return 'Muse'
  if (['omni', 'gemini_omni_flash', 'gemini'].includes(codigo)) return 'Gemini'
  return engineLabelFor(null, codigo) ?? 'Motor não registrado'
}

type Acao = 'abriu' | 'viu' | 'baixou' | 'compartilhou' | 'pediu' | 'pronto' | 'planos' | 'pagamento' | 'pagou' | 'voltou' | 'saiu'
type Passo = { acao: Acao; em: number; frase: string }
export type CartaoFilme = {
  id: string; em: number; titulo: string; capa: string | null; segundos: number | null; nota: number | null
  motor: string; espera: number | null; saiuAntes: boolean; depois: Passo[]
  pessoa: { id: string; email: string; pais: string; nossa: false; assinante: boolean; plano: string | null; jaPagou: boolean; creditos: number | null }
}

function resumo(lista: CartaoFilme[]) {
  const pessoas = (acao: Acao) => new Set(lista.filter(f => f.depois.some(p => p.acao === acao)).map(f => f.pessoa.id)).size
  const tempos = lista.flatMap(f => f.espera === null ? [] : [f.espera]).sort((a, b) => a - b)
  const m = Math.floor(tempos.length / 2)
  return {
    filmes: lista.length, espera: !tempos.length ? null : tempos.length % 2 ? tempos[m] : (tempos[m - 1] + tempos[m]) / 2,
    viram: pessoas('viu'), baixaram: pessoas('baixou'), fizeram: pessoas('pronto'), abriram: pessoas('pagamento'), pagaram: pessoas('pagou'),
  }
}

const ms = Date.parse
const texto = (v: unknown) => typeof v === 'string' ? v : ''
const video = (e: SinalFilme) => texto(e.metadata?.video_id) || texto(e.metadata?.source_video_id)
const render = (e: SinalFilme) => texto(e.metadata?.render_id)
const tentativa = (e: SinalFilme) => texto(e.metadata?.attempt_id)
const sim = (v: unknown) => v === true || v === 'true'
const automatico = (m: SinalFilme['metadata']) => sim(m?.is_bot) || sim(m?.prefetch) || m?.ua_class === 'bot'

function porPessoa(filmes: FilmeEntregue[], eventos: SinalFilme[], corte: number, agora: number) {
  const sinais = eventos.sort((a, b) => ms(a.created_at) - ms(b.created_at))
  const pedidos = new Map<string, number>(), sessoes = new Map<string, string>()
  const renderDe = new Map<string, string>(), videoDe = new Map<string, string>()
  for (const e of sinais) {
    if (e.name === COMECOU_FILME && e.session_id) pedidos.set(e.session_id, ms(e.created_at))
    if (e.name === 'compose_submission_claim' && render(e) && e.session_id) sessoes.set(render(e), e.session_id)
    if (tentativa(e) && ['generate_completed', 'video_generation_completed', 'video_ready_viewed'].includes(e.name)) {
      if (render(e)) renderDe.set(tentativa(e), render(e))
      if (video(e)) videoDe.set(tentativa(e), video(e))
    }
  }
  const pagos = new Set(firstPaidSubscriptions(sinais.flatMap(e => e.user_id && ['payment_success', 'subscription_invoice_paid'].includes(e.name)
    ? [{ ...e, user_id: e.user_id }] : [])).map(e => e.created_at))
  const fila = filmes.map(f => {
    const em = ms(f.created_at), inicio = pedidos.get(sessoes.get(f.render_id ?? '') ?? '')
    return { f, em, inicio: inicio && inicio < em ? inicio : null }
  }).sort((a, b) => a.em - b.em)
  return fila.map(({ f, em, inicio }, i): CartaoFilme => {
    // As duas semanas têm o mesmo fechamento. Ações sem filme pertencem apenas à última entrega.
    const fim = em < corte ? corte : agora + 1
    const ate = Math.min(fila[i + 1]?.em ?? fim, fim)
    const depois = new Map<Acao, Passo>()
    function marcar(acao: Acao, quando: number, frase: string) {
      if (!depois.has(acao)) depois.set(acao, { acao, em: quando, frase })
    }
    let saiuAntes = false
    for (const e of sinais) {
      const t = ms(e.created_at), nome = e.name, m = e.metadata
      if (t >= fim) break
      if (t < em) {
        if (inicio && t >= inicio && nome === 'render_wait_abandoned' && (!render(e) || render(e) === f.render_id)) saiuAntes = true
        continue
      }
      const id = video(e) || videoDe.get(tentativa(e)), r = render(e) || renderDe.get(tentativa(e))
      const direto = id ? id === f.id : r ? r === f.render_id : false
      if (REPRODUCAO.includes(nome)) {
        if (direto) marcar('viu', t, nome === 'video_ready_email_watched' ? 'Viu pelo menos 3 s'
          : nome === 'film_return_watched' ? 'Viu o filme' : 'Viu pelo menos 5 s')
      } else if (nome === 'video_ready_viewed' || nome === 'premiere_ready_seen') {
        if (nome === 'premiere_ready_seen' && ((m?.kind && m.kind !== 'video') || (m?.surface && !['film', 'cartoon'].includes(texto(m.surface))))) continue
        if (direto || (nome === 'premiere_ready_seen' && !id && !r && !tentativa(e) && t < ate)) marcar('abriu', t, 'Abriu o filme')
      } else if (nome === 'video_downloaded' && direto) marcar('baixou', t, 'Baixou')
      else if (nome === 'video_shared' && direto) marcar('compartilhou', t, 'Compartilhou')
      else if (t < ate) {
        if (nome === 'visit_page_seen') {
          if (diaDe(t) !== diaDe(em)) marcar('voltou', t, 'Voltou outro dia')
          else depois.delete('saiu')
        }
        if (nome === 'visit_tab_hidden') marcar('saiu', t, 'Saiu da aba')
        if (PEDIDOS.includes(nome) && (nome === COMECOU_FILME || nome === 'next_episode_generate_clicked' || t - em > 20_000)) marcar('pediu', t, 'Pediu outro')
        if (PLANOS.includes(nome)) marcar('planos', t, 'Abriu os planos')
        if (ehPagamentoAberto(e)) marcar('pagamento', t, 'Abriu o pagamento')
        if (pagos.has(e.created_at) && ['payment_success', 'subscription_invoice_paid'].includes(nome)) marcar('pagou', t, 'Pagou')
      }
    }
    const proximo = fila[i + 1]
    if (proximo && proximo.em < fim && (proximo.inicio === null ? depois.has('pediu') : proximo.inicio >= em)) {
      marcar('pronto', proximo.em, 'Outro filme pronto')
    }
    if (depois.has('viu')) depois.delete('abriu')
    const assinante = isPayingPlan(f.plan)
    return {
      id: f.id, em, motor: motorEntregue(f.engine_used), espera: inicio ? (em - inicio) / 1000 : null, saiuAntes,
      titulo: f.title?.trim() || 'Sem título', capa: f.thumbnail_url, segundos: f.duration, nota: f.nota,
      pessoa: { id: f.user_id, email: f.email, pais: nomeDoPais(f.pais), nossa: false, assinante,
        plano: assinante ? nomeDoPlano(f.plan) : null, jaPagou: f.has_paid === true, creditos: f.video_credits },
      depois: [...depois.values()].sort((a, b) => a.em - b.em),
    }
  })
}

export function quemFez(filmes: FilmeEntregue[], sinais: SinalFilme[], agora: number) {
  const corte = agora - 7 * DIA_MS, desde = corte - 7 * DIA_MS
  const porConta = new Map<string, { filmes: FilmeEntregue[]; sinais: SinalFilme[] }>()
  const dono = new Map<string, string>()
  const testes = new Set<string>(), robos = new Set<string>(), pessoas = new Set<string>()
  for (const e of sinais) {
    if (!e.user_id || !(ms(e.created_at) >= desde - DIA_MS && ms(e.created_at) <= agora)) continue
    if (e.name === 'payment_success' && (e.metadata?.environment === 'Sandbox' || e.metadata?.stripe_livemode === false)) testes.add(e.user_id)
    if (sim(e.metadata?.prefetch)) continue
    if (automatico(e.metadata)) robos.add(e.user_id)
    else if (e.metadata?.is_bot === false || e.metadata?.is_bot === 'false' || REPRODUCAO.includes(e.name) || e.name === 'video_downloaded') pessoas.add(e.user_id)
  }
  for (const f of filmes) {
    if (!f.user_id || testes.has(f.user_id) || !f.email?.trim() || isInternalEmail(f.email) || /@usekineo\.com$/i.test(f.email.trim())) continue
    if (robos.has(f.user_id) && !pessoas.has(f.user_id)) continue
    if (!(ms(f.created_at) >= desde && ms(f.created_at) <= agora) || dono.has(f.id)) continue
    dono.set(f.id, f.user_id)
    if (!porConta.has(f.user_id)) porConta.set(f.user_id, { filmes: [], sinais: [] })
    porConta.get(f.user_id)!.filmes.push(f)
  }
  for (const e of sinais) {
    const m = e.metadata
    if (automatico(m) || m?.environment === 'Sandbox' || m?.stripe_livemode === false) continue
    if (!(ms(e.created_at) >= desde - DIA_MS && ms(e.created_at) <= agora)) continue
    const id = e.user_id || (e.name === 'video_ready_email_watched' && e.session_id === video(e) && dono.get(video(e)))
    if (id) porConta.get(id)?.sinais.push(e)
  }
  const todos = [...porConta.values()].flatMap(c => porPessoa(c.filmes, c.sinais, corte, agora))
  const lista = todos.filter(f => f.em >= corte).sort((a, b) => b.em - a.em)
  return { em: agora, lista, atual: resumo(lista), anterior: resumo(todos.filter(f => f.em < corte)),
    motores: ['Muse', 'Gemini'].map(motor => ({ motor, ...resumo(lista.filter(f => f.motor === motor)) })) }
}
export type QuemFez = ReturnType<typeof quemFez>
