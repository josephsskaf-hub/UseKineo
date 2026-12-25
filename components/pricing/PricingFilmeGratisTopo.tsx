'use client'
// KINEO-PRICING-CONFIANCA-3011 — o topo da /pricing: "Make your first 15-second film free — no card" e 3 filmes reais da vitrine
// (mudos, em loop) ACIMA dos planos. Junta o convite do ataque ao checkout (KINEO-ATAQUE-CHECKOUT-3011, ConviteFilmeGratisAntes):
// na /pricing só existe este cartão, nunca os dois.
//   · visitante (sem cookie de sessão): o convite com o editor do Film;
//   · conta com prova do servidor (GET /api/credits: filme grátis disponível e nenhum filme entregue): o mesmo convite, com a última
//     ideia preenchida e os eventos do convite do ataque (a medição dele continua contando);
//   · conta sem a prova (já pagou, já fez filme, sem o grátis): só os filmes, sem prometer nada grátis.
// Enquanto decide, o espaço do título fica reservado e invisível: ninguém vê "free" e depois some.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useNaLingua } from '@/components/NaLingua'
import { filmeGratisNaCaixa } from '@/lib/growth/filmeGratisNaCaixa'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import { CONVITE_GRATIS_LIGADO, EVENTOS_SAIDA, deveConvidarAoFilmeGratis, hrefDoConvite, ultimaIdeiaUtil } from '@/lib/growth/checkoutSaida3011'
import {
  FAIXA_EVENTOS, FAIXA_FILMES_TITULO, FAIXA_FILME_GRATIS_BOTAO, FAIXA_FILME_GRATIS_TEXTO, FAIXA_FILME_GRATIS_TITULO,
  FAIXA_HREF_VISITANTE, filmesDaFaixa, visitanteVeGratis,
} from '@/lib/pricingConfianca3011'

type Estado = { tipo: 'decidindo' } | { tipo: 'visitante' } | { tipo: 'conta_com_gratis'; href: string; comIdeia: boolean } | { tipo: 'sem_gratis' }

const FILMES = filmesDaFaixa()

const CSS = `
.pfg{max-width:860px;margin:0 auto 26px;padding:18px;border:1px solid var(--border);border-radius:18px;background:var(--card)}
.pfg-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 18px;margin-bottom:14px}
.pfg-head[data-oculto=true]{visibility:hidden}
.pfg-t{margin:0;font-size:19px;font-weight:800;line-height:1.25;letter-spacing:-.015em;color:var(--text)}
.pfg-s{margin:4px 0 0;font-size:13.5px;line-height:1.5;color:var(--muted)}
.pfg-cta{display:inline-flex;align-items:center;min-height:44px;padding:10px 18px;border-radius:999px;background:var(--accent);color:var(--on-accent,#fff);font-size:14.5px;font-weight:750;text-decoration:none;white-space:nowrap}
.pfg-cta:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.pfg-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none}
.pfg-film{margin:0;min-width:0}
.pfg-v{border-radius:12px;overflow:hidden;background:#000;aspect-ratio:9/16;max-height:300px}
.pfg-v video{display:block;width:100%;height:100%;object-fit:cover}
.pfg-cap{margin:7px 0 0;color:var(--text);font-size:12.5px;font-weight:650;line-height:1.3}
.pfg-views{display:block;margin-top:2px;font-weight:500;color:var(--muted)}
@media(min-width:768px){.pfg-grid{max-width:560px;margin:0 auto}}
@media(max-width:767px){.pfg{padding:14px;border-radius:16px}.pfg-t{font-size:17px}.pfg-cta{width:100%;justify-content:center}.pfg-grid{gap:8px}.pfg-cap{font-size:11.5px}}
`

