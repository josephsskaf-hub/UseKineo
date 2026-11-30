'use client'
// KINEO-ATAQUE-CHECKOUT-3011 — "Faça seu filme grátis antes de decidir". Na tela de planos, na volta da Stripe e na resposta
// "Quero testar antes". Só aparece com prova do servidor (GET /api/credits: filme grátis disponível e nenhum filme entregue);
// visitante e conta sem a prova não veem nada. A compra continua visível e clicável: este cartão só SOMA um caminho.
// Leva ao editor do Film com a última ideia da pessoa (título do vídeo mais recente, se houver) e a campanha checkout_gratis_antes.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { filmeGratisNaCaixa } from '@/lib/growth/filmeGratisNaCaixa'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import { CONVITE_GRATIS_LIGADO, COPIA_CONVITE, EVENTOS_SAIDA, deveConvidarAoFilmeGratis, hrefDoConvite, linguaDaSaida, ultimaIdeiaUtil } from '@/lib/growth/checkoutSaida3011'

export default function ConviteFilmeGratisAntes({ superficie, compacto = false, aoDecidir }: { superficie: string; compacto?: boolean; /** diz a quem monta se o convite vai aparecer (a pergunta fecha sozinha quando não vai) */ aoDecidir?: (aparece: boolean) => void }) {
  const lingua = linguaDaSaida(useInterfaceLanguage())
  const [convite, setConvite] = useState<{ href: string; comIdeia: boolean } | null>(null)
  const visto = useRef(false)

  useEffect(() => {
    if (!CONVITE_GRATIS_LIGADO || !temCookieDeSessao(document.cookie)) { aoDecidir?.(false); return }
    let vivo = true
    void (async () => {
      try {
        const r = await fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
        if (!r.ok || !vivo) { aoDecidir?.(false); return }
        if (!deveConvidarAoFilmeGratis(await r.json(), filmeGratisNaCaixa)) { aoDecidir?.(false); return }
        let ultimaIdeia: string | null = null
        try {
          const v = await fetch('/api/videos?limit=1', { cache: 'no-store', credentials: 'same-origin' })
          const d = v.ok ? await v.json() : null
          const lista = Array.isArray(d) ? d : Array.isArray(d?.videos) ? d.videos : []
          ultimaIdeia = ultimaIdeiaUtil(lista[0]?.title) || null // "Untitled Short" não é ideia
        } catch { /* sem a última ideia, o editor abre vazio */ }
        if (vivo) { setConvite({ href: hrefDoConvite(ultimaIdeia), comIdeia: Boolean(ultimaIdeia) }); aoDecidir?.(true) }
      } catch { aoDecidir?.(false) /* sem prova do servidor, nada aparece */ }
    })()
    return () => { vivo = false }
  }, [])

  useEffect(() => {
    if (!convite || visto.current) return
    visto.current = true
    void trackEvent(EVENTOS_SAIDA.conviteVisto, { surface: superficie, has_idea: convite.comIdeia })
  }, [convite, superficie])

  if (!convite) return null
  const c = COPIA_CONVITE[lingua]
  return (
    <aside data-checkout-free-film-invite={superficie} lang={lingua} style={{
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      margin: compacto ? '12px 0 0' : '0 auto 18px', maxWidth: compacto ? undefined : 860, padding: compacto ? '12px 14px' : '14px 18px',
      background: 'var(--card, #fff)', border: '1px solid var(--accent, #2f6bff)', borderRadius: 14, color: 'var(--text, #111)', textAlign: 'left',
    }}>
      <div style={{ minWidth: 220, flex: '1 1 260px' }}>
        <strong style={{ display: 'block', fontSize: 15 }}>{c.titulo}</strong>
        <span style={{ display: 'block', fontSize: 14, color: 'var(--muted, #555)', marginTop: 2 }}>{c.texto}{convite.comIdeia ? ' ' + c.comIdeia : ''}</span>
      </div>
      <Link href={convite.href} data-checkout-free-film-invite-cta={superficie}
        onClick={() => { void trackEvent(EVENTOS_SAIDA.conviteClicado, { surface: superficie, has_idea: convite.comIdeia }) }}
        style={{ padding: '10px 16px', borderRadius: 999, fontSize: 14, fontWeight: 700, background: 'var(--accent, #2f6bff)', color: '#fff', textDecoration: 'none', whiteSpace: 'nowrap' }}>
        {c.botao} →
      </Link>
    </aside>
  )
}
