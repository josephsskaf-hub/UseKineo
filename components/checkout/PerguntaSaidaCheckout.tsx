'use client'

import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'
// KINEO-ATAQUE-CHECKOUT-3011 — a pergunta de 1 clique "O que faltou?" a quem volta da Stripe sem pagar.
//   · origem 'volta': na tela de cancelamento (cancel_url), com o plano e o ciclo da própria URL.
//   · origem 'retorno': em qualquer tela comercial (telaDeRetorno) quando GET /api/stripe/checkout/resume diz que há checkout
//     aberto e não pago — é por aqui que volta quem usou o "voltar" do navegador ou fechou a aba (28 de 34 em 14 dias).
//     KINEO-CONVERSAO-A-0112 [dono 01/12 ~19:28 "A: conversão primeiro"]: (1) toda tela comercial, home incluída; (2) a rota
//     é consultada com surface=exit_question, que não se cala pelo "x" do banner nem pelo filme grátis pendente; (3) o
//     "voltar" do navegador restaura a página do bfcache sem rodar efeito: o pageshow persisted consulta de novo; (4) quem
//     comprou sem conta é perguntado pela marca local do clique de compra (CHAVE_CHECKOUT_ABERTO, 24 h), apagada no sucesso.
// Uma vez por sessão de checkout (localStorage). Fecha com um clique (×) e nunca bloqueia a tela: na volta é um bloco da página;
// no retorno, uma faixa no topo do fluxo da página (nunca flutua por cima do botão de compra; a foto de 390 px mostrou o cartão
// flutuante cobrindo o Starter). Grava checkout_exit_reason { reason, tier, billing, surface }.
// "Quero testar antes" mostra o convite do filme grátis (quando a conta ainda o tem).
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import { withCheckoutSession } from '@/lib/growth/checkoutResumeSession'
import ConviteFilmeGratisAntes from '@/components/checkout/ConviteFilmeGratisAntes'
import {
  COPIA_SAIDA, EVENTOS_SAIDA, MOTIVOS_DE_SAIDA, PERGUNTA_SAIDA_LIGADA, TEXTO_LIVRE_MAX,
  chaveDaSessaoDeCheckout, diaDeBrasilia, limpaTextoLivre, linguaDaSaida, telaDeRetorno, type MotivoDeSaida,
  CHAVE_CHECKOUT_ABERTO, SUPERFICIE_DA_PERGUNTA, leCheckoutAberto, marcaCheckoutAberto,
  CHAVE_SEM_CHECKOUT, chaveDoPlanoPerguntado, planoEmDescanso, podePularAConsulta, telaApagaAMarca,
} from '@/lib/growth/checkoutSaida3011'
import { marcarPerguntaVista0912, podeMostrarAgora0912 } from '@/lib/growth/umaSuperficie0912' // KINEO-UMA-SUPERFICIE-0912

type Sessao = { chave: string; tier: string | null; billing: string | null }
const FECHA_SOZINHO_MS = 2500

function jaPerguntado(chave: string): boolean {
  try { return localStorage.getItem(chave) !== null } catch { return true } // sem armazenamento, não arrisca perguntar duas vezes
}
function marcar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor) } catch { /* nada */ }
}
/** KINEO-CONVERSAO-A-0112 — além da chave do dia, o plano + ciclo descansa 7 dias depois de perguntado (revisor 01/12, achado 3). */
function podePerguntar(chave: string, tier: string | null, billing: string | null): boolean {
  if (jaPerguntado(chave)) return false
  try { return !planoEmDescanso(localStorage.getItem(chaveDoPlanoPerguntado(tier, billing))) } catch { return false }
}
function apagaMarca() {
  try { localStorage.removeItem(CHAVE_CHECKOUT_ABERTO) } catch { /* nada */ }
}
function lerMarca(): { tier: string; billing: string; at: number } | null {
  try { return leCheckoutAberto(localStorage.getItem(CHAVE_CHECKOUT_ABERTO)) } catch { return null }
}
function lerSessao(chave: string): string | null {
  try { return sessionStorage.getItem(chave) } catch { return null }
}
function gravarSessao(chave: string, valor: string | null) {
  try { if (valor === null) sessionStorage.removeItem(chave); else sessionStorage.setItem(chave, valor) } catch { /* nada */ }
}
const CHAVE_HOJE = 'kineo:checkout-saida:hoje'
function perguntadoHoje(dia: string): boolean {
  try { return localStorage.getItem(CHAVE_HOJE) === dia } catch { return true }
}

