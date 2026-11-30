'use client'
// KINEO-ATAQUE-CHECKOUT-3011 — a pergunta de 1 clique "O que faltou?" a quem volta da Stripe sem pagar.
//   · origem 'volta': na tela de cancelamento (cancel_url), com o plano e o ciclo da própria URL.
//   · origem 'retorno': em qualquer tela comercial (telaDeRetorno) quando GET /api/stripe/checkout/resume diz que há checkout
//     aberto e não pago — é por aqui que volta quem usou o "voltar" do navegador ou fechou a aba (28 de 34 em 14 dias).
// Uma vez por sessão de checkout (localStorage). Fecha com um clique (×) e nunca bloqueia a tela: na volta é um bloco da página;
// no retorno, uma faixa no topo do fluxo da página (nunca flutua por cima do botão de compra; a foto de 390 px mostrou o cartão
// flutuante cobrindo o Starter). Grava checkout_exit_reason { reason, tier, billing, surface }.
// "Quero testar antes" mostra o convite do filme grátis (quando a conta ainda o tem).
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import ConviteFilmeGratisAntes from '@/components/checkout/ConviteFilmeGratisAntes'
import {
  COPIA_SAIDA, EVENTOS_SAIDA, MOTIVOS_DE_SAIDA, PERGUNTA_SAIDA_LIGADA, TEXTO_LIVRE_MAX,
  chaveDaSessaoDeCheckout, diaDeBrasilia, limpaTextoLivre, linguaDaSaida, telaDeRetorno, type MotivoDeSaida,
} from '@/lib/growth/checkoutSaida3011'

type Sessao = { chave: string; tier: string | null; billing: string | null }
const FECHA_SOZINHO_MS = 2500

function jaPerguntado(chave: string): boolean {
  try { return localStorage.getItem(chave) !== null } catch { return true } // sem armazenamento, não arrisca perguntar duas vezes
}
function marcar(chave: string, valor: string) {
  try { localStorage.setItem(chave, valor) } catch { /* nada */ }
}
const CHAVE_HOJE = 'kineo:checkout-saida:hoje'
function perguntadoHoje(dia: string): boolean {
  try { return localStorage.getItem(CHAVE_HOJE) === dia } catch { return true }
}

