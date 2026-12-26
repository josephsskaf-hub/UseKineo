'use client'

// TEMPORADA-2612 (T2) — um botão só, com o preço que o servidor mandou. A chave é a mesma enquanto a história for a mesma: clicar de novo não abre outra compra.
import { useEffect, useState } from 'react'
import { trackEvent } from '@/lib/analytics'

const FRASES: Record<string, string> = {
  closed: 'Buying opens soon.', season: 'Check your episodes: something is missing.', voice: 'Characters can’t talk in a season yet. Pick Narrator and write it again.', face: 'We need a clear face in your first film.', story_sold: 'Someone just bought this story. Pick another one.',
  story_unavailable: 'This story isn’t available right now.', app: 'Open usekineo.com in your browser to buy.',
}
const NAO_ABRIU = 'The payment page didn’t open. Try again.'
const GAVETA = 'kineo:season-buy:v1:'
/** Impressão curta do que está sendo comprado: muda uma letra da história, muda a chave. */
const impressao = (s: string) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c } return (a >>> 0).toString(36) + (b >>> 0).toString(36) }
function chaveDaCompra(conta: string, corpo: string): string {
  const nova = 'temporada-' + impressao(corpo) + '-' + Math.random().toString(36).slice(2, 12), k = GAVETA + conta, marca = 'temporada-' + impressao(corpo) + '-'
  try { const antes = localStorage.getItem(k); if (antes?.startsWith(marca)) return antes; localStorage.setItem(k, nova) } catch { /* sem armazenamento: a chave vale por este clique */ }
  return nova
}
/** Só a página de pagamento da Stripe: endereço de outro lugar não leva a pessoa a lugar nenhum. */
const daStripe = (u: unknown): string | null => { try { const x = new URL(String(u)); return x.protocol === 'https:' && (x.hostname === 'stripe.com' || x.hostname.endsWith('.stripe.com')) ? x.href : null } catch { return null } }

export default function Comprar({ conta, preco, compra, onde, t, aoSumir }: { conta: string | null; preco: string | null | undefined; compra: Record<string, unknown>; onde: 'story' | 'season'; t: (en: string) => string; /** A história não está mais à venda. */ aoSumir?: () => void }) {
  const [abrindo, setAbrindo] = useState(false), [erro, setErro] = useState<string | null>(null)
  // Voltar da página de pagamento pelo botão do navegador devolve esta tela como estava: o botão tem de funcionar outra vez.
  useEffect(() => { const solta = () => setAbrindo(false); window.addEventListener('pageshow', solta); return () => window.removeEventListener('pageshow', solta) }, [])
  if (!preco) return null
  async function comprar() {
    if (abrindo) return
    setErro(null)
    if (!conta) { window.location.assign('/signup?redirect=' + encodeURIComponent('/create/series')); return }
    setAbrindo(true)
    void trackEvent('season_buy_clicked', { from: onde })
    const corpo = JSON.stringify(compra)
    let frase = NAO_ABRIU
    try {
      const r = await fetch('/api/temporada/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...compra, chave: chaveDaCompra(conta, corpo) }) }), d = await r.json().catch(() => null) as { url?: unknown; reason?: string } | null, url = r.ok ? daStripe(d?.url) : null
      if (url) { window.location.assign(url); return }
      if (d?.reason === 'sign_in') { window.location.assign('/login?redirect=' + encodeURIComponent('/create/series')); return }
      frase = FRASES[d?.reason ?? ''] ?? NAO_ABRIU
      if (d?.reason === 'story_sold' || d?.reason === 'story_unavailable') aoSumir?.()
    } catch { /* fora do ar: a frase de sempre */ }
    setAbrindo(false); setErro(frase)
  }
  return <div className="tp-comprar">
    <button type="button" className="fa-vai" disabled={abrindo} data-temporada-comprar={onde} onClick={() => void comprar()}>{abrindo ? t('Opening the payment page…') : <span>{t('Get this season')} · <b>{preco}</b></span>}</button>
    <small>{t('one payment')}</small>
    {erro && <p className="tp-erro" role="alert">{t(erro)}</p>}
  </div>
}