export default function PerguntaSaidaCheckout({ origem, tier = null, billing = null, onMotivo }: {
  origem: 'volta' | 'retorno'; tier?: string | null; billing?: string | null; onMotivo?: (motivo: MotivoDeSaida) => void
}) {
  const pathname = usePathname()
  const coordenada = useTelaCoordenada() && origem === 'retorno'
  const lingua = linguaDaSaida(useInterfaceLanguage())
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [motivo, setMotivo] = useState<MotivoDeSaida | null>(null)
  const [texto, setTexto] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [fechado, setFechado] = useState(false)
  const [conviteNoCartao, setConviteNoCartao] = useState(false)
  const [gravacao, setGravacao] = useState<'livre' | 'enviando' | 'falhou'>('livre')
  const emVoo = useRef(false)
  const terminou = useRef(false)
  const tentativa = useRef<{ id: string; motivo: MotivoDeSaida; escolhaSalva: boolean } | null>(null)
  const reenvio = useRef<(() => void) | null>(null)
  const vista = useRef(false)
  const [voltaDoHistorico, setVoltaDoHistorico] = useState(0)

  // KINEO-CONVERSAO-A-0112 — só na montagem global (retorno): o "voltar" do navegador a partir da Stripe restaura a página do
  // bfcache sem mudar o pathname e sem rodar efeito; o pageshow persisted força a consulta de novo. E o clique num link direto
  // de compra (<a href="/api/stripe/checkout?…">) grava a marca local (os botões gravam em useCheckoutLaunch).
  useEffect(() => {
    if (origem !== 'retorno' || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
    const aoMostrar = (e: PageTransitionEvent) => { if (e.persisted) setVoltaDoHistorico((n) => n + 1) }
    const aoClicar = (e: MouseEvent) => {
      const alvo = e.target as Element | null
      const a = typeof alvo?.closest === 'function' ? alvo.closest('a[href]') : null
      if (a && !a.getAttribute('href')?.includes('film_complete=')) marcaCheckoutAberto(a.getAttribute('href'))
    }
    window.addEventListener('pageshow', aoMostrar)
    document.addEventListener('click', aoClicar, true)
    return () => { window.removeEventListener('pageshow', aoMostrar); document.removeEventListener('click', aoClicar, true) }
  }, [origem])

  useEffect(() => {
    if (!PERGUNTA_SAIDA_LIGADA) return
    const dia = diaDeBrasilia()
    if (origem === 'volta') {
      // Na tela de volta só vale a chave do dia: a pergunta é a porta da resposta de preço (o plano mais barato), e o descanso de
      // 7 dias a esconderia de quem tentou de novo outro dia (revisor 01/12, 2ª volta, achado A).
      if (!podeMostrarAgora0912('exit_question_volta')) return // KINEO-UMA-SUPERFICIE-0912: nunca uma 2ª pergunta de saída na mesma visita
      const chave = chaveDaSessaoDeCheckout({ tier, billing, dia })
      if (!jaPerguntado(chave)) setSessao({ chave, tier, billing })
      return
    }
    // Pagou (/checkout/success, /checkout/guest do visitante) ou foi mandado ao cadastro antes da Stripe (/signup, /login):
    // a marca local some — nenhuma pergunta depois de uma compra, nem a quem não chegou a ver o pagamento (revisor 01/12).
    if (telaApagaAMarca(pathname)) apagaMarca()
    if (pathname === '/film-complete' || (pathname === '/pricing' && typeof window !== 'undefined' && new URLSearchParams(window.location?.search).has('film_complete'))) {
      apagaMarca()
      setSessao(null)
      return
    }
    if (!telaDeRetorno(pathname)) { setSessao(null); return }
    // O checkout nem abriu (nosso servidor falhou e voltou com ?checkout_error=): a culpa é nossa, não se pergunta "o que faltou?".
    if (typeof window !== 'undefined' && typeof window.location?.search === 'string' && new URLSearchParams(window.location.search).has('checkout_error')) {
      apagaMarca()
      return
    }
    // KINEO-UMA-SUPERFICIE-0912 — logo depois da Stripe (nesta aba) o banner de retomada é a única superfície; nem consulta.
    if (!podeMostrarAgora0912('exit_question_retorno')) return
    if (perguntadoHoje(dia)) return // já perguntado hoje: nem consulta a retomada de novo (ela fala com a Stripe)
    const aberto = lerMarca()
    if (!temCookieDeSessao(document.cookie)) {
      // Sem conta a rota não tem o que consultar (responde 401): vale a marca local do clique de compra, e nenhum pedido sai.
      if (!aberto) return
      const chave = chaveDaSessaoDeCheckout({ tier: aberto.tier, billing: aberto.billing, dia })
      if (podePerguntar(chave, aberto.tier, aberto.billing)) setSessao({ chave, tier: aberto.tier, billing: aberto.billing })
      return
    }
    // "Sem checkout aberto" há menos de 10 min nesta aba e nenhum clique de compra depois disso: não consulta de novo.
    if (podePularAConsulta(lerSessao(CHAVE_SEM_CHECKOUT), aberto?.at ?? null)) return
    const controle = new AbortController()
    // A hora do atalho é a da SAÍDA da consulta: um clique de compra durante a consulta é mais novo e anula o atalho (revisor, B).
    const inicio = Date.now()
    void withCheckoutSession(controle.signal, () => fetch(`/api/stripe/checkout/resume?surface=${SUPERFICIE_DA_PERGUNTA}`, { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal: controle.signal }))
      .then((r) => (r?.ok ? r.json() : null))
      .then((o: { available?: boolean; tier?: string; billing?: string; reason?: string; filmComplete?: unknown } | null) => {
        if (controle.signal.aborted || o?.filmComplete) return
        if (!o || o.available !== true) {
          // Só respostas firmes viram atalho; falha passageira (perfil ou cobrança indisponível) consulta de novo na próxima tela.
          if (o && (o.reason === 'none' || o.reason === 'stale' || o.reason === 'already_subscribed')) gravarSessao(CHAVE_SEM_CHECKOUT, String(inicio))
          return
        }
        gravarSessao(CHAVE_SEM_CHECKOUT, null)
        const chave = chaveDaSessaoDeCheckout({ tier: o.tier ?? null, billing: o.billing ?? null, dia })
        if (podePerguntar(chave, o.tier ?? null, o.billing ?? null)) setSessao({ chave, tier: o.tier ?? null, billing: o.billing ?? null })
      })
      .catch(() => {})
    return () => controle.abort()
  }, [origem, tier, billing, pathname, voltaDoHistorico])

  const mostrar = useMensagem('convite', !!sessao && !fechado)
  useEffect(() => {
    if (!mostrar || !sessao || vista.current) return
    vista.current = true
    marcar(sessao.chave, 'vista') // uma vez por sessão de checkout: vista conta, mesmo sem resposta
    marcarPerguntaVista0912() // KINEO-UMA-SUPERFICIE-0912: uma pergunta por visita (aba)
    marcar(CHAVE_HOJE, diaDeBrasilia())
    marcar(chaveDoPlanoPerguntado(sessao.tier, sessao.billing), String(Date.now())) // o plano + ciclo descansa 7 dias
    apagaMarca() // perguntado: a marca local cumpriu o papel
    void trackEvent(EVENTOS_SAIDA.perguntaVista, { surface: origem === 'volta' ? 'checkout_cancelled' : pathname, tier: sessao.tier, billing: sessao.billing, lang: lingua })
  }, [sessao, origem, pathname, lingua, mostrar])

  // Depois da resposta o cartão some sozinho (2,5 s): nunca fica em cima da tela. Só fica aberto quando ele mesmo traz o convite.
  useEffect(() => {
    if (!enviado || conviteNoCartao) return
    const t = setTimeout(() => setFechado(true), FECHA_SOZINHO_MS)
    return () => clearTimeout(t)
  }, [enviado, conviteNoCartao])

  if (!mostrar || !sessao || fechado) return null
  const c = COPIA_SAIDA[lingua]
  const superficie = origem === 'volta' ? 'checkout_cancelled' : (pathname ?? 'retorno')
  async function grava(m: MotivoDeSaida, livre?: string, finalizar = true) {
    if (!sessao || emVoo.current || terminou.current) return
    emVoo.current = true
    setMotivo(m)
    setGravacao('enviando')
    reenvio.current = () => { void grava(m, livre, finalizar) }
    try {
      if (!tentativa.current || tentativa.current.motivo !== m) {
        tentativa.current = { id: crypto.randomUUID(), motivo: m, escolhaSalva: false }
      }
      const atual = tentativa.current
      const dados = { reason: m, tier: sessao.tier, billing: sessao.billing, surface: superficie, origin: origem, lang: lingua, receipt_id: atual.id }
      const persistir = async (nome: string, campos: Record<string, unknown>) => {
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          return await Promise.race([trackEvent(nome, campos), new Promise<false>(resolve => { timer = setTimeout(() => resolve(false), 10000) })])
        } finally {
          clearTimeout(timer)
        }
      }
      if (!atual.escolhaSalva) {
        atual.escolhaSalva = await persistir(EVENTOS_SAIDA.escolha, dados)
        if (!atual.escolhaSalva) { setGravacao('falhou'); return }
      }
      if (finalizar) {
        const salvo = await persistir(EVENTOS_SAIDA.motivo, { ...dados, ...(livre ? { text: livre } : {}) })
        if (!salvo) { setGravacao('falhou'); return }
        if (terminou.current) return
        terminou.current = true
        marcar(sessao.chave, m)
        setEnviado(true)
        onMotivo?.(m)
        if (m === 'testar_antes') setConviteNoCartao(!document.querySelector?.('[data-checkout-free-film-invite]:not([data-checkout-free-film-invite^="exit_"])'))
      }
      setGravacao('livre')
      reenvio.current = null
    } catch {
      setGravacao('falhou')
    } finally {
      emVoo.current = false
    }
  }
  const escolhe = (m: MotivoDeSaida) => { void grava(m, undefined, m !== 'outro') }
  const fecha = () => {
    terminou.current = true
    setFechado(true)
    if (!enviado) void trackEvent(EVENTOS_SAIDA.perguntaFechada, { surface: superficie, tier: sessao.tier, billing: sessao.billing, ...(gravacao === 'livre' ? { answered: false } : { save_state: gravacao }) })
  }
  const caixa: React.CSSProperties = origem === 'retorno'
    ? { position: 'relative', margin: '8px auto', width: 'calc(100% - 16px)', maxWidth: 720 } // faixa no fluxo da página (como a da Black Friday): nunca cobre o botão de compra, em nenhuma largura
    : { margin: '16px auto 0', maxWidth: 560 }

  return (
    <section role="region" aria-label={c.titulo} lang={lingua} data-checkout-exit-question={origem}
      data-maestro-strip={coordenada ? 'question' : undefined}
      style={coordenada ? undefined : { ...caixa, background: 'var(--card, #fff)', color: 'var(--text, #111)', border: '1px solid var(--border, #d9dde5)', borderRadius: 14, padding: origem === 'retorno' ? '10px 12px' : '14px 16px', textAlign: 'left' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <strong style={{ fontSize: 15 }}>{enviado ? c.obrigado : c.titulo}</strong>
        <button type="button" onClick={fecha} aria-label={c.fechar} data-checkout-exit-close=""
          style={{ border: 0, background: 'transparent', color: 'var(--muted, #555)', fontSize: 20, lineHeight: 1, cursor: 'pointer', padding: 4 }}>×</button>
      </div>
      {!enviado && gravacao === 'enviando' && <p role="status">{lingua === 'pt' ? 'Salvando…' : 'Saving…'}</p>}
      {!enviado && gravacao === 'falhou' && (
        <p role="status">
          {lingua === 'pt' ? 'A gravação não foi confirmada. ' : 'Saving wasn’t confirmed. '}
          <button type="button" data-checkout-exit-retry="" style={{ minHeight: 44, textDecoration: 'underline', fontWeight: 600 }} onClick={() => reenvio.current?.()}>{lingua === 'pt' ? 'Tentar de novo' : 'Try again'}</button>
        </p>
      )}
      {!enviado && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {MOTIVOS_DE_SAIDA.map((m) => (
            <button key={m} type="button" data-checkout-exit-reason={m} data-checkout-cancel-reason={m} /* a telemetria de objeção da tela de volta para de medir no clique */ disabled={gravacao !== 'livre'} aria-pressed={motivo === m} onClick={() => escolhe(m)}
              style={{ padding: origem === 'retorno' ? '6px 11px' : '8px 13px', borderRadius: 999, fontSize: 14, fontWeight: 600, cursor: 'pointer', color: 'var(--text, #111)', background: motivo === m ? 'var(--accent-soft, rgba(47,107,255,.12))' : 'transparent', border: '1px solid var(--border, #d9dde5)' }}>
              {c.motivos[m]}
            </button>
          ))}
        </div>
      )}
      {!enviado && motivo === 'outro' && (
        <form style={{ display: 'flex', gap: 8, marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); void grava('outro', limpaTextoLivre(texto) || undefined) }}>
          <input disabled={gravacao !== 'livre'} value={texto} onChange={(e) => setTexto(e.target.value.slice(0, TEXTO_LIVRE_MAX))} maxLength={TEXTO_LIVRE_MAX} placeholder={c.outroDica} aria-label={c.outroDica}
            data-checkout-exit-text="" style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border, #d9dde5)', background: 'var(--bg, #fff)', color: 'var(--text, #111)', fontSize: 14 }} />
          <button type="submit" disabled={gravacao !== 'livre'} data-checkout-exit-send="" style={{ padding: '8px 14px', borderRadius: 10, border: 0, background: 'var(--accent, #2f6bff)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{c.enviar}</button>
        </form>
      )}
      {enviado && motivo === 'testar_antes' && conviteNoCartao && <ConviteFilmeGratisAntes superficie={`exit_${superficie}`} compacto aoDecidir={(ok) => { if (!ok) setConviteNoCartao(false) }} />}{/* sem direito ao convite, o cartão volta a fechar sozinho */}
    </section>
  )
}
