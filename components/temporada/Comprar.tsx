'use client'

// TEMPORADA-2612 (T2) — um botão só, com o preço da tabela única. O servidor reconhece a mesma história da mesma pessoa: clicar de novo cai na mesma compra.
import { useEffect, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { submitCheckout1012 } from '@/lib/growth/checkoutSubmit1012'
import type { MotivoDaCompra } from '@/lib/temporada2612/compra'
import type { Preco } from '@/lib/temporada2612/precos'
import { contarPreco, VER_MS, type Vista } from '@/lib/temporada2612/viu'
import { PRECO_INTEIRO, useNaTela } from './naTela'

const NAO_ABRIU = 'The payment page didn’t open. Try again.'
/** Cada motivo do servidor (lib/temporada2612/compra) numa frase que diz o que fazer. */
const FRASES: Partial<Record<MotivoDaCompra | 'cancelada', string>> = {
  closed: 'Buying opens soon.', season: 'Check your episodes: something is missing.', voice: 'Characters can’t talk in a season yet. Pick Narrator and write it again.', photo: 'We can’t film your own photo yet. Write a new season with characters we create.', face: 'This film has no character to bring into the episodes. Start without it.',
  famous: 'Use someone you made up, not a famous person, character or brand.', not_allowed: 'This story has something we can’t film. Change it and try again.', story_sold: 'Someone just bought this story. Pick another one.',
  story_held: 'Someone is paying for this story right now. Try again in a few minutes, or pick another one.', price_changed: 'The price just changed. Look at it again before you pay.', story_changed: 'This story was just updated. Take another look before you pay.', story_unavailable: 'This story isn’t available right now.', cancelada: 'Payment canceled. Your season is still here.', sign_in: 'Sign in to get your season.',
}
export const fraseDaCompra = (motivo: string | null | undefined): string => FRASES[motivo as MotivoDaCompra] ?? NAO_ABRIU
/** O pagamento abre pelo nosso próprio endereço, que leva à Stripe ou, para quem já pagou, aos episódios. Endereço de outro lugar não leva a pessoa a lugar nenhum. */
const destino = (u: unknown): string | null => {
  if (typeof u !== 'string' || !u) return null
  try { const x = new URL(u, window.location.origin); return (x.origin === window.location.origin && u.startsWith('/')) || (x.protocol === 'https:' && (x.hostname === 'stripe.com' || x.hostname.endsWith('.stripe.com'))) ? x.href : null } catch { return null }
}
/** Onde está o que impede a compra: o cartão do episódio ou da pessoa, contando do zero. */
export type Impede = { episodio?: number; personagem?: number }

export default function Comprar({ conta, preco, compra, onde, t, aoSumir, aoMudar, aoImpedir, aoPreco, vista }: { conta: string | null; preco: Preco | null | undefined; compra: Record<string, unknown>; onde: 'story' | 'season'; t: (en: string) => string; /** A história não está mais à venda, e por quê. */ aoSumir?: (motivo: string) => void; /** A história mudou depois que a lista foi lida: a lista se lê de novo. */ aoMudar?: () => void; /** Abre o cartão que precisa de conserto. */ aoImpedir?: (onde: Impede) => void; /** A tabela mudou depois que a página abriu. */ aoPreco?: () => void; /** O que se conta quando o preço fica na tela. */ vista?: Omit<Vista, 'onde'> }) {
  const [abrindo, setAbrindo] = useState(false), [erro, setErro] = useState<string | null>(null)
  // Voltar da página de pagamento pelo botão do navegador devolve esta tela como estava: o botão tem de funcionar outra vez.
  useEffect(() => { const solta = () => setAbrindo(false); window.addEventListener('pageshow', solta); return () => window.removeEventListener('pageshow', solta) }, [])
  // O que se olha é o preço escrito, inteiro. O resto do cartão na tela não é ver o preço.
  const [escrito, setEscrito] = useState<HTMLElement | null>(null), naTela = useNaTela(escrito, PRECO_INTEIRO), { episodios, historia = null, piloto = 'none', filme = false } = vista ?? {}, valor = preco?.centavos ?? 0
  useEffect(() => { if (!naTela || !valor || !episodios) return; const x = setTimeout(() => contarPreco(conta, { onde, episodios, historia, piloto, ...(filme ? { filme } : {}) }), VER_MS); return () => clearTimeout(x) }, [naTela, valor, conta, onde, episodios, historia, piloto, filme])
  if (!preco) return null
  async function comprar() {
    if (abrindo) return
    setErro(null)
    if (!conta) { window.location.assign('/signup?redirect=' + encodeURIComponent('/create/series')); return }
    setAbrindo(true)
    void trackEvent('season_buy_clicked', { from: onde })
    let frase = NAO_ABRIU
    try {
      const r = await fetch('/api/temporada/comprar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...compra, visto: preco!.centavos }) }), d = await r.json().catch(() => null) as { url?: unknown; reason?: string; episodio?: unknown; personagem?: unknown } | null, url = r.ok ? destino(d?.url) : null
      if (url) { if (!submitCheckout1012(url)) window.location.assign(url); return } // o mesmo envio dos planos: direto à Stripe, sem a página de confirmação no meio
      if (d?.reason === 'sign_in') { window.location.assign('/login?redirect=' + encodeURIComponent('/create/series')); return }
      frase = fraseDaCompra(d?.reason)
      const n = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 ? v as number : undefined, onde2 = { episodio: n(d?.episodio), personagem: n(d?.personagem) }
      if (onde2.episodio !== undefined || onde2.personagem !== undefined) aoImpedir?.(onde2)
      if (d?.reason === 'story_sold' || d?.reason === 'story_unavailable') aoSumir?.(d.reason)
      if (d?.reason === 'story_changed') aoMudar?.()
      if (d?.reason === 'price_changed') aoPreco?.()
    } catch { /* fora do ar: a frase de sempre */ }
    setAbrindo(false); setErro(frase)
  }
  return <div className="tp-comprar">
    <button type="button" className="fa-vai" disabled={abrindo} data-temporada-comprar={onde} onClick={() => void comprar()}>{abrindo ? t('Opening the payment page…') : <span>{t('Get this season')} · <b ref={setEscrito}>{preco.texto}</b></span>}</button>
    <small>{t('one payment')}</small>
    {erro && <p className="tp-erro" role="alert">{t(erro)}</p>}
  </div>
}