export default function PerguntaSaidaCheckout({ origem, tier = null, billing = null, onMotivo }: {
  origem: 'volta' | 'retorno'; tier?: string | null; billing?: string | null; onMotivo?: (motivo: MotivoDeSaida) => void
}) {
  const pathname = usePathname()
  const lingua = linguaDaSaida(useInterfaceLanguage())
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [motivo, setMotivo] = useState<MotivoDeSaida | null>(null)
  const [texto, setTexto] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [fechado, setFechado] = useState(false)
  const [conviteNoCartao, setConviteNoCartao] = useState(false)
  const vista = useRef(false)

  useEffect(() => {
    if (!PERGUNTA_SAIDA_LIGADA) return
    const dia = diaDeBrasilia()
    if (origem === 'volta') {
      const chave = chaveDaSessaoDeCheckout({ tier, billing, dia })
      if (!jaPerguntado(chave)) setSessao({ chave, tier, billing })
      return
    }
    if (!telaDeRetorno(pathname) || !temCookieDeSessao(document.cookie)) { setSessao(null); return }
    if (perguntadoHoje(dia)) return // já perguntado hoje: nem consulta a retomada de novo (ela fala com a Stripe)
    const controle = new AbortController()
    void fetch('/api/stripe/checkout/resume', { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal: controle.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((o: { available?: boolean; tier?: string; billing?: string } | null) => {
        if (!o || o.available !== true) return
        const chave = chaveDaSessaoDeCheckout({ tier: o.tier ?? null, billing: o.billing ?? null, dia })
        if (!jaPerguntado(chave)) setSessao({ chave, tier: o.tier ?? null, billing: o.billing ?? null })
      })
      .catch(() => {})
    return () => controle.abort()
  }, [origem, tier, billing, pathname])

  useEffect(() => {
    if (!sessao || vista.current) return
    vista.current = true
    marcar(sessao.chave, 'vista') // uma vez por sessão de checkout: vista conta, mesmo sem resposta
    marcar(CHAVE_HOJE, diaDeBrasilia())
    void trackEvent(EVENTOS_SAIDA.perguntaVista, { surface: origem === 'volta' ? 'checkout_cancelled' : pathname, tier: sessao.tier, billing: sessao.billing, lang: lingua })
  }, [sessao, origem, pathname, lingua])

  // Depois da resposta o cartão some sozinho (2,5 s): nunca fica em cima da tela. Só fica aberto quando ele mesmo traz o convite.
  useEffect(() => {
    if (!enviado || conviteNoCartao) return
    const t = setTimeout(() => setFechado(true), FECHA_SOZINHO_MS)
    return () => clearTimeout(t)
  }, [enviado, conviteNoCartao])

  if (!sessao || fechado) return null
  const c = COPIA_SAIDA[lingua]
  const superficie = origem === 'volta' ? 'checkout_cancelled' : (pathname ?? 'retorno')
  const grava = (m: MotivoDeSaida, livre?: string) => {
    marcar(sessao.chave, m)
    void trackEvent(EVENTOS_SAIDA.motivo, { reason: m, tier: sessao.tier, billing: sessao.billing, surface: superficie, origin: origem, lang: lingua, ...(livre ? { text: livre } : {}) })
  }
  const escolhe = (m: MotivoDeSaida) => {
    setMotivo(m)
    onMotivo?.(m)
    if (m !== 'outro') { grava(m); setEnviado(true) }
    // "Quero testar antes": o convite vem no cartão só se a página ainda não mostra um (a /pricing já mostra; não repetir).
    if (m === 'testar_antes') setConviteNoCartao(!document.querySelector?.('[data-checkout-free-film-invite]:not([data-checkout-free-film-invite^="exit_"])'))
  }
  const fecha = () => {
    setFechado(true)
    if (!enviado) void trackEvent(EVENTOS_SAIDA.perguntaFechada, { surface: superficie, tier: sessao.tier, billing: sessao.billing, answered: false })
  }
  const caixa: React.CSSProperties = origem === 'retorno'
    ? { position: 'relative', margin: '8px auto', width: 'calc(100% - 16px)', maxWidth: 720 } // faixa no fluxo da página (como a da Black Friday): nunca cobre o botão de compra, em nenhuma largura
    : { margin: '16px auto 0', maxWidth: 560 }

  return (
    <section role="region" aria-label={c.titulo} lang={lingua} data-checkout-exit-question={origem}
      style={{ ...caixa, background: 'var(--card, #fff)', color: 'var(--text, #111)', border: '1px solid var(--border, #d9dde5)', borderRadius: 14, padding: origem === 'retorno' ? '10px 12px' : '14px 16px', textAlign: 'left' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <strong style={{ fontSize: 15 }}>{enviado ? c.obrigado : c.titulo}</strong>
        <button type="button" onClick={fecha} aria-label={c.fechar} data-checkout-exit-close=""
          style={{ border: 0, background: 'transparent', color: 'var(--muted, #555)', fontSize: 20, lineHeight: 1, cursor: 'pointer', padding: 4 }}>×</button>
      </div>
      {!enviado && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {MOTIVOS_DE_SAIDA.map((m) => (
            <button key={m} type="button" data-checkout-exit-reason={m} data-checkout-cancel-reason={m} /* a telemetria de objeção da tela de volta para de medir no clique */ aria-pressed={motivo === m} onClick={() => escolhe(m)}
              style={{ padding: origem === 'retorno' ? '6px 11px' : '8px 13px', borderRadius: 999, fontSize: 14, fontWeight: 600, cursor: 'pointer', color: 'var(--text, #111)', background: motivo === m ? 'var(--accent-soft, rgba(47,107,255,.12))' : 'transparent', border: '1px solid var(--border, #d9dde5)' }}>
              {c.motivos[m]}
            </button>
          ))}
        </div>
      )}
      {!enviado && motivo === 'outro' && (
        <form style={{ display: 'flex', gap: 8, marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); grava('outro', limpaTextoLivre(texto) || undefined); setEnviado(true) }}>
          <input value={texto} onChange={(e) => setTexto(e.target.value.slice(0, TEXTO_LIVRE_MAX))} maxLength={TEXTO_LIVRE_MAX} placeholder={c.outroDica} aria-label={c.outroDica}
            data-checkout-exit-text="" style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border, #d9dde5)', background: 'var(--bg, #fff)', color: 'var(--text, #111)', fontSize: 14 }} />
          <button type="submit" data-checkout-exit-send="" style={{ padding: '8px 14px', borderRadius: 10, border: 0, background: 'var(--accent, #2f6bff)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{c.enviar}</button>
        </form>
      )}
      {enviado && motivo === 'testar_antes' && conviteNoCartao && <ConviteFilmeGratisAntes superficie={`exit_${superficie}`} compacto aoDecidir={(ok) => { if (!ok) setConviteNoCartao(false) }} />}{/* sem direito ao convite, o cartão volta a fechar sozinho */}
    </section>
  )
}