/** `semFilmes`: só o convite, em uma linha. */
export default function PricingFilmeGratisTopo({ signedIn, paisComGratis, semFilmes = false }: { signedIn: boolean | null; paisComGratis: boolean | null | undefined; semFilmes?: boolean }) {
  const naLingua = useNaLingua()
  const [estado, setEstado] = useState<Estado>({ tipo: 'decidindo' })
  const [reduzMovimento, setReduzMovimento] = useState(false)
  const visto = useRef(false)

  useEffect(() => {
    try { setReduzMovimento(window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch { /* sem matchMedia: toca */ }
  }, [])

  useEffect(() => {
    // Sem cookie de sessão = visitante, na hora (é a maioria: 20 dos 34 que abriram o checkout não tinham filme). Com cookie, não espera o
    // getSession da página (se ele falhar, signedIn fica null para sempre): a própria /api/credits diz — 401 é visitante.
    const comoVisitante = (): void => { const v = visitanteVeGratis(paisComGratis); if (v !== 'lendo') setEstado({ tipo: v === 'sim' ? 'visitante' : 'sem_gratis' }) }
    if (!temCookieDeSessao(document.cookie) || signedIn === false) { comoVisitante(); return }
    if (!CONVITE_GRATIS_LIGADO) { setEstado({ tipo: 'sem_gratis' }); return }
    let vivo = true
    void (async () => {
      try {
        const r = await fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
        if (!vivo) return
        if (r.status === 401) { comoVisitante(); return }
        if (!r.ok || !deveConvidarAoFilmeGratis(await r.json(), filmeGratisNaCaixa)) { setEstado({ tipo: 'sem_gratis' }); return }
        let ultimaIdeia: string | null = null
        try {
          const v = await fetch('/api/videos?limit=1', { cache: 'no-store', credentials: 'same-origin' })
          const d = v.ok ? await v.json() : null
          const lista = Array.isArray(d) ? d : Array.isArray(d?.videos) ? d.videos : []
          ultimaIdeia = ultimaIdeiaUtil(lista[0]?.title) || null
        } catch { /* sem a última ideia, o editor abre vazio */ }
        if (vivo) setEstado({ tipo: 'conta_com_gratis', href: hrefDoConvite(ultimaIdeia), comIdeia: Boolean(ultimaIdeia) })
      } catch { if (vivo) setEstado({ tipo: 'sem_gratis' }) /* sem prova do servidor, nada grátis aparece */ }
    })()
    return () => { vivo = false }
  }, [signedIn, paisComGratis])

  useEffect(() => {
    if (estado.tipo === 'decidindo' || visto.current) return
    visto.current = true
    void trackEvent(FAIXA_EVENTOS.vista, { state: estado.tipo, films: semFilmes ? 0 : FILMES.length })
    if (estado.tipo === 'conta_com_gratis') void trackEvent(EVENTOS_SAIDA.conviteVisto, { surface: 'pricing', has_idea: estado.comIdeia })
  }, [estado, semFilmes])

  if (!FILMES.length) return null
  // KINEO-PRICING-SEM-VITRINE-0812 [dono 08/12 15:07, print da /pricing: "precisa tirar essa parte"] — sem convite ao filme grátis, a faixa
  // era só a vitrine "Films made with Kineo" empurrando os planos para baixo. Some; o convite (visitante e conta com grátis) fica.
  if (estado.tipo === 'sem_gratis') return null
  const convida = estado.tipo === 'visitante' || estado.tipo === 'conta_com_gratis' || estado.tipo === 'decidindo'
  const href = estado.tipo === 'conta_com_gratis' ? estado.href : FAIXA_HREF_VISITANTE
  return naLingua(
    <section className="pfg" data-pricing-free-film-top={estado.tipo} aria-label={convida && estado.tipo !== 'decidindo' ? FAIXA_FILME_GRATIS_TITULO : FAIXA_FILMES_TITULO}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {convida ? (
        <div className="pfg-head" data-oculto={estado.tipo === 'decidindo' ? 'true' : undefined}>
          <div style={{ minWidth: 0, flex: '1 1 300px' }}>
            <h2 className="pfg-t">{FAIXA_FILME_GRATIS_TITULO}</h2>
            <p className="pfg-s">{FAIXA_FILME_GRATIS_TEXTO}{estado.tipo === 'conta_com_gratis' && estado.comIdeia ? ' Your last idea is already filled in.' : ''}</p>
          </div>
          <Link href={href} className="pfg-cta" data-pricing-free-film-cta={estado.tipo} tabIndex={estado.tipo === 'decidindo' ? -1 : undefined}
            onClick={() => {
              void trackEvent(FAIXA_EVENTOS.clique, { state: estado.tipo })
              if (estado.tipo === 'conta_com_gratis') void trackEvent(EVENTOS_SAIDA.conviteClicado, { surface: 'pricing', has_idea: estado.comIdeia })
            }}>
            {FAIXA_FILME_GRATIS_BOTAO} →
          </Link>
        </div>
      ) : (
        <div className="pfg-head"><h2 className="pfg-t">{FAIXA_FILMES_TITULO}</h2></div>
      )}
      {semFilmes ? null : <ul className="pfg-grid">
        {FILMES.map((f) => (
          <li key={f.id} className="pfg-film">
            <div className="pfg-v"><video src={f.video} poster={f.poster} muted loop playsInline autoPlay={!reduzMovimento} preload="metadata" aria-label={f.title} /></div>
            <p className="pfg-cap">{f.title}{f.views ? <span className="pfg-views">{f.views} views on {f.source}</span> : null}</p>{/* embaixo do vídeo: em cima, colidia com a legenda queimada do filme (foto de 390 px) */}
          </li>
        ))}
      </ul>}
    </section>
  )
}
